import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";
import { promisify } from "util";
import sharp from "sharp";
import { removeIfExists } from "@/lib/fsSafe";
import { logger } from "@/lib/logger";
import { HttpError } from "@/lib/routeError";
import { fileTypeFromBuffer } from "file-type";

const execFileAsync = promisify(execFile);

// Satu enkode per proses: PM2 cluster menjalankan satu worker per inti, jadi server 2 inti mengenkode paling banyak dua
// berkas sekaligus. Tanpa antrean, N unggahan video bersamaan berbagi CPU dan semuanya melewati timeout 45 detik (diukur
// 18 Nov 2026: video 1080p 20 detik 16 Mbps butuh ±20 detik CPU M1 per enkode). Tunggu antrean dibatasi agar tunggu +
// enkode tetap di bawah batas 100 detik proxy Cloudflare.
export const ENCODE_QUEUE_WAIT_MS = 40_000;
let encodeBusy = false;
const encodeWaiters: Array<() => void> = [];

export async function withEncodeSlot<T>(run: () => Promise<T>): Promise<T> {
  if (encodeBusy) {
    await new Promise<void>((resolve, reject) => {
      const grant = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        encodeWaiters.splice(encodeWaiters.indexOf(grant), 1);
        reject(new HttpError(503, "Server sedang memproses unggahan media lain. Coba unggah lagi dalam satu menit."));
      }, ENCODE_QUEUE_WAIT_MS);
      encodeWaiters.push(grant);
    });
  } else {
    encodeBusy = true;
  }
  try {
    return await run();
  } finally {
    const next = encodeWaiters.shift();
    if (next) next();
    else encodeBusy = false;
  }
}

// nice 10 menjaga permintaan lain tetap terlayani selama enkode; saat server senggang ffmpeg tetap memakai seluruh CPU.
// Timeout dihitung sejak proses enkode mulai, bukan sejak masuk antrean.
const niceExec = (file: string, args: string[], opts: { timeout: number }) =>
  withEncodeSlot(() => execFileAsync("nice", ["-n", "10", file, ...args], opts));

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// Resolve ffmpeg binary path (works on macOS Homebrew, local node bin & Linux)
async function getFfmpegPath(): Promise<string> {
  if (process.env.FFMPEG_PATH && (await fileExists(process.env.FFMPEG_PATH))) return process.env.FFMPEG_PATH;
  const localBin = path.join(os.homedir(), ".local", "node", "bin", "ffmpeg");
  if (await fileExists(localBin)) return localBin;
  if (await fileExists("/opt/homebrew/bin/ffmpeg")) return "/opt/homebrew/bin/ffmpeg";
  if (await fileExists("/usr/local/bin/ffmpeg")) return "/usr/local/bin/ffmpeg";
  if (await fileExists("/usr/bin/ffmpeg")) return "/usr/bin/ffmpeg";
  return "ffmpeg";
}

// Resolve ffprobe binary path (works on macOS Homebrew, local node bin & Linux)
async function getFfprobePath(): Promise<string> {
  if (process.env.FFPROBE_PATH && (await fileExists(process.env.FFPROBE_PATH))) return process.env.FFPROBE_PATH;
  const localBin = path.join(os.homedir(), ".local", "node", "bin", "ffprobe");
  if (await fileExists(localBin)) return localBin;
  if (await fileExists("/opt/homebrew/bin/ffprobe")) return "/opt/homebrew/bin/ffprobe";
  if (await fileExists("/usr/local/bin/ffprobe")) return "/usr/local/bin/ffprobe";
  if (await fileExists("/usr/bin/ffprobe")) return "/usr/bin/ffprobe";
  return "ffprobe";
}

async function getVideoDuration(filePath: string, ffprobePath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync(ffprobePath, [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      filePath
    ], { timeout: 10000 });
    const duration = parseFloat(stdout.trim());
    return !isNaN(duration) && duration > 0 ? duration : null;
  } catch {
    return null;
  }
}

