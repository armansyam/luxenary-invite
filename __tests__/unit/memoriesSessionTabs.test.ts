/**
 * Tab sesi di galeri tamu: foto dikelompokkan menurut jendela sesi kamera yang sama dengan rute unggah
 * (mulai sampai selesai + 15 menit), tanpa kolom sesi di database.
 */
import { describe, it, expect } from "vitest";
import { getMemoriesActiveSchedule, memoriesSessionIndexAt, type MemoriesSession } from "@/lib/domainUtils";

const sessions: MemoriesSession[] = [
  { id: "akad", name: "Akad Nikah", date: "2026-12-12", startTime: "08:00", endTime: "10:00", timezone: "WITA" },
  { id: "resepsi", name: "Resepsi", date: "2026-12-12", startTime: "11:00", endTime: "14:00", timezone: "WITA" },
];

describe("memoriesSessionIndexAt", () => {
  it("foto di dalam jam sesi masuk sesi itu (zona waktu sesi dihormati)", () => {
    expect(memoriesSessionIndexAt(new Date("2026-12-12T08:00:00+08:00"), sessions)).toBe(0);
    expect(memoriesSessionIndexAt(new Date("2026-12-12T01:30:00Z"), sessions)).toBe(0);
    expect(memoriesSessionIndexAt(new Date("2026-12-12T13:59:00+08:00"), sessions)).toBe(1);
  });

  it("toleransi 15 menit setelah sesi tutup sama dengan rute unggah", () => {
    expect(memoriesSessionIndexAt(new Date("2026-12-12T10:15:00+08:00"), sessions)).toBe(0);
    expect(memoriesSessionIndexAt(new Date("2026-12-12T10:16:00+08:00"), sessions)).toBe(-1);
  });

  it("foto di luar semua sesi (jam sesi diubah belakangan) tidak masuk tab sesi mana pun", () => {
    expect(memoriesSessionIndexAt(new Date("2026-12-12T07:59:00+08:00"), sessions)).toBe(-1);
    expect(memoriesSessionIndexAt(new Date("2026-12-13T12:00:00+08:00"), sessions)).toBe(-1);
  });

  it("jendela yang dipakai galeri sama dengan yang dipakai kamera untuk menerima unggahan", () => {
    const { sessions: chronological } = getMemoriesActiveSchedule({ memoriesSessions: [sessions[1], sessions[0]] }, []);
    expect(chronological.map((s) => s.name)).toEqual(["Akad Nikah", "Resepsi"]);
    expect(memoriesSessionIndexAt(new Date("2026-12-12T12:00:00+08:00"), chronological)).toBe(1);
  });
});
