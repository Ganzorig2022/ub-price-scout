export type MatchKind = "exact" | "near";

const IMPORTANT_TOKEN = /^(?:\d{1,4}|\d{1,4}(?:gb|tb)|wifi|wi-fi|cellular|lte|5g|a\d{1,2}|m\d|pro|max|plus|ultra|mini)$/i;
const WEAK_TOKEN = /^(?:\d{1,4}|\d{1,4}(?:gb|tb)|wifi|wi-fi|cellular|lte|5g|pro|max|plus|ultra|mini|air|new|шинэ)$/i;
const MANUFACTURER_TOKEN = /^(?:apple|samsung|xiaomi|huawei|honor|lenovo|asus|acer|dell|hp|sony|nintendo|canon|nikon|dyson|lg)$/i;
const FAMILY_TOKEN = /^(?:iphone|ipad|macbook|airpods|watch|galaxy|redmi|poco|pad|tab|note|book|buds|playstation|switch)$/i;
/** A title carrying one of these that the query does not is a different variant (iPhone 15 vs 15 Pro), never "exact". */
const VARIANT_TOKEN = /^(?:pro|max|plus|ultra|mini|air|fe|lite|neo|se|edge|fold|flip|ti|super|xt)$/i;
/** A whole computer whose title merely contains the part you asked for ("Dell G15 i9 … RTX 4060") is not that part. */
const CATEGORY_TOKEN = /^(?:i[3579]|ryzen|core|notebook|laptop|ноутбук|зөөврийн|desktop|суурин|workstation|nuc|allinone)$/i;

/**
 * A memory pair as sellers write it: "12/256GB", "8+256", "8GB/256", "12 GB / 256 GB", "16 / 1 TB" (RAM, then storage).
 * The first number has at most two digits and no digit, letter or dot before it, so "128/256GB" and "13.6/256" are not pairs.
 * Spaces are counted (at most 3 in a row): an open-ended run makes the pattern slow on a long text.
 */
const MEMORY_PAIR = /(?<![a-zа-яөүё0-9.])(\d{1,2})\s{0,3}(gb)?\s{0,3}[/+]\s{0,3}(\d{1,4})\s{0,3}(gb|tb)?(?![a-zа-яөүё0-9])/g;
/** With no unit on the storage side, only these sizes make a pair. "12/25" stays a date. */
const STORAGE_GB = new Set(["32", "64", "128", "256", "512", "1024"]);
/** With no unit on the RAM side, only these sizes make a pair. "1/64" stays a toy car scale. */
const RAM_GB = new Set(["2", "3", "4", "6", "8", "12", "16", "18", "24", "32"]);

/**
 * A "+" glued to a model: "S25+", "Tab A9+", "Note 13 Pro+", "iPhone 16+". It means "Plus".
 * Not when a letter follows ("M4+Magic Keyboard") or "Gen" ("Snapdragon 8+ Gen 1").
 */
const GLUED_PLUS = /(?<![a-zа-яөүё0-9.])([a-z]{0,8}\d{1,3}[a-z]?|pro|max|fe|edge|buds)\+(?![a-zа-яөүё]|\s{0,3}gen(?![a-z]))/g;
/** Chips, memory types, standards and units: a "+" after one of these only joins the next part ("M4+16GB", "DDR5+512GB", "5G+"). */
const NOT_A_MODEL = /^(?:[mi]\d{1,2}|(?:lp)?ddr\d[a-z]?|hdr\d{1,2}|n\d{2,3}|ps\d|gen\d|wifi\d|ryzen\d|core\d|r[3579]|ip\d{1,3}|\d{1,3}[gkw])$/;
/** Brands that sell "<number> Plus" phones, next to the makers and families above. */
const PHONE_BRAND = /^(?:oneplus|realme|oppo|vivo|nokia|pixel|meizu|tecno|infinix)$/i;

type ProductText = {
  tokens: string[];
  /** Numbers written in a pair without a unit. Each one also counts as that many GB. */
  loose: Set<string>;
  /** How many different memory pairs the text lists. More than one = a title for several variants. */
  variants: number;
  /** Bare numbers outside the pairs: the candidates for a model number ("13" in "Redmi 13 12/128"). No decimals ("6.79") and no years. */
  numbers: string[];
  /** True when a pair starts with a unitless number and nothing else in the text can be the model number ("Redmi 12/128"). */
  unsure: boolean;
};

function words(text: string) {
  return text.match(/[a-zа-яөүё0-9]+/giu)?.filter((token) => token.length > 1 || /^\d+$/.test(token)) ?? [];
}