/**
 * Optimizes video files for fast web streaming playback & infinite seamless looping:
 * - Codec: H.264 (Universal iOS, Android, Safari, Chrome support)
 * - Seamless Looping: Crossfade blend (1.0s - 1.2s) between video tail and head so loop restart is 100% imperceptible
 * - Flag: +faststart (moov atom at start for instant streaming without full download)
 * - Resolution: Max 1080p (preserves aspect ratio)
 * - Quality: CRF 26 with web bitrate cap & 30 FPS
 * - Audio: Muted/Stripped (-an) for seamless background live wallpaper autoplay
 */
export async function optimizeWebVideo(inputBuffer: Buffer, baseName: string): Promise<Buffer> {
  const tempDir = os.tmpdir();
  const inputTempPath = path.join(tempDir, `raw_${Date.now()}_${baseName}`);
  const outputTempPath = path.join(tempDir, `opt_${Date.now()}_${baseName}.mp4`);

  try {
    await fs.promises.writeFile(inputTempPath, inputBuffer);

    const ffmpegPath = await getFfmpegPath();
    const ffprobePath = await getFfprobePath();

    const rawDuration = await getVideoDuration(inputTempPath, ffprobePath);

    let args: string[];

    // Seamless Crossfade Looping logic:
    // Jika durasi video >= 3.0 detik, lakukan crossfade blending antara ekor video dan kepala video
    // sehingga frame akhir video dan frame awal video 100% identik dan mengalir mulus tanpa jump cut.
    if (rawDuration && rawDuration >= 3.0) {
      const targetDuration = Math.min(rawDuration, 20.0);
      const crossfadeDuration = targetDuration >= 6.0 ? 1.2 : targetDuration >= 4.5 ? 1.0 : 0.6;
      const offset = (targetDuration - crossfadeDuration) - crossfadeDuration; // offset = targetDuration - 2 * crossfadeDuration

      if (offset > 0.2) {
        const filterComplex = `[0:v]scale='min(1080,iw)':-2,split=2[v1_raw][v2_raw];[v1_raw]trim=start=${crossfadeDuration}:end=${targetDuration},setpts=PTS-STARTPTS[v1];[v2_raw]trim=start=0:end=${crossfadeDuration},setpts=PTS-STARTPTS[v2];[v1][v2]xfade=transition=fade:duration=${crossfadeDuration}:offset=${offset.toFixed(2)}[outv]`;

        args = [
          "-y",
          "-i", inputTempPath,
          "-filter_complex", filterComplex,
          "-map", "[outv]",
          "-c:v", "libx264",
          "-preset", "fast",
          "-crf", "26",
          "-r", "30",
          "-pix_fmt", "yuv420p",
          "-movflags", "+faststart",
          "-an",
          "-max_muxing_queue_size", "1024",
          outputTempPath,
        ];
      } else {
        // Durasi mepet, gunakan potongan linear standar
        args = [
          "-y",
          "-i", inputTempPath,
          "-t", "20",
          "-c:v", "libx264",
          "-preset", "fast",
          "-crf", "26",
          "-r", "30",
          "-pix_fmt", "yuv420p",
          "-vf", "scale='min(1080,iw)':-2",
          "-movflags", "+faststart",
          "-an",
          "-max_muxing_queue_size", "1024",
          outputTempPath,
        ];
      }
    } else {
      // Fallback jika durasi < 3 detik atau ffprobe gagal
      args = [
        "-y",
        "-i", inputTempPath,
        "-t", "20",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "26",
        "-r", "30",
        "-pix_fmt", "yuv420p",
        "-vf", "scale='min(1080,iw)':-2",
        "-movflags", "+faststart",
        "-an",
        "-max_muxing_queue_size", "1024",
        outputTempPath,
      ];
    }

    await niceExec(ffmpegPath, args, { timeout: 45000 });
    return await fs.promises.readFile(outputTempPath);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    // Berkas mentah tidak disimpan: pemanggil menamainya .mp4/video/mp4, jadi MOV/WebM atau video rusak akan tampil
    // sebagai sampul yang tidak bisa diputar sementara unggahan dilaporkan berhasil.
    logger.warn("VideoOptimizer", "Optimasi FFmpeg gagal; unggahan ditolak", { error: err instanceof Error ? err.message : String(err) });
    throw new HttpError(422, "Video tidak dapat diproses. Pastikan berkas MP4, MOV, atau WebM tidak rusak, lalu unggah ulang.");
  } finally {
    // Cleanup temporary scratch files
    await removeIfExists(inputTempPath);
    await removeIfExists(outputTempPath);
  }
}

