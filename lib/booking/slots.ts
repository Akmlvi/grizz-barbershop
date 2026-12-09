import { TZDate } from "@date-fns/tz";

export const SHOP_TIME_ZONE = "Asia/Almaty";
export const SLOT_STEP_MIN = 30;
export const MIN_LEAD_MIN = 30;

export interface DaySchedule {
  startTime: string; // "HH:MM" or "HH:MM:SS", shop local time
  endTime: string;
}

export interface BusyInterval {
  startsAt: string; // ISO timestamp
  endsAt: string;
}

export interface Slot {
  startsAt: string; // ISO timestamp in UTC
  endsAt: string;
  label: string; // "HH:mm" in shop local time
}

interface Ymd {
  y: number;
  mo: number;
  d: number;
}

function parseDate(date: string): Ymd {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  const ymd = { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
  const check = new TZDate(ymd.y, ymd.mo - 1, ymd.d, 12, 0, 0, 0, SHOP_TIME_ZONE);
  if (check.getMonth() !== ymd.mo - 1 || check.getDate() !== ymd.d) {
    throw new Error(`Invalid date: ${date}`);
  }
  return ymd;
}

function parseTime(time: string): number {
  const m = /^(\d{2}):(\d{2})/.exec(time);
  if (!m) throw new Error(`Invalid time: ${time}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// Milliseconds since epoch for a local shop time on the given date.
function localToMs(ymd: Ymd, minutesFromMidnight: number): number {
  const h = Math.floor(minutesFromMidnight / 60);
  const min = minutesFromMidnight % 60;
  return new TZDate(ymd.y, ymd.mo - 1, ymd.d, h, min, 0, 0, SHOP_TIME_ZONE).getTime();
}

// ISO weekday of a shop-local date: 1 = Monday ... 7 = Sunday.
export function isoWeekday(date: string): number {
  const { y, mo, d } = parseDate(date);
  const day = new TZDate(y, mo - 1, d, 12, 0, 0, 0, SHOP_TIME_ZONE).getDay();
  return day === 0 ? 7 : day;
}

export interface SlotOptions {
  date: string; // "YYYY-MM-DD", shop local date
  durationMin: number;
  schedule: DaySchedule | null; // null = day off
  busy: BusyInterval[];
  now?: Date;
}

export function getAvailableSlots(opts: SlotOptions): Slot[] {
  const { date, durationMin, schedule, busy, now = new Date() } = opts;

  if (!Number.isInteger(durationMin) || durationMin <= 0) {
    throw new Error(`Invalid duration: ${durationMin}`);
  }

  const ymd = parseDate(date);
  if (!schedule) return [];

  const open = parseTime(schedule.startTime);
  const close = parseTime(schedule.endTime);
  const earliest = now.getTime() + MIN_LEAD_MIN * 60_000;
  const busyMs = busy.map((b) => ({
    start: Date.parse(b.startsAt),
    end: Date.parse(b.endsAt),
  }));

  const slots: Slot[] = [];
  for (let m = open; m + durationMin <= close; m += SLOT_STEP_MIN) {
    const start = localToMs(ymd, m);
    const end = start + durationMin * 60_000;

    if (start < earliest) continue;
    // Half-open intervals: a slot starting exactly when another ends is free.
    if (busyMs.some((b) => start < b.end && end > b.start)) continue;

    slots.push({
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      label: `${pad(Math.floor(m / 60))}:${pad(m % 60)}`,
    });
  }
  return slots;
}