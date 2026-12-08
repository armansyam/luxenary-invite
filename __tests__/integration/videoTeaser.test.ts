/**
 * Video Teaser galeri (8 Des 2026): tampil di ketiga mode, tautan Google Drive tidak lagi dirender sebagai pemutar rusak,
 * dan unggahan klien hanya diperiksa + di-remux (tanpa enkode ulang). Tes ffmpeg dilewati bila ffmpeg tidak terpasang;
 * tes rute hanya berjalan di database `luxenary_test`.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";

let sessionUser: Record<string, unknown> | null = null;
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (sessionUser ? { user: sessionUser } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { videoEmbedUrl, videoLinkError, isDirectVideoFile } from "@/lib/videoTeaser";
import { buildVideoTeaserHtml } from "@/lib/themeEngine/shared";
import { buildUniversalGallerySection } from "@/lib/themeEngine/universalSections";
import { prepareTeaserVideo } from "@/lib/videoOptimizer";
import { invalidateSettingsCache, parseTeaserVideoMb, parseTeaserVideoSeconds } from "@/lib/settings";
import { POST as uploadPost } from "@/app/api/client/upload/route";
import { PUT as invitationPut } from "@/app/api/client/invitations/[id]/route";
import { POST as saveSettings } from "@/app/api/admin/settings/route";
import { GET as publicSettings } from "@/app/api/public/settings/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const FFMPEG = [process.env.FFMPEG_PATH, path.join(os.homedir(), ".local", "node", "bin", "ffmpeg"), "/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"]
  .filter((p): p is string => Boolean(p))
  .find((p) => fs.existsSync(p));
const FFPROBE = FFMPEG ? path.join(path.dirname(FFMPEG), "ffprobe") : undefined;
const HAS_FFMPEG = Boolean(FFMPEG && FFPROBE && fs.existsSync(FFPROBE));

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "vitest-teaser-"));

/** Membuat video uji dengan ffmpeg dan mengembalikan isinya. */
function makeVideo(name: string, args: string[]): Buffer {
  const out = path.join(workDir, name);
  execFileSync(FFMPEG!, ["-y", "-v", "error", ...args, out]);
  return fs.readFileSync(out);
}

const testSrc = (seconds: number, size = "1280x720") => ["-f", "lavfi", "-i", `testsrc=duration=${seconds}:size=${size}:rate=30`];
const tone = (seconds: number) => ["-f", "lavfi", "-i", `sine=frequency=440:duration=${seconds}`];

function probe(buffer: Buffer): { streams: Array<Record<string, unknown>>; format: { tags?: Record<string, string> } } {
  const file = path.join(workDir, `probe_${Date.now()}.mp4`);
  fs.writeFileSync(file, buffer);
  return JSON.parse(execFileSync(FFPROBE!, ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).toString());
}

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

