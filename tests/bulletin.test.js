import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS } from '../site/clock.js';
import {
  COUNTDOWN_FROM, MILESTONES, RESOLVED, ROTATION, bulletinAt, bulletinForDay,
} from '../site/bulletin.js';

const incident = {
  version: 1,
  subject: 'The Magician',
  reportedAt: '2026-09-19T06:49:19Z',
  earliestStartAt: '2026-09-15T06:49:19Z',
  startAt: '2026-09-16T06:49:19Z',
  basis: 'Fixture.',
  resolvedAt: null,
};
const start = Date.parse(incident.startAt);

test('copy: 30 unique statements, no em dashes, no double-hyphen dashes', () => {
  assert.equal(ROTATION.length, 30);
  assert.equal(new Set(ROTATION).size, 30);
  const all = [...ROTATION, ...MILESTONES.values(), RESOLVED];
  for (const text of all) {
    assert.ok(!text.includes(String.fromCharCode(0x2014)), text);
    assert.ok(!text.includes(' -- '), text);
  }
});

test('rotation is deterministic and covers every statement once per cycle', () => {
  assert.deepEqual(bulletinForDay(5), bulletinForDay(5));
  const seen = new Set();
  for (let day = 1; day <= 30; day++) {
    const b = bulletinForDay(day);
    assert.equal(b.kind, 'rotation');
    seen.add(b.text);
  }
  assert.equal(seen.size, 30);
  assert.equal(bulletinForDay(2).text, bulletinForDay(32).text);
});

test('label names the day', () => {
  assert.equal(bulletinForDay(85).label, 'Daily bulletin · Day 85');
});

test('changes exactly at the day boundary of the count, not before', () => {
  const justBefore = bulletinAt(incident, start + 85 * DAY_MS - 1);
  const atBoundary = bulletinAt(incident, start + 85 * DAY_MS);
  assert.equal(justBefore.day, 84);
  assert.equal(atBoundary.day, 85);
  assert.notEqual(justBefore.text, atBoundary.text);
  assert.equal(bulletinAt(incident, start + 85 * DAY_MS + DAY_MS - 1).text, atBoundary.text);
  assert.equal(bulletinAt(incident, start).day, 0);
});

test('milestone days override the rotation', () => {
  for (const [day, text] of MILESTONES) {
    const b = bulletinForDay(day);
    assert.equal(b.kind, 'milestone');
    assert.equal(b.text, text);
  }
  assert.equal(bulletinForDay(100).text, 'Triple digits. Please do not.');
  assert.equal(bulletinAt(incident, start + 365 * DAY_MS + 5).kind, 'milestone');
});

test('countdown runs on days 91 to 99 and handles the singular', () => {
  assert.equal(COUNTDOWN_FROM, 91);
  assert.match(bulletinForDay(91).text, /^9 days to day 100\./);
  assert.match(bulletinForDay(98).text, /^2 days to day 100\./);
  assert.match(bulletinForDay(99).text, /^1 day to day 100\./);
  assert.equal(bulletinForDay(99).kind, 'countdown');
  assert.equal(bulletinForDay(89).kind, 'rotation');
  assert.equal(bulletinForDay(101).kind, 'rotation');
});

test('resolved incident gets the single resolved statement, frozen at its final day', () => {
  const resolved = { ...incident, resolvedAt: new Date(start + 40 * DAY_MS + 1000).toISOString() };
  const a = bulletinAt(resolved, start + 41 * DAY_MS);
  const b = bulletinAt(resolved, start + 900 * DAY_MS);
  assert.deepEqual(a, b);
  assert.equal(a.kind, 'resolved');
  assert.equal(a.day, 40);
  assert.equal(a.text, RESOLVED);
  assert.equal(a.label, 'Final bulletin · Day 40');
  assert.equal(bulletinForDay(100, { resolved: true }).text, RESOLVED);
});

test('rejects invalid day numbers', () => {
  assert.throws(() => bulletinForDay(-1), RangeError);
  assert.throws(() => bulletinForDay(1.5), RangeError);
});
