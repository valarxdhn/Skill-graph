"use client";

import { useRef } from "react";

const CHAT_SUGGESTIONS = [
  "Explain this concept simply",
  "Give a simpler example",
  "Give me a hint",
  "Explain with a diagram",
  "Check my understanding",
  "Why does this code work?",
  "Compare this with a related concept",
];

export default function TutorChatPanel({ topic, chatHistory, chatInput, onChatInputChange, onSubmitChat, loading, action, retryCountdowns }) {
  const input = useRef(null);
  return (
      <section id="tutor-chat-panel" className="tutor-chat study-panel space-y-4">
          <div>
            <h2 className="text-base font-semibold">Ask your tutor</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Ask follow-up questions about {topic}. Answers cite retrieved sources when supported.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CHAT_SUGGESTIONS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => { onChatInputChange(prompt); input.current?.focus(); }}
                className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                {prompt}
              </button>
            ))}
          </div>

          {chatHistory.length > 0 ? (
            <ul className="space-y-3 text-sm">
              {chatHistory.map((msg, idx) => (
                <li
                  key={idx}
                  className={`rounded-xl border p-3.5 ${
                    msg.role === "student"
                      ? "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <p className="text-[11px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {msg.role === "student" ? "You" : "AI Tutor"}
                  </p>
                  <p className="mt-1 leading-6">{msg.text}</p>
                  {msg.citations?.length > 0 && <ul className="text-xs">{msg.citations.map(citation => <li key={citation}>{citation}</li>)}</ul>}
                  {msg.sourceNote ? (
                    <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {msg.sourceNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          <form onSubmit={onSubmitChat} className="flex gap-2">
            <input
              ref={input}
              value={chatInput}
              onChange={(e) => onChatInputChange(e.target.value)}
              placeholder={`Ask anything about ${topic}...`}
              aria-label="Question about the current lesson"
              className="min-w-0 min-h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={loading || Boolean(retryCountdowns.chat) || chatInput.trim().length < 2}
              className="min-h-10 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {loading && action === "chat" ? "Thinking..." : "Ask"}
            </button>
          </form>
        </section>
  );
}
