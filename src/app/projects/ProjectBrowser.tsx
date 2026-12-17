"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiCheck, FiSearch, FiSliders, FiX } from "react-icons/fi";

/** One project as the browser sees it; `card` is rendered on the server. */
export type BrowseItem = {
  slug: string;
  area: string;
  lang: string;
  tags: string[];
  stars: number;
  title: string;
  /** Lower-cased text, used only when the search box holds no recognised skill. */
  text: string;
  card: React.ReactNode;
};
type Opt = { id: string; label: string };
type Term = { id: string; label: string; words: string[]; slugs: string[] };
type Sort = "featured" | "stars" | "az";

/** A term's words as one whole-word, case-insensitive pattern. */
const pattern = (words: string[]) =>
  new RegExp(`(?<![a-z0-9])(?:${words.map((w) => w.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).join("|")})(?![a-z0-9])`, "i");

/**
 * Visitors don't know project names; they know skills. So the search box reads skills: type one
 * ("RAG", "LoRA", "evals") or any longer text, and every skill it recognises becomes a removable chip.
 * Projects are then ranked by how many of those skills they show, and each card says which. Area,
 * skill and language filters sit beside it. State lives in the URL (?q=&area=&skill=&lang=&sort=)
 * so a view can be shared; text longer than 80 characters isn't kept there.
 */
