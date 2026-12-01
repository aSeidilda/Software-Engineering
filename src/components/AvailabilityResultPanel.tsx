import { useState, useEffect, useRef } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Sparkles, Loader2 } from "lucide-react";
import type { AvailabilityResult } from "@/lib/availability";
import { minutesToLabel, durationLabel } from "@/lib/timeUtils";
import type { Minute } from "@/lib/timeUtils";
import {
  buildExplainInput,
  explainWithTimeout,
  type ExplainOutcome,
} from "@/lib/explainAvailability";

interface Props {
  result: AvailabilityResult | null;
  start: Minute | null;
  end: Minute | null;
  roomLabel?: string;
}

type ExplainState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "done"; outcome: ExplainOutcome };

export default function AvailabilityResultPanel({ result, start, end, roomLabel }: Props) {
  const [explainState, setExplainState] = useState<ExplainState>({ phase: "idle" });
  const requestRef = useRef(0);

  // Reset explanation whenever the inputs that define it change, so a stale
  // explanation never sits next to a new availability result.
  useEffect(() => {
    requestRef.current += 1;
    setExplainState({ phase: "idle" });
  }, [result, start, end, roomLabel]);

  if (!result || start === null || end === null) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <AlertTriangle className="mx-auto h-6 w-6 text-slate-300" />
        <p className="mt-2 text-sm text-slate-400">
          Enter a start and end time to check availability.
        </p>
      </div>
    );
  }

  async function handleExplain() {
    if (!result || start === null || end === null) return;
    const token = ++requestRef.current;
    setExplainState({ phase: "loading" });
    const input = buildExplainInput(roomLabel ?? "This room", start, end, result);
    const outcome = await explainWithTimeout(input);
    if (token !== requestRef.current) return;
    setExplainState({ phase: "done", outcome });
  }

  const available = result.status === "available";

  return (
    <div className="space-y-4">
      {available ? (
        <div className="animate-fadeIn rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500">
              <CheckCircle2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-800">Available</p>
              <p className="text-sm text-emerald-600">
                {minutesToLabel(start)} – {minutesToLabel(end)} ({durationLabel(start, end)}) is open.
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-emerald-500">
            This is a prototype — no booking is saved or confirmed.
          </p>
        </div>
      ) : (
        <div className="animate-fadeIn rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-500">
              <XCircle className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-red-800">Unavailable</p>
              <p className="text-sm text-red-600">
                This time slot can&apos;t be booked.
              </p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-400" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Explain availability */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <button
          type="button"
          onClick={handleExplain}
          disabled={explainState.phase === "loading"}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {explainState.phase === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-blue-500" />
          )}
          Explain availability
        </button>

        {explainState.phase === "done" && (
          <div className="mt-3 rounded-lg border border-blue-100 bg-white p-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-500">
              Generated explanation
            </p>
            {explainState.outcome.ok ? (
              <>
                <p className="text-sm text-slate-700">{explainState.outcome.text}</p>
                {!explainState.outcome.generated && (
                  <p className="mt-2 text-xs text-slate-400">
                    The explanation service was unavailable; a local fallback was used.
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-red-600">
                {explainState.outcome.error}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-400">
              This explanation is generated from the deterministic check and is for guidance only.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
