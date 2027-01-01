/**
 * A saved list of models with their specs. Values are written in the one form the whole site uses:
 * screen `10.9"`, memory `8 GB` / `1 TB` / `512 MB`, chip `M3`. A spec nobody could confirm is left out.
 */
export type SpecSource = { url: string; /** The day the page was opened, YYYY-MM-DD. */ checkedAt: string };

/** `min` and `max` are the same when the model has one size only. */
export type MemoryRange = { min: string; max: string };

/** `region` only when a model is sold with a different chip per region. */
export type ChipSpec = { value: string; region?: string };

export type SpecModel = {
  /** Unique over all lists. Saved in compare links, so it never changes. */
  id: string;
  name: string;
  /** The real diagonal. */
  screen?: string;
  /** The size in the maker's own name: a 10.9" iPad Air M3 is sold as "11-inch". */
  marketed?: string;
  chips?: readonly ChipSpec[];
  ram?: MemoryRange;
  /** Only when the RAM depends on the storage, and only from a page that says so. */
  ramByStorage?: { rules: readonly { storage: readonly string[]; ram: string }[]; source: SpecSource };
  storage?: MemoryRange;
  /** Every size the model was sold with, smallest first. `storage` is its first and last. */
  storageSizes?: readonly string[];
};

/** One product group. `match` gives the one model a title surely means, or null. Accessories never reach it. */
export type SpecList<Model extends SpecModel = SpecModel> = {
  group: string;
  models: readonly Model[];
  match: (title: string) => Model | null;
};
