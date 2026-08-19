import { describe, expect, it } from 'vitest';
import { buildMonthGrid, validateCalendarName } from './calendar.js';

describe('calendar domain', () => {
  it('trims and validates a custom calendar name', () => {
    expect(validateCalendarName('  우리 가족 일정  ')).toBe('우리 가족 일정');
    expect(() => validateCalendarName('')).toThrow('Calendar name is required');
  });

  it('builds a Sunday-first six-row month grid and places events by date', () => {
    const grid = buildMonthGrid(2026, 8, [{
      id: 'e1', title: '가족모임', start: '2026-08-03T18:00:00+09:00', color: '#39b9ad'
    }]);

    expect(grid.length).toBe(42);
    expect(grid.find((day) => day.date === '2026-08-03')?.events[0].title).toBe('가족모임');
  });
});
