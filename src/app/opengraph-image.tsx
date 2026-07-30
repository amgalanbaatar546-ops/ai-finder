import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

/**
 * Social share card, generated at build time.
 *
 * Generating rather than shipping a PNG keeps the image in sync with the copy
 * automatically — a hand-made asset silently goes stale the first time the
 * tagline changes. Only system fonts and inline styles are available in this
 * runtime, so the styling is intentionally plain.
 */
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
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
            fontSize: 76,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            maxWidth: 900,
          }}
        >
          Upload a photo. Find the cheapest price worldwide.
        </div>
        <div style={{ fontSize: 30, opacity: 0.85, maxWidth: 820 }}>
          Compare global marketplaces and order directly to Mongolia — shipping and customs
          included.
        </div>
      </div>
    </div>,
    size,
  );
}
