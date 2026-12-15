import type { MetadataRoute } from "next";
import { authConfig } from "@/lib/auth/config";

// Keep crawlers on public pages; account, dashboard and API pages have nothing to index.
// Built per request: APP_URL is only set at runtime on Railway, not when the image is built.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/host", "/messages", "/bookings", "/trips", "/quotes", "/workshop", "/login", "/signup", "/stories/new", "/*/claim", "/*/quote", "/*/report"],
    },
    sitemap: `${authConfig.appUrl}/sitemap.xml`,
  };
}
