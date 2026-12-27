const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** An arched opening whose curve starts at y and which ends at bottom. */
const arch = (x: number, y: number, radius: number, bottom: number) =>
  `M${x} ${bottom}V${y}a${radius} ${radius} 0 0 1 ${2 * radius} 0V${bottom}z`;

function Arches() {
  const upper = range(12).map((i) => arch(12 + i * 46, 62, 11, 84));
  const lower = range(20).map((i) => arch(8 + i * 46, 112, 15, 150));
  return (
    <>
      <path d="M0 0h900v150H0z" fill="#f2b48c" />
      <circle cx="700" cy="76" r="28" fill="#ffe2b8" />
      <path d="M0 40h560q40 0 40 54h300v56H0z" fill="#d9693f" />
      <path d="M0 90h900v6H0z" fill="#c1552d" />
      <path d={[...upper, ...lower].join("")} fill="#a8431f" />
    </>
  );
}

function Windows() {
  return (
    <>
      <path d="M0 0h900v150H0z" fill="#a9c0f5" />
      <path d="M0 18h900v132H0z" fill="#3e63c9" />
      {range(3).flatMap((row) =>
        range(21).map((column) => (
          <rect
            key={`${row}-${column}`}
            x={16 + column * 44}
            y={34 + row * 40}
            width="20"
            height="26"
            rx="2"
            fill={(column + row) % 4 === 1 ? "#ffe2b8" : "#23408f"}
          />
        )),
      )}
    </>
  );
}

/** Drawn header of a group: Roman arches for the trip, an apartment block for any other. */
export function GroupCover({ groupId, className }: { groupId: string; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 900 150" preserveAspectRatio="xMinYMax slice" className={`block w-full ${className}`}>
      {groupId === "rome" ? <Arches /> : <Windows />}
    </svg>
  );
}
