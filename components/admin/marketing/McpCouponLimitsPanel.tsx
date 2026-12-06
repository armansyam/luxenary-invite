"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SettingsCard } from "@/components/admin/AdminSettingsUI";
import { MCP_COUPON_CEO_BOUNDS, MCP_COUPON_LIMITS, type McpCouponLimitDef } from "@/lib/mcpCouponLimits";

const FINANCE_DEFS: McpCouponLimitDef[] = Object.values(MCP_COUPON_LIMITS);
const CEO_DEFS: McpCouponLimitDef[] = Object.values(MCP_COUPON_CEO_BOUNDS);
const LIMIT_DEFS = [...CEO_DEFS, ...FINANCE_DEFS];

/** Batas kupon yang boleh dibuat tim pemasaran AI lewat MCP (`marketing:write`); disimpan sebagai AdminSetting dan ditegakkan server. */
export default function McpCouponLimitsPanel() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      const map: Record<string, string> = {};
      for (const s of data.settings || []) map[s.key] = s.value;
      const next = Object.fromEntries(LIMIT_DEFS.map((d) => [d.key, map[d.key] ?? String(d.defaultValue)]));
      setValues(next);
      setSaved(next);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(`Gagal memuat batas kupon tim AI: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = LIMIT_DEFS.some((d) => values[d.key] !== saved[d.key]);
  const savedVal = (def: McpCouponLimitDef) => saved[def.key] ?? String(def.defaultValue);

  const save = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(LIMIT_DEFS.map((d) => ({ key: d.key, value: values[d.key], group: "marketing" }))),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      setSaved(values);
      setIsEditing(false);
      setSaveSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const viewSummary = loading ? (
    <div className="text-xs text-gray-400 py-2">Memuat batas kupon tim AI...</div>
  ) : (
    <div className="space-y-3">
      {errorMsg && (
        <div className="text-xs rounded-xl px-3 py-2 bg-rose-50 text-rose-800 border border-rose-200">
          {errorMsg}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3.5 bg-gray-50/80 rounded-xl border border-gray-200">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-gray-800">Batas Keras CEO</span>
            <span className="text-[11px] text-gray-500">Plafon tertinggi (hanya Admin)</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 text-xs text-gray-600">
            <span>Potongan maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_CEO_BOUNDS.maxPercent)}%</strong></span>
            <span>Kuota maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_CEO_BOUNDS.maxQuota)}</strong></span>
            <span>Masa berlaku <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_CEO_BOUNDS.maxValidDays)} hari</strong></span>
            <span>Aktif maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_CEO_BOUNDS.maxActive)}</strong></span>
            <span>Margin min. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_CEO_BOUNDS.minMarginPercent)}%</strong></span>
          </div>
        </div>

        <div className="p-3.5 bg-gray-50/80 rounded-xl border border-gray-200">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-gray-800">Batas yang Ditetapkan Finance</span>
            <span className="text-[11px] text-gray-500">Batas operasional kupon [MCP]</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 text-xs text-gray-600">
            <span>Potongan maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.maxPercent)}%</strong></span>
            <span>Kuota maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.maxQuota)}</strong></span>
            <span>Masa berlaku <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.maxValidDays)} hari</strong></span>
            <span>Aktif maks. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.maxActive)}</strong></span>
            <span>Margin min. <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.minMarginPercent)}%</strong></span>
            <span>Fee gateway <strong className="font-mono font-semibold text-gray-900">{savedVal(MCP_COUPON_LIMITS.gatewayFeePercent)}%</strong></span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <SettingsCard
      title="Batas Kupon Tim Pemasaran AI (MCP)"
      description="Kunci MCP dengan scope marketing:write hanya bisa membuat kupon persen dalam batas ini. Server menolak kupon yang melewati batas atau membuat margin bersih paket mana pun (setelah potongan, fee gateway, dan PPh 0,5%) di bawah margin minimum. Kupon tim AI bertanda [MCP] di daftar kupon."
      isEditing={isEditing}
      onEdit={() => {
        setSaveSuccess(false);
        setErrorMsg(null);
        setIsEditing(true);
      }}
      onCancel={() => {
        setValues(saved);
        setErrorMsg(null);
        setIsEditing(false);
      }}
      onSave={save}
      saving={saving}
      isDirty={dirty && !loading}
      saveSuccess={saveSuccess}
      saveSuccessMessage="Batas kupon tim AI tersimpan dan langsung berlaku untuk tool MCP."
      viewContent={viewSummary}
    >
      <div className="space-y-5">
        {[
          {
            title: "Batas keras CEO",
            note: "Hanya bisa diubah di sini. Batas dari Finance tidak boleh melewatinya, dan batas efektif selalu dipotong ke rentang ini.",
            defs: CEO_DEFS,
          },
          {
            title: "Batas yang ditetapkan Finance",
            note: "Diusulkan Tim Finance lewat MCP (scope finance:guard, setelah ACC CEO di kantor AI). Admin juga bisa mengubahnya di sini.",
            defs: FINANCE_DEFS,
          },
        ].map((group) => (
          <div key={group.title} className="space-y-2">
            <div>
              <div className="text-xs font-bold text-gray-800">{group.title}</div>
              <div className="text-[11px] text-gray-500">{group.note}</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.defs.map((d) => (
                <label key={d.key} className="block">
                  <span className="text-xs font-medium text-gray-700">{d.label}</span>
                  <input
                    type="number"
                    min={d.min}
                    max={d.max}
                    step={d.step}
                    value={values[d.key] ?? ""}
                    disabled={loading}
                    onChange={(e) => setValues((v) => ({ ...v, [d.key]: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-200"
                  />
                  <span className="text-[11px] text-gray-400">
                    Rentang {d.min}–{d.max}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}

        {errorMsg && (
          <div className="text-xs rounded-xl px-3 py-2 bg-rose-50 text-rose-800 border border-rose-200">
            {errorMsg}
          </div>
        )}
      </div>
    </SettingsCard>
  );
}
