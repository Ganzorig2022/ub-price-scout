import { isAccessory } from "../accessories.ts";
import { galaxySList } from "./galaxy-s.ts";
import { ipadList } from "./ipad.ts";
import { iphoneList } from "./iphone.ts";
import { macbookList } from "./macbook.ts";
import type { SpecList, SpecModel } from "./types.ts";

export type { ChipSpec, MemoryRange, SpecList, SpecModel, SpecSource } from "./types.ts";

/** A new product group is added here. */
const LISTS: readonly SpecList[] = [ipadList, iphoneList, galaxySList, macbookList];

/** No shop title is longer. A longer text is a description, which can name several models. */
const MAX_TITLE = 400;

/** The saved model a shop title means, or null when the title is not surely one model. */
export function matchModel(title: string): SpecModel | null {
  if (title.length > MAX_TITLE || isAccessory(title)) return null;
  const found = LISTS.flatMap((list) => list.match(title) ?? []);
  return found.length === 1 ? found[0] : null;
}
