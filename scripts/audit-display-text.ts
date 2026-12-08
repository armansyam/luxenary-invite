/**
 * Audit teks tampilan (nama mempelai, nama tokoh, judul acara) di ponsel. Setiap master dirender dengan nama pendek,
 * sedang, dan panjang, dibuka di Chrome headless pada 360/390/430 px, lalu setiap elemen yang memuat nama diukur.
 *
 * Teks tampilan (>= 20px di salah satu lebar) harus diskala, bukan mengalir: patahan barisnya sama di semua lebar
 * ponsel. Teks isi yang lebih kecil boleh mengalir. Temuan:
 *   PATAH    satu nama orang terbelah ke dua baris ("A. Syah-/rul"); judul acara boleh pindah baris di antara kata
 *   MENGALIR jumlah baris berbeda antara 360/390/430 px (batas minimal clamp(), atau wadah ber-max-width px)
 *   BESAR    ukuran huruf di 390 px melebihi --max-ratio (bawaan 0.10) dari lebar layar
 *   MELUBER  kotak teks keluar dari layar
 *   TABRAK   huruf nama menimpa huruf teks lain yang terlihat (opasitas >= 0.3) di lapisan yang sama
 *
 *   npx tsx scripts/audit-display-text.ts [--theme=a,b] [--max-ratio=0.10] [--out=laporan.json] [--strict]
 *
 * Butuh DATABASE_URL luxenary_test dan Chrome (CHROME_PATH). --strict: exit 1 bila ada temuan.
 */
import fs from "fs";
import { arg, FREEZE, listMasters, requireTestDatabase, startChrome, startRenderServer, type MasterFile } from "./masterHarness";
import { buildDemoInvitation } from "../lib/demoInvitation";
import { pool } from "../lib/prisma";

const WIDTHS = [360, 390, 430] as const;
const MAX_RATIO = Number(arg("max-ratio") || 0.1);
// Di bawah ukuran ini teks dianggap teks isi: boleh mengalir, hanya MELUBER dan TABRAK yang berlaku.
const DISPLAY_MIN_PX = 20;

// names: nama orang yang tidak boleh terbelah. phrases: judul acara dan nama lengkap bergelar, boleh pindah baris di antara
// kata asal jumlah barisnya sama di setiap lebar.
interface NameCase { tag: string; custom: Record<string, string>; names: string[]; phrases: string[] }

function nameCases(eventType: string): NameCase[] {
  if (eventType === "PERSONAL") {
    return [
      { tag: "pendek", custom: { personName: "Sri", personNickname: "Sri" }, names: ["Sri"], phrases: [] },
      { tag: "sedang", custom: { personName: "Aisyah Ramadhani", personNickname: "Aisyah" }, names: ["Aisyah Ramadhani", "Aisyah"], phrases: [] },
      { tag: "panjang", custom: { personName: "Muhammad Rizky Pratama", personNickname: "Rizky Pratama" }, names: ["Muhammad Rizky Pratama", "Rizky Pratama"], phrases: [] },
    ];
  }
  if (eventType === "EVENT") {
    return [
      { tag: "pendek", custom: { eventTitle: "Reuni 2026" }, names: [], phrases: ["Reuni 2026"] },
      { tag: "sedang", custom: { eventTitle: "Grand Opening Luxvite" }, names: [], phrases: ["Grand Opening Luxvite"] },
      { tag: "panjang", custom: { eventTitle: "Seminar Nasional Ekonomi Digital Makassar" }, names: [], phrases: ["Seminar Nasional Ekonomi Digital Makassar"] },
    ];
  }
  return [
    { tag: "pendek", custom: { groomName: "Ali", brideName: "Sri", groomDisplayName: "Ali Akbar", brideDisplayName: "Sri Wahyuni" }, names: ["Ali", "Sri"], phrases: ["Ali Akbar", "Sri Wahyuni"] },
    { tag: "sedang", custom: { groomName: "A. Syahrul", brideName: "Eriskah", groomDisplayName: "Andi Syahrul Putra, S.T.", brideDisplayName: "Eriskah Maharani, S.Pd." }, names: ["A. Syahrul", "Eriskah"], phrases: ["Andi Syahrul Putra, S.T.", "Eriskah Maharani, S.Pd."] },
    { tag: "panjang", custom: { groomName: "Muhammad Rizky", brideName: "Nurul Aisyah", groomDisplayName: "Muhammad Rizky Ramadhan, S.Kom.", brideDisplayName: "Nurul Aisyah Rahmawati, S.E." }, names: ["Muhammad Rizky", "Nurul Aisyah"], phrases: ["Muhammad Rizky Ramadhan, S.Kom.", "Nurul Aisyah Rahmawati, S.E."] },
  ];
}

