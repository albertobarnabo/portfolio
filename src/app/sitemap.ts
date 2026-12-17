import type { MetadataRoute } from "next";
import { PROJECTS } from "@/data/content";
import { CONTACT_PATH, HOME_PATH, MODELS_PATH, PROJECTS_PATH, projectHref } from "@/data/routes";
import { SITE } from "@/data/site";

const url = (path: string) => new URL(path, SITE.url).toString();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: url(HOME_PATH), changeFrequency: "monthly", priority: 1 },
    { url: url(PROJECTS_PATH), changeFrequency: "monthly", priority: 0.9 },
    { url: url(MODELS_PATH), changeFrequency: "monthly", priority: 0.7 },
    { url: url(CONTACT_PATH), changeFrequency: "yearly", priority: 0.6 },
    ...PROJECTS.map((p) => ({ url: url(projectHref(p.slug)), changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
