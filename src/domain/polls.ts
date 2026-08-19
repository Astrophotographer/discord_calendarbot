import { randomUUID } from 'node:crypto';

export type PollOption = { date: string; voters: string[] };
export type CalendarPoll = {
  id: string;
  title: string;
  options: PollOption[];
  status: 'pending' | 'approved';
  approvedDate?: string;
};

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function createPoll(title: string, dates: string[]): CalendarPoll {
  const normalizedTitle = title.trim();
  const uniqueDates = [...new Set(dates.map((date) => date.trim()))];
  if (!normalizedTitle || uniqueDates.length < 2 || uniqueDates.some((date) => !validDate(date))) {
    throw new Error('Poll title and at least two valid dates are required');
  }
  return { id: randomUUID(), title: normalizedTitle, options: uniqueDates.map((date) => ({ date, voters: [] })), status: 'pending' };
}

export function recordVote(poll: CalendarPoll, memberId: string, date: string): CalendarPoll {
  if (poll.status !== 'pending') throw new Error('Poll is already approved');
  if (!poll.options.some((option) => option.date === date)) throw new Error('Poll date is not available');
  return { ...poll, options: poll.options.map((option) => ({ ...option, voters: option.voters.filter((voter) => voter !== memberId).concat(option.date === date ? memberId : []) })) };
}

export function approvePoll(poll: CalendarPoll, date: string): CalendarPoll {
  if (poll.status !== 'pending') throw new Error('Poll is already approved');
  if (!poll.options.some((option) => option.date === date)) throw new Error('Poll date is not available');
  return { ...poll, status: 'approved', approvedDate: date };
}
