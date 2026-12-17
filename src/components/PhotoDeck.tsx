"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type DeckPhoto = { src: string; alt: string; place: string; when: string; position?: string };

const LEAVE_MS = 650;

// Where each card sits in the stack: 0 is the front, higher numbers are further back.
const STACK = [
  { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)", zIndex: 4, opacity: 1, shade: 0 },
  { transform: "translate3d(22px, -18px, 0) rotate(3deg) scale(0.95)", zIndex: 3, opacity: 1, shade: 0.45 },
  { transform: "translate3d(-20px, -32px, 0) rotate(-3.5deg) scale(0.9)", zIndex: 2, opacity: 0.9, shade: 0.65 },
  { transform: "translate3d(0, -40px, 0) rotate(0deg) scale(0.86)", zIndex: 1, opacity: 0, shade: 0.8 },
];
const LEAVING = { transform: "translate3d(-46%, 56px, 0) rotate(-13deg) scale(0.96)", zIndex: 5, opacity: 0, shade: 0 };

/**
 * A stack of photos: the front one is tossed aside every few seconds and the next comes forward.
 * The progress bars drive the timing (their CSS animation ending advances the deck), so hovering
 * pauses both, and under prefers-reduced-motion nothing advances on its own.
 */
export default function PhotoDeck({ photos }: { photos: DeckPhoto[] }) {
  const n = photos.length;
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const activeRef = useRef(0);

  const go = (next: number) => {
    const current = activeRef.current;
    if (next === current) return;
    activeRef.current = next;
    setLeaving(current);
    setActive(next);
  };

  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  return (
    <div className="neo-deck" role="region" aria-roledescription="carousel" aria-label="Photos of Alberto">
      <div className="neo-deck-stack">
        {photos.map((p, i) => {
          const pos = (i - active + n) % n;
          const s = leaving === i ? LEAVING : STACK[Math.min(pos, STACK.length - 1)];
          const front = pos === 0 && leaving !== i;
          return (
            <figure
              key={p.src}
              className={`neo-deck-card${leaving === i ? " is-leaving" : ""}`}
              style={{ transform: s.transform, zIndex: s.zIndex, opacity: s.opacity }}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${p.place}`}
              aria-hidden={!front}
              onClick={front ? () => go((active + 1) % n) : undefined}
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 420px, (max-width: 639px) 260px, 80vw"
                className="object-cover"
                style={{ objectPosition: p.position ?? "50% 30%" }}
              />
              <span className="neo-deck-shade" style={{ opacity: s.shade }} aria-hidden />
              <figcaption className="neo-deck-caption">
                <span className="neo-deck-place">{p.place}</span>
                <span className="neo-deck-when">{p.when}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <div className="neo-deck-bars">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            className="neo-deck-bar"
            aria-label={`Show photo ${i + 1}: ${p.place}`}
            aria-current={i === active}
            onClick={() => go(i)}
          >
            <span
              key={i === active ? `on-${active}` : "off"}
              className={`neo-deck-fill${i === active ? " is-active" : i < active ? " is-done" : ""}`}
              onAnimationEnd={i === active ? () => go((active + 1) % n) : undefined}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
