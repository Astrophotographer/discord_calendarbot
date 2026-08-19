import { describe, expect, it } from 'vitest';
import { renderCalendarMessage } from './discord-bot.js';

describe('Discord calendar message', () => {
  it('uses the configured calendar name and web button', () => {
    const payload = renderCalendarMessage({ name: '우리 모임 달력', timezone: 'Asia/Seoul', language: 'ko' }, [], 'https://calendar.example.com');
    expect((payload.embeds?.[0] as { data?: { title?: string } }).data?.title).toContain('우리 모임 달력');
    expect(payload.components?.[0]).toBeDefined();
  });
});
