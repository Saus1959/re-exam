import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Browser calls to /api/* are proxied to the Express server (one origin, so session cookies just work).
  async rewrites() {
    return { beforeFiles: [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }], afterFiles: [], fallback: [] };
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
