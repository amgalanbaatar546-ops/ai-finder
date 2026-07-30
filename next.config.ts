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
    ],
    formats: ["image/avif", "image/webp"],
  },

  experimental: {
    // Server Actions receive user-supplied images; 8 MB matches the client-side
    // compression ceiling enforced by the upload feature in Phase 2.
    serverActions: { bodySizeLimit: "8mb" },
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
