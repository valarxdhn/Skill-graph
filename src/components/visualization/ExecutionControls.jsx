"use client";

export default function ExecutionControls({
  currentIndex,
  totalFrames,
  isPlaying = false,
  loop = false,
  speedMs = 1200,
  onToggleLoop,
  onSpeedChange,
  onSeek,
  onTogglePlay,
  onPrevious,
  onNext,
  onReset,
}) {
  if (!totalFrames) return null;
  return (
    <div className="space-y-3">
      {onSeek && totalFrames > 1 ? (
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">Timeline</span>
          <input
            type="range"
            min={0}
            max={totalFrames - 1}
            value={currentIndex}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Execution timeline"
            className="h-1.5 flex-1 cursor-pointer accent-zinc-900 dark:accent-zinc-100"
          />
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            {currentIndex + 1}/{totalFrames}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onReset}
          disabled={currentIndex === 0 && !isPlaying}
          title="Restart (R)"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-zinc-700"
        >
          Restart
        </button>
        {onTogglePlay ? (
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={totalFrames <= 1}
            title="Play / Pause (Space)"
            className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {isPlaying ? "Pause" : currentIndex >= totalFrames - 1 ? "Replay" : "Play"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentIndex === 0}
          title="Previous step (Left Arrow)"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-zinc-700"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex >= totalFrames - 1}
          title="Next step (Right Arrow)"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-zinc-700"
        >
          Next
        </button>

        {onToggleLoop ? (
          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loop}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              loop
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
            }`}
          >
            Loop
          </button>
        ) : null}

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
              <option value={800}>1.5x</option>
              <option value={500}>2x</option>
            </select>
          </label>
        ) : null}

        <span className="ml-auto text-[11px] text-zinc-500 dark:text-zinc-400">
          Space: Play · ←/→: Step · R: Restart
        </span>
      </div>
    </div>
  );
}
