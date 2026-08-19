const serverId = new URLSearchParams(location.search).get('server') || 'demo-server';
const state = { date: new Date(), settings: { name: '커뮤니티 달력', language: 'ko' }, events: [], editingId: null };
const pickerState = { date: new Date(), selected: null };
const $ = (id) => document.getElementById(id);
const locales = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', vi: 'vi-VN' };
function locale() { return locales[state.settings.language] || locales.ko; }
function formatMonth(date) { return state.settings.language === 'ko' ? `${date.getFullYear()}년 ${date.getMonth() + 1}월` : new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long' }).format(date); }
function formatFullDate(date) { return state.settings.language === 'ko' ? `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일` : new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric' }).format(date); }
function formatInputDate(date) { return state.settings.language === 'ko' ? `${date.getFullYear()}년 ${pad(date.getMonth() + 1)}월 ${pad(date.getDate())}일` : formatFullDate(date); }
function parseInputDate(value) { const korean = value.match(/^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일$/); const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); const match = korean || iso; return match ? `${match[1]}-${pad(match[2])}-${pad(match[3])}` : null; }
function setTimeFields(value = '10:00') { const [rawHour, minute] = value.split(':'); const hour = Number(rawHour); $('event-period').value = hour >= 12 ? 'PM' : 'AM'; $('event-hour').value = String(hour % 12 || 12); $('event-minute').value = minute || '00'; }
function getTimeValue() { let hour = Number($('event-hour').value); if ($('event-period').value === 'PM' && hour !== 12) hour += 12; if ($('event-period').value === 'AM' && hour === 12) hour = 0; return `${pad(hour)}:${$('event-minute').value}`; }
function renderDatePicker() { $('picker-month').textContent = formatMonth(pickerState.date); const grid = $('picker-grid'); grid.innerHTML = ''; monthDays(pickerState.date.getFullYear(), pickerState.date.getMonth()).forEach((date) => { const key = dateKey(date.getFullYear(), date.getMonth(), date.getDate()); const button = document.createElement('button'); button.type = 'button'; button.className = `picker-day ${date.getMonth() !== pickerState.date.getMonth() ? 'muted' : ''} ${date.getDay() === 0 ? 'sun' : ''} ${date.getDay() === 6 ? 'sat' : ''} ${key === pickerState.selected ? 'selected' : ''} ${key === new Date().toISOString().slice(0, 10) ? 'today' : ''}`; button.textContent = date.getDate(); button.addEventListener('click', () => { pickerState.selected = key; $('event-date').value = formatInputDate(date); $('date-picker-dialog').close(); }); grid.appendChild(button); }); }
function openDatePicker() { const parsed = parseInputDate($('event-date').value.trim()); const selected = parsed ? new Date(`${parsed}T00:00:00`) : new Date(); pickerState.selected = parsed || dateKey(selected.getFullYear(), selected.getMonth(), selected.getDate()); pickerState.date = selected; renderDatePicker(); $('date-picker-dialog').showModal(); }

function pad(value) { return String(value).padStart(2, '0'); }
function dateKey(year, month, day) { return `${year}-${pad(month + 1)}-${pad(day)}`; }
function monthDays(year, month) {
  const first = new Date(year, month, 1); const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, index) => { const value = new Date(start); value.setDate(start.getDate() + index); return value; });
}
async function load() {
  const year = state.date.getFullYear(); const month = state.date.getMonth() + 1;
  const response = await fetch(`/api/calendars/${serverId}?year=${year}&month=${month}`);
  if (!response.ok) return;
  const data = await response.json(); state.settings = data.settings; state.events = data.events; render();
}
function render() {
  $('calendar-name').textContent = state.settings.name; $('settings-name').value = state.settings.name; $('settings-language').value = state.settings.language || 'ko';
  $('month-label').textContent = formatMonth(state.date); $('month-label').title = formatFullDate(state.date); const weekdays = $('weekdays'); weekdays.innerHTML = '';
  const reference = new Date(2024, 0, 7); for (let index = 0; index < 7; index += 1) { const day = new Date(reference); day.setDate(reference.getDate() + index); const weekday = document.createElement('span'); weekday.textContent = new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(day); weekday.className = index === 0 ? 'sun' : index === 6 ? 'sat' : ''; weekdays.appendChild(weekday); }
  const grid = $('month-grid'); grid.innerHTML = '';
  const year = state.date.getFullYear(); const month = state.date.getMonth(); const today = new Date().toISOString().slice(0, 10);
  monthDays(year, month).forEach((date) => {
    const key = dateKey(date.getFullYear(), date.getMonth(), date.getDate()); const cell = document.createElement('div'); cell.className = `day ${date.getMonth() !== month ? 'muted' : ''} ${key === today ? 'today' : ''}`;
    cell.innerHTML = `<div class="day-number">${date.getDate()}</div>`;
    state.events.filter((event) => event.start.slice(0, 10) === key).forEach((event) => { const chip = document.createElement('span'); chip.className = 'event-chip'; chip.style.background = `${event.color}30`; chip.style.color = event.color; chip.textContent = `${event.label || '전체 공개'} · ${event.title}`; chip.dataset.id = event.id; chip.addEventListener('click', (e) => { e.stopPropagation(); openEvent(event); }); cell.appendChild(chip); });
    cell.addEventListener('click', () => openEvent({ start: `${key}T10:00:00+09:00` })); grid.appendChild(cell);
  });
}
function openEvent(event = {}) { state.editingId = event.id || null; $('dialog-title').textContent = state.editingId ? '일정 수정' : '일정 추가'; $('event-title').value = event.title || ''; const selected = new Date(event.start || new Date()); $('event-date').value = formatInputDate(selected); pickerState.selected = dateKey(selected.getFullYear(), selected.getMonth(), selected.getDate()); pickerState.date = selected; setTimeFields(event.start?.slice(11, 16) || '10:00'); $('event-label').value = event.label || ''; $('event-color').value = event.color || '#f87575'; document.querySelectorAll('.color-choice').forEach((button) => button.classList.toggle('selected', button.dataset.color === $('event-color').value)); $('delete-button').classList.toggle('hidden', !state.editingId); $('event-dialog').showModal(); }
$('event-date').addEventListener('click', openDatePicker);
$('add-button').addEventListener('click', () => openEvent());
$('prev-month').addEventListener('click', () => { state.date.setMonth(state.date.getMonth() - 1); load(); }); $('next-month').addEventListener('click', () => { state.date.setMonth(state.date.getMonth() + 1); load(); }); $('today-button').addEventListener('click', () => { state.date = new Date(); load(); });
$('event-form').addEventListener('submit', async (event) => { event.preventDefault(); const date = parseInputDate($('event-date').value.trim()); if (!date) { alert('날짜를 2025년 08월 19일 형식으로 입력해주세요.'); return; } const payload = { title: $('event-title').value, start: `${date}T${getTimeValue()}:00+09:00`, label: $('event-label').value, color: $('event-color').value }; const url = state.editingId ? `/api/calendars/${serverId}/events/${state.editingId}` : `/api/calendars/${serverId}/events`; await fetch(url, { method: state.editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); $('event-dialog').close(); load(); });
$('picker-prev').addEventListener('click', () => { pickerState.date.setMonth(pickerState.date.getMonth() - 1); renderDatePicker(); }); $('picker-next').addEventListener('click', () => { pickerState.date.setMonth(pickerState.date.getMonth() + 1); renderDatePicker(); }); $('picker-today').addEventListener('click', () => { pickerState.date = new Date(); pickerState.selected = dateKey(pickerState.date.getFullYear(), pickerState.date.getMonth(), pickerState.date.getDate()); renderDatePicker(); });
$('event-hour').innerHTML = Array.from({ length: 12 }, (_, index) => `<option value="${index + 1}">${index + 1}시</option>`).join('');
document.querySelectorAll('.color-choice').forEach((button) => button.addEventListener('click', () => { $('event-color').value = button.dataset.color; document.querySelectorAll('.color-choice').forEach((item) => item.classList.toggle('selected', item === button)); }));
$('delete-button').addEventListener('click', async () => { if (!state.editingId) return; await fetch(`/api/calendars/${serverId}/events/${state.editingId}`, { method: 'DELETE' }); $('event-dialog').close(); load(); });
$('settings-button').addEventListener('click', () => $('settings-dialog').showModal()); $('settings-form').addEventListener('submit', async (event) => { event.preventDefault(); await fetch(`/api/calendars/${serverId}/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: $('settings-name').value, language: $('settings-language').value }) }); $('settings-dialog').close(); load(); });
load();
