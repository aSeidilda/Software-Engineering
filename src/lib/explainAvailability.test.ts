import { describe, it, expect } from "vitest";
import { checkAvailability, type Room, type Booking } from "./availability";
import {
  buildExplainInput,
  validateExplainInput,
  explainLocally,
  fallbackExplanation,
  reasonCodeFromResult,
  explainWithTimeout,
} from "./explainAvailability";

const NOW = 540;

function makeBooking(start: number, end: number): Booking {
  return { id: `b-${start}-${end}`, title: "Existing Booking", organizer: "Staff", start, end };
}

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: "room-test",
    name: "Test Room",
    building: "Test Building",
    floor: 1,
    capacity: 20,
    type: "Lab",
    blocked: false,
    image: "",
    facilities: [],
    bookings: [makeBooking(600, 660)],
    ...overrides,
  };
}

describe("validateExplainInput", () => {
  it("accepts a well-formed input", () => {
    expect(
      validateExplainInput({
        roomLabel: "Test Room",
        startTime: 540,
        endTime: 600,
        isAvailable: true,
        reasonCode: "available",
      })
    ).toBe(true);
  });

  it("rejects empty roomLabel", () => {
    expect(
      validateExplainInput({
        roomLabel: "  ",
        startTime: 540,
        endTime: 600,
        isAvailable: true,
        reasonCode: "available",
      })
    ).toBe(false);
  });

  it("rejects out-of-range minutes", () => {
    expect(
      validateExplainInput({
        roomLabel: "R",
        startTime: -1,
        endTime: 600,
        isAvailable: true,
        reasonCode: "available",
      })
    ).toBe(false);
  });

  it("rejects non-object input", () => {
    expect(validateExplainInput(null)).toBe(false);
    expect(validateExplainInput("x")).toBe(false);
  });

  it("rejects non-boolean isAvailable", () => {
    expect(
      validateExplainInput({
        roomLabel: "R",
        startTime: 540,
        endTime: 600,
        isAvailable: "yes",
        reasonCode: "available",
      })
    ).toBe(false);
  });

  it("rejects unknown reasonCode", () => {
    expect(
      validateExplainInput({
        roomLabel: "R",
        startTime: 540,
        endTime: 600,
        isAvailable: true,
        reasonCode: "bogus",
      })
    ).toBe(false);
  });

  it("rejects non-string reasonCode", () => {
    expect(
      validateExplainInput({
        roomLabel: "R",
        startTime: 540,
        endTime: 600,
        isAvailable: true,
        reasonCode: 123,
      })
    ).toBe(false);
  });
});

describe("reasonCodeFromResult", () => {
  it("maps available result", () => {
    const room = makeRoom();
    const res = checkAvailability(room, 660, 720, NOW);
    expect(reasonCodeFromResult(res)).toBe("available");
  });

  it("maps overlap result", () => {
    const room = makeRoom();
    const res = checkAvailability(room, 630, 690, NOW);
    expect(reasonCodeFromResult(res)).toBe("overlap");
  });

  it("maps blocked result", () => {
    const room = makeRoom({ blocked: true, bookings: [] });
    const res = checkAvailability(room, 660, 720, NOW);
    expect(reasonCodeFromResult(res)).toBe("room-blocked");
  });

  it("maps too-long result", () => {
    const room = makeRoom();
    const res = checkAvailability(room, 720, 841, NOW);
    expect(reasonCodeFromResult(res)).toBe("too-long");
  });

  it("maps past-start result", () => {
    const room = makeRoom();
    const res = checkAvailability(room, 540, 570, NOW);
    expect(reasonCodeFromResult(res)).toBe("past-start");
  });

  it("maps outside-hours result", () => {
    const room = makeRoom({ bookings: [] });
    const res = checkAvailability(room, 1300, 1380, NOW);
    expect(reasonCodeFromResult(res)).toBe("outside-hours");
  });
});

describe("explainLocally", () => {
  it("produces a non-empty string for available", () => {
    const text = explainLocally({
      roomLabel: "Test Room",
      startTime: 660,
      endTime: 720,
      isAvailable: true,
      reasonCode: "available",
    });
    expect(text.length).toBeGreaterThan(10);
    expect(text).toContain("Test Room");
  });

  it("includes room label in blocked explanation", () => {
    const text = explainLocally({
      roomLabel: "Lab 9",
      startTime: 660,
      endTime: 720,
      isAvailable: false,
      reasonCode: "room-blocked",
    });
    expect(text).toContain("Lab 9");
    expect(text).toContain("blocked");
  });
});

describe("fallbackExplanation", () => {
  it("returns the same text as explainLocally", () => {
    const input = {
      roomLabel: "R",
      startTime: 540,
      endTime: 600,
      isAvailable: true,
      reasonCode: "available" as const,
    };
    expect(fallbackExplanation(input)).toBe(explainLocally(input));
  });
});

describe("explainWithTimeout", () => {
  it("returns ok with text for valid input", async () => {
    const outcome = await explainWithTimeout({
      roomLabel: "Test Room",
      startTime: 660,
      endTime: 720,
      isAvailable: true,
      reasonCode: "available",
    });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.text.length).toBeGreaterThan(0);
      expect(outcome.generated).toBe(true);
    }
  });

  it("returns error for invalid input", async () => {
    const outcome = await explainWithTimeout({
      roomLabel: "",
      startTime: 660,
      endTime: 720,
      isAvailable: true,
      reasonCode: "available",
    });
    expect(outcome.ok).toBe(false);
  });

  it("uses fallback on timeout", async () => {
    const input = {
      roomLabel: "Test Room",
      startTime: 660,
      endTime: 720,
      isAvailable: true,
      reasonCode: "available" as const,
    };
    const outcome = await explainWithTimeout(input, 10, 200);
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.generated).toBe(false);
      expect(outcome.text).toBe(fallbackExplanation(input));
    }
  });
});

describe("buildExplainInput", () => {
  it("constructs input from an available result", () => {
    const room = makeRoom();
    const res = checkAvailability(room, 660, 720, NOW);
    const input = buildExplainInput("Test Room", 660, 720, res);
    expect(input.isAvailable).toBe(true);
    expect(input.reasonCode).toBe("available");
    expect(validateExplainInput(input)).toBe(true);
  });

  it("constructs input from an unavailable result", () => {
    const room = makeRoom({ blocked: true, bookings: [] });
    const res = checkAvailability(room, 660, 720, NOW);
    const input = buildExplainInput("Test Room", 660, 720, res);
    expect(input.isAvailable).toBe(false);
    expect(input.reasonCode).toBe("room-blocked");
  });
});
