import Image from "next/image";
import Link from "next/link";
import type { IconType } from "react-icons";
import { FiArrowUpRight } from "react-icons/fi";
import {
  SiAmazonwebservices, SiDocker, SiHuggingface, SiJavascript, SiLangchain, SiPython, SiPytorch, SiRust, SiSwift, SiTypescript,
} from "react-icons/si";
import { SITE } from "@/data/site";
import { fmt, type Stats } from "@/lib/stats";
import { areaLabel, tagLabel, tagsOf, type Lang, type Logo, type Project } from "@/data/content";
import EmbeddingCloud from "@/components/EmbeddingCloud";
import { AgentTrace, Dumbbell, Leaderboard, ReceiptMorph, TareTerminal, TokenBars } from "@/components/ProjectVisuals";
import { CONTACT_PATH, projectHref } from "@/data/routes";

// Each tool in its own brand colour. Rust and LangChain ship black marks, so on dark they use their
// dark-mode forms (GitHub's Rust tan, LangChain's white); Python keeps its two-tone logo.
export const SKILLS: { name: string; Icon: IconType; paint: React.CSSProperties }[] = [
  { name: "Python", Icon: SiPython, paint: { fill: "url(#neo-python)" } },
  { name: "PyTorch", Icon: SiPytorch, paint: { color: "#EE4C2C" } },
  { name: "Hugging Face", Icon: SiHuggingface, paint: { color: "#FFD21E" } },
  { name: "LangChain", Icon: SiLangchain, paint: { color: "#F4F4F2" } },
  { name: "AWS", Icon: SiAmazonwebservices, paint: { color: "#FF9900" } },
  { name: "Docker", Icon: SiDocker, paint: { color: "#2496ED" } },
  { name: "Rust", Icon: SiRust, paint: { color: "#DEA584" } },
  { name: "TypeScript", Icon: SiTypescript, paint: { color: "#3178C6" } },
];
// On light cards, Rust uses its black mark.
const LANGS: Record<Lang, { Icon: IconType; paint: React.CSSProperties }> = {
  Python: { Icon: SiPython, paint: { fill: "url(#neo-python)" } },
  Rust: { Icon: SiRust, paint: { color: "#0b0c0e" } },
  JavaScript: { Icon: SiJavascript, paint: { color: "#E8C600" } },
  TypeScript: { Icon: SiTypescript, paint: { color: "#3178C6" } },
  Swift: { Icon: SiSwift, paint: { color: "#F05138" } },
};


function LogoTile({ logo, size }: { logo: Logo; size: number }) {
  return (
    <span className={`neo-logo${logo.fit === "contain" ? " is-contain" : ""}`} style={{ width: size, height: size }}>
      <Image src={logo.src} alt="" fill sizes={`${size * 2}px`} unoptimized={logo.src.endsWith(".svg")} style={{ objectFit: logo.fit }} />
    </span>
  );
}

/** The project's own logo when its repo has one, otherwise its language's mark. */
export function ProjectTile({ p, size }: { p: Project; size: number }) {
  if (p.logo) return <LogoTile logo={p.logo} size={size} />;
  const { Icon, paint } = LANGS[p.lang];
  return (
    <span className="neo-logo is-lang" style={{ width: size, height: size }}>
      <Icon aria-hidden style={paint} />
    </span>
  );
}

export const sumDownloads = (ids: string[] | undefined, stats: Stats) => (ids ?? []).reduce((s, id) => s + (stats.downloads[id] ?? 0), 0);

/** The project's headline number: its own metric, or live downloads when it has none. */
export function headline(p: Project, stats: Stats) {
  if (p.metric) return p.metric;
  const n = sumDownloads(p.hf, stats);
  return n > 0 ? { value: fmt(n), label: "downloads on Hugging Face" } : undefined;
}

/** One project in the browser: the whole card opens the project's page. */
export function ProjectCard({ p, stats, stars }: { p: Project; stats: Stats; stars: Record<string, number> }) {
  const m = headline(p, stats);
  const s = p.github ? stars[p.github] ?? 0 : 0;
  const tags = tagsOf(p);
  return (
    <Link href={projectHref(p.slug)} className="neo-pcard">
      <span className="neo-pcard-top">
        <ProjectTile p={p} size={48} />
        <span className="neo-pcard-meta">
          {p.lang}
          {s > 0 && ` · ${fmt(s)} ★`}
        </span>
        <span className="neo-pcard-go" aria-hidden>
          <FiArrowUpRight />
        </span>
      </span>
      <span className="neo-pcard-area">{areaLabel(p.area)}</span>
      <span className="neo-pcard-title">{p.title}</span>
      <span className="neo-pcard-kicker">{p.kicker}</span>
      {m && (
        <span className="neo-pcard-metric">
          <strong>{m.value}</strong> {m.label}
        </span>
      )}
      {tags.length > 0 && (
        <span className="neo-pcard-tags">
          {tags.map((t) => (
            <span key={t} className="neo-ptag" data-t={t}>{tagLabel(t)}</span>
          ))}
        </span>
      )}
    </Link>
  );
}

/** Each project's live demo, drawn on a dark stage. */
export function Visual({ kind }: { kind: NonNullable<Project["visual"]> }) {
  switch (kind) {
    case "cloud":
      return (
        <>
          <EmbeddingCloud />
          <p className="neo-visual-hint">Drag to rotate</p>
        </>
      );
    case "agent": return <AgentTrace />;
    case "dumbbell": return <Dumbbell />;
    case "leaderboard": return <Leaderboard />;
    case "receipts": return <ReceiptMorph />;
    case "tokens": return <TokenBars />;
    case "terminal": return <TareTerminal />;
  }
}

/** The dark band every page ends on: who, where, and the ways to get in touch. */
export function Footer() {
  return (
    <footer className="neo-dark neo-footer">
      <div className="neo-wrap neo-footer-row">
        <p className="neo-footer-name">
          {SITE.name}
          <span>
            {SITE.role} · {SITE.city}
          </span>
        </p>
        <ul className="neo-footer-links" aria-label="Contact and profiles">
          <li><Link href={CONTACT_PATH}>Contact</Link></li>
          <li><a href={SITE.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={SITE.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={SITE.hf} target="_blank" rel="noreferrer">Hugging Face</a></li>
        </ul>
      </div>
    </footer>
  );
}
