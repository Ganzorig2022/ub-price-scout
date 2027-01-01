"use client";

import { useSyncExternalStore } from "react";
import { createPickStore } from "../../lib/compare-picks";

const store = createPickStore(() => window.sessionStorage);

/** The picks of this tab. The server and the first client render see none, so a stored pick cannot break hydration. */
export const useComparePicks = () => [useSyncExternalStore(store.subscribe, store.get, store.getOnServer), store.update] as const;

export type UpdatePicks = typeof store.update;
