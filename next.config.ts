import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Hosts upload photos and short walkaround videos through server actions.
    serverActions: { bodySizeLimit: "100mb" },
  },
};

export default nextConfig;
