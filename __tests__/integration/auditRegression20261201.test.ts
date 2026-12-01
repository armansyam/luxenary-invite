/**
 * Regresi dari perbaikan audit `cab304fa` (1 Des 2026) dan balapan sesi gateway:
 * - mengganti QRIS/musik menghapus berkas barunya (nama berkas tetap, hanya `?t=` berubah);
 * - PATCH pasca-terbit menolak kunci yang dikirim UI;
 * - notifikasi cancel dari QR lama mematikan order yang sedang menerbitkan QR baru;
 * - satu order bisa punya dua QR hidup, dan pembayaran keduanya tidak ditandai perlu pengembalian dana.
 * Midtrans ditiru di tingkat fetch: cancel mengirim notifikasinya SEBELUM menjawab, yaitu urutan terburuk di produksi.
 * (hanya berjalan di database `luxenary_test`)
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({ user: null as Record<string, unknown> | null, partner: null as Record<string, unknown> | null }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (state.user ? { user: state.user } : null)) }));
vi.mock("@/lib/mailer", () => ({
  sendInvoiceEmail: vi.fn().mockResolvedValue(undefined),
  sendClientActivationEmail: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/partnerAuth", async (original) => ({
  ...(await original<typeof import("@/lib/partnerAuth")>()),
  getPartnerSessionFromRequest: vi.fn(async () => state.partner),
}));

import { prisma, pool } from "@/lib/prisma";
import { MidtransGateway } from "@/lib/gateways/midtrans";
import { runLifecycleCleanup } from "@/lib/lifecycleCleanup";
import { POST as webhook } from "@/app/api/webhook/midtrans/route";
import { POST as checkout } from "@/app/api/payments/checkout/route";
import { POST as confirm } from "@/app/api/payments/checkout/confirm/route";
import { POST as regenerate } from "@/app/api/payments/qris/regenerate/route";
import { DELETE as releasePromo } from "@/app/api/public/promo/validate/route";
import { POST as partnerPay } from "@/app/api/partner/orders/[id]/pay/route";
import { DELETE as partnerDeleteClient } from "@/app/api/partner/clients/[id]/route";
import { PATCH as patchInvitation, PUT as putInvitation } from "@/app/api/client/invitations/[id]/route";
import { POST as upload } from "@/app/api/client/upload/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const KEY = "SB-Mid-server-auditregression";
const RUN = `vitest_reg1201_${Date.now()}`;
const STARTED_AT = new Date();
const DAY = 86_400_000;
const users: string[] = [];
const coupons: string[] = [];
const savedSettings = new Map<string, string | null>();
let partnerId = "";
let seq = 0;

const request = (body: unknown, method = "POST", url = "http://localhost/x") =>
  new NextRequest(url, { method, headers: { "content-type": "application/json" }, ...(method === "GET" ? {} : { body: JSON.stringify(body) }) });

function notify(orderId: string, transactionId: string, status: string, amount = "99000.00") {
  const code = status === "settlement" ? "200" : "202";
  return webhook(
    request({
      order_id: orderId, status_code: code, gross_amount: amount, transaction_status: status, fraud_status: "accept", transaction_id: transactionId,
      signature_key: crypto.createHash("sha512").update(`${orderId}${code}${amount}${KEY}`).digest("hex"),
    })
  );
}

const gateway = {
  txs: new Map<string, { orderId: string; status: string }>(),
  cancelDown: false,
  chargeDown: false,
  onCharge: null as null | (() => Promise<void>),
  add(orderId: string, status = "pending") {
    const id = crypto.randomUUID();
    this.txs.set(id, { orderId, status });
    return id;
  },
  live(orderId: string) {
    return [...this.txs].filter(([, t]) => t.orderId.startsWith(orderId) && t.status === "pending").map(([id]) => id);
  },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const realFetch = globalThis.fetch;
async function fakeMidtrans(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input);
  if (!url.includes("midtrans.com")) return realFetch(input, init);
  if (url.endsWith("/charge")) {
    if (gateway.chargeDown) return json({ status_code: "406", status_message: "transaction_details.order_id has already been taken" }, 406);
    const orderId = JSON.parse(String(init?.body)).transaction_details.order_id as string;
    if ([...gateway.txs.values()].some((t) => t.orderId === orderId)) {
      return json({ status_code: "406", status_message: "transaction_details.order_id has already been taken" }, 406);
    }
    const id = gateway.add(orderId);
    await new Promise((r) => setTimeout(r, 30));
    await gateway.onCharge?.();
    return json({ status_code: "201", transaction_id: id, qr_string: `QR-${id}` });
  }
  const [, ref, action] = url.match(/v2\/([^/]+)\/(cancel|status)$/)!;
  const found = [...gateway.txs].find(([id, t]) => id === ref || t.orderId === ref);
  if (action === "status") {
    return found ? json({ transaction_status: found[1].status, gross_amount: "99000.00", fraud_status: "accept" }) : json({ status_code: "404" });
  }
  if (gateway.cancelDown) throw new Error("network down");
  if (!found) return json({ status_code: "404" });
  if (found[1].status !== "pending") return json({ status_code: "412" });
  found[1].status = "cancel";
  await notify(found[1].orderId, found[0], "cancel");
  return json({ status_code: "200", transaction_status: "cancel" });
}

async function makeUser(extra: Record<string, unknown> = {}) {
  const user = await prisma.user.create({ data: { email: `${RUN}_${++seq}@t.local`, name: "Uji", ...extra } });
  users.push(user.id);
  state.user = { id: user.id, email: user.email, role: "CLIENT" };
  return user;
}

async function makeOrder(userId: string, extra: Record<string, unknown> = {}) {
  return prisma.order.create({
    data: {
      userId, invoiceNumber: `${RUN}-${++seq}`, planType: "TIER_1", amount: 99000, status: "PENDING",
      checkoutConfirmedAt: new Date(), expiredAt: new Date(Date.now() + DAY), ...extra,
    },
  });
}

/** Order PENDING dengan QR yang masih hidup di gateway tetapi sudah habis di sisi aplikasi. */
async function makeOrderWithQr(userId: string, extra: Record<string, unknown> = {}) {
  const id = crypto.randomUUID();
  const tx = gateway.add(id);
  const order = await makeOrder(userId, {
    id, gatewayId: "midtrans", gatewayTxId: tx, chargedAmount: 99000, gatewayQrString: "QR-lama",
    gatewaySessionExpiresAt: new Date(Date.now() - 1000), ...extra,
  });
  return { order, tx };
}

