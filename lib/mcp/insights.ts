// Hitungan murni untuk tool MCP "corong penjualan" dan "log galat server": tanpa basis data agar bisa diuji langsung.

/** Buang data pribadi dan rahasia dari teks log sebelum keluar dari server. */
export function redactLogText(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\b(authorization|bearer|password|passwd|secret|token|otp|api[-_]?key|key)(\s*[=:]\s*|\s+)("[^"]*"|\S+)/gi, "$1$2[disensor]")
    .replace(/\?[^\s"']+/g, "?[disensor]")
    .replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "[ip]")
    .replace(/\+?\d[\d -]{7,}\d/g, "[nomor]")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "[token]");
}

export interface LogGroup {
  level: "error" | "warn";
  context: string;
  message: string;
  error: string | null;
  count: number;
  lastAt: string | null;
}

const PM2_PREFIX = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2} [+-]\d{2}:\d{2}):\s?(.*)$/;
const LINE_MAX = 240;

/** Kelompokkan baris log PM2 (NDJSON dari logger maupun teks biasa) menjadi galat unik beserta jumlahnya. */
export function summarizeLogLines(
  lines: string[],
  opts: { since: Date; limit: number; errorFile: boolean },
): LogGroup[] {
  const groups = new Map<string, LogGroup>();
  for (const line of lines) {
    const prefixed = PM2_PREFIX.exec(line);
    let body = (prefixed ? prefixed[2] : line).trimEnd();
    let at = prefixed ? new Date(prefixed[1].replace(" ", "T").replace(" ", "")) : null;
    // Baris menjorok atau tanda kurung sendirian adalah sisa jejak tumpukan / cetakan objek (bisa berisi data pribadi).
    if (!body.trim() || /^(\s|[}\]])/.test(body)) continue;
    let level: LogGroup["level"] = "error";
    let context = "";
    let error: string | null = null;
    if (body.startsWith("{")) {
      let parsed: { level?: string; context?: string; message?: string; timestamp?: string; error?: { message?: string } };
      try {
        parsed = JSON.parse(body);
      } catch {
        continue;
      }
      if (parsed.level !== "error" && parsed.level !== "warn") continue;
      level = parsed.level;
      context = String(parsed.context ?? "");
      error = parsed.error?.message ? redactLogText(String(parsed.error.message)).slice(0, LINE_MAX) : null;
      body = String(parsed.message ?? "");
      if (parsed.timestamp) at = new Date(parsed.timestamp);
    } else if (!opts.errorFile && !/error|warn|fail|gagal|exception/i.test(body)) {
      continue;
    }
    if (at && !Number.isNaN(at.getTime()) && at < opts.since) continue;
    const message = redactLogText(body).slice(0, LINE_MAX);
    // Angka diseragamkan agar "order 111" dan "order 222" terhitung sebagai satu masalah.
    const key = `${level}|${context}|${message.replace(/\d+/g, "#")}|${(error ?? "").replace(/\d+/g, "#")}`;
    const stamp = at && !Number.isNaN(at.getTime()) ? at.toISOString() : null;
    const found = groups.get(key);
    if (found) {
      found.count += 1;
      if (stamp && (!found.lastAt || stamp > found.lastAt)) found.lastAt = stamp;
    } else {
      groups.set(key, { level, context, message, error, count: 1, lastAt: stamp });
    }
  }
  return [...groups.values()]
    .sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "") || b.count - a.count)
    .slice(0, opts.limit);
}

export interface FunnelUser {
  provisionedByPartnerId: string | null;
  invitations: Array<{ publishedAt: Date | null }>;
  orders: Array<{ status: string; checkoutConfirmedAt: Date | null; proofUploadedAt: Date | null; paidAt: Date | null }>;
}

const FUNNEL_STEPS: Array<{ step: string; reached: (u: FunnelUser) => boolean }> = [
  { step: "Membuat akun", reached: () => true },
  { step: "Membuat draf undangan", reached: (u) => u.invitations.length > 0 },
  { step: "Membuat order", reached: (u) => u.orders.length > 0 },
  {
    step: "Mengonfirmasi pembayaran",
    reached: (u) => u.orders.some((o) => o.checkoutConfirmedAt || o.proofUploadedAt || o.status === "PAID"),
  },
  { step: "Lunas", reached: (u) => u.orders.some((o) => o.status === "PAID") },
  {
    step: "Undangan terbit (berbayar)",
    reached: (u) => u.orders.some((o) => o.status === "PAID") && u.invitations.some((i) => i.publishedAt),
  },
];

/** Corong pendaftar mandiri. Mencapai langkah lanjut berarti langkah sebelumnya dianggap terlewati. */
export function buildSalesFunnel(users: FunnelUser[]) {
  const direct = users.filter((u) => !u.provisionedByPartnerId);
  const furthest = direct.map((u) => FUNNEL_STEPS.reduce((max, s, i) => (s.reached(u) ? i : max), 0));
  let previous = direct.length;
  const steps = FUNNEL_STEPS.map((s, i) => {
    const count = furthest.filter((f) => f >= i).length;
    const row = {
      step: s.step,
      users: count,
      percentOfRegistered: direct.length ? Math.round((count / direct.length) * 100) : 0,
      lostFromPrevious: previous - count,
    };
    previous = count;
    return row;
  });
  return { registeredViaPartner: users.length - direct.length, steps };
}
