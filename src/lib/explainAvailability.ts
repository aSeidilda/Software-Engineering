import { minutesToLabel, type Minute } from "./timeUtils";
import type { AvailabilityResult } from "./availability";

export const EXPLAIN_TIMEOUT_MS = 4000;
export const MOCK_PROVIDER_LATENCY_MS = 150;

export type ReasonCode =
  | "invalid-interval"
  | "past-start"
  | "too-long"
  | "room-blocked"
  | "overlap"
  | "outside-hours"
  | "available";

const VALID_REASON_CODES: ReadonlySet<ReasonCode> = new Set([
  "invalid-interval",
  "past-start",
  "too-long",
  "room-blocked",
  "overlap",
  "outside-hours",
  "available",
]);

export interface ExplainInput {
  roomLabel: string;
  startTime: Minute;
  endTime: Minute;
  isAvailable: boolean;
  reasonCode: ReasonCode;
}

export interface ExplainResult {
  ok: true;
  text: string;
  generated: boolean;
}

export interface ExplainError {
  ok: false;
  error: string;
}

export type ExplainOutcome = ExplainResult | ExplainError;

function isFiniteMinute(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n <= 1440;
}

export function validateExplainInput(input: unknown): input is ExplainInput {
  if (typeof input !== "object" || input === null) return false;
  const r = input as Record<string, unknown>;
  if (typeof r.roomLabel !== "string" || r.roomLabel.trim() === "") return false;
  if (typeof r.startTime !== "number" || !isFiniteMinute(r.startTime)) return false;
  if (typeof r.endTime !== "number" || !isFiniteMinute(r.endTime)) return false;
  if (typeof r.isAvailable !== "boolean") return false;
  if (typeof r.reasonCode !== "string" || !VALID_REASON_CODES.has(r.reasonCode as ReasonCode)) return false;
  return true;
}

const EXPLANATIONS: Record<ReasonCode, (i: ExplainInput) => string> = {
  "invalid-interval": (i) =>
    `${i.roomLabel} cannot be booked for ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)} because the start must come before the end and both must be within 00:00–24:00.`,
  "past-start": (i) =>
    `${i.roomLabel} is free in that range, but the start (${minutesToLabel(i.startTime)}) must be after the current time.`,
  "too-long": (i) =>
    `${i.roomLabel} can only be booked for up to 120 minutes; ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)} is longer.`,
  "room-blocked": (i) =>
    `${i.roomLabel} is currently blocked and cannot be booked for ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)}.`,
  overlap: (i) =>
    `${i.roomLabel} already has a booking overlapping ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)}.`,
  "outside-hours": (i) =>
    `${i.roomLabel} is only available during campus hours (07:00–22:00); ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)} falls outside.`,
  available: (i) =>
    `${i.roomLabel} is available for ${minutesToLabel(i.startTime)}–${minutesToLabel(i.endTime)}. No existing bookings overlap.`,
};

export function reasonCodeFromResult(result: AvailabilityResult): ReasonCode {
  if (result.status === "available") return "available";
  const reasons = result.reasons.join(" ");
  if (reasons.includes("0 ≤ start < end ≤ 1440")) return "invalid-interval";
  if (reasons.includes("after the current time")) return "past-start";
  if (reasons.includes("120 minutes")) return "too-long";
  if (reasons.includes("blocked")) return "room-blocked";
  if (reasons.includes("Overlaps")) return "overlap";
  if (reasons.includes("campus hours")) return "outside-hours";
  return "invalid-interval";
}

export function buildExplainInput(
  roomLabel: string,
  start: Minute,
  end: Minute,
  result: AvailabilityResult
): ExplainInput {
  return {
    roomLabel,
    startTime: start,
    endTime: end,
    isAvailable: result.status === "available",
    reasonCode: reasonCodeFromResult(result),
  };
}

export function explainLocally(input: ExplainInput): string {
  const fn = EXPLANATIONS[input.reasonCode] ?? EXPLANATIONS["invalid-interval"];
  return fn(input);
}

export function fallbackExplanation(input: ExplainInput): string {
  return explainLocally(input);
}

function mockProvider(input: ExplainInput, latencyMs: number): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(explainLocally(input)), latencyMs);
  });
}

export async function explainWithTimeout(
  input: ExplainInput,
  timeoutMs: number = EXPLAIN_TIMEOUT_MS,
  providerLatencyMs: number = MOCK_PROVIDER_LATENCY_MS
): Promise<ExplainOutcome> {
  if (!validateExplainInput(input)) {
    return { ok: false, error: "Invalid input for explanation." };
  }
  try {
    const text = await Promise.race([
      mockProvider(input, providerLatencyMs),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), timeoutMs)
      ),
    ]);
    if (typeof text !== "string" || text.trim() === "") {
      return { ok: false, error: "Explanation was empty." };
    }
    return { ok: true, text, generated: true };
  } catch {
    return { ok: true, text: fallbackExplanation(input), generated: false };
  }
}
