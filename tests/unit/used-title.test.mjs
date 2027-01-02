import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { saysUsed } from "../../lib/used-title.ts";

test("the word used standing alone, in any case", () => {
  for (const title of ["Apple MacBook Air 13 M4 16GB 256GB Midnight Used", "iphone 16 plus 128GB /USED/", "used iPhone 13", "Used", "iPad 9 64GB (used)", "iPad 9, used, 64GB", "iPad 9 used."]) assert.equal(saysUsed(title), true, title);
});

test("a word that only holds the letters is not used", () => {
  for (const title of ["iPhone 13 unused", "Fused deposition printer", "Apple MacBook Air 13 M4 16GB 256GB Midnight New", "Focused light", "Used2 cable", "Xused", "Зused", "iPhone 13", ""]) assert.equal(saysUsed(title), false, title);
});

test("the page may hold it: it brings no title reader with it", () => {
  assert.doesNotMatch(readFileSync(new URL("../../lib/used-title.ts", import.meta.url), "utf8"), /\bimport\b|\brequire\b/);
});
