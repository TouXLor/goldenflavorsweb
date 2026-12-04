export interface ScheduleItem {
  date: string; // "2026-11-05"
  hours: string;
  location: string;
  status: string;
}

export type FindUsState = "open-today" | "closed-today" | "no-schedule";

export interface ActiveStopResult {
  item: ScheduleItem;
  isToday: boolean;
  label: string;
}

interface RawItem {
  Date: string;
  Hours: string;
  Location: string;
  Status: string;
}

const SCHEDULE_URL = import.meta.env.VITE_SCHEDULE_URL as string;

// One shared request, so multiple components (FindUs + the schedule
// section in Step 4) don't each hit the API.
let cache: Promise<ScheduleItem[]> | null = null;

export function fetchSchedule(): Promise<ScheduleItem[]> {
  if (!cache) {
    cache = fetch(SCHEDULE_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { schedule: RawItem[] }) =>
        data.schedule
          // Normalize every date to "YYYY-MM-DD" and drop rows whose
          // date can't be read, so "Invalid Date" never reaches the UI.
          .flatMap((r): ScheduleItem[] => {
            const date = normalizeDateKey(r.Date);
            if (!date) return [];
            return [
              {
                date,
                hours: r.Hours ?? "",
                location: r.Location ?? "",
                status: r.Status ?? "",
              },
            ];
          })
          .sort((a, b) => a.date.localeCompare(b.date)),
      )
      .catch((err) => {
        cache = null; // allow a retry on the next mount
        throw err;
      });
  }
  return cache;
}

// Use Chicago calendar dates regardless of the visitor's timezone.
export function todayKey(d = new Date(), timeZone = "America/Chicago"): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

// Accepts "2026-12-14", "12/14/2026", or a full ISO timestamp
// ("2026-12-14T06:00:00.000Z") and returns "2026-12-14", or null if the
// value isn't a real date. Never uses new Date("YYYY-MM-DD"), which is
// parsed as UTC and can shift the day back by one in Chicago.
export function normalizeDateKey(value: string): string | null {
  const s = String(value ?? "").trim();
  if (!s) return null;

  // Full timestamp (e.g. a Date serialized by Apps Script): take the
  // Chicago calendar day of that moment.
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const parsed = new Date(s);
    return Number.isNaN(parsed.getTime()) ? null : todayKey(parsed);
  }

  let y: number, m: number, d: number;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else if (us) {
    m = Number(us[1]);
    d = Number(us[2]);
    y = Number(us[3]);
  } else {
    return null;
  }

  // Reject impossible dates like 2/31
  const check = new Date(y, m - 1, d);
  if (
    check.getFullYear() !== y ||
    check.getMonth() !== m - 1 ||
    check.getDate() !== d
  ) {
    return null;
  }

  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// "2026-11-05" -> a Date at local midnight
export function parseLocalDate(key: string): Date {
  const normalized = normalizeDateKey(key) ?? key;
  const [y, m, d] = normalized.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDay(key: string): string {
  return parseLocalDate(key).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export const isClosed = (item: ScheduleItem) =>
  /\b(closed|cancelled|canceled)\b/i.test(item.status);

function chicagoMinutes(d: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return Number(values.hour) * 60 + Number(values.minute);
}

function parseTime(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hour += 12;
  return hour * 60 + Number(match[2]);
}

function getHoursRange(hours: string): [number, number] | null {
  const matches = Array.from(hours.matchAll(/(\d{1,2}:\d{2}\s*(?:AM|PM))/gi));
  if (matches.length < 2) return null;
  const start = parseTime(matches[0][1]);
  const end = parseTime(matches[1][1]);
  return start !== null && end !== null ? [start, end] : null;
}

// Brief live status for the today's card. Hours such as "11:00 AM - 7:00 PM"
// are supported; an unknown format is treated as a scheduled, not ended, stop.
export function getLiveStopInfo(
  item: ScheduleItem,
  now = new Date(),
): { label: "Open now" | "Opens at" | "Closed for today"; detail: string } {
  if (isClosed(item)) {
    return { label: "Closed for today", detail: "" };
  }

  const range = getHoursRange(item.hours);
  if (!range) {
    return {
      label:
        item.status.trim().toLowerCase() === "closed"
          ? "Closed for today"
          : "Open now",
      detail: "",
    };
  }

  const [start, end] = range;
  const current = chicagoMinutes(now);
  if (current < start) {
    const startText =
      item.hours.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i)?.[1] ?? item.hours;
    return { label: "Opens at", detail: startText };
  }
  if (current <= end) {
    return { label: "Open now", detail: "" };
  }
  return { label: "Closed for today", detail: "" };
}

export function getActiveStop(
  items: ScheduleItem[],
  now = new Date(),
): ActiveStopResult | null {
  const key = todayKey(now);
  const eligible = items
    .filter((item) => item.location.trim() && !isClosed(item))
    .sort((a, b) => a.date.localeCompare(b.date));
  const today = eligible.find((item) => item.date === key);

  if (today) {
    const live = getLiveStopInfo(today, now);
    if (live.label !== "Closed for today") {
      return {
        item: today,
        isToday: true,
        label:
          live.label === "Open now"
            ? "Get Directions"
            : "Directions to today's stop",
      };
    }
  }

  const next = eligible.find((item) => item.date > key);
  if (!next) return null;

  const day = parseLocalDate(next.date).toLocaleDateString("en-US", {
    weekday: "long",
  });
  return { item: next, isToday: false, label: `Directions to ${day}'s stop` };
}

export function getFindUsState(
  items: ScheduleItem[],
  now = new Date(),
): FindUsState {
  const key = todayKey(now);
  const today = items.find((item) => item.date === key);

  if (today) {
    if (!isClosed(today) && today.location.trim()) {
      return getLiveStopInfo(today, now).label === "Closed for today"
        ? "closed-today"
        : "open-today";
    }
    return "closed-today";
  }

  const hasUpcoming = items.some(
    (item) => item.date > key && item.location.trim() && !isClosed(item),
  );
  return hasUpcoming ? "closed-today" : "no-schedule";
}

// Google Maps URL with no API key. Add Milwaukee only when a city/state
// is not already present in the sheet location.
export function buildDirectionsUrl(location: string): string {
  const trimmed = location.trim();
  const hasCityOrState = /\b(Milwaukee|Wisconsin|WI)\b/i.test(trimmed);
  const destination = hasCityOrState ? trimmed : `${trimmed}, Milwaukee, WI`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}
