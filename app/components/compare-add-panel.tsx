"use client";

import { useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_PICKS, NO_ANSWER, errorText, pickKey, readFound, toPick, togglePick, type Found, type Pick } from "../../lib/compare-picks";
import type { UpdatePicks } from "./compare-store";
import { fieldLabel } from "./styles";
import { money } from "./types";

type Search = { status: "idle" | "loading" } | { status: "failed"; text: string } | { status: "done"; found: Found };

const FIRST_ITEMS = 5;
const MIN_NAME = 3;
// A scan asks about 15 shops, so it is slow; without an end a lost connection would load for ever.
const TIMEOUT_MS = 60_000;

/** Lives in the bar and not in the panel: a closed panel keeps its results, because each search costs one of the hourly 20. */
export function useNameSearch() {
  const [name, setName] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [showAll, setShowAll] = useState(false);
  const running = useRef(false);

  async function start() {
    if (running.current) return;
    const query = name.trim();
    if (query.length < MIN_NAME) { setSearch({ status: "failed", text: `Барааны нэрийг ${MIN_NAME}-аас доошгүй тэмдэгтээр бичнэ үү.` }); return; }
    running.current = true;
    setShowAll(false); setSearch({ status: "loading" });
    try {
      const response = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, targetPrice: null, listingUrl: null }), signal: AbortSignal.timeout(TIMEOUT_MS) });
      const payload: unknown = await response.json().catch(() => null);
      const found = response.ok ? readFound(payload) : null;
      setSearch(found ? { status: "done", found } : { status: "failed", text: errorText(payload) });
    } catch { setSearch({ status: "failed", text: NO_ANSWER }); }
    finally { running.current = false; }
  }

  return { name, setName, search, start, showAll, setShowAll };
}

type Results = { found: Found; picks: readonly Pick[]; update: UpdatePicks; showAll: boolean; setShowAll: (value: boolean) => void };

function FoundList({ found: { reportId, items }, picks, update, showAll, setShowAll }: Results) {
  const noteId = useId();
  const ticked = new Set(picks.map(pickKey));
  return (
    <>
      {!reportId && <p className="mt-1 text-[13px] text-warm" id={noteId}>Энэ хайлтын үр дүн хадгалагдаагүй тул эндээс сонгох боломжгүй. Дахин хайж үзнэ үү.</p>}
      <ul className="mt-1 divide-y divide-border">
        {(showAll ? items : items.slice(0, FIRST_ITEMS)).map((item, index) => {
          const pick = toPick(reportId, item);
          const checked = !!pick && ticked.has(pickKey(pick));
          return (
            <li key={index}>
              <label className="flex min-h-12 items-center gap-3 py-2 has-[input:disabled]:text-muted-foreground has-[input:enabled]:cursor-pointer">
                <input
                  className="size-5 shrink-0 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  type="checkbox"
                  checked={checked}
                  disabled={!pick || (!checked && picks.length >= MAX_PICKS)}
                  aria-describedby={reportId ? undefined : noteId}
                  onChange={() => { if (pick) update((current) => togglePick(current, pick)); }}
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm leading-snug break-words">{item.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    {item.seller}
                    {item.soldOut && <span className="text-warm">Дууссан</span>}
                    {item.near && <Badge variant="secondary">Төстэй</Badge>}
                  </span>
                </span>
                <strong className="shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums">{money(item.price)}</strong>
              </label>
            </li>
          );
        })}
      </ul>
      {items.length > FIRST_ITEMS && (
        <Button className="h-10 px-0" variant="link" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
          {showAll ? "Цөөлж харах" : `Бусад ${items.length - FIRST_ITEMS} барааг харах`}
        </Button>
      )}
    </>
  );
}

type PanelProps = ReturnType<typeof useNameSearch> & { id: string; inputRef: RefObject<HTMLInputElement | null>; picks: readonly Pick[]; update: UpdatePicks; onClose: () => void };

/** One search by name inside the bar. The report on the screen and the address stay as they are. */
export function AddPanel({ id, inputRef, picks, update, onClose, name, setName, search, start, showAll, setShowAll }: PanelProps) {
  const inputId = useId();
  const status = useRef<HTMLDivElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    // Takes the phone's keyboard away, which would cover the results.
    if (name.trim().length >= MIN_NAME) status.current?.focus();
    void start();
  }

  return (
    <section
      className="relative max-h-[min(60dvh,30rem)] overflow-y-auto overscroll-contain border-b border-border pb-2 mb-2"
      id={id}
      aria-label="Бараа нэрээр нэмэх"
    >
      <form onSubmit={submit}>
        <div className="flex items-center justify-between gap-3">
          <label className={fieldLabel} htmlFor={inputId}>Нэмэх барааны нэр</label>
          <Button className="-mr-2 size-10" type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Нэрээр нэмэх хэсгийг хаах">
            <X aria-hidden="true" />
          </Button>
        </div>
        <div className="flex gap-2 p-0.5">
          <Input
            id={inputId}
            ref={inputRef}
            className="h-11 min-w-0 flex-1 bg-card px-3 text-base md:text-base"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Samsung Galaxy Tab S10"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={180}
            aria-describedby={`${inputId}-cost`}
          />
          <Button className="h-11 px-4" type="submit" aria-disabled={search.status === "loading"}>
            <Search aria-hidden="true" /> Хайх
          </Button>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground" id={`${inputId}-cost`}>Нэг цагт хийх 20 хайлтын нэгийг ашиглана.</p>
      </form>
      <div className="mt-2 text-sm outline-none" ref={status} tabIndex={-1} role="status">
        {search.status === "loading" && (
          <span className="flex items-center gap-2 py-2">
            <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" /> Дэлгүүрүүдийг шалгаж байна…
          </span>
        )}
        {search.status === "failed" && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive">{search.text}</p>}
        {search.status === "done" && (search.found.items.length
          ? <span className="font-medium">“{search.found.query}”: {search.found.items.length} бараа олдлоо</span>
          : <span>“{search.found.query}” нэрээр бараа олдсонгүй. Загварын нэрийг товчилж дахин хайна уу.</span>)}
      </div>
      {search.status === "done" && !!search.found.items.length && <FoundList found={search.found} picks={picks} update={update} showAll={showAll} setShowAll={setShowAll} />}
    </section>
  );
}
