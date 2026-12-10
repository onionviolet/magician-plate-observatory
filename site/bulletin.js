import { DAY_MS, elapsedAt } from './clock.js';

/**
 * Daily bulletin selection. Pure functions of the elapsed day number, which
 * comes from the incident record. The day number rolls over at the same moment
 * the big day counter does: every 24 hours after incident.startAt (06:49:19 UTC
 * for the current record), not at UTC midnight.
 *
 * Copy rules: talk about the plate, the observatory, time, procedure and the
 * record. Never claim anything about what The Magician has done or been seen
 * doing. This is arithmetic, not surveillance.
 */

export const ROTATION = [
  'The plate remains.',
  'The observatory is open. The plate is also open.',
  'Today’s forecast: elapsed time, continuing.',
  'Procedure unchanged. Finish a plate of food, then notify the keeper.',
  'This bulletin is issued daily. The plate is issued once.',
  'The record has been amended to include today.',
  'No new information. The count is higher.',
  'The Department of Unfinished Business confirms one more full day of being unfinished.',
  'Reminder: there is no reset button. There is only a plate.',
  'The clock requires no attention. It would accept a finished plate.',
  'Time has passed. The Department regrets to confirm this.',
  'The conservative start is still conservative. The count is still at least.',
  'The seconds are accurate. The milliseconds are theater.',
  'The fork remains available.',
  'Closing this tab does not finish the food. It does not stop the clock either.',
  'This observatory observes elapsed time only. It observes no one, anywhere, eating anything.',
  'The plate on this page is a drawing. Drawings cannot be finished.',
  'The keeper remains on standby, unpaid.',
  'PLEASE FINISH THE PLATE.',
  'This bulletin is issued with affection and a firm preference for a clean plate.',
  'Today’s task is the same as yesterday’s task. It is a modest task.',
  'Plates are widely available. The Department notes this without comment.',
  'Nobody is in trouble. The plate is still there.',
  'The clock has checked the record again. The record has not changed.',
  'The Department has reviewed the procedure. The procedure is still short.',
  'An unfinished plate is a very small problem. It has a very large dashboard.',
  'Please enjoy today. Then, at a convenient point, the plate.',
  'The count is not a judgment. It is arithmetic.',
  'Conditions at the observatory: clear, and still counting.',
  'Tomorrow’s bulletin will be different. The plate may not be.',
];

export const MILESTONES = new Map([
  [90, 'Ninety days. A quarter of a year, give or take. Ten days to day 100.'],
  [100, 'Triple digits. Please do not.'],
  [111, 'Day 111. Three of the same digit. The Department notes the symmetry and takes no pride in it.'],
  [150, 'Day 150. Five months, give or take, of unfinished business.'],
  [200, 'Day 200. A round number the Department did not request.'],
  [365, 'One year. This is now an institution.'],
  [1000, 'A thousand days. Archaeology territory.'],
]);

export const COUNTDOWN_TARGET = 100;
export const COUNTDOWN_FROM = 91;
export const RESOLVED =
  'The plate is finished. The record is closed, the clock is frozen, and the Department thanks everyone for their patience. Well done, Magician.';

// 11 is coprime with 30, so every statement appears once per cycle, in an order
// that does not read as a plain list.
const STRIDE = 11;

export function bulletinForDay(day, { resolved = false } = {}) {
  if (!Number.isInteger(day) || day < 0) throw new RangeError('day must be a non-negative integer.');
  if (resolved) return { kind: 'resolved', day, label: `Final bulletin · Day ${day}`, text: RESOLVED };
  const label = `Daily bulletin · Day ${day}`;
  if (MILESTONES.has(day)) return { kind: 'milestone', day, label, text: MILESTONES.get(day) };
  if (day >= COUNTDOWN_FROM && day < COUNTDOWN_TARGET) {
    const left = COUNTDOWN_TARGET - day;
    return {
      kind: 'countdown', day, label,
      text: `${left} ${left === 1 ? 'day' : 'days'} to day ${COUNTDOWN_TARGET}. The Department would prefer to cancel the countdown.`,
    };
  }
  return { kind: 'rotation', day, label, text: ROTATION[(day * STRIDE) % ROTATION.length] };
}

export function bulletinAt(incident, nowMs) {
  const day = Math.floor(elapsedAt(incident, nowMs) / DAY_MS);
  return bulletinForDay(day, { resolved: incident.resolvedAt !== null });
}
