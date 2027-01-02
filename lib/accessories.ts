/**
 * Accessories are often titled after the device they fit ("Macbook Air 13.6 M2" for a screen protector).
 * The rule works on a title alone; a product address and the user's query are optional extras.
 * Casetify makes only accessories: Gadget.mn writes it as "ctf" in the address, often with just the device's name as the title.
 */
const ACCESSORY_RE = /\b(?:case|cover|protector|screen|glass|film|tempered|skin|sleeve|bag|stand|strap|band|charger|cable|adapter|dock|docking|hub|mount|holder|pencil|stylus|housing|charging station|propellers?|casetify|ctf)\b|наалт|гэр|хайрцаг|цэнэглэгч|tseneglegch|кабель|хамгаалалт|бүрээс|оосор|дагалдах/i;

/** The shop's own brand field, for a title and an address that both say nothing. */
const ACCESSORY_BRAND_RE = /\bcasetify\b/i;

/**
 * Makers that build no phone, tablet, laptop or console: with a device's name in the title, the product is made for that device.
 * The name alone is not enough, because they also sell earbuds and speakers. Memory in the title means the device, sold with a gift.
 */
const ACCESSORY_MAKER_RE = /\b(?:uag|wiwu|hoco|coteci|byeasy)\b/i;
/** Only for a query that asks for these: in a title a pen can be part of the device ("Galaxy S24 Ultra with S Pen"). */
const ASKS_FOR_OTHER_RE = /\b(?:pen|earbuds?|earphones?|headphones?|headsets?|mouse|speakers?|power\s?bank)\b|үзэг|чихэвч|хулгана|чанга яригч/i;
const OTHER_DEVICE_RE = /\b(?:iphone|galaxy|airpods|apple watch|playstation|ps[45])\b/i;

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

function namesDevice(text: string) {
  return TABLET_RE.test(text) || LAPTOP_RE.test(text) || OTHER_DEVICE_RE.test(text);
}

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

const CONSOLE_RE = /\b(?:play\s?station(?:\s?[1-5])?|ps\s?[1-5]|xbox|nintendo\s{1,3}switch(?:\s2)?)\b/i;
/** Sold for a console. "Game console" and "тоглоомын консол" are the console itself, and "Game Pass" is a gift with one. */
const CONSOLE_GOODS_RE = /\b(?:controllers?|gamepads?|dual\s?sense|dual\s?shock|headsets?|games?(?!\s{1,3}(?:console|pass)\b))\b|удирдлага|чихэвч|тоглоом(?!ын)/i;
/** Surely the console, also next to a goods word. */
const CONSOLE_WORD_RE = /\bconsoles?\b|консол/i;
/** Enough for the console only when no goods word is there: "PS5 Game Borderlands 3 Bundle" is a game. */
const CONSOLE_SET_RE = /\bbundle\b|багц|\d\s?(?:gb|tb)\b/i;
/** Enough when no goods word is there: "PS5 Slim DualSense Controller" is a controller. */
const CONSOLE_EDITION_RE = /\b(?:slim|dis[ck]|digital(?!\s{1,3}deluxe)|blu-?\s?ray)\b/i;
/** Next to an edition word these can mean a set: "PS5 Slim + 2 games", "Slim, Extra DualSense". */
const EXTRA_RE = /[+&]|\bextra\b|нэмэлт|\b[2-4]x?\b/i;
/** Parts for a console that a console's own title can name too: "PS5 Slim with Disc Drive". */
const CONSOLE_PART_RE = /\b(?:drives?|fans?|cooler|cooling|nvme|m\.2|heat\s?sink)\b/i;
/** After the console's name: "with 2 controllers", "+ DualSense", "double controllers", "удирдлагатай". A "&" or "+" before "game" can be part of the game's name. */
const WITH_GOODS_RE = new RegExp(
  [
    /(?:\b(?:with|incl|including|included|double|two)\b|[+&]|\b[2-4]\s?x?)[\s.]{0,3}(?:[a-z\d]{1,15}[\s-]{1,3}){0,3}(?:controllers?|gamepads?|dual\s?sense|dual\s?shock|headsets?)\b/,
    /\b(?:with|incl|including|included)\b[\s.]{0,3}(?:[a-z\d]{1,15}[\s-]{1,3}){0,4}games?\b/,
    /(?:[+&]|\b[2-4]\s?(?:ширхэг|ш)?)\s{0,3}(?:[2-4]\s?(?:ширхэг|ш)?\s{0,3})?удирдлага/,
    /удирдлагатай|чихэвчтэй|тоглоомтой|(?:controllers?|gamepads?|dual\s?sense|dual\s?shock|headsets?|games?)\s?-?\s?т[оаэ]й/,
  ].map((re) => re.source).join("|"),
  "i",
);
/** Words that say nothing about what is sold. */
const PLAIN_WORDS = new Set("sony microsoft nintendo pro edition standard series x s one oled new used open box 360 black white red blue neon grey gray silver gold color model version japan eu us uk шинэ хуучин баталгаатай ашигласан хар цагаан".split(" "));

