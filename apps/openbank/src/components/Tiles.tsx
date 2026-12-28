import type { CSSProperties } from "react";
import type { Cents } from "@splitflow/domain";
import { tileParts } from "../../public/bridge/tiles.js";

/** A sum of money as tiles of €10. Only a drawing: the figure is always written next to it. */
export function Tiles({ cents }: { cents: Cents }) {
  return (
    <span aria-hidden="true" className="tiles">
      {tileParts(cents).map((part, index) => (
        <span key={index} style={{ "--part": part } as CSSProperties} />
      ))}
    </span>
  );
}
