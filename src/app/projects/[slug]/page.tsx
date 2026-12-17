import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import { pageMeta } from "@/lib/meta";
import { fmt, getStats } from "@/lib/stats";
import { LINK_TEXT, PROJECTS, areaLabel, getAllStars } from "@/data/content";
import { PROJECTS_PATH, areaHref, projectHref } from "@/data/routes";
import { ProjectTile, Visual, headline, sumDownloads } from "@/components/ui";

export const revalidate = 86400;
export const dynamicParams = false;

type Params = { params: Promise<{ slug: string }> };

/** Every project in content.ts gets a page; any other slug is a 404. */
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = PROJECTS.find((x) => x.slug === slug);
  return p ? pageMeta(p.title, p.kicker, projectHref(p.slug)) : {};
}

/** One project: what it is and its number up top, the live demo beside it, the detail below. */
export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const i = PROJECTS.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const p = PROJECTS[i];
  const prev = PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(i + 1) % PROJECTS.length];

  const [stats, stars] = await Promise.all([getStats(), getAllStars()]);
  const m = headline(p, stats);
  const downloads = sumDownloads(p.hf, stats);
  const starCount = p.github ? stars[p.github] ?? 0 : 0;
  const counts = [
    p.metric && downloads > 0 ? `${fmt(downloads)} downloads on Hugging Face` : null,
    starCount > 0 ? `${fmt(starCount)} ${starCount === 1 ? "star" : "stars"} on GitHub` : null,
  ].filter(Boolean);
  const hasStage = Boolean(p.visual || p.cover);

  return (
    <>
      <section className="neo-pagehead neo-detail-head" aria-labelledby="page-title">
        <div className={`neo-wrap neo-detail-grid${hasStage ? "" : " is-solo"}`}>
          <div>
            <nav aria-label="Breadcrumb" className="neo-crumbs">
              <ol>
                <li><Link href={PROJECTS_PATH}>Projects</Link></li>
                <li><Link href={areaHref(p.area)}>{areaLabel(p.area)}</Link></li>
              </ol>
            </nav>
            <div className="neo-project-head neo-detail-title">
              <ProjectTile p={p} size={64} />
              <div>
                <p className="neo-tag-dark">{p.tag}</p>
                <h1 id="page-title" className="neo-page-h1 is-project">{p.title}</h1>
              </div>
            </div>
            <p className="neo-page-lede">{p.kicker}</p>
            {m && (
              <p className="neo-detail-metric">
                <span className="neo-detail-metric-n">{m.value}</span>
                <span className="neo-detail-metric-l">{m.label}</span>
              </p>
            )}
            <div className="neo-ctas">
              {p.links.map((l, k) => (
                <a key={l.href} href={l.href} className={`neo-btn ${k === 0 ? "neo-btn-blue" : "neo-btn-ghost"}`} target="_blank" rel="noreferrer">
                  {LINK_TEXT[l.href] ?? l.label} ↗
                </a>
              ))}
            </div>
            {counts.length > 0 && <p className="neo-detail-counts">{counts.join(" · ")}</p>}
          </div>

          {p.visual ? (
            <div className={`neo-card-stage neo-detail-stage${p.visual === "cloud" ? "" : " neo-stage-pad"}`}>
              <Visual kind={p.visual} />
            </div>
          ) : (
            p.cover && (
              <figure className="neo-detail-cover" style={{ aspectRatio: p.cover.aspect }}>
                <Image
                  src={p.cover.src}
                  alt={p.cover.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 600px, 100vw"
                  unoptimized={p.cover.src.endsWith(".svg")}
                  className="object-cover"
                />
              </figure>
            )
          )}
        </div>
      </section>

      <section className="neo-section neo-detail-body">
        <div className="neo-wrap">
          <div className="neo-detail-cols">
            <div>
              <h2 className="neo-h3">Overview</h2>
              <p className="neo-detail-text">{p.body}</p>
            </div>
            <aside className="neo-facts" aria-label="At a glance">
              <h2 className="neo-facts-k">Key facts</h2>
              <ul className="neo-facts-list">
                {p.proof.map((x) => <li key={x}>{x}</li>)}
              </ul>
              <h2 className="neo-facts-k">Built with</h2>
              <ul className="flex flex-wrap gap-2">
                {p.stack.map((s) => <li key={s} className="neo-chip">{s}</li>)}
              </ul>
            </aside>
          </div>

          <nav aria-label="Other projects" className="neo-pager">
            <Link href={projectHref(prev.slug)} className="neo-pager-link">
              <span className="neo-pager-k"><FiArrowLeft aria-hidden /> Previous</span>
              <span className="neo-pager-t">{prev.title}</span>
              <span className="neo-pager-a">{areaLabel(prev.area)}</span>
            </Link>
            <Link href={projectHref(next.slug)} className="neo-pager-link is-next">
              <span className="neo-pager-k">Next <FiArrowRight aria-hidden /></span>
              <span className="neo-pager-t">{next.title}</span>
              <span className="neo-pager-a">{areaLabel(next.area)}</span>
            </Link>
          </nav>
          <p className="neo-pager-all">
            <Link href={PROJECTS_PATH} className="neo-link">All {PROJECTS.length} projects</Link>
          </p>
        </div>
      </section>
    </>
  );
}
