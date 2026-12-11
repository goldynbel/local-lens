import type { Status } from "./simulation";

// Write static UI labels in title case. Format data-derived names only at the
// display boundary, and keep descriptions and conversational copy in sentence case.
export const pageLabels = {
  command: "Command Center",
  profile: "Market Profile",
  domino: "Market Domino",
  brief: "Executive Brief",
} as const;

export const statusLabels = {
  ready: "Ready",
  at_risk: "At Risk",
  blocked: "Blocked",
} as const satisfies Record<Status, string>;

export const recommendationLabels = {
  ready: "Ready",
  at_risk: "Conditional Go",
  blocked: "No-Go",
} as const satisfies Record<Status, string>;

export const recommendationTones: Readonly<Partial<Record<string, Status>>> = {
  "Hold launch": "blocked",
  "Defer commitment": "blocked",
  "Proceed with conditions": "at_risk",
  "Proceed with monitoring": "ready",
};

const smallWords = new Set(["a", "an", "and", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "per", "the", "to", "via"]);
const words = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;

export function titleCaseLabel(label: string): string {
  const matches = [...label.matchAll(words)];
  let index = 0;
  return label.replace(words, word => {
    const position = index++;
    const lower = word.toLowerCase();
    if (position > 0 && position < matches.length - 1 && smallWords.has(lower)) return lower;
    // Preserve acronyms and mixed-case names from the source data.
    return word[0].toUpperCase() + word.slice(1);
  });
}
