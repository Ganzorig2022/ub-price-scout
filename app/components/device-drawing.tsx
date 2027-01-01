import type { ReactNode } from "react";
import type { DeviceDetails, DeviceFamily } from "../../lib/spec-lists/details";
import { IPAD_FRAME, WIDEST_IPAD } from "../../lib/spec-lists/ipad-details";

/** One color per family, each dark enough for its text at any size. Printed too: white text on white paper is no text. */
export const DEVICE_COLOR: Record<DeviceFamily, string> = {
  base: "bg-ipad-base text-foreground [print-color-adjust:exact]",
  air: "bg-ipad-air text-white [print-color-adjust:exact]",
  pro: "bg-ipad-pro text-white [print-color-adjust:exact]",
  mini: "bg-ipad-mini text-white [print-color-adjust:exact]",
};

/** Inches of frame on each side of the screen, a bit more than the real one: next to a MacBook a phone is only 20 px wide. */
const PHONE_FRAME = 0.15;
const PHONE_CORNER = 0.45;
const LID_FRAME = 0.3;

/** The size text fits inside a drawing that takes this part of its column, also in the narrowest one, and the big text from BIG_TEXT on. */
const ROOM_FOR_TEXT = 0.4;
const BIG_TEXT = 0.6;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;
/** A corner of `radius` inches on a box of this size. In %, so it gets smaller with the drawing. */
const corner = (radius: number, width: number, height: number) => `${percent(radius, width)} / ${percent(radius, height)}`;

const frame = "bg-ipad-frame [print-color-adjust:exact]";
const sizeText = ({ body }: DeviceDetails, column: number) =>
  body.width / column >= BIG_TEXT ? "text-lg font-bold tabular-nums sm:text-2xl" : "text-base font-bold tabular-nums sm:text-lg";

type ShapeProps = { device: DeviceDetails; column: number; children: ReactNode };

function Tablet({ device, column, children }: ShapeProps) {
  const { family, body: { width, height } } = device;
  // Next to a MacBook every iPad is smaller, and so are its corners.
  const [outer, inner] = column > WIDEST_IPAD ? ["rounded-[0.4rem]", "rounded-[0.2rem]"] : ["rounded-[0.7rem]", "rounded-[0.35rem]"];
  return (
    <div
      className={`mx-auto flex ${outer} ${frame}`}
      data-slot="ipad-drawing"
      style={{ width: percent(width, column), aspectRatio: `${width} / ${height}`, padding: percent(IPAD_FRAME, column) }}
    >
      <div className={`grid flex-1 place-items-center ${inner} ${sizeText(device, column)} ${DEVICE_COLOR[family]}`}>{children}</div>
    </div>
  );
}

function Phone({ device, column, children }: ShapeProps) {
  const { family, body: { width, height } } = device;
  return (
    <div
      className={`mx-auto flex ${frame}`}
      data-slot="phone-drawing"
      style={{ width: percent(width, column), aspectRatio: `${width} / ${height}`, padding: percent(PHONE_FRAME, column), borderRadius: corner(PHONE_CORNER, width, height) }}
    >
      <div
        className={`relative grid flex-1 place-items-center ${sizeText(device, column)} ${DEVICE_COLOR[family]}`}
        style={{ borderRadius: corner(PHONE_CORNER - PHONE_FRAME, width - 2 * PHONE_FRAME, height - 2 * PHONE_FRAME) }}
      >
        {/* The fold of an open phone, clear behind the text, or the camera of a normal one. */}
        <i className={width > height ? "absolute inset-y-0 left-1/2 w-px bg-linear-to-b from-ipad-frame/60 via-transparent to-ipad-frame/60" : `absolute top-[3%] left-[35%] h-[3.5%] w-[30%] rounded-full ${frame}`} />
        {children}
      </div>
    </div>
  );
}

function Laptop({ device, column, children }: ShapeProps) {
  const { family, body: { width, height } } = device;
  return (
    <div className="mx-auto" data-slot="laptop-drawing" style={{ width: percent(width, column) }}>
      <div className={`flex rounded-t-[0.4rem] ${frame}`} style={{ aspectRatio: `${width} / ${height}`, padding: percent(LID_FRAME, width) }}>
        <div className={`grid flex-1 place-items-center rounded-[0.15rem] ${sizeText(device, column)} ${DEVICE_COLOR[family]}`}>{children}</div>
      </div>
      {/* The base from the front: a thin line, a bit wider than the lid. */}
      <div className={`-mx-[4%] aspect-[36/1] rounded-b-full ${frame}`} />
    </div>
  );
}

const SHAPE = { ipad: Tablet, iphone: Phone, "galaxy-s": Phone, macbook: Laptop };

/** All columns of the compare have one width, which stands for `column` real inches, so all drawings have one scale. */
export function DeviceDrawing({ device, column }: { device: DeviceDetails; column: number }) {
  const Shape = SHAPE[device.group];
  const size = `${device.inches}"`;
  const inside = device.body.width / column >= ROOM_FOR_TEXT;
  return (
    <div className="mx-auto max-w-44">
      <Shape column={column} device={device}>{inside && size}</Shape>
      {!inside && <div className="mt-1 text-center text-base leading-tight font-bold tabular-nums" data-slot="drawing-size">{size}</div>}
    </div>
  );
}
