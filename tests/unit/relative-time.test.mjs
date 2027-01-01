import assert from "node:assert/strict";
import test from "node:test";
import { relativeTime } from "../../app/components/types.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test("the age of a report: minutes, then hours, then days", (t) => {
  const now = Date.parse("2027-01-01T10:01:00.000Z");
  t.mock.timers.enable({ apis: ["Date"], now });
  const age = (ms) => relativeTime(new Date(now - ms).toISOString());
  const cases = [
    [0, "дөнгөж сая"],
    [-5 * MINUTE, "дөнгөж сая"],
    [MINUTE, "1 минутын өмнө"],
    [59 * MINUTE, "59 минутын өмнө"],
    [HOUR, "1 цагийн өмнө"],
    [119 * MINUTE, "1 цагийн өмнө"],
    [23 * HOUR + 59 * MINUTE, "23 цагийн өмнө"],
    [DAY, "1 өдрийн өмнө"],
    [2 * DAY - MINUTE, "1 өдрийн өмнө"],
    // The live report that read "31882 минутын өмнө".
    [31_882 * MINUTE, "22 өдрийн өмнө"],
  ];
  for (const [ms, text] of cases) assert.equal(age(ms), text, `${ms / MINUTE} minutes`);
});
