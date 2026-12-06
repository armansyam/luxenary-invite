import { escapeHtml } from "@/lib/escapeHtml";
import { safeHref } from "@/lib/safeUrl";
import { normalizeMemoriesWebLayout, type MemoriesWebLayout } from "@/lib/featureSettings";

export interface GuestMemoryPreviewItem {
  id?: string;
  senderName?: string | null;
  senderEmail?: string | null;
  message?: string | null;
  mediaUrl: string;
  thumbnailUrl?: string | null;
}

export interface BuildMemoriesSectionOptions {
  invitationId: string;
  isDemo: boolean;
  layout: unknown;
  eyebrow: string;
  title: string;
  subtitle: string;
  openCameraLabel: string;
  viewGalleryLabel: string;
  shareMomentUrl: string;
  fullGalleryUrl: string;
  memories: GuestMemoryPreviewItem[];
  messageByToken: Map<string, string>;
  locale?: "id" | "en";
  sectionClassName?: string;
  sectionId?: string;
  editableLabels?: boolean;
}

function firstNameOf(raw: string | null | undefined, fallback: string): string {
  const trimmed = String(raw || "").trim();
  return (trimmed.split(/\s+/)[0] || fallback).slice(0, 24);
}

function renderStoriesTrackHtml(
  items: GuestMemoryPreviewItem[],
  messageByToken: Map<string, string>,
  guestFallback: string,
): { itemsHtml: string; isMarquee: boolean } {
  const isMarquee = items.length > 5;
  const avatars = items
    .map((sm) => {
      const msg = (sm.senderEmail ? messageByToken.get(sm.senderEmail) : undefined) || sm.message || "";
      const fullUrl = safeHref(sm.mediaUrl);
      const thumbUrl = safeHref(sm.thumbnailUrl || sm.mediaUrl);
      const firstName = firstNameOf(sm.senderName, guestFallback);
      return `
      <button type="button" class="lux-story-circle-item" data-url="${fullUrl}" data-name="${escapeHtml(sm.senderName || guestFallback)}" data-msg="${escapeHtml(msg)}" onclick="window.luxOpenMemoryPreview && window.luxOpenMemoryPreview(this.dataset.url, this.dataset.name, this.dataset.msg)">
        <span class="lux-story-ring">
          <span class="lux-story-inner">
            <img src="${thumbUrl}" alt="${escapeHtml(sm.senderName || guestFallback)}" loading="lazy" />
          </span>
        </span>
        <span class="lux-story-name">${escapeHtml(firstName)}</span>
      </button>`;
    })
    .join("");

  return {
    itemsHtml: isMarquee ? `${avatars}${avatars}` : avatars,
    isMarquee,
  };
}

function renderMasonryTilesHtml(
  items: GuestMemoryPreviewItem[],
  messageByToken: Map<string, string>,
  guestFallback: string,
): string {
  return items
    .map((sm, idx) => {
      const msg = (sm.senderEmail ? messageByToken.get(sm.senderEmail) : undefined) || sm.message || "";
      const fullUrl = safeHref(sm.mediaUrl);
      const thumbUrl = safeHref(sm.thumbnailUrl || sm.mediaUrl);
      const firstName = firstNameOf(sm.senderName, guestFallback);
      // Selang-seling rasio potret (3:4) & persegi (1:1) agar membentuk ritme mosaik editorial yang rapi.
      const tall = idx % 2 === 0;
      return `
      <button type="button" class="lux-masonry-tile ${tall ? "lux-masonry-tall" : "lux-masonry-square"}" data-url="${fullUrl}" data-name="${escapeHtml(sm.senderName || guestFallback)}" data-msg="${escapeHtml(msg)}" onclick="window.luxOpenMemoryPreview && window.luxOpenMemoryPreview(this.dataset.url, this.dataset.name, this.dataset.msg)">
        <img src="${thumbUrl}" alt="${escapeHtml(sm.senderName || guestFallback)}" loading="lazy" />
        <span class="lux-masonry-caption">${escapeHtml(firstName)}</span>
      </button>`;
    })
    .join("");
}

