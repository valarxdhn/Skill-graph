import skills from "../../../data/skills.json" with { type: "json" };
import { generateJSON } from "../../../lib/aiClient.js";
import { errorResponse, successResponse } from "../../../lib/apiResponse.js";
import { matchSkills } from "../../../lib/matchSkills.js";
import { sanitizeResumeText } from "../../../lib/sanitize.js";
import { ExtractedSkillsAISchema, ExtractSkillsRequestSchema } from "../../../lib/schemas.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_REQUEST", "Resume text is required.", 400);
  }

  const parsed = ExtractSkillsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Enter between 50 and 8000 characters.", 400);
  }

  const sanitized = sanitizeResumeText(parsed.data.text);
  if (sanitized.length < 50) {
    return errorResponse("INVALID_REQUEST", "Enter at least 50 characters after privacy filtering.", 400);
  }

  const knownIds = new Set(skills.map((skill) => skill.id));
  const allowed = skills
    .map((skill) => `${skill.id}: ${skill.name}; aliases: ${(skill.aliases || []).join(", ")}`)
    .join("\n");
  const system =
    "You extract technical skills from resume text for a student skills tool. Return ONLY JSON.";
  const prompt =
    `ALLOWED SKILLS:\n${allowed}\n\n` +
    "Resume text:\n" +
    sanitized +
    "\n\nReturn {\"skills\":[{\"skillId\":\"...\",\"level\":\"beginner|intermediate|advanced\",\"evidence\":\"...\"}]}. " +
    "Only use allowed skill ids. Evidence must be fewer than 12 words and present in the resume text.";

  const generated = await generateJSON({
    system,
    prompt,
    schema: ExtractedSkillsAISchema,
    cacheKey: `extract:${sanitized}`,
  });

  const rawSkills = generated.usedFallback
    ? matchSkills(sanitized, skills)
    : generated.data.skills;

  const deduped = [];
  const seen = new Set();
  let droppedCount = 0;
  for (const item of rawSkills) {
    if (!knownIds.has(item.skillId) || seen.has(item.skillId)) {
      droppedCount += 1;
      continue;
    }
    seen.add(item.skillId);
    if (deduped.length >= 30) continue;
    const evidence = String(item.evidence || "").slice(0, 100);
    deduped.push({
      skillId: item.skillId,
      level: item.level || "beginner",
      evidence:
        evidence &&
        parsed.data.text.toLowerCase().includes(evidence.toLowerCase())
          ? evidence
          : "",
    });
  }

  return successResponse({
    skills: deduped,
    droppedCount,
    usedFallback: generated.usedFallback,
  });
}