export default function ProjectBrowser({
  items, areas, tags, langs, terms, examples,
}: { items: BrowseItem[]; areas: Opt[]; tags: Opt[]; langs: Opt[]; terms: Term[]; examples: string[] }) {
  const [q, setQ] = useState("");
  const [muted, setMuted] = useState<string[]>([]);
  const [area, setArea] = useState("all");
  const [on, setOn] = useState<string[]>([]);
  const [lang, setLang] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>("featured");
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const patterns = useMemo(() => new Map(terms.map((t) => [t.id, pattern(t.words)])), [terms]);

  // Read the URL once; unknown values are dropped.
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    const list = (k: string, ok: Opt[]) => (u.get(k) ?? "").split(",").filter((v) => ok.some((o) => o.id === v));
    setQ(u.get("q") ?? "");
    const a = u.get("area");
    if (a && areas.some((x) => x.id === a)) setArea(a);
    setOn(list("skill", tags));
    setLang(list("lang", langs));
    const s = u.get("sort");
    if (s === "stars" || s === "az") setSort(s);
    setReady(true);
  }, [areas, tags, langs]);

  // Keep the URL in step, without adding history entries.
  useEffect(() => {
    if (!ready) return;
    const u = new URLSearchParams();
    const typed = q.trim();
    if (typed && typed.length <= 80) u.set("q", typed);
    if (area !== "all") u.set("area", area);
    if (on.length) u.set("skill", on.join(","));
    if (lang.length) u.set("lang", lang.join(","));
    if (sort !== "featured") u.set("sort", sort);
    const qs = u.toString().replace(/%2C/g, ",");
    history.replaceState(history.state, "", qs ? `?${qs}` : location.pathname);
  }, [ready, q, area, on, lang, sort]);

  // After a filter change, bring the top of the results back into view if it scrolled away.
  useEffect(() => {
    if (!ready || open) return;
    const top = results.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, on, lang, sort]);

  // "/" jumps to the search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The phone sheet: lock the page, close on Escape or when the screen grows past the phone layout.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closer.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      opener.current?.focus();
    };
    const wide = matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  function close() {
    setOpen(false);
    opener.current?.focus();
  }
  function search(text: string) {
    setQ(text);
    if (!text.trim()) setMuted([]);
  }

  // Skills recognised in the box, minus any the visitor removed.
  const found = q.trim() ? terms.filter((t) => patterns.get(t.id)!.test(q)) : [];
  const skills = found.filter((t) => !muted.includes(t.id));
  const bySkill = skills.length > 0;
  const hits = (it: BrowseItem) => skills.filter((t) => t.slugs.includes(it.slug));
  const words = bySkill ? [] : q.toLowerCase().split(/\s+/).filter(Boolean);

  const match = (it: BrowseItem, skip?: "area" | "tags" | "lang") =>
    (skip === "area" || area === "all" || it.area === area) &&
    (skip === "tags" || on.length === 0 || on.some((t) => it.tags.includes(t))) &&
    (skip === "lang" || lang.length === 0 || lang.includes(it.lang)) &&
    (bySkill ? hits(it).length > 0 : words.every((w) => it.text.includes(w)));

  const order = new Map(items.map((it, i) => [it.slug, i]));
  const rank = (it: BrowseItem) => order.get(it.slug)!;
  const visible = items
    .filter((it) => match(it))
    .sort((a, b) =>
      sort === "stars" ? b.stars - a.stars || rank(a) - rank(b)
      : sort === "az" ? a.title.localeCompare(b.title, "en", { sensitivity: "base" })
      : (bySkill ? hits(b).length - hits(a).length : 0) || rank(a) - rank(b),
    );
  const areaN = (id: string) => items.filter((it) => match(it, "area") && (id === "all" || it.area === id)).length;
  const tagN = (id: string) => items.filter((it) => match(it, "tags") && it.tags.includes(id)).length;
  const langN = (id: string) => items.filter((it) => match(it, "lang") && it.lang === id).length;

  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const filterCount = (area !== "all" ? 1 : 0) + on.length + lang.length;
  const clearAll = () => {
    search("");
    setArea("all");
    setOn([]);
    setLang([]);
  };
  const label = (opts: Opt[], id: string) => opts.find((o) => o.id === id)?.label ?? id;
  const filterChips = [
    ...(area !== "all" ? [{ key: `a-${area}`, text: label(areas, area), drop: () => setArea("all") }] : []),
    ...on.map((t) => ({ key: `t-${t}`, text: label(tags, t), drop: () => setOn((l) => l.filter((x) => x !== t)) })),
    ...lang.map((l) => ({ key: `l-${l}`, text: l, drop: () => setLang((x) => x.filter((y) => y !== l)) })),
  ];
  const sorts: { id: Sort; label: string }[] = [
    { id: "featured", label: bySkill ? "Best match" : "Featured first" },
    { id: "stars", label: "Most starred" },
    { id: "az", label: "A to Z" },
  ];
  const n = visible.length;
  const nProjects = `${n} ${n === 1 ? "project" : "projects"}`;

  return (
    <div className="neo-wrap neo-browse" data-on={on.join(" ")}>
      <aside id="neo-filters" className={`neo-side${open ? " is-open" : ""}`} aria-label="Filters">
        <div className="neo-side-head">
          <p className="neo-side-title">Filters</p>
          <button ref={closer} type="button" className="neo-side-x" onClick={close} aria-label="Close filters">
            <FiX aria-hidden />
          </button>
        </div>
        <div className="neo-side-body">
          <div className="neo-facet" role="group" aria-labelledby="facet-area">
            <p id="facet-area" className="neo-facet-k">Area</p>
            <ul className="neo-facet-list">
              {[{ id: "all", label: "All areas" }, ...areas].map((a) => {
                const c = areaN(a.id);
                return (
                  <li key={a.id}>
                    <button type="button" aria-pressed={area === a.id} disabled={c === 0 && area !== a.id} onClick={() => setArea(a.id)}>
                      <span>{a.label}</span>
                      <span className="neo-facet-n">{c}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="neo-facet" role="group" aria-labelledby="facet-skill">
            <p id="facet-skill" className="neo-facet-k">Skills</p>
            <ul className="neo-facet-list is-check">
              {tags.map((t) => {
                const c = tagN(t.id);
                const pressed = on.includes(t.id);
                return (
                  <li key={t.id}>
                    <button type="button" aria-pressed={pressed} disabled={c === 0 && !pressed} onClick={() => setOn((l) => toggle(l, t.id))}>
                      <span className="neo-check" aria-hidden>{pressed && <FiCheck />}</span>
                      <span className="neo-facet-l">{t.label}</span>
                      <span className="neo-facet-n">{c}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="neo-facet" role="group" aria-labelledby="facet-lang">
            <p id="facet-lang" className="neo-facet-k">Language</p>
            <div className="neo-facet-chips">
              {langs.map((l) => {
                const c = langN(l.id);
                return (
                  <button key={l.id} type="button" aria-pressed={lang.includes(l.id)} disabled={c === 0 && !lang.includes(l.id)} onClick={() => setLang((x) => toggle(x, l.id))}>
                    {l.label}
                    <span className="neo-facet-n">{c}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="neo-facet neo-facet-sort" role="group" aria-labelledby="facet-sort">
            <p id="facet-sort" className="neo-facet-k">Sort</p>
            <div className="neo-facet-chips">
              {sorts.map((x) => (
                <button key={x.id} type="button" aria-pressed={sort === x.id} onClick={() => setSort(x.id)}>{x.label}</button>
              ))}
            </div>
          </div>
          {filterCount > 0 && (
            <button type="button" className="neo-clear" onClick={() => { setArea("all"); setOn([]); setLang([]); }}>
              Clear filters
            </button>
          )}
        </div>
        <div className="neo-side-foot">
          <button type="button" className="neo-btn neo-btn-blue" onClick={close}>Show {nProjects}</button>
        </div>
      </aside>
      {open && <div className="neo-scrim" onClick={close} aria-hidden />}

      <div className="neo-results" ref={results}>
        <div className="neo-results-bar">
          <label className="neo-find">
            <FiSearch aria-hidden className="neo-find-icon" />
            <span className="sr-only">Search projects by skill or framework</span>
            <input
              ref={input}
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder="Search by skill or framework"
              autoComplete="off"
              spellCheck={false}
            />
            {q ? (
              <button type="button" className="neo-find-x" onClick={() => { search(""); input.current?.focus(); }} aria-label="Clear search">
                <FiX aria-hidden />
              </button>
            ) : (
              <kbd className="neo-find-key" aria-hidden>/</kbd>
            )}
          </label>
          <button ref={opener} type="button" className="neo-filters-btn" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="neo-filters">
            <FiSliders aria-hidden />
            Filters
            {filterCount > 0 && <span className="neo-filters-n">{filterCount}</span>}
          </button>
          <label className="neo-sort">
            <span className="sr-only">Sort projects</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>

        {/* What the search understood: examples when empty, recognised skills when not */}
        {!q.trim() ? (
          <div className="neo-try">
            <span className="neo-try-k">Try</span>
            {examples.map((x) => (
              <button key={x} type="button" onClick={() => search(x)}>{x}</button>
            ))}
          </div>
        ) : found.length > 0 ? (
          <div className="neo-try is-found">
            <span className="neo-try-k">{skills.length ? "Skills found:" : "All skills removed."}</span>
            <ul className="neo-found" aria-label="Skills found in your search">
              {skills.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setMuted((m) => [...m, t.id])} aria-label={`Remove ${t.label}`}>
                    {t.label}
                    <span className="neo-found-n">{t.slugs.length}</span>
                    <FiX aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {muted.length > 0 && found.some((t) => muted.includes(t.id)) && (
              <button type="button" className="neo-clear is-inline" onClick={() => setMuted([])}>Restore all</button>
            )}
          </div>
        ) : (
          <p className="neo-try">
            <span className="neo-try-k">No skill recognised in “{q.trim().slice(0, 40)}”, so this matches the words in each project.</span>
          </p>
        )}

        <div className="neo-results-meta">
          <p className="neo-results-n" aria-live="polite">
            <strong>{n}</strong> {n === 1 ? "project" : "projects"}
            {bySkill && <> match {skills.length === 1 ? "this skill" : `${skills.length} skills`}{sort === "featured" && skills.length > 1 && ", best matches first"}</>}
          </p>
          {filterChips.length > 0 && (
            <ul className="neo-active" aria-label="Active filters">
              {filterChips.map((c) => (
                <li key={c.key}>
                  <button type="button" onClick={c.drop} aria-label={`Remove ${c.text}`}>
                    {c.text}
                    <FiX aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {n > 0 ? (
          <ul className={`neo-rgrid${bySkill ? " is-matching" : ""}`}>
            {visible.map((it) => {
              const h = bySkill ? hits(it) : [];
              return (
                <li key={it.slug}>
                  {h.length > 0 && (
                    <p className="neo-match">
                      <FiCheck aria-hidden />
                      <span>
                        <span className="sr-only">Matches: </span>
                        {skills.length > 1 && <strong>{h.length} of {skills.length} · </strong>}
                        {h.map((t) => t.label).join(" · ")}
                      </span>
                    </p>
                  )}
                  {it.card}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="neo-empty">
            <p className="neo-empty-t">Nothing matches that combination.</p>
            <p className="neo-body">Try fewer filters, or another skill.</p>
            <button type="button" className="neo-btn neo-btn-blue mt-6" onClick={clearAll}>Show all projects</button>
          </div>
        )}
      </div>
    </div>
  );
}
