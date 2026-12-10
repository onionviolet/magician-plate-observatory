import { bulletinAt } from './bulletin.js';
import { createMonotonicClock, elapsedAt, splitDuration, milestoneAt, validateIncident, DAY_MS } from './clock.js';

const $ = (id) => document.getElementById(id);
const number = new Intl.NumberFormat('en-US');
const dateFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let incident;
let clock;
let source = 'Device clock fallback';
let lastOffset = 0;
let lastRenderedSecond = -1;
let lastBulletin = '';
let lastFrame = 0;
let lastSync = 0;
let checking = false;
let stale = false;
let toastTimeout;

const setText = (id, value) => { const element = $(id); if (element.textContent !== String(value)) element.textContent = value; };
const pad = (value) => String(value).padStart(2, '0');
const formatDate = (value) => dateFormat.format(new Date(value));

function showToast(message) {
  setText('toast', message);
  $('toast').classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => $('toast').classList.remove('visible'), 4500);
}

document.querySelectorAll('[data-open]').forEach((button) => {
  button.addEventListener('click', () => $(button.dataset.open).showModal());
});
document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
});

function renderRecord() {
  const resolved = incident.resolvedAt !== null;
  document.body.classList.toggle('resolved', resolved);
  document.body.classList.remove('error-state');
  setText('header-state', resolved ? 'INCIDENT RESOLVED' : 'OBSERVATION ACTIVE');
  setText('live-chip', resolved ? '✓ INCIDENT CLOSED' : '● LIVE COUNTER');
  setText('start-note', `Conservative start: ${formatDate(incident.startAt)} · reported window: 3–4 days before tracking.`);
  setText('reported-range', `${formatDate(incident.earliestStartAt)} – ${formatDate(incident.startAt)}`);
  setText('reported-date', `${formatDate(incident.reportedAt)} · UTC`);
  setText('method-start', incident.startAt);
  setText('method-earliest', incident.earliestStartAt);
  if (resolved) {
    setText('header-state', 'INCIDENT RESOLVED');
    $('hero-title').replaceChildren(document.createTextNode('The Magician.'), document.createElement('br'));
    const line = document.createElement('span');
    line.textContent = 'The plate is cleared.';
    $('hero-title').append(line);
    setText('hero-description', 'The grand finale has been recorded. This incident is now a monument to elapsed time.');
    setText('hero-tag', 'A clean plate. A closed case. Finally.');
    setText('counter-label', 'FINAL DURATION OF THE INCIDENT');
    setText('live-chip', '✓ INCIDENT CLOSED');
    setText('position', 'Resolved.');
    setText('position-description', `Clean plate recorded for ${new Date(incident.resolvedAt).toUTCString()}.`);
    setText('current-event-kicker', 'RESOLUTION RECORDED');
    setText('current-event', formatDate(incident.resolvedAt));
    setText('current-event-description', 'The plate was finished. The clock is frozen at the recorded completion time.');
    setText('closing-copy', 'At last. A successful disappearing act.');
    document.querySelector('.event-log li:last-child .event-dot').classList.remove('pulse');
  }
  lastRenderedSecond = -1;
  lastBulletin = '';
}

function updateHealth() {
  const detail = stale ? 'Record update unavailable; retrying every minute.' : 'Incident record checked successfully.';
  setText('clock-health', `Clock: ${source}. ${detail} Baseline: approximate. Commitment: excessive.`);
  setText('method-clock', `${source}. ${lastSync ? `Last calibrated ${new Date(lastSync).toUTCString()}.` : ''} ${detail}`);
}

async function refreshRecord({ resume = false } = {}) {
  if (checking) return;
  checking = true;
  try {
    const started = performance.now();
    const response = await fetch(`./incident.json?check=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Incident request failed (${response.status})`);
    const incoming = validateIncident(await response.json());
    const rtt = performance.now() - started;
    const serverDate = Date.parse(response.headers.get('date') || '');
    const ageSeconds = Number(response.headers.get('age') || 0);
    const usableTime = Number.isFinite(serverDate) && Number.isFinite(ageSeconds) && ageSeconds >= 0 && rtt < 8000;
    const epoch = usableTime ? serverDate + ageSeconds * 1000 + rtt / 2 : Date.now();
    if (!clock) clock = createMonotonicClock({ wallNow: () => epoch });
    else clock.sync(epoch);
    if (usableTime) {
      source = 'HTTP Date calibration (approximate)';
      lastOffset = epoch - Date.now();
      lastSync = epoch;
    } else {
      source = 'Device clock fallback';
      lastOffset = 0;
      lastSync = 0;
    }
    const changed = JSON.stringify(incoming) !== JSON.stringify(incident);
    // A deployed record is authoritative. A resolution may intentionally replace
    // the growing duration with an earlier, owner-recorded completion timestamp.
    incident = incoming;
    stale = false;
    if (changed) renderRecord();
    updateHealth();
    render(true);
  } catch (error) {
    stale = true;
    if (clock && resume) clock.sync(Date.now() + lastOffset);
    if (incident) {
      source = lastSync ? 'Last HTTP calibration + local elapsed time' : 'Device clock fallback';
      updateHealth();
    } else {
      document.body.classList.add('error-state');
      setText('start-note', 'The incident record could not be loaded. Retrying automatically.');
      setText('header-state', 'CONNECTION UNAVAILABLE');
      setText('live-chip', 'RETRYING');
      setText('clock-health', 'No duration is shown without a valid source record. Check your connection or reload.');
    }
    console.warn('Observatory update:', error.message);
  } finally {
    checking = false;
  }
}

