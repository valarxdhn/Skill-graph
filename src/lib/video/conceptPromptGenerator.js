/**
 * Dynamically builds a focused 5-8 second educational animation prompt
 * for a single micro-concept within a lesson.
 */
export function buildMicroConceptVideoPrompt({
  subject = "Computer Science",
  lessonTitle = "",
  conceptTitle,
  conceptExplanation,
  learnerLevel = "beginner",
  example = "",
  visualStyle = "clean educational 3D diagram animation on a dark-neutral studio backdrop",
}) {
  const cleanConcept = String(conceptTitle || "").trim();
  const cleanExplanation = String(conceptExplanation || "").trim().slice(0, 500);
  const cleanExample = String(example || "").trim().slice(0, 240);

  const parts = [
    `Create a short 6-second ${visualStyle} for a ${learnerLevel} ${subject} student.`,
    `Focus strictly on one concept: "${cleanConcept}"${lessonTitle ? ` (from the lesson "${lessonTitle}")` : ""}.`,
    `Core idea to illustrate visually: ${cleanExplanation}`,
    cleanExample ? `Visual scenario hint: ${cleanExample}` : null,
    "Use clear spatial objects, simple visual storytelling, smooth steady camera motion, and minimal short labels.",
    "Avoid dense text paragraphs, rapid camera cuts, decorative clutter, or unrelated concepts.",
  ].filter(Boolean);

  return parts.join(" ");
}
