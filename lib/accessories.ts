/**
 * Accessories are often titled after the device they fit ("Macbook Air 13.6 M2" for a screen protector).
 * The rule works on a title alone; a product address and the user's query are optional extras.
 */
const ACCESSORY_RE = /\b(?:case|cover|protector|screen|glass|film|tempered|skin|sleeve|bag|stand|strap|band|charger|cable|adapter|dock|hub|mount|holder|pencil|stylus)\b|наалт|гэр|хайрцаг|цэнэглэгч|tseneglegch|кабель|хамгаалалт|бүрээс|оосор|дагалдах/i;

const BAG_RE = /цүнх/i;
/** "+ цүнх": the bag comes with what stands before it. */
const BAG_ADDED_BEFORE_RE = /\+\s{0,3}$/;
/** "цүнхтэй" (with a bag), "цүнх бэлэг" (as a gift), "цүнх дагалдана" (comes with), "цүнх хамт" (together). */
const BAG_ADDED_AFTER_RE = /^[\s-]{0,3}(?:тэй|бэлэг|дагалд|хамт)/i;
/** Words, anywhere in the title, that say something is given along. */
const EXTRA_RE = /\+|бэлэг|бэлг|үнэгүй|дагалд|хамт/i;

const KEYBOARD_RE = /\bkeyboards?\b/i;
/** Tablets: a keyboard is sold separately. A bare "pad" or "tablet" is not enough ("keyboard with touch pad", "for phone, tablet, PC"). */
const TABLET_RE = /\b(?:ipad|matepad|mediapad|surface|galaxy\s{1,3}tab|tab\s{1,3}[a-z]?\d{1,2}|(?:xiaomi|redmi|poco|honor|huawei|oneplus|lenovo)\s{1,3}(?:pad|tab))\b/i;
/** Laptops: a keyboard is part of the device. A Surface Laptop or Surface Book is one, not a Surface tablet. */
const LAPTOP_RE = /\b(?:macbook|ideapad|thinkpad|thinkbook|vivobook|zenbook|chromebook|matebook|surface\s{1,3}(?:laptop|book))\b/i;
/** Memory or a radio in front of the keyboard describes a device: a keyboard has neither. */
const DEVICE_SPEC_RE = /(?<![\d.])(?:64|128|256|512|1024)(?![\d.])|\d{1,4}\s{0,3}(?:gb|tb|гб|тб)|\bwi[\s-]?fi\b|\bcellular\b|\blte\b/i;
/** "… with Apple Magic" right before "keyboard". The words between carry no digit, so "4th and 5th gen Magic Keyboard" does not count. */
const JOINED_BEFORE_RE = /(?:\b(?:with|and|plus|incl|including|includes|included)\b|w\/|[+&])[\s.:]{0,3}(?:[a-z]{1,15}[\s-]{1,3}){0,3}$/i;
/** "-тай" (with), "хамт" (together), "бэлэг" (gift), "дагалдана" (comes with) right after "keyboard". */
const JOINED_AFTER_RE = /^[\s-]{0,3}(?:той|тай|тэй|(?:ийн\s{1,3})?хамт|бэлэг|дагалд|included)/i;

/** "unsure": the listing may be the accessory or the device, so it is shown but never as exact. */
export type AccessoryVerdict = "yes" | "unsure" | "no";

/** What a keyboard is in this text: the thing sold, maybe the thing sold, a part of the device sold, or there with no device we know. */
function keyboardRole(text: string): "none" | "sold" | "unsure" | "included" | "alone" {
  const found = KEYBOARD_RE.exec(text);
  if (!found) return "none";
  const before = text.slice(0, found.index);
  const after = text.slice(found.index + found[0].length);
  if (DEVICE_SPEC_RE.test(before)) return "included";
  const laptopFirst = LAPTOP_RE.test(before);
  const deviceFirst = laptopFirst || TABLET_RE.test(before);
  const device = TABLET_RE.exec(after) ?? LAPTOP_RE.exec(after);
  if (deviceFirst && JOINED_BEFORE_RE.test(before)) return "included";
  if ((deviceFirst || device) && JOINED_AFTER_RE.test(after)) return "included";
  // "Magic Keyboard (US) for iPad Air" is made for the device. "Magic Keyboard + iPad Air 128GB" is a set.
  if (/^\s{1,3}for\b/i.test(after) || (device && /\bfor\b/i.test(after.slice(0, device.index)))) return "sold";
  if (laptopFirst) return "included";
  if (deviceFirst) return DEVICE_SPEC_RE.test(after) ? "included" : "unsure";
  if (!device) return "alone";
  return DEVICE_SPEC_RE.test(after) ? "included" : "sold";
}

function keyboardVerdict(text: string): AccessoryVerdict {
  const role = keyboardRole(text);
  return role === "sold" ? "yes" : role === "unsure" ? "unsure" : "no";
}

function bagVerdict(text: string): AccessoryVerdict {
  const found = BAG_RE.exec(text);
  if (!found) return "no";
  const before = text.slice(0, found.index);
  const after = text.slice(found.index + found[0].length);
  const deviceBefore = TABLET_RE.test(before) || LAPTOP_RE.test(before) || DEVICE_SPEC_RE.test(before);
  if (deviceBefore && (BAG_ADDED_BEFORE_RE.test(before) || BAG_ADDED_AFTER_RE.test(after))) return "no";
  const spec = DEVICE_SPEC_RE.test(text);
  const extra = EXTRA_RE.test(text);
  if (spec && extra) return "no";
  if (spec || (extra && (TABLET_RE.test(text) || LAPTOP_RE.test(text)))) return "unsure";
  return "yes";
}

/** The strongest answer of the word list and the two rules. `skip` switches off a rule the user's query asks about. */
function judge(title: string, url: string, skip: { keyboard?: boolean; bag?: boolean } = {}): AccessoryVerdict {
  const text = `${title} ${decodeURIComponent(url).replace(/[-_/]/g, " ")}`;
  if (ACCESSORY_RE.test(text)) return "yes";
  // The title decides about its own keyboard and bag: an address loses the "+" and the commas.
  const keyboard = skip.keyboard ? "no" : keyboardVerdict(KEYBOARD_RE.test(title) ? title : text);
  const bag = skip.bag ? "no" : bagVerdict(BAG_RE.test(title) ? title : text);
  if (keyboard === "yes" || bag === "yes") return "yes";
  return keyboard === "unsure" || bag === "unsure" ? "unsure" : "no";
}

/** Whether the title (or, if the title says nothing, the product address) is an accessory and not the device it names. */
export function accessoryVerdict(title: string, url = ""): AccessoryVerdict {
  return judge(title, url);
}

/** True unless the title is surely not an accessory. */
export function isAccessory(title: string, url = "") {
  return accessoryVerdict(title, url) !== "no";
}

/** The verdict for a search: a query that asks for an accessory itself switches its rule off. */
export function accessoryVerdictFor(query: string, title: string, url = ""): AccessoryVerdict {
  if (ACCESSORY_RE.test(query)) return "no";
  const keyboard = keyboardRole(query);
  return judge(title, url, { keyboard: keyboard === "sold" || keyboard === "unsure" || keyboard === "alone", bag: BAG_RE.test(query) });
}

/** An accessory the query did not ask for. */
export function looksLikeAccessory(query: string, title: string, url = "") {
  return accessoryVerdictFor(query, title, url) === "yes";
}