interface Measured { key: string; text: string; fontSize: number; lines: number; brokenName: string | null; overflow: boolean; hits: string[] }

/** Dijalankan di halaman: elemen terkecil yang isinya praktis hanya nama, beserta ukuran dan jumlah barisnya. */
const MEASURE = (names: string[], phrases: string[]) => `(() => {
  const names = ${JSON.stringify(names)};
  const phrases = ${JSON.stringify(phrases)};
  const all = [...names, ...phrases];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
    }
    return true;
  };
  const effectiveOpacity = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  // Sampul tetap (position: fixed) menutupi hero di bawahnya: teks di lapisan berbeda tidak dihitung bertabrakan.
  const layerOf = (el) => { for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).position === "fixed") return e; return document.body; };
  const lineTops = (rects, lh) => { const tops = []; for (const r of rects) { if (r.width < 1) continue; if (!tops.some((t) => Math.abs(t - r.top) < lh / 2)) tops.push(r.top); } return tops.length; };
  // Pemilik (untuk baris dan tabrakan) -> elemen yang langsung memuat teks nama (untuk ukuran huruf): pembungkus
  // seperti div.journey-footer bisa 16px sementara nama di span 2.4rem di dalamnya.
  const owners = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent || "";
    const found = all.filter((nm) => t.includes(nm));
    if (!found.length) continue;
    let el = n.parentElement;
    if (!el || /^(SCRIPT|STYLE|TITLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
    const holder = el;
    const phrase = phrases.find((p) => found.includes(p));
    const budget = (phrase ? phrase.length : names.join(" & ").length) + 12;
    while (el.parentElement && el.parentElement !== document.body && (el.parentElement.textContent || "").replace(/\\s+/g, " ").trim().length <= budget) el = el.parentElement;
    if (!owners.has(el)) owners.set(el, holder);
  }
  const textLeaves = [...document.querySelectorAll("body *")].filter((e) => !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|svg|SVG)$/.test(e.tagName) && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 1) && visible(e) && effectiveOpacity(e) >= 0.3);
  const out = [];
  for (const [el, holder] of owners) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(holder);
    const fs = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight) || fs * 1.2;
    // Baris dihitung dari teks seukuran nama saja: pemilik bisa ikut memuat label kecil ("Tasyakuran Aqiqah" di atas nama).
    const nameRects = [];
    const w1 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w1.nextNode(); n; n = w1.nextNode()) {
      if (!n.textContent.trim() || !n.parentElement || parseFloat(getComputedStyle(n.parentElement).fontSize) < fs * 0.6) continue;
      const r = document.createRange(); r.selectNodeContents(n); nameRects.push(...r.getClientRects());
    }
    const lines = lineTops(nameRects, lh);
    let brokenName = null;
    const w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w2.nextNode(); n && !brokenName; n = w2.nextNode()) {
      for (const nm of names) {
        const i = (n.textContent || "").indexOf(nm);
        if (i < 0) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + nm.length);
        if (lineTops([...r.getClientRects()], lh) > 1) brokenName = nm;
      }
    }
    const box = el.getBoundingClientRect();
    const overflow = box.left < -1 || box.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2;
    const hits = [];
    const layer = layerOf(el);
    // Kotak huruf (Range), bukan kotak elemen: line-height besar membuat kotak elemen bertumpuk walau hurufnya berjauhan.
    const glyphs = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((r) => r.width > 1 && r.height > 1); };
    const mine = glyphs(el);
    const collides = (a, b) => {
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return ix > 4 && iy > 4 && ix * iy > 0.15 * Math.min(a.width * a.height, b.width * b.height);
    };
    for (const other of textLeaves) {
      if (other === el || el.contains(other) || other.contains(el) || layerOf(other) !== layer) continue;
      const theirs = glyphs(other);
      if (mine.some((a) => theirs.some((b) => collides(a, b)))) hits.push(((other.className && other.className.baseVal === undefined ? String(other.className) : other.tagName) || other.tagName).trim().split(/\\s+/)[0] + ": " + other.textContent.trim().slice(0, 30));
    }
    const sec = el.closest("section[id], [class*=cover], header, footer, aside");
    const cls = String(el.className && el.className.baseVal === undefined ? el.className : "").trim().split(/\\s+/)[0];
    out.push({ key: (sec ? (sec.id || String(sec.className).split(" ")[0]) : "-") + ">" + el.tagName.toLowerCase() + (cls ? "." + cls : ""), text: el.textContent.replace(/\\s+/g, " ").trim().slice(0, 60), fontSize: Math.round(fs * 10) / 10, lines, brokenName, overflow, hits: hits.slice(0, 3) });
  }
  return out;
})()`;

