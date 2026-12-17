/**
 * Round flags for the education route, drawn here so nothing is fetched or licensed.
 * 40×40 viewBox clipped to a circle; China's stars follow the official layout, scaled into the circle.
 */
export type FlagCode = "it" | "cn" | "de";

/** A five-pointed star; the first point faces `toward` degrees (−90 is straight up). */
function star(cx: number, cy: number, r: number, toward = -90) {
  return Array.from({ length: 10 }, (_, k) => {
    const a = ((toward + k * 36) * Math.PI) / 180;
    const rr = k % 2 === 0 ? r : r * 0.382;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

// Official grid is 30×20 with the large star at (5,5); scaled ×2.4 and nudged down 2 units.
const BIG = { x: 12, y: 14, r: 7.2 };
const SMALL = [
  [24, 6.8],
  [28.8, 11.6],
  [28.8, 18.8],
  [24, 23.6],
].map(([x, y]) => ({ x, y, toward: (Math.atan2(BIG.y - y, BIG.x - x) * 180) / Math.PI }));

const NAMES: Record<FlagCode, string> = { it: "Italy", cn: "China", de: "Germany" };

export function Flag({ code }: { code: FlagCode }) {
  const clip = `neo-flag-${code}`;
  return (
    <svg viewBox="0 0 40 40" className="neo-flag" role="img" aria-label={`Flag of ${NAMES[code]}`}>
      <clipPath id={clip}>
        <circle cx="20" cy="20" r="20" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {code === "it" && (
          <>
            <rect width="13.34" height="40" fill="#009246" />
            <rect x="13.33" width="13.34" height="40" fill="#f4f5f0" />
            <rect x="26.66" width="13.34" height="40" fill="#ce2b37" />
          </>
        )}
        {code === "de" && (
          <>
            <rect width="40" height="13.34" fill="#111" />
            <rect y="13.33" width="40" height="13.34" fill="#dd0000" />
            <rect y="26.66" width="40" height="13.34" fill="#ffce00" />
          </>
        )}
        {code === "cn" && (
          <>
            <rect width="40" height="40" fill="#ee1c25" />
            <polygon points={star(BIG.x, BIG.y, BIG.r)} fill="#ffde00" />
            {SMALL.map((s) => (
              <polygon key={`${s.x},${s.y}`} points={star(s.x, s.y, 2.4, s.toward)} fill="#ffde00" />
            ))}
          </>
        )}
      </g>
    </svg>
  );
}
