import assert from "node:assert/strict";
import { getAvailableSlots, isoWeekday } from "../lib/booking/slots";

const schedule = { startTime: "10:00:00", endTime: "21:00:00" };
const longAgo = new Date("2026-01-01T00:00:00Z");
const DATE = "2027-01-15"; // Friday. Almaty is UTC+5, so 10:00 local = 05:00Z.

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log("ok -", name);
}

test("free day, 60 min: 10:00..20:00 every 30 min, correct UTC", () => {
  const s = getAvailableSlots({ date: DATE, durationMin: 60, schedule, busy: [], now: longAgo });
  assert.equal(s.length, 21);
  assert.equal(s[0].label, "10:00");
  assert.equal(s[0].startsAt, "2027-01-15T05:00:00.000Z");
  assert.equal(s[0].endsAt, "2027-01-15T06:00:00.000Z");
  assert.equal(s[s.length - 1].label, "20:00");
});

test("busy 10:00-11:00 blocks 10:00 and 10:30, but 11:00 stays free", () => {
  const busy = [{ startsAt: "2027-01-15T05:00:00Z", endsAt: "2027-01-15T06:00:00Z" }];
  const labels = getAvailableSlots({ date: DATE, durationMin: 60, schedule, busy, now: longAgo }).map((x) => x.label);
  assert.ok(!labels.includes("10:00"));
  assert.ok(!labels.includes("10:30"));
  assert.ok(labels.includes("11:00"));
});

test("a long service must fit before closing (90 min -> last start 19:30)", () => {
  const s = getAvailableSlots({ date: DATE, durationMin: 90, schedule, busy: [], now: longAgo });
  assert.equal(s[s.length - 1].label, "19:30");
});

test("a long service cannot start right before a busy interval", () => {
  // busy 11:00-12:00 local = 06:00Z-07:00Z; a 90 min slot at 10:00 or 10:30 would overlap it
  const busy = [{ startsAt: "2027-01-15T06:00:00Z", endsAt: "2027-01-15T07:00:00Z" }];
  const labels = getAvailableSlots({ date: DATE, durationMin: 90, schedule, busy, now: longAgo }).map((x) => x.label);
  assert.ok(!labels.includes("10:00"));
  assert.ok(!labels.includes("10:30"));
  assert.ok(!labels.includes("11:30"));
  assert.ok(labels.includes("12:00"));
});

test("day off (no schedule) -> no slots", () => {
  assert.deepEqual(getAvailableSlots({ date: DATE, durationMin: 60, schedule: null, busy: [], now: longAgo }), []);
});

test("past time and the next 30 minutes are hidden", () => {
  const now = new Date("2027-01-15T06:10:00Z"); // 11:10 local
  const s = getAvailableSlots({ date: DATE, durationMin: 60, schedule, busy: [], now });
  assert.equal(s[0].label, "12:00");
});

test("ISO weekday: Friday=5, Sunday=7, Monday=1", () => {
  assert.equal(isoWeekday("2027-01-15"), 5);
  assert.equal(isoWeekday("2027-01-17"), 7);
  assert.equal(isoWeekday("2027-01-18"), 1);
});

test("invalid input throws", () => {
  assert.throws(() => getAvailableSlots({ date: "2027-02-31", durationMin: 60, schedule, busy: [] }));
  assert.throws(() => getAvailableSlots({ date: "15.01.2027", durationMin: 60, schedule, busy: [] }));
  assert.throws(() => getAvailableSlots({ date: DATE, durationMin: 0, schedule, busy: [] }));
});

console.log(`\nAll ${passed} tests passed`);