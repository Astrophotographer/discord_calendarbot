export type EventInput = {
  title: string;
  start: string;
  end?: string;
  color?: string;
  description?: string;
  label?: string;
};

export type CalendarEvent = EventInput & { id: string };

export function normalizeEventInput(input: EventInput): Omit<EventInput, 'end'> & Pick<EventInput, 'end'> {
  const title = input.title.trim();
  const start = input.start.trim();
  if (!title || !start) throw new Error('Event title and start are required');
  if (Number.isNaN(Date.parse(start))) throw new Error('Event start must be a valid ISO date');

  return {
    title,
    start,
    end: input.end?.trim() || undefined,
    color: input.color || '#f87575',
    description: input.description?.trim() || undefined,
    label: input.label?.trim() || '전체 공개',
  };
}
