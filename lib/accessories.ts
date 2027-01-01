/**
 * Accessories are often titled after the device they fit ("Macbook Air 13.6 M2" for a screen protector).
 * The rule works on a title alone; a product address and the user's query are optional extras.
 */
const ACCESSORY_RE = /\b(?:case|cover|protector|screen|glass|film|tempered|skin|sleeve|bag|stand|strap|band|charger|cable|adapter|dock|hub|mount|holder|pencil|stylus)\b|наалт|гэр|хайрцаг|цэнэглэгч|tseneglegch|кабель|хамгаалалт|бүрээс|оосор|дагалдах/i;

/** "цүнх" = bag. Not one that comes with the device: "+ цүнх", "цүнхтэй" (with a bag), "цүнх бэлэг" (a bag as a gift). */
const BAG_RE = /(?<!\+\s{0,3})цүнх(?![\s-]{0,3}(?:тэй|бэлэг))/i;

const KEYBOARD_RE = /\bkeyboards?\b/i;
/** Tablets: a keyboard is sold separately. A bare "pad" or "tablet" is not enough ("keyboard with touch pad", "for phone, tablet, PC"). */
const TABLET_RE = /\b(?:ipad|matepad|mediapad|surface|galaxy\s{1,3}tab|tab\s{1,3}[a-z]?\d{1,2}|(?:xiaomi|redmi|poco|honor|huawei|oneplus|lenovo)\s{1,3}(?:pad|tab))\b/i;
/** Laptops: a keyboard is part of the device. */
const LAPTOP_RE = /\b(?:macbook|ideapad|thinkpad|thinkbook|vivobook|zenbook|chromebook|matebook)\b/i;
/** Memory or a radio in front of the keyboard describes a device: a keyboard has neither. */
const DEVICE_SPEC_RE = /(?<![\d.])(?:64|128|256|512|1024)(?![\d.])|\d{1,4}\s{0,3}(?:gb|tb|гб|тб)|\bwi[\s-]?fi\b|\bcellular\b|\blte\b/i;
/** "… with Apple Magic" right before "keyboard". The words between carry no digit, so "4th and 5th gen Magic Keyboard" does not count. */
const JOINED_BEFORE_RE = /(?:\b(?:with|and|plus|incl|including|includes|included)\b|w\/|[+&])[\s.:]{0,3}(?:[a-z]{1,15}[\s-]{1,3}){0,3}$/i;
/** "-тай" (with), "хамт" (together), "бэлэг" (gift) right after "keyboard". */
const JOINED_AFTER_RE = /^[\s-]{0,3}(?:той|тай|тэй|(?:ийн\s{1,3})?хамт|бэлэг|included)/i;

/** What a keyboard is in this text: the thing sold, a part of the device sold, or there with no device we know. */
function keyboardRole(text: string): "none" | "sold" | "included" | "alone" {
  const found = KEYBOARD_RE.exec(text);
  if (!found) return "none";
  const before = text.slice(0, found.index);
  const after = text.slice(found.index + found[0].length);
  const tabletFirst = TABLET_RE.test(before);
  const deviceFirst = tabletFirst || LAPTOP_RE.test(before);
  if (DEVICE_SPEC_RE.test(before)) return "included";
  if (deviceFirst && (JOINED_BEFORE_RE.test(before) || JOINED_AFTER_RE.test(after))) return "included";
  if (/^\s{1,3}for\b/i.test(after)) return "sold";
  if (deviceFirst) return tabletFirst ? "sold" : "included";
  const device = TABLET_RE.exec(after) ?? LAPTOP_RE.exec(after);
  if (!device) return "alone";
  // "Magic Keyboard + iPad Air 128GB" is a set. "Magic Keyboard (US) for iPad Air 128GB" is not.
  const madeFor = /\bfor\b/i.test(after.slice(0, device.index));
  return !madeFor && DEVICE_SPEC_RE.test(after) ? "included" : "sold";
}

/** True when the title (or, if the title says nothing, the product address) is an accessory and not the device it names. */
export function isAccessory(title: string, url = "") {
  const text = `${title} ${decodeURIComponent(url).replace(/[-_/]/g, " ")}`;
  if (ACCESSORY_RE.test(text) || BAG_RE.test(text)) return true;
  // The title decides about its own keyboard: an address loses the "+" and the commas.
  return keyboardRole(KEYBOARD_RE.test(title) ? title : text) === "sold";
}

function asksForAccessory(query: string) {
  const keyboard = keyboardRole(query);
  return ACCESSORY_RE.test(query) || BAG_RE.test(query) || keyboard === "sold" || keyboard === "alone";
}

/** An accessory the query did not ask for. */
export function looksLikeAccessory(query: string, title: string, url = "") {
  return !asksForAccessory(query) && isAccessory(title, url);
}