/**
 * Write a glued "+" as the word "plus". Runs before the memory pairs are read.
 * A bare number is the hard case: "iPhone 16+ 256GB" is a Plus, "Redmi 13 8+ 256GB" is 8 GB of RAM. It is a Plus only
 * right after a brand or family name, and never when a digit follows without a space ("16+256GB" is a pair).
 */
function spellPlus(lower: string) {
  return lower.replace(GLUED_PLUS, (whole: string, model: string, offset: number, text: string) => {
    if (NOT_A_MODEL.test(model)) return whole;
    if (/^\d+$/.test(model)) {
      if (/\d/.test(text[offset + whole.length] ?? "")) return whole;
      const previous = words(text.slice(Math.max(0, offset - 24), offset)).at(-1) ?? "";
      if (!FAMILY_TOKEN.test(previous) && !MANUFACTURER_TOKEN.test(previous) && !PHONE_BRAND.test(previous)) return whole;
    }
    return `${model} plus `;
  });
}

function isPair(ram: string, ramUnit: string | undefined, size: string, sizeUnit: string | undefined) {
  return Boolean(sizeUnit || STORAGE_GB.has(size)) && Boolean(ramUnit || RAM_GB.has(ram));
}

/**
 * Tokens of a product text. A pair becomes two tokens and keeps the units as written ("8/256GB" → "8", "256gb").
 * A pair number without a unit goes into `loose`: "12" in "12/128GB" can be 12 GB of RAM or the model number
 * (iPhone 12), so the comparison accepts either reading.
 */
function tokenize(value: string): ProductText {
  const loose = new Set<string>();
  const variants = new Set<string>();
  let looseRam = false;
  const normal = value
    .toLowerCase()
    .replace(/wi[\s-]?fi/g, "wifi")
    // Cyrillic units: "256гб" → "256gb", "1 тб" → "1 tb".
    .replace(/(\d\s*)([гт])б(?![a-zа-яөүё0-9])/g, (_whole, head: string, letter: string) => `${head}${letter === "г" ? "gb" : "tb"}`);
  const lower = spellPlus(normal);
  const text = lower.replace(MEMORY_PAIR, (whole, ram: string, ramUnit: string | undefined, size: string, sizeUnit: string | undefined) => {
    if (!isPair(ram, ramUnit, size, sizeUnit)) return whole;
    if (!ramUnit) loose.add(ram);
    if (!sizeUnit) loose.add(size);
    looseRam ||= !ramUnit;
    variants.add(`${ram}:${size}${sizeUnit ?? "gb"}`);
    return ` ${ram}${ramUnit ?? ""} ${size}${sizeUnit ?? ""} `;
  });
  const outside = lower.replace(MEMORY_PAIR, (whole, ram: string, ramUnit: string | undefined, size: string, sizeUnit: string | undefined) => (isPair(ram, ramUnit, size, sizeUnit) ? " " : whole));
  const named = words(outside).some((token) => /\d/.test(token) && !/^(?:\d+(?:gb|tb)|[45]g)$/.test(token));
  const numbers = words(outside.replace(/(?<!\d)\d{1,6}[.,]\d{1,6}/g, " ")).filter((token) => /^\d+$/.test(token) && !/^(?:19|20)\d\d$/.test(token));
  return { tokens: words(text), loose, variants: variants.size, numbers, unsure: looseRam && !named };
}

export function productTokens(value: string) {
  return tokenize(value).tokens;
}

/**
 * The words a title of a whole MacBook is made of, one whole token each. Any other word (a part, another maker,
 * "clone") means the title is not surely a MacBook. The last form is an Apple part number: "mw0y3", "mgn63za".
 */
const MACBOOK_WORD = /^(?:apple|macbook|air|pro|max|new|шинэ|m[1-9]|chip|чип|cpu|gpu|core|\d{1,2}c|\d{1,2}|202\d|\d{1,4}(?:gb|tb)|128|256|512|ram|ssd|inch|инч|зөөврийн|компьютер|notebook|laptop|ноутбук|space|gr[ae]y|black|silver|gold|starlight|midnight|sky|blue|early|mid|late|zp|ll|m(?=[a-z0-9]{0,3}\d)(?=[a-z0-9]{0,3}[a-z])[a-z0-9]{3,4}(?:za|zp|ll)?)$/;
/** The words of a search for a whole MacBook. "MacBook Air SSD" asks for a part. */
const MACBOOK_QUERY_WORD = /^(?:apple|macbook|air|pro|max|new|шинэ|m[1-9]|\d{1,2}|202\d|\d{1,4}(?:gb|tb)|128|256|512|inch|инч)$/;

