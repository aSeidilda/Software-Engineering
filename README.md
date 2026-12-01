# Smart Campus — Room Availability Checker

A lightweight room-booking validation and availability checking module developed for the **Software Engineering** course (Practice #13: Team Workflow and Collaboration).

## Overview

The system validates room reservation requests against fictional booking data and enforces shared business rules without mutating existing records.

### Acceptance Criteria
- **AC1:** Start time must be in the future.
- **AC2:** Booking duration must be greater than `0` and less than or equal to `120` minutes (`0 < duration <= 120`).
- **AC3:** Overlapping bookings for the same room are marked as unavailable.
- **AC4:** Blocked or restricted rooms are marked as unavailable.
- **AC5:** Validation output is clear and existing bookings remain unchanged.
- **AC6:** Invalid inputs return clear, human-readable feedback messages.

## Project Structure

```text
├── src/ / booking.py      # Core room availability and validation logic
├── tests/                 # Unit and regression test suite
├── .gitignore             # Ignored environment, cache, and build files
└── README.md              # Setup and test execution guide