# AGENTS.md

## Project
Smart Campus room availability checker. Several fictional rooms, fictional bookings. The current time is an editable input and is the reference for AC1. Availability decision only.

## Key files
- Booking rules: `src/lib/availability.ts` (`checkAvailability`, `intervalsOverlap`)
- Time helpers: `src/lib/timeUtils.ts` (`minutesToLabel`, `labelToMinutesRaw`, `isInvalidInterval`)
- Room filtering: `src/lib/roomFilter.ts` (`filterRooms`; capacity and equipment only)
- Fixtures: `src/lib/data.ts` (`ROOMS`)
- UI: `src/App.tsx`, `src/components/`
- Tests: `src/lib/*.test.ts` (Vitest)

## Constraints
- Preserve AC1–AC6 behavior exactly (see below).
- No backend, login, database, external deployment, or saved booking creation.
- Keep the existing UI layout and visible text.
- No secrets or credentials in the repo.
- Do not add new external requests; existing fixture images are the only ones.

## Acceptance criteria
- AC1: reject start >= end and start times at or before the entered current time.
- AC2: reject durations longer than 120 minutes.
- AC3: reject a blocked room.
- AC4: reject overlaps; bookings touching only at endpoints are allowed.
- AC5: do not mutate booking data or fixtures.
- AC6: keep clear desktop/mobile feedback reasons.

## Engineering rules
- Prefer pure functions and minimal changes.
- Use at most 2 justified design patterns.
- Do not mutate booking fixtures.
- Do not delete or weaken existing test assertions.
- Tests must not write files into the repo.

## Forbidden actions
- No external deployments or publishing.
- No secrets, credentials, or real personal data in code, fixtures, or logs.
- Do not add backend, login, or database dependencies.

## Review gates
- Propose changes as a diff. Do not apply them until a human approves.
- Before proposing acceptance, run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`. Report every result, including failures.

## Verification commands
- `npm test` (Vitest)
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Reporting
Report changed files, the rationale for each change, and the test output (pass/fail counts).