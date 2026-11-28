import type { NextConfig } from "next";

// Supabase Storage public objects (any project ref) — next.config may be
// evaluated before .env files are loaded, so don't depend on env here.
const storagePattern = { protocol: "https" as const, hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" };
// Cloudflare R2 public bucket (r2.dev) and, when configured, a custom media domain.
const r2Pattern = { protocol: "https" as const, hostname: "**.r2.dev" };
const mediaHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_MEDIA_BASE_URL ? new URL(process.env.NEXT_PUBLIC_MEDIA_BASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      storagePattern,
      r2Pattern,
      ...(mediaHost && !mediaHost.endsWith(".r2.dev") ? [{ protocol: "https" as const, hostname: mediaHost }] : []),
    ],
    formats: ["image/avif", "image/webp"],
    // Local dev only: NAT64 networks resolve Supabase to 64:ff9b::/96, which the
    // optimizer treats as private. Production keeps the SSRF protection on.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
