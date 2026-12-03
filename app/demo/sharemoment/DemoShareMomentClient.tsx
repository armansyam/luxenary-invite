"use client";

import GuestMomentClient from "@/app/components/features/GuestMomentClient";
import type { MemoriesFilterPreset } from "@/lib/memoriesFilters";
import type { OpeningSpec } from "@/lib/openingTemplate/spec";

export default function DemoShareMomentClient({ filter, openingSpec }: { filter: MemoriesFilterPreset; openingSpec: OpeningSpec }) {
  const coupleName = "Raditya & Alana";
  const invitationId = "demo-sharemoment";
  const coverUrl = "/demo/kalandra/cover.webp";
  const backUrl = "/demo";
  const galleryUrl = "/demo/memories";

  return (
    <GuestMomentClient
      invitationId={invitationId}
      coupleName={coupleName}
      coverUrl={coverUrl}
      galleryUrl={galleryUrl}
      backUrl={backUrl}
      isTestMode={true}
      openingSpec={openingSpec}
      filter={filter}
      shotsQuota={5}
      dateStampEnabled={true}
      dateFormat="DD MM 'YY"
      currentSessionName="Resepsi Malam"
      isSessionActive={true}
      canSaveToDevice={true}
      onPhotoUploaded={(newMemory: any) => {
        try {
          const saved = JSON.parse(sessionStorage.getItem("demo_guest_moments") || "[]");
          saved.unshift({
            id: newMemory?.id || `demo-user-${Date.now()}`,
            senderName: newMemory?.senderName || "Tamu Undangan (Anda)",
            senderEmail: "demo-user@session.local",
            message: newMemory?.caption || newMemory?.message || "Selamat menempuh hidup baru! Bahagia dan berkah selalu ✨",
            mediaUrl: newMemory?.mediaUrl || "/demo/candani/gallery_01.webp",
            createdAt: new Date().toISOString(),
            isUserUploaded: true,
          });
          sessionStorage.setItem("demo_guest_moments", JSON.stringify(saved));
        } catch {}
      }}
    />
  );
}