const orderOf = (id: string) => prisma.order.findUniqueOrThrow({ where: { id } });

async function makeInvitation(status: string, extra: Record<string, unknown> = {}) {
  const user = await makeUser();
  const order = await makeOrder(user.id, { status: "PAID", planType: "TIER_3", paidAt: new Date() });
  return prisma.invitation.create({
    data: {
      userId: user.id, orderId: order.id, invitationSlug: `${RUN}-${++seq}`, status: status as never,
      participantsJson: { groom: { name: "Raka" }, bride: { name: "Dewi" } },
      eventData: [{ title: "Resepsi", date: "2099-12-12", time: "11:00", timezone: "WIB", isPrimary: true }],
      ...extra,
    },
  });
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe.skipIf(!IS_TEST_DB)("regresi audit 1 Des 2026", () => {
  beforeAll(async () => {
    for (const [key, value] of [["midtrans_sandbox_server_key", KEY], ["midtrans_sandbox_signature_key", ""], ["midtrans_environment", "sandbox"], ["payment_mode", "GATEWAY"], ["price_tier1", "99000"]]) {
      savedSettings.set(key, (await prisma.adminSetting.findUnique({ where: { key } }))?.value ?? null);
      await prisma.adminSetting.upsert({ where: { key }, update: { value }, create: { key, value, group: "payment" } });
    }
    const partner = await prisma.partnerAffiliate.create({ data: { name: RUN, email: `${RUN}@mitra.local`, commissionValue: 10 } });
    partnerId = partner.id;
    state.partner = { partnerId, sv: 0 };
    vi.stubGlobal("fetch", fakeMidtrans);
  });

  afterEach(() => {
    gateway.cancelDown = false;
    gateway.chargeDown = false;
    gateway.onCharge = null;
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await prisma.invitation.deleteMany({ where: { userId: { in: users } } });
    await prisma.promoHold.deleteMany({ where: { userId: { in: users } } });
    await prisma.order.deleteMany({ where: { userId: { in: users } } });
    await prisma.promoCoupon.deleteMany({ where: { id: { in: coupons } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.partnerAffiliate.deleteMany({ where: { id: partnerId } });
    await prisma.webhookLog.deleteMany({ where: { source: "midtrans", createdAt: { gte: STARTED_AT } } });
    for (const [key, value] of savedSettings) {
      if (value === null) await prisma.adminSetting.deleteMany({ where: { key } });
      else await prisma.adminSetting.update({ where: { key }, data: { value } });
    }
    await prisma.$disconnect();
    await pool.end();
  });

  describe("sesi gateway: notifikasi cancel QR lama tiba sebelum sesi baru tersimpan", () => {
    const routes: Array<[string, (id: string) => Promise<Response>]> = [
      ["qris/regenerate", (id) => regenerate(request({ orderId: id }))],
      ["payments/checkout", (id) => checkout(request({ orderId: id }))],
    ];

    for (const [name, call] of routes) {
      it(`${name}: order tetap PENDING dengan satu QR baru`, async () => {
        const user = await makeUser();
        const { order, tx } = await makeOrderWithQr(user.id);
        const res = await call(order.id);
        expect(res.status).toBe(200);
        const body = await res.json();
        const after = await orderOf(order.id);
        expect(after.status).toBe("PENDING");
        expect(after.gatewayQrString).toBe(body.qrString);
        expect(after.gatewayTxId).not.toBe(tx);
        expect(gateway.live(order.id)).toEqual([after.gatewayTxId]);
      });
    }

    it("pembayaran mitra: order tetap PENDING dengan satu QR baru", async () => {
      const user = await makeUser({ provisionedByPartnerId: partnerId });
      const { order } = await makeOrderWithQr(user.id, { invoiceNumber: `INV-WO-${RUN}-${++seq}` });
      const res = await partnerPay(request({}), params(order.id));
      expect(res.status).toBe(200);
      const after = await orderOf(order.id);
      expect(after.status).toBe("PENDING");
      expect((await res.json()).qrString).toBe(after.gatewayQrString);
      expect(gateway.live(order.id)).toEqual([after.gatewayTxId]);
    });

    it("checkout/confirm: harga berubah, sesi lama dilepas, order tetap PENDING", async () => {
      const user = await makeUser();
      const { order } = await makeOrderWithQr(user.id, { amount: 50000, chargedAmount: 50000 });
      const res = await confirm(request({ orderId: order.id }));
      expect(res.status).toBe(200);
      const after = await orderOf(order.id);
      expect(after).toMatchObject({ status: "PENDING", gatewayTxId: null, gatewayQrString: null });
      expect(Number(after.amount)).toBe(99000);
      expect(gateway.live(order.id)).toEqual([]);
    });

    it("lepas kupon: order kembali ke harga normal dan tetap PENDING", async () => {
      const user = await makeUser();
      const coupon = await prisma.promoCoupon.create({ data: { code: `REG${Date.now()}`, discountValue: 10000 } });
      coupons.push(coupon.id);
      const { order } = await makeOrderWithQr(user.id, { amount: 89000, discountAmount: 10000, promoCodeApplied: coupon.code, promoCouponId: coupon.id });
      const res = await releasePromo(new NextRequest(`http://localhost/x?orderId=${order.id}`, { method: "DELETE" }));
      expect(res.status).toBe(200);
      const after = await orderOf(order.id);
      expect(after).toMatchObject({ status: "PENDING", gatewayTxId: null, promoCodeApplied: null });
      expect(Number(after.amount)).toBe(99000);
    });

    it("gateway gagal membatalkan saat rincian berubah: rincian dan sesi lama dikembalikan utuh", async () => {
      const user = await makeUser();
      const { order, tx } = await makeOrderWithQr(user.id, { amount: 50000, chargedAmount: 50000 });
      gateway.cancelDown = true;
      const res = await confirm(request({ orderId: order.id }));
      expect(res.status).toBe(502);
      const after = await orderOf(order.id);
      expect(after).toMatchObject({ status: "PENDING", gatewayTxId: tx, gatewayQrString: "QR-lama" });
      expect(Number(after.amount)).toBe(50000);
    });

    it("QR lama ternyata sudah dibayar (Midtrans menjawab 412): tidak ada QR baru dan sesi lama tetap tercatat", async () => {
      const user = await makeUser();
      const { order, tx } = await makeOrderWithQr(user.id);
      gateway.txs.get(tx)!.status = "settlement";
      const res = await regenerate(request({ orderId: order.id }));
      expect(res.status).toBe(409);
      expect((await orderOf(order.id)).gatewayTxId).toBe(tx);
      expect(gateway.live(order.id)).toEqual([]);
      expect((await (await notify(order.id, tx, "settlement")).json()).status).toBe("ok");
      expect((await orderOf(order.id)).status).toBe("PAID");
    });

    it("gateway menolak charge: klaim dilepas, order PENDING dan percobaan berikutnya berhasil", async () => {
      const user = await makeUser();
      const { order } = await makeOrderWithQr(user.id);
      gateway.chargeDown = true;
      expect((await regenerate(request({ orderId: order.id }))).status).toBe(500);
      expect(await orderOf(order.id)).toMatchObject({ status: "PENDING", gatewayTxId: null });
      gateway.chargeDown = false;
      expect((await regenerate(request({ orderId: order.id }))).status).toBe(200);
    });

    it("klaim yang ditinggalkan proses mati dapat diambil alih, klaim segar tidak", async () => {
      const user = await makeUser();
      const stale = await makeOrder(user.id, { gatewayId: "midtrans", gatewayTxId: `claim:${Date.now() - 60_000}:mati` });
      expect((await regenerate(request({ orderId: stale.id }))).status).toBe(200);
      const fresh = await makeOrder(user.id, { gatewayId: "midtrans", gatewayTxId: `claim:${Date.now()}:hidup` });
      expect((await confirm(request({ orderId: fresh.id }))).status).toBe(200);
      await prisma.order.update({ where: { id: fresh.id }, data: { amount: 50000 } });
      expect((await confirm(request({ orderId: fresh.id }))).status).toBe(409);
      expect((await orderOf(fresh.id)).gatewayTxId).toContain(":hidup");
    });

    it("order dibatalkan selama charge berjalan: QR yang terlanjur terbit dimatikan", async () => {
      const user = await makeUser();
      const { order } = await makeOrderWithQr(user.id);
      gateway.onCharge = async () => {
        await prisma.order.update({ where: { id: order.id }, data: { status: "EXPIRED" } });
      };
      expect((await regenerate(request({ orderId: order.id }))).status).toBe(409);
      expect((await orderOf(order.id)).status).toBe("EXPIRED");
      expect(gateway.live(order.id)).toEqual([]);
    });
  });

  describe("satu QR hidup per order dan pembayaran ganda", () => {
    it("dua permintaan bayar bersamaan menghasilkan satu QR yang sama", async () => {
      const user = await makeUser({ provisionedByPartnerId: partnerId });
      const order = await makeOrder(user.id, { invoiceNumber: `INV-WO-${RUN}-${++seq}` });
      const responses = await Promise.all([1, 2, 3].map(() => partnerPay(request({}), params(order.id))));
      expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
      const codes = new Set((await Promise.all(responses.map((r) => r.json()))).map((b) => b.qrString));
      expect(codes.size).toBe(1);
      expect(gateway.live(order.id)).toHaveLength(1);
    });

    it("transaksi kedua dari order yang sudah lunas ditandai perlu pengembalian dana; pengiriman ulang tidak", async () => {
      const user = await makeUser();
      const order = await makeOrder(user.id, { chargedAmount: 99000 });
      const retryId = `${order.id}-rabc12`;
      const first = gateway.add(order.id, "settlement");
      const second = gateway.add(retryId, "settlement");
      expect((await (await notify(order.id, first, "settlement")).json()).status).toBe("ok");
      expect((await (await notify(order.id, first, "settlement")).json()).note).toBe("already_paid");
      expect((await (await notify(retryId, second, "settlement")).json()).reason).toBe("duplicate_payment");
      const log = await prisma.webhookLog.findFirst({ where: { payload: { path: ["order_id"], equals: retryId } } });
      expect(log?.status).toBe("paid_on_closed_order");
      expect((await orderOf(order.id)).gatewayTxId).toBe(first);
    });

    it("order yang dilunasi manual lalu QR-nya tetap dibayar ditandai perlu pengembalian dana", async () => {
      const user = await makeUser();
      const { order, tx } = await makeOrderWithQr(user.id, { status: "PAID", paymentMethod: "MANUAL_TRANSFER", paidAt: new Date(), fulfilledAt: new Date() });
      gateway.txs.get(tx)!.status = "settlement";
      expect((await (await notify(order.id, tx, "settlement")).json()).reason).toBe("duplicate_payment");
    });

    it("QR lama yang dibayar melunasi order dan QR baru yang masih hidup dimatikan", async () => {
      const user = await makeUser();
      const { order, tx: oldTx } = await makeOrderWithQr(user.id);
      const newTx = gateway.add(`${order.id}-rbaru1`);
      await prisma.order.update({ where: { id: order.id }, data: { gatewayTxId: newTx } });
      gateway.txs.get(oldTx)!.status = "settlement";
      expect((await (await notify(order.id, oldTx, "settlement")).json()).status).toBe("ok");
      expect(await orderOf(order.id)).toMatchObject({ status: "PAID", gatewayTxId: oldTx });
      expect(gateway.txs.get(newTx)!.status).toBe("cancel");
    });

    it("nominal yang tidak cocok ditolak", async () => {
      const user = await makeUser();
      const order = await makeOrder(user.id, { chargedAmount: 99000 });
      const tx = gateway.add(order.id, "settlement");
      expect((await (await notify(order.id, tx, "settlement", "1000.00")).json()).reason).toBe("amount_mismatch");
      expect((await orderOf(order.id)).status).toBe("PENDING");
    });

    it("cancel Midtrans: 412 karena settlement dan status_code galat di HTTP 200 bukan keberhasilan", async () => {
      const paid = gateway.add(crypto.randomUUID(), "settlement");
      expect((await new MidtransGateway().cancel(paid)).error).toContain("terbayar");
      const expired = gateway.add(crypto.randomUUID(), "expire");
      expect((await new MidtransGateway().cancel(expired)).success).toBe(true);
      vi.stubGlobal("fetch", async () => json({ status_code: "401", status_message: "unauthorized" }));
      expect((await new MidtransGateway().cancel("x")).success).toBe(false);
      vi.stubGlobal("fetch", fakeMidtrans);
    });
  });

  describe("mitra menghapus klien", () => {
    it("gateway tidak terjangkau: klien tidak dihapus dan pembayaran terlambat tetap tercatat", async () => {
      const user = await makeUser({ provisionedByPartnerId: partnerId });
      const { order, tx } = await makeOrderWithQr(user.id, { invoiceNumber: `INV-WO-${RUN}-${++seq}` });
      gateway.cancelDown = true;
      expect((await partnerDeleteClient(request({}, "DELETE"), params(user.id))).status).toBe(502);
      gateway.cancelDown = false;
      gateway.txs.get(tx)!.status = "settlement";
      expect((await partnerDeleteClient(request({}, "DELETE"), params(user.id))).status).toBe(409);
      await notify(order.id, tx, "settlement");
      expect((await orderOf(order.id)).status).toBe("PAID");
    });

    it("order EXPIRED yang QR-nya masih hidup ikut dimatikan sebelum barisnya dihapus", async () => {
      const user = await makeUser({ provisionedByPartnerId: partnerId });
      const { order } = await makeOrderWithQr(user.id, { status: "EXPIRED", invoiceNumber: `INV-WO-${RUN}-${++seq}` });
      expect((await partnerDeleteClient(request({}, "DELETE"), params(user.id))).status).toBe(200);
      expect(gateway.live(order.id)).toEqual([]);
      expect(await prisma.user.count({ where: { id: user.id } })).toBe(0);
    });
  });

  describe("berkas unggahan di luar tabel media", () => {
    const uploadsOf = (id: string) => path.join(process.cwd(), "public", "uploads", "invitations", id);
    function place(id: string, name: string) {
      fs.mkdirSync(uploadsOf(id), { recursive: true });
      fs.writeFileSync(path.join(uploadsOf(id), name), "isi");
      return { url: (t: number) => `/uploads/invitations/${id}/${name}?t=${t}`, exists: () => fs.existsSync(path.join(uploadsOf(id), name)) };
    }
    const put = (id: string, body: unknown) => putInvitation(request(body, "PUT") as never, params(id));

    for (const [label, file, toBody] of [
      ["QRIS", "qris.webp", (url: string) => ({ featureSettings: { qrisImageUrl: url } })],
      ["musik", "wedding-song.mp3", (url: string) => ({ musicUrl: url })],
      ["logo vendor", "vendor-0.webp", (url: string) => ({ featureSettings: { vendors: [{ name: "V", logoUrl: url }] } })],
    ] as Array<[string, string, (url: string) => Record<string, unknown>]>) {
      it(`mengganti ${label} tidak menghapus berkas barunya`, async () => {
        const inv = await makeInvitation("DRAFT");
        const media = place(inv.id, file);
        expect((await put(inv.id, toBody(media.url(1)))).status).toBe(200);
        expect((await put(inv.id, toBody(media.url(2)))).status).toBe(200);
        const exists = media.exists();
        fs.rmSync(uploadsOf(inv.id), { recursive: true, force: true });
        expect(exists).toBe(true);
      });
    }

    it("melepas QRIS saat DRAFT menghapus berkasnya", async () => {
      const inv = await makeInvitation("DRAFT");
      const media = place(inv.id, "qris.webp");
      await put(inv.id, { featureSettings: { qrisImageUrl: media.url(1) } });
      await put(inv.id, { featureSettings: { qrisImageUrl: "" } });
      const exists = media.exists();
      fs.rmSync(uploadsOf(inv.id), { recursive: true, force: true });
      expect(exists).toBe(false);
    });

    it("melepas musik di satu kolom tidak menghapus berkas yang masih dirujuk kolom lain", async () => {
      const inv = await makeInvitation("DRAFT");
      const media = place(inv.id, "wedding-song.mp3");
      await put(inv.id, { musicUrl: media.url(1), featureSettings: { musicUrl: media.url(1) } });
      await put(inv.id, { musicUrl: "" });
      const exists = media.exists();
      fs.rmSync(uploadsOf(inv.id), { recursive: true, force: true });
      expect(exists).toBe(true);
    });

    it("undangan terbit dengan kunci darurat: berkas yang dipakai HTML tayang tidak dihapus", async () => {
      const inv = await makeInvitation("PUBLISHED", { publishedAt: new Date(), isLockedPermanently: true, adminUnlockedUntil: new Date(Date.now() + 3_600_000) });
      const media = place(inv.id, "qris.webp");
      await prisma.invitation.update({ where: { id: inv.id }, data: { featureSettings: { qrisImageUrl: media.url(1) } } });
      expect((await put(inv.id, { featureSettings: { qrisImageUrl: "" } })).status).toBe(200);
      const exists = media.exists();
      fs.rmSync(uploadsOf(inv.id), { recursive: true, force: true });
      expect(exists).toBe(true);
    });
  });

  describe("PATCH setelah terbit menerima payload asli UI", () => {
    const patch = (id: string, featureSettings: Record<string, unknown>) => patchInvitation(request({ featureSettings }, "PATCH") as never, params(id));
    for (const [label, payload] of [
      ["template WhatsApp (/dashboard/guests)", { waTemplate: "Halo {nama_tamu}" }],
      ["GuestOpeningSetupModal", { memoriesOpeningLayout: "classic", memoriesCardInstruction: "Pindai", memoriesCoverPhoto: "" }],
      ["PrintableQRCardModal", { memoriesCardLayout: "classic", memoriesCardEyebrow: "Momen", memoriesCardInstruction: "Pindai" }],
    ] as Array<[string, Record<string, unknown>]>) {
      it(label, async () => {
        const inv = await makeInvitation("PUBLISHED", { publishedAt: new Date() });
        expect((await patch(inv.id, payload)).status).toBe(200);
      });
    }

    it("isi undangan tetap terkunci", async () => {
      const inv = await makeInvitation("PUBLISHED", { publishedAt: new Date() });
      expect((await patch(inv.id, { waTemplate: "x", qrisImageUrl: "https://contoh.id/q.png" })).status).toBe(403);
      expect((await patch(inv.id, { showGift: false })).status).toBe(403);
    });
  });

  it("unggah video: diterima di enam slot yang ditawarkan Studio, ditolak di slot khusus gambar", async () => {
    const inv = await makeInvitation("DRAFT");
    const send = (slot: string, ip: string) => {
      const form = new FormData();
      form.set("slot", slot);
      form.set("invitationId", inv.id);
      form.set("file", new File([new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0])], "a.mp4", { type: "video/mp4" }));
      return upload(new NextRequest("http://localhost/api/client/upload", { method: "POST", body: form, headers: { "cf-connecting-ip": ip } }));
    };
    const slots = ["LANDING_COVER", "LANDING_COVER_DESKTOP", "HOME_PHOTO", "DESKTOP_SIDEBAR", "GLOBAL_FIXED_BG", "CLOSING_COVER"];
    for (const [i, slot] of slots.entries()) {
      // Isi berkas bukan video utuh, jadi yang diharapkan galat pemrosesan video, bukan penolakan jenis slot.
      expect([slot, (await send(slot, `203.0.113.${i}`)).status]).not.toEqual([slot, 400]);
    }
    expect((await send("GROOM_PHOTO", "203.0.113.50")).status).toBe(400);
    expect((await send("QRIS", "203.0.113.51")).status).toBe(400);
  });

  for (const locked of [false, true]) {
    it(`TAKEN_DOWN lewat retensi dibersihkan sekali dan tetap TAKEN_DOWN (kamera terkunci: ${locked})`, async () => {
      const inv = await makeInvitation("TAKEN_DOWN", {
        memoriesUploadLocked: locked, galleryExpiresAt: new Date("2026-02-01"),
        eventData: [{ title: "Resepsi", date: "2026-01-01", time: "11:00", timezone: "WIB", isPrimary: true }],
      });
      await prisma.guestMemory.create({ data: { invitationId: inv.id, mediaUrl: "/uploads/guest-memories/x.webp", thumbnailUrl: "/uploads/guest-memories/x.webp", senderName: "T", senderEmail: "t@t.local", message: "" } });
      await prisma.invitationMedia.createMany({
        data: [
          { invitationId: inv.id, mediaSlot: "LANDING_COVER", localPath: `/uploads/invitations/${inv.id}/landing-cover.webp` },
          { invitationId: inv.id, mediaSlot: "HOME_PHOTO", localPath: "https://lh3.googleusercontent.com/d/contoh" },
        ],
      });
      await runLifecycleCleanup({ invitationIds: [inv.id] });
      expect(await prisma.guestMemory.count({ where: { invitationId: inv.id } })).toBe(0);
      expect((await prisma.invitationMedia.findMany({ where: { invitationId: inv.id } })).map((m) => m.mediaSlot)).toEqual(["HOME_PHOTO"]);
      expect(await prisma.invitation.findUniqueOrThrow({ where: { id: inv.id } })).toMatchObject({ status: "TAKEN_DOWN", memoriesUploadLocked: true });
    });
  }
});
