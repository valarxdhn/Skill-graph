"use client";

import { useEffect, useRef, useState } from "react";
import { getConceptVideoStatus, startConceptVideo } from "../../services/api.js";

function formatVideoError(err) {
  const code = err?.code || "";
  if (code === "NETWORK_ERROR") {
    return "Backend unavailable: could not reach the SkillGraph server. Ensure the app server is running and retry.";
  }
  if (code === "AI_NOT_CONFIGURED" || code === "VIDEO_PERMISSION_DENIED") {
    return "Invalid or missing API key: Gemini Omni access was denied or GEMINI_API_KEY is not configured.";
  }
  if (code === "VIDEO_TIMEOUT" || code === "REQUEST_TIMEOUT") {
    return "Request timeout: Gemini Omni took too long to generate the video. Please retry.";
  }
  if (code === "INVALID_RESPONSE" || code === "VIDEO_OUTPUT_MISSING") {
    return "Invalid response format: the server returned an unreadable or empty video response.";
  }
  if (code === "VIDEO_RATE_LIMITED" || code === "REQUEST_RATE_LIMITED") {
    return err?.retryAfterSeconds
      ? `Gemini API rate limit: please retry in ${err.retryAfterSeconds} seconds.`
      : err?.message || "Gemini API rate limit reached. Please retry later.";
  }
  return err?.message || "Gemini API failure: could not generate concept video.";
}

export default function ConceptVideoPanel({
  subject,
  lessonTitle,
  conceptTitle,
  conceptExplanation,
  learnerLevel = "beginner",
  example = "",
  onAskAboutConcept,
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | generating | completed | failed
  const [videoUrl, setVideoUrl] = useState(null);
  const [cached, setCached] = useState(false);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function triggerGeneration(regenerate = false) {
    if (status === "generating") return;
    setOpen(true);
    setStatus("generating");
    setError(null);
    if (pollRef.current) clearInterval(pollRef.current);

    try {
      const job = await startConceptVideo({
        subject,
        lessonTitle,
        conceptTitle,
        conceptExplanation,
        learnerLevel,
        example,
        regenerate,
      });

      if (job.status === "completed") {
        setVideoUrl(job.videoUrl);
        setCached(Boolean(job.cached));
        setStatus("completed");
        return;
      }

      let consecutivePollErrors = 0;
      pollRef.current = setInterval(async () => {
        try {
          const update = await getConceptVideoStatus(job.jobId);
          consecutivePollErrors = 0;
          if (update.status === "completed") {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setVideoUrl(update.videoUrl);
            setCached(Boolean(update.cached));
            setStatus("completed");
          } else if (update.status === "failed") {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setStatus("failed");
            setError(formatVideoError(update.error));
          }
        } catch (pollErr) {
          consecutivePollErrors += 1;
          if (pollErr?.code === "NETWORK_ERROR" && consecutivePollErrors < 3) {
            return;
          }
          clearInterval(pollRef.current);
          pollRef.current = null;
          setStatus("failed");
          setError(formatVideoError(pollErr));
        }
      }, 2500);
    } catch (err) {
      setStatus("failed");
      setError(formatVideoError(err));
    }
  }

  return (
    <div className="pt-2">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Visualise this concept
        </button>
      ) : (
        <div className="mt-2 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold">Visual Concept Animation: {conceptTitle}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Powered by Gemini Omni (illustrative visual explanation)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-zinc-500 hover:underline dark:text-zinc-400"
            >
              Collapse
            </button>
          </div>

          {status === "idle" ? (
            <div className="space-y-2.5">
              <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                {conceptExplanation}
              </p>
              <button
                type="button"
                onClick={() => triggerGeneration(false)}
                className="min-h-9 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Generate Video
              </button>
            </div>
          ) : null}

          {status === "generating" ? (
            <div role="status" aria-live="polite" className="space-y-1.5 py-2 text-xs">
              <p className="font-medium">Generating short educational animation...</p>
              <p className="text-zinc-500 dark:text-zinc-400">
                Video generation can take 15–60 seconds. You can continue reading the lesson while
                it renders.
              </p>
            </div>
          ) : null}

          {status === "failed" && error ? (
            <div className="space-y-2 text-xs">
              <p className="text-red-700 dark:text-red-400">{error}</p>
              <button
                type="button"
                onClick={() => triggerGeneration(false)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Retry Video
              </button>
            </div>
          ) : null}

          {status === "completed" && videoUrl ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold">
                Visual Explanation {cached ? "(Cached)" : ""}
              </p>
              <video
                ref={videoRef}
                controls
                playsInline
                src={videoUrl}
                className="w-full max-w-xl rounded-xl border border-zinc-200 bg-black dark:border-zinc-800"
              />
              <div className="space-y-1">
                <p className="text-xs font-semibold">What this animation demonstrates</p>
                <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                  {conceptExplanation}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.currentTime = 0;
                      videoRef.current.play();
                    }
                  }}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  Replay video
                </button>
                <button
                  type="button"
                  onClick={() => triggerGeneration(true)}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  Regenerate video
                </button>
                {onAskAboutConcept ? (
                  <button
                    type="button"
                    onClick={() => onAskAboutConcept(conceptTitle)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Ask AI about this concept
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
