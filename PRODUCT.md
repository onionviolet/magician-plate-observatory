# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- The Magician, the subject of the joke, is who the site is mostly for. README: "mostly for The Magician, who knows what they did."
- Friends and group-chat members who want to watch the "plate situation" develop.
- The repository owner is the sole "keeper"; only the owner records a resolution, through a GitHub Actions workflow.
- Visitors arrive via a shared link, probably from a group chat. [inferred]

## Product Purpose
A live counter of how long it has been since The Magician finished a plate of food (last finished plate reported as "3 or 4 days ago" on 2026-09-19). A bit that treats a trivial event with disproportionate seriousness, replacing a group-chat message with something better. Success: people enjoy it and nudge The Magician to finish the plate; a resolved incident, which freezes the final duration, is the intended ending. [open] Success is not defined beyond that.

## Positioning
A deadpan "observatory" built on a real, specific, unverifiable personal claim. The joke depends on the site being technically careful and honest about its own uncertainty: the count is "at least", the start is a conservative estimate, the millisecond display is labeled theater, and the plate art is an illustration, not surveillance.

## Operating Context
- Single static site on GitHub Pages from `site/`, deployed on push to `main` after tests and a schema check.
- `site/incident.json` is the whole database (subject, reportedAt, earliestStartAt, startAt, basis, resolvedAt).
- The counter is computed from timestamps, so it keeps counting while the tab is closed; it calibrates against the server's HTTP Date header, falls back to the device clock, and never runs backward.
- Resolution only through the owner-run `Resolve magician incident` workflow, which validates the timestamp, commits and redeploys; it rejects future, malformed, pre-report and duplicate completions.
- Page: hero counter, telemetry cards (total seconds, next milestone, "official position"), incident chronology, JSON export of the record, and two dialogs (methodology, resolution protocol).

## Capabilities and Constraints
- No dependencies, tracking, third-party requests, database or paid hosting.
- Needs JavaScript for the live counter; a noscript note gives the start time and links to the record.
- One incident only (MP-001, subject "The Magician"). Multi-incident support is not built or requested. [inferred]
- Established terms: "at least", "conservative start", "incident", "observatory", "keeper", "resolution", "clean plate".
- Known gaps: one failing test (resolver rejects future and pre-report completions); the resolve workflow has never run for real.
- No license (all rights reserved).

## Brand Commitments
- Name: "The Plate Observatory". Incident ID "MP-001". Subject "The Magician". Lines such as "The plate remains." and "PLEASE FINISH THE PLATE."
- Voice: casual first-person README; mock-institutional, deadpan page voice ("Department of Unfinished Business").
- The ending is affectionate: the goal is a finished plate, not shaming the subject. [inferred]

## Evidence on Hand
- The one incident record in `site/incident.json` and `docs/assets/screenshot.png`.
- No testimonials, analytics or user counts; do not fabricate any.
- Nothing shows anyone actually watching a plate; copy must keep saying it is not surveillance.

## Product Principles
1. Honest about uncertainty: every claim stays true ("at least", estimated start, theater labeled as theater).
2. Deadpan commitment: the joke lands because the site is serious and correct on its own terms.
3. The record is the source of truth: the owner records the outcome in Git and the page cannot reset itself.
4. Light and self-contained: no tracking, accounts or dependencies; loads and counts anywhere.
5. Affectionate, not cruel: The Magician is in on the joke. [inferred]

## Accessibility & Inclusion
Markup evidence: skip link, `role="timer"` with a screen-reader text counter, labeled progress bar, dialogs with labeled close buttons, noscript fallback. [open] No stated standard.
