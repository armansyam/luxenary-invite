import { describe, it, expect } from "vitest";
import { nameFitFactors, nameFitStyle } from "@/lib/themeEngine/nameFit";

describe("faktor skala nama", () => {
  it("nama pendek tidak dikecilkan; nama panjang dikecilkan sebanding panjangnya", () => {
    expect(nameFitFactors({ firstName: "Ali", secondName: "Sri" }, "WEDDING")).toEqual({ combined: 1, single: 1 });
    // "A. Syahrul & Eriskah" = 20 karakter, acuan 16.
    expect(nameFitFactors({ firstName: "A. Syahrul", secondName: "Eriskah" }, "WEDDING")).toEqual({ combined: 0.8, single: 1 });
    expect(nameFitFactors({ firstName: "Muhammad Rizky", secondName: "Nurul Aisyah" }, "WEDDING")).toEqual({ combined: 0.55, single: 0.71 });
  });

  it("tidak pernah di bawah 0.5; nama sepanjang itu dibiarkan pindah baris", () => {
    expect(nameFitFactors({ firstName: "Andi Muhammad Syahrul Ramadhana", secondName: "Eriskah Maharani Putri" }, "WEDDING").combined).toBe(0.5);
  });

  it("personal memakai nama lengkap dan panggilan, acara memakai judul acara", () => {
    expect(nameFitFactors({ mainName: "Muhammad Rizky Pratama", mainNickname: "Rizky" }, "PERSONAL")).toEqual({ combined: 0.73, single: 1 });
    // Judul acara: acuan 24, batas bawah 0.7 agar tetap teks terbesar di sampul.
    expect(nameFitFactors({ eventTitle: "Grand Opening Luxvite" }, "EVENT")).toEqual({ combined: 1, single: 1 });
    expect(nameFitFactors({ eventTitle: "Seminar Nasional Ekonomi Digital Makassar" }, "EVENT")).toEqual({ combined: 0.7, single: 0.7 });
  });

  it("gaya yang disuntikkan hanya berisi angka", () => {
    expect(nameFitStyle({ firstName: "<b>", secondName: "x" }, "WEDDING")).toBe('<style id="lux-name-fit">:root{--lux-name-fit:1;--lux-name-fit-single:1}</style>');
  });
});
