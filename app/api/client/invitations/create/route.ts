import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { EventType, Prisma } from "@prisma/client";

import { getMonthYearSlug, isSubdomainExpired, isReservedSubdomain, isReservedSlug } from "@/lib/domainUtils";
import { normalizeEventDateInput } from "@/lib/lifecycleDates";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import { releaseInvitationSubdomain } from "@/lib/subdomainRelease";
import { featureSettingsForThemeChange, loadThemeLabelContext } from "@/lib/themeLabels";
import { DEFAULT_THEME_BY_EVENT, EVENT_TYPES, isThemeInMode, resolveSubEventMeta, sanitizeSubEvent } from "@/lib/invitationUtils";
import { participantNames } from "@/lib/participantUtils";
import { normalizeJsonInput } from "@/lib/jsonText";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { logger } from "@/lib/logger";
import { routeError } from "@/lib/routeError";
import { copyMasterToDraft, seedRenderedLabels } from "@/lib/renderedLabels";
import { loadThemeMediaSnapshot, parseThemeDefaultMedia } from "@/lib/themeDefaultMedia";
import { getEnabledEventTypes } from "@/lib/settings";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildBaseSlug(
  eventType: string,
  subEvent: string | null,
  participants: unknown,
  dateSegment: string,
  randomId: string,
): string {
  const withDate = (slug: string) => `${slug}${dateSegment ? `-${dateSegment}` : ""}`;
  const { first, second } = participantNames(eventType, participants);

  if (eventType === "WEDDING") {
    const groom = slugify(first);
    const bride = slugify(second);
    if (!groom && !bride) return `undangan-${randomId}`;
    return withDate(`${groom || "mempelai"}-${bride || "mempelai"}`);
  }
  if (eventType === "EVENT") return withDate(slugify(first) || "acara");

  const suffix = resolveSubEventMeta("PERSONAL", subEvent).slugSuffix || "acara";
  return withDate(`${slugify(first) || suffix}-${suffix}`);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  if (!userId) {
    return NextResponse.json({ error: "Akun pengguna tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json();
  const requestedOrderId = typeof body?.orderId === "string" && body.orderId.trim() ? body.orderId.trim() : null;

  // ── Guard: User must have a PAID order to create an invitation ──────────────
  // Utamakan orderId eksplisit dari ?order= bila valid dan belum tertaut, lalu fallback ke order NEW lunas terbaru.
  const explicitPaidOrder = requestedOrderId
    ? await prisma.order.findFirst({
        where: {
          id: requestedOrderId,
          userId: userId,
          status: "PAID",
          orderType: "NEW",
          invitation: { is: null },
        },
        include: { invitation: true },
      })
    : null;

  const unlinkedPaidOrder =
    explicitPaidOrder ||
    (await prisma.order.findFirst({
      where: {
        userId: userId,
        status: "PAID",
        orderType: "NEW",
        invitation: { is: null },
      },
      orderBy: { paidAt: "desc" },
      include: { invitation: true },
    }));

  const paidOrder =
    unlinkedPaidOrder ||
    (await prisma.order.findFirst({
      where: {
        userId: userId,
        status: "PAID",
        orderType: "NEW",
        invitation: { status: "DRAFT" },
      },
      orderBy: { paidAt: "desc" },
      include: { invitation: true },
    }));

  const existingDraft = unlinkedPaidOrder
    ? null
    : paidOrder?.invitation ||
      (await prisma.invitation.findFirst({
        where: { userId: userId, status: "DRAFT", isFreeDraft: false },
      }));

  if ((!paidOrder && !existingDraft) || existingDraft?.isFreeDraft) {
    return NextResponse.json(
      { error: "Anda belum memiliki paket yang aktif. Silakan selesaikan pembayaran terlebih dahulu." },
      { status: 403 }
    );
  }

  const {
    themeId,
    weddingDate,
    eventDate,
    city,
    timeZone,
    akadTime,
    resepsiTime,
    subdomain: requestedSubdomain,
    eventType: rawEventType,
    subEvent: rawSubEvent,
    participantsJson,
  } = body;

  const validEventTypes: readonly EventType[] = [...EVENT_TYPES];
  const cleanType = typeof rawEventType === "string" ? rawEventType.trim().toUpperCase() : "";
  if (!validEventTypes.includes(cleanType as EventType)) {
    return NextResponse.json({ error: "Jenis acara wajib dipilih." }, { status: 400 });
  }
  const eventType = cleanType as EventType;
  const subEvent = eventType === "WEDDING" ? null : sanitizeSubEvent(rawSubEvent);

  // Tema, label, dan data peserta draf dibangun untuk jenis acaranya; mengganti jenis acara di sini akan
  // menyisakan tema pernikahan pada acara lain.
  if (existingDraft?.eventType && existingDraft.eventType !== eventType) {
    return NextResponse.json(
      { error: "Undangan Anda sudah dibuat untuk jenis acara lain. Hubungi admin bila jenis acara perlu diganti." },
      { status: 409 }
    );
  }

  // Jenis acara yang dinonaktifkan admin hanya menutup undangan baru; draf yang sudah berjenis acara itu tetap bisa disimpan.
  if (!existingDraft?.eventType && !(await getEnabledEventTypes()).includes(eventType)) {
    return NextResponse.json({ error: "Jenis acara ini belum menerima undangan baru." }, { status: 400 });
  }

  const participants = normalizeJsonInput(participantsJson, "object");
  if (!participants.ok) {
    return NextResponse.json({ error: "participantsJson harus berupa objek JSON yang valid." }, { status: 400 });
  }

  let resolvedThemeId: string | null = null;
  if (themeId && typeof themeId === "string" && themeId.trim()) {
    const cleanThemeId = themeId.trim().toLowerCase();
    const activeThemesForPick = await prisma.theme.findMany({
      where: { isActive: true },
      select: { id: true, eventType: true, name: true },
    });
    const requestedTheme = activeThemesForPick.find((t) => t.id.toLowerCase() === cleanThemeId);
    if (!requestedTheme) {
      return NextResponse.json(
        { error: "Tema yang dipilih tidak tersedia atau sedang dinonaktifkan." },
        { status: 400 }
      );
    }
    if (!isThemeInMode(requestedTheme.eventType, eventType)) {
      return NextResponse.json(
        { error: `Tema '${requestedTheme.name}' berasal dari mode undangan yang berbeda dan tidak dapat dipakai pada mode ini.` },
        { status: 400 }
      );
    }
    resolvedThemeId = requestedTheme.id;
  }

  // Undangan baru tanpa pilihan tema memakai tema bawaan acaranya hanya bila tema itu aktif; selain itu tema aktif pertama
  // yang cocok (urutan katalog). Tanpa tema aktif yang cocok undangan tidak dibuat, alih-alih memakai tema nonaktif.
  let fallbackTheme = DEFAULT_THEME_BY_EVENT[eventType] || "kalandra";
  if (!themeId?.trim() && !existingDraft?.themeId) {
    const activeThemes = await prisma.theme.findMany({
      where: { isActive: true },
      select: { id: true, eventType: true },
      orderBy: { sortOrder: "asc" },
    });
    const compatible = activeThemes.filter((t) => isThemeInMode(t.eventType, eventType));
    const pick = compatible.find((t) => t.id === fallbackTheme) ?? compatible.find((t) => t.eventType === eventType) ?? compatible[0];
    if (!pick) {
      return NextResponse.json({ error: "Belum ada tema aktif untuk jenis acara ini." }, { status: 400 });
    }
    fallbackTheme = pick.id;
  }

  const randomId = Date.now().toString(36).slice(-6);

  const effectiveEventDate = normalizeEventDateInput(weddingDate || eventDate || "");
  if (effectiveEventDate === null) {
    return NextResponse.json({ error: "Tanggal acara harus berupa tanggal nyata berformat TTTT-BB-HH." }, { status: 400 });
  }

  // 1. Permanent Canonical Slug: dynamic per eventType
  let dateSegment = "";
  if (effectiveEventDate) {
    const d = new Date(effectiveEventDate);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yy = String(d.getFullYear()).slice(-2);
      dateSegment = `${dd}${mm}${yy}`;
    }
  }
  if (!dateSegment && effectiveEventDate) {
    dateSegment = getMonthYearSlug(effectiveEventDate);
  }

  const builtSlug = buildBaseSlug(eventType, subEvent, participants.value, dateSegment, randomId);
  // Acara umum tanpa tanggal dapat menghasilkan slug seperti "demo" yang kalah oleh rute aplikasi dan tidak terbuka.
  const baseSlug = isReservedSlug(builtSlug) ? `${builtSlug}-${randomId}` : builtSlug;

  let invitationSlug = baseSlug;
  const existingBase = await prisma.invitation.findUnique({ where: { invitationSlug: baseSlug } });
  // Draf milik pengguna sendiri bukan bentrok: submit ulang wizard tidak boleh mengganti slug permanennya.
  if (existingBase && existingBase.id !== existingDraft?.id) {
    const citySlug = city ? slugify(city) : "";
    const withCity = citySlug ? `${baseSlug}-${citySlug}` : baseSlug;
    const existingWithCity = await prisma.invitation.findUnique({ where: { invitationSlug: withCity } });
    invitationSlug = !existingWithCity ? withCity : `${withCity}-${Date.now().toString(36).slice(-4)}`;
  }

  // 2. Subdomain Assignment (Nullable if skipped)
  let finalSubdomain = null;

  const desiredSubdomain = requestedSubdomain ? slugify(String(requestedSubdomain)).slice(0, 63).replace(/-+$/, "") : "";
  if (desiredSubdomain) {

    if (isReservedSubdomain(desiredSubdomain)) {
      return NextResponse.json(
        { error: `Subdomain "${desiredSubdomain}" dilindungi oleh sistem (seperti CDN/System) dan tidak dapat digunakan.` },
        { status: 400 }
      );
    }

    finalSubdomain = desiredSubdomain;

    const existingSubdomain = await prisma.invitation.findUnique({
      where: { subdomain: desiredSubdomain },
    });

    if (existingSubdomain && existingSubdomain.id !== existingDraft?.id) {
      const { subdomainGraceDays, autoRecycleSubdomain } = await getLifecycleSettings();
      if (autoRecycleSubdomain && isSubdomainExpired(existingSubdomain.eventData, subdomainGraceDays)) {
        await releaseInvitationSubdomain(existingSubdomain);
        finalSubdomain = desiredSubdomain;
      } else {
        const suffix = Date.now().toString(36).slice(-4);
        finalSubdomain = `${desiredSubdomain}-${suffix}`;
      }
    }
  }

  // Initial Events: Dinamis murni dari input klien tanpa hardcode jam palsu
  const tzSuffix = (timeZone && typeof timeZone === "string" && timeZone.trim()) ? ` ${timeZone.trim().toUpperCase()}` : "";
  const formatTimeWithTz = (t?: string) => {
    if (!t || !t.trim()) return "";
    const clean = t.trim();
    if (clean.toUpperCase().includes("WIB") || clean.toUpperCase().includes("WITA") || clean.toUpperCase().includes("WIT")) {
      return clean;
    }
    return `${clean}${tzSuffix}`;
  };

  const finalAkadTime = formatTimeWithTz(akadTime);
  const finalResepsiTime = formatTimeWithTz(resepsiTime);
  // Zona waktu disimpan sebagai field sendiri: tanpa jam, akhiran di teks `time` hilang dan patokan jatuh ke WIB.
  const cleanTz = typeof timeZone === "string" ? timeZone.trim().toUpperCase() : "";
  const eventTimezone = cleanTz === "WIB" || cleanTz === "WITA" || cleanTz === "WIT" ? cleanTz : "WIB";

  let initialEvents: any[] = [];
  if (effectiveEventDate) {
    if (eventType === "WEDDING") {
      initialEvents = [
        {
          title: "Akad Nikah",
          date: effectiveEventDate,
          time: finalAkadTime,
          timezone: eventTimezone,
          location: "",
          address: city || "",
          mapsUrl: "",
          badge: "Sakral",
          isPrimary: false,
        },
        // Resepsi adalah jadwal terima tamu: patokan masa aktif, hitung mundur, dan kunci tanggal pasca terbit.
        {
          title: "Resepsi Pernikahan",
          date: effectiveEventDate,
          time: finalResepsiTime,
          timezone: eventTimezone,
          location: "",
          address: city || "",
          mapsUrl: "",
          badge: "Umum",
          isPrimary: true,
        },
      ];
    } else {
      const subMeta = resolveSubEventMeta(eventType, subEvent);
      const mainTime = formatTimeWithTz(body.eventTime || resepsiTime || akadTime);
      initialEvents = [
        {
          title: subMeta.agendaTitle || "Acara Utama",
          date: effectiveEventDate,
          time: mainTime,
          timezone: eventTimezone,
          location: "",
          address: city || "",
          mapsUrl: "",
          badge: "Utama",
          isPrimary: true,
        },
      ];
    }
  }

  const invitationStatus = "DRAFT";

  const chosenTheme = resolvedThemeId || fallbackTheme;
  const { customDemoData, themeMeta, blueprint, defaultCoverBadge, initialCustomLabels } = await loadThemeLabelContext(chosenTheme, eventType, subEvent);

  try {
    let invitation: { id: string; subdomain: string | null; status: string };

    const isWeddingEvent = eventType === "WEDDING";
    // Label awal wedding dan blueprint dihitung di lib/themeLabels.ts (dipakai juga saat klien mengganti tema).
    const initialMusicUrl = customDemoData?.audioUrl || customDemoData?.defaultMusicUrl || themeMeta?.defaultMusicUrl || blueprint.defaultMusicUrl || "";
    // Media bawaan tema disalin ke undangan saat tema dipilih, sehingga perubahan tema oleh admin tidak menyentuh undangan ini.
    const themeDefaultMedia = parseThemeDefaultMedia(themeMeta?.defaultMedia);
    const declaredSlots = (await loadThemeMediaSnapshot(chosenTheme)).themeMediaSlots;
    const themeMediaSlots = declaredSlots ? (declaredSlots as Prisma.InputJsonValue) : Prisma.DbNull;

    invitation = await prisma.$transaction(async (tx) => {
      if (existingDraft) {
        const existingFs = parseFeatureSettings(existingDraft.featureSettings);

        const isThemeChanged = Boolean(resolvedThemeId && resolvedThemeId.toLowerCase() !== existingDraft.themeId?.toLowerCase());
        const effectiveMusicUrl = isThemeChanged
          ? (initialMusicUrl || existingDraft.musicUrl || undefined)
          : (existingDraft.musicUrl || initialMusicUrl || undefined);

        // Ganti tema: label yang belum pernah diubah klien mengikuti tema baru; masuk ulang di tema sama tidak menyentuh label.
        const themed = isThemeChanged ? await featureSettingsForThemeChange(existingFs, existingDraft.themeId, chosenTheme, eventType, subEvent) : null;
        const mergedFs = {
          weddingTagline: themed ? themed.weddingTagline : (existingFs.weddingTagline || defaultCoverBadge),
          musicUrl: isThemeChanged ? (initialMusicUrl || existingFs.musicUrl || undefined) : (existingFs.musicUrl || existingDraft.musicUrl || initialMusicUrl || undefined),
          showStory: existingFs.showStory !== undefined ? existingFs.showStory : true,
          showGallery: existingFs.showGallery !== undefined ? existingFs.showGallery : true,
          showGift: existingFs.showGift !== undefined ? existingFs.showGift : true,
          showDresscode: existingFs.showDresscode !== undefined ? existingFs.showDresscode : true,
          showMusic: existingFs.showMusic !== undefined ? existingFs.showMusic : true,
          customLabels: themed ? themed.customLabels : {
            ...initialCustomLabels,
            ...(existingFs.customLabels || {}),
          },
          ...(themed ? { labelDefaults: themed.labelDefaults } : existingFs.labelDefaults ? { labelDefaults: existingFs.labelDefaults } : {}),
        };

        return tx.invitation.update({
          where: { id: existingDraft.id },
          data: {
            orderId: paidOrder?.id ?? existingDraft.orderId ?? undefined,
            eventType: eventType || existingDraft.eventType,
            subEvent: rawSubEvent !== undefined ? subEvent : existingDraft.subEvent,
            participantsJson: participantsJson !== undefined ? participants.value : undefined,
            invitationSlug: invitationSlug || existingDraft.invitationSlug,
            subdomain: finalSubdomain !== null ? finalSubdomain : existingDraft.subdomain,
            themeId: resolvedThemeId ? chosenTheme.toLowerCase() : (existingDraft.themeId || chosenTheme.toLowerCase()),
            musicUrl: effectiveMusicUrl,
            openingQuote: blueprint.openingQuote || existingDraft.openingQuote,
            openingQuoteRef: blueprint.openingQuoteRef || existingDraft.openingQuoteRef,
            eventData: initialEvents.length > 0 ? initialEvents : undefined,
            featureSettings: mergedFs,
            ...(isThemeChanged ? { themeDefaultMedia, themeMediaSlots } : {}),
            status: "DRAFT",
          },
        });
      } else {
        const subMeta = isWeddingEvent ? null : resolveSubEventMeta(eventType, subEvent);
        return tx.invitation.create({
          data: {
            userId: userId,
            orderId: paidOrder?.id ?? undefined,
            eventType: eventType,
            subEvent,
            participantsJson: participants.value,
            musicUrl: initialMusicUrl || undefined,
            invitationSlug,
            subdomain: finalSubdomain,
            themeId: chosenTheme.toLowerCase(),
            openingQuote: subMeta ? subMeta.defaultQuote : blueprint.openingQuote,
            openingQuoteRef: subMeta ? subMeta.defaultQuoteRef : blueprint.openingQuoteRef,
            eventData: initialEvents,
            featureSettings: {
              weddingTagline: defaultCoverBadge,
              musicUrl: initialMusicUrl || undefined,
              showStory: true,
              showGallery: true,
              showGift: true,
              showDresscode: true,
              showMusic: true,
              customLabels: initialCustomLabels,
              labelDefaults: initialCustomLabels,
            },
            themeDefaultMedia,
            themeMediaSlots,
            status: invitationStatus,
          },
        });
      }
    });

    if (isWeddingEvent) await copyMasterToDraft(invitation.id);
    else await seedRenderedLabels(invitation.id);

    return NextResponse.json({
      success: true,
      invitationId: invitation.id,
      subdomain: invitation.subdomain,
      status: "DRAFT",
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : String(error.meta?.target || "");

      if (target.includes("subdomain")) {
        return NextResponse.json(
          { error: "Subdomain ini sudah digunakan oleh pengguna lain. Silakan coba lagi dengan nama lain." },
          { status: 409 }
        );
      }
      if (target.includes("orderId")) {
        const existing = await prisma.invitation.findFirst({
          where: {
            OR: [
              ...(paidOrder?.id ? [{ orderId: paidOrder.id }] : []),
              { userId: userId },
            ],
          },
          orderBy: { createdAt: "desc" },
        });
        if (existing) {
          return NextResponse.json({
            success: true,
            invitationId: existing.id,
            subdomain: existing.subdomain,
            status: existing.status,
          });
        }
      }
      if (target.includes("invitationSlug")) {
        return NextResponse.json(
          { error: "Tautan URL undangan ini sudah ada. Silakan ubah sedikit nama mempelai atau kota." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Terjadi duplikasi data unik pada sistem. Silakan muat ulang halaman." },
        { status: 409 }
      );
    }
    if (error.code === "P2003") {
      return NextResponse.json({ error: "Tema yang dipilih tidak tersedia di katalog." }, { status: 400 });
    }
    return routeError("ClientInvitationCreate", error, "Gagal membuat undangan. Terjadi kesalahan server.");
  }
}
