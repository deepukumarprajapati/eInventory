import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Auth + Prisma session data on almost every shop route — keep classic
  // dynamic rendering for Phase 1. Revisit Cache Components later with Suspense.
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
