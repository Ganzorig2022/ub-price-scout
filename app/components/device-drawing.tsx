import type { DeviceDetails, DeviceFamily } from "../../lib/spec-lists/details";
import { IPAD_FRAME, WIDEST_IPAD } from "../../lib/spec-lists/ipad-details";

/** One color per family, each dark enough for its text at any size. Printed too: white text on white paper is no text. */
export const DEVICE_COLOR: Record<DeviceFamily, string> = {
  base: "bg-ipad-base text-foreground [print-color-adjust:exact]",
  air: "bg-ipad-air text-white [print-color-adjust:exact]",
  pro: "bg-ipad-pro text-white [print-color-adjust:exact]",
  mini: "bg-ipad-mini text-white [print-color-adjust:exact]",
};

/** The widest iPad there is fills its column, and every other one is drawn to the same scale. */
const percent = (inches: number) => `${(inches / WIDEST_IPAD) * 100}%`;

/** All columns of the compare have one width, so a part of the column is the same scale for all of them. */
export function DeviceDrawing({ device: { family, inches, body: { width, height } } }: { device: DeviceDetails }) {
  return (
    <div className="mx-auto max-w-44">
      <div
        className="mx-auto flex rounded-[0.7rem] bg-ipad-frame [print-color-adjust:exact]"
        data-slot="ipad-drawing"
        style={{ width: percent(width), aspectRatio: `${width} / ${height}`, padding: percent(IPAD_FRAME) }}
      >
        <div className={`grid flex-1 place-items-center rounded-[0.35rem] text-lg font-bold tabular-nums sm:text-2xl ${DEVICE_COLOR[family]}`}>{`${inches}"`}</div>
      </div>
    </div>
  );
}
