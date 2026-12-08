import "dotenv/config";
import { prisma, pool } from "../lib/prisma";
import { Prisma, type ThemeCategory } from "@prisma/client";
import fs from "fs";
import path from "path";
import { THEME_EVENT_FOLDERS } from "../lib/themePaths";
import { getCatalogMediaSlots } from "../lib/themeMediaSlotsCatalog";
import { THEME_MAP } from "../lib/renderTemplate";
import { resolveSubEventMeta } from "../lib/invitationUtils";

async function main() {
  const themesDir = path.join(process.cwd(), "themes");
  const EVENT_FOLDERS = THEME_EVENT_FOLDERS;
  const STYLE_FOLDERS: Array<{ name: string; category: ThemeCategory; series: string }> = [
    { name: "minimalist", category: "minimalist", series: "Minimalist" },
    { name: "modern", category: "modern", series: "Modern" },
    { name: "traditional", category: "traditional", series: "Traditional" },
  ];

  const discovered: Array<{ id: string; name: string; category: ThemeCategory; series: string; eventType: any }> = [];

  for (const { eventFolder, eventType } of EVENT_FOLDERS) {
    for (const style of STYLE_FOLDERS) {
      const targetDir = path.join(themesDir, eventFolder, style.name);
      if (!fs.existsSync(targetDir)) continue;

      const files = fs.readdirSync(targetDir);
      for (const file of files) {
        if (!file.endsWith(".html") || file.includes("blueprint")) continue;
        const id = file.replace(".html", "").toLowerCase();
        if (discovered.some((d) => d.id === id)) continue;

        const formattedName = id
          .split(/[-_]/)
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(" ");

        discovered.push({
          id,
          name: formattedName,
          category: style.category,
          series: style.series,
          eventType,
        });
      }
    }
  }

  console.log(`Discovered ${discovered.length} themes on disk.`);

  for (let i = 0; i < discovered.length; i++) {
    const d = discovered[i];
    const existing = await prisma.theme.findUnique({ where: { id: d.id } });
    const catalogMediaSlots = getCatalogMediaSlots(d.id);
    const shouldSeedMediaSlots = Boolean(catalogMediaSlots && (!existing || existing.mediaSlots === null));
    const defaultSubEvent = THEME_MAP[d.id]?.subEvent ?? null;
    const shouldSeedSubEvent = Boolean(defaultSubEvent && (!existing || existing.subEvent === null));
    // Tanpa deklarasi slot Studio menampilkan semua form unggah, termasuk slot yang tidak pernah dirender tema. Berkas yang
    // hanya ada di server tidak punya entri katalog, jadi tema baru seperti itu menunggu deklarasi di Editor Master.
    const activeOnCreate = catalogMediaSlots !== null;

    // Nama, urutan, subEvent, dan status aktif yang diubah admin lewat panel dipertahankan; skrip ini berjalan di setiap deploy.
    // mediaSlots & subEvent hanya diisi otomatis bila kolomnya masih null.
    await prisma.theme.upsert({
      where: { id: d.id },
      update: {
        category: d.category,
        // "DRAFT_REVIEW" menandai draf yang belum dirilis (tab Draft Themes); perilisan oleh admin yang menggantinya.
        series: existing?.series === "DRAFT_REVIEW" ? "DRAFT_REVIEW" : d.series,
        eventType: d.eventType,
        ...(existing ? {} : { isActive: activeOnCreate }),
        ...(shouldSeedSubEvent ? { subEvent: defaultSubEvent } : {}),
        ...(shouldSeedMediaSlots && catalogMediaSlots
          ? { mediaSlots: catalogMediaSlots as unknown as Prisma.InputJsonValue }
          : {}),
      },
      create: {
        id: d.id,
        name: d.name,
        category: d.category,
        series: d.series,
        eventType: d.eventType,
        ...(defaultSubEvent ? { subEvent: defaultSubEvent } : {}),
        sortOrder: i + 1,
        isActive: activeOnCreate,
        ...(catalogMediaSlots
          ? { mediaSlots: catalogMediaSlots as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });

    // Also seed AdminSetting theme_demo_${d.id} if not already present
    const { DEMO_REGISTRY } = await import("../lib/demoRegistry");
    const { getThemeBlueprint } = await import("../lib/themeDefaults");
    const settingKey = `theme_demo_${d.id}`;
    const existingSetting = await prisma.adminSetting.findUnique({ where: { key: settingKey } });

    if (!existingSetting) {
      const demo = DEMO_REGISTRY[d.id];
      if (demo) {
        const blueprint = getThemeBlueprint(d.id, demo);
        const isNonWedding = d.eventType !== "WEDDING";
        const subMeta = isNonWedding ? resolveSubEventMeta(d.eventType, defaultSubEvent) : null;
        // Hanya label yang memang didefinisikan data demo. Menyalin seluruh blueprint (beserta cadangan pernikahan seperti
        // "THE COUPLE") membuat nilai itu menimpa teks master; Studio Demo sudah menampilkan blueprint sebagai cadangan.
        const customLabels = (demo as { customLabels?: Record<string, string> }).customLabels || {};
        const val = JSON.stringify({
          ...demo,
          openingQuote: demo.openingQuote || (subMeta ? subMeta.defaultQuote : blueprint.openingQuote),
          openingQuoteRef: demo.openingQuoteRef || (subMeta ? subMeta.defaultQuoteRef : blueprint.openingQuoteRef),
          closingQuote: subMeta ? subMeta.closingText : blueprint.closingQuote,
          closingSub: isNonWedding ? "" : blueprint.closingSub,
          audioUrl: demo.audioUrl || blueprint.defaultMusicUrl,
          customLabels,
        });
        await prisma.adminSetting.create({
          data: {
            key: settingKey,
            value: val,
            label: `Demo Data Konfigurasi - ${d.name.toUpperCase()}`,
            group: "themes",
          },
        });
        console.log(`- Created AdminSetting: ${settingKey}`);
      }
    }

    console.log(`- Upserted: ${d.id} (${d.name}) [${d.category}]`);
  }

  const allInDb = await prisma.theme.findMany({ orderBy: { sortOrder: "asc" } });
  const allSettings = await prisma.adminSetting.count({ where: { key: { startsWith: "theme_demo_" } } });
  console.log(`\nTotal Themes in DB: ${allInDb.length}`);
  console.log(`Total theme_demo_* in AdminSetting DB: ${allSettings}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
