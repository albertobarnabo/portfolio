"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FiCheck, FiGlobe, FiLock } from "react-icons/fi";
import { LEADERBOARD } from "@/data/site";
import { ITALIAN_RESULTS, LAZY_CAT_TOKENS } from "@/data/content";

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True while the element is on screen (or once, with `once`). */
function useInView<T extends Element>(once: boolean, threshold = 0.35) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting && once) io.disconnect();
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, threshold]);
  return [ref, inView] as const;
}

/* ── Fiduciary: the agent loop, with the real tool names from fiduciary/tools.py ───────────── */

const TOOL = {
  portfolio: { fn: "get_portfolio()", where: "portfolio.json", local: true },
  quotes: { fn: "get_quotes(symbols)", where: "Yahoo Finance", local: false },
  news: { fn: "search_news(query, limit)", where: "Google News", local: false },
  analyze: { fn: "analyze_portfolio()", where: "on this Mac", local: true },
};
// Two prompts from the repo's own eval set (scripts/eval_compare.py), each with the tools it needs.
const SCRIPTS = [
  { q: "How’s my portfolio doing right now?", calls: [TOOL.portfolio, TOOL.quotes, TOOL.analyze] },
  { q: "Any news today that could affect my holdings?", calls: [TOOL.portfolio, TOOL.news] },
];
const ANSWER = [92, 78, 86, 54];
// Timeline in ms: typing, then one tool call every STEP, then the answer streams, hold, fade, next prompt.
const CHAR = 38, LEAD = 400, STEP = 650, LINE = 260, HOLD = 3600, FADE = 450;
const timing = ({ q, calls }: (typeof SCRIPTS)[number]) => {
  const callsAt = LEAD + q.length * CHAR + 350;
  const answerAt = callsAt + calls.length * STEP;
  return { callsAt, answerAt, loop: answerAt + ANSWER.length * LINE + HOLD };
};

