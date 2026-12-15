import { describe, expect, it } from "vitest";
import { CARDS } from "@/data/cards";
import { drawDeck } from "./room";

describe("drawDeck", () => {
    it("draws the requested number of distinct cards", () => {
        const deck = drawDeck(5);
        expect(deck).toHaveLength(5);
        expect(new Set(deck).size).toBe(5);
    });

    it("uses cards not played yet first", () => {
        const played = new Set(CARDS.slice(0, -3).map((card) => card.id));
        const deck = drawDeck(5, played);
        const fresh = deck.filter((id) => !played.has(id));
        expect(fresh).toHaveLength(3);
        expect(deck.slice(0, 3).every((id) => !played.has(id))).toBe(true);
    });
});
