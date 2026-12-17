"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Adds `is-in` the first time the block scrolls into view, so CSS can play its entrance once.
 * With `glow`, a soft light follows a real mouse pointer across it (via --mx / --my).
 */
export default function Reveal({
  className = "",
  glow = false,
  threshold = 0.2,
  children,
}: {
  className?: string;
  glow?: boolean;
  threshold?: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  const onMove = glow
    ? (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    : undefined;

  return (
    <div ref={ref} className={`${className}${seen ? " is-in" : ""}${glow ? " neo-glow" : ""}`} onPointerMove={onMove}>
      {children}
    </div>
  );
}
