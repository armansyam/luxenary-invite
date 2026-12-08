/**
 * Faktor skala teks tampilan menurut panjang nama. Ukuran huruf nama di master diskala mengikuti lebar layar
 * (`clamp(..., vw, ...)`), sehingga patahan barisnya sama di semua ponsel; faktor ini mengecilkan nama yang lebih panjang
 * dari panjang acuan agar tetap muat di baris yang sama. Master memakainya sebagai
 * `font-size: calc(clamp(1.7rem, 8.6vw, 3.4rem) * var(--lux-name-fit, 1))`.
 *
 * --lux-name-fit         nama yang tampil sebaris: "A & B" (pernikahan), nama lengkap (personal), judul acara (acara)
 * --lux-name-fit-single  satu nama per baris: nama terpanjang dari pasangan, nama panggilan, judul acara
 */
// Acuan 16 diukur di ameera (Playfair Display, sampul 9.6vw, padding 32px): "A. Syahrul & Eriskah" dengan acuan 18
// lebih lebar 5px dari ruangnya di 360px, sehingga pindah baris hanya di ponsel kecil.
const COMBINED_REFERENCE = 16;
const SINGLE_REFERENCE = 10;
// Di bawah 0.5 nama terlalu kecil untuk dibaca; nama sepanjang itu (> 32 karakter) dibiarkan pindah baris.
const MIN_FIT = 0.5;
// Judul acara adalah frasa yang wajar pindah baris di antara kata. Faktor 0.5 membuat judul 41 karakter (lapang, 17px)
// lebih kecil dari "Rekan / Tamu Undangan" di bawahnya; 0.7 menjaga judul tetap teks terbesar di sampul.
const EVENT_REFERENCE = 24;
const EVENT_MIN_FIT = 0.7;

function fit(reference: number, text: string, min = MIN_FIT): number {
  const length = text.replace(/\s+/g, " ").trim().length;
  if (length <= reference) return 1;
  return Math.max(min, Math.round((reference / length) * 100) / 100);
}

export function nameFitFactors(data: Record<string, unknown>, eventType: string): { combined: number; single: number } {
  const str = (key: string) => String(data[key] ?? "");
  if (eventType === "EVENT") {
    const factor = fit(EVENT_REFERENCE, str("eventTitle"), EVENT_MIN_FIT);
    return { combined: factor, single: factor };
  }
  if (eventType === "PERSONAL") {
    return { combined: fit(COMBINED_REFERENCE, str("mainName")), single: fit(SINGLE_REFERENCE, str("mainNickname") || str("mainName")) };
  }
  const first = str("firstName");
  const second = str("secondName");
  return {
    combined: fit(COMBINED_REFERENCE, `${first} & ${second}`),
    single: fit(SINGLE_REFERENCE, first.length >= second.length ? first : second),
  };
}

export function nameFitStyle(data: Record<string, unknown>, eventType: string): string {
  const { combined, single } = nameFitFactors(data, eventType);
  return `<style id="lux-name-fit">:root{--lux-name-fit:${combined};--lux-name-fit-single:${single}}</style>`;
}
