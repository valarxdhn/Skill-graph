import careers from "../../../data/careers.json" with { type: "json" };
import skills from "../../../data/skills.json" with { type: "json" };
import { generateJSON } from "../../../lib/aiClient.js";
import { errorResponse, successResponse } from "../../../lib/apiResponse.js";
import { fallbackRoadmapText } from "../../../lib/fallbacks.js";
import { expandWithPrerequisites, topologicalOrder } from "../../../lib/graph.js";
import { RoadmapAISchema, RoadmapRequestSchema } from "../../../lib/schemas.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_REQUEST", "Roadmap input is required.", 400);
  }

  const parsed = RoadmapRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Provide a career and skill lists.", 400);
  }

  const career = careers.find((item) => item.id === parsed.data.careerId);
  if (!career) {
    return errorResponse("CAREER_NOT_FOUND", "Career id is not in the catalogue.", 404);
  }

  const knownIds = new Set(skills.map((skill) => skill.id));
  for (const id of [...parsed.data.verified, ...parsed.data.partial, ...parsed.data.missing]) {
    if (!knownIds.has(id)) {
      return errorResponse("INVALID_REQUEST", "A skill id is not in the catalogue.", 400);
    }
  }

  const targetIds = [...new Set([...parsed.data.partial, ...parsed.data.missing])];
  const weightBySkillId = Object.fromEntries(
    career.required.map((requirement) => [requirement.skill, requirement.weight])
  );
  const expandedIds = expandWithPrerequisites(
    targetIds,
    skills,
    parsed.data.verified
  );
  const orderedIds = topologicalOrder(expandedIds, skills, weightBySkillId).slice(0, 15);
  const truncated = topologicalOrder(expandedIds, skills, weightBySkillId).length > 15;

  const system =
    "You write short learning guidance for a student. Return ONLY JSON. Never reorder or invent skills.";
  const prompt =
    `Career: ${career.name}\nOrdered skills:\n` +
    orderedIds.join(", ") +
    "\nFor each skill return skillId, why (one sentence, max 25 words), and tip (one short sentence).";

  const generated = await generateJSON({
    system,
    prompt,
    schema: RoadmapAISchema,
    cacheKey: `roadmap:${career.id}:${orderedIds.join(",")}`,
  });
  const aiById = new Map(
    generated.usedFallback ? [] : (generated.data?.steps || []).map((step) => [step.skillId, step])
  );

  const steps = orderedIds.map((skillId, index) => {
    const aiStep = aiById.get(skillId);
    const fallback = fallbackRoadmapText(skillId, career.name);
    return {
      skillId,
      order: index,
      why: aiStep?.why || fallback.why,
      tip: aiStep?.tip || fallback.tip,
      usedFallback: !aiStep,
    };
  });

  return successResponse({
    steps,
    truncated,
  });
}
