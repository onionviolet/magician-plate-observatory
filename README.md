# The Plate Observatory

Disproportionate infrastructure for one unfinished plate.

**Live site:** https://onionviolet.github.io/magician-plate-observatory/

The counter tracks how long it has been since **The Magician** finished a plate of food. The original report was “3 or 4 days ago,” received on September 19, 2026. The primary display uses the conservative three-day bound, September 16, 2026 at 06:49:19 UTC, and labels it **at least**. The underlying time of day is an anchor for the estimate, not a verified meal timestamp.

## Excessively serious features

- Live days, hours, minutes, seconds, and entirely theatrical milliseconds.
- UTC timestamps, monotonic in-session elapsed time, same-origin HTTP Date calibration, and automatic catch-up after a closed tab.
- Milestone forecasts, incident chronology, JSON report exports, reduced-motion support, responsive layout, accessible dialogs, and a source record under version control.
- Owner-only resolution through GitHub Actions, with timestamp validation and automatic redeployment. No public reset button.
- Zero runtime dependencies, no tracking, no third-party requests, no database, and no paid hosting.

## Record a clean plate

1. Open [Resolve magician incident](https://github.com/onionviolet/magician-plate-observatory/actions/workflows/resolve.yml).
2. Choose **Run workflow** on `main`.
3. Enter when the plate was finished as an ISO timestamp with timezone, such as `2026-09-19T19:30:00-04:00`.

The workflow refuses future, malformed, pre-report, or duplicate resolutions. It commits the completion time and deploys the site itself because commits from `GITHUB_TOKEN` do not trigger another push workflow. The public display freezes the completed incident, preserves the duration, and shows a resolved state. Already-open tabs check for the new record every minute while visible.

The workflow was statically reviewed; an actual resolution should only be run when the plate is finished. To correct the approximate start later, update `site/incident.json` through a reviewed Git commit, preserving `earliestStartAt <= startAt <= reportedAt` and updating the explanatory UI copy when the original report changes.

## Local development

Use Node 24 or later and Python 3. No dependency installation is needed.

```sh
npm test
npm run check
npm run serve
```

Open http://localhost:4173. The GitHub Pages workflow runs tests and schema checks before publishing only the `site/` directory.

## What “objective” means here

The arithmetic is timestamp subtraction. A day is exactly 86,400 seconds. The start is approximate and explicitly identified as such. HTTP Date is an approximate server/CDN clock with second-level granularity, calibrated every minute when the page is visible. Device time is the fallback. A monotonic session clock prevents an ordinary clock correction from making the live display move backward. If a device clock starts far ahead and network calibration is unavailable, a reload after reconnecting re-establishes the anchor. A recorded resolution intentionally replaces the growing count with the actual reported completion time.

The dashboard does not observe anyone eating. The plate artwork and tiny rising bars are illustrative. No camera access, food recognition, or actual magic is involved.

## Files

`site/incident.json` is the source of truth. `site/clock.js` contains pure date arithmetic. `site/app.js` handles rendering and data refresh. `scripts/resolve.mjs` validates owner updates. The workflows test and publish the static site using GitHub's [Pages workflow approach](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