describe("aturan tautan Video Teaser", () => {
  it("mengenali YouTube (termasuk Shorts dan Live) dan Vimeo", () => {
    expect(videoEmbedUrl("https://youtu.be/abcdefghijk")).toBe("https://www.youtube.com/embed/abcdefghijk?enablejsapi=1&rel=0");
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=abcdefghijk&t=10")).toContain("/embed/abcdefghijk");
    expect(videoEmbedUrl("https://youtube.com/shorts/abcdefghijk")).toContain("/embed/abcdefghijk");
    expect(videoEmbedUrl("https://www.youtube.com/live/abcdefghijk")).toContain("/embed/abcdefghijk");
    expect(videoEmbedUrl("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
    expect(videoEmbedUrl("https://drive.google.com/file/d/abc/view")).toBeNull();
  });

  it("menolak Google Drive dengan pesan khusus dan tautan lain dengan pesan umum", () => {
    expect(videoLinkError("")).toBeNull();
    expect(videoLinkError("https://youtu.be/abcdefghijk")).toBeNull();
    expect(videoLinkError("https://drive.google.com/file/d/1AbC/view?usp=sharing")).toMatch(/Google Drive/);
    expect(videoLinkError("drive.google.com/file/d/1AbC/view")).toMatch(/Google Drive/);
    expect(videoLinkError("https://instagram.com/reel/xyz")).toMatch(/tidak dikenali/);
  });

  it("berkas video langsung dikenali dari ekstensi path, bukan dari query", () => {
    expect(isDirectVideoFile("/uploads/invitations/x/video-teaser.mp4?t=1")).toBe(true);
    expect(isDirectVideoFile("https://cdn.example.com/invitations/x/video-teaser.webm")).toBe(true);
    expect(isDirectVideoFile("https://drive.google.com/file/d/abc/view?x=.mp4")).toBe(false);
  });

  it("batas admin di luar rentang kembali ke bawaan 30 MB dan 180 detik", () => {
    expect(parseTeaserVideoMb(undefined)).toBe(30);
    expect(parseTeaserVideoMb("4")).toBe(30);
    expect(parseTeaserVideoMb("40")).toBe(40);
    expect(parseTeaserVideoMb("91")).toBe(30);
    expect(parseTeaserVideoSeconds("abc")).toBe(180);
    expect(parseTeaserVideoSeconds("240")).toBe(240);
  });
});

describe("pemutar Video Teaser di mesin tema", () => {
  it("YouTube menjadi iframe; Google Drive tidak dirender sama sekali", () => {
    expect(buildVideoTeaserHtml("https://youtu.be/abcdefghijk", "", "Teaser")).toContain('src="https://www.youtube.com/embed/abcdefghijk');
    expect(buildVideoTeaserHtml("https://drive.google.com/file/d/1AbC/view?usp=sharing", "", "Teaser")).toBe("");
    expect(buildVideoTeaserHtml("javascript:alert(1)", "", "Teaser")).toBe("");
  });

  it("berkas unggahan menjadi <video> dengan poster dan preload=metadata", () => {
    const html = buildVideoTeaserHtml("/uploads/invitations/inv1/video-teaser.mp4?t=1", "/uploads/invitations/inv1/video-teaser-poster.webp?t=1", "Teaser");
    expect(html).toContain('preload="metadata"');
    expect(html).toContain('poster="/uploads/invitations/inv1/video-teaser-poster.webp?t=1"');
    expect(html).toContain('<source src="/uploads/invitations/inv1/video-teaser.mp4?t=1" type="video/mp4">');
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it("galeri mode Personal/Acara tampil dengan video walau belum ada foto", () => {
    const video = buildVideoTeaserHtml("https://vimeo.com/123456789", "", "Dokumentasi Momen");
    const onlyVideo = buildUniversalGallerySection([], "Dokumentasi Momen", true, "grid", "id", video);
    expect(onlyVideo).toContain("player.vimeo.com/video/123456789");
    expect(onlyVideo).not.toContain("momentsGridContainer");
    expect(buildUniversalGallerySection([], "Dokumentasi Momen", true, "grid", "id", "")).toBe("");
    expect(buildUniversalGallerySection(["/a.webp"], "Dokumentasi Momen", false, "grid", "id", video)).toBe("");
    const both = buildUniversalGallerySection(["/a.webp"], "Dokumentasi Momen", true, "grid", "id", video);
    expect(both.indexOf("player.vimeo.com")).toBeLessThan(both.indexOf("momentsGridContainer"));
  });
});

describe.skipIf(!HAS_FFMPEG)("prepareTeaserVideo memeriksa lalu me-remux tanpa enkode ulang", () => {
  it("H.264 + AAC diterima: moov dipindah ke depan, metadata lokasi dibuang, aliran tidak dienkode ulang", async () => {
    const input = makeVideo("ok.mov", [
      ...testSrc(4), ...tone(4),
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
      "-metadata", "location=+12.3456+056.7890/", "-metadata", "title=rahasia",
    ]);
    const out = await prepareTeaserVideo(input, "vitest-teaser", 180);
    expect(out.durationSec).toBeGreaterThan(3.5);
    expect(out.mp4.indexOf("moov")).toBeLessThan(out.mp4.indexOf("mdat"));
    expect(out.posterWebp.subarray(8, 12).toString()).toBe("WEBP");
    const info = probe(out.mp4);
    expect(info.streams.map((s) => s.codec_name).sort()).toEqual(["aac", "h264"]);
    expect(info.format.tags?.location).toBeUndefined();
    expect(info.format.tags?.title).toBeUndefined();
    // Tanpa enkode ulang: jumlah frame sama dan ukuran berkas hampir sama (hanya kontainer yang berubah).
    const inVideo = probe(input).streams.find((s) => s.codec_type === "video")!;
    const outVideo = info.streams.find((s) => s.codec_type === "video")!;
    expect(outVideo.nb_frames).toBe(inVideo.nb_frames);
    expect(Math.abs(out.mp4.length - input.length) / input.length).toBeLessThan(0.05);
  }, 60_000);

  it("video tanpa audio diterima", async () => {
    const out = await prepareTeaserVideo(makeVideo("mute.mp4", [...testSrc(3), "-c:v", "libx264", "-pix_fmt", "yuv420p"]), "vitest-teaser", 180);
    expect(probe(out.mp4).streams).toHaveLength(1);
  }, 60_000);

  it("rotasi rekaman ponsel tetap terbawa setelah remux", async () => {
    // ffmpeg 6 mengabaikan `-metadata:s:v rotate=`; matriks tampilan (cara ponsel menyimpan rotasi) dipasang lewat -display_rotation.
    makeVideo("rot-base.mp4", [...testSrc(3), "-c:v", "libx264", "-pix_fmt", "yuv420p"]);
    const input = makeVideo("rot.mp4", ["-display_rotation", "90", "-i", path.join(workDir, "rot-base.mp4"), "-c", "copy"]);
    const out = await prepareTeaserVideo(input, "vitest-teaser", 180);
    const stream = probe(out.mp4).streams[0] as { side_data_list?: Array<{ rotation?: number }>; tags?: { rotate?: string } };
    const rotation = stream.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? Number(stream.tags?.rotate);
    expect(Math.abs(Number(rotation))).toBe(90);
  }, 60_000);

  it("HEVC ditolak dengan pesan rekaman iPhone", async () => {
    const input = makeVideo("hevc.mp4", [...testSrc(2), "-c:v", "libx265", "-pix_fmt", "yuv420p", "-tag:v", "hvc1"]);
    await expect(prepareTeaserVideo(input, "vitest-teaser", 180)).rejects.toMatchObject({ status: 422, message: expect.stringMatching(/HEVC/) });
  }, 60_000);

  it("H.264 10-bit, VP9, dan audio bukan AAC ditolak", async () => {
    const tenBit = makeVideo("10bit.mp4", [...testSrc(2), "-c:v", "libx264", "-pix_fmt", "yuv420p10le"]);
    await expect(prepareTeaserVideo(tenBit, "vitest-teaser", 180)).rejects.toMatchObject({ status: 422 });
    const vp9 = makeVideo("vp9.webm", [...testSrc(2), "-c:v", "libvpx-vp9", "-b:v", "200k"]);
    await expect(prepareTeaserVideo(vp9, "vitest-teaser", 180)).rejects.toMatchObject({ status: 422 });
    const mp3Audio = makeVideo("mp3audio.mov", [...testSrc(2), ...tone(2), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "libmp3lame", "-shortest"]);
    await expect(prepareTeaserVideo(mp3Audio, "vitest-teaser", 180)).rejects.toMatchObject({ status: 422, message: expect.stringMatching(/suara/) });
  }, 90_000);

  it("durasi dan resolusi di atas batas ditolak dengan angka yang jelas", async () => {
    const long = makeVideo("long.mp4", [...testSrc(20, "320x180"), "-c:v", "libx264", "-pix_fmt", "yuv420p"]);
    await expect(prepareTeaserVideo(long, "vitest-teaser", 15)).rejects.toMatchObject({ status: 422, message: "Durasi video 20 detik, batasnya 15 detik. Potong dulu videonya." });
    const big = makeVideo("big.mp4", [...testSrc(1, "2560x1440"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "ultrafast"]);
    await expect(prepareTeaserVideo(big, "vitest-teaser", 180)).rejects.toMatchObject({ status: 422, message: expect.stringMatching(/Resolusi/) });
  }, 90_000);

  it("berkas rusak ditolak", async () => {
    await expect(prepareTeaserVideo(Buffer.from("bukan video".repeat(100)), "vitest-teaser", 180)).rejects.toMatchObject({ status: 422 });
  });
});

describe.skipIf(!IS_TEST_DB)("rute unggah dan simpan Video Teaser", () => {
  const TAG = `vitest_teaser_${Date.now()}`;
  const users: string[] = [];
  const invitations: string[] = [];
  let ipSeq = 0;

  async function makeInvitation(opts: { isFreeDraft?: boolean; featureSettings?: Record<string, unknown> } = {}) {
    const n = users.length;
    const user = await prisma.user.create({ data: { email: `${TAG}_${n}@t.local`, name: "Klien" } });
    users.push(user.id);
    const order = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: `${TAG}-${n}`, planType: "TIER_2", amount: 150000, status: "PAID", orderType: "NEW", paidAt: new Date() },
    });
    const inv = await prisma.invitation.create({
      data: {
        userId: user.id,
        orderId: order.id,
        invitationSlug: `${TAG}-${n}`,
        participantsJson: { groom: { name: "Raka" }, bride: { name: "Dewi" } },
        status: "DRAFT",
        isFreeDraft: opts.isFreeDraft ?? false,
        featureSettings: (opts.featureSettings ?? {}) as never,
        eventData: [{ title: "Resepsi", date: "2099-01-10", startTime: "10:00", timezone: "WITA", isPrimary: true }],
      },
    });
    invitations.push(inv.id);
    sessionUser = { id: user.id, role: "CLIENT", isAdmin: false, permissions: [] };
    return inv;
  }

  const upload = (invitationId: string, file: Buffer, name = "teaser.mp4") => {
    const form = new FormData();
    form.set("file", new File([new Uint8Array(file)], name, { type: "video/mp4" }));
    form.set("invitationId", invitationId);
    form.set("slot", "VIDEO_TEASER");
    return uploadPost(new NextRequest("http://localhost/api/client/upload", { method: "POST", body: form, headers: { "cf-connecting-ip": `10.8.0.${++ipSeq}` } }));
  };
  const saveTeaser = (id: string, featureSettings: Record<string, unknown>) =>
    invitationPut(
      new NextRequest(`http://localhost/api/client/invitations/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ featureSettings }) }) as never,
      { params: Promise.resolve({ id }) },
    );

  beforeAll(async () => {
    await prisma.adminSetting.deleteMany({ where: { key: { in: ["max_teaser_video_mb", "max_teaser_video_seconds"] } } });
    invalidateSettingsCache();
  });

  afterAll(async () => {
    sessionUser = null;
    await prisma.adminSetting.deleteMany({ where: { key: { in: ["max_teaser_video_mb", "max_teaser_video_seconds"] } } });
    invalidateSettingsCache();
    for (const id of invitations) fs.rmSync(path.join(process.cwd(), "public", "uploads", "invitations", id), { recursive: true, force: true });
    await prisma.invitation.deleteMany({ where: { id: { in: invitations } } });
    await prisma.order.deleteMany({ where: { userId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.$disconnect();
    await pool.end();
  });

  it.skipIf(!HAS_FFMPEG)("unggahan teaser tersimpan sebagai video + poster, lalu boleh disimpan ke featureSettings", async () => {
    const inv = await makeInvitation();
    const res = await upload(inv.id, makeVideo("route-ok.mp4", [...testSrc(3), ...tone(3), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest"]));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.url).toMatch(new RegExp(`/uploads/invitations/${inv.id}/video-teaser\\.mp4\\?t=\\d+$`));
    expect(body.posterUrl).toMatch(new RegExp(`/uploads/invitations/${inv.id}/video-teaser-poster\\.webp\\?t=\\d+$`));
    const dir = path.join(process.cwd(), "public", "uploads", "invitations", inv.id);
    expect(fs.existsSync(path.join(dir, "video-teaser.mp4"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "video-teaser-poster.webp"))).toBe(true);

    expect((await saveTeaser(inv.id, { videoGalleryUrl: body.url, videoGalleryPoster: body.posterUrl })).status).toBe(200);

    // Mengganti dengan tautan YouTube selama DRAFT menghapus berkas unggahan lama.
    expect((await saveTeaser(inv.id, { videoGalleryUrl: "https://youtu.be/abcdefghijk", videoGalleryPoster: "" })).status).toBe(200);
    expect(fs.existsSync(path.join(dir, "video-teaser.mp4"))).toBe(false);
    expect(fs.existsSync(path.join(dir, "video-teaser-poster.webp"))).toBe(false);
  }, 60_000);

  it.skipIf(!HAS_FFMPEG)("ukuran di atas batas admin ditolak sebelum diproses", async () => {
    await prisma.adminSetting.upsert({ where: { key: "max_teaser_video_mb" }, create: { key: "max_teaser_video_mb", value: "5" }, update: { value: "5" } });
    invalidateSettingsCache();
    const inv = await makeInvitation();
    const valid = makeVideo("route-pad.mp4", [...testSrc(1, "320x180"), "-c:v", "libx264", "-pix_fmt", "yuv420p"]);
    const padded = Buffer.concat([valid, Buffer.alloc(6 * 1024 * 1024)]);
    const res = await upload(inv.id, padded);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/batasnya 5 MB/);
    await prisma.adminSetting.deleteMany({ where: { key: "max_teaser_video_mb" } });
    invalidateSettingsCache();
  }, 60_000);

  it("draf gratis tidak bisa mengunggah video, slot teaser menolak gambar", async () => {
    const free = await makeInvitation({ isFreeDraft: true });
    const mp4Header = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypmp42"), Buffer.alloc(64)]);
    expect((await upload(free.id, mp4Header)).status).toBe(403);
    const inv = await makeInvitation();
    const form = new FormData();
    form.set("file", new File([new Uint8Array(Buffer.from("x"))], "foto.png", { type: "image/png" }));
    form.set("invitationId", inv.id);
    form.set("slot", "VIDEO_TEASER");
    const res = await uploadPost(new NextRequest("http://localhost/api/client/upload", { method: "POST", body: form, headers: { "cf-connecting-ip": `10.8.1.${++ipSeq}` } }));
    expect(res.status).toBe(400);
  });

  it("simpan menolak Google Drive dan berkas milik undangan lain, menerima YouTube", async () => {
    const other = await makeInvitation();
    const inv = await makeInvitation();
    const drive = await saveTeaser(inv.id, { videoGalleryUrl: "https://drive.google.com/file/d/1AbC/view?usp=sharing" });
    expect(drive.status).toBe(400);
    expect(await drive.json()).toMatchObject({ code: "VIDEO_TEASER_INVALID", error: expect.stringMatching(/Google Drive/) });
    const foreign = await saveTeaser(inv.id, { videoGalleryUrl: `/uploads/invitations/${other.id}/video-teaser.mp4` });
    expect(foreign.status).toBe(400);
    expect((await saveTeaser(inv.id, { videoGalleryUrl: "https://youtu.be/abcdefghijk" })).status).toBe(200);
  });

  it("admin hanya bisa menyimpan batas Video Teaser di dalam rentang", async () => {
    const admin = await prisma.admin.create({ data: { username: TAG, email: `${TAG}_admin@t.local`, name: "Admin Uji", role: "SUPER_ADMIN", permissions: [] } });
    try {
      sessionUser = { id: admin.id, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };
      const save = (key: string, value: string) =>
        saveSettings(new NextRequest("http://localhost/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ key, value, group: "platform" }]) }));
      expect((await save("max_teaser_video_mb", "91")).status).toBe(400);
      expect((await save("max_teaser_video_seconds", "10")).status).toBe(400);
      expect((await save("max_teaser_video_mb", " 40 ")).status).toBe(200);
      expect((await prisma.adminSetting.findUnique({ where: { key: "max_teaser_video_mb" } }))?.value).toBe("40");
      invalidateSettingsCache();
      expect((await (await publicSettings()).json()).max_teaser_video_mb).toBe(40);
    } finally {
      await prisma.admin.delete({ where: { id: admin.id } });
      await prisma.adminSetting.deleteMany({ where: { key: { in: ["max_teaser_video_mb", "max_teaser_video_seconds"] } } });
      invalidateSettingsCache();
    }
  });

  it("tautan Drive lama yang tidak diubah tidak menggagalkan simpan bagian lain", async () => {
    const inv = await makeInvitation({ featureSettings: { videoGalleryUrl: "https://drive.google.com/file/d/1AbC/view" } });
    const res = await saveTeaser(inv.id, { videoGalleryUrl: "https://drive.google.com/file/d/1AbC/view", showGallery: true });
    expect(res.status).toBe(200);
  });
});