const milestoneCopy = new Map([
  [1, 'One day. The opening act.'], [3, 'Three days. A prolonged intermission.'],
  [7, 'One week. An avoidable anniversary.'], [14, 'Two weeks. The sequel nobody ordered.'],
  [30, 'Thirty days. A full administrative cycle.'], [100, 'Triple digits. Please do not.'],
  [365, 'One year. This is now an institution.'], [1000, 'A thousand days. Archaeology territory.'],
]);

function renderBulletin(now) {
  const bulletin = bulletinAt(incident, now);
  const key = `${bulletin.kind}|${bulletin.day}`;
  if (key === lastBulletin) return;
  lastBulletin = key;
  const time = incident.startAt.slice(11, 16);
  $('bulletin').dataset.kind = bulletin.kind;
  setText('bulletin-label', bulletin.label.toUpperCase());
  setText('bulletin-issued', bulletin.kind === 'resolved' ? 'FINAL EDITION' : `NEW EDITION DAILY AT ${time} UTC`);
  setText('bulletin-text', bulletin.text);
  $('bulletin').hidden = false;
}

function render(force = false) {
  if (!incident || !clock) return;
  const now = clock.now();
  const elapsed = elapsedAt(incident, incident.resolvedAt ? Math.max(now, Date.parse(incident.resolvedAt)) : now);
  const parts = splitDuration(elapsed);
  const second = Math.floor(elapsed / 1000);
  setText('milliseconds', reducedMotion.matches ? '···' : String(parts.milliseconds).padStart(3, '0'));
  if (!force && second === lastRenderedSecond) return;
  lastRenderedSecond = second;
  setText('days', number.format(parts.days));
  $('days').style.fontSize = parts.days >= 1000 ? `clamp(42px, ${Math.max(4, 13 - String(parts.days).length)}vw, 100px)` : '';
  setText('hours', pad(parts.hours));
  setText('minutes', pad(parts.minutes));
  setText('seconds', pad(parts.seconds));
  setText('total-seconds', number.format(second));
  setText('utc-clock', `${new Date(now).toISOString().slice(11, 19)} UTC`);
  renderBulletin(now);
  const milestone = milestoneAt(elapsed);
  const targetDays = milestone.targetMs / DAY_MS;
  const percent = Math.floor(milestone.progress * 100);
  const remaining = splitDuration(milestone.remainingMs);
  setText('milestone-days', number.format(targetDays));
  setText('milestone-label', incident.resolvedAt ? 'A milestone this incident will never reach.' : (milestoneCopy.get(targetDays) || 'Beyond the scope of reasonable dinner plans.'));
  setText('milestone-percent', `${percent}% OF THE WAY`);
  setText('milestone-remaining', incident.resolvedAt ? 'PROGRESS HALTED' : `${remaining.days}D ${pad(remaining.hours)}H ${pad(remaining.minutes)}M TO GO`);
  $('milestone-progress').setAttribute('aria-valuenow', String(percent));
  $('milestone-progress').firstElementChild.style.width = `${milestone.progress * 100}%`;
  setText('accessible-counter', `${incident.resolvedAt ? 'Final incident duration' : 'Time since the last finished plate'}: at least ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds.`);
  document.title = `${parts.days}d ${pad(parts.hours)}h ${pad(parts.minutes)}m · ${incident.resolvedAt ? 'Plate cleared' : 'The Magician'}`;
}

function animate(timestamp) {
  if (!document.hidden && timestamp - lastFrame >= (reducedMotion.matches ? 1000 : 80)) {
    render();
    lastFrame = timestamp;
  }
  requestAnimationFrame(animate);
}

$('export-record').addEventListener('click', () => {
  if (!incident || !clock) return showToast('Waiting for a valid incident record.');
  const now = clock.now();
  const report = {
    title: 'The Plate Observatory / MP-001',
    exportedAt: new Date(now).toISOString(),
    status: incident.resolvedAt ? 'resolved' : 'unresolved',
    incident,
    elapsedMilliseconds: Math.floor(elapsedAt(incident, incident.resolvedAt ? Math.max(now, Date.parse(incident.resolvedAt)) : now)),
    elapsed: splitDuration(elapsedAt(incident, incident.resolvedAt ? Math.max(now, Date.parse(incident.resolvedAt)) : now)),
    clockSource: source,
    recordRefreshFailed: stale,
    uncertainty: 'Original report: 3–4 days. Conservative start uses the three-day bound. Milliseconds are display precision, not historical accuracy.',
    sourceRepository: 'https://github.com/onionviolet/magician-plate-observatory',
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `magician-incident-${new Date(now).toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  showToast('Incident report exported. The paperwork is immaculate.');
});

document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshRecord({ resume: true }); });
window.addEventListener('online', () => refreshRecord({ resume: true }));
setInterval(() => { if (!document.hidden) refreshRecord(); }, 60000);
refreshRecord();
requestAnimationFrame(animate);
