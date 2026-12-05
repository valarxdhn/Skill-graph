import skills from "../data/skills.json" with { type: "json" };

export function fallbackRoadmapText(skillId, careerName = "this career") {
  const skill = skills.find((item) => item.id === skillId);
  const name = skill?.name || skillId;
  return {
    why: `Building ${name} closes a demonstrated gap needed for ${careerName}.`,
    tip: `Practice ${name} with a small example, then take a short assessment.`,
  };
}
