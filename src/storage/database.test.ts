import { describe, expect, it } from 'vitest';
import { CalendarRepository } from './database.js';

describe('CalendarRepository', () => {
  it('stores a custom calendar name and events per server', () => {
    const repository = new CalendarRepository(':memory:');
    expect(repository.getSettings('server-1')).toMatchObject({ name: '커뮤니티 달력', language: 'ko' });
    repository.updateSettings('server-1', { name: '우리 모임 달력', timezone: 'Asia/Seoul', language: 'en' });
    const event = repository.createEvent('server-1', { title: '가족모임', start: '2026-08-03T18:00:00+09:00' });

    expect(repository.getSettings('server-1').name).toBe('우리 모임 달력');
    expect(repository.listEvents('server-1', '2026-08-01', '2026-08-31')).toHaveLength(1);
    repository.deleteEvent('server-1', event.id);
    expect(repository.listEvents('server-1', '2026-08-01', '2026-08-31')).toHaveLength(0);
  });

  it('promotes an approved poll date into a calendar event', () => {
    const repository = new CalendarRepository(':memory:');
    const poll = repository.createPoll('정기모임', ['2026-08-20', '2026-08-21'], 'server-1');
    repository.votePoll(poll.id, '2026-08-21', 'member-1', 'server-1');
    const event = repository.approvePoll(poll.id, '2026-08-21', 'server-1');

    expect(event.title).toBe('정기모임');
    expect(repository.listEvents('server-1', '2026-08-01', '2026-09-01')).toHaveLength(1);
  });
});