export const MAX_FEATURE_VIDEO_SECONDS = 15.0;

export interface OptimizedFeatureVideo {
  desktopMp4: Buffer;
  mobileMp4: Buffer;
  posterWebp: Buffer;
}

/**
 * Mengoptimalkan video latar pendek untuk Layar Sapa TV & Layar Pembuka:
 * - Durasi dipangkas maksimal 15 detik, tanpa trek audio (`-an`).
 * - Transisi loop otomatis yang mulus tanpa patahan (seamless loop):
 *   - Durasi >= 2,4 detik: crossfade (`xfade=transition=fade`) antara ekor & kepala video sehingga frame akhir menyatu
 *     halus ke frame awal.
 *   - Durasi < 2,4 detik: pantul maju-mundur (`reverse` + `concat`) agar ujung akhir dan awal identik tanpa jump cut.
 * - Menghasilkan 3 berkas sekaligus dalam satu antrean enkode:
 *   1. `desktopMp4` (maks 1080p, H.264 yuv420p, `-g 30`, `+faststart`, 30 fps)
 *   2. `mobileMp4` (maks 720p khusus ponsel, H.264 yuv420p, `-g 30`, `+faststart`, 30 fps)
 *   3. `posterWebp` (frame pertama terkompresi WebP sebagai latar instan & fallback)
 */
export async function optimizeFeatureLoopVideo(inputBuffer: Buffer, baseName: string): Promise<OptimizedFeatureVideo> {
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const tempDir = os.tmpdir();
  const inputTempPath = path.join(tempDir, `featraw_${stamp}_${baseName}`);
  const desktopTempPath = path.join(tempDir, `feat1080_${stamp}_${baseName}.mp4`);
  const mobileTempPath = path.join(tempDir, `feat720_${stamp}_${baseName}.mp4`);
  const posterPngTempPath = path.join(tempDir, `featposter_${stamp}_${baseName}.png`);

  try {
    await fs.promises.writeFile(inputTempPath, inputBuffer);

    const ffmpegPath = await getFfmpegPath();
    const ffprobePath = await getFfprobePath();
    const rawDuration = await getVideoDuration(inputTempPath, ffprobePath);

    const scale1080 = "scale='max(2,trunc(if(gt(iw,ih),min(1920,iw),min(1080,iw))/2)*2)':-2";
    const scale720 = "scale='max(2,trunc(if(gt(iw,ih),min(1280,iw),min(720,iw))/2)*2)':-2";

    let loopGraph: string;
    if (rawDuration && rawDuration >= 2.4) {
      const targetDuration = Math.min(rawDuration, MAX_FEATURE_VIDEO_SECONDS);
      const crossfadeDuration = targetDuration >= 6.0 ? 1.2 : targetDuration >= 4.0 ? 0.9 : 0.5;
      const offset = targetDuration - 2 * crossfadeDuration;
      if (offset > 0.2) {
        loopGraph =
          `[0:v]${scale1080},fps=30,format=yuv420p,split=2[v1_raw][v2_raw];` +
          `[v1_raw]trim=start=${crossfadeDuration}:end=${targetDuration},setpts=PTS-STARTPTS[v1];` +
          `[v2_raw]trim=start=0:end=${crossfadeDuration},setpts=PTS-STARTPTS[v2];` +
          `[v1][v2]xfade=transition=fade:duration=${crossfadeDuration}:offset=${offset.toFixed(2)},split=2[out1080][pre720];` +
          `[pre720]${scale720}[out720]`;
      } else {
        loopGraph =
          `[0:v]trim=start=0:end=${targetDuration},setpts=PTS-STARTPTS,${scale1080},fps=30,format=yuv420p,split=2[f][r];` +
          `[r]reverse[rev];[f][rev]concat=n=2:v=1:a=0,split=2[out1080][pre720];` +
          `[pre720]${scale720}[out720]`;
      }
    } else if (rawDuration && rawDuration > 0.3) {
      // Klip sangat pendek (< 2,4 dtk): gabung maju + mundur agar loop mulus tanpa sambungan patah.
      const clipEnd = Math.min(rawDuration, 2.4);
      loopGraph =
        `[0:v]trim=start=0:end=${clipEnd},setpts=PTS-STARTPTS,${scale1080},fps=30,format=yuv420p,split=2[f][r];` +
        `[r]reverse[rev];[f][rev]concat=n=2:v=1:a=0,split=2[out1080][pre720];` +
        `[pre720]${scale720}[out720]`;
    } else {
      // Fallback bila ffprobe tidak mengembalikan durasi (mis. container WebM tanpa header durasi): batasi 15 dtk.
      loopGraph =
        `[0:v]trim=start=0:end=${MAX_FEATURE_VIDEO_SECONDS},setpts=PTS-STARTPTS,${scale1080},fps=30,format=yuv420p,split=2[out1080][pre720];` +
        `[pre720]${scale720}[out720]`;
    }

    const encodeArgs = [
      "-y",
      "-i", inputTempPath,
      "-filter_complex", loopGraph,
      "-map", "[out1080]",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "26",
      "-g", "30",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      "-an",
      "-max_muxing_queue_size", "1024",
      desktopTempPath,
      "-map", "[out720]",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "27",
      "-g", "30",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      "-an",
      "-max_muxing_queue_size", "1024",
      mobileTempPath,
    ];

    const posterArgs = [
      "-y",
      "-i", desktopTempPath,
      "-frames:v", "1",
      posterPngTempPath,
    ];

    await withEncodeSlot(async () => {
      await execFileAsync("nice", ["-n", "10", ffmpegPath, ...encodeArgs], { timeout: 55000 });
      await execFileAsync("nice", ["-n", "10", ffmpegPath, ...posterArgs], { timeout: 15000 });
    });

    const [desktopMp4, mobileMp4, rawPosterPng] = await Promise.all([
      fs.promises.readFile(desktopTempPath),
      fs.promises.readFile(mobileTempPath),
      fs.promises.readFile(posterPngTempPath),
    ]);

    const posterWebp = await sharp(rawPosterPng)
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();

    return { desktopMp4, mobileMp4, posterWebp };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    logger.warn("VideoOptimizer", "Optimasi video latar fitur gagal; unggahan ditolak", {
      error: err instanceof Error ? err.message : String(err),
    });
    throw new HttpError(422, "Video tidak dapat diproses. Pastikan berkas MP4, MOV, atau WebM tidak rusak (maks 15 detik), lalu unggah ulang.");
  } finally {
    await removeIfExists(inputTempPath);
    await removeIfExists(desktopTempPath);
    await removeIfExists(mobileTempPath);
    await removeIfExists(posterPngTempPath);
  }
}

