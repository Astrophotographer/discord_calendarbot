import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './server.js';

describe('calendar API', () => {
  it('updates a calendar name and creates an event', async () => {
    const app = createApp(':memory:');
    await request(app).patch('/api/calendars/server-1/settings').send({ name: '스터디 달력' }).expect(200);
    const response = await request(app).post('/api/calendars/server-1/events').send({
      title: '정기모임', start: '2026-08-10T19:00:00+09:00'
    }).expect(201);

    expect(response.body.event.title).toBe('정기모임');
    const calendar = await request(app).get('/api/calendars/server-1?year=2026&month=8').expect(200);
    expect(calendar.body.settings.name).toBe('스터디 달력');
    expect(calendar.body.events).toHaveLength(1);
  });
});
