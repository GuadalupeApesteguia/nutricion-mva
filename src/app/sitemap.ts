import type { MetadataRoute } from "next";
import { BUSINESS } from "@/config/business";

// Solo páginas públicas. "Mi espacio" y el panel no se listan.
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${BUSINESS.siteUrl}${path}`;
  return [
    { url: url("/"), changeFrequency: "monthly", priority: 1 },
    { url: url("/privacidad"), changeFrequency: "yearly", priority: 0.3 },
    { url: url("/condiciones"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
