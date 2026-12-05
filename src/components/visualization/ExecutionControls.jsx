"use client";

export default function ExecutionControls({
  currentIndex,
  totalFrames,
  onPrevious,
  onNext,
  onReset,
}) {
  if (!totalFrames) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onReset}
        disabled={currentIndex === 0}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-700"
      >
        Reset
      </button>
      <button
        type="button"
        onClick={onPrevious}
        disabled={currentIndex === 0}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-700"
      >
        Previous step
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={currentIndex >= totalFrames - 1}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-700"
      >
        Next step
      </button>
      <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
        Step {currentIndex + 1} of {totalFrames}
      </span>
    </div>
  );
}
