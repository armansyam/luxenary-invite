/**
 * Lint master tema tulisan tangan sebelum sync/commit:
 *   1. setiap token `{{x}}` / `{{#if x}}` / `{{#unless x}}` dikirim composer untuk jenis acara master itu;
 *   2. master punya deklarasi slot media di lib/themeMediaSlotsCatalog.json (tanpa deklarasi Studio menampilkan
 *      semua form upload, termasuk slot yang tidak pernah dirender tema).
 *
 *   npm run themes:lint                          semua master + blueprint
 *   npm run themes:lint -- --file=themes/wedding/modern/nama.html
 *
 * Butuh DATABASE_URL ke database luxenary_test (composer membaca baris Theme). Exit 1 bila ada temuan.
 * Slot yang benar-benar terlihat diperiksa terpisah dengan Chrome: scripts/audit-slot-visibility.ts --proposal=...
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { composeInvitationData } from "../lib/themeEngine";
import { buildDemoInvitation } from "../lib/demoInvitation";
import { getCatalogMediaSlots } from "../lib/themeMediaSlotsCatalog";
import { unknownThemeTokens } from "../lib/themeTokenLint";
import { arg, listMasters, requireTestDatabase } from "./masterHarness";

const EVENT_OF_DIR: Record<string, string> = { wedding: "WEDDING", personal: "PERSONAL", event: "EVENT" };

interface Target { id: string; rel: string; eventType: string; blueprint: boolean }

function targetOf(rel: string): Target {
  const parts = path.normalize(rel).split(path.sep);
  const at = parts.indexOf("themes");
  const blueprint = parts[at + 1] === "_blueprints";
  const eventType = EVENT_OF_DIR[parts[at + (blueprint ? 2 : 1)]];
  if (at < 0 || !eventType) throw new Error(`${rel}: berkas harus berada di themes/<wedding|personal|event>/... atau themes/_blueprints/<mode>/`);
  return { id: path.basename(rel, ".html"), rel, eventType, blueprint };
}

function allTargets(): Target[] {
  const blueprints = Object.keys(EVENT_OF_DIR).flatMap((mode) => {
    const dir = path.join("themes", "_blueprints", mode);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => targetOf(path.join(dir, f))) : [];
  });
  return [...listMasters().map((m) => ({ ...m, blueprint: false })), ...blueprints];
}

async function main() {
  requireTestDatabase();
  const file = arg("file");
  const targets = file ? [targetOf(file)] : allTargets();
  let problems = 0;
  for (const t of targets) {
    const html = fs.readFileSync(t.rel, "utf8");
    const data = await composeInvitationData({ ...buildDemoInvitation(t.id, undefined, t.eventType), id: `demo-${t.id}` });
    const findings = unknownThemeTokens(html, data).map((tok) => `token {{${tok}}} tidak dikirim composer ${t.eventType}`);
    if (!t.blueprint && !getCatalogMediaSlots(t.id)) findings.push("belum ada deklarasi slot media di lib/themeMediaSlotsCatalog.json");
    problems += findings.length;
    if (findings.length || file) console.log(`${findings.length ? "GAGAL" : "LOLOS"} ${t.rel}`);
    findings.forEach((f) => console.log(`      ${f}`));
  }
  console.log(`\n${targets.length} berkas diperiksa, ${problems} temuan.`);
  process.exit(problems ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
