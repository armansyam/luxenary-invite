"use client";

import { useMemo } from "react";
import WelcomeScreenClient, { type CheckinArrival, type WelcomePreviewData } from "@/app/components/features/WelcomeScreenClient";
import type { WelcomeSpec } from "@/lib/welcomeTemplate/spec";

/** Ukuran layar TV acuan (16:9); layar sapa dirender pada ukuran ini lalu diperkecil. */
const SCREEN_W = 1280;
const SCREEN_H = 720;

export type WelcomePreviewState = "idle" | "spotlight";

/** Bentuk template Layar Sapa TV di dasbor klien (GET /api/client/invitations/{id}/card-templates?kind=WELCOME). */
export interface ClientWelcomeTemplate {
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: WelcomeSpec;
}

const arrival = (guestId: string, name: string, tableNumber: string | null, category: string, sessionInfo: string | null): CheckinArrival => ({
  guestId, invitationId: "preview", name, category, tableNumber, sessionInfo, souvenirClaimed: false, checkedInAt: "2026-12-20T03:00:00.000Z",
});
const SAMPLE_RECENT = [
  arrival("p1", "Budi Santoso", "3", "VIP", "Resepsi"),
  arrival("p2", "Sari Wulandari", null, "Keluarga", null),
  arrival("p3", "Andi Pratama", "7", "Teman", null),
];

/**
 * Pratinjau Layar Sapa TV: komponen yang sama dengan halaman /welcome, dengan data contoh (tanpa PIN dan tanpa koneksi
 * langsung), dirender di layar 1280×720 lalu diperkecil.
 */
export default function WelcomePreview({
  spec,
  clientNames,
  clientInitials,
  coverUrl,
  customBgUrl,
  state = "idle",
  width = 480,
}: {
  spec: WelcomeSpec;
  clientNames: string;
  clientInitials: string;
  coverUrl?: string | null;
  customBgUrl?: string | null;
  state?: WelcomePreviewState;
  width?: number;
}) {
  const scale = width / SCREEN_W;
  const preview = useMemo<WelcomePreviewData>(() => ({
    activeGuest: state === "spotlight" ? SAMPLE_RECENT[0] : null,
    recentArrivals: SAMPLE_RECENT,
    checkedInCount: 42,
    totalGuestsCount: 120,
  }), [state]);
  return (
    <div className="relative overflow-hidden rounded-xl border-[6px] border-stone-900 shadow-xl bg-stone-900 shrink-0" style={{ width: width + 12, height: SCREEN_H * scale + 12 }}>
      <div
        inert
        aria-label={`Pratinjau layar sapa TV (${state === "spotlight" ? "nama tamu tampil" : "menunggu tamu"})`}
        className="absolute top-0 left-0 overflow-hidden"
        style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <WelcomeScreenClient
          invitationId="preview"
          clientNames={clientNames}
          clientInitials={clientInitials}
          spec={spec}
          coverUrl={coverUrl}
          customBgUrl={customBgUrl}
          preview={preview}
        />
      </div>
    </div>
  );
}
