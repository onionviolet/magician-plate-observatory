import { readFile } from 'node:fs/promises';
import { validateIncident } from '../site/clock.js';
import { ROTATION, MILESTONES, RESOLVED } from '../site/bulletin.js';
const incident = validateIncident(JSON.parse(await readFile(new URL('../site/incident.json', import.meta.url), 'utf8')));
if (incident.resolvedAt && Date.parse(incident.resolvedAt) > Date.now()) throw new Error('Resolution cannot be in the future.');
for (const text of [...ROTATION, ...MILESTONES.values(), RESOLVED]) {
  if (text.includes('\u2014') || text.includes(' -- ')) throw new Error(`Bulletin copy contains a banned dash: ${text}`);
}
console.log(`Incident valid: ${incident.resolvedAt ? 'resolved' : 'active'}, conservative start ${incident.startAt}`);
