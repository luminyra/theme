import assert from "node:assert/strict";
import { test } from "node:test";

import { fromDay, toDay, writeDay, writeDays, readTime } from "../src/lib/days.ts";

test("a day keeps its date whatever the time zone", () => {
  for (const day of ["2026-01-01", "2026-03-08", "2026-12-31", "2028-02-29"]) assert.equal(toDay(fromDay(day)), day);
  assert.equal(toDay(new Date(2026, 11, 23, 23, 59)), "2026-12-23");
});

test("a day is written in the language of the console", () => {
  assert.equal(writeDay("2026-12-01", "en-US"), "Dec 1, 2026");
  assert.equal(writeDay("2026-12-01", "zh-CN"), "2026年12月1日");
});

test("a range names its year only when it is not this one", () => {
  assert.equal(writeDays("2026-12-01", "2026-12-20", "en-US", "2026-12-23"), "Dec 1 – Dec 20");
  assert.equal(writeDays("2026-12-20", "2027-01-03", "en-US", "2027-01-05"), "Dec 20, 2026 – Jan 3, 2027");
  assert.equal(writeDays("2026-12-20", "2026-12-20", "zh-CN", "2026-12-23"), "12月20日");
});

test("a time is read as it is typed", () => {
  for (const [typed, time] of [["9:30", "09:30"], ["0930", "09:30"], ["23：59", "23:59"], [" 0:00 ", "00:00"], ["24:00"], ["12:60"], ["9:3"], [""]]) assert.equal(readTime(typed), time, typed);
});
