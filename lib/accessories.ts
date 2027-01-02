/**
 * Accessories are often titled after the device they fit ("Macbook Air 13.6 M2" for a screen protector).
 * The rule works on a title alone; a product address and the user's query are optional extras.
 * Casetify makes only accessories: Gadget.mn writes it as "ctf" in the address, often with just the device's name as the title.
 */
const ACCESSORY_RE = /\b(?:case|cover|protector|screen|glass|film|tempered|skin|sleeve|bag|stand|strap|band|charger|cable|adapter|dock|hub|mount|holder|pencil|stylus|casetify|ctf)\b|наалт|гэр|хайрцаг|цэнэглэгч|tseneglegch|кабель|хамгаалалт|бүрээс|оосор|дагалдах/i;

/** The shop's own brand field, for a title and an address that both say nothing. */
const ACCESSORY_BRAND_RE = /\bcasetify\b/i;

const BAG_RE = /цүнх/i;
/**
 * The only wordings that surely mean "the product, with a bag": "цүнхтэй", " + цүнх", "цүнх дагалдана".
 * The "+" needs a space before it: in "Tab S9+ цүнх" it belongs to the tablet's name.
 */
const BAG_INCLUDED_RE = /цүнхтэй|\s\+\s{0,3}цүнх|цүнх\s{1,3}дагалд(?!ах)/i;

const KEYBOARD_RE = /\bkeyboards?\b/i;
/** Tablets: a keyboard is sold separately. A bare "pad" or "tablet" is not enough ("keyboard with touch pad", "for phone, tablet, PC"). */
const TABLET_RE = /\b(?:ipad|matepad|mediapad|surface|galaxy\s{1,3}tab|tab\s{1,3}[a-z]?\d{1,2}|(?:xiaomi|redmi|poco|honor|huawei|oneplus|lenovo)\s{1,3}(?:pad|tab))\b/i;
/** Laptops: a keyboard is part of the device. A Surface Laptop or Surface Book is one, not a Surface tablet. */
const LAPTOP_RE = /\b(?:macbook|ideapad|thinkpad|thinkbook|vivobook|zenbook|chromebook|matebook|surface\s{1,3}(?:laptop|book))\b/i;
/** Memory describes a device: a keyboard has none. */
const DEVICE_SPEC_RE = /(?<![\d.])(?:64|128|256|512|1024)(?![\d.])|\d{1,4}\s{0,3}(?:gb|tb|гб|тб)/i;
/**
 * "… with Apple Magic" right before "keyboard". The words between carry no digit, so "4th and 5th gen Magic Keyboard" does not count.
 * A "+" joins only with a space before it or a letter right after it: "Tab S9+ Keyboard" is a keyboard for the S9+.
 */
const JOINED_BEFORE_RE = /(?:\b(?:with|incl|including|includes|included)\b|w\/|\s\+(?!\s{0,3}cellular)|\+(?=[a-z]))[\s.:]{0,3}(?:[a-z]{1,15}[\s-]{1,3}){0,3}$/i;
/** Between a keyboard and the device after it: maybe a set ("Magic Keyboard + iPad Air 11 M2"). */
const MAYBE_SET_RE = /[+&]|\bwith\b/i;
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
  if (DEVICE_SPEC_RE.test(after)) return "included";
  return MAYBE_SET_RE.test(after.slice(0, device.index)) || /хамт/i.test(after) ? "unsure" : "sold";
}

function keyboardVerdict(text: string): AccessoryVerdict {
  const role = keyboardRole(text);
  return role === "sold" ? "yes" : role === "unsure" ? "unsure" : "no";
}

/** A bag for the product and a product with a gift bag are written almost the same, so most titles with a bag are unsure. */
function bagVerdict(text: string): AccessoryVerdict {
  return !BAG_RE.test(text) || BAG_INCLUDED_RE.test(text) ? "no" : "unsure";
}

/** The strongest answer of the word list and the two rules. `skip` switches off a rule the user's query asks about. */
function judge(title: string, url: string, skip: { keyboard?: boolean; bag?: boolean } = {}): AccessoryVerdict {
  const text = `${title} ${decodeURIComponent(url).replace(/[-_/]/g, " ")}`;
  if (ACCESSORY_RE.test(text)) return "yes";
  // The title decides about its own keyboard and bag: an address loses the "+" and the commas.
  const keyboard = skip.keyboard ? "no" : keyboardVerdict(KEYBOARD_RE.test(title) ? title : text);
  const bag = skip.bag ? "no" : bagVerdict(BAG_RE.test(title) ? title : text);
  if (keyboard === "yes") return "yes";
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
export function accessoryVerdictFor(query: string, title: string, url = "", brand = ""): AccessoryVerdict {
  if (ACCESSORY_RE.test(query)) return "no";
  if (ACCESSORY_BRAND_RE.test(brand)) return "yes";
  const keyboard = keyboardRole(query);
  return judge(title, url, { keyboard: keyboard === "sold" || keyboard === "unsure" || keyboard === "alone", bag: BAG_RE.test(query) });
}

/** An accessory the query did not ask for. */
export function looksLikeAccessory(query: string, title: string, url = "") {
  return accessoryVerdictFor(query, title, url) === "yes";
}
