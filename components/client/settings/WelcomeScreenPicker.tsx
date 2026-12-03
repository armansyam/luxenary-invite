"use client";

import { useEffect, useState } from "react";
import { useFeedback } from "@/components/ui/Feedback";
import WelcomePreview, { type ClientWelcomeTemplate, type WelcomePreviewState } from "@/components/welcomeTemplate/WelcomePreview";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { DEFAULT_WELCOME_TEMPLATE_KEY } from "@/lib/welcomeTemplate/spec";

/**
 * Pilihan tampilan Layar Sapa TV (/welcome) untuk undangan ini, dari template aktif di tab admin "Fitur & Tampilan".
 * Disimpan di `featureSettings.welcomeScreenLayout`; boleh diubah setelah undangan terbit.
 */
export default function WelcomeScreenPicker({ invitation, onSaved }: { invitation: any; onSaved: (inv: any) => void }) {
  const feedback = useFeedback();
  const [templates, setTemplates] = useState<ClientWelcomeTemplate[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<WelcomePreviewState>("idle");
  const invitationId: string | undefined = invitation?.id;

  useEffect(() => {
    if (!invitationId) return;
    let alive = true;
    fetch(`/api/client/invitations/${invitationId}/card-templates?kind=WELCOME`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Gagal memuat tampilan layar sapa.");
        if (!alive) return;
        setTemplates(data.templates);
        setSelectedKey(data.selectedKey);
        setLoadError(null);
      })
      .catch((err: Error) => alive && setLoadError(err.message));
    return () => {
      alive = false;
    };
  }, [invitationId]);

  const active = templates.find((t) => t.key === selectedKey) ?? templates.find((t) => t.key === DEFAULT_WELCOME_TEMPLATE_KEY) ?? null;
  const names = resolveInvitationDisplayName(invitation ?? {});
  const initials = names.split("&").map((part) => part.trim().charAt(0).toUpperCase()).filter(Boolean).join(" & ");
  const fs = invitation?.featureSettings ?? {};
  const coverUrl: string | null = fs.memoriesCoverPhoto || invitation?.media?.find((m: any) => m.mediaSlot === "LANDING_COVER")?.localPath || null;

  async function choose(key: string) {
    if (!invitationId || key === selectedKey) return;
    const previous = selectedKey;
    setSelectedKey(key);
    setSaving(true);
    try {
      const res = await fetch(`/api/client/invitations/${invitationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureSettings: { welcomeScreenLayout: key } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Tampilan layar sapa gagal disimpan.");
      const updated = data.invitation || data;
      if (updated?.featureSettings?.welcomeScreenLayout !== key) throw new Error("Tampilan ini sudah tidak tersedia. Pilih tampilan lain.");
      onSaved(updated);
      feedback.notify("Tampilan layar sapa TV tersimpan.", "success");
    } catch (err) {
      setSelectedKey(previous);
      feedback.notify((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-base font-bold text-stone-900">Tampilan Layar Sapa TV</h2>
        <p className="text-xs text-stone-500 mt-0.5">Layar di TV atau proyektor ruang penerima tamu (/welcome) yang menyapa nama tamu saat check-in.</p>
      </div>
      {loadError && <p className="text-xs text-rose-700">{loadError}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-5 items-start">
        <div className="space-y-2 min-w-0 overflow-x-auto">
          {active ? (
            <WelcomePreview spec={active.spec} clientNames={names} clientInitials={initials} coverUrl={coverUrl} state={state} width={440} />
          ) : (
            <div className="w-[452px] max-w-full aspect-video rounded-xl bg-stone-100 animate-pulse" aria-label="Memuat pratinjau" />
          )}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Keadaan pratinjau">
            {([["idle", "Menunggu tamu"], ["spotlight", "Nama tamu tampil"]] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setState(value)} aria-pressed={state === value} className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${state === value ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>{label}</button>
            ))}
          </div>
        </div>
        <div role="radiogroup" aria-label="Tampilan layar sapa" className="space-y-2">
          {templates.map((t) => {
            const isSelected = active?.key === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={saving}
                onClick={() => choose(t.key)}
                className={`w-full p-3 rounded-xl border text-left transition cursor-pointer disabled:cursor-wait ${isSelected ? "border-amber-700 bg-amber-50/80 ring-1 ring-amber-700" : "border-stone-200 hover:border-stone-300 bg-white"}`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-xs font-bold text-stone-900">{t.name}</span>
                  {t.badge && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 uppercase">{t.badge}</span>}
                </span>
                {t.description && <span className="block text-[11px] text-stone-500 mt-1 leading-snug">{t.description}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
