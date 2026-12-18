import { describe, expect, it } from "vitest";
import { cardsOf } from "@/data/cards";
import { drawDeck } from "./room";

describe("drawDeck", () => {
    it("draws the requested number of distinct cards", () => {
        const deck = drawDeck("common", 5);
        expect(deck).toHaveLength(5);
        expect(new Set(deck).size).toBe(5);
    });

    it("uses cards not played yet first", () => {
        const played = new Set(
            cardsOf("common")
                .slice(0, -3)
                .map((card) => card.id),
        );
        const deck = drawDeck("common", 5, played);
        const fresh = deck.filter((id) => !played.has(id));
        expect(fresh).toHaveLength(3);
        expect(deck.slice(0, 3).every((id) => !played.has(id))).toBe(true);
    });

    it("only draws the cards of the requested game", () => {
        const ids = new Set(cardsOf("who").map((card) => card.id));
        expect(drawDeck("who", 10).every((id) => ids.has(id))).toBe(true);
    });
});
