"use client";

import { lazy, Suspense, useMemo, useState } from "react";
import { motion } from "motion/react";

const Universal3DCanvas = lazy(() => import("./Universal3DCanvas.jsx"));

function resolveObjectsAtStep(spec, stepIndex) {
  const map = new Map();
  for (const obj of spec.objects) {
    map.set(obj.id, {
      ...obj,
      state: "default",
      properties: { ...(obj.properties || {}) },
    });
  }

  for (let i = 0; i <= stepIndex && i < spec.steps.length; i += 1) {
    const step = spec.steps[i];
    const isCurrent = i === stepIndex;
    for (const [objId, update] of Object.entries(step.objectUpdates || {})) {
      const existing = map.get(objId);
      if (!existing) continue;
      map.set(objId, {
        ...existing,
        ...(update.value !== undefined ? { value: update.value } : {}),
        ...(update.subtitle !== undefined ? { subtitle: update.subtitle } : {}),
        ...(update.position ? { position: update.position } : {}),
        properties: {
          ...(existing.properties || {}),
          ...(update.properties || {}),
        },
        state: isCurrent ? update.state || "changed" : "default",
      });
    }
    if (isCurrent) {
      for (const activeId of step.activeObjectIds || []) {
        const existing = map.get(activeId);
        if (existing && existing.state === "default") {
          map.set(activeId, { ...existing, state: "active" });
        }
      }
    }
  }

  return Array.from(map.values());
}

function shapeClass(kind) {
  switch (kind) {
    case "circle":
    case "sphere":
      return "rounded-full";
    case "pill":
      return "rounded-2xl";
    case "diamond":
      return "rounded-md border-dashed";
    default:
      return "rounded-xl";
  }
}

function stateClass(state, isSelected) {
  if (isSelected) {
    return "border-zinc-900 bg-zinc-900 text-white ring-2 ring-zinc-400 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900";
  }
  switch (state) {
    case "active":
    case "changed":
      return "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900";
    case "success":
      return "border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100";
    case "error":
      return "border-red-600 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/60 dark:text-red-100";
    case "dimmed":
      return "border-zinc-200 bg-zinc-50 opacity-55 dark:border-zinc-800 dark:bg-zinc-900";
    default:
      return "border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100";
  }
}

