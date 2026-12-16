import { describe, expect, it } from "vitest";
import { buildSalesFunnel, redactLogText, summarizeLogLines } from "@/lib/mcp/insights";

describe("redactLogText", () => {
  it("menyensor email, nomor telepon, token, IP, dan nilai rahasia", () => {
    const out = redactLogText(
      "gagal untuk budi.s+x@gmail.com tel +62 812-3456-7890 ip 103.11.2.9 password=rahasia123 key lux_mcp_0123456789abcdef0123456789abcdef https://x.id/a?token=abc",
    );
    for (const leak of ["budi", "812-3456", "103.11.2.9", "rahasia123", "0123456789abcdef", "token=abc"]) {
      expect(out).not.toContain(leak);
    }
    expect(out).toContain("gagal untuk");
  });
});

describe("summarizeLogLines", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  const json = (level: string, message: string, extra = {}) =>
    `2026-12-16 19:00 +08:00: ${JSON.stringify({ timestamp: "2026-12-16T11:00:00Z", level, context: "Payment", message, data: { email: "a@b.co" }, ...extra })}`;

  it("menggabungkan galat yang sama, membuang info, data, dan jejak tumpukan", () => {
    const groups = summarizeLogLines(
      [
        json("error", "Gateway menolak order 111", { error: { message: "timeout" } }),
        json("error", "Gateway menolak order 222", { error: { message: "timeout" } }),
        json("info", "biasa saja"),
        "2026-12-16 19:01 +08:00:     at handler (/app/x.js:1:2)",
        "2026-12-10 09:00 +08:00: TypeError: lama sekali",
      ],
      { since: new Date(now.getTime() - 24 * 3600_000), limit: 10, errorFile: true },
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ level: "error", context: "Payment", count: 2, error: "timeout" });
    expect(JSON.stringify(groups)).not.toContain("a@b.co");
  });

  it("dari berkas keluaran biasa hanya mengambil baris yang menyebut galat", () => {
    const groups = summarizeLogLines(["2026-12-16 19:00 +08:00: Ready in 2s", "2026-12-16 19:00 +08:00: [cron] gagal menghapus berkas"], {
      since: new Date(now.getTime() - 24 * 3600_000),
      limit: 10,
      errorFile: false,
    });
    expect(groups.map((g) => g.message)).toEqual(["[cron] gagal menghapus berkas"]);
  });
});

describe("buildSalesFunnel", () => {
  const order = (over = {}) => ({ status: "PENDING", checkoutConfirmedAt: null, proofUploadedAt: null, paidAt: null, ...over });
  const paid = order({ status: "PAID", paidAt: new Date() });

  it("menghitung di langkah mana pendaftar berhenti, pendaftar lewat mitra dipisah", () => {
    const funnel = buildSalesFunnel([
      { provisionedByPartnerId: null, invitations: [], orders: [] },
      { provisionedByPartnerId: null, invitations: [{ publishedAt: null }], orders: [] },
      { provisionedByPartnerId: null, invitations: [{ publishedAt: null }], orders: [order()] },
      { provisionedByPartnerId: null, invitations: [{ publishedAt: new Date() }], orders: [paid] },
      // Membayar tanpa draf tercatat tetap dihitung sudah melewati langkah-langkah sebelumnya.
      { provisionedByPartnerId: null, invitations: [], orders: [paid] },
      { provisionedByPartnerId: "p1", invitations: [], orders: [paid] },
    ]);
    expect(funnel.registeredViaPartner).toBe(1);
    expect(funnel.steps.map((s) => s.users)).toEqual([5, 4, 3, 2, 2, 1]);
    expect(funnel.steps[1].lostFromPrevious).toBe(1);
  });

  it("aman saat belum ada pendaftar", () => {
    expect(buildSalesFunnel([]).steps.every((s) => s.users === 0 && s.percentOfRegistered === 0)).toBe(true);
  });
});
