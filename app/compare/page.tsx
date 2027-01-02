"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { readCompare, type ViewProduct } from "../../lib/compare-view";
import { CompareTable } from "../components/compare-table";
import { linkButton, surface } from "../components/styles";
import { TopBar } from "../components/top-bar";

type Loaded = { status: "ready"; id: string; products: ViewProduct[] } | { status: "missing" } | { status: "failed" };

const TIMEOUT_MS = 15_000;

async function loadCompare(): Promise<Loaded> {
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) return { status: "missing" };
  try {
    const response = await fetch(`/api/compare?id=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 400 || response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "failed" };
    const products = readCompare(await response.json());
    return products ? { status: "ready", id, products } : { status: "missing" };
  } catch {
    // No network, too slow, or an answer that is not ours (a Wi-Fi login page).
    return { status: "failed" };
  }
}

function ShareButton({ id, count }: { id: string; count: number }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function share() {
    setFailed(false);
    const url = `${window.location.origin}/compare?id=${encodeURIComponent(id)}`;
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: `${count} барааны харьцуулалт`, url }); return; }
      catch (reason) {
        // AbortError: the person closed the share sheet. InvalidStateError: it is still open from the first tap.
        if (reason instanceof Error && ["AbortError", "InvalidStateError"].includes(reason.name)) return;
      }
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { setFailed(true); }
  }

  return (
    <div className="shrink-0 print:hidden">
      <Button className="h-10 bg-card px-3" variant="outline" onClick={share}>
        <Share2 aria-hidden="true" />
        <span aria-live="polite">{copied ? "Холбоос хууллаа ✓" : "Харьцуулалт хуваалцах"}</span>
      </Button>
      {failed && <p className="mt-2 text-[13px] text-warm" role="alert">Хуваалцахын тулд хөтчийн хаягийг хуулна уу.</p>}
    </div>
  );
}

const Message = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
  <Card className={`${surface} mx-auto max-w-[560px] items-start px-4 py-6 sm:px-6`}>
    <h1 className="text-xl font-semibold">{title}</h1>
    <p className="mt-2 mb-5 text-sm leading-relaxed text-muted-foreground">{text}</p>
    {children}
  </Card>
);

export default function ComparePage() {
  const [state, setState] = useState<Loaded | { status: "loading" }>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void loadCompare().then((loaded) => { if (current) setState(loaded); });
    return () => { current = false; };
  }, [attempt]);

  return (
    <main className="min-h-screen">
      <TopBar hasReport={state.status === "ready"} onReset={() => window.location.assign("/")} />
      <section className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:py-10 print:pb-0">
        {state.status === "loading" && (
          <div className="flex flex-col items-center py-16 text-center" role="status">
            <LoaderCircle className="size-8 animate-spin text-primary" aria-hidden="true" />
            <p className="mt-4 text-base font-medium">Харьцуулалтыг нээж байна…</p>
          </div>
        )}
        {state.status === "missing" && (
          <Message title="Харьцуулалт олдсонгүй" text="Холбоос дутуу эсвэл буруу байж магадгүй. Холбоосоо шалгах эсвэл бараагаа хайж шинэ харьцуулалт хийнэ үү.">
            <Link className={`${linkButton} h-10`} href="/">Бараа хайх</Link>
          </Message>
        )}
        {state.status === "failed" && (
          <Message title="Харьцуулалтыг нээж чадсангүй" text="Сүлжээ тасарсан эсвэл үйлчилгээ түр ажиллахгүй байна. Интернэтээ шалгаад дахин оролдоно уу.">
            <Button className="h-10 px-4" onClick={() => { setState({ status: "loading" }); setAttempt((value) => value + 1); }}>Дахин оролдох</Button>
          </Message>
        )}
        {state.status === "ready" && (
          <>
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
              <div className="min-w-0">
                <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-balance sm:text-[34px]">{state.products.length} барааны харьцуулалт</h1>
                <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
                  Үнэ, үлдэгдэл нь доор бичсэн шалгасан үеийнх бөгөөд одоо өөрчлөгдсөн байж магадгүй. Худалдан авахаас өмнө дэлгүүрээс лавлаарай.
                </p>
              </div>
              <ShareButton id={state.id} count={state.products.length} />
            </header>
            <div className="mt-5"><CompareTable products={state.products} /></div>
          </>
        )}
      </section>
    </main>
  );
}
