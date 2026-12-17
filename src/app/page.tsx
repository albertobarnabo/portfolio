import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { IconType } from "react-icons";
import { LuBriefcase, LuGraduationCap, LuLandmark, LuPlane } from "react-icons/lu";
import { FiActivity, FiArrowRight, FiArrowUpRight, FiFileText, FiGitBranch, FiSearch, FiTarget, FiZap } from "react-icons/fi";
import { RESEARCH, SITE, TIMELINE } from "@/data/site";
import { fmt, getStats } from "@/lib/stats";
import { NOW, PROJECTS, ROUTE, SELECTED, UPSTREAM, areaLabel } from "@/data/content";
import { Flag } from "@/components/Flags";
import Reveal from "@/components/Reveal";
import { CONTACT_PATH, MODELS_PATH, PROJECTS_PATH, projectHref } from "@/data/routes";
import { ProjectTile, Visual, headline } from "@/components/ui";

export const revalidate = 86400;
export const metadata: Metadata = { alternates: { canonical: "/" } };

// Who this page is about, in the form search engines read (no email: that stays on the contact page).
const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE.name,
  jobTitle: SITE.role,
  worksFor: { "@type": "Organization", name: SITE.org },
  address: { "@type": "PostalAddress", addressLocality: SITE.city, addressCountry: "DE" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "Politecnico di Milano" },
    { "@type": "CollegeOrUniversity", name: "Xi’an Jiaotong University" },
  ],
  url: SITE.url,
  image: `${SITE.url}/profile_photo.jpg`,
  sameAs: [SITE.linkedin, SITE.github, SITE.hf],
};

const CAP_ICONS: Record<(typeof NOW.caps)[number]["icon"], IconType> = {
  zap: FiZap, branch: FiGitBranch, file: FiFileText, search: FiSearch, target: FiTarget, gauge: FiActivity,
};

// The pitch under the job title. The employer has its own line, so it isn't repeated here.
const PITCH = "I take LLM pipelines and agentic applications from prototype to production. On my own time, I train small models and publish them.";

