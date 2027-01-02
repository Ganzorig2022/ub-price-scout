"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronUp, LoaderCircle, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MIN_PICKS, NO_ANSWER, SERVICE_FAILED, compareBody, pickKey, pickNote, readCompareAnswer, removePick, stillWrong, type Pick, type PickError } from "../../lib/compare-picks";
import { saysUsed } from "../../lib/used-title";
import { AddPanel, useNameSearch } from "./compare-add-panel";
import type { UpdatePicks } from "./compare-store";
import { money } from "./types";
import { UsedBadge } from "./used-badge";

const TIMEOUT_MS = 20_000;

/** Saves the compare and opens its page. Locked from the first tap until an error, or until the person comes back to this page. */
function useCompare(picks: readonly Pick[]) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<PickError | null>(null);
  const locked = useRef(false);

  useEffect(() => {
    // The back button can bring the page back as it was left: locked.
    const unlock = (event: PageTransitionEvent) => { if (event.persisted) { locked.current = false; setSending(false); } };
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  async function send(): Promise<PickError | null> {
    if (locked.current || picks.length < MIN_PICKS) return null;
    locked.current = true;
    setSending(true); setError(null);
    let failed: PickError;
    try {
      const response = await fetch("/api/compare", { method: "POST", headers: { "content-type": "application/json" }, body: compareBody(picks), signal: AbortSignal.timeout(TIMEOUT_MS) });
      const answer = readCompareAnswer(response.ok, await response.json().catch(() => null), picks);
      if ("id" in answer) {
        // A full load: the compare page reads its id only once.
        window.location.assign(`/compare?id=${answer.id}`);
        return null;
      }
      if (answer.text === SERVICE_FAILED) console.error("POST /api/compare failed with status", response.status);
      failed = answer;
    } catch { failed = { text: NO_ANSWER, code: "", wrong: [] }; }
    locked.current = false;
    setSending(false); setError(failed);
    return failed;
  }

  return { sending, error: stillWrong(error, picks), send };
}

type PickListProps = { picks: readonly Pick[]; wrong: readonly string[]; onRemove: (key: string) => void; onClear: () => void };

export function PickList({ picks, wrong, onRemove, onClear }: PickListProps) {
  const list = useRef<HTMLUListElement>(null);

  function remove(index: number) {
    // The pressed button goes away, so the focus moves to the next one first.
    const buttons = list.current?.querySelectorAll("button");
    (buttons?.[index + 1] ?? buttons?.[index - 1])?.focus();
    onRemove(pickKey(picks[index]));
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium">Сонгосон бараа</span>
        <Button className="h-10 px-0 text-[13px]" variant="link" onClick={onClear}>Бүгдийг хасах</Button>
      </div>
      <ul className="grid gap-1.5 pb-2 lg:grid-cols-4" ref={list}>
        {picks.map((pick, index) => {
          const isWrong = wrong.includes(pickKey(pick));
          return (
            <li className={`flex min-w-0 items-center rounded-lg border pl-3 ${isWrong ? "border-destructive bg-destructive/10" : "border-border"}`} key={pickKey(pick)}>
              <span className="min-w-0 flex-1 py-1.5">
                <span className="line-clamp-2 text-[13px] leading-snug font-medium break-words">{pick.title}</span>
                {isWrong && <span className="block text-xs font-semibold text-destructive">Энэ барааг шалгана уу</span>}
                <span className="block truncate text-xs text-muted-foreground tabular-nums">
                  {saysUsed(pick.title) && <><UsedBadge /> </>}{money(pick.price)} · {pick.seller}
                </span>
              </span>
              <Button className="size-10" variant="ghost" size="icon" onClick={() => remove(index)} aria-label={`Хасах: ${pick.title}, ${pick.seller}`}>
                <X aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * The picks at the bottom of the screen. It is `sticky` as the last child of the page and not `fixed`:
 * it has its own place after the footer, so at the end of the page it covers nothing, whatever its height.
 */
export function CompareBar({ picks, update }: { picks: readonly Pick[]; update: UpdatePicks }) {
  const id = useId();
  const [open, setOpen] = useState<"picks" | "add" | null>(null);
  const search = useNameSearch();
  const { sending, error, send } = useCompare(picks);
  const status = useRef<HTMLSpanElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const wasAdding = useRef(false);
  const count = picks.length;
  const note = pickNote(count);

  // The last pick can also go by its checkbox; the next one must not open a big bar.
  if (!count && open === "picks") setOpen(null);

  useEffect(() => {
    if (open !== "add") {
      // Closed with the focus inside: back to the button, which is gone too when there are no picks.
      if (wasAdding.current && document.activeElement === document.body) (addButton.current ?? status.current)?.focus({ preventScroll: true });
      wasAdding.current = false;
      return;
    }
    wasAdding.current = true;
    nameInput.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function change(left: readonly Pick[]) {
    if (!left.length) status.current?.focus({ preventScroll: true });
    update(() => left);
  }

  async function compare() {
    const failed = await send();
    if (failed?.wrong.length) setOpen("picks");
  }

  return (
    <div className="sticky bottom-0 z-20 mt-auto print:hidden">
      {/* Always there, so that a reader hears the first pick too. */}
      <span className="sr-only" ref={status} tabIndex={-1} role="status">{count ? `${count} бараа сонгосон. ${note}` : ""}</span>
      {(!!count || open === "add") && (
        <section className="border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgb(0_0_0/0.08)]" aria-label="Харьцуулах бараа">
          <div className="mx-auto w-full max-w-[1100px] px-4 py-2">
            {open === "add" && <AddPanel {...search} id={`${id}-add`} inputRef={nameInput} picks={picks} update={update} onClose={() => setOpen(null)} />}
            {!!count && (
              <div className={`relative -mx-1 max-h-[50dvh] overflow-y-auto overscroll-contain px-1 ${open === "picks" ? "" : "hidden lg:block"}`} id={`${id}-picks`}>
                <PickList picks={picks} wrong={error?.wrong ?? []} onRemove={(key) => change(removePick(picks, key))} onClear={() => change([])} />
              </div>
            )}
            {error && <p className="mb-2 rounded-lg bg-destructive/10 px-3 py-2 text-[13px] text-destructive" role="alert">{error.text}</p>}
            {note && <p className="pb-1.5 text-xs leading-relaxed text-muted-foreground" id={`${id}-note`}>{note}</p>}
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <button
                className="-ml-2 flex h-10 items-center gap-1 rounded-lg px-2 text-sm whitespace-nowrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
                onClick={() => setOpen(open === "picks" ? null : "picks")}
                aria-expanded={open === "picks"}
                aria-controls={`${id}-picks`}
                disabled={!count}
              >
                <b className="font-semibold tabular-nums">{count}</b> бараа
                <ChevronUp className={`size-4 text-muted-foreground transition-transform ${open === "picks" ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              <span className="hidden text-sm lg:block"><b className="font-semibold tabular-nums">{count}</b> бараа сонгосон</span>
              <div className="ml-auto flex gap-2">
                <Button className="h-10 bg-card px-2.5 max-[380px]:px-2" variant="outline" ref={addButton} onClick={() => setOpen(open === "add" ? null : "add")} aria-expanded={open === "add"} aria-controls={`${id}-add`}>
                  <Plus className="max-[380px]:hidden" aria-hidden="true" /> Нэрээр нэмэх
                </Button>
                {/* While it sends it is not `disabled`, which would drop the keyboard focus; `send` itself refuses a second tap. */}
                <Button className="relative h-10 px-3.5 max-[380px]:px-2.5" onClick={() => void compare()} disabled={count < MIN_PICKS} aria-disabled={sending || undefined} aria-describedby={note ? `${id}-note` : undefined}>
                  {/* The spinner lies over the text, so the button keeps its width. */}
                  {sending && <LoaderCircle className="absolute size-5 animate-spin" aria-hidden="true" />}
                  <span className={sending ? "opacity-0" : ""}>Харьцуулах</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
