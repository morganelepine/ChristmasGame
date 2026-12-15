import { describe, expect, it } from "vitest";
import {
    computeRound,
    listReviewItems,
    mergeKeys,
    normalizeAnswer,
    toggleRejected,
    type Review,
} from "./scoring";
import type { Answer } from "./types";

const answer = (playerId: string, most: string, least: string): Answer => ({
    id: playerId,
    room_id: "room",
    round: 1,
    player_id: playerId,
    most,
    least,
});

const noReview: Review = { merges: {}, rejected: [] };

const summary = (
    groups: { label: string; playerIds: string[]; points: number }[],
) => groups.map((group) => [group.label, group.playerIds.length, group.points]);

describe("normalizeAnswer", () => {
    it.each([
        ["La Bûche !", "buche"],
        ["bûches", "buche"],
        ["les BUCHES", "buche"],
        ["l'étoile", "etoile"],
        ["Une étoile", "etoile"],
        ["Le Grinch", "grinch"],
        ["  ", ""],
    ])("%s → %s", (raw, expected) => {
        expect(normalizeAnswer(raw)).toBe(expected);
    });
});

describe("computeRound", () => {
    it("scores « le plus cité » : 2 pts for the most given answer, 1 if shared, 0 if unique", () => {
        const result = computeRound(
            [
                answer("A", "Bûche", ""),
                answer("B", "bûche", ""),
                answer("C", "Bûche", ""),
                answer("D", "Pavlova", ""),
                answer("E", "pavlova", ""),
                answer("F", "Tiramisu", ""),
            ],
            noReview,
        );
        expect(summary(result.most)).toEqual([
            ["Bûche", 3, 2],
            ["Pavlova", 2, 1],
            ["Tiramisu", 1, 0],
        ]);
    });

    it("scores « le moins cité » : 2 pts if unique, 1 if shared by a minority, 0 for the most given", () => {
        const result = computeRound(
            [
                answer("A", "", "Saucisson"),
                answer("B", "", "Bûche"),
                answer("C", "", "Bûche"),
                answer("D", "", "Marrons"),
                answer("E", "", "Marrons"),
                answer("F", "", "Marrons"),
            ],
            noReview,
        );
        expect(summary(result.least)).toEqual([
            ["Saucisson", 1, 2],
            ["Bûche", 2, 1],
            ["Marrons", 3, 0],
        ]);
    });

    it("follows the majority in both columns for « Qui de nous ? » cards", () => {
        const result = computeRound(
            [
                answer("A", "Léa", "Tom"),
                answer("B", "Léa", "Paul"),
                answer("C", "Léa", "Paul"),
                answer("D", "Tom", "Paul"),
                answer("E", "Tom", "Tom"),
                answer("F", "Paul", "Léa"),
            ],
            noReview,
            "who",
        );
        expect(summary(result.most)).toEqual([
            ["Léa", 3, 2],
            ["Tom", 2, 1],
            ["Paul", 1, 0],
        ]);
        expect(summary(result.least)).toEqual([
            ["Paul", 3, 2],
            ["Tom", 2, 1],
            ["Léa", 1, 0],
        ]);
    });

    it("gives 2 pts to everyone in « le moins cité » when all answers are unique", () => {
        const result = computeRound(
            [answer("A", "", "Un"), answer("B", "", "Deux")],
            noReview,
        );
        expect(result.least.map((group) => group.points)).toEqual([2, 2]);
    });

    it("adds both columns and ignores empty answers", () => {
        const result = computeRound(
            [
                answer("A", "Bûche", "Saucisson"),
                answer("B", "Bûche", ""),
                answer("C", "", "Tiramisu"),
            ],
            noReview,
        );
        expect(result.points).toEqual({ A: 4, B: 2, C: 2 });
        expect(result.silentPlayerIds).toEqual({ most: ["C"], least: ["B"] });
    });

    it("merges answers within a column only", () => {
        const answers = [
            answer("A", "Bûche", "Bûche de Noël"),
            answer("B", "Bûche de Noël", "Saucisson"),
        ];
        const review: Review = {
            merges: mergeKeys({}, ["most:buche", "most:buche de noel"]),
            rejected: [],
        };
        const result = computeRound(answers, review);
        expect(summary(result.most)).toEqual([["Bûche", 2, 2]]);
        expect(result.least.map((group) => group.label)).toContain(
            "Bûche de Noël",
        );
    });

    it("gives 0 pts to rejected answers and leaves them out of the majority", () => {
        const answers = [
            answer("A", "", "Saucisson"),
            answer("B", "", "Saucisson"),
            answer("C", "", "Tiramisu"),
        ];
        const review: Review = {
            merges: {},
            rejected: toggleRejected(noReview, "least:saucisson"),
        };
        const result = computeRound(answers, review);
        expect(result.points).toEqual({ C: 2 });
        expect(result.least.at(-1)).toMatchObject({
            label: "Saucisson",
            rejected: true,
            points: 0,
        });
    });

    it("toggles a rejection off again", () => {
        const rejected = toggleRejected(noReview, "least:saucisson");
        expect(
            toggleRejected({ merges: {}, rejected }, "least:saucisson"),
        ).toEqual([]);
    });
});

describe("listReviewItems", () => {
    it("lists one column's groups alphabetically", () => {
        const answers = [
            answer("A", "Tiramisu", "x"),
            answer("B", "bûche", "y"),
            answer("C", "Bûche", "z"),
        ];
        expect(
            listReviewItems(answers, noReview, "most").map(
                (item) => item.label,
            ),
        ).toEqual(["bûche", "Tiramisu"]);
    });
});
