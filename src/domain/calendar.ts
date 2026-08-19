import type { CalendarEvent } from './events.js';

export type CalendarSettings = {
  name: string;
  timezone: string;
  language: string;
};

export type MonthDay = {
  date: string;
  day: number;
  currentMonth: boolean;
  events: CalendarEvent[];
};

export function validateCalendarName(name: string): string {
  const normalized = name.trim();
  if (!normalized) throw new Error('Calendar name is required');
  if (normalized.length > 80) throw new Error('Calendar name must be 80 characters or fewer');
  return normalized;
}

export function buildMonthGrid(year: number, month: number, events: CalendarEvent[]): MonthDay[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const start = new Date(first);
  start.setUTCDate(first.getUTCDate() - first.getUTCDay());
  const days: MonthDay[] = [];

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const iso = date.toISOString().slice(0, 10);
    days.push({
      date: iso,
      day: date.getUTCDate(),
      currentMonth: date.getUTCMonth() === month - 1,
      events: events.filter((event) => event.start.slice(0, 10) === iso),
    });
  }

  return days;
}