/** Home: who Alberto is. The work has its own pages; three projects here point the way in. */
export default async function Home() {
  const stats = await getStats();
  const total = stats.modelDownloads + stats.datasetDownloads;
  // Three proofs in CV order (experience, outside proof, education), each with its context spelled out.
  const proof = [
    { n: "Since 2022", l: "building with LLMs, first in research, now in production" },
    { n: fmt(total), l: "downloads of my models and datasets on Hugging Face" },
    { n: "M.Sc.", l: "Politecnico di Milano and Xi’an Jiaotong University, double degree" },
  ];
  const research = TIMELINE.find((t) => t.title === "AI Researcher")!;
  const selected = SELECTED.map((slug) => PROJECTS.find((p) => p.slug === slug)!);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
      {/* ── Hero: name, job title and employer like a business card, beside the photo at the ECB ── */}
      <section className="neo-cover" aria-label="Introduction">
        <div className="neo-cover-photo">
          <Image
            src="/about/ecb.jpg"
            alt={`${SITE.name} in front of the European Central Bank in Frankfurt`}
            fill
            priority
            sizes="(min-width: 1024px) 60vw, 100vw"
          />
        </div>
        <div id="top" className="neo-wrap neo-cover-body">
          <div className="neo-cover-text">
            <p className="neo-cover-name">{SITE.name}</p>
            <h1 className="neo-cover-h1">{SITE.role}</h1>
            <p className="neo-cover-org">
              <LuLandmark aria-hidden />
              {SITE.org}
              <span>· {SITE.city}</span>
            </p>
            <p className="neo-cover-lede">{PITCH}</p>
            <div className="neo-ctas">
              <Link href={PROJECTS_PATH} className="neo-btn neo-btn-blue">See projects</Link>
              <Link href={CONTACT_PATH} className="neo-btn neo-btn-ghost">Contact</Link>
            </div>
          </div>
          <dl className="neo-proof">
            {proof.map((p) => (
              <div key={p.l}>
                <dt>{p.l}</dt>
                <dd>{p.n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Experience: the current role up front, research before it ─────── */}
      <section id="experience" className="neo-section" aria-labelledby="experience-title">
        <div className="neo-wrap">
          <h2 id="experience-title" className="neo-h2">Experience</h2>

          <Reveal className="neo-now" glow threshold={0.25}>
            <div className="neo-now-main">
              <p className="neo-now-when">
                <span className="neo-live-dot" aria-hidden />
                {NOW.when} · {NOW.city}
              </p>
              <h3 className="neo-now-title">{NOW.title}</h3>
              <p className="neo-now-org">{NOW.org} <span>· {NOW.team}</span></p>
              <p className="neo-now-summary">{NOW.summary}</p>
            </div>
            <ul className="neo-now-caps" aria-label="What the role covers">
              {NOW.caps.map((c, i) => {
                const Icon = CAP_ICONS[c.icon];
                return (
                  <li key={c.label} style={{ "--d": `${240 + i * 70}ms` } as React.CSSProperties}>
                    <span className="neo-now-icon"><Icon aria-hidden /></span>
                    {c.label}
                  </li>
                );
              })}
            </ul>
          </Reveal>

          <article className="neo-role">
            <div>
              <p className="neo-when">{research.period}</p>
              <h3 className="neo-cv-title">{research.title}</h3>
              <p className="neo-cv-org">{research.org}</p>
              <p className="neo-body mt-3">{research.note}</p>
            </div>
            <div className="neo-thesis">
              <p className="neo-thesis-k">Master’s thesis</p>
              <p className="neo-thesis-t">{RESEARCH.title}</p>
              <p className="neo-body mt-2">{RESEARCH.body}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                {RESEARCH.links.map((l) => <a key={l.href} href={l.href} className="neo-link" target="_blank" rel="noreferrer">{l.label} ↗</a>)}
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* ── Background: studies in Milan and Xi’an, then work in Frankfurt, drawn as a route ── */}
      <section id="background" className="neo-section neo-section-rule" aria-labelledby="background-title">
        <div className="neo-wrap">
          <h2 id="background-title" className="neo-h2">Background</h2>
          <Reveal className="neo-route" threshold={0.3}>
            <ol>
              {ROUTE.map((stop, i) => (
                <li key={stop.city} className={`neo-stop${stop.now ? " is-now" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                  {ROUTE[i + 1]?.km && (
                    <span className="neo-stop-km">
                      <LuPlane aria-hidden />
                      {fmt(ROUTE[i + 1].km!)} km<span className="sr-only"> to {ROUTE[i + 1].city}</span>
                    </span>
                  )}
                  <span className="neo-stop-dot" aria-hidden>
                    <Flag code={stop.flag} />
                  </span>
                  <p className="neo-stop-when">{stop.when}</p>
                  <h3 className="neo-stop-city">{stop.city}</h3>
                  <p className="neo-stop-country">{stop.country}</p>
                  <ul className="neo-stop-items">
                    {stop.items.map((it) => (
                      <li key={it.title + it.when}>
                        <span className="neo-stop-icon" aria-hidden>
                          {it.kind === "job" ? <LuBriefcase /> : <LuGraduationCap />}
                        </span>
                        <span className="neo-stop-item">
                          <span className="neo-stop-title">{it.title}</span>
                          <span className="neo-stop-org">
                            {it.org}
                            <span className="neo-stop-years"><span className="neo-stop-sep"> · </span>{it.when}</span>
                          </span>
                          {it.tag && <span className="neo-stop-tag">{it.tag}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* ── Selected projects: the live demos, as a bento ─────────────────── */}
      <section className="neo-section neo-section-rule" aria-labelledby="selected-title">
        <div className="neo-wrap">
          <div className="neo-section-head">
            <h2 id="selected-title" className="neo-h2">Selected projects</h2>
            <Link href={PROJECTS_PATH} className="neo-more-link">
              All {PROJECTS.length} projects <FiArrowRight aria-hidden />
            </Link>
          </div>
          <div className="neo-bento">
            {selected.map((p, i) => {
              const m = headline(p, stats);
              return (
                <Reveal key={p.slug} className={`neo-tile is-${"abc"[i]}`} glow threshold={0.15}>
                  <div className={`neo-card-stage neo-tile-stage${p.visual === "cloud" ? "" : " neo-stage-pad"}`}>
                    {p.visual && <Visual kind={p.visual} />}
                  </div>
                  <Link href={projectHref(p.slug)} className="neo-tile-info">
                    <ProjectTile p={p} size={48} />
                    <span className="neo-tile-text">
                      <span className="neo-tile-area">{areaLabel(p.area)}</span>
                      <span className="neo-tile-title">{p.title}</span>
                      <span className="neo-tile-kicker">{p.kicker}</span>
                      {m && <span className="neo-tile-metric"><strong>{m.value}</strong> {m.label}</span>}
                    </span>
                    <span className="neo-tile-go" aria-hidden><FiArrowUpRight /></span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
          <p className="neo-section-note">
            Plus {stats.modelCount + stats.datasetCount} models and datasets on Hugging Face, downloaded{" "}
            {fmt(stats.modelDownloads + stats.datasetDownloads)} times, and {UPSTREAM.length} pull requests merged into MTEB:{" "}
            <Link href={MODELS_PATH} className="neo-link">models &amp; datasets</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
