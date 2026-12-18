import type { NextConfig } from "next";
import path from "path";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    // Permissive enough to keep Next.js, Tailwind, EmailJS and Bakong working
    // while still blocking framed embedding and cross-origin defaults.
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
      "connect-src 'self' https:",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  turbopack: {
    root: path.join(__dirname),
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async redirects() {
    // The wishlist/favorites feature was removed. Send old bookmarks and
    // indexed URLs to the product catalog instead of a broken page.
    return [
      ...[
        "/wishlist",
        "/favorites",
        "/favourites",
        "/account/wishlist",
        "/account/favorites",
        "/account/favourites",
        "/reviews",
        "/reviews/:path*",
      ].map((source) => ({
        source,
        destination: "/products",
        permanent: true,
      })),
      {
        source: "/products/:id/reviews",
        destination: "/products/:id",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
