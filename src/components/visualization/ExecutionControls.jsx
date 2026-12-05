"use client";

export default function ExecutionControls({
  currentIndex,
  totalFrames,
  isPlaying = false,
  speedMs = 1200,
  onSpeedChange,
  onTogglePlay,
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
        disabled={currentIndex === 0 && !isPlaying}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-700"
      >
        Reset
      </button>
      {onTogglePlay ? (
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={totalFrames <= 1}
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {isPlaying ? "Pause" : currentIndex >= totalFrames - 1 ? "Replay" : "Play"}
        </button>
      ) : null}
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
      {onSpeedChange ? (
        <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <span>Speed</span>
          <select
            value={speedMs}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            aria-label="Playback speed"
            className="rounded border border-zinc-300 bg-white px-1.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value={2000}>0.5x</option>
            <option value={1200}>1x</option>
            <option value={600}>2x</option>
          </select>
        </label>
      ) : null}
      <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
        Step {currentIndex + 1} of {totalFrames}
      </span>
    </div>
  );
}
