import type { IpadDetails, IpadFamily } from "../../lib/spec-lists/ipad-details";

/** One color per family, each dark enough for its text at any size. Printed too: white text on white paper is no text. */
export const IPAD_COLOR: Record<IpadFamily, string> = {
  base: "bg-ipad-base text-foreground [print-color-adjust:exact]",
  air: "bg-ipad-air text-white [print-color-adjust:exact]",
  pro: "bg-ipad-pro text-white [print-color-adjust:exact]",
  mini: "bg-ipad-mini text-white [print-color-adjust:exact]",
};

/** Inches of frame on each side of the screen. */
const FRAME = 0.35;

function outerSize({ inches, pixels: [short, long] }: Pick<IpadDetails, "inches" | "pixels">) {
  const inch = inches / Math.hypot(short, long);
  return { width: short * inch + 2 * FRAME, height: long * inch + 2 * FRAME };
}

/** The widest iPad there is fills its column, and every other one is drawn to the same scale. */
const WIDEST = outerSize({ inches: 13, pixels: [2064, 2752] }).width;
const percent = (inches: number) => `${(inches / WIDEST) * 100}%`;

/** All columns of the compare have one width, so a part of the column is the same scale for all of them. */
export function IpadDrawing({ ipad }: { ipad: IpadDetails }) {
  const { width, height } = outerSize(ipad);
  return (
    <div className="mx-auto max-w-44">
      <div
        className="mx-auto flex rounded-[0.7rem] bg-ipad-frame [print-color-adjust:exact]"
        data-slot="ipad-drawing"
        style={{ width: percent(width), aspectRatio: `${width} / ${height}`, padding: percent(FRAME) }}
      >
        <div className={`grid flex-1 place-items-center rounded-[0.35rem] text-lg font-bold tabular-nums sm:text-2xl ${IPAD_COLOR[ipad.family]}`}>{`${ipad.inches}"`}</div>
      </div>
    </div>
  );
}
