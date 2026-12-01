# Project memory

## Product intent & audience

- Smart Campus Room Availability Checker: lets users find available campus rooms for a time window with attendee capacity needs.
- Prototype/demo stage: no backend, no auth, fictional fixture data, client-side only.
- Acceptance criteria (AC1+) referenced in AGENTS.md include a "start must be after current time" rule and a notion of a fixed current time.

## Brand personality & voice

- Utility-focused campus tool; tone is neutral and informational.
- Error messages are direct and plain ("Enter a whole number").

## Visual design & UX direction

- Stack: Vite + React (JSX), Tailwind CSS, Lucide React icons; `@/` alias → `src/`.
- Key UI: `TimeRangeSelector` for start/duration/now inputs, `DayTimeline` for visual room availability bars, `RoomDetails` for booking lists.
- Time represented in minutes internally; rendered as `HH:MM` via `minutesToLabel`.
- Images sourced from Pexels (currently shared URL across all rooms).
- Result panel shows Available/Unavailable with matching room list.

## Decisions, constraints & rationale

- All data is static fixtures in `src/lib/data.ts` (rooms, bookings, images).
- Core logic: `checkAvailability`, `filterRooms`, time parsing utilities.
- Testing via Vitest; three test files: `availability.test.ts`, `assignment04.test.ts`, `baseline.test.ts`.
- `baseline.test.ts` writes `baseline-after.txt` to repo root as a side effect (flagged as a risk).
- `npm test` last reported 40 passing (pre-review; not re-run).
- No packages beyond template defaults; no `dangerouslySetInnerHTML`, no network writes, no secrets.

## Open questions & assumptions

- Should "current time" be user-editable or fixed per AGENTS.md? Currently freely editable, which can bypass the past-time rule.
- Will real organizer names or real data ever be used? Current public display of organizer names is a future privacy risk if so.
- Fixture staleness: room-102 blocked reason references Oct 15 but session date is 2026-11-11; demo data may need refresh.
- Duplicate room images and redundant `selectedBookings` prop in `RoomDetails` are maintainability debts to address.
- Unread this turn: `availability.test.ts`, `package.json`, lint/Vitest configs — review before edits.