/** What a title with a console's name sells: the console, goods for it, or words we do not know ("PS5 Gran Turismo 7"). */
function consoleRole(text: string): "none" | "console" | "goods" | "unsure" {
  const named = CONSOLE_RE.exec(text);
  if (!named) return "none";
  const goods = CONSOLE_GOODS_RE.exec(text);
  const set = CONSOLE_SET_RE.test(text);
  const edition = CONSOLE_EDITION_RE.test(text);
  // Without the names, a number left over can be a count: the 4 of "PlayStation 4" and "DualShock 4" is not.
  const plain = (part: string) => part.replace(new RegExp(CONSOLE_RE, "gi"), " ").replace(/(dual\s?shock)\s?4\b/gi, "$1");
  const others = plain(text);
  if (goods) {
    if (/\bfor\b/i.test(text.slice(goods.index))) return "goods";
    const joined = goods.index > named.index && WITH_GOODS_RE.test(plain(text.slice(named.index + named[0].length)));
    if (joined || CONSOLE_WORD_RE.test(text)) return "console";
    return set || (edition && EXTRA_RE.test(others)) ? "unsure" : "goods";
  }
  if (CONSOLE_WORD_RE.test(text)) return "console";
  if (CONSOLE_PART_RE.test(text)) return "unsure";
  // A Switch game has the maker's name and the same words as a Switch set, so only PlayStation and Xbox titles are checked further.
  if (set || edition || /nintendo/i.test(named[0])) return "console";
  const rest = others.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return rest.every((word) => PLAIN_WORDS.has(word)) ? "console" : "unsure";
}

/** The strongest answer of the word list and the two rules. `skip` switches off a rule the user's query asks about. */
function judge(title: string, url: string, skip: { keyboard?: boolean; bag?: boolean; maker?: boolean; console?: boolean } = {}, brand = ""): AccessoryVerdict {
  const text = `${title} ${decodeURIComponent(url).replace(/[-_/]/g, " ")}`;
  if (ACCESSORY_RE.test(text)) return "yes";
  if (!skip.maker && ACCESSORY_MAKER_RE.test(`${text} ${brand}`) && namesDevice(title) && !DEVICE_SPEC_RE.test(title)) return "yes";
  // The title decides about its own keyboard and bag: an address loses the "+" and the commas.
  const keyboard = skip.keyboard ? "no" : keyboardVerdict(KEYBOARD_RE.test(title) ? title : text);
  const bag = skip.bag ? "no" : bagVerdict(BAG_RE.test(title) ? title : text);
  const sells = skip.console ? "none" : consoleRole(title);
  if (keyboard === "yes" || sells === "goods") return "yes";
  return keyboard === "unsure" || bag === "unsure" || sells === "unsure" ? "unsure" : "no";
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
  const role = keyboardRole(query);
  const keyboard = role === "sold" || role === "unsure" || role === "alone";
  const bag = BAG_RE.test(query);
  // A search for earbuds also wants the ones "for iPhone".
  const maker = role !== "none" || bag || ASKS_FOR_OTHER_RE.test(query) || ACCESSORY_MAKER_RE.test(query) || !namesDevice(query);
  return judge(title, url, { keyboard, bag, maker, console: consoleRole(query) !== "console" }, brand);
}

/** An accessory the query did not ask for. */
export function looksLikeAccessory(query: string, title: string, url = "") {
  return accessoryVerdictFor(query, title, url) === "yes";
}
