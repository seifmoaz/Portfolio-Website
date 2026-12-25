import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/work/schwepps", destination: "/work/schweppes", permanent: true },
      // Addresses from the original static site.
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/work.html", destination: "/work", permanent: true },
      { source: "/project.html", destination: "/work", permanent: true },
      { source: "/photography.html", destination: "/photography", permanent: true },
      { source: "/shop.html", destination: "/shop", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
