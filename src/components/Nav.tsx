"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { SiGithub, SiLinkedin } from "react-icons/si";
import { SITE } from "@/data/site";
import { CONTACT_PATH, HOME_PATH, MODELS_PATH, PROJECTS_PATH } from "@/data/routes";

const LINKS = [
  { href: HOME_PATH, label: "Home", current: (p: string) => p === HOME_PATH },
  { href: PROJECTS_PATH, label: "Projects", current: (p: string) => p.startsWith(PROJECTS_PATH) },
  { href: MODELS_PATH, label: "Models & datasets", current: (p: string) => p === MODELS_PATH },
  { href: CONTACT_PATH, label: "Contact", current: (p: string) => p === CONTACT_PATH },
];

/** Sits over the dark top band every page starts with. On phones the links fold into a menu. */
export default function Nav({ first, last }: { first: string; last: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = (onPick?: () => void) =>
    LINKS.map((l) => (
      <Link key={l.label} href={l.href} aria-current={l.current(path) ? "page" : undefined} onClick={onPick}>
        {l.label}
      </Link>
    ));

  return (
    <header className="neo-top">
      <div className="neo-wrap neo-nav">
        <Link href={HOME_PATH} className="neo-wordmark" aria-label={`${first} ${last}, home`}>
          <span className="neo-mark">{first[0]}</span>
          {first.slice(1)} <span className="neo-mark">{last[0]}</span>
          {last.slice(1)}
        </Link>
        <nav aria-label="Primary" className="neo-navlinks neo-glass">{links()}</nav>
        <div className="neo-nav-end">
          <a href={SITE.linkedin} className="neo-nav-icon neo-glass" target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <SiLinkedin aria-hidden />
          </a>
          <a href={SITE.github} className="neo-nav-icon neo-glass" target="_blank" rel="noreferrer" aria-label="GitHub">
            <SiGithub aria-hidden />
          </a>
          <button
            type="button"
            className="neo-menu-btn neo-glass"
            aria-expanded={open}
            aria-controls="neo-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <FiX aria-hidden /> : <FiMenu aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="neo-menu" aria-label="Primary" className="neo-menu">
          <div className="neo-wrap">{links(() => setOpen(false))}</div>
        </nav>
      )}
    </header>
  );
}
