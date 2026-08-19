import 'dotenv/config';
import express, { type Express } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CalendarRepository } from './storage/database.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export function createApp(databaseFile?: string): Express {
  const app = express();
  const repository = new CalendarRepository(databaseFile);
  app.use(express.json());
  app.use(express.static(path.resolve(currentDir, '../public')));

  app.get('/api/calendars/:serverId', (req, res) => {
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = Number(req.query.month) || new Date().getMonth() + 1;
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const next = new Date(Date.UTC(year, month, 1));
    const to = next.toISOString().slice(0, 10);
    res.json({ settings: repository.getSettings(req.params.serverId), events: repository.listEvents(req.params.serverId, from, to) });
  });

  app.patch('/api/calendars/:serverId/settings', (req, res) => {
    try {
      res.json({ settings: repository.updateSettings(req.params.serverId, { name: req.body.name, timezone: req.body.timezone || 'Asia/Seoul', language: req.body.language || 'ko' }) });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid settings' });
    }
  });

  app.post('/api/calendars/:serverId/events', (req, res) => {
    try { res.status(201).json({ event: repository.createEvent(req.params.serverId, req.body) }); }
    catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid event' }); }
  });

  app.patch('/api/calendars/:serverId/events/:eventId', (req, res) => {
    try { res.json({ event: repository.updateEvent(req.params.serverId, req.params.eventId, req.body) }); }
    catch (error) { res.status(404).json({ error: error instanceof Error ? error.message : 'Event not found' }); }
  });

  app.delete('/api/calendars/:serverId/events/:eventId', (req, res) => {
    repository.deleteEvent(req.params.serverId, req.params.eventId);
    res.status(204).end();
  });

  app.use((_req, res) => res.sendFile(path.resolve(currentDir, '../public/index.html')));
  return app;
}

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, () => console.log(`달력봇 웹서버: http://localhost:${port}`));
}
