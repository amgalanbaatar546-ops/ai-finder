import type { NextConfig } from "next";

/**
 * Security headers applied to every response.
 *
 * Content-Security-Policy note
 * ----------------------------
 * A nonce-based CSP is the gold standard, but in the App Router a nonce must be
 * minted per request in middleware, which opts every route out of static
 * rendering. For a marketing site whose landing page must be served statically
 * from the edge, that trade is not worth it today. We therefore ship the
 * high-value directives that cost nothing (`frame-ancestors`, `object-src`,
 * `base-uri`, `form-action`) and revisit script-src hardening in Phase 5, where
 * the authenticated dashboard — dynamic by nature — can adopt nonces with no
 * static-rendering penalty.
 */
const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(self), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "img-src 'self' blob: data: https:",
      "font-src 'self' data:",
      // `unsafe-inline`/`unsafe-eval` are required by the Next.js runtime and
      // React Refresh. See the note above — tightened in Phase 5.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'self' https:",
      "upgrade-insecure-requests",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  /**
   * Separate build directories for development and production.
   *
   * `next dev` uses Turbopack while `next build` uses webpack, and the two
   * write incompatible artifacts. Sharing one `.next` directory means running
   * a production build and then starting the dev server leaves Turbopack
   * reading webpack-generated files — which surfaces as a baffling
   * "Module not found: Can't resolve '@vercel/turbopack-next/internal/font/
   * google/font'" rather than anything that points at the real cause.
   *
   * Next.js sets NODE_ENV itself before loading this config: `development`
   * for `next dev`, `production` for `next build` and `next start`. So the
   * production path stays `.next` and deployment is completely unaffected.
   */
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",

  // Emits a minimal server bundle for the Docker image added in Phase 5.
  // Vercel ignores this and uses its own output tracing.
  output: process.env.DOCKER_BUILD === "true" ? "standalone" : undefined,

  images: {
    // Marketplace thumbnails are remote by definition. Every host is
    // allow-listed explicitly — a wildcard here is an open image proxy.
    remotePatterns: [
      { protocol: "https", hostname: "**.ufs.sh" },
      { protocol: "https", hostname: "utfs.io" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      // Marketplace listing thumbnails, shown inline in the price comparison.
      // Hosts are named exactly rather than wildcarded to the marketplace's
      // apex domain: these images are chosen by a third party and rendered on
      // our page, so the allow-list is the boundary that keeps `next/image`
      // from becoming an open proxy for anything eBay or Rakuten will serve.
      // eBay serves listing images from regional i.ebayimg.com hosts.
      { protocol: "https", hostname: "i.ebayimg.com" },
      { protocol: "https", hostname: "thumbs.ebaystatic.com" },
      // Rakuten Ichiba's image CDN.
      { protocol: "https", hostname: "thumbnail.image.rakuten.co.jp" },
      { protocol: "https", hostname: "image.rakuten.co.jp" },
    ],
    formats: ["image/avif", "image/webp"],
  },

  experimental: {
    // Server Actions receive user-supplied images, and this limit applies to the
    // *encoded* body, not the file. The photo crosses the wire as base64, which
    // costs four characters per three bytes — so the 8 MB image the upload form
    // advertises arrives as ~10.7 MB of payload. Setting this to 8 MB silently
    // rejected every photo over ~6.3 MB before any application code ran: no
    // validation error, no log line, no `SearchQuery` row, just a request that
    // never came back. 12 MB clears an 8 MB image with room for the hint and the
    // framework's own envelope.
    //
    // The client downscales before sending (see `photo-search.tsx`), so this is
    // the outer guard rather than the everyday path.
    serverActions: { bodySizeLimit: "12mb" },
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