interface Finding { theme: string; mode: string; nameCase: string; key: string; text: string; problems: string[]; sizes: Record<number, number>; lines: Record<number, number> }

async function main() {
  requireTestDatabase();
  const only = arg("theme")?.split(",");
  const masters = listMasters().filter((m) => !only || only.includes(m.id));
  const renderer = await startRenderServer();
  const { cdp, close } = await startChrome();
  await cdp.send("Emulation.setScriptExecutionDisabled", { value: true });
  const findings: Finding[] = [];
  const clean: string[] = [];
  try {
    for (const m of masters) {
      const source = fs.readFileSync(m.rel, "utf8");
      let themeFindings = 0;
      for (const c of nameCases(m.eventType)) {
        const inv = { ...buildDemoInvitation(m.id, c.custom, m.eventType), id: `audit-${m.id}` };
        const url = await renderer.render(m as MasterFile, source, `text-${c.tag}`, FREEZE, inv as never);
        const perWidth = new Map<number, Measured[]>();
        for (const w of WIDTHS) {
          await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: true });
          await cdp.goto(url, 250);
          perWidth.set(w, await cdp.eval<Measured[]>(MEASURE(c.names, c.phrases)));
        }
        const keys = new Set(WIDTHS.flatMap((w) => perWidth.get(w)!.map((x) => x.key)));
        for (const key of keys) {
          const at = (w: number) => perWidth.get(w)!.find((x) => x.key === key);
          const problems: string[] = [];
          const ref = at(390) ?? at(360) ?? at(430)!;
          const display = Math.max(...WIDTHS.map((w) => at(w)?.fontSize ?? 0)) >= DISPLAY_MIN_PX;
          for (const w of WIDTHS) {
            const x = at(w);
            if (!x) continue;
            if (display && x.brokenName && c.tag !== "panjang") problems.push(`PATAH@${w} "${x.brokenName}"`);
            if (x.overflow) problems.push(`MELUBER@${w}`);
          }
          // Dua arah: batas minimal clamp() menambah baris di 360; wadah ber-max-width px menambah baris di 430.
          const lineCounts = WIDTHS.map((w) => at(w)?.lines ?? 0).filter(Boolean);
          if (display && new Set(lineCounts).size > 1) problems.push(`MENGALIR ${WIDTHS.map((w) => at(w)?.lines ?? "-").join("/")} baris`);
          if (at(390) && at(390)!.fontSize / 390 > MAX_RATIO) problems.push(`BESAR ${at(390)!.fontSize}px (${Math.round((at(390)!.fontSize / 390) * 100)}%)`);
          if (ref.hits.length) problems.push(`TABRAK ${ref.hits.join(" | ")}`);
          if (!problems.length) continue;
          themeFindings++;
          findings.push({
            theme: m.id, mode: m.eventType, nameCase: c.tag, key, text: ref.text, problems: [...new Set(problems)],
            sizes: Object.fromEntries(WIDTHS.map((w) => [w, at(w)?.fontSize ?? 0])),
            lines: Object.fromEntries(WIDTHS.map((w) => [w, at(w)?.lines ?? 0])),
          });
        }
      }
      if (!themeFindings) clean.push(m.id);
      console.log(`${themeFindings ? "TEMUAN" : "LOLOS "} ${m.id} (${themeFindings})`);
    }
  } finally {
    await close();
    await renderer.close();
    await pool.end();
  }
  console.log("");
  for (const f of findings) console.log(`${f.theme} [${f.nameCase}] ${f.key} "${f.text}"\n    ${f.problems.join("; ")}  | px ${WIDTHS.map((w) => f.sizes[w]).join("/")}  | baris ${WIDTHS.map((w) => f.lines[w]).join("/")}`);
  const failedThemes = new Set(findings.map((f) => f.theme));
  console.log(`\n${masters.length} master diperiksa; ${clean.length} lolos; ${failedThemes.size} dengan temuan; ${findings.length} temuan.`);
  const out = arg("out");
  if (out) fs.writeFileSync(out, JSON.stringify({ maxRatio: MAX_RATIO, findings, clean }, null, 2));
  if (process.argv.includes("--strict") && findings.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
