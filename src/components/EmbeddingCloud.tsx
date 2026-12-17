"use client";

import { useEffect, useRef, useState } from "react";

type Query = { q: string; nn: number[]; pos: number[] };
type Cloud = { n: number; dims: number; points: number[][]; titles: string[]; queries: Query[] };

const SILVER = "166,172,182";
const BLUE = "84,112,255";
const WHITE = "244,244,242";
const MODEL_URL = "https://huggingface.co/albertobarnabo/ecommerce-product-search-embeddings-static";
const SHOWN = 3; // results listed under the search box

// One search, in ms: type → send → fly into the catalogue → nearest products light up → hold → fade.
const MOTION = { lead: 500, char: 55, pause: 350, fly: 850, ripple: 700, stagger: 70, grow: 380, pop: 240, hold: 4300, fade: 450 };
const STILL = { lead: 0, char: 0, pause: 0, fly: 0, ripple: 0, stagger: 0, grow: 0, pop: 0, hold: 6000, fade: 0 };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const prog = (now: number, start: number, dur: number) => (dur <= 0 ? (now >= start ? 1 : 0) : clamp01((now - start) / dur));
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeBack = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

/** Trim marketplace noise: keep the product name before the first comma / dash / bracket. */
function shortTitle(t: string) {
  const s = t.replace(/…$/, "").trim();
  const cut = s.search(/,| - | \(| \[| \|/);
  return (cut >= 14 ? s.slice(0, cut) : s).trim();
}

/**
 * The catalogue as my 31 MB search model sees it: 1,200 real Amazon products embedded in 256
 * dimensions and projected to 3D. Each cycle a real shopper query is typed, flies into the space,
 * and its nearest products (computed in the full 256-d space) light up and are listed as results.
 * Plain canvas, no 3D library; pauses off-screen; no motion under prefers-reduced-motion.
 */
export default function EmbeddingCloud() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const typedRef = useRef<HTMLSpanElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/media/cloud.json")
      .then((r) => r.json())
      .then((d: Cloud) => alive && setCloud(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!cloud) return;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const box = boxRef.current!, typed = typedRef.current!, caret = caretRef.current!;
    const rows = rowRefs.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const D = reduce ? STILL : MOTION;
    const N = cloud.points.length;
    const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
    const order = Array.from({ length: N }, (_, i) => i);
    const rowOp = new Array(SHOWN).fill(0);
    const font = getComputedStyle(stage).fontFamily || "sans-serif";

    let w = 0, h = 0;
    let ay = 0.7, ax = -0.28, vy = 0, vx = 0, speed = 1;
    let dragging = false, lastX = 0, lastY = 0, hoverIdx = -1;
    let visible = true, raf = 0, last = performance.now();
    let clock = 0, cycleStart = 0, qIdx = 0, shownChars = -1;
    let times = { send: 0, arrive: 0, end: 0, out: 0 };

    const resize = () => {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    const rel = (el: Element) => {
      const a = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height };
    };

    // Camera: the cloud is panned (and gently zoomed) so the current query lands in the clear
    // space beside the search box, never under the card or the portrait.
    let ox = 0, oy = 0, zoom = 1;
    // The search card sits top-left, so the clear landing spot is below it, towards the centre.
    const layout = () => ({ R: Math.min(w, h) * 0.4, cx: w * 0.5, cy: h * 0.6, sx: w * 0.52, sy: h * 0.67 });
    const raw = (p: number[]) => {
      const ca = Math.cos(ay), sa = Math.sin(ay), cb = Math.cos(ax), sb = Math.sin(ax);
      const x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca;
      const y2 = p[1] * cb - z1 * sb, z2 = p[1] * sb + z1 * cb;
      const { R } = layout(), s = 3.2 / (3.2 + z2);
      return [x1 * R * s, -y2 * R * s, z2] as const;
    };
    const project = (p: number[]) => {
      const { cx, cy } = layout();
      const [dx, dy, z] = raw(p);
      return [cx + ox + dx * zoom, cy + oy + dy * zoom, z] as const;
    };
    const aimCamera = (now: number, elapsed: number) => {
      const { R, cx, cy, sx, sy } = layout();
      const holding = now >= times.arrive && now < times.end;
      const zt = reduce ? 1.08 : holding ? 1.14 : 1.04;
      const [dx, dy] = raw(cloud.queries[qIdx].pos);
      const lim = R * 1.15;
      const tx = Math.max(-lim, Math.min(lim, sx - cx - dx * zt));
      const ty = Math.max(-lim, Math.min(lim, sy - cy - dy * zt));
      const k = reduce ? 1 : 1 - Math.exp(-elapsed / 380);
      ox += (tx - ox) * k; oy += (ty - oy) * k; zoom += (zt - zoom) * k;
    };

    const begin = (i: number, lead: number) => {
      qIdx = i; cycleStart = clock + lead; shownChars = -1;
      const q = cloud.queries[i];
      const send = q.q.length * D.char + D.pause, arrive = send + D.fly, end = arrive + D.hold;
      times = { send, arrive, end, out: end + D.fade };
      rows.forEach((row, k) => {
        if (!row) return;
        row.querySelector("[data-title]")!.textContent = shortTitle(cloud.titles[q.nn[k]]);
      });
    };
    begin(0, D.lead);

    const litAt = (r: number) => times.arrive + r * D.stagger + D.grow;

    const updateDom = (now: number) => {
      const q = cloud.queries[qIdx];
      const chars = D.char > 0 ? Math.max(0, Math.min(q.q.length, Math.floor(now / D.char))) : q.q.length;
      if (chars !== shownChars) { typed.textContent = q.q.slice(0, chars); shownChars = chars; }
      box.classList.toggle("is-sent", now >= times.send && now < times.send + 650);
      const fade = 1 - prog(now, times.end, D.fade);
      for (let r = 0; r < SHOWN; r++) {
        const k = prog(now, litAt(r) + (D.pop ? 120 : 0), D.pop) * fade;
        if (Math.abs(k - rowOp[r]) > 0.005 || (k === 0) !== (rowOp[r] === 0)) {
          rowOp[r] = k;
          const row = rows[r];
          if (row) {
            const inner = row.querySelector<HTMLElement>("[data-in]")!, skel = row.querySelector<HTMLElement>("[data-skel]")!;
            inner.style.opacity = k.toFixed(3);
            inner.style.transform = `translateY(${((1 - k) * 4).toFixed(2)}px)`;
            skel.style.opacity = (1 - k).toFixed(3);
          }
        }
      }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const [x, y, z] = project(cloud.points[i]);
        px[i] = x; py[i] = y; pz[i] = z;
      }
      order.sort((a, b) => pz[b] - pz[a]); // far to near
      const unit = Math.max(0.9, Math.min(1.4, Math.min(w, h) / 400)) * Math.sqrt(zoom);
      const q = cloud.queries[qIdx];
      const fade = 1 - prog(now, times.end, D.fade);
      const [qx, qy] = project(q.pos);

      // the catalogue
      for (const i of order) {
        const zn = clamp01((pz[i] + 1) / 2);
        ctx.fillStyle = `rgba(${SILVER},${(0.9 - 0.6 * zn).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px[i], py[i], (1.7 - 0.8 * zn) * unit, 0, Math.PI * 2); ctx.fill();
      }

      // query → nearest products
      if (fade > 0) {
        ctx.lineWidth = 1.25;
        q.nn.forEach((idx, r) => {
          const g = easeOut(prog(now, times.arrive + r * D.stagger, D.grow));
          if (g <= 0) return;
          ctx.strokeStyle = `rgba(${BLUE},${(0.55 * fade).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx + (px[idx] - qx) * g, qy + (py[idx] - qy) * g); ctx.stroke();
        });
      }

      // lit products
      if (fade > 0) {
        q.nn.forEach((idx, r) => {
          const l = prog(now, litAt(r), D.pop);
          if (l <= 0) return;
          const s = D.pop ? easeBack(l) : 1;
          ctx.fillStyle = `rgba(${BLUE},${(0.3 * fade).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(px[idx], py[idx], 9 * unit * s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(122,143,255,${fade.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(px[idx], py[idx], 3.6 * unit * s, 0, Math.PI * 2); ctx.fill();
          if (r < SHOWN && rowOp[r] > 0) {
            ctx.strokeStyle = `rgba(${WHITE},${(0.85 * rowOp[r]).toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath(); ctx.arc(px[idx], py[idx], 6.5 * unit, 0, Math.PI * 2); ctx.stroke();
          }
        });
        // rank badges: the same 1·2·3 as the results list, so each result has its dot
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `600 ${Math.round(11 * Math.min(1.25, unit))}px ${font}`;
        for (let r = SHOWN - 1; r >= 0; r--) {
          if (rowOp[r] <= 0) continue;
          const idx = q.nn[r];
          let ux = px[idx] - qx, uy = py[idx] - qy;
          const len = Math.hypot(ux, uy);
          if (len < 1) { ux = 0.7; uy = -0.7; } else { ux /= len; uy /= len; }
          const off = 15 * unit, bx = px[idx] + ux * off, by = py[idx] + uy * off, br = 8.5 * Math.min(1.25, unit);
          ctx.globalAlpha = rowOp[r];
          ctx.fillStyle = `rgb(${BLUE})`;
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.fillText(String(r + 1), bx, by + 0.5);
          ctx.globalAlpha = 1;
        }
      }

      // where the query landed
      if (now >= times.arrive && fade > 0) {
        ctx.strokeStyle = `rgba(${BLUE},${fade.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(qx, qy, 7 * unit, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(${WHITE},${fade.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(qx, qy, 2 * unit, 0, Math.PI * 2); ctx.fill();
        const k = prog(now, times.arrive, D.ripple);
        if (D.ripple > 0 && k < 1) {
          ctx.strokeStyle = `rgba(${BLUE},${(0.8 * (1 - k)).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(qx, qy, (7 + 48 * easeOut(k)) * unit, 0, Math.PI * 2); ctx.stroke();
        }
      }

      // the query flying from the search box into the catalogue
      if (D.fly > 0 && now >= times.send && now < times.arrive + 320) {
        const cr = rel(caret);
        const sx = cr.x + cr.w / 2, sy = cr.y + cr.h / 2;
        const mx = (sx + qx) / 2 + (qy - sy) * 0.25, my = (sy + qy) / 2 - (qx - sx) * 0.25;
        const at = (u: number) => [
          (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * qx,
          (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * qy,
        ];
        const k = easeInOut(prog(now, times.send, D.fly));
        const tail = 1 - prog(now, times.arrive, 320);
        for (let j = 14; j >= 0; j--) {
          const [x, y] = at(Math.max(0, k - j * 0.022));
          ctx.fillStyle = `rgba(${BLUE},${((1 - j / 15) * 0.75 * tail).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, 3.4 - j * 0.19) * unit, 0, Math.PI * 2); ctx.fill();
        }
        if (now < times.arrive) {
          const [x, y] = at(k);
          ctx.fillStyle = `rgba(${BLUE},0.35)`;
          ctx.beginPath(); ctx.arc(x, y, 10 * unit, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(${WHITE},1)`;
          ctx.beginPath(); ctx.arc(x, y, 2.6 * unit, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (hoverIdx >= 0) {
        ctx.strokeStyle = `rgba(${WHITE},0.9)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px[hoverIdx], py[hoverIdx], 6 * unit, 0, Math.PI * 2); ctx.stroke();
      }
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const elapsed = t - last;
      last = t;
      if (!visible) return;
      // the story runs on real time (so dropped frames never slow it down); motion steps stay small
      clock += Math.min(250, elapsed);
      const dt = Math.min(64, elapsed);
      let now = clock - cycleStart;
      if (now > times.out) {
        begin((qIdx + 1) % cloud.queries.length, D.lead / 2);
        now = clock - cycleStart;
      }
      // the catalogue slows down while results are on screen
      const target = now >= times.send && now < times.end ? 0.2 : 1;
      speed += (target - speed) * Math.min(1, dt / 400);
      if (!dragging) {
        if (!reduce) ay += dt * 0.00011 * speed;
        ay += vy; ax += vx; vy *= 0.92; vx *= 0.92;
      }
      ax = Math.max(-0.9, Math.min(0.9, ax));
      aimCamera(now, Math.min(250, elapsed));
      updateDom(now);
      draw(now);
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
    io.observe(stage);

    const onDown = (e: PointerEvent) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY; vx = vy = 0;
      canvas.setPointerCapture(e.pointerId);
      setTip(null); hoverIdx = -1;
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        vy = dx * 0.005; vx = dy * 0.004; ay += vy; ax += vx;
        return;
      }
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = -1, bd = 144;
      for (let i = 0; i < N; i++) {
        const d = (px[i] - mx) ** 2 + (py[i] - my) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      if (best !== hoverIdx) {
        hoverIdx = best;
        setTip(best >= 0 ? { text: cloud.titles[best], x: px[best], y: py[best] } : null);
      }
    };
    const onUp = () => { dragging = false; };
    const onLeave = () => { hoverIdx = -1; setTip(null); };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [cloud]);

  return (
    <div ref={stageRef} className="neo-stage">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A 3D map of 1,200 Amazon products as my search model sees them. A shopper query is typed, lands in the map, and its nearest products light up as the search results."
        className="neo-canvas"
      />
      <div className="neo-search">
        <a href={MODEL_URL} target="_blank" rel="noreferrer" className="neo-search-label">
          <span className="neo-live-dot" aria-hidden /> Product search · my 31&nbsp;MB model ↗
        </a>
        <div ref={boxRef} className="neo-search-box" aria-hidden>
          <svg viewBox="0 0 20 20" className="neo-search-icon" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" strokeLinecap="round" />
          </svg>
          <span ref={typedRef} className="neo-search-text" />
          <span ref={caretRef} className="neo-caret" />
        </div>
        <ol className="neo-results" aria-hidden>
          {Array.from({ length: SHOWN }, (_, i) => (
            <li key={i} ref={(el) => { rowRefs.current[i] = el; }} className="neo-result">
              <span data-skel className="neo-skel" style={{ width: `${[78, 62, 70][i]}%` }} />
              <span data-in className="neo-result-in" style={{ opacity: 0 }}>
                <span className="neo-result-n">{i + 1}</span>
                <span data-title className="neo-result-t" />
              </span>
            </li>
          ))}
        </ol>
      </div>
      {tip && (
        <div className="neo-tip" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
    </div>
  );
}
