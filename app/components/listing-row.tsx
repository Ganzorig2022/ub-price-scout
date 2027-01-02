import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { saysUsed } from "../../lib/used-title";
import { dot } from "./styles";
import { money, type Listing } from "./types";
import { UsedBadge } from "./used-badge";

const STOCK_DOT = { in_stock: "bg-state-ok", out_of_stock: "bg-state-bad", unknown: "bg-state-unknown" } as const;
// `scroll-mb`: a row that gets the keyboard focus must not stop behind the compare bar.
const rowClass = "grid min-w-0 flex-1 scroll-mb-36 grid-cols-[1.25rem_minmax(0,1fr)_auto_1rem] items-center gap-x-2.5 gap-y-0.5 py-3.5 pr-4 text-foreground no-underline sm:grid-cols-[1.75rem_minmax(0,1fr)_auto_1rem] sm:gap-x-3 print:pl-4";

export type RowPick = { checked: boolean; disabled: boolean; noteId: string; onToggle: () => void };

/**
 * On a phone the parts are cells of one grid: the name and the price are side by side, the title and the stock below them.
 * Under 360 px the two do not fit side by side, so the price gets a line of its own. `max-[360px]` is "narrower than 360",
 * so the two ranges never overlap and leave no width out:
 * which of two rules wins is the order that Tailwind writes them in, and `max-sm` comes last.
 */
const nameCell = "max-sm:col-start-2 max-sm:row-start-1 max-[360px]:col-span-2";
const priceCell = "max-[360px]:col-start-2 max-[360px]:row-start-2 min-[360px]:max-sm:col-start-3 min-[360px]:max-sm:row-start-1";
const titleCell = "max-sm:col-span-3 max-sm:col-start-2 max-[360px]:row-start-3 min-[360px]:max-sm:row-start-2";
const stockCell = "max-sm:col-span-3 max-sm:col-start-2 max-[360px]:row-start-4 min-[360px]:max-sm:row-start-3";

/** One store offer. `cheapest` marks the first exact match (the list is already sorted by price). The checkbox is beside the link, so a tap on it never opens the shop. */
export function ListingRow({ item, rank, pick, cheapest = false }: { item: Listing; rank: number; pick: RowPick; cheapest?: boolean }) {
  let safeUrl: string | null = null;
  try { const parsed = new URL(item.url); safeUrl = parsed.protocol === "https:" ? parsed.toString() : null; } catch { safeUrl = null; }
  const content = (
    <>
      <span className="text-xs text-muted-foreground tabular-nums max-sm:row-start-1">{String(rank).padStart(2, "0")}</span>
      <div className="flex min-w-0 flex-col gap-0.5 max-sm:contents">
        <span className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 ${nameCell}`}>
          <b className="min-w-0 text-[15px] font-semibold break-words">{item.seller}</b>
          {cheapest && <Badge className="bg-primary-soft text-primary">Хамгийн хямд</Badge>}
          {saysUsed(item.title) && <UsedBadge />}
        </span>
        <span className={`line-clamp-2 text-[13px] break-words text-muted-foreground ${titleCell}`}>{item.title}</span>
        <small className={`flex items-center gap-1.5 text-xs text-muted-foreground ${stockCell}`}>
          <i className={`${dot} ${STOCK_DOT[item.stock]}`} /> {item.stock === "in_stock" ? "Үлдэгдэлтэй" : item.stock === "out_of_stock" ? "Дууссан" : "Үлдэгдэл тодорхойгүй"} · {item.confidence}% тохирол
        </small>
      </div>
      <strong className={`text-base font-semibold whitespace-nowrap tabular-nums sm:text-lg ${priceCell}`}>{money(item.price)}</strong>
      <span className="text-muted-foreground max-sm:col-start-4 max-sm:row-start-1">{safeUrl ? <ExternalLink className="size-4" aria-hidden="true" /> : ""}</span>
    </>
  );
  const row = safeUrl ? (
    <a className={`${rowClass} transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none`} href={safeUrl} target="_blank" rel="noreferrer">
      {content}
    </a>
  ) : (
    <div className={rowClass}>{content}</div>
  );
  return (
    <div className="flex">
      <label className="grid w-12 shrink-0 place-items-center has-[input:enabled]:cursor-pointer print:hidden">
        <input
          className="size-5 scroll-mb-36 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          type="checkbox"
          checked={pick.checked}
          disabled={pick.disabled}
          onChange={pick.onToggle}
          aria-label={`Харьцуулахаар сонгох: ${item.title}, ${item.seller}, ${money(item.price)}`}
          aria-describedby={pick.noteId}
        />
      </label>
      {row}
    </div>
  );
}
