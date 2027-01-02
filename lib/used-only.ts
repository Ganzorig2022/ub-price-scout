// A saved report of any age is opened again by its link, so nothing here trusts its shape.
// Only the used-title rule may be imported: the page's JavaScript holds this file.
import type { Listing, SourceResult } from "./sources/types.ts";
import { saysUsed } from "./used-title.ts";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The shops of a report that have what the list of shops reads. */
export const readSources = (sources: unknown): SourceResult[] => list(sources).filter((source): source is SourceResult => isRecord(source) && Array.isArray(source.listings));

const usedOnSale = (raw: unknown): raw is Listing => isRecord(raw) && typeof raw.title === "string" && saysUsed(raw.title) && raw.stock !== "out_of_stock";
const offerKey = ({ seller, url, price }: Listing) => JSON.stringify([seller, url, price]);

/**
 * True when no new offer counts, and a used one that is on sale is among the similar ones.
 * There every used offer is "near", and so is a used accessory or another model. Only `sources` still has what the
 * shop's search called it.
 */
export function onlyUsedOnSale(report: unknown): boolean {
  if (!isRecord(report) || !Array.isArray(report.exact) || report.exact.length) return false;
  const found = readSources(report.sources).flatMap((source) => list(source.listings));
  const called = new Set(found.filter(usedOnSale).filter((listing) => listing.match === "exact").map(offerKey));
  return list(report.near).some((raw) => usedOnSale(raw) && raw.match === "near" && called.has(offerKey(raw)));
}