export function AgentTrace() {
  const [ref, inView] = useInView<HTMLDivElement>(false);
  const [{ k, t }, setS] = useState({ k: 0, t: -1 }); // which prompt, ms into it; -1 = not started

  useEffect(() => {
    if (!inView) return;
    if (reduced()) { setS({ k: 0, t: 1e9 }); return; }
    let k = 0, start = performance.now(), raf = 0;
    const tick = (now: number) => {
      let e = now - start;
      if (e > timing(SCRIPTS[k]).loop) { k = (k + 1) % SCRIPTS.length; start = now; e = 0; }
      setS({ k, t: e });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView]);

  const { q, calls } = SCRIPTS[k];
  const { callsAt, answerAt, loop } = timing(SCRIPTS[k]);
  const typed = t < 0 ? "" : q.slice(0, Math.max(0, Math.floor((t - LEAD) / CHAR)));
  const shown = (i: number) => t >= callsAt + i * STEP;
  const done = (i: number) => t >= callsAt + i * STEP + STEP * 0.7;
  const fading = t < 1e9 && t > loop - FADE;

  return (
    <div ref={ref} className="neo-agent" aria-hidden>
      <div className="neo-agent-head">
        <span className="neo-agent-name">
          <Image src="/media/logo-fiduciary.png" alt="" width={28} height={28} className="neo-agent-avatar" />
          fiduciary
        </span>
        <span className="neo-agent-model">Qwen3-4B · LoRA · 4-bit</span>
      </div>
      <div className={`neo-agent-body${fading ? " is-fading" : ""}`}>
        <p className="neo-agent-you">
          <span className="neo-agent-who">you ›</span>
          <span>{typed}</span>
          {typed.length < q.length && <span className="neo-caret" />}
        </p>
        <ul className="neo-agent-calls">
          {calls.map((c, i) => (
            <li key={`${k}-${c.fn}`} className={`neo-agent-call${shown(i) ? " is-on" : ""}`}>
              <span className={`neo-agent-tick${done(i) ? " is-done" : ""}`}>{done(i) ? <FiCheck /> : null}</span>
              <code>{c.fn}</code>
              <span className={`neo-agent-where${c.local ? " is-local" : ""}`}>
                {c.local ? <FiLock aria-hidden /> : <FiGlobe aria-hidden />}
                {c.where}
              </span>
            </li>
          ))}
        </ul>
        <div className="neo-agent-answer">
          <span key={k} className={`neo-agent-who${t >= answerAt ? " is-on" : ""}`}>fiduciary ›</span>
          {ANSWER.map((w, i) => (
            <span key={`${k}-${i}`} className="neo-agent-line" style={{ width: t >= answerAt + i * LINE ? `${w}%` : 0 }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Italian retrieval: each blue dot slides from BAAI's score to mine ───────────────────── */

const AX = { min: 0.65, max: 0.85 };
const xOf = (v: number) => `${((v - AX.min) / (AX.max - AX.min)) * 100}%`;

export function Dumbbell() {
  const [ref, seen] = useInView<HTMLDivElement>(true);
  return (
    <div ref={ref} className={`neo-dumb${seen ? " is-in" : ""}`} role="img"
      aria-label={ITALIAN_RESULTS.map((r) => `${r.label}: BAAI ${r.base}, mine ${r.ours}`).join("; ") + " (nDCG@10)."}>
      <p className="neo-viz-legend" aria-hidden>
        <span><i className="neo-dot is-base" /> BAAI base model</span>
        <span><i className="neo-dot is-ours" /> mine</span>
      </p>
      <div className="neo-dumb-rows" aria-hidden>
        {ITALIAN_RESULTS.map((r, i) => (
          <div key={r.label} className="neo-dumb-row">
            <p className="neo-dumb-label">{r.label} <span>{r.sub}</span></p>
            <div className="neo-dumb-track">
              <span className="neo-dumb-bar" style={{ left: xOf(r.base), width: seen ? `calc(${xOf(r.ours)} - ${xOf(r.base)})` : 0, transitionDelay: `${300 + i * 180}ms` }} />
              <span className="neo-dot is-base" style={{ left: xOf(r.base) }} />
              <span className="neo-dot is-ours" style={{ left: seen ? xOf(r.ours) : xOf(r.base), transitionDelay: `${300 + i * 180}ms` }} />
              <span className="neo-dumb-delta" style={{ left: xOf(r.ours), transitionDelay: `${900 + i * 180}ms` }}>
                +{(r.ours - r.base).toFixed(3).replace(/^0/, "")}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="neo-dumb-axis" aria-hidden>
        {[0.7, 0.75, 0.8, 0.85].map((v) => <span key={v} style={{ left: xOf(v) }}>{v.toFixed(2)}</span>)}
        <em>nDCG@10</em>
      </div>
    </div>
  );
}

/* ── BurocrazIA: best field-F1 per document type, out of a perfect 1.0 ─────────────────────── */

const DOC_EN: Record<string, string> = {
  scontrino: "Receipt",
  "modello 730": "Tax return",
  "fattura (PDF)": "Invoice",
  bolletta: "Utility bill",
  "busta paga": "Payslip",
  CU: "Income statement",
  F24: "Tax payment form",
};

export function Leaderboard() {
  const [ref, seen] = useInView<HTMLDivElement>(true);
  return (
    <div ref={ref} className={`neo-board${seen ? " is-in" : ""}`} role="img"
      aria-label={`Best field-F1 by document type: ${LEADERBOARD.map((r) => `${DOC_EN[r.type]} ${r.f1}`).join(", ")}. A perfect score is 1.0.`}>
      <p className="neo-viz-title" aria-hidden>Best field-F1 by document type <span>out of 1.0</span></p>
      <ul className="neo-board-rows" aria-hidden>
        {LEADERBOARD.map((r, i) => (
          <li key={r.type} className="neo-board-row">
            <span className="neo-board-label">{DOC_EN[r.type]} <i>{r.type}</i></span>
            <span className="neo-board-track">
              <span className="neo-board-bar" style={{ width: seen ? `${r.f1 * 100}%` : 0, transitionDelay: `${i * 90}ms` }} />
            </span>
            <span className="neo-board-n">{r.f1.toFixed(2)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Synthetic receipts: the phone-photo twin wipes across the clean render ───────────────── */

export function ReceiptMorph() {
  const [ref, inView] = useInView<HTMLDivElement>(false);
  const [photo, setPhoto] = useState(false);
  useEffect(() => {
    if (!inView || reduced()) return;
    const id = window.setInterval(() => setPhoto((p) => !p), 2600);
    return () => window.clearInterval(id);
  }, [inView]);
  return (
    <div ref={ref} className="neo-receipt">
      <div className="neo-receipt-frame">
        <Image src="/media/receipt-clean.png" alt="A generated receipt, clean render" fill sizes="(min-width: 1024px) 440px, 80vw" className="neo-receipt-img" />
        <Image src="/media/receipt-photo.png" alt="The same receipt, degraded like a phone photo" fill sizes="(min-width: 1024px) 440px, 80vw" className={`neo-receipt-img neo-receipt-photo${photo ? " is-on" : ""}`} />
      </div>
    </div>
  );
}

/* ── lazy-cat: the same 17 tasks, with and without the skills ──────────────────────────────── */

export function TokenBars() {
  const [ref, seen] = useInView<HTMLDivElement>(true);
  const { without, with: w } = LAZY_CAT_TOKENS;
  const rows = [
    { label: "Without lazy-cat", n: without, cls: "is-base", delay: 200 },
    { label: "With lazy-cat", n: w, cls: "is-ours", delay: 1300 },
  ];
  return (
    <div ref={ref} className={`neo-tokens${seen ? " is-in" : ""}`} role="img"
      aria-label={`Tokens spent on 17 benchmark tasks: ${fmt(without)} without lazy-cat, ${fmt(w)} with it.`}>
      <p className="neo-viz-title" aria-hidden>Tokens spent on 17 benchmark tasks</p>
      {rows.map((r) => (
        <div key={r.label} className="neo-tokens-row" aria-hidden>
          <p className="neo-tokens-label">{r.label} <span>{fmt(r.n)}</span></p>
          <span className="neo-tokens-track">
            <span className={`neo-tokens-bar ${r.cls}`} style={{ width: seen ? `${(r.n / without) * 100}%` : 0, transitionDelay: `${r.delay}ms` }} />
          </span>
        </div>
      ))}
    </div>
  );
}

// tare's own demo run, from its README (paths shortened to fit).
const TARE_LINES: { t: string; cls?: string }[] = [
  { t: "$ tare python3 demo/noisy_build.py", cls: "is-cmd" },
  { t: "✘ python3 demo/noisy_build.py · exit 1 · 0.9s", cls: "is-fail" },
  { t: "  5,035 lines captured → 18 shown · 99.6% noise", cls: "is-key" },
  { t: "" },
  { t: "ERRORS (3 distinct · 5 total)", cls: "is-head" },
  { t: " 1. TS2345: Argument of type 'Money' is not assignable to parameter of type 'number'.  invoice.ts:214" },
  { t: " 2. TS2741: Property 'currency' is missing in type '{ amount: number; }'.  invoice.ts:231" },
  { t: " 3. ERROR upload to artifact store failed: ECONNREFUSED ×3" },
  { t: "first error appears at log line 3,410 — in a cascade, start there", cls: "is-dim" },
  { t: "" },
  { t: "WARNINGS (126)", cls: "is-head" },
  { t: "  ×120  WARN  asset size exceeds budget: chunk-0288.js", cls: "is-dim" },
  { t: "↳ tare show 537e --around · tare diff", cls: "is-dim" },
];

export function TareTerminal() {
  const [ref, seen] = useInView<HTMLDivElement>(true, 0.25);
  return (
    <div ref={ref} className={`neo-term${seen ? " is-in" : ""}`} role="img"
      aria-label="tare's demo: a build that printed 5,035 lines is reduced to 18, with three distinct errors and one repeated warning.">
      <p className="neo-term-bar" aria-hidden><i /><i /><i /></p>
      <pre className="neo-term-body" aria-hidden>
        {TARE_LINES.map((l, i) => (
          <span key={i} className={`neo-term-line ${l.cls ?? ""}`} style={{ transitionDelay: `${i * 90}ms` }}>
            {l.t || " "}
          </span>
        ))}
      </pre>
    </div>
  );
}
