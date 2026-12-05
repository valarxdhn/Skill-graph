/**
 * Detect whether the skill prerequisite graph contains a cycle using 3-color DFS.
 * @param {import("./types.js").Skill[]} [skills]
 * @returns {boolean}
 */
export function hasCycle(skills = []) {
  if (!Array.isArray(skills) || skills.length === 0) return false;

  const byId = new Map(skills.map((s) => [s.id, s]));
  // 0 = unvisited, 1 = visiting, 2 = visited
  const color = new Map();

  function dfs(id) {
    color.set(id, 1);
    const skill = byId.get(id);
    const prereqs = skill && Array.isArray(skill.prerequisites) ? skill.prerequisites : [];

    for (const prereqId of prereqs) {
      if (!byId.has(prereqId)) continue;
      const state = color.get(prereqId) || 0;
      if (state === 1) return true;
      if (state === 0 && dfs(prereqId)) return true;
    }

    color.set(id, 2);
    return false;
  }

  for (const skill of skills) {
    if ((color.get(skill.id) || 0) === 0) {
      if (dfs(skill.id)) return true;
    }
  }
  return false;
}

/**
 * Collect targetIds and all their transitive prerequisites not already verified.
 * @param {string[]} targetIds
 * @param {import("./types.js").Skill[]} skills
 * @param {string[]} [knownVerifiedIds]
 * @returns {string[]}
 */
export function expandWithPrerequisites(
  targetIds = [],
  skills = [],
  knownVerifiedIds = []
) {
  if (!Array.isArray(targetIds) || !Array.isArray(skills)) return [];

  const byId = new Map(skills.map((s) => [s.id, s]));
  const verified = new Set(Array.isArray(knownVerifiedIds) ? knownVerifiedIds : []);
  const collected = new Set();

  function visit(id) {
    if (!byId.has(id) || verified.has(id) || collected.has(id)) return;
    collected.add(id);
    const skill = byId.get(id);
    for (const prereqId of skill.prerequisites || []) {
      visit(prereqId);
    }
  }

  for (const id of targetIds) {
    visit(id);
  }

  return Array.from(collected);
}

/**
 * Compute deterministic topological ordering (Kahn's algorithm) over `ids`.
 * Ties are broken by career weight descending, then skill name ascending.
 *
 * @param {string[]} ids
 * @param {import("./types.js").Skill[]} skills
 * @param {Record<string, number>} [weightBySkillId]
 * @returns {string[]}
 */
export function topologicalOrder(ids = [], skills = [], weightBySkillId = {}) {
  if (!Array.isArray(ids) || ids.length === 0 || !Array.isArray(skills)) {
    return [];
  }

  const byId = new Map(skills.map((s) => [s.id, s]));
  const allowed = new Set(ids.filter((id) => byId.has(id)));
  if (allowed.size === 0) return [];

  const inDegree = new Map();
  const dependents = new Map();

  for (const id of allowed) {
    inDegree.set(id, 0);
    dependents.set(id, []);
  }

  for (const id of allowed) {
    const skill = byId.get(id);
    const seenPrereqs = new Set();
    for (const prereqId of skill.prerequisites || []) {
      if (!allowed.has(prereqId) || seenPrereqs.has(prereqId)) continue;
      seenPrereqs.add(prereqId);
      inDegree.set(id, (inDegree.get(id) || 0) + 1);
      dependents.get(prereqId).push(id);
    }
  }

  const compareIds = (a, b) => {
    const weightDiff = (weightBySkillId[b] ?? 0) - (weightBySkillId[a] ?? 0);
    if (weightDiff !== 0) return weightDiff;
    const nameA = byId.get(a)?.name || a;
    const nameB = byId.get(b)?.name || b;
    return nameA.localeCompare(nameB);
  };

  const ready = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) ready.push(id);
  }
  ready.sort(compareIds);

  const ordered = [];
  while (ready.length > 0) {
    const current = ready.shift();
    ordered.push(current);

    for (const depId of dependents.get(current) || []) {
      const nextDeg = (inDegree.get(depId) || 0) - 1;
      inDegree.set(depId, nextDeg);
      if (nextDeg === 0) {
        ready.push(depId);
        ready.sort(compareIds);
      }
    }
  }

  if (ordered.length !== allowed.size) {
    throw new Error("Cycle detected in prerequisite graph during topological sort");
  }

  return ordered;
}
