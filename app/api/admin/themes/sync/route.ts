import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { purgeCloudflareCache } from "@/lib/cloudflare";
import { THEME_EVENT_FOLDERS } from "@/lib/themePaths";
import { getCatalogMediaSlots } from "@/lib/themeMediaSlotsCatalog";
import { THEME_MAP } from "@/lib/renderTemplate";

export const dynamic = "force-dynamic";

interface DiscoveredTheme {
  id: string;
  name: string;
  category: "minimalist" | "modern" | "traditional";
  series: string;
  eventType?: string;
  filePath: string;
  hasStory: boolean;
  hasGallery: boolean;
  hasGift: boolean;
  hasQr: boolean;
  isHealthValid: boolean;
}

export async function POST() {
  try {
    const guard = await requireAdminModule("themes");
    if (!guard.ok) return guard.response;

    const themesDir = path.join(process.cwd(), "themes");
    const discovered: DiscoveredTheme[] = [];

    const EVENT_FOLDERS = THEME_EVENT_FOLDERS;

    const STYLE_FOLDERS = [
      { styleFolder: "minimalist", category: "minimalist" as const, series: "Minimalist" },
      { styleFolder: "modern", category: "modern" as const, series: "Modern" },
      { styleFolder: "traditional", category: "traditional" as const, series: "Traditional" },
    ];

    // 1. Scan multi-event folders (themes/<eventType>/<style>/)
    for (const ef of EVENT_FOLDERS) {
      for (const sf of STYLE_FOLDERS) {
        const targetDir = path.join(themesDir, ef.eventFolder, sf.styleFolder);
        try {
          await fs.promises.access(targetDir);
        } catch {
          continue;
        }

        const files = await fs.promises.readdir(targetDir);
        for (const file of files) {
          if (!file.endsWith(".html") || file.startsWith("starter-blueprint") || file.startsWith("_")) continue;

          const id = file.replace(".html", "").toLowerCase();
          if (discovered.some((d) => d.id === id)) continue;

          const fullPath = path.join(targetDir, file);
          const htmlContent = await fs.promises.readFile(fullPath, "utf-8");

          const formattedName = id
            .split(/[-_]/)
            .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
            .join(" ");

          const hasStory = htmlContent.includes("{{storySectionHtml}}") || htmlContent.includes("{{storyHtml}}") || htmlContent.includes("{{storyItemsHtml}}");
          const hasGallery = htmlContent.includes("{{gallerySectionHtml}}") || htmlContent.includes("{{galleryHtml}}") || htmlContent.includes("{{galleryPhotosHtml}}") || htmlContent.includes("{{galleryItemsHtml}}");
          const hasGift = htmlContent.includes("{{giftSectionHtml}}") || htmlContent.includes("{{giftHtml}}") || htmlContent.includes("{{giftCardsHtml}}") || htmlContent.includes("{{bankListHtml}}");
          const hasQr = htmlContent.includes("{{qrAccessSectionHtml}}") || htmlContent.includes("{{qrDockButtonHtml}}") || htmlContent.includes("{{qrAccessCardHtml}}") || htmlContent.includes("{{qrCoverButtonHtml}}");

          discovered.push({
            id,
            name: formattedName,
            category: sf.category,
            series: sf.series,
            eventType: ef.eventType,
            filePath: path.relative(process.cwd(), fullPath),
            hasStory,
            hasGallery,
            hasGift,
            hasQr,
            isHealthValid: (ef.eventType === "WEDDING" ? hasStory : true) && hasGallery && hasGift,
          });
        }
      }
    }

    if (discovered.length === 0) {
      return NextResponse.json(
        { success: false, error: "Peringatan Keamanan: Tidak ada berkas tema yang terdeteksi di direktori themes/. Sinkronisasi dibatalkan untuk mencegah penghapusan data secara tidak sengaja." },
        { status: 400 }
      );
    }

    // Upsert into Database (Theme Table)
    let syncedCount = 0;
    const { DEMO_REGISTRY } = await import("@/lib/demoRegistry");

    for (let i = 0; i < discovered.length; i++) {
      const d = discovered[i];
      const existing = await prisma.theme.findUnique({ where: { id: d.id } });
      const demoData = (DEMO_REGISTRY as any)[d.id];
      const defaultDesc = demoData?.tagline || `${d.series} — ${d.name} Exclusive Design`;
      const catalogMediaSlots = getCatalogMediaSlots(d.id);
      const shouldSeedMediaSlots = Boolean(catalogMediaSlots && (!existing || existing.mediaSlots === null));
      const defaultSubEvent = THEME_MAP[d.id]?.subEvent ?? null;
      const shouldSeedSubEvent = Boolean(defaultSubEvent && (!existing || existing.subEvent === null));
      // Sama dengan scripts/sync-themes.ts: tema baru tanpa deklarasi slot di katalog dibuat nonaktif.
      const activeOnCreate = catalogMediaSlots !== null;

      await prisma.theme.upsert({
        where: { id: d.id },
        update: {
          name: existing?.name || d.name,
          category: d.category,
          eventType: (d.eventType as any) || "WEDDING",
          series: existing?.series === "DRAFT_REVIEW" ? "DRAFT_REVIEW" : d.series,
          sortOrder: existing?.sortOrder ?? (i + 1),
          description: existing?.description || defaultDesc,
          thumbnail: existing?.thumbnail || demoData?.sidebarPhotoUrl || demoData?.landingCoverUrl || null,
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
          eventType: (d.eventType as any) || "WEDDING",
          ...(defaultSubEvent ? { subEvent: defaultSubEvent } : {}),
          series: d.series,
          description: defaultDesc,
          thumbnail: demoData?.sidebarPhotoUrl || demoData?.landingCoverUrl || null,
          sortOrder: i + 1,
          isActive: activeOnCreate,
          ...(catalogMediaSlots
            ? { mediaSlots: catalogMediaSlots as unknown as Prisma.InputJsonValue }
            : {}),
        },
      });
      syncedCount++;
    }

    // Purge any standalone master themes in Database that no longer exist in themes/ directory.
    const discoveredIds = discovered.map((d) => d.id);
    const existingCount = await prisma.theme.count();
    const toDeleteCount = existingCount - discoveredIds.length;
    if (existingCount > 0 && toDeleteCount > Math.floor(existingCount * 0.5)) {
      return NextResponse.json({
        success: false,
        error: `Safety abort: ${toDeleteCount} dari ${existingCount} tema akan dihapus. Periksa konfigurasi folder sebelum sinkronisasi.`
      }, { status: 400 });
    }

    const { count: purgedCount } = await prisma.theme.deleteMany({
      where: {
        id: { notIn: discoveredIds },
        invitations: { none: {} },
      },
    });
    const retainedIds = (await prisma.theme.findMany({
      where: { id: { notIn: discoveredIds } },
      select: { id: true },
    })).map((t) => t.id);

    // Invalidate in-memory template cache so fresh disk content is always read
    const { masterTemplateCache } = await import("@/lib/cache");
    masterTemplateCache.clear();

    // Pre-compile all demo themes into static index.html files
    const { compileAllStaticDemos } = await import("@/lib/demoPublisher");
    const precompiledCount = await compileAllStaticDemos();

    // Purge / Invalidate Next.js cache for showroom, public API, and all demo pages
    revalidatePath("/demo");
    revalidatePath("/demo/[theme]", "page");
    revalidatePath("/api/public/themes");
    revalidatePath("/");

    // Otomatis bersihkan Cloudflare Edge Cache jika kredensial terkonfigurasi
    await purgeCloudflareCache({ purgeEverything: true });

    return NextResponse.json({
      success: true,
      message: `Sinkronisasi tema berhasil! ${syncedCount} tema tersinkron dan ${precompiledCount} file HTML demo statis telah diperbarui.`,
      syncedCount,
      precompiledCount,
      purgedCount,
      retainedWithoutFile: retainedIds,
      discoveredThemes: discovered,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return routeError("ThemeSync", error, "Gagal melakukan sinkronisasi tema");
  }
}
