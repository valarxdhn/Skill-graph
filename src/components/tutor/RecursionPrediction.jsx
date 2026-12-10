import { useState } from "react";
import { buildRecursionFrames } from "../../lib/visualization/deterministicSteppers.js";

const calls = buildRecursionFrames().frames.filter(frame => frame.variables.returnVal !== undefined);

export default function RecursionPrediction() {
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState(null);
  const [feedback, setFeedback] = useState("");
  const frame = calls[step];

  function advance() {
    const returning = frame.items.at(-1);
    const value = frame.variables.returnVal;
    const caller = frame.items.at(-2);
    const reason = step === 0 ? "The base case returns 1." : frame.explanation;
    setFeedback((choice === returning ? "Correct. " : "You chose " + choice + ". ") +
      returning + " returns " + value + ". " + reason + " " +
      (caller ? caller + " can now finish its multiplication." : "The stack is empty."));
    setStep(step + 1);
    setChoice(null);
  }

  return (
    <section aria-label="Recursion prediction" className="space-y-3 rounded-2xl border p-4 sm:p-5">
      <h2 className="text-lg font-semibold">Predict the next return</h2>
      <p className="text-sm">Factorial walkthrough · fact(3) calls fact(2), which calls fact(1).</p>
      <p role="status" className="text-sm font-medium">{feedback}</p>
      {frame ? <>
        <p>Which call will return next?</p>
        <div className="grid gap-2" role="group" aria-label="Call stack, newest first">
          {frame.items.slice().reverse().map(call => (
            <button key={call} type="button" aria-pressed={choice === call} onClick={() => setChoice(call)}
              className="min-h-11 rounded-lg border px-3 text-left font-mono aria-pressed:ring-2 aria-pressed:ring-current">
              {call}
            </button>
          ))}
        </div>
        <button type="button" className="study-primary min-h-11 disabled:opacity-50" disabled={!choice} onClick={advance}>Advance one step</button>
      </> : <button type="button" className="study-secondary" onClick={() => { setStep(0); setFeedback(""); }}>Try again</button>}
    </section>
  );
}
