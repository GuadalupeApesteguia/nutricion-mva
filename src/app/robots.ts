import type { MetadataRoute } from "next";
import { BUSINESS } from "@/config/business";

export default function robots(): MetadataRoute.Robots {
  return {
    // /admin y /mis-datos NO se bloquean acá: tienen "noindex" y, si se bloquearan, los buscadores no podrían leerlo.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/"] },
    sitemap: `${BUSINESS.siteUrl}/sitemap.xml`,
  };
}
