"use client";

import { useState } from "react";
import GuestMomentOpening from "@/app/components/features/GuestMomentOpening";
import type { OpeningSpec } from "@/lib/openingTemplate/spec";

/** Ukuran layar HP acuan; layar pembuka dirender pada ukuran ini lalu diperkecil. */
const SCREEN_W = 375;
const SCREEN_H = 812;
/** Sesi contoh untuk keadaan "menunggu sesi": 2 hari 5 jam lagi, agar hitung mundurnya realistis. */
const SAMPLE_WAIT_MS = (2 * 24 + 5) * 60 * 60 * 1000;

export type OpeningPreviewState = "active" | "pending" | "finished";

/** Bentuk template Layar Pembuka di dasbor klien (GET /api/client/invitations/{id}/card-templates?kind=OPENING). */
export interface ClientOpeningTemplate {
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: OpeningSpec;
}

/**
 * Pratinjau Layar Pembuka: komponen yang sama dengan halaman kamera tamu, dirender di layar 375×812 lalu diperkecil,
 * sehingga studio klien dan builder admin tidak memakai maket tiruan yang bisa berbeda dari aslinya. `transform` pada
 * pembungkus membuat elemen `position: fixed` (latar struktur foto penuh) tetap di dalam bingkai.
 */
export default function OpeningPreview({
  spec,
  coupleName,
  coverUrl,
  helperText,
  eventDateLabel,
  state = "active",
  width = 240,
}: {
  spec: OpeningSpec;
  coupleName: string;
  coverUrl?: string;
  helperText?: string | null;
  eventDateLabel?: string | null;
  state?: OpeningPreviewState;
  width?: number;
}) {
  const scale = width / SCREEN_W;
  const [futureSession] = useState(() => new Date(Date.now() + SAMPLE_WAIT_MS).toISOString());
  return (
    <div
      className="relative overflow-hidden rounded-[28px] border-[6px] border-stone-900 shadow-xl bg-stone-900 shrink-0"
      style={{ width: width + 12, height: SCREEN_H * scale + 12 }}
    >
      <div
        inert
        aria-label={`Pratinjau layar pembuka (${state === "active" ? "kamera dibuka" : state === "pending" ? "menunggu sesi" : "acara selesai"})`}
        className="absolute top-0 left-0 overflow-y-hidden"
        style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <GuestMomentOpening
          coupleName={coupleName}
          coverUrl={coverUrl}
          spec={spec}
          helperText={helperText}
          eventDateLabel={eventDateLabel}
          backUrl="#"
          galleryUrl="#"
          onStartCamera={() => {}}
          isSessionActive={state === "active"}
          isUploadLocked={state === "finished"}
          nextSessionName={state === "pending" ? "Resepsi" : null}
          nextSessionStartTime={state === "pending" ? futureSession : null}
          startTime={state === "pending" ? futureSession : null}
          previewHeight={SCREEN_H}
        />
      </div>
    </div>
  );
}
