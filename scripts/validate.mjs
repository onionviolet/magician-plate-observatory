import { readFile } from 'node:fs/promises';
import { validateIncident } from '../site/clock.js';
const incident = validateIncident(JSON.parse(await readFile(new URL('../site/incident.json', import.meta.url), 'utf8')));
if (incident.resolvedAt && Date.parse(incident.resolvedAt) > Date.now()) throw new Error('Resolution cannot be in the future.');
console.log(`Incident valid: ${incident.resolvedAt ? 'resolved' : 'active'}, conservative start ${incident.startAt}`);
