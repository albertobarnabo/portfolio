import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowRight, FiArrowUpRight, FiBox, FiDatabase } from "react-icons/fi";
import { LuGitMerge, LuGraduationCap } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import { RESEARCH, SITE } from "@/data/site";
import { fmt, getStats } from "@/lib/stats";
import Reveal from "@/components/Reveal";
import { HUB, HUB_FROM, MTEB_STARS, PROJECTS, UPSTREAM, areaLabel, upstreamHref, type Project } from "@/data/content";
import { MODELS_PATH, projectHref } from "@/data/routes";
import { pageMeta } from "@/lib/meta";
import { ProjectTile } from "@/components/ui";

export const metadata: Metadata = pageMeta(
  "Models & datasets",
  "The models and datasets I’ve published on Hugging Face, grouped by the project they come from, and my pull requests merged into MTEB, the embedding benchmark.",
  MODELS_PATH,
);
export const revalidate = 86400;

const hfHref = (id: string) => `https://huggingface.co/${id.replace(/^models\//, "")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string, year = true) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ""}`;
};
const thesisRepo = RESEARCH.links.find((l) => l.label === "GitHub")?.href ?? SITE.github;

async function mtebStars() {
  try {
    const r = await fetch("https://api.github.com/repos/embeddings-benchmark/mteb", {
      next: { revalidate: 86400 },
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) throw new Error(String(r.status));
    return ((await r.json()) as { stargazers_count: number }).stargazers_count;
  } catch {
    return MTEB_STARS;
  }
}

/**
 * What other people download and build on: every model and dataset on the Hub, grouped by the
 * project it came from with live download bars, then the pull requests merged into MTEB.
 */
export default async function ModelsAndDatasets() {
  const [stats, stars] = await Promise.all([getStats(), mtebStars()]);
  const total = stats.modelDownloads + stats.datasetDownloads;
  const rows = HUB.map((a) => ({ ...a, n: stats.downloads[a.id] ?? a.downloads }));
  const max = Math.max(1, ...rows.map((r) => r.n));

  // One group per source project; the thesis dataset gets its own.
  type Row = (typeof rows)[number];
  const groups = new Map<string, { key: string; project?: Project; rows: Row[]; total: number }>();
  for (const r of rows) {
    const project = PROJECTS.find((p) => p.hf?.includes(r.id)) ?? PROJECTS.find((p) => p.slug === HUB_FROM[r.id]);
    const key = project?.slug ?? "thesis";
    const g = groups.get(key) ?? { key, project, rows: [], total: 0 };
    g.rows.push(r);
    g.total += r.n;
    groups.set(key, g);
  }
  const byTotal = [...groups.values()].sort((a, b) => b.total - a.total);
  byTotal.forEach((g) => g.rows.sort((a, b) => b.n - a.n));
  // Groups with several artifacts get the full width; single ones pair up after them.
  const ordered = [...byTotal.filter((g) => g.rows.length > 1), ...byTotal.filter((g) => g.rows.length === 1)];

  const first = UPSTREAM[0].merged;
  const last = UPSTREAM[UPSTREAM.length - 1].merged;

  return (
    <>
      <section className="neo-pagehead" aria-labelledby="page-title">
        <div className="neo-wrap">
          <h1 id="page-title" className="neo-page-h1">Models &amp; datasets</h1>
          <p className="neo-page-lede">
            What other people download and build on: models and datasets on Hugging Face, and pull requests merged into MTEB,
            the standard benchmark for embedding models.
          </p>
          <dl className="neo-hubstats">
            <div className="is-lead">
              <dt>downloads on Hugging Face</dt>
              <dd>{fmt(total)}</dd>
            </div>
            <div>
              <dt>{stats.modelCount === 1 ? "model" : "models"}</dt>
              <dd>{stats.modelCount}</dd>
            </div>
            <div>
              <dt>{stats.datasetCount === 1 ? "dataset" : "datasets"}</dt>
              <dd>{stats.datasetCount}</dd>
            </div>
            <div>
              <dt>pull requests merged into MTEB</dt>
              <dd>{UPSTREAM.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="neo-section neo-hub-section" aria-labelledby="hub-title">
        <div className="neo-wrap">
          <div className="neo-section-head">
            <div>
              <h2 id="hub-title" className="neo-h2">On Hugging Face</h2>
              <p className="neo-h2-sub">Grouped by the project each one came from. All-time downloads, updated daily.</p>
            </div>
            <a href={SITE.hf} className="neo-more-link" target="_blank" rel="noreferrer">
              Hugging Face profile <FiArrowUpRight aria-hidden />
            </a>
          </div>

          <div className="neo-hubgroups">
            {ordered.map((g) => (
              <Reveal key={g.key} className={`neo-hubgroup${g.rows.length > 1 ? " is-wide" : ""}`} threshold={0.25}>
                <div className="neo-hubgroup-head">
                  {g.project ? (
                    <ProjectTile p={g.project} size={48} />
                  ) : (
                    <span className="neo-logo is-lang neo-hubgroup-icon" style={{ width: 48, height: 48 }}>
                      <LuGraduationCap aria-hidden />
                    </span>
                  )}
                  <div className="neo-hubgroup-name">
                    <p className="neo-hubgroup-k">{g.project ? areaLabel(g.project.area) : "Master’s thesis"}</p>
                    <h3 className="neo-hubgroup-t">
                      {g.project ? (
                        <Link href={projectHref(g.project.slug)}>
                          {g.project.title}
                          <FiArrowRight aria-hidden />
                        </Link>
                      ) : (
                        <a href={thesisRepo} target="_blank" rel="noreferrer">
                          {RESEARCH.title}
                          <FiArrowUpRight aria-hidden />
                        </a>
                      )}
                    </h3>
                  </div>
                  {g.rows.length > 1 && g.total > 0 && (
                    <p className="neo-hubgroup-n">
                      <strong>{fmt(g.total)}</strong> downloads
                    </p>
                  )}
                </div>
                <ul className="neo-hubrows">
                  {g.rows.map((r, i) => (
                    <li key={r.id} style={{ "--i": i, "--w": r.n / max } as React.CSSProperties}>
                      <span className="neo-hubrow-kind" aria-hidden>{r.kind === "model" ? <FiBox /> : <FiDatabase />}</span>
                      <span className="neo-hubrow-main">
                        <a href={hfHref(r.id)} target="_blank" rel="noreferrer" className="neo-hubrow-name">
                          {r.name}
                        </a>
                        <span className="neo-hubrow-task">
                          <span className="neo-hubrow-type">{r.kind === "model" ? "Model" : "Dataset"}</span> · {r.task} ·{" "}
                          {r.base}
                        </span>
                      </span>
                      <span className={`neo-hubrow-bar${r.n > 0 ? "" : " is-zero"}`} aria-hidden>
                        <span />
                      </span>
                      <span className="neo-hubrow-n">
                        {r.n > 0 ? fmt(r.n) : "—"}
                        <span className="sr-only">{r.n > 0 ? " downloads" : "no downloads recorded"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>

          <Reveal className="neo-mteb" threshold={0.2}>
            <div className="neo-mteb-intro">
              <p className="neo-mteb-k">
                <SiGithub aria-hidden /> embeddings-benchmark · {fmt(stars)} stars
              </p>
              <h2 className="neo-mteb-t">Merged into MTEB</h2>
              <p className="neo-mteb-body">
                MTEB is the benchmark that embedding models are compared on. These pull requests added an Italian legal retrieval
                task, results for the Italian tasks, and bge-m3-italian itself, all merged between {day(first, false)} and{" "}
                {day(last)}.
              </p>
            </div>
            <ol className="neo-merges">
              {UPSTREAM.map((u, i) => (
                <li key={`${u.repo}-${u.n}`} style={{ "--i": i } as React.CSSProperties}>
                  <span className="neo-merge-dot" aria-hidden>
                    <LuGitMerge />
                  </span>
                  <a href={upstreamHref(u)} target="_blank" rel="noreferrer" className="neo-merge">
                    <span className="neo-merge-meta">
                      <span className="neo-merge-id">
                        {u.repo} #{u.n}
                      </span>
                      <span>Merged {day(u.merged)}</span>
                    </span>
                    <span className="neo-merge-what">{u.what}</span>
                    <span className="neo-merge-diff">
                      <span className="is-add">+{fmt(u.add)}</span> lines · {u.files} {u.files === 1 ? "file" : "files"}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>
    </>
  );
}
