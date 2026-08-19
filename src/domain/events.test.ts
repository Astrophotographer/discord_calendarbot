import { describe, expect, it } from 'vitest';
import { normalizeEventInput } from './events.js';

describe('event domain', () => {
  it('normalizes an event title and keeps a default color', () => {
    expect(normalizeEventInput({ title: '  병원  ', start: '2026-08-12T10:00:00+09:00' })).toEqual({
      title: '병원', start: '2026-08-12T10:00:00+09:00', color: '#f87575', description: undefined,
      label: '전체 공개',
    });
  });

  it('rejects an event without a title or start time', () => {
    expect(() => normalizeEventInput({ title: '', start: '' })).toThrow('Event title and start are required');
  });
});
