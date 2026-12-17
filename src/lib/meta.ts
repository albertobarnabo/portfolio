import type { Metadata } from "next";
import { SITE } from "@/data/site";

/** The card LinkedIn, Slack and others show when a link is shared: name, job title and employer over the ECB photo. */
export const SHARE_IMAGE = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: `${SITE.name}, ${SITE.role} at the ${SITE.org}, in front of the ECB tower in Frankfurt`,
};

/** Title, description, canonical URL and share card for one page. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  const full = `${title} — ${SITE.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, siteName: SITE.name, locale: "en_US", type: "website", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: full, description, images: [SHARE_IMAGE.url] },
  };
}
