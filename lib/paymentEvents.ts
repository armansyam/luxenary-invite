import { EventEmitter } from "events";
import { randomUUID } from "crypto";
import { Client } from "pg";
import { pool } from "./prisma";
import { logger } from "./logger";

/**
 * Singleton PaymentEmitter with Multi-Process PostgreSQL LISTEN/NOTIFY Bridge
 * 
 * Bekerja cross-process pada PM2 Cluster Mode (maupun multi-instance container).
 * Ketika webhook pembayaran atau admin trigger event di instance A, PostgreSQL NOTIFY
 * mem-broadcast event secara instan (<5ms) ke seluruh instance PM2 lainnya sehingga
 * SSE stream klien di instance B langsung menerima event lunas/reject seketika.
 */
declare global {
  var paymentEmitter: EventEmitter | undefined;
  var pgSubscriberClient: Client | undefined;
  var paymentInstanceId: string | undefined;
  var paymentSubscribing: boolean | undefined;
}

const PG_CHANNEL = "payment_events";
// Build produksi (Turbopack) dapat menyalin modul ini ke beberapa chunk server. Id proses, status subscriber, dan
// emitter disimpan di globalThis agar rute webhook dan rute SSE dalam satu proses memakai emitter yang sama.
const INSTANCE_ID: string = (global.paymentInstanceId ??= randomUUID());

interface PaymentEventPayload {
  status: string;
  planType?: string;
  rejectReason?: string;
  _fromPg?: boolean;
  [key: string]: unknown;
}

function scheduleReconnect() {
  const timer = setTimeout(setupPgSubscriber, 5000);
  timer.unref?.();
}

export function setupPgSubscriber() {
  if (typeof window !== "undefined") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (global.pgSubscriberClient || global.paymentSubscribing) return;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return;

  global.paymentSubscribing = true;
  const client = new Client({ connectionString });

  client
    .connect()
    .then(async () => {
      global.paymentSubscribing = false;
      global.pgSubscriberClient = client;

      client.on("notification", (msg) => {
        if (msg.channel !== PG_CHANNEL || !msg.payload) return;
        try {
          const { origin, orderId, data } = JSON.parse(msg.payload);
          if (origin && origin === INSTANCE_ID) return;
          if (orderId && data) {
            // Emit secara lokal di instance ini dengan flag _fromPg agar tidak re-broadcast
            EventEmitter.prototype.emit.call(paymentEmitter, orderId, { ...data, _fromPg: true });
          }
        } catch (err) {
          logger.error("PaymentEvents", "Notifikasi PostgreSQL tidak dapat diurai", err);
        }
      });

      client.on("error", (err) => {
        logger.error("PaymentEvents", "Subscriber PostgreSQL terputus; menyambung ulang dalam 5 detik", err);
        global.pgSubscriberClient = undefined;
        global.paymentSubscribing = false;
        scheduleReconnect();
      });

      client.on("end", () => {
        global.pgSubscriberClient = undefined;
        global.paymentSubscribing = false;
        scheduleReconnect();
      });

      await client.query(`LISTEN ${PG_CHANNEL}`);
    })
    .catch((err) => {
      global.paymentSubscribing = false;
      logger.error("PaymentEvents", "Subscriber PostgreSQL gagal tersambung; mencoba ulang dalam 5 detik", err);
      scheduleReconnect();
    });
}

/**
 * Broadcast event ke PostgreSQL NOTIFY agar seluruh worker PM2 menerima sinyal
 */
async function broadcastToPostgres(orderId: string, data: PaymentEventPayload) {
  try {
    const payload = JSON.stringify({ origin: INSTANCE_ID, orderId, data });
    await pool.query("SELECT pg_notify($1, $2)", [PG_CHANNEL, payload]);
  } catch (err) {
    logger.error("PaymentEvents", "Gagal menyiarkan notifikasi pembayaran lintas instance", err);
  }
}

/**
 * Emitter dibuat dan ditambal sekali per proses. Tambalan memanggil `EventEmitter.prototype` langsung, bukan metode
 * yang sedang terpasang, sehingga salinan modul lain tidak bisa menambal di atas tambalan (siaran ganda).
 */
function createPaymentEmitter(): EventEmitter {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(200);

  // Aktifkan bridge LISTEN secara malas (lazy) saat listener SSE pertama dipasang agar tidak membuka koneksi saat `next build`
  emitter.on = function (event: string | symbol, listener: (...args: unknown[]) => void) {
    setupPgSubscriber();
    return EventEmitter.prototype.on.call(emitter, event, listener);
  };

  emitter.once = function (event: string | symbol, listener: (...args: unknown[]) => void) {
    setupPgSubscriber();
    return EventEmitter.prototype.once.call(emitter, event, listener);
  };

  // Intersep emit untuk otomatis broadcast cross-process jika bukan berasal dari PG
  emitter.emit = function (event: string | symbol, ...args: unknown[]): boolean {
    const data = args[0] as PaymentEventPayload | undefined;

    if (typeof event === "string" && (!data || !data._fromPg)) {
      broadcastToPostgres(event, data || { status: "UNKNOWN" });
    }

    return EventEmitter.prototype.emit.call(emitter, event, ...args);
  };

  return emitter;
}

const paymentEmitter: EventEmitter = (global.paymentEmitter ??= createPaymentEmitter());

export { paymentEmitter };
