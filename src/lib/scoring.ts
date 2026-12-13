import type { Answer, Merges } from "./types";

const LEADING_ARTICLE = /^(?:les|le|la|l|une|un|des|du|de la|de l|d)\s+/;

// "La Bûche !" and "buches" both become "buche". Close variants ("bûche de Noël")
// are left to the host's manual merges.
export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(LEADING_ARTICLE, "")
    .split(" ")
    .map((word) => (word.length > 3 ? word.replace(/[sx]$/, "") : word))
    .join(" ");
}

export function resolveKey(key: string, merges: Merges): string {
  const seen = new Set<string>();
  let current = key;
  while (merges[current] && !seen.has(current)) {
    seen.add(current);
    current = merges[current];
  }
  return current;
}

export type Group = {
  key: string;
  label: string;
  playerIds: string[];
  points: number;
};

export type Column = "most" | "least";

export type RoundResult = {
  most: Group[];
  least: Group[];
  points: Record<string, number>;
  silentPlayerIds: Record<Column, string[]>;
};

function buildGroups(answers: Answer[], column: Column, merges: Merges) {
  const groups = new Map<string, Group>();
  const silent: string[] = [];
  for (const answer of answers) {
    const raw = answer[column].trim();
    const ownKey = normalizeAnswer(raw);
    if (!ownKey) {
      silent.push(answer.player_id);
      continue;
    }
    const key = resolveKey(ownKey, merges);
    const group = groups.get(key) ?? { key, label: raw, playerIds: [], points: 0 };
    if (ownKey === key && group.playerIds.length > 0 && normalizeAnswer(group.label) !== key) {
      group.label = raw;
    }
    group.playerIds.push(answer.player_id);
    groups.set(key, group);
  }
  return { groups: [...groups.values()], silent };
}

const pointsForMost = (count: number, max: number) => (count === 1 ? 0 : count === max ? 2 : 1);
const pointsForLeast = (count: number, max: number) => (count === 1 ? 2 : count === max ? 0 : 1);

export function computeRound(answers: Answer[], merges: Merges): RoundResult {
  const points: Record<string, number> = {};
  const score = (column: Column, rule: (count: number, max: number) => number) => {
    const { groups, silent } = buildGroups(answers, column, merges);
    const max = Math.max(0, ...groups.map((group) => group.playerIds.length));
    for (const group of groups) {
      group.points = rule(group.playerIds.length, max);
      for (const playerId of group.playerIds) {
        points[playerId] = (points[playerId] ?? 0) + group.points;
      }
    }
    return { groups, silent };
  };

  const most = score("most", pointsForMost);
  const least = score("least", pointsForLeast);
  most.groups.sort((a, b) => b.playerIds.length - a.playerIds.length);
  least.groups.sort((a, b) => a.playerIds.length - b.playerIds.length);

  return {
    most: most.groups,
    least: least.groups,
    points,
    silentPlayerIds: { most: most.silent, least: least.silent },
  };
}

// Groups across both columns, for the host's merge panel.
export function listMergeableGroups(answers: Answer[], merges: Merges): { key: string; label: string }[] {
  const labels = new Map<string, string>();
  for (const column of ["most", "least"] as const) {
    for (const group of buildGroups(answers, column, merges).groups) {
      if (!labels.has(group.key)) labels.set(group.key, group.label);
    }
  }
  return [...labels].map(([key, label]) => ({ key, label })).sort((a, b) => a.label.localeCompare(b.label, "fr"));
}

export function mergeKeys(merges: Merges, keys: string[]): Merges {
  const [target, ...others] = keys;
  const next = { ...merges };
  for (const key of others) {
    if (key !== target) next[key] = target;
  }
  return next;
}
