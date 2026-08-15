import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";
import { getDictionary } from "@/i18n";

/**
 * Social share card, generated at build time.
 *
 * Generating rather than shipping a PNG keeps the image in sync with the copy
 * automatically — a hand-made asset silently goes stale the first time the
 * tagline changes.
 *
 * Only system fonts are available in this runtime. That is acceptable for
 * Cyrillic here because the rendering happens on the server, where a Cyrillic-
 * capable face is present; if a future design calls for Geist specifically, the
 * font file must be loaded and passed through `ImageResponse`'s `fonts` option.
 */
const dict = getDictionary();

export const alt = `${dict.meta.name} — ${dict.meta.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: "rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 30,
          }}
        >
          🔍
        </div>
        <div style={{ fontSize: 30, fontWeight: 600 }}>{siteConfig.name}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            maxWidth: 940,
          }}
        >
          {dict.meta.ogHeadline}
        </div>
        <div style={{ fontSize: 28, opacity: 0.85, maxWidth: 860 }}>{dict.meta.ogSubline}</div>
      </div>
    </div>,
    size,
  );
}