export function buildGuestMemoriesSectionHtml(opts: BuildMemoriesSectionOptions): string {
  const mode: MemoriesWebLayout = normalizeMemoriesWebLayout(opts.layout);
  const isEn = opts.locale === "en";
  const guestFallback = isEn ? "Guest" : "Tamu";
  const sectionClass = opts.sectionClassName || "sec-flow slide-section";
  const sectionId = opts.sectionId || "section-memories";

  const eyebrowAttr = opts.editableLabels ? ' data-lux-field="customLabels.memoriesEyebrow"' : "";
  const titleAttr = opts.editableLabels ? ' data-lux-field="customLabels.memoriesTitle"' : "";
  const subtitleAttr = opts.editableLabels ? ' data-lux-field="customLabels.memoriesSubtitle"' : "";

  let highlightsHtml = "";
  if (mode === "stories") {
    const storySlice = [...opts.memories].slice(0, 10);
    const { itemsHtml, isMarquee } = renderStoriesTrackHtml(storySlice, opts.messageByToken, guestFallback);
    const headerTitle = isEn ? "GUEST PHOTOS" : "FOTO DARI PARA TAMU";
    const countText = isEn ? `${storySlice.length} Photos` : `${storySlice.length} Foto`;

    highlightsHtml = `
      <div id="luxMemoriesHighlights" class="memories-highlights-wrapper" data-layout="stories" data-inv-id="${opts.isDemo ? "" : escapeHtml(opts.invitationId)}" data-locale="${isEn ? "en" : "id"}" style="${storySlice.length > 0 ? "" : "display: none;"}">
        <div class="lux-memories-head">
          <span class="lux-memories-head-left">
            <span class="lux-memories-live-dot"></span>
            <span>${escapeHtml(headerTitle)}</span>
          </span>
          <span id="luxMemoriesCountLabel" class="lux-memories-count">${escapeHtml(countText)}</span>
        </div>
        <div class="story-circles-track-wrapper">
          <div id="luxMemoriesTrack" class="story-circles-track ${isMarquee ? "is-marquee" : ""}">${itemsHtml}</div>
        </div>
      </div>`;
  } else if (mode === "grid") {
    const gridSlice = opts.memories.slice(0, 6);
    const tilesHtml = renderMasonryTilesHtml(gridSlice, opts.messageByToken, guestFallback);
    const headerTitle = isEn ? "CANDID HIGHLIGHTS" : "CUPLIKAN MOMEN TAMU";
    const countText = isEn ? `${gridSlice.length} Latest` : `${gridSlice.length} Terbaru`;

    highlightsHtml = `
      <div id="luxMemoriesHighlights" class="memories-highlights-wrapper" data-layout="grid" data-inv-id="${opts.isDemo ? "" : escapeHtml(opts.invitationId)}" data-locale="${isEn ? "en" : "id"}" style="${gridSlice.length > 0 ? "" : "display: none;"}">
        <div class="lux-memories-head">
          <span class="lux-memories-head-left">
            <span class="lux-memories-live-dot"></span>
            <span>${escapeHtml(headerTitle)}</span>
          </span>
          <span id="luxMemoriesCountLabel" class="lux-memories-count">${escapeHtml(countText)}</span>
        </div>
        <div id="luxMemoriesGrid" class="lux-memories-masonry">${tilesHtml}</div>
      </div>`;
  }

  const storiesCss =
    mode === "stories"
      ? `
        @keyframes luxStoryLoop {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .story-circles-track-wrapper {
          overflow: hidden;
          width: 100%;
          position: relative;
          mask-image: linear-gradient(to right, transparent, black 5%, black 95%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 5%, black 95%, transparent);
        }
        .story-circles-track {
          display: flex;
          gap: 14px;
          width: max-content;
          margin: 0 auto;
          justify-content: center;
        }
        .story-circles-track.is-marquee {
          animation: luxStoryLoop 24s linear infinite;
        }
        .story-circles-track:hover {
          animation-play-state: paused !important;
        }
        .lux-story-circle-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
          width: 68px;
          cursor: pointer;
          background: none;
          border: none;
          padding: 0;
          color: inherit;
          font: inherit;
        }
        .lux-story-ring {
          width: 58px;
          height: 58px;
          border-radius: 9999px;
          padding: 2px;
          display: block;
          box-sizing: border-box;
          background: linear-gradient(135deg, var(--accent, var(--gold, var(--primary, currentColor))), var(--primary, var(--gold-dim, var(--accent, currentColor))));
          box-shadow: 0 4px 12px color-mix(in srgb, var(--accent, var(--primary, currentColor)) 28%, transparent);
        }
        .lux-story-inner {
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          background: var(--bg-dark, var(--bg-root));
          border: 2px solid color-mix(in srgb, var(--bg-dark, var(--bg-root)) 85%, currentColor);
        }
        .lux-story-inner img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .lux-story-name {
          font-size: 11px;
          max-width: 65px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-weight: 600;
          opacity: 0.85;
          color: inherit;
          text-align: center;
        }`
      : "";

  const gridCss =
    mode === "grid"
      ? `
        .lux-memories-masonry {
          column-count: 3;
          column-gap: 8px;
        }
        @media (max-width: 340px) {
          .lux-memories-masonry {
            column-count: 2;
          }
        }
        .lux-masonry-tile {
          position: relative;
          display: block;
          width: 100%;
          margin: 0 0 8px 0;
          break-inside: avoid;
          -webkit-column-break-inside: avoid;
          border-radius: 12px;
          overflow: hidden;
          padding: 0;
          cursor: pointer;
          border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
          background: color-mix(in srgb, var(--bg-dark, var(--bg-root)) 35%, transparent);
          transition: transform 0.2s ease;
        }
        .lux-masonry-tile:hover {
          transform: translateY(-2px);
        }
        .lux-masonry-tall {
          aspect-ratio: 3 / 4;
        }
        .lux-masonry-square {
          aspect-ratio: 1 / 1;
        }
        .lux-masonry-tile img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .lux-masonry-caption {
          position: absolute;
          inset: auto 0 0 0;
          padding: 16px 8px 6px 8px;
          font-size: 10px;
          font-weight: 600;
          text-align: left;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          background: linear-gradient(to top, color-mix(in srgb, var(--bg-dark, var(--bg-root)) 85%, transparent), transparent);
          color: var(--on-dark, var(--bg-light, var(--gold-pale, var(--text-heading, var(--text-main)))));
        }`
      : "";

  const includeHydrationAndModal = mode !== "minimal";

  return `
      <section class="${escapeHtml(sectionClass)}" id="${escapeHtml(sectionId)}" data-section-alias="guest-memories" data-memories-layout="${mode}" style="position: relative; padding: 3rem 1rem;">
        <a id="guest-memories" style="display:none;"></a>
        <div class="sec-content-box reveal-on-scroll" style="max-width: 580px; margin: 0 auto; text-align: center;">
          <span class="sec-eyebrow"${eyebrowAttr}>${escapeHtml(opts.eyebrow)}</span>
          <h2 class="sec-main-title serif"${titleAttr}>${escapeHtml(opts.title)}</h2>
          <p class="moment-quote serif"${subtitleAttr} style="max-width: 480px; margin: 0 auto 1.5rem auto; font-size: 0.82rem; line-height: 1.6; opacity: 0.82;">
            ${escapeHtml(opts.subtitle)}
          </p>

          <a href="${safeHref(opts.shareMomentUrl)}" class="btn-memories-camera">
            ${escapeHtml(opts.openCameraLabel)}
          </a>

          ${highlightsHtml}

          <div style="text-align: center;">
            <a href="${safeHref(opts.fullGalleryUrl)}" class="btn-outline-box btn-memories-gallery">
              <span>${escapeHtml(opts.viewGalleryLabel)}</span>
              <span style="font-size: 14px; margin-top: -2px;">&rarr;</span>
            </a>
          </div>
        </div>
      </section>

      <style>
        .btn-memories-camera {
          display: block;
          width: 100%;
          max-width: 360px;
          margin: 0 auto 1.6rem auto;
          padding: 14px 20px;
          border-radius: 9999px;
          background: linear-gradient(135deg, var(--primary, var(--gold, var(--accent))), var(--secondary, var(--gold-dim, var(--accent, var(--primary)))));
          color: var(--on-primary, var(--bg-light, var(--text-main)));
          font-weight: 700;
          font-size: 0.88rem;
          letter-spacing: 0.06em;
          text-align: center;
          text-decoration: none;
          box-shadow: 0 6px 20px color-mix(in srgb, var(--primary, var(--accent, currentColor)) 28%, transparent);
          transition: transform 0.18s ease, opacity 0.18s ease;
        }
        .btn-memories-camera:hover {
          transform: translateY(-1px);
          opacity: 0.94;
        }
        .btn-memories-gallery {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 28px;
          font-size: 12px;
          font-weight: 700;
          border-radius: 9999px;
          text-decoration: none;
          color: var(--canvas-accent, var(--primary, currentColor));
          border: 1px solid color-mix(in srgb, var(--canvas-accent, var(--primary, currentColor)) 45%, transparent);
          letter-spacing: 0.08em;
          transition: transform 0.2s ease, background-color 0.2s ease;
        }
        .btn-memories-gallery:hover {
          background: color-mix(in srgb, currentColor 10%, transparent);
          transform: translateY(-1px);
        }
        ${
          includeHydrationAndModal
            ? `
        .memories-highlights-wrapper {
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
          background: color-mix(in srgb, currentColor 5%, transparent);
          border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
          border-radius: 20px;
          padding: 14px 12px;
          margin-bottom: 1.5rem;
          overflow: hidden;
        }
        .lux-memories-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          font-size: 10px;
          font-weight: 700;
          opacity: 0.85;
          padding: 0 4px;
          letter-spacing: 0.05em;
        }
        .lux-memories-head-left {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .lux-memories-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: var(--accent, var(--gold, var(--primary, currentColor)));
          display: inline-block;
        }
        .lux-memories-count {
          font-size: 10px;
          opacity: 0.65;
          font-family: monospace;
        }
        .lux-memory-preview-modal {
          display: none;
          position: fixed;
          inset: 0;
          z-index: 999999;
          background: color-mix(in srgb, var(--bg-dark, var(--bg-root)) 92%, transparent);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 16px;
          color: var(--on-dark, var(--bg-light, var(--gold-pale, var(--text-heading, var(--text-main)))));
        }`
            : ""
        }
        ${storiesCss}
        ${gridCss}
      </style>

      ${
        includeHydrationAndModal
          ? `
      <div id="luxMemoryPreviewModal" class="lux-memory-preview-modal" onclick="window.luxCloseMemoryPreview && window.luxCloseMemoryPreview(event)">
        <button type="button" onclick="window.luxCloseMemoryPreview && window.luxCloseMemoryPreview()" aria-label="Tutup" style="position: absolute; top: 16px; right: 16px; background: none; border: none; color: inherit; font-size: 26px; font-weight: 700; cursor: pointer; padding: 6px;">&times;</button>
        <div id="luxMemoryPreviewContent" onclick="event.stopPropagation()" style="max-width: 90vw; max-height: 75vh; display: flex; align-items: center; justify-content: center;"></div>
        <div id="luxMemoryPreviewCaption" style="margin-top: 14px; text-align: center; color: inherit; max-width: 480px;"></div>
      </div>

      <script>
        (function() {
          window.luxOpenMemoryPreview = function(url, name, msg) {
            var modal = document.getElementById('luxMemoryPreviewModal');
            var content = document.getElementById('luxMemoryPreviewContent');
            var caption = document.getElementById('luxMemoryPreviewCaption');
            if (!modal || !content || !url) return;

            content.textContent = '';
            var previewImg = document.createElement('img');
            previewImg.src = url;
            previewImg.alt = name || '';
            previewImg.style.cssText = 'max-height: 75vh; max-width: 100%; border-radius: 16px; object-fit: contain;';
            content.appendChild(previewImg);

            if (caption) {
              caption.textContent = '';
              var nameEl = document.createElement('div');
              nameEl.style.cssText = 'font-weight: 700; font-size: 14px;';
              nameEl.textContent = name || '';
              caption.appendChild(nameEl);
              if (msg) {
                var msgEl = document.createElement('div');
                msgEl.style.cssText = 'font-size: 12px; opacity: 0.82; margin-top: 4px; font-style: italic;';
                msgEl.textContent = '\u201C' + msg + '\u201D';
                caption.appendChild(msgEl);
              }
            }

            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
          };

          window.luxCloseMemoryPreview = function(e) {
            if (!e || e.target === document.getElementById('luxMemoryPreviewModal') || e.target.tagName === 'BUTTON') {
              var modal = document.getElementById('luxMemoryPreviewModal');
              if (modal) {
                modal.style.display = 'none';
                document.body.style.overflow = '';
              }
            }
          };

          var box = document.getElementById('luxMemoriesHighlights');
          var invId = box && box.getAttribute('data-inv-id');
          if (!box || !invId) return;

          var hydrated = false;
          function hydrateMemories() {
            if (hydrated) return;
            hydrated = true;
            fetch('/api/public/memories/' + encodeURIComponent(invId))
              .then(function(r) { return r.ok ? r.json() : null; })
              .then(function(list) {
                if (!Array.isArray(list)) return;
                if (list.length === 0) {
                  box.style.display = 'none';
                  return;
                }
                var layout = box.getAttribute('data-layout');
                var isEn = box.getAttribute('data-locale') === 'en';
                var fallback = isEn ? 'Guest' : 'Tamu';
                var countEl = document.getElementById('luxMemoriesCountLabel');

                function firstWord(s) {
                  var t = String(s || '').trim();
                  return (t.split(/\\s+/)[0] || fallback).slice(0, 24);
                }

                if (layout === 'stories') {
                  var track = document.getElementById('luxMemoriesTrack');
                  if (!track) return;
                  var slice = list.slice(0, 10);
                  var marquee = slice.length > 5;
                  track.textContent = '';
                  track.classList.toggle('is-marquee', marquee);
                  var renderList = marquee ? slice.concat(slice) : slice;
                  renderList.forEach(function(item) {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'lux-story-circle-item';
                    var full = item.mediaUrl || '';
                    var thumb = item.thumbnailUrl || item.mediaUrl || '';
                    var sName = item.senderName || fallback;
                    var sMsg = item.message || '';
                    btn.addEventListener('click', function() {
                      window.luxOpenMemoryPreview(full, sName, sMsg);
                    });
                    var ring = document.createElement('span');
                    ring.className = 'lux-story-ring';
                    var inner = document.createElement('span');
                    inner.className = 'lux-story-inner';
                    var img = document.createElement('img');
                    img.src = thumb;
                    img.alt = sName;
                    img.loading = 'lazy';
                    inner.appendChild(img);
                    ring.appendChild(inner);
                    var lbl = document.createElement('span');
                    lbl.className = 'lux-story-name';
                    lbl.textContent = firstWord(sName);
                    btn.appendChild(ring);
                    btn.appendChild(lbl);
                    track.appendChild(btn);
                  });
                  if (countEl) countEl.textContent = slice.length + (isEn ? ' Photos' : ' Foto');
                  box.style.display = '';
                } else if (layout === 'grid') {
                  var grid = document.getElementById('luxMemoriesGrid');
                  if (!grid) return;
                  var gSlice = list.slice(0, 6);
                  grid.textContent = '';
                  gSlice.forEach(function(item, idx) {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'lux-masonry-tile ' + (idx % 2 === 0 ? 'lux-masonry-tall' : 'lux-masonry-square');
                    var full = item.mediaUrl || '';
                    var thumb = item.thumbnailUrl || item.mediaUrl || '';
                    var sName = item.senderName || fallback;
                    var sMsg = item.message || '';
                    btn.addEventListener('click', function() {
                      window.luxOpenMemoryPreview(full, sName, sMsg);
                    });
                    var img = document.createElement('img');
                    img.src = thumb;
                    img.alt = sName;
                    img.loading = 'lazy';
                    var cap = document.createElement('span');
                    cap.className = 'lux-masonry-caption';
                    cap.textContent = firstWord(sName);
                    btn.appendChild(img);
                    btn.appendChild(cap);
                    grid.appendChild(btn);
                  });
                  if (countEl) countEl.textContent = gSlice.length + (isEn ? ' Latest' : ' Terbaru');
                  box.style.display = '';
                }
              })
              .catch(function() {});
          }

          var sec = box.closest('section') || box;
          if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function(entries) {
              if (entries.some(function(e) { return e.isIntersecting; })) {
                io.disconnect();
                hydrateMemories();
              }
            }, { rootMargin: '300px' });
            io.observe(sec);
          } else {
            hydrateMemories();
          }
        })();
      </script>`
          : ""
      }
  `;
}
