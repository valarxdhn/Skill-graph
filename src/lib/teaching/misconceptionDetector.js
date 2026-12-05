export function normalizeMisconception(label) {
  return String(label || "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectRepeatedMisconceptions(history = [], currentMisconceptions = []) {
  const counts = new Map();
  const displayLabels = new Map();

  for (const record of history) {
    for (const item of record?.misconceptions || []) {
      const key = normalizeMisconception(item);
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
      if (!displayLabels.has(key)) displayLabels.set(key, item);
    }
  }

  for (const item of currentMisconceptions) {
    const key = normalizeMisconception(item);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
    if (!displayLabels.has(key)) displayLabels.set(key, item);
  }

  const repeated = [];
  for (const [key, count] of counts.entries()) {
    if (count >= 2) {
      repeated.push({
        key,
        label: displayLabels.get(key),
        occurrences: count,
      });
    }
  }

  return repeated.sort((a, b) => b.occurrences - a.occurrences);
}
