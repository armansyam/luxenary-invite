import { escapeHtml } from "@/lib/escapeHtml";
import { resolvePublicAppOrigin } from "@/lib/domainUtils";

/**
 * Menyisipkan <link rel="canonical"> ke HTML mentah yang disajikan route handler (demo tema, portofolio), yang tidak
 * melewati metadata root layout. Canonical selalu ke domain utama, tanpa query.
 */
export function withCanonicalLink(html: string, pathname: string): string {
  if (!html.includes("</head>")) return html;
  const tag = `<link rel="canonical" href="${escapeHtml(`${resolvePublicAppOrigin()}${pathname}`)}">`;
  return html.replace("</head>", `${tag}</head>`);
}
