import type { NextConfig } from "next";
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig: NextConfig = {
  reactStrictMode: false,

  // Builds wait for a slow API instead of giving up on a page. See deploy/README.md.
  staticPageGenerationTimeout: 240,
  ...(process.env.BUILD_CPUS ? { experimental: { cpus: Number(process.env.BUILD_CPUS) } } : {}),

  async headers() {
    return [
      {
        // Everything except /checkout (handled separately below so it can be noindex + no-store).
        source: "/((?!checkout).*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Added: tell Google canonical host
          { key: "X-Robots-Tag", value: "index, follow" },
        ],
      },
      {
        // Per-user, token-bearing checkout page opened inside the app WebView:
        // never cache, never index. (X-Frame-Options omitted — RN WebView is not an iframe.)
        source: "/checkout",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },

  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/**" },
      { protocol: "https", hostname: "synctrip.in", pathname: "/AllImages/**" },
      { protocol: "https", hostname: "synctrip-image-storage.s3.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "synctrip.in", pathname: "/**" },
      { protocol: "https", hostname: "static.vecteezy.com", pathname: "/**" },
      { protocol: "https", hostname: "assets-in.bmscdn.com", pathname: "/**" },
      { protocol: "https", hostname: "via.placeholder.com", pathname: "/**" },
      { protocol: "https", hostname: "muddietrails.com", pathname: "/**" },
      { protocol: "https", hostname: "cdn-icons-png.flaticon.com", pathname: "/**" },
      { protocol: "http", hostname: "localhost", pathname: "/**" },
      { protocol: "https", hostname: "picsum.photos", pathname: "/**" },
      { protocol: "https", hostname: "wbksuxwcqnzuppviunfz.supabase.co", pathname: "/**" },
      { protocol: "https", hostname: "synctrip-backend.vercel.app", pathname: "/**" },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.synctrip.in', pathname: '/**' },
      { protocol: 'https', hostname: 'synctrip.gumlet.io', pathname: '/**' },
      { protocol: 'https', hostname: 'image-synctrip.gumlet.io', pathname: '/**' },
    ],
  },

  async redirects() {
    return [
      // 1. CANONICAL HOST: www → non-www (301 permanent)
      // Fixes the GSC split between www.synctrip.in and synctrip.in
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.synctrip.in' }],
        destination: 'https://synctrip.in/:path*',
        permanent: true,
      },

      // The new homepage was previewed at /newhome before it replaced /.
      { source: "/newhome", destination: "/", permanent: true },

      // 2. Your existing app-shell redirects (unchanged)
      {
        source: "/(chats|user|create|userTrip|userTrips|trips|notifications|how-it-works)/:path*",
        destination: '/',
        permanent: false,
      },
    ];
  },
};

module.exports = withBundleAnalyzer(nextConfig);