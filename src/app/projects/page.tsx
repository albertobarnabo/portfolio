import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { PROJECTS_PATH } from "@/data/routes";
import { pageMeta } from "@/lib/meta";
import { getStats } from "@/lib/stats";
import { AREAS, LANGS_ORDER, PROJECTS, SEARCH_EXAMPLES, SKILL_TAGS, areaLabel, getAllStars, searchTerms, tagLabel, tagsOf } from "@/data/content";
import { ProjectCard } from "@/components/ui";
import ProjectBrowser, { type BrowseItem } from "./ProjectBrowser";

export const metadata: Metadata = pageMeta(
  "Projects",
  `${PROJECTS.length} open-source AI projects: search and retrieval, model training, agents and LLM tooling, document AI, and apps. Search by skill or framework.`,
  PROJECTS_PATH,
);
export const revalidate = 86400;

/** Every project in one searchable list, filtered by area, skill and language. */
export default async function Projects() {
  const [stats, stars] = await Promise.all([getStats(), getAllStars()]);

  const items: BrowseItem[] = PROJECTS.map((p) => {
    const tags = tagsOf(p);
    return {
      slug: p.slug,
      area: p.area,
      lang: p.lang,
      tags,
      stars: p.github ? stars[p.github] ?? 0 : 0,
      title: p.title,
      text: [p.title, p.tag, p.kicker, p.body, areaLabel(p.area), p.lang, ...p.stack, ...p.proof, ...tags.map(tagLabel)].join(" ").toLowerCase(),
      card: <ProjectCard p={p} stats={stats} stars={stars} />,
    };
  });
  const langs = LANGS_ORDER.filter((l) => PROJECTS.some((p) => p.lang === l)).map((l) => ({ id: l, label: l }));

  return (
    <>
      <section className="neo-pagehead" aria-labelledby="page-title">
        <div className="neo-wrap">
          <h1 id="page-title" className="neo-page-h1">Projects</h1>
          <p className="neo-page-lede">
            {PROJECTS.length} projects across {AREAS.length} areas, all open source. Search by skill or framework, or filter by
            area and language.
          </p>
        </div>
      </section>

      <section className="neo-index" aria-label="All projects">
        <ProjectBrowser
          items={items}
          areas={AREAS.map((a) => ({ id: a.id, label: a.label }))}
          tags={SKILL_TAGS.filter((t) => items.some((it) => it.tags.includes(t.id)))}
          langs={langs}
          terms={searchTerms()}
          examples={SEARCH_EXAMPLES}
        />
        <p className="neo-wrap neo-index-foot">
          Forks, university coursework and early experiments stay on{" "}
          <a href={SITE.github} className="neo-link" target="_blank" rel="noreferrer">GitHub ↗</a>
        </p>
      </section>
    </>
  );
}
