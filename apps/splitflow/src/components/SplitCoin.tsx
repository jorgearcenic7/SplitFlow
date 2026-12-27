import { formatCents, type Cents } from "@splitflow/domain";

const SIZE = 236;
const CENTER = SIZE / 2;
const RADIUS = 104;
const GAP = 8;
/** Below this share a slice is too thin to hold its own label. */
const MIN_LABEL_SHARE = 0.2;

interface Slice {
  label: string;
  cents: Cents;
  className: string;
  textClassName: string;
}

/** A slice of the coin, centered on the vertical axis and slid away from the middle. */
function CoinSlice({ slice, share, up }: { slice: Slice; share: number; up: boolean }) {
  const direction = up ? -1 : 1;
  const half = share * Math.PI;
  const y = CENTER + (direction * GAP) / 2;
  const edgeX = RADIUS * Math.sin(half);
  const edgeY = y + direction * RADIUS * Math.cos(half);
  const labelY = y + direction * RADIUS * 0.58;
  const path = `M${CENTER} ${y}L${CENTER - edgeX} ${edgeY}A${RADIUS} ${RADIUS} 0 ${share > 0.5 ? 1 : 0} ${up ? 1 : 0} ${CENTER + edgeX} ${edgeY}z`;
  return (
    <>
      {share === 1 ? <circle cx={CENTER} cy={CENTER} r={RADIUS} className={slice.className} /> : <path d={path} className={slice.className} />}
      {share >= MIN_LABEL_SHARE && (
        <text textAnchor="middle" x={CENTER} y={share === 1 ? CENTER : labelY} className={slice.textClassName}>
          <tspan className="text-2xl font-bold">{formatCents(slice.cents)}</tspan>
          <tspan x={CENTER} dy="20" className="text-sm font-semibold">
            {slice.label}
          </tspan>
        </text>
      )}
    </>
  );
}

/** A debt as a coin cut in proportion to what is paid now and what is left. Decorative: the plan lists the figures. */
export function SplitCoin({ nowCents, laterCents }: { nowCents: Cents; laterCents: Cents }) {
  const nowShare = nowCents / (nowCents + laterCents);
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-52 shrink-0 @2xl:w-52">
      <CoinSlice up share={nowShare} slice={{ label: "Pay now", cents: nowCents, className: "fill-gold", textClassName: "fill-ink" }} />
      {laterCents > 0 && (
        <CoinSlice up={false} share={1 - nowShare} slice={{ label: "Later", cents: laterCents, className: "fill-night", textClassName: "fill-white" }} />
      )}
    </svg>
  );
}
