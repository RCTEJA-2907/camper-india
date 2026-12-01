import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ffmpeg-static resolves its binary relative to its own folder, so keep it out of the bundle.
  serverExternalPackages: ["ffmpeg-static"],
  experimental: {
    // Hosts upload photos and short walkaround videos through server actions.
    serverActions: { bodySizeLimit: "100mb" },
  },
};

export default nextConfig;
