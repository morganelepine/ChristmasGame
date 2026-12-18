import { describe, expect, test } from "vitest";
import { randomNickname } from "./nicknames";

describe("randomNickname", () => {
    test("never suggests a taken name, whatever the case", () => {
        const taken = ["krampus", "Rudolph", "CINDY LOU", "Buddy", "Scrooge"];
        for (let i = 0; i < 50; i++) {
            const name = randomNickname(taken).toLowerCase();
            expect(taken.map((t) => t.toLowerCase())).not.toContain(name);
        }
    });

    test("stays unique for a full card game of 20 players", () => {
        const taken: string[] = [];
        for (let i = 0; i < 20; i++) taken.push(randomNickname(taken));
        expect(new Set(taken).size).toBe(20);
    });
});
