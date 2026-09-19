import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_MS,
  createMonotonicClock,
  elapsedAt,
  milestoneAt,
  splitDuration,
  validateIncident,
} from '../site/clock.js';

const incident = {
  version: 1,
  subject: 'The Magician',
  reportedAt: '2026-09-19T06:49:19Z',
  earliestStartAt: '2026-09-15T06:49:19Z',
  startAt: '2026-09-16T06:49:19Z',
  basis: 'Reported as 3–4 days ago; counter uses the conservative three-day bound.',
  resolvedAt: null,
};

test('validates the conservative incident bounds', () => {
  assert.equal(validateIncident(incident), incident);
  assert.throws(() => validateIncident({ ...incident, startAt: '2026-09-20T06:49:19Z' }), /earliestStartAt/);
  assert.throws(() => validateIncident({ ...incident, startAt: '2026-09-16T06:49:19' }), /explicit UTC/);
  assert.throws(() => validateIncident({ ...incident, reportedAt: '2026-02-30T06:49:19Z' }), /real timestamp/);
});

test('calculates elapsed time with a zero and resolved-time clamp', () => {
  const start = Date.parse(incident.startAt);
  assert.equal(elapsedAt(incident, start - 1), 0);
  assert.equal(elapsedAt(incident, start + 5 * DAY_MS), 5 * DAY_MS);
  assert.equal(elapsedAt({ ...incident, resolvedAt: '2026-09-18T06:49:19Z' }, start + 9 * DAY_MS), 2 * DAY_MS);
});

test('splits long durations exactly', () => {
  assert.deepEqual(splitDuration(400 * DAY_MS + 3 * 60 * 60 * 1000 + 2 * 60 * 1000 + 1004), {
    days: 400, hours: 3, minutes: 2, seconds: 1, milliseconds: 4,
  });
});

test('selects bounded milestones and eventually thousand-day steps', () => {
  assert.deepEqual(milestoneAt(0), {
    days: 0, targetMs: DAY_MS, remainingMs: DAY_MS, progress: 0, label: 'Day 1 milestone',
  });
  assert.equal(milestoneAt(DAY_MS).targetMs, 3 * DAY_MS);
  assert.equal(milestoneAt(1000 * DAY_MS).targetMs, 2000 * DAY_MS);
});

test('monotonic clock ignores wall-clock changes and rejects backward sync', () => {
  let wall = 1_000;
  let monotonic = 10;
  const clock = createMonotonicClock({ wallNow: () => wall, monotonicNow: () => monotonic });
  monotonic += 250;
  assert.equal(clock.now(), 1_250);
  wall = 10;
  monotonic += 250;
  assert.equal(clock.now(), 1_500);
  assert.equal(clock.sync(1_200), 1_500);
  monotonic += 100;
  assert.equal(clock.now(), 1_600);
  assert.equal(clock.sync(2_000), 2_000);
});

test('default monotonic source preserves the performance receiver and advances', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  let ticks = 50;
  const mockedPerformance = {
    now() {
      assert.equal(this, mockedPerformance, 'performance.now must be called as a method');
      return ticks;
    },
  };
  Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: mockedPerformance });
  try {
    const clock = createMonotonicClock({ wallNow: () => 1_000 });
    ticks += 125;
    assert.equal(clock.now(), 1_125);
  } finally {
    Object.defineProperty(globalThis, 'performance', descriptor);
  }
});
