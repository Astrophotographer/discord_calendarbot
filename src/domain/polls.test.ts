import { describe, expect, it } from 'vitest';
import { approvePoll, createPoll, recordVote } from './polls.js';

describe('calendar polls', () => {
  it('creates a pending poll with unique date candidates', () => {
    const poll = createPoll('정기모임', ['2026-08-20', '2026-08-21', '2026-08-20']);

    expect(poll.title).toBe('정기모임');
    expect(poll.options.map((option) => option.date)).toEqual(['2026-08-20', '2026-08-21']);
    expect(poll.status).toBe('pending');
  });

  it('records one vote per member and approves the selected date', () => {
    const poll = createPoll('정기모임', ['2026-08-20', '2026-08-21']);
    const voted = recordVote(poll, 'member-1', '2026-08-21');
    const approved = approvePoll(voted, '2026-08-21');

    expect(approved.status).toBe('approved');
    expect(approved.approvedDate).toBe('2026-08-21');
    expect(approved.options[1].voters).toEqual(['member-1']);
  });
});