export default function UniversalVisualCanvas({
  spec,
  stepIndex = 0,
  reducedMotion = false,
  onPause,
  onAskAboutVisualization,
}) {
  const [selectedObjectId, setSelectedObjectId] = useState(null);
  const [force2D, setForce2D] = useState(false);
  const [compareBeforeAfter, setCompareBeforeAfter] = useState(false);
  const [paramValues, setParamValues] = useState(() => {
    const initial = {};
    for (const p of spec.parameters || []) {
      initial[p.id] = p.defaultValue;
    }
    return initial;
  });

  const currentStep = spec.steps[Math.min(stepIndex, spec.steps.length - 1)];
  const currentObjects = useMemo(
    () => resolveObjectsAtStep(spec, stepIndex),
    [spec, stepIndex]
  );
  const previousObjects = useMemo(
    () => (stepIndex > 0 ? resolveObjectsAtStep(spec, stepIndex - 1) : null),
    [spec, stepIndex]
  );

  const selectedObject = currentObjects.find((o) => o.id === selectedObjectId) || null;
  const previousSelectedObject =
    previousObjects?.find((o) => o.id === selectedObjectId) || null;

  const is3D = (spec.layout === "scene-3d" || spec.approach === "scene-3d") && !force2D;
  const activeRelSet = new Set(currentStep?.activeRelationshipIndexes || []);

  const containerMap = useMemo(() => {
    const groups = new Map();
    for (const c of spec.containers || []) {
      groups.set(c.id, { container: c, objects: [] });
    }
    const ungrouped = [];
    for (const obj of currentObjects) {
      if (obj.containerId && groups.has(obj.containerId)) {
        groups.get(obj.containerId).objects.push(obj);
      } else {
        ungrouped.push(obj);
      }
    }
    return { groups: Array.from(groups.values()), ungrouped };
  }, [spec.containers, currentObjects]);

  const changes = !compareBeforeAfter || !previousObjects ? [] : currentObjects.flatMap((obj, index) => {
    const previous = previousObjects[index];
    const fields = item => ({ ...item.properties, value: item.value, description: item.subtitle });
    const before = fields(previous);
    return Object.entries(fields(obj)).filter(([key, value]) => value !== before[key]).map(([key, value]) => (
      <li key={obj.id + ":" + key}>{obj.label} · {key}: {String(before[key] ?? "unset")} → {String(value)}</li>
    ));
  });

  function renderObjectCard(obj) {
    const isSelected = obj.id === selectedObjectId;
    const prevObj = compareBeforeAfter
      ? previousObjects?.find((p) => p.id === obj.id)
      : null;

    return (
      <motion.button
        key={obj.id}
        type="button"
        layout={!reducedMotion}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
        aria-pressed={isSelected}
        onClick={() => { onPause?.(); setSelectedObjectId(isSelected ? null : obj.id); }}
        className={`min-w-0 max-w-full break-words border px-3.5 py-2.5 text-left transition-colors ${shapeClass(
          obj.kind
        )} ${stateClass(obj.state, isSelected)}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase opacity-65">{obj.kind}</span>
          {obj.state !== "default" ? (
            <span className="text-[10px] font-semibold uppercase opacity-80">{obj.state}</span>
          ) : null}
        </div>
        <p className="mt-0.5 text-sm font-semibold">{obj.label}</p>
        {obj.value !== undefined ? (
          <p className="mt-1 font-mono text-xs">
            {prevObj && prevObj.value !== undefined && prevObj.value !== obj.value ? (
              <span>
                <span className="line-through opacity-60">{String(prevObj.value)}</span> →{" "}
                {String(obj.value)}
              </span>
            ) : (
              String(obj.value)
            )}
          </p>
        ) : null}
        {obj.subtitle ? <p className="mt-0.5 text-[11px] opacity-75">{obj.subtitle}</p> : null}
      </motion.button>
    );
  }

  return (
    <div className="space-y-4" aria-label={spec.accessibilityDescription}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="text-sm font-medium">Select an object to inspect it</span>
        <div className="flex flex-wrap items-center gap-2">
          {stepIndex > 0 ? (
            <button
              type="button"
              aria-pressed={compareBeforeAfter}
              onClick={() => { onPause?.(); setCompareBeforeAfter((prev) => !prev); }}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                compareBeforeAfter
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                  : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {compareBeforeAfter ? "Comparing Before/After" : "Compare Before/After"}
            </button>
          ) : null}
          {force2D ? (
            <button
              type="button"
              onClick={() => setForce2D(false)}
              className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium dark:border-zinc-800"
            >
              Restore 3D View
            </button>
          ) : null}
        </div>
      </div>

      {/* Safe student-adjustable parameters */}
      {spec.parameters?.length ? (
        <div className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-2">
          {spec.parameters.map((param) => (
            <label key={param.id} className="space-y-1 text-xs">
              <span className="flex items-center justify-between font-medium">
                <span>{param.label}</span>
                <span className="font-mono">
                  {paramValues[param.id]}
                  {param.unit ? ` ${param.unit}` : ""}
                </span>
              </span>
              <input
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={paramValues[param.id] ?? param.defaultValue}
                onChange={(e) =>
                  setParamValues((prev) => ({ ...prev, [param.id]: Number(e.target.value) }))
                }
                className="w-full accent-zinc-900 dark:accent-zinc-100"
              />
            </label>
          ))}
        </div>
      ) : null}

      {/* Main Dynamic Canvas (3D or Universal 2D/Flow/Container layout) */}
      {is3D ? (
        <Suspense
          fallback={
            <div className="rounded-xl border border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
              Loading 3D scene...
            </div>
          }
        >
          <Universal3DCanvas
            objects={currentObjects}
            relationships={spec.relationships}
            activeIds={currentStep?.activeObjectIds || []}
            selectedObjectId={selectedObjectId}
            onSelectObject={(id) => { onPause?.(); setSelectedObjectId(prev => prev === id ? null : id); }}
            onFallback2D={() => setForce2D(true)}
          />
        </Suspense>
      ) : (
        <div className="visual-stage space-y-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          {containerMap.groups.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {containerMap.groups.map(({ container, objects }) => (
                <div
                  key={container.id}
                  className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50"
                >
                  <div>
                    <p className="text-xs font-semibold">{container.label}</p>
                    {container.description ? (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {container.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">{objects.map(renderObjectCard)}</div>
                </div>
              ))}
            </div>
          ) : null}

          {containerMap.ungrouped.length > 0 ? (
            <div
              className={
                spec.layout === "flow-vertical" || spec.layout === "timeline"
                  ? "flex flex-col items-start gap-2"
                  : spec.layout === "grid" || spec.layout === "comparison"
                    ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                    : "flex flex-wrap items-center gap-3"
              }
            >
              {containerMap.ungrouped.map(renderObjectCard)}
            </div>
          ) : null}

          {spec.relationships?.length ? (
            <div className="space-y-1.5 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Relationships & Flow
              </p>
              <div className="flex flex-wrap gap-2">
                {spec.relationships.map((rel, idx) => {
                  const fromObj = currentObjects.find((o) => o.id === rel.from);
                  const toObj = currentObjects.find((o) => o.id === rel.to);
                  const isActiveRel = activeRelSet.has(idx);
                  return (
                    <span
                      key={rel.id || `${rel.from}-${rel.to}-${idx}`}
                      className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                        isActiveRel
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                          : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                      }`}
                    >
                      <button type="button" className="font-medium underline underline-offset-2" aria-pressed={selectedObjectId === rel.from} onClick={() => { onPause?.(); setSelectedObjectId(rel.from); }}>{fromObj?.label || rel.from}</button>
                      <span>{rel.style === "bidirectional" ? "↔" : "→"}</span>
                      <button type="button" className="font-medium underline underline-offset-2" aria-pressed={selectedObjectId === rel.to} onClick={() => { onPause?.(); setSelectedObjectId(rel.to); }}>{toObj?.label || rel.to}</button>
                      {rel.label ? <span className="opacity-75">({rel.label})</span> : null}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {compareBeforeAfter && previousObjects && <section className="rounded-xl border p-3 text-sm" aria-label="State comparison">
        <h4 className="font-semibold">Changes since the previous step</h4>
        {changes.length ? <ul>{changes}</ul> : <p>No value, property or description changed.</p>}
      </section>}
      {/* Selected Object Inspector */}
      {selectedObject ? (
        <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-3.5 text-xs dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold">
              Inspecting: {selectedObject.label} ({selectedObject.kind})
            </p>
            <button
              type="button"
              onClick={() => setSelectedObjectId(null)}
              className="underline underline-offset-2 opacity-75 hover:opacity-100"
            >
              Close
            </button>
          </div>
          {selectedObject.value !== undefined ? (
            <p className="mt-1 font-mono">
              Value: {String(selectedObject.value)}
              {previousSelectedObject &&
              previousSelectedObject.value !== undefined &&
              previousSelectedObject.value !== selectedObject.value
                ? ` (was ${String(previousSelectedObject.value)})`
                : ""}
            </p>
          ) : null}
          {selectedObject.properties && Object.keys(selectedObject.properties).length > 0 ? (
            <dl className="mt-2 grid gap-1 sm:grid-cols-2">
              {Object.entries(selectedObject.properties).map(([k, v]) => (
                <div key={k} className="flex justify-between rounded bg-white px-2 py-1 dark:bg-zinc-950">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="font-mono font-medium">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}

      {/* Synchronized Pedagogical Step Breakdown */}
      {currentStep ? (
        <div className="grid gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">What changed</p>
            <p className="mt-0.5 text-zinc-700 dark:text-zinc-300">{currentStep.whatChanged}</p>
          </div>
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">Why it changed</p>
            <p className="mt-0.5 text-zinc-700 dark:text-zinc-300">{currentStep.whyItChanged}</p>
          </div>
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">What to notice</p>
            <p className="mt-0.5 text-zinc-700 dark:text-zinc-300">{currentStep.whatToNotice}</p>
          </div>
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">Concept connection</p>
            <p className="mt-0.5 text-zinc-700 dark:text-zinc-300">
              {currentStep.conceptLink}
            </p>
          </div>
        </div>
      ) : null}

      {stepIndex < spec.steps.length - 1 && (
        <Prediction key={currentStep.id + stepIndex} step={currentStep} next={spec.steps[stepIndex + 1]} objects={spec.objects} onPause={onPause} />
      )}

      {/* Inline AI Tutor Follow-Up Triggers */}
      {onAskAboutVisualization ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Ask AI about this step:
          </span>
          {[
            "Explain what is happening here",
            "Why did this change?",
            ...(selectedObject
              ? [`What does "${selectedObject.label}" represent?`]
              : []),
            "Explain it using a simpler example",
          ].map((promptText) => (
            <button
              key={promptText}
              type="button"
              onClick={() =>
                onAskAboutVisualization(promptText, {
                  title: spec.title,
                  approach: spec.approach,
                  stepIndex,
                  stepTitle: currentStep?.title,
                  whatChanged: currentStep?.whatChanged,
                  whyItChanged: currentStep?.whyItChanged,
                  selectedObject: selectedObject
                    ? `${selectedObject.label}${
                        selectedObject.value !== undefined ? ` = ${selectedObject.value}` : ""
                      }`
                    : undefined,
                })
              }
              className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              {promptText}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Prediction({ step, next, objects, onPause }) {
  const [pick, setPick] = useState(null);
  const targets = objects.filter(obj => next.activeObjectIds?.includes(obj.id));
  const canPick = targets.length > 0 && targets.length < objects.length;
  const [revealed, setRevealed] = useState(false);
  return (
    <details onToggle={event => { if (event.currentTarget.open) onPause?.(); }}
      className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
      <summary className="cursor-pointer py-2 font-semibold">Predict the next step</summary>
      {canPick && <fieldset className="my-3">
        <legend>Which object will be in focus in the next step?</legend>
        <div className="mt-2 flex flex-wrap gap-2">{objects.map(obj =>
          <button key={obj.id} type="button" className="study-secondary aria-pressed:ring-2" aria-pressed={pick === obj.id}
            onClick={() => { setPick(obj.id); setRevealed(false); }}>{obj.label}</button>)}</div>
      </fieldset>}
      <label className="mt-2 grid gap-2">What do you think happens next?
        <textarea rows={2} className="w-full rounded-lg border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
      </label>
      <button type="button" aria-expanded={revealed} onClick={() => setRevealed(!revealed)} className="study-secondary mt-2">
        {revealed ? "Hide explanation" : "Reveal explanation"}
      </button>
      {revealed && <p className="mt-2 leading-relaxed">{pick && (targets.some(obj => obj.id === pick) ? "Correct. " : "Next in focus: " + targets.map(obj => obj.label).join(", ") + ". ")}{step.whatHappensNext} {next.whyItChanged}</p>}
    </details>
  );
}