/** "3 menit", "1 menit 30 detik", "45 detik". */
export function formatDurationId(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  if (!minutes) return `${seconds} detik`;
  return seconds ? `${minutes} menit ${seconds} detik` : `${minutes} menit`;
}

const TEASER_EXPORT_HINT = "Ekspor ulang lewat HandBrake atau CapCut, nanti otomatis jadi format yang cocok.";
// 4:2:0 8-bit: format yang didekode semua browser. 10-bit/HDR (mis. HLG iPhone) dan 4:2:2 tidak diputar di banyak HP.
const BROWSER_SAFE_PIX_FMTS = new Set(["yuv420p", "yuvj420p"]);
const TEASER_MAX_SIDE_PX = 1920;

export interface PreparedTeaserVideo {
  mp4: Buffer;
  posterWebp: Buffer;
  durationSec: number;
}

interface ProbeStream {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  pix_fmt?: string;
}

/**
 * Video Teaser galeri: klien mengompres sendiri, server tidak mengenkode ulang. Berkas diperiksa (H.264 4:2:0 8-bit,
 * audio AAC atau tanpa audio, durasi, resolusi), lalu hanya di-remux tanpa enkode (`-c copy`): metadata `moov` dipindah
 * ke depan agar video mulai diputar sebelum selesai diunduh, dan metadata berkas (termasuk lokasi GPS rekaman ponsel)
 * dibuang. Remux dan pengambilan poster hanya membaca/menulis berkas, jadi tidak memakai antrean enkode.
 */
