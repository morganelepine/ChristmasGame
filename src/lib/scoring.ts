import type { CardType } from "@/data/cards";
import type { Answer, Merges, Room } from "./types";

export type Review = Pick<Room, "merges" | "rejected">;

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
    rejected: boolean;
};

export const COLUMNS = ["most", "least"] as const;
export type Column = (typeof COLUMNS)[number];

export type RoundResult = {
    most: Group[];
    least: Group[];
    points: Record<string, number>;
    silentPlayerIds: Record<Column, string[]>;
};

export function isRejected(key: string, { merges, rejected }: Review): boolean {
    return rejected.some(
        (rejectedKey) => resolveKey(rejectedKey, merges) === key,
    );
}

// Keys are prefixed with their column ("most:buche") so merges and rejections in one
// column never affect the other.
const columnKey = (column: Column, raw: string) => {
    const normalized = normalizeAnswer(raw);
    return normalized ? `${column}:${normalized}` : "";
};

function buildGroups(answers: Answer[], column: Column, review: Review) {
    const { merges } = review;
    const groups = new Map<string, Group>();
    const silent: string[] = [];
    for (const answer of answers) {
        const raw = answer[column].trim();
        const ownKey = columnKey(column, raw);
        if (!ownKey) {
            silent.push(answer.player_id);
            continue;
        }
        const key = resolveKey(ownKey, merges);
        const group = groups.get(key) ?? {
            key,
            label: raw,
            playerIds: [],
            points: 0,
            rejected: isRejected(key, review),
        };
        if (
            ownKey === key &&
            group.playerIds.length > 0 &&
            columnKey(column, group.label) !== key
        ) {
            group.label = raw;
        }
        group.playerIds.push(answer.player_id);
        groups.set(key, group);
    }
    return { groups: [...groups.values()], silent };
}

const pointsForMost = (count: number, max: number) =>
    count === 1 ? 0 : count === max ? 2 : 1;
const pointsForLeast = (count: number, max: number) =>
    count === 1 ? 2 : count === max ? 0 : 1;

// "Qui de nous ?" asks about people in both columns: the majority wins in each.
const RULES: Record<CardType, Record<Column, typeof pointsForMost>> = {
    common: { most: pointsForMost, least: pointsForLeast },
    who: { most: pointsForMost, least: pointsForMost },
};

// Rejected groups score 0 and don't count towards the majority.
export function computeRound(
    answers: Answer[],
    review: Review,
    type: CardType = "common",
): RoundResult {
    const points: Record<string, number> = {};
    const score = (
        column: Column,
        rule: (count: number, max: number) => number,
    ) => {
        const { groups, silent } = buildGroups(answers, column, review);
        const valid = groups.filter((group) => !group.rejected);
        const max = Math.max(
            0,
            ...valid.map((group) => group.playerIds.length),
        );
        for (const group of valid) {
            group.points = rule(group.playerIds.length, max);
            for (const playerId of group.playerIds) {
                points[playerId] = (points[playerId] ?? 0) + group.points;
            }
        }
        return { groups, silent };
    };

    const most = score("most", RULES[type].most);
    const least = score("least", RULES[type].least);
    // Best-scoring answers first.
    const order = (column: Column) => (a: Group, b: Group) =>
        Number(a.rejected) - Number(b.rejected) ||
        (RULES[type][column] === pointsForLeast ? 1 : -1) *
            (a.playerIds.length - b.playerIds.length);
    most.groups.sort(order("most"));
    least.groups.sort(order("least"));

    return {
        most: most.groups,
        least: least.groups,
        points,
        silentPlayerIds: { most: most.silent, least: least.silent },
    };
}

export type ReviewItem = { key: string; label: string; rejected: boolean };

// Groups of one column, alphabetically, for the host's review panel.
export function listReviewItems(
    answers: Answer[],
    review: Review,
    column: Column,
): ReviewItem[] {
    return buildGroups(answers, column, review)
        .groups.map(({ key, label, rejected }) => ({ key, label, rejected }))
        .sort((a, b) => a.label.localeCompare(b.label, "fr"));
}

export function toggleRejected(
    { merges, rejected }: Review,
    key: string,
): string[] {
    const remaining = rejected.filter(
        (rejectedKey) => resolveKey(rejectedKey, merges) !== key,
    );
    return remaining.length === rejected.length
        ? [...rejected, key]
        : remaining;
}

export function mergeKeys(merges: Merges, keys: string[]): Merges {
    const [target, ...others] = keys;
    const next = { ...merges };
    for (const key of others) {
        if (key !== target) next[key] = target;
    }
    return next;
}
