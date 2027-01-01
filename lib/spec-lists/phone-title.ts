import type { SpecModel } from "./types.ts";

/*
 * Reading a phone title. The list's own pattern finds one name; then the rest of the title is read from left to right, piece
 * by piece. Every piece must be something known, and what it says must be true of the model. The first unknown piece (a second
 * model, a part, a count, "%", "+") gives null. Every run in a pattern is counted: nothing here is open-ended.
 */

/** Colours as Apple and Samsung name them (Wikipedia, read 2027-01-01), and the plain words shops use. */
const COLOURS = `
  black, white, silver, gold, graphite, blue, green, red, purple, pink, yellow, orange, gray, grey, violet, brown, navy, lavender, cream, mint, lime,
  titanium, midnight, starlight, space, sky, sierra, alpine, pacific, natural, desert, ultramarine, teal, sage, cosmic, glacier, burgundy,
  product red, deep purple, deep blue, mist blue, light blue, light gold, soft pink, cloud white, star white, night sky,
  phantom, olive, indigo, tangerine, onyx, marble, amber, cobalt, jade, sapphire, sandstone, icy, shadow, coral, blueberry, pistachio,
  jetblack, icyblue, silverblue, whitesilver, jadegreen, pinkgold,
  хар, цагаан, саарал, мөнгөлөг, мөнгөн, алтлаг, алтан, ягаан, цэнхэр, хөх, ногоон, шар, улаан, нил, сансрын`;
/**
 * Never add a word for a part, a repair, an accessory, a copy, a count or a time. "RAM" is not here: a number must stand next to it.
 */
const COMMON = `
  new, brand new, like new, used, sealed, refurbished, unlocked, шинэ, хуучин, баталгаатай, 5g, smartphone, phone, смартфон, утас, гар утас,
  sim, esim, e-sim, e sim, dual sim, dual esim, 2 sim, nano sim, sim+esim, sim + esim`;

const END = String.raw`(?![\p{L}\p{N}])`;
const sticky = (source: string) => new RegExp(source, "uy");
const MONEY = String.raw`(?:₮|\$|төгрөг|төг|mnt|usd)`;

const known = `${COLOURS},${COMMON}`.split(",").map((word) => word.trim().replace("+", "\\+"));
const WORD_RE = sticky(`(?:${known.sort((a, b) => b.length - a.length).join("|")})${END}`);
const SEPARATOR_RE = sticky("[ ,./|;:•·!*_-]{1,400}");
/** "1,250,000₮", "1 250 000", "650 000", "650000", "1.2 сая", "650k". In "128 650 000" the 128 is the storage. No "m": "1m" is also a cable. */
const PRICE_RE = sticky(
  String.raw`(?:(?:\d{1,2}([.,])\d{3}\1\d{3}|\d \d{3} \d{3}|\d{3}[., ]\d00(?! \d{3})|\d{6,8})(?: ?${MONEY})?|\d{1,4}(?:[.,]\d{1,3})? ?(?:${MONEY}|[kк]|сая|мянган?|мян))${END}`,
);
/** The RAM of "12/256GB", "12+128GB", "8GB/256". The storage after it is read next. */
const PAIR_RE = sticky(String.raw`(\d{1,2}) ?(?:gb)? ?[+/] ?(?=(?:64|128|256|512|1024|[12] ?tb)(?!\d))`);
const MEMORY_RE = sticky(String.raw`(?:(?:ram|rom):? ?)?(?:(\d{1,4}) ?(gb|tb)|(64|128|256|512|1024)g?)(?: ?(?:ram|rom))?${END}(?: ?\+(?= ?\d))?`);
const SIZE_RE = sticky(String.raw`(\d[.,]\d)(?: ?-?(?:inch|инч)|")?${END}`);
const WARRANTY_RE = sticky(String.raw`\d{1,2} ?(?:жил|сар)(?:ийн|ын)? баталгаа(?:тай)?${END}`);

/** Cyrillic spellings. Runs of letters are looked up whole, so a part of another word never changes. */
const LATIN: Record<string, string> = {
  айфон: "iphone", самсунг: "samsung", самсүнг: "samsung", галакси: "galaxy", гэлакси: "galaxy",
  про: "pro", макс: "max", промакс: "pro max", плас: "plus", плюс: "plus", мини: "mini", ультра: "ultra", эйр: "air", гб: "gb", тб: "tb",
};

function normalize(title: string) {
  return title
    .replace(/[“”″„]|''|’’/g, '"')
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‐-―−]/g, "-")
    .replace(/[\s()[\]]+/g, " ")
    .replace(/[а-яёөү]+/g, (word) => LATIN[word] ?? word)
    // The Cyrillic letter that looks like the "S" of "S25".
    .replace(/(?<![\p{L}\p{N}])с(?= ?\d\d)/gu, "s");
}

const gigabytes = (size: string) => parseFloat(size) * (size.endsWith("TB") ? 1024 : 1);

/** RAM and storage sizes never overlap in these lists, so one check serves both. */
const soldWith = ({ ram, storageSizes = [] }: SpecModel, size: number) =>
  [...storageSizes, ...(ram ? [ram.min, ram.max] : [])].some((text) => gigabytes(text) === size);

type Piece = [pattern: RegExp, fits?: (model: SpecModel, found: RegExpExecArray) => boolean];
const PIECES: readonly Piece[] = [
  [SEPARATOR_RE],
  [PRICE_RE],
  [PAIR_RE, (model, [, ram]) => soldWith(model, Number(ram))],
  [MEMORY_RE, (model, [, size, unit, bare]) => soldWith(model, bare ? Number(bare) : Number(size) * (unit === "tb" ? 1024 : 1))],
  [SIZE_RE, (model, [, size]) => model.screen === `${size.replace(",", ".")}"`],
  [WARRANTY_RE],
  [WORD_RE],
];

/** True when every piece of the text is known and true of the model. */
function explained(text: string, model: SpecModel) {
  let at = 0;
  while (at < text.length) {
    let end = 0;
    for (const [pattern, fits] of PIECES) {
      pattern.lastIndex = at;
      const found = pattern.exec(text);
      if (!found) continue;
      if (fits && !fits(model, found)) return false;
      end = pattern.lastIndex;
      break;
    }
    if (!end) return false;
    at = end;
  }
  return true;
}

/** Takes the model's own chip out. A bare "A15" stays, and gives null: it is also a Galaxy phone. */
function withoutChip(text: string, { chips = [] }: SpecModel) {
  return chips
    .map(({ value }) => value.toLowerCase())
    .flatMap((chip) => [`${chip} bionic`, `${chip} chip`, ...(chip.includes(" ") ? [chip] : [])])
    .reduce((rest, chip) => rest.replace(chip, " "), text);
}

/** The model whose name is in the title, when the rest of the title is fully understood. `idOf` makes the id from the name found. */
export function matchPhone(models: readonly SpecModel[], name: RegExp, idOf: (groups: Record<string, string | undefined>) => string | null, title: string) {
  const text = normalize(title);
  const found = name.exec(text);
  const id = found && idOf(found.groups ?? {});
  const model = id && models.find((entry) => entry.id === id);
  if (!model) return null;
  const rest = [text.slice(0, found.index), text.slice(found.index + found[0].length)];
  return rest.every((part) => explained(withoutChip(part, model), model)) ? model : null;
}