export async function prepareTeaserVideo(inputBuffer: Buffer, baseName: string, maxSeconds: number): Promise<PreparedTeaserVideo> {
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const tempDir = os.tmpdir();
  const inputTempPath = path.join(tempDir, `teaserraw_${stamp}_${baseName}`);
  const outputTempPath = path.join(tempDir, `teaser_${stamp}_${baseName}.mp4`);
  const posterPngTempPath = path.join(tempDir, `teaserposter_${stamp}_${baseName}.png`);

  try {
    await fs.promises.writeFile(inputTempPath, inputBuffer);
    const ffmpegPath = await getFfmpegPath();
    const ffprobePath = await getFfprobePath();

    let streams: ProbeStream[] = [];
    let durationSec = NaN;
    try {
      const { stdout } = await execFileAsync(ffprobePath, [
        "-v", "error",
        "-show_entries", "stream=codec_type,codec_name,width,height,pix_fmt:format=duration",
        "-of", "json",
        inputTempPath,
      ], { timeout: 15000 });
      const probe = JSON.parse(stdout) as { streams?: ProbeStream[]; format?: { duration?: string } };
      streams = Array.isArray(probe.streams) ? probe.streams : [];
      durationSec = Number.parseFloat(probe.format?.duration ?? "");
    } catch (err) {
      logger.warn("VideoOptimizer", "ffprobe gagal membaca Video Teaser", { error: err instanceof Error ? err.message : String(err) });
      throw new HttpError(422, "Video tidak dapat dibaca. Pastikan berkas tidak rusak, lalu unggah ulang.");
    }

    const video = streams.find((s) => s.codec_type === "video");
    const audio = streams.find((s) => s.codec_type === "audio");
    if (!video) throw new HttpError(422, "Berkas ini tidak berisi video. Unggah file MP4.");
    if (video.codec_name === "hevc") {
      throw new HttpError(422, `Format video ini (HEVC, umumnya rekaman iPhone) tidak bisa diputar di semua HP tamu. ${TEASER_EXPORT_HINT}`);
    }
    if (video.codec_name !== "h264" || !BROWSER_SAFE_PIX_FMTS.has(String(video.pix_fmt))) {
      throw new HttpError(422, `Format video ini tidak bisa diputar di semua HP tamu. ${TEASER_EXPORT_HINT}`);
    }
    if (audio && audio.codec_name !== "aac") {
      throw new HttpError(422, `Format suara video ini tidak bisa diputar di semua HP tamu. ${TEASER_EXPORT_HINT}`);
    }
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      throw new HttpError(422, "Durasi video tidak terbaca. Pastikan berkas tidak rusak, lalu unggah ulang.");
    }
    if (durationSec > maxSeconds + 0.5) {
      throw new HttpError(422, `Durasi video ${formatDurationId(durationSec)}, batasnya ${formatDurationId(maxSeconds)}. Potong dulu videonya.`);
    }
    if (Math.max(Number(video.width) || 0, Number(video.height) || 0) > TEASER_MAX_SIDE_PX) {
      throw new HttpError(422, "Resolusi video terlalu besar. Ekspor ulang ke 720p.");
    }

    try {
      await execFileAsync(ffmpegPath, [
        "-y",
        "-i", inputTempPath,
        "-map", "0:v:0",
        "-map", "0:a:0?",
        "-c", "copy",
        "-map_metadata", "-1",
        "-movflags", "+faststart",
        "-f", "mp4",
        outputTempPath,
      ], { timeout: 30000 });
      await execFileAsync(ffmpegPath, [
        "-y",
        "-ss", Math.min(1, durationSec / 10).toFixed(2),
        "-i", outputTempPath,
        "-frames:v", "1",
        posterPngTempPath,
      ], { timeout: 15000 });
    } catch (err) {
      logger.warn("VideoOptimizer", "Remux Video Teaser gagal; unggahan ditolak", { error: err instanceof Error ? err.message : String(err) });
      throw new HttpError(422, "Video tidak dapat diproses. Pastikan berkas MP4 tidak rusak, lalu unggah ulang.");
    }

    const [mp4, rawPosterPng] = await Promise.all([
      fs.promises.readFile(outputTempPath),
      fs.promises.readFile(posterPngTempPath),
    ]);
    const posterWebp = await sharp(rawPosterPng)
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();
    return { mp4, posterWebp, durationSec };
  } finally {
    await removeIfExists(inputTempPath);
    await removeIfExists(outputTempPath);
    await removeIfExists(posterPngTempPath);
  }
}

