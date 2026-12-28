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

/** A slice of the coin, centered on the horizontal axis and slid away from the middle. */
function CoinSlice({ slice, share, right }: { slice: Slice; share: number; right: boolean }) {
  const direction = right ? 1 : -1;
  const half = share * Math.PI;
  const x = CENTER + (direction * GAP) / 2;
  const edgeX = x + direction * RADIUS * Math.cos(half);
  const edgeY = RADIUS * Math.sin(half);
  const labelX = share === 1 ? CENTER : x + direction * RADIUS * 0.52;
  const path = `M${x} ${CENTER}L${edgeX} ${CENTER - edgeY}A${RADIUS} ${RADIUS} 0 ${share > 0.5 ? 1 : 0} ${right ? 1 : 0} ${edgeX} ${CENTER + edgeY}z`;
  return (
    <>
      {share === 1 ? <circle cx={CENTER} cy={CENTER} r={RADIUS} className={slice.className} /> : <path d={path} className={slice.className} />}
      {share >= MIN_LABEL_SHARE && (
        <text textAnchor="middle" x={labelX} y={CENTER} className={slice.textClassName}>
          <tspan className="text-[22px] font-semibold">{formatCents(slice.cents)}</tspan>
          <tspan x={labelX} dy="22" className="text-base font-medium">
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
    <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-40 shrink-0">
      <CoinSlice right share={nowShare} slice={{ label: "Pay now", cents: nowCents, className: "fill-gold", textClassName: "fill-ink" }} />
      {laterCents > 0 && (
        <CoinSlice right={false} share={1 - nowShare} slice={{ label: "Later", cents: laterCents, className: "fill-night", textClassName: "fill-white" }} />
      )}
    </svg>
  );
}
