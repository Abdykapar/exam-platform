import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Where the NestJS API runs. The browser calls the relative /api, which is proxied here.
// In production Caddy already routes /api to the backend, so this rewrite is a fallback.
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Self-contained server bundle (.next/standalone) so production needs no node_modules install
  output: "standalone",
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
      // Uploaded images: Caddy serves them in production, the backend in development
      { source: "/uploads/:path*", destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
