import { runControlledJavaScript, TraceExecutionError } from "./interpreter.js";

export { TraceExecutionError };

export function executeControlledTrace(code, { language = "javascript", maxSteps = 100 } = {}) {
  const normalized = String(language || "javascript").toLocaleLowerCase();
  if (normalized !== "javascript") {
    throw new TraceExecutionError(
      "UNSUPPORTED_TRACE_LANGUAGE",
      `Controlled execution tracing currently supports JavaScript subset only (requested: ${language}).`,
      { status: 400 }
    );
  }
  return runControlledJavaScript(code, { maxSteps });
}
