import type { NextConfig } from "next";

/**
 * Safety guard: fixture/mock API data must never ship in a production build.
 * NEXT_PUBLIC_API_MODE=mock is for local development only.
 */
if (process.env.NEXT_PUBLIC_API_MODE === "mock" && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_API_MODE=mock is not allowed in a production build. Unset it or point the app at the real Django API.",
  );
}

/** Hostnames allowed for next/image remote media (comma separated, e.g. "media.example.org,localhost"). */
const mediaHosts = (process.env.NEXT_PUBLIC_MEDIA_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

/**
 * Optional same-origin proxy (recommended deployment, see INTEGRATION_NOTES D1).
 * When API_PROXY_TARGET is set (e.g. http://localhost:8000), /api/v1/* is forwarded to Django.
 * This is plain request forwarding. No business logic lives in Next.
 */
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, "");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: mediaHosts.map((hostname) => ({ hostname })),
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    if (!apiProxyTarget) return [];
    return [{ source: "/api/v1/:path*", destination: `${apiProxyTarget}/api/v1/:path*` }];
  },
};

export default nextConfig;
