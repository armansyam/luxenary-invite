/**
 * Layar penutup kamera: saat Delayed Reveal menahan galeri, tamu melihat jadwal buka galeri, bukan tombol galeri.
 * Jadwalnya sama dengan aturan halaman galeri (jam selesai acara utama, zona waktu acara).
 */
import { describe, it, expect } from "vitest";
import { delayedGalleryOpenLabel } from "@/lib/lifecycleDates";

const eventData = [{ title: "Resepsi", date: "2026-12-05", endTime: "14:00", timezone: "WITA", isPrimary: true }];

describe("delayedGalleryOpenLabel", () => {
  it("menampilkan tanggal dan jam selesai acara utama pada zona waktu acara", () => {
    expect(delayedGalleryOpenLabel(true, eventData, new Date("2026-12-05T05:00:00Z"))).toBe("5 Desember 2026 • 14.00 WITA");
  });

  it("null bila Delayed Reveal nonaktif, jam sudah lewat, atau tanpa acara bertanggal", () => {
    expect(delayedGalleryOpenLabel(false, eventData, new Date("2026-12-05T05:00:00Z"))).toBeNull();
    expect(delayedGalleryOpenLabel(true, eventData, new Date("2026-12-05T06:00:00Z"))).toBeNull();
    expect(delayedGalleryOpenLabel(true, [], new Date("2026-12-05T05:00:00Z"))).toBeNull();
  });
});