/**
 * Compresses any uploaded audio file to web-optimized MP3:
 * - Input: MP3, WAV, M4A, OGG, FLAC, AAC — semua format diterima
 * - Output: MP3 128kbps stereo (cukup jernih, jauh lebih ringan)
 * - Rata-rata pengurangan: 5MB WAV → ~1MB MP3, 10MB FLAC → ~1.5MB MP3
 * - Timeout: 30 detik (aman untuk file musik hingga ~50MB)
 */
export async function optimizeWebAudio(inputBuffer: Buffer, baseName: string): Promise<Buffer> {
  const tempDir = os.tmpdir();
  const inputTempPath = path.join(tempDir, `rawaudio_${Date.now()}_${baseName}`);
  const outputTempPath = path.join(tempDir, `optaudio_${Date.now()}_${baseName}.mp3`);

  try {
    await fs.promises.writeFile(inputTempPath, inputBuffer);

    let compressionSuccess = false;

    // 1. Coba kompresi via FFmpeg
    try {
      const ffmpegPath = await getFfmpegPath();
      const args = [
        "-y",
        "-i", inputTempPath,
        // Audio codec: MP3 (libmp3lame) — universal browser support
        "-c:a", "libmp3lame",
        // Bitrate: 96kbps — optimal untuk background audio undangan web
        "-b:a", "96k",
        // Stereo output
        "-ac", "2",
        // Sample rate: 44100Hz
        "-ar", "44100",
        // Strip metadata yang tidak perlu
        "-map_metadata", "-1",
        outputTempPath,
      ];
      await niceExec(ffmpegPath, args, { timeout: 30000 });
      if (await fileExists(outputTempPath)) {
        compressionSuccess = true;
      }
    } catch (err) {
      if (err instanceof HttpError) throw err;
      // 2. Fallback: LAME standalone encoder jika FFmpeg gagal/missing
      try {
        const lamePath = (await fileExists("/opt/homebrew/bin/lame"))
          ? "/opt/homebrew/bin/lame"
          : (await fileExists("/usr/local/bin/lame"))
          ? "/usr/local/bin/lame"
          : (await fileExists("/usr/bin/lame"))
          ? "/usr/bin/lame"
          : "lame";
        await niceExec(lamePath, ["--mp3input", "-b", "96", inputTempPath, outputTempPath], { timeout: 30000 });
        if (await fileExists(outputTempPath)) {
          compressionSuccess = true;
        }
      } catch (err) {
        if (err instanceof HttpError) throw err;
        logger.warn("AudioOptimizer", "FFmpeg dan LAME gagal mengonversi audio", { error: err instanceof Error ? err.message : String(err) });
      }
    }

    // Pemanggil menamai hasilnya .mp3/audio/mpeg; WAV atau M4A mentah dengan nama itu tidak diputar di sebagian peramban.
    // MP3 asli tetap benar dengan nama itu, jadi hanya kompresinya yang terlewat.
    if (!compressionSuccess || !(await fileExists(outputTempPath))) {
      if ((await fileTypeFromBuffer(inputBuffer))?.mime === "audio/mpeg") {
        logger.warn("AudioOptimizer", "Kompresi gagal; MP3 asli disimpan tanpa kompresi", { file: baseName });
        return inputBuffer;
      }
      throw new HttpError(422, "Audio tidak dapat diproses. Pastikan berkas MP3, WAV, atau M4A tidak rusak, lalu unggah ulang.");
    }
    const compressedBuffer = await fs.promises.readFile(outputTempPath);
    const originalMB = (inputBuffer.length / 1024 / 1024).toFixed(1);
    const compressedMB = (compressedBuffer.length / 1024 / 1024).toFixed(1);
    logger.info("AudioOptimizer", "Audio dikompresi ke MP3 96kbps", { file: baseName, originalMB, compressedMB });
    return compressedBuffer;
  } finally {
    await removeIfExists(inputTempPath);
    await removeIfExists(outputTempPath);
  }
}
