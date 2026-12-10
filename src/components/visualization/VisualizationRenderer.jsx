"use client";

import { useEffect, useState } from "react";
import ArrayVisualizer from "./ArrayVisualizer.jsx";
import CodeSyncPanel from "./CodeSyncPanel.jsx";
import ExecutionControls from "./ExecutionControls.jsx";
import GraphVisualizer from "./GraphVisualizer.jsx";
import HashTableVisualizer from "./HashTableVisualizer.jsx";
import LinkedListVisualizer from "./LinkedListVisualizer.jsx";
import MemoryFlowVisualizer from "./MemoryFlowVisualizer.jsx";
import OopDiagramVisualizer from "./OopDiagramVisualizer.jsx";
import SortingVisualizer from "./SortingVisualizer.jsx";
import SystemFlowVisualizer from "./SystemFlowVisualizer.jsx";
import TableSqlVisualizer from "./TableSqlVisualizer.jsx";
import TreeVisualizer from "./TreeVisualizer.jsx";
import UniversalVisualCanvas from "./UniversalVisualCanvas.jsx";
import VariableInspector from "./VariableInspector.jsx";

function RecursionStackVisualizer({ items = [], activeIndexes = [] }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);
  return (
    <div className="space-y-2" aria-label="Recursion call stack">
      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
        Call Stack (top = active frame)
      </p>
      <ol className="flex flex-col-reverse gap-1.5">
        {items.map((frameLabel, idx) => (
          <li
            key={`${idx}-${String(frameLabel)}`}
            className={`rounded-lg border px-3 py-2 font-mono text-xs ${
              activeSet.has(idx) || idx === items.length - 1
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            {String(frameLabel)}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function VisualizationRenderer({
  visualization,
  traceKind = "illustrative-not-executed",
  onAskAboutVisualization,
}) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? Boolean(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      : false
  );

  const isUniversalScene = visualization?.kind === "universal-scene";
  const totalFrames = isUniversalScene
    ? visualization?.steps?.length || 0
    : visualization?.frames?.length || 0;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReducedMotion(Boolean(event.matches));
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= totalFrames - 1) {
          if (loop) return 0;
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(timer);
  }, [isPlaying, totalFrames, speedMs, loop]);

  if (!totalFrames) return null;

  const safeIndex = Math.min(frameIndex, totalFrames - 1);
  const step = isUniversalScene ? visualization.steps[safeIndex] : null;
  const frame = isUniversalScene ? null : visualization.frames[safeIndex];
  const previousVariables = safeIndex > 0
    ? (isUniversalScene
        ? visualization.steps[safeIndex - 1]?.variables || null
        : visualization.frames[safeIndex - 1]?.variables || null)
    : null;
  const sourceCode = isUniversalScene ? "" : visualization.sourceCode || frame?.sourceCode || "";
  const type = isUniversalScene ? visualization.approach || "universal-scene" : visualization.type || "array";
  const isRealTrace = traceKind === "controlled-interpreter";
  const isDeterministicDemo = traceKind === "deterministic-demo";
  const isAiDynamic = traceKind === "ai-dynamic-illustration" || isUniversalScene;

  function handleTogglePlay() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (safeIndex >= totalFrames - 1) {
      setFrameIndex(0);
    }
    setIsPlaying(true);
  }

  function handleKeyDown(event) {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "Space") {
      event.preventDefault();
      handleTogglePlay();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setIsPlaying(false);
      setFrameIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setIsPlaying(false);
      setFrameIndex((index) => Math.min(totalFrames - 1, index + 1));
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      setIsPlaying(false);
      setFrameIndex(0);
    }
  }

  function renderPrimitive() {
    switch (type) {
      case "sorting":
        return <SortingVisualizer items={frame.items} activeIndexes={frame.activeIndexes} />;
      case "recursion":
        return <RecursionStackVisualizer items={frame.items} activeIndexes={frame.activeIndexes} />;
      case "linked-list":
        return (
          <LinkedListVisualizer
            items={frame.items}
            nodes={frame.nodes}
            activeIndexes={frame.activeIndexes}
          />
        );
      case "tree":
        return (
          <TreeVisualizer
            items={frame.items}
            nodes={frame.nodes}
            activeIndexes={frame.activeIndexes}
          />
        );
      case "graph":
        return (
          <GraphVisualizer
            items={frame.items}
            nodes={frame.nodes}
            edges={frame.edges}
            activeIndexes={frame.activeIndexes}
          />
        );
      case "memory-flow":
        return (
          <MemoryFlowVisualizer
            items={frame.items}
            activeIndexes={frame.activeIndexes}
            variables={frame.variables}
          />
        );
      case "hash-table":
        return <HashTableVisualizer items={frame.items} activeIndexes={frame.activeIndexes} />;
      case "sql-table":
        return <TableSqlVisualizer items={frame.items} activeIndexes={frame.activeIndexes} />;
      case "oop":
        return (
          <OopDiagramVisualizer
            nodes={frame.nodes}
            edges={frame.edges}
            items={frame.items}
            activeIndexes={frame.activeIndexes}
          />
        );
      case "system-flow":
        return <SystemFlowVisualizer items={frame.items} activeIndexes={frame.activeIndexes} />;
      default:
        return (
          <ArrayVisualizer
            items={frame.items}
            activeIndexes={frame.activeIndexes}
            mode={type}
          />
        );
    }
  }

  const playback = (
    <ExecutionControls
        currentIndex={safeIndex}
        totalFrames={totalFrames}
        isPlaying={isPlaying}
        loop={loop}
        speedMs={speedMs}
        onToggleLoop={() => setLoop((prev) => !prev)}
        onSpeedChange={setSpeedMs}
        onSeek={(idx) => {
          setIsPlaying(false);
          setFrameIndex(idx);
        }}
        onTogglePlay={handleTogglePlay}
        onReset={() => {
          setIsPlaying(false);
          setFrameIndex(0);
        }}
        onPrevious={() => {
          setIsPlaying(false);
          setFrameIndex((index) => Math.max(0, index - 1));
        }}
        onNext={() => {
          setIsPlaying(false);
          setFrameIndex((index) => Math.min(totalFrames - 1, index + 1));
        }}
      />
  );

  return (
    <section
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={isRealTrace ? "Controlled execution trace" : "Interactive visualization"}
      className="visual-player min-w-0 space-y-4 rounded-xl border border-zinc-200 bg-white p-3 sm:p-5 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div>
        <h2 className="font-semibold">
          {isRealTrace
            ? "Controlled execution trace"
            : isDeterministicDemo
              ? "Deterministic concept walkthrough"
              : isAiDynamic
                ? visualization.title || "AI-generated dynamic visual explanation"
                : "Illustrative state visualization"}{" "}
          {!isUniversalScene && `(${type})`}
        </h2>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          {isRealTrace
            ? "Generated by SkillGraph's controlled JavaScript subset interpreter (bounded steps, no arbitrary server execution)."
            : isDeterministicDemo
              ? "Deterministic step-by-step concept visualization with synchronized pseudocode or code."
              : isUniversalScene ? "AI-generated concept walkthrough" : "AI-generated conceptual illustration; it is not the result of program execution."}
        </p>
        {isUniversalScene && visualization.explanation ? (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{visualization.explanation}</p>
        ) : null}
      </div>

      {isUniversalScene ? (
        <div className="space-y-4">
          <label className="grid gap-1 text-sm font-medium">
            Explore a step
            <select value={safeIndex} onChange={event => {
              setIsPlaying(false);
              setFrameIndex(Number(event.target.value));
            }} className="min-h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-transparent px-2 dark:border-zinc-700">
              {visualization.steps.map((item, index) => <option key={index} value={index}>{index + 1}. {item.title}</option>)}
            </select>
          </label>
          {playback}
          <h3 aria-live={isPlaying ? "off" : "polite"} className="text-base font-semibold">{step.title}</h3>
          <UniversalVisualCanvas
            onPause={() => setIsPlaying(false)}
            spec={visualization}
            stepIndex={safeIndex}
            reducedMotion={reducedMotion}
            onAskAboutVisualization={onAskAboutVisualization}
          />
          <VariableInspector
            variables={step.variables}
            previousVariables={previousVariables}
            output={step.output}
          />
          {safeIndex === totalFrames - 1 && visualization.finalState ? (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-semibold">Final State & Key Takeaway</p>
              <p className="mt-0.5 text-zinc-700 dark:text-zinc-300">
                {visualization.finalState.summary} — {visualization.finalState.takeaway}
              </p>
            </div>
          ) : null}
        </div>
      ) : (
        <div aria-live="polite" className="space-y-3">
          <p className="text-sm font-medium">
            Frame {safeIndex + 1} of {totalFrames}: {frame.label}
          </p>
          {frame.explanation ? (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{frame.explanation}</p>
          ) : null}
          {sourceCode ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <CodeSyncPanel sourceCode={sourceCode} activeLine={frame.line ?? null} />
              <div className="space-y-3">
                {renderPrimitive()}
                <VariableInspector
                  variables={frame.variables}
                  previousVariables={previousVariables}
                  callStack={frame.callStack || []}
                  output={frame.output}
                />
              </div>
            </div>
          ) : (
            <>
              {renderPrimitive()}
              <VariableInspector
                variables={frame.variables}
                previousVariables={previousVariables}
                callStack={frame.callStack || []}
                output={frame.output}
              />
            </>
          )}
        </div>
      )}

      {!isUniversalScene && playback}
    </section>
  );
}