function isMacBookSearch(tokens: string[]) {
  return tokens.includes("macbook") && tokens.every((token) => MACBOOK_QUERY_WORD.test(token));
}

/** Surely a whole MacBook Air or Pro with an M chip: only known words, and both the RAM and the storage. */
function isWholeMacBook({ tokens, loose }: ProductText) {
  const sizes = new Set([...tokens.filter((token) => /^\d{1,4}(?:gb|tb)$/.test(token)), ...[...loose].map((size) => `${size}gb`)]);
  return (
    tokens.every((token) => MACBOOK_WORD.test(token)) &&
    /^(?:air|pro)$/.test(tokens[tokens.indexOf("macbook") + 1] ?? "") &&
    tokens.includes("macbook") &&
    // "M2 SSD" is a drive slot, not a chip.
    tokens.some((token, index) => /^m[1-9]$/.test(token) && tokens[index + 1] !== "ssd") &&
    sizes.size >= 2
  );
}

export function compareProductTitle(query: string, title: string): { match: MatchKind; confidence: number } | null {
  const asked = tokenize(query);
  const offered = tokenize(title);
  const wanted = [...new Set(asked.tokens)];
  const actual = new Set(offered.tokens);
  // "8/256" in the title also offers "8gb" and "256gb"; "8/256" in the query is also met by a title's "8gb" and "256gb".
  for (const size of offered.loose) actual.add(`${size}gb`);
  for (const size of asked.loose) if (actual.has(`${size}gb`)) actual.add(size);
  if (!wanted.length) return null;
  const identity = wanted.filter((token) => !WEAK_TOKEN.test(token));
  if (!identity.length) return null;
  const identityHit = identity.filter((token) => actual.has(token)).length;
  if (!identityHit) return null;
  const wantedManufacturers = identity.filter((token) => MANUFACTURER_TOKEN.test(token));
  const actualManufacturers = [...actual].filter((token) => MANUFACTURER_TOKEN.test(token));
  if (wantedManufacturers.length && actualManufacturers.length && !wantedManufacturers.some((token) => actual.has(token))) return null;
  const requestedFamilies = identity.filter((token) => FAMILY_TOKEN.test(token));
  if (requestedFamilies.some((token) => !actual.has(token))) return null;
  const familyIdentity = identity.filter((token) => !MANUFACTURER_TOKEN.test(token));
  const familyIdentityHit = familyIdentity.filter((token) => actual.has(token)).length;
  const hit = wanted.filter((token) => actual.has(token)).length;
  const ratio = hit / wanted.length;
  const important = wanted.filter((token) => IMPORTANT_TOKEN.test(token));
  const importantHit = important.filter((token) => actual.has(token)).length;
  const exactIdentity = familyIdentity.length ? familyIdentityHit === familyIdentity.length : identityHit === identity.length;
  const wantedSet = new Set(wanted);
  const extraVariant = [...actual].some((token) => VARIANT_TOKEN.test(token) && !wantedSet.has(token));
  // For a MacBook search, "core" and the shop's word for a laptop say nothing new about a whole MacBook.
  const sameComputer = isMacBookSearch(asked.tokens) && isWholeMacBook(offered);
  const extraCategory = !sameComputer && !wanted.some((token) => CATEGORY_TOKEN.test(token)) && [...actual].some((token) => CATEGORY_TOKEN.test(token));
  // One loose number in the title cannot be the model number and the RAM at once ("Redmi Note 12 12GB" vs "Redmi Note 12/256").
  const usedTwice = [...offered.loose].some((size) => wantedSet.has(size) && wantedSet.has(`${size}gb`) && !offered.tokens.includes(`${size}gb`) && offered.tokens.filter((token) => token === size).length < 2);
  // A query that names a number twice ("Pixel 8 8/128": model 8 and 8 GB) needs a title with both: that model number and that RAM.
  const askedTwice = [...asked.loose].some((size) => asked.numbers.includes(size) && !(offered.numbers.includes(size) && (offered.loose.has(size) || offered.tokens.includes(`${size}gb`))));
  // "Redmi 12/128" can mean the Redmi 12, so a title with its own model number ("Redmi 13 12GB 128GB") is not surely it.
  const otherModel = asked.unsure && offered.numbers.some((token) => !wantedSet.has(token));
  const exact = ratio >= 0.72 && importantHit === important.length && exactIdentity && !extraVariant && !extraCategory && offered.variants < 2 && !usedTwice && !askedTwice && !otherModel;
  if (!exact && ratio < 0.42) return null;
  return { match: exact ? "exact" : "near", confidence: Math.round(Math.min(0.98, ratio * 0.86 + (exact ? 0.1 : 0)) * 100) };
}
