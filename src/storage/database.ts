import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { validateCalendarName, type CalendarSettings } from '../domain/calendar.js';
import { normalizeEventInput, type CalendarEvent, type EventInput } from '../domain/events.js';
import { approvePoll as approvePollDomain, createPoll as createPollDomain, recordVote, type CalendarPoll } from '../domain/polls.js';

type EventRow = CalendarEvent;

export class CalendarRepository {
  private readonly db: Database.Database;

  constructor(filename = process.env.DATABASE_FILE || './data/calendarbot.db') {
    this.db = new Database(filename);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS calendar_settings (
        server_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        timezone TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'ko'
      );
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        server_id TEXT NOT NULL,
        title TEXT NOT NULL,
        start TEXT NOT NULL,
        end TEXT,
        color TEXT NOT NULL,
        description TEXT,
        label TEXT NOT NULL DEFAULT '전체 공개'
      );
      CREATE TABLE IF NOT EXISTS polls (
        id TEXT PRIMARY KEY,
        server_id TEXT NOT NULL,
        title TEXT NOT NULL,
        options_json TEXT NOT NULL,
        status TEXT NOT NULL,
        approved_date TEXT
      );
    `);
    try { this.db.exec("ALTER TABLE calendar_settings ADD COLUMN language TEXT NOT NULL DEFAULT 'ko'"); } catch { /* Existing databases already have the column. */ }
    try { this.db.exec("ALTER TABLE events ADD COLUMN label TEXT NOT NULL DEFAULT '전체 공개'"); } catch { /* Existing databases already have the column. */ }
  }

  getSettings(serverId: string): CalendarSettings {
    const row = this.db.prepare('SELECT name, timezone, language FROM calendar_settings WHERE server_id = ?').get(serverId) as CalendarSettings | undefined;
    if (row) return row;
    const settings = { name: '커뮤니티 달력', timezone: 'Asia/Seoul', language: 'ko' };
    this.db.prepare('INSERT OR IGNORE INTO calendar_settings (server_id, name, timezone, language) VALUES (?, ?, ?, ?)').run(serverId, settings.name, settings.timezone, settings.language);
    return settings;
  }

  updateSettings(serverId: string, settings: CalendarSettings): CalendarSettings {
    const name = validateCalendarName(settings.name);
    const timezone = settings.timezone || 'Asia/Seoul';
    const language = settings.language || 'ko';
    this.db.prepare(`INSERT INTO calendar_settings (server_id, name, timezone, language) VALUES (?, ?, ?, ?)
      ON CONFLICT(server_id) DO UPDATE SET name = excluded.name, timezone = excluded.timezone, language = excluded.language`).run(serverId, name, timezone, language);
    return { name, timezone, language };
  }

  listEvents(serverId: string, from: string, to: string): CalendarEvent[] {
    return this.db.prepare('SELECT id, title, start, end, color, description, label FROM events WHERE server_id = ? AND start >= ? AND start < ? ORDER BY start ASC').all(serverId, from, to) as EventRow[];
  }

  createEvent(serverId: string, input: EventInput): CalendarEvent {
    const event = { id: randomUUID(), ...normalizeEventInput(input) };
    this.db.prepare('INSERT INTO events (id, server_id, title, start, end, color, description, label) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(event.id, serverId, event.title, event.start, event.end ?? null, event.color, event.description ?? null, event.label);
    return event;
  }

  updateEvent(serverId: string, id: string, input: EventInput): CalendarEvent {
    const event = { id, ...normalizeEventInput(input) };
    const result = this.db.prepare('UPDATE events SET title = ?, start = ?, end = ?, color = ?, description = ?, label = ? WHERE id = ? AND server_id = ?').run(event.title, event.start, event.end ?? null, event.color, event.description ?? null, event.label, id, serverId);
    if (!result.changes) throw new Error('Event not found');
    return event;
  }

  deleteEvent(serverId: string, id: string): void {
    this.db.prepare('DELETE FROM events WHERE id = ? AND server_id = ?').run(id, serverId);
  }

  createPoll(title: string, dates: string[], serverId: string): CalendarPoll {
    const poll = createPollDomain(title, dates);
    this.db.prepare('INSERT INTO polls (id, server_id, title, options_json, status) VALUES (?, ?, ?, ?, ?)').run(poll.id, serverId, poll.title, JSON.stringify(poll.options), poll.status);
    return poll;
  }

  getPoll(serverId: string, id: string): CalendarPoll {
    const row = this.db.prepare('SELECT id, title, options_json, status, approved_date FROM polls WHERE id = ? AND server_id = ?').get(id, serverId) as { id: string; title: string; options_json: string; status: CalendarPoll['status']; approved_date?: string } | undefined;
    if (!row) throw new Error('Poll not found');
    return { id: row.id, title: row.title, options: JSON.parse(row.options_json) as CalendarPoll['options'], status: row.status, approvedDate: row.approved_date || undefined };
  }

  votePoll(id: string, date: string, memberId: string, serverId = ''): CalendarPoll {
    const poll = this.getPoll(serverId, id);
    const updated = recordVote(poll, memberId, date);
    this.db.prepare('UPDATE polls SET options_json = ? WHERE id = ?').run(JSON.stringify(updated.options), id);
    return updated;
  }

  approvePoll(id: string, date: string, serverId: string): CalendarEvent {
    const poll = this.getPoll(serverId, id);
    const approved = approvePollDomain(poll, date);
    this.db.prepare('UPDATE polls SET options_json = ?, status = ?, approved_date = ? WHERE id = ? AND server_id = ?').run(JSON.stringify(approved.options), approved.status, date, id, serverId);
    return this.createEvent(serverId, { title: approved.title, start: `${date}T10:00:00+09:00`, label: '투표 승인', color: '#6d91e8' });
  }
}
