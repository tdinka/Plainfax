import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";
import { GUIDES } from "@/lib/guides";

// Built per request so it uses the live APP_URL rather than whatever was set at build time.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return [
    { url: `${base}/`, priority: 1 },
    ...GUIDES.map((g) => ({ url: `${base}/${g.slug}`, priority: 0.8 })),
    { url: `${base}/fax-cover-sheet`, priority: 0.8 },
    { url: `${base}/photos-to-pdf`, priority: 0.8 },
    { url: `${base}/photo-to-scan`, priority: 0.8 },
    { url: `${base}/fax-number-checker`, priority: 0.8 },
    { url: `${base}/fax-us-link`, priority: 0.8 },
    { url: `${base}/fax-log`, priority: 0.8 },
    { url: `${base}/fax-cost-calculator`, priority: 0.8 },
    { url: `${base}/fax-confidentiality-notice`, priority: 0.8 },
    { url: `${base}/terms`, priority: 0.2 },
    { url: `${base}/privacy`, priority: 0.2 },
  ];
}
