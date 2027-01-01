"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { CompareOffer, CompareSpec } from "../../lib/compare";
import { httpsUrl, isDifferent, nameNotes, offersInOrder, ulaanbaatarTime, unbroken, type ViewProduct } from "../../lib/compare-view";
import { DETAILS_CHECKED, osState, type IpadDetails } from "../../lib/spec-lists/ipad-details";
import type { SpecKey } from "../../lib/specs";
import { IPAD_COLOR, IpadDrawing } from "./ipad-drawing";
import { dot, surface } from "./styles";
import { money, relativeTime } from "./types";

const STOCK = {
  in_stock: { dot: "bg-state-ok", text: "Үлдэгдэлтэй" },
  out_of_stock: { dot: "bg-state-bad", text: "Дууссан" },
  unknown: { dot: "bg-state-unknown", text: "Үлдэгдэл тодорхойгүй" },
} as const;

type SpecRow = { key: SpecKey; label: string };
/** A row that only an iPad has: `text` is its value, `cell` draws it when it is more than the text. */
type IpadRow = { key: string; label: string; text: (ipad: IpadDetails) => string; cell?: (ipad: IpadDetails) => ReactNode };

const ROWS: readonly (SpecRow | IpadRow)[] = [
  { key: "released", label: "Гарсан хугацаа", text: ({ released }) => released },
  { key: "screen", label: "Дэлгэц" },
  { key: "screen-type", label: "Дэлгэцийн төрөл", text: ({ screenType }) => screenType },
  { key: "resolution", label: "Дэлгэцийн нягтрал", text: ({ pixels: [short, long] }) => `${long} x ${short}` },
  { key: "ram", label: "Шуурхай санах ой (RAM)" },
  { key: "storage", label: "Багтаамж" },
  { key: "chip", label: "Процессор" },
  { key: "port", label: "Порт", text: ({ port }) => port },
  { key: "unlock", label: "Түгжээ тайлах", text: ({ unlock }) => unlock },
  { key: "pencil", label: "Apple Pencil", text: ({ pencil }) => pencil },
  { key: "os", label: "iPadOS хувилбар", text: ({ os }) => os, cell: ({ os }) => <OsCell os={os} /> },
];

const OS_STATE = {
  newest: { badge: "bg-primary-soft text-primary", text: () => "Хамгийн шинэ" },
  behind: { badge: "bg-caution-soft text-caution", text: (version: number) => `${version} дээр зогссон` },
  old: { badge: "bg-muted text-muted-foreground", text: () => "Хуучирсан, шинэчлэлт авахгүй" },
} as const;

const FIRST_OFFERS = 3;
const small = "text-xs leading-relaxed text-muted-foreground";

/** Three columns of 9.5rem are wider than a phone, so the third one is cut and shows that there is more. Two always fit. */
const columnsStyle = (count: number): CSSProperties => ({ minWidth: count > 2 ? `${count * 9.5}rem` : undefined });

/** Minutes only in the first hour: a link is often opened days later. */
const checkedText = (iso: string) => (Date.now() - Date.parse(iso) < 3_600_000 ? relativeTime(iso) : ulaanbaatarTime(iso));

const Unknown = ({ children = "Мэдээлэл алга" }: { children?: ReactNode }) => <span className="text-muted-foreground">{children}</span>;

function PriceSpan({ low, high }: { low: number; high: number }) {
  return (
    <strong className="text-base leading-snug font-semibold tabular-nums sm:text-lg">
      <span className="whitespace-nowrap">{money(low)}{high !== low && " -"}</span>
      {high !== low && <> <span className="whitespace-nowrap">{money(high)}</span></>}
    </strong>
  );
}

function PriceCell({ product: { price, checkedAt, maybeAccessory } }: { product: ViewProduct }) {
  return (
    <>
      {maybeAccessory && (
        <div className="mb-2 rounded-lg bg-warm-soft px-2 py-1.5 text-xs leading-relaxed font-medium text-warm">
          <TriangleAlert className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
          Дагалдах хэрэгсэл байж магадгүй. Дэлгүүрээс лавлаарай.
        </div>
      )}
      {!price && <Unknown />}
      {price?.state === "range" && <PriceSpan low={price.low} high={price.high} />}
      {price?.state === "sold_out" && (
        <>
          <Badge className="bg-warm-soft text-warm">Дууссан</Badge>
          <div className="mt-1 text-base font-medium whitespace-nowrap text-muted-foreground tabular-nums sm:text-lg">{money(price.lastPrice)}</div>
          <div className={small}>Сүүлд зарж байсан үнэ</div>
        </>
      )}
      <div className={`mt-1 ${small}`}>{checkedAt ? <>Шалгасан: <span className="whitespace-nowrap tabular-nums">{checkedText(checkedAt)}</span></> : "Шалгасан хугацаа тодорхойгүй"}</div>
    </>
  );
}

