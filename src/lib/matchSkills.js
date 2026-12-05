function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBoundaryRegex(term) {
  const escaped = escapeRegex(term.trim());
  // Use alphanumeric/symbol boundaries so "java" does not match "javascript",
  // "c" does not match "react", and "c++" matches cleanly.
  return new RegExp(`(?<![a-zA-Z0-9_])${escaped}(?![a-zA-Z0-9_+#])`, "i");
}

/**
 * Deterministic fallback skill extractor using word-boundary alias matching.
 *
 * @param {string} text
 * @param {import("./types.js").Skill[]} [skills]
 * @returns {{ skillId: string, level: "beginner", evidence: string }[]}
 */
export function matchSkills(text, skills = []) {
  if (typeof text !== "string" || !text.trim() || !Array.isArray(skills)) {
    return [];
  }

  const matched = [];
  const seen = new Set();

  for (const skill of skills) {
    if (!skill || !skill.id || seen.has(skill.id)) continue;

    const terms = [skill.name, ...(Array.isArray(skill.aliases) ? skill.aliases : [])]
      .filter((t) => typeof t === "string" && t.trim().length > 0);

    const found = terms.some((term) => buildBoundaryRegex(term).test(text));
    if (found) {
      seen.add(skill.id);
      matched.push({
        skillId: skill.id,
        level: "beginner",
        evidence: "",
      });
    }
  }

  return matched;
}
