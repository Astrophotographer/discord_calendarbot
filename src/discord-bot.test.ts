import { describe, expect, it } from 'vitest';
import { renderCalendarMessage } from './discord-bot.js';
import { createPoll } from './domain/polls.js';
import { renderPollMessage } from './discord-bot.js';

describe('Discord calendar message', () => {
  it('uses the configured calendar name and web button', () => {
    const payload = renderCalendarMessage({ name: '우리 모임 달력', timezone: 'Asia/Seoul', language: 'ko' }, [], 'https://calendar.example.com');
    expect((payload.embeds?.[0] as { data?: { title?: string } }).data?.title).toContain('우리 모임 달력');
    expect(payload.components?.[0]).toBeDefined();
  });

  it('renders a monthly grid with weekday headers and event titles', () => {
    const payload = renderCalendarMessage({ name: '커뮤니티 달력', timezone: 'Asia/Seoul', language: 'ko' }, [{ id: '1', title: '정기모임', start: '2026-08-03T18:00:00+09:00', color: '#f87575', label: '전체 공개' }], 'https://calendar.example.com', 2026, 8);
    const description = (payload.embeds?.[0] as { data?: { description?: string } }).data?.description || '';
    expect(description).toContain('| 일 | 월 | 화 | 수 | 목 | 금 | 토 |');
    expect(description).toContain('정기모임');
  });

  it('renders month navigation buttons for the Discord calendar card', () => {
    const payload = renderCalendarMessage({ name: '커뮤니티 달력', timezone: 'Asia/Seoul', language: 'ko' }, [], 'https://calendar.example.com', 2026, 8);
    const buttons = payload.components.flatMap((row) => row.components);
    const ids = buttons.map((button) => (button.data as { custom_id?: string }).custom_id);

    expect(ids).toContain('calendar:prev:2026:8');
    expect(ids).toContain('calendar:next:2026:8');
  });

  it('renders poll date buttons and an approval button', () => {
    const poll = createPoll('정기모임', ['2026-08-20', '2026-08-21']);
    const payload = renderPollMessage(poll);
    const buttons = payload.components.flatMap((row) => row.components);

    expect(buttons).toHaveLength(3);
    expect(buttons.some((button) => (button.data as { custom_id?: string }).custom_id === `poll:vote:${poll.id}:2026-08-20`)).toBe(true);
    expect(buttons.some((button) => (button.data as { custom_id?: string }).custom_id === `poll:approve:${poll.id}`)).toBe(true);
  });
});
