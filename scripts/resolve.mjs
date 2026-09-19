import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { validateIncident } from '../site/clock.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const incidentPath = path.join(root, 'site', 'incident.json');
const completedAt = process.env.COMPLETED_AT;

if (!completedAt) {
  throw new Error('COMPLETED_AT is required.');
}

const incident = validateIncident(JSON.parse(await readFile(incidentPath, 'utf8')));
if (incident.resolvedAt !== null) {
  throw new Error('This incident is already resolved and cannot be overwritten.');
}

const resolutionProbe = validateIncident({ ...incident, resolvedAt: completedAt });
const completedMs = Date.parse(resolutionProbe.resolvedAt);
const reportedMs = Date.parse(incident.reportedAt);
if (completedMs < reportedMs) {
  throw new RangeError('completed_at cannot be before reportedAt.');
}
if (completedMs > Date.now()) {
  throw new RangeError('completed_at cannot be in the future.');
}

await writeFile(incidentPath, `${JSON.stringify({ ...incident, resolvedAt: completedAt }, null, 2)}\n`);
console.log(`Resolved The Magician incident at ${completedAt}.`);
