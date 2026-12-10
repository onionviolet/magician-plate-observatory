# The Plate Observatory

A live counter for how long it has been since The Magician finished a plate of food. **The start time is an estimate, and I'm running a proper observatory on a joke.**

Live at https://onionviolet.github.io/magician-plate-observatory/

![The counter, at 74 days and climbing](docs/assets/screenshot.png)

## Huh?

The Magician reported that their last finished plate was "3 or 4 days ago," on September 19, 2026. I thought that deserved better than a group chat message, so it's a static site with a counter, a milestone forecast and a very serious tone. It's for anyone who wants to watch the plate situation develop, and mostly for The Magician, who knows what they did.

## The fun parts

- The main number says **at least**, because the report was "3 or 4 days," so it counts from the conservative three-day bound. The time of day is just an anchor, and the site says so.
- It keeps counting after you close the tab: the elapsed time comes from timestamps, not from a timer that has to stay open.
- It syncs against the HTTP `Date` header of its own server, falls back to your device clock if that fails, and never lets a clock correction make the counter run backward.
- A daily bulletin: one deadpan statement per day, picked from the day count (it changes when the big number does), with special lines on milestone days and a countdown to day 100.
- Milestone forecasts, an incident chronology and a JSON export of the record. There is also a milliseconds field, which is pure theater.
- There is no reset button. The only way to end the incident is an owner-only GitHub Actions workflow that validates the timestamp, commits it and redeploys the site. Future, malformed, pre-report and duplicate resolutions are refused.
- Once resolved, the page freezes the final duration and switches to a resolved state. Tabs that are already open notice within a minute.
- No dependencies, no tracking, no third-party requests, no database, no paid hosting.

## How?

`site/incident.json` is the whole database. `site/clock.js` does the date math, `site/bulletin.js` picks the daily bulletin, `site/app.js` renders it, and `scripts/resolve.mjs` is what the resolve workflow runs. GitHub Pages serves only the `site/` folder, after tests and a schema check pass.

## Run it

You need Node 24 or later and Python 3. Nothing to install.

1. Run the checks:

   ```sh
   npm test
   npm run check
   ```

2. Serve the site and open http://localhost:4173:

   ```sh
   npm run serve
   ```

## Record a clean plate

1. Open the [Resolve magician incident](https://github.com/onionviolet/magician-plate-observatory/actions/workflows/resolve.yml) workflow.
2. Click **Run workflow** on `main`.
3. Enter when the plate was finished as an ISO timestamp with a timezone, like `2026-09-19T19:30:00-04:00`.

To fix the approximate start later, edit `site/incident.json` in a normal commit. Keep `earliestStartAt <= startAt <= reportedAt`, and update the explanatory text on the page too.

## Jank

- `npm test` currently has one failing test: "resolver rejects future and pre-report completions." A completion before the report is still rejected, but by the `startAt` check first, so the error message the test matches on never shows up. I haven't fixed the test yet.
- I wrote the resolve workflow and reviewed it by reading it. It has never run for real, because the plate is not finished.
- The plate artwork and the rising bars are illustrations. Nothing is watching anyone eat, and no food recognition is involved.

## License

None, all rights reserved.