function OfferRow({ offer }: { offer: CompareOffer }) {
  const url = httpsUrl(offer.url);
  const content = (
    <>
      <span className="flex items-start justify-between gap-1.5">
        <b className="min-w-0 font-semibold break-words">{offer.seller}</b>
        {url && <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
      </span>
      <span className="block whitespace-nowrap tabular-nums">{money(offer.price)}</span>
      <span className="flex items-baseline gap-1.5 text-xs text-muted-foreground">
        <i className={`${dot} ${STOCK[offer.stock].dot}`} /> {STOCK[offer.stock].text}
      </span>
    </>
  );
  const box = "block min-h-10 px-3 py-2.5 text-foreground no-underline";
  return url ? (
    <a className={`${box} scroll-mt-28 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset`} href={url} target="_blank" rel="noreferrer">
      {content}
    </a>
  ) : (
    <div className={box}>{content}</div>
  );
}

function OffersCell({ product }: { product: ViewProduct }) {
  const [open, setOpen] = useState(false);
  const { name } = product;
  const offers = offersInOrder(product.offers);
  const rest = offers.length - FIRST_OFFERS;
  if (!offers.length) return <div className="px-3 py-3"><Unknown /></div>;
  return (
    <>
      <ul className="divide-y divide-border">
        {(open ? offers : offers.slice(0, FIRST_OFFERS)).map((offer, index) => (
          <li key={index}><OfferRow offer={offer} /></li>
        ))}
      </ul>
      {rest > 0 && (
        <button
          className="min-h-10 w-full scroll-mt-28 border-t border-border px-3 py-2 text-left text-[13px] font-medium text-primary hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {open ? "Цөөлж харах" : `Бусад ${rest} санал`}<span className="sr-only">: {name}</span>
        </button>
      )}
    </>
  );
}

function SpecCell({ spec, strong }: { spec: CompareSpec | null; strong: boolean }) {
  const value = strong ? "font-semibold" : "font-medium";
  if (!spec) return <Unknown />;
  if (spec.state === "missing") return <Unknown>Заагаагүй</Unknown>;
  if (spec.state === "differs") {
    return (
      <>
        <div className={small}>Дэлгүүрүүд өөр өөрөөр заасан:</div>
        <ul className="mt-1 space-y-1.5">
          {spec.values.map((item, index) => (
            <li key={index}>
              <span className={value}>{item.value}</span>
              <span className={`block ${small}`}>{item.sellers.join(", ")}</span>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if ("range" in spec) {
    return (
      <>
        <span>{spec.range.min} - {spec.range.max} байж болно</span>
        <div className={small}>Энэ загварт байдаг хэмжээ, дэлгүүр заагаагүй</div>
      </>
    );
  }
  return (
    <>
      <span className={value}>{spec.value}</span>
      {spec.state === "list" && spec.marketed && <div className={small}>{spec.marketed} гэж зардаг</div>}
    </>
  );
}

function OsCell({ os }: { os: string }) {
  const { badge, text } = OS_STATE[osState(os)];
  return (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Badge className={`${badge} text-sm font-semibold tabular-nums [print-color-adjust:exact]`}>{os}</Badge>
        {/* The color alone says nothing to many readers. */}
        <span className="min-w-0">{text(parseInt(os, 10))}</span>
      </span>
      <div className={`mt-1 ${small}`}>Шалгасан: <span className="whitespace-nowrap tabular-nums">{DETAILS_CHECKED}</span></div>
    </>
  );
}

function UsedCell({ used }: { used: ViewProduct["used"] }) {
  if (!used) return <Unknown />;
  return (
    <>
      <PriceSpan low={used.low} high={used.high} />
      {used.checkedAt && <div className={`mt-1 ${small}`}>Шалгасан: <span className="whitespace-nowrap tabular-nums">{used.checkedAt}</span></div>}
      {used.note && <div className={`mt-1 ${small}`}>{used.note}</div>}
    </>
  );
}

/** 2 to 4 products side by side. Everything it shows is in `products`. */
export function CompareTable({ products }: { products: ViewProduct[] }) {
  const id = useId();
  const names = useRef<HTMLDivElement>(null);
  const wide = products.length > 2;
  const columns = columnsStyle(products.length);
  const notes = nameNotes(products);
  const hasIpad = products.some(({ ipad }) => ipad);

  /** The label is a line of its own over the full width, and stays in view when the table goes sideways. */
  const row = (key: string, label: string, cell: (product: ViewProduct) => ReactNode, { different = false, padded = true } = {}) => (
    <tbody key={key}>
      <tr>
        <th className="border-y border-border bg-muted/60 p-0 text-left" colSpan={products.length} id={`${id}-${key}`} scope="colgroup">
          <span className="sticky left-0 inline-flex min-h-8 items-center gap-2 px-3 py-1 text-[13px] font-medium text-muted-foreground">
            {label}
            {different && <Badge className="border-foreground/25 bg-card" variant="outline">Ялгаатай</Badge>}
          </span>
        </th>
      </tr>
      <tr>
        {products.map((product, index) => (
          <td className={`border-l border-border align-top break-words first:border-l-0 ${padded ? "px-3 py-3" : "p-0"}`} headers={`${id}-${index} ${id}-${key}`} key={index}>
            {cell(product)}
          </td>
        ))}
      </tr>
    </tbody>
  );

  const ipadRow = ({ key, label, text, cell }: IpadRow) => {
    const values = new Set(products.flatMap(({ ipad }) => (ipad ? [text(ipad)] : [])));
    const different = values.size > 1;
    return row(key, label, ({ ipad }) => (ipad ? cell?.(ipad) ?? <span className={different ? "font-semibold" : "font-medium"}>{text(ipad)}</span> : <Unknown />), { different });
  };

  const specRow = ({ key, label }: SpecRow) => {
    const different = isDifferent(products.map(({ specs }) => specs[key]));
    return row(key, label, ({ specs }) => <SpecCell spec={specs[key]} strong={different} />, { different });
  };

  return (
    // The card must not clip: with `overflow: hidden` the names would stick to the card and not to the page.
    <Card className={`${surface} overflow-visible`}>
      {/* A box that scrolls sideways also catches `position: sticky`, so the names are outside of it and follow its scroll. Readers get them from the table head. */}
      <div className="sticky top-0 z-10 -mx-px -mt-px bg-background" aria-hidden="true">
        <div className="overflow-hidden rounded-t-xl border border-border bg-card" data-slot="compare-names" ref={names}>
          <div className="grid" style={{ ...columns, gridTemplateColumns: `repeat(${products.length}, minmax(0, 1fr))` }}>
            {products.map((product, index) => (
              <div className={`min-w-0 border-l border-border px-3 py-2.5 first:border-l-0 ${product.ipad ? IPAD_COLOR[product.ipad.family] : ""}`} key={index}>
                <div className="line-clamp-3 text-sm leading-snug font-semibold break-words">{unbroken(product.name)}</div>
                {/* For names that start the same: this line is never cut. */}
                {notes[index] && <div className="mt-0.5 text-xs leading-snug font-medium break-words" data-slot="compare-note">{notes[index]}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* `relative` keeps the hidden reader texts in this box: without it they make the page itself scroll sideways. */}
      <div
        className="relative overflow-x-auto overscroll-x-none rounded-b-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        data-slot="compare-scroller"
        onScroll={(event) => { if (names.current) names.current.scrollLeft = event.currentTarget.scrollLeft; }}
        // With 3 or 4 products the arrow keys scroll it.
        {...(wide ? { role: "region", "aria-label": "Харьцуулалтын хүснэгт, хажуу тийш гүйлгэнэ", tabIndex: 0 } : {})}
      >
        <table className="w-full table-fixed border-separate border-spacing-0 text-sm" style={columns}>
          <caption className="sr-only">Барааны үнэ, дэлгүүр, үзүүлэлтийн харьцуулалт</caption>
          <thead>
            {/* Inside the table, so that a swipe on a drawing moves the table. Readers get the size from its row. */}
            {hasIpad && (
              <tr aria-hidden="true" data-slot="compare-drawings">
                {products.map(({ ipad }, index) => (
                  <td className="border-b border-l border-border bg-muted px-3 py-4 align-bottom first:border-l-0" key={index}>{ipad && <IpadDrawing ipad={ipad} />}</td>
                ))}
              </tr>
            )}
            <tr>
              {products.map((product, index) => {
                const name = [product.name, notes[index]].filter(Boolean).join(", ");
                return (
                  <th className="border-l border-border px-3 py-2.5 text-left align-top font-normal break-words first:border-l-0" abbr={name} id={`${id}-${index}`} key={index} scope="col">
                    <span className="sr-only">{`${name}. `}</span>
                    <span className={small}>{product.title}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          {row("price", "Үнийн хүрээ", (product) => <PriceCell product={product} />)}
          {row("shops", "Дэлгүүрүүд", (product) => <OffersCell product={product} />, { padded: false })}
          {ROWS.map((item) => ("text" in item ? hasIpad && ipadRow(item) : specRow(item)))}
          {products.some(({ used }) => used) && row("used", "Хуучин (2-р гар) үнэ", ({ used }) => <UsedCell used={used} />)}
        </table>
      </div>
    </Card>
  );
}
