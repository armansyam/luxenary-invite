/**
 * Jatah foto per sesi kamera tamu: sisa jatah sesi pindah ke sesi berikutnya, sesi terakhir memakai seluruh sisa total
 * acara, dan teks batas yang sama dipakai rute unggah dan kamera.
 */
import { describe, it, expect } from "vitest";
import {
  calculateSessionCumulativeQuota,
  lastMemoriesSessionIndex,
  memoriesFollowingSession,
  type MemoriesScheduleResult,
  type MemoriesSession,
} from "@/lib/domainUtils";
import { guestRollEmptyMessage, sessionPhotosFullMessage } from "@/lib/memoriesRollCopy";

const twoSessions = (a: number, b: number) =>
  [
    { id: "a", name: "Akad", date: "2099-05-10", startTime: "08:00", endTime: "10:00", timezone: "WITA", allocatedQuota: a },
    { id: "b", name: "Resepsi", date: "2099-05-10", startTime: "11:00", endTime: "14:00", timezone: "WITA", allocatedQuota: b },
  ] satisfies MemoriesSession[];

function scheduleAt(sessions: MemoriesSession[], activeSessionIndex: number): MemoriesScheduleResult {
  return {
    startTime: null,
    endTime: null,
    isCustom: true,
    isSessionActive: true,
    currentSession: sessions[activeSessionIndex] ?? null,
    nextSession: null,
    isAllFinished: false,
    sessions,
    activeSessionIndex,
  };
}

describe("jatah foto per sesi", () => {
  it("sisa jatah Akad pindah ke Resepsi (500/500, Akad terpakai 300 → Resepsi 700)", () => {
    expect(calculateSessionCumulativeQuota(twoSessions(500, 500), 0, 1000, 0)).toBe(500);
    expect(calculateSessionCumulativeQuota(twoSessions(500, 500), 1, 1000, 300) - 300).toBe(700);
    expect(calculateSessionCumulativeQuota(twoSessions(500, 500), 1, 1000, 500) - 500).toBe(500);
  });

  it("sesi terakhir memakai seluruh sisa total walau jatah sesi diisi lebih kecil dari total (300/300 dari 1000)", () => {
    expect(calculateSessionCumulativeQuota(twoSessions(300, 300), 1, 1000, 300) - 300).toBe(700);
    expect(calculateSessionCumulativeQuota(twoSessions(300, 300), 1, 1000, 100) - 100).toBe(900);
  });

  it("satu sesi atau di luar sesi: batasnya total acara", () => {
    expect(calculateSessionCumulativeQuota([twoSessions(10, 0)[0]], 0, 1000, 0)).toBe(1000);
    expect(calculateSessionCumulativeQuota(twoSessions(10, 10), -1, 1000, 0)).toBe(1000);
  });
});

describe("sesi terakhir menurut jam, bukan urutan baris", () => {
  it("baris pertama yang jamnya paling akhir adalah sesi terakhir", () => {
    const rows = [
      { name: "Resepsi", date: "2099-05-10", startTime: "19:00", endTime: "22:00" },
      { name: "Akad", date: "2099-05-10", startTime: "08:00", endTime: "10:00" },
    ];
    expect(lastMemoriesSessionIndex(rows, [{ date: "2099-05-10", isPrimary: true, timezone: "WITA" }])).toBe(0);
  });

  it("jam sama: baris terakhir; tanpa tanggal dilewati; tanpa sesi -1", () => {
    const same = { date: "2099-05-10", startTime: "08:00", endTime: "10:00" };
    expect(lastMemoriesSessionIndex([same, same], [])).toBe(1);
    expect(lastMemoriesSessionIndex([same, { startTime: "23:00" }], [])).toBe(0);
    expect(lastMemoriesSessionIndex([], [])).toBe(-1);
  });
});

describe("teks roll baru di sesi berikutnya", () => {
  it("hari sama hanya jam; hari berbeda ikut tanggal; sesi terakhir null", () => {
    expect(memoriesFollowingSession(scheduleAt(twoSessions(5, 5), 0))).toEqual({ name: "Resepsi", opensAt: "pukul 11.00 WITA" });
    const nextDay = [twoSessions(5, 5)[0], { ...twoSessions(5, 5)[1], date: "2099-05-11" }];
    expect(memoriesFollowingSession(scheduleAt(nextDay, 0))?.opensAt).toBe("11 Mei 2099 pukul 11.00 WITA");
    expect(memoriesFollowingSession(scheduleAt(twoSessions(5, 5), 1))).toBeNull();
  });

  it("pesan roll habis dan sesi penuh", () => {
    const following = { name: "Resepsi", opensAt: "pukul 11.00 WITA" };
    expect(guestRollEmptyMessage("Akad", following, 15)).toBe("Jatah foto Anda di sesi Akad sudah habis. Anda dapat 15 foto baru saat Resepsi dibuka pukul 11.00 WITA.");
    expect(guestRollEmptyMessage("Resepsi", null, 15)).toBe("Jatah foto Anda sudah habis. Terima kasih sudah ikut mengabadikan acara ini.");
    expect(sessionPhotosFullMessage("Akad", following)).toBe("Foto untuk sesi Akad sudah penuh. Kamera dibuka lagi saat Resepsi, pukul 11.00 WITA.");
  });
});
