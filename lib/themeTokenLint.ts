/**
 * Pemeriksa token master tema. renderTemplate merender token yang tidak dikirim composer sebagai string kosong tanpa
 * galat, jadi salah ketik (`{{storyTitel}}`) atau token milik jenis acara lain (`{{firstName}}` di master personal)
 * baru ketahuan saat undangan dibuka. Token bertitik (`{{featureSettings.x}}`) dianggap sah bila akarnya dikirim.
 */
const TOKEN_REGEX = /\{\{\s*(?:#if\s+|#unless\s+)?([\w.]+)\s*\}\}/g;

export function themeTokensOf(html: string): Set<string> {
  const tokens = new Set<string>();
  for (const m of html.matchAll(TOKEN_REGEX)) if (m[1] !== "else") tokens.add(m[1]);
  return tokens;
}

export function unknownThemeTokens(html: string, data: Record<string, unknown>): string[] {
  return [...themeTokensOf(html)].filter((t) => !(t.split(".")[0] in data)).sort();
}
