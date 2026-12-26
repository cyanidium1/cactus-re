import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Listing photos are plain <img> with Sanity CDN srcsets (see src/lib/sanity/image.ts),
  // so nothing goes through Vercel's image optimiser and its quota.
  images: { unoptimized: true },
  // Fonts and the beach photo the link preview images are drawn with (src/lib/og/card.tsx reads them from disk)
  outputFileTracingIncludes: { "/og/**": ["./src/assets/og/**"] },
  async redirects() {
    return [
      // The old /services page was an unfinished stub ("serv").
      { source: "/services", destination: "/", permanent: true },
      { source: "/en/services", destination: "/en", permanent: true },
      { source: "/ru/services", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/images/hero/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
