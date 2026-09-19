const DAY_MS = 24 * 60 * 60 * 1000;
const MILESTONE_DAYS = [1, 3, 7, 14, 30, 100, 365, 1000];
const ISO_WITH_TIMEZONE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](\d{2}):(\d{2}))$/i;

function parseTimestamp(value, field) {
  if (typeof value !== 'string') {
    throw new TypeError(`${field} must be an ISO 8601 timestamp string.`);
  }

  const match = ISO_WITH_TIMEZONE.exec(value);
  if (!match) {
    throw new TypeError(`${field} must include an explicit UTC or numeric timezone offset.`);
  }

  const [, year, month, day, hour, minute, second, offsetHour, offsetMinute] = match;
  const numericYear = Number(year);
  const numericMonth = Number(month);
  const numericDay = Number(day);
  if (
    numericMonth < 1 || numericMonth > 12 ||
    numericDay < 1 || numericDay > new Date(Date.UTC(numericYear, numericMonth, 0)).getUTCDate() ||
    Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59 ||
    (offsetHour !== undefined && (Number(offsetHour) > 23 || Number(offsetMinute) > 59))
  ) {
    throw new RangeError(`${field} is not a real timestamp.`);
  }

  const milliseconds = Date.parse(value);
  if (!Number.isFinite(milliseconds)) {
    throw new RangeError(`${field} is not a real timestamp.`);
  }
  return milliseconds;
}

/**
 * Validates the public incident record and returns it unchanged when valid.
 */
export function validateIncident(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('Incident data must be an object.');
  }
  if (data.version !== 1) throw new RangeError('Incident version must be 1.');
  if (data.subject !== 'The Magician') throw new RangeError('Incident subject must be The Magician.');
  if (typeof data.basis !== 'string' || data.basis.trim() === '') {
    throw new TypeError('Incident basis must be a non-empty string.');
  }

  const earliestStart = parseTimestamp(data.earliestStartAt, 'earliestStartAt');
  const start = parseTimestamp(data.startAt, 'startAt');
  const reported = parseTimestamp(data.reportedAt, 'reportedAt');
  if (earliestStart > start || start > reported) {
    throw new RangeError('Incident timestamps must satisfy earliestStartAt <= startAt <= reportedAt.');
  }

  if (data.resolvedAt !== null) {
    const resolved = parseTimestamp(data.resolvedAt, 'resolvedAt');
    if (resolved < start) {
      throw new RangeError('resolvedAt cannot be before startAt.');
    }
  }
  return data;
}

export function elapsedAt(incident, nowMs) {
  validateIncident(incident);
  if (!Number.isFinite(nowMs)) throw new TypeError('nowMs must be a finite timestamp.');

  const start = Date.parse(incident.startAt);
  const end = incident.resolvedAt === null ? nowMs : Math.min(nowMs, Date.parse(incident.resolvedAt));
  return Math.max(0, end - start);
}

export function splitDuration(milliseconds) {
  if (!Number.isFinite(milliseconds)) throw new TypeError('milliseconds must be finite.');
  let remaining = Math.max(0, Math.floor(milliseconds));
  const days = Math.floor(remaining / DAY_MS);
  remaining -= days * DAY_MS;
  const hours = Math.floor(remaining / (60 * 60 * 1000));
  remaining -= hours * 60 * 60 * 1000;
  const minutes = Math.floor(remaining / (60 * 1000));
  remaining -= minutes * 60 * 1000;
  const seconds = Math.floor(remaining / 1000);
  return { days, hours, minutes, seconds, milliseconds: remaining - seconds * 1000 };
}

export function milestoneAt(elapsedMs) {
  if (!Number.isFinite(elapsedMs)) throw new TypeError('elapsedMs must be finite.');
  const elapsed = Math.max(0, elapsedMs);
  const days = Math.floor(elapsed / DAY_MS);
  const targetDays = MILESTONE_DAYS.find((threshold) => threshold > days) ?? (Math.floor(days / 1000) + 1) * 1000;
  const targetMs = targetDays * DAY_MS;
  const remainingMs = Math.max(0, targetMs - elapsed);
  return {
    days,
    targetMs,
    remainingMs,
    progress: Math.min(1, elapsed / targetMs),
    label: `Day ${targetDays} milestone`,
  };
}

/**
 * A local epoch clock anchored to a monotonic source. sync() can move it ahead
 * when a trusted server timestamp arrives, but never moves it backward.
 */
export function createMonotonicClock({ wallNow = Date.now, monotonicNow = () => performance.now() } = {}) {
  if (typeof wallNow !== 'function' || typeof monotonicNow !== 'function') {
    throw new TypeError('wallNow and monotonicNow must be functions.');
  }
  let anchorEpoch = wallNow();
  let anchorMonotonic = monotonicNow();
  if (!Number.isFinite(anchorEpoch) || !Number.isFinite(anchorMonotonic)) {
    throw new TypeError('Clock sources must return finite numbers.');
  }
  let last = anchorEpoch;

  function now() {
    const currentMonotonic = monotonicNow();
    if (!Number.isFinite(currentMonotonic)) throw new TypeError('monotonicNow must return a finite number.');
    const candidate = anchorEpoch + Math.max(0, currentMonotonic - anchorMonotonic);
    last = Math.max(last, candidate);
    return last;
  }

  function sync(epochMs) {
    if (!Number.isFinite(epochMs)) throw new TypeError('epochMs must be finite.');
    const current = now();
    anchorEpoch = Math.max(current, epochMs);
    anchorMonotonic = monotonicNow();
    if (!Number.isFinite(anchorMonotonic)) throw new TypeError('monotonicNow must return a finite number.');
    last = anchorEpoch;
    return last;
  }

  return { now, sync };
}

export { DAY_MS, MILESTONE_DAYS };
