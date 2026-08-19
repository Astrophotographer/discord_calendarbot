# 달력봇 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a reusable Korean-first Discord calendar bot MVP with a configurable calendar name, monthly calendar view, event CRUD, and a Discord setup command scaffold.

**Architecture:** A small Node.js application serves the monthly calendar UI and JSON API. Calendar data is isolated behind a repository interface so SQLite can be used locally first and Google Calendar synchronization can be added later without changing the UI. A Discord bot posts a rendered calendar summary with navigation and a web-app button.

**Tech Stack:** Node.js 22, TypeScript, Express, SQLite (`better-sqlite3`), Discord.js 14, Vitest, vanilla HTML/CSS/JS frontend.

**Spec:** `work/calendar-bot-design.md`

## Global Constraints

- Calendar timezone is `Asia/Seoul` by default.
- Calendar name is configurable per server and defaults to `가족원 공동 캘린더`.
- Bot secrets are environment variables and never committed.
- The first runnable milestone must work without Google OAuth credentials.
- The monthly grid is visible in Discord as a bot-rendered image/message summary; interactive editing opens the web calendar.

---

### Task 1: Scaffold the application and domain tests

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `src/domain/calendar.ts`
- Create: `src/domain/calendar.test.ts`
- Create: `src/domain/events.ts`
- Create: `src/domain/events.test.ts`

**Interfaces:**
- `CalendarSettings { name: string; timezone: string }`
- `CalendarEvent { id: string; title: string; start: string; end?: string; color: string; description?: string }`
- `buildMonthGrid(year: number, month: number, events: CalendarEvent[]): MonthGrid`
- `validateCalendarName(name: string): string`

- [ ] **Step 1: Write failing tests** for calendar-name trimming/default rejection and month-grid placement.
- [ ] **Step 2: Run `npm test -- src/domain/calendar.test.ts src/domain/events.test.ts` and verify the tests fail because the modules do not exist.**
- [ ] **Step 3: Implement the minimal domain types and pure functions.**
- [ ] **Step 4: Run the focused tests and verify they pass.**
- [ ] **Step 5: Commit the domain milestone.**

### Task 2: Add SQLite persistence and event API

**Files:**
- Create: `src/storage/database.ts`
- Create: `src/storage/database.test.ts`
- Create: `src/server.ts`
- Create: `src/server.test.ts`
- Create: `.env.example`

**Interfaces:**
- `CalendarRepository.getSettings(serverId): CalendarSettings`
- `CalendarRepository.updateSettings(serverId, settings): CalendarSettings`
- `CalendarRepository.listEvents(serverId, from, to): CalendarEvent[]`
- `CalendarRepository.createEvent(serverId, input): CalendarEvent`
- `CalendarRepository.updateEvent(serverId, id, input): CalendarEvent`
- `CalendarRepository.deleteEvent(serverId, id): void`

- [ ] **Step 1: Write failing repository tests** for default settings, calendar-name updates, event creation, and date-range listing.
- [ ] **Step 2: Run the focused tests and verify failure.**
- [ ] **Step 3: Implement SQLite schema, repository methods, and Express JSON routes.**
- [ ] **Step 4: Add request validation for title, ISO dates, and event ownership fields.**
- [ ] **Step 5: Run repository and HTTP tests and verify they pass.**
- [ ] **Step 6: Commit the API milestone.**

### Task 3: Build the monthly calendar web UI

**Files:**
- Create: `public/index.html`
- Create: `public/styles.css`
- Create: `public/app.js`
- Create: `public/app.test.js`
- Modify: `src/server.ts`

**Interfaces:**
- `GET /api/calendars/:serverId?year=YYYY&month=MM`
- `PATCH /api/calendars/:serverId/settings` with `{ name: string }`
- `POST /api/calendars/:serverId/events`
- `PATCH /api/calendars/:serverId/events/:eventId`
- `DELETE /api/calendars/:serverId/events/:eventId`

- [ ] **Step 1: Write a failing browser-level DOM test** for rendering a seven-column month grid and opening the add-event form on date click.
- [ ] **Step 2: Run the UI test and verify failure.**
- [ ] **Step 3: Implement the responsive monthly grid, previous/next month controls, event chips, add/edit modal, and calendar-name display.**
- [ ] **Step 4: Implement save, update, delete, and refresh behavior against the API.**
- [ ] **Step 5: Run UI and full tests and verify they pass.**
- [ ] **Step 6: Commit the UI milestone.**

### Task 4: Add the Discord bot setup scaffold

**Files:**
- Create: `src/discord-bot.ts`
- Create: `src/discord-bot.test.ts`
- Modify: `src/server.ts`
- Modify: `package.json`
- Modify: `.env.example`
- Create: `README.md`

**Interfaces:**
- Slash command `/calendar setup [name]`
- Slash command `/calendar post`
- Slash command `/calendar name [name]`
- `renderCalendarMessage(settings, events, publicUrl): DiscordMessagePayload`

- [ ] **Step 1: Write failing tests** for the default bot payload and custom calendar-name payload.
- [ ] **Step 2: Run the focused bot tests and verify failure.**
- [ ] **Step 3: Implement Discord.js command registration, setup response, link button, and calendar-post payload.**
- [ ] **Step 4: Add environment validation without logging secrets.**
- [ ] **Step 5: Document Discord Developer Portal registration and local run commands.**
- [ ] **Step 6: Run all tests and verify they pass.**

### Task 5: Verify the runnable MVP and prepare server configuration

**Files:**
- Modify: `README.md`
- Modify: `.env.example`
- Create: `docs/google-calendar-sync-next.md`

- [ ] **Step 1: Run `npm test`.**
- [ ] **Step 2: Run the production build and start the server locally.**
- [ ] **Step 3: Verify the calendar page, name setting, event CRUD, and bot payload manually.**
- [ ] **Step 4: Document the exact values the user must provide for Discord bot registration and hosting.**
- [ ] **Step 5: Record Google Calendar OAuth as the next isolated milestone, without blocking the local MVP.**

