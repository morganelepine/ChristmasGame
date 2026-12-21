import { describe, expect, test } from "vitest";
import {
    BOARD,
    boardWithout,
    CARD_KINDS,
    FATE_CARDS,
    PAWN_FATE_CARDS,
    QUIZ,
    REWARDS,
} from "@/data/board";
import {
    choiceOrder,
    commonColumnPoints,
    commonMoves,
    everyoneAnswered,
    frozenUntil,
    impostorMoves,
    impostorOf,
    listMoves,
    mimeMoves,
    moveTeam,
    neighbor,
    nextFateCard,
    nextQuestionId,
    quizMoves,
    randomOther,
    rotateGifts,
    swapGifts,
    swapTeams,
    teamRanking,
    whoMoves,
    whoTeamPoints,
    activeSpace,
    cardIdsOf,
    nextChallenge,
} from "./boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "./boardTypes";

const room = (changes: Partial<BoardRoom> = {}): BoardRoom => ({
    id: "room-1",
    code: "ABCD",
    status: "reveal",
    game: "board",
    deck: [],
    board_size: 30,
    solo: false,
    gifts: false,
    excluded_kinds: [],
    rounds: 8,
    positions: [0, 0, 0],
    turn: 5,
    active_team: 1,
    die: null,
    question_id: null,
    fate_card: null,
    challenge_result: null,
    round: 1,
    timer_seconds: 30,
    round_ends_at: null,
    merges: {},
    rejected: [],
    host_player_id: null,
    tv_user_id: null,
    ...changes,
});

const player = (name: string, gift: number, frozen_until = 0): BoardPlayer => ({
    id: name,
    room_id: "room-1",
    name,
    user_id: null,
    team: 1,
    gift,
    frozen_until,
    created_at: `2026-12-24T20:00:0${gift}.000000+00:00`,
});

const answer = (
    team: number,
    second: number,
    values: Partial<BoardAnswer>,
): BoardAnswer => ({
    id: `answer-${team}`,
    room_id: "room-1",
    round: 1,
    team,
    player_id: `player-${team}`,
    choice: null,
    most: "",
    least: "",
    created_at: `2026-12-24T20:00:${String(second).padStart(2, "0")}.000000+00:00`,
    ...values,
});

describe("questions", () => {
    test("the same room always gets the same question", () => {
        expect(nextQuestionId(room(), "quiz")).toBe(
            nextQuestionId(room(), "quiz"),
        );
    });

    test("no quiz question comes back before the list runs out", () => {
        const ids = QUIZ.map((_, i) =>
            nextQuestionId(room({ round: i }), "quiz"),
        );
        expect(new Set(ids).size).toBe(QUIZ.length);
    });

    test("choices are shown in a shuffled but complete order", () => {
        expect([...choiceOrder(room())].sort()).toEqual([0, 1, 2, 3]);
    });
});

describe("single games, without the board", () => {
    const single = (changes: Partial<BoardRoom> = {}) =>
        room({ game: "mime", deck: ["mime-3", "mime-1"], ...changes });

    test("the space is always the game itself", () => {
        expect(activeSpace(single({ positions: [7, 0, 0] }))).toBe("mime");
    });

    test("the host's cards are played in their order", () => {
        expect(nextChallenge(single({ round: 0 }), "mime")?.id).toBe("mime-3");
        expect(nextChallenge(single({ round: 1 }), "mime")?.id).toBe("mime-1");
        expect(
            nextQuestionId(
                room({ game: "quiz", deck: ["quiz-9"], round: 0 }),
                "quiz",
            ),
        ).toBe("quiz-9");
    });

    test("each game offers its own cards", () => {
        expect(cardIdsOf("quiz")).toHaveLength(QUIZ.length);
        expect(
            cardIdsOf("impostor").every((id) => id.startsWith("impostor-")),
        ).toBe(true);
    });
});

test("the roll-again card keeps the id the server checks (migration 018)", () => {
    expect(
        FATE_CARDS.find((card) => card.effect.kind === "rollAgain")?.id,
    ).toBe("fate-14");
});

describe("nextFateCard", () => {
    const drawn = (gifts: boolean) =>
        FATE_CARDS.map((_, i) => nextFateCard(room({ gifts, turn: i + 1 })).id);

    test("without gifts, only cards that move pawns are drawn", () => {
        const pawnIds = PAWN_FATE_CARDS.map((card) => card.id);
        expect(drawn(false).every((id) => pawnIds.includes(id))).toBe(true);
        expect(PAWN_FATE_CARDS.every((card) => !/cadeau/.test(card.text))).toBe(
            true,
        );
    });

    test("with gifts, every card can be drawn", () => {
        expect(new Set(drawn(true)).size).toBe(FATE_CARDS.length);
    });
});

describe("quizMoves", () => {
    const question = QUIZ[0];
    const right = { choice: question.answer };
    const wrong = { choice: (question.answer + 1) % 4 };

    test("the fastest right answer gets the best reward", () => {
        const moves = quizMoves(room(), question, [
            answer(1, 9, right),
            answer(2, 3, right),
            answer(3, 1, wrong),
        ]);
        expect(moves).toEqual([REWARDS.correct, REWARDS.best, 0]);
    });

    test("no right answer, nobody moves", () => {
        expect(quizMoves(room(), question, [answer(1, 1, wrong)])).toEqual([
            0, 0, 0,
        ]);
    });
});

describe("whoMoves", () => {
    // One vote per person: [team, most, least].
    const votes = (list: [number, string, string][]) =>
        list.map(([team, most, least], i) => ({
            ...answer(team, i, { most, least }),
            id: `vote-${i}`,
            player_id: `voter-${i}`,
        }));

    test("members' points add up, then teams are ranked", () => {
        const answers = votes([
            [1, "Léa", "Tom"],
            [1, "Léa", "Tom"],
            [2, "Léa", "Zoé"],
            [3, "Tom", "Zoé"],
        ]);
        // Léa has 3 votes (2 pts each), Tom 1 (0); in "least", Tom and Zoé tie at 2 (2 pts each).
        expect(whoTeamPoints(room(), answers)).toEqual([8, 4, 2]);
        expect(whoMoves(room(), answers)).toEqual([
            REWARDS.best,
            REWARDS.correct,
            REWARDS.correct,
        ]);
    });

    test("a team with no votes does not move", () => {
        const answers = votes([
            [1, "Léa", "Tom"],
            [2, "Léa", "Tom"],
        ]);
        expect(whoMoves(room(), answers)).toEqual([
            REWARDS.best,
            REWARDS.best,
            0,
        ]);
    });
});

describe("commonMoves", () => {
    test("teams are ranked by their card game points", () => {
        const moves = commonMoves(room(), [
            answer(1, 1, { most: "Bûche", least: "Huîtres" }),
            answer(2, 2, { most: "bûches", least: "Foie gras" }),
            answer(3, 3, { most: "Chocolat", least: "Huîtres" }),
        ]);
        // Team 1: majority (2) + most given "least" (0) = 2, team 2: 2 + unique (2) = 4, team 3: 0.
        expect(moves).toEqual([REWARDS.correct, REWARDS.best, 0]);
    });

    test("the TV details the points of each column", () => {
        const points = commonColumnPoints(room(), [
            answer(1, 1, { most: "Bûche", least: "Huîtres" }),
            answer(2, 2, { most: "bûches", least: "Foie gras" }),
            answer(3, 3, { most: "Chocolat", least: "Huîtres" }),
        ]);
        const score = (points: number) => ({ points, rejected: false });
        expect(points).toEqual([
            { most: score(2), least: score(0) },
            { most: score(2), least: score(2) },
            { most: score(0), least: score(0) },
        ]);
    });

    test("rejected answers score nothing", () => {
        const moves = commonMoves(room({ rejected: ["most:buche"] }), [
            answer(1, 1, { most: "Bûche" }),
            answer(2, 2, { most: "Bûche" }),
        ]);
        expect(moves).toEqual([0, 0, 0]);
    });
});

describe("pawns", () => {
    test("a pawn never goes back past the start", () => {
        expect(moveTeam([2, 10], 1, -3)).toEqual([0, 10]);
    });

    test("two teams swap places", () => {
        expect(swapTeams([4, 10, 7], 1, 3)).toEqual([7, 10, 4]);
    });

    test("equal distances share a rank", () => {
        expect(teamRanking(room({ positions: [5, 9, 5] }))).toEqual([
            { team: 2, position: 9, rank: 1 },
            { team: 1, position: 5, rank: 2 },
            { team: 3, position: 5, rank: 2 },
        ]);
    });
});

describe("gifts", () => {
    const turn = 5;
    const [ana, ben, cleo, dan] = [
        player("ana", 1),
        player("ben", 2),
        player("cleo", 3, 6),
        player("dan", 4),
    ];
    const players = [dan, cleo, ben, ana];

    test("frozen gifts cannot be swapped", () => {
        expect(swapGifts(ana, ben, turn)).toEqual({
            players: ["ana", "ben"],
            gifts: [2, 1],
        });
        expect(swapGifts(ana, cleo, turn).players).toEqual([]);
        expect(swapGifts(ana, cleo, 7).players).toEqual(["ana", "cleo"]);
    });

    test("neighbours follow the joining order, skip frozen gifts and wrap", () => {
        expect(neighbor(players, ben, "left", turn)?.id).toBe("dan");
        expect(neighbor(players, ana, "right", turn)?.id).toBe("dan");
        expect(neighbor(players, dan, "left", turn)?.id).toBe("ana");
    });

    test("rotation leaves frozen gifts in place", () => {
        expect(rotateGifts(players, 1, turn)).toEqual({
            players: ["ana", "ben", "dan"],
            gifts: [4, 1, 2],
        });
    });

    test("random swaps never pick oneself or a frozen gift", () => {
        for (const value of [0, 0.5, 0.99]) {
            const other = randomOther(players, ana, turn, () => value);
            expect(["ben", "dan"]).toContain(other?.id);
        }
    });

    test("freezing lasts full rounds of every team", () => {
        expect(frozenUntil(room({ turn: 5 }), 3)).toBe(5 + 3 * 3);
    });
});

describe("mimeMoves", () => {
    test("the miming team and the finder both move", () => {
        expect(mimeMoves(room(), 3)).toEqual([
            REWARDS.best,
            0,
            REWARDS.correct,
        ]);
    });

    test("nobody moves when nobody finds", () => {
        expect(mimeMoves(room(), null)).toEqual([0, 0, 0]);
    });

    test("the miming team cannot find its own mime", () => {
        expect(mimeMoves(room(), 1)).toEqual([0, 0, 0]);
    });
});

test("the board has the planned number of spaces of each kind", () => {
    const count = (kind: string) => BOARD.filter((k) => k === kind).length;
    expect(
        ["quiz", "common", "fate", "mime", "list", "impostor", "who"].map(
            count,
        ),
    ).toEqual([5, 5, 5, 4, 4, 3, 3]);
});

test("two spaces of the same kind are at least 5 apart, the loop included", () => {
    BOARD.forEach((kind, i) => {
        for (let gap = 1; gap < 5; gap++) {
            expect(BOARD[(i + gap) % BOARD.length]).not.toBe(kind);
        }
    });
});

describe("boardWithout", () => {
    test("nothing left out, the board does not change", () => {
        expect(boardWithout([])).toEqual(BOARD);
    });

    test("each kind can be left out, the others share its spaces evenly", () => {
        for (const kind of CARD_KINDS) {
            const board = boardWithout([kind]);
            expect(board).toHaveLength(BOARD.length);
            expect(board[0]).toBe("start");
            expect(board).not.toContain(kind);
            const counts = CARD_KINDS.filter((k) => k !== kind).map(
                (k) => board.filter((space) => space === k).length,
            );
            expect(Math.max(...counts) - Math.min(...counts)).toBeLessThan(2);
        }
    });

    test("a single kind can fill the board", () => {
        const board = boardWithout(CARD_KINDS.filter((k) => k !== "mime"));
        expect(new Set(board.slice(1))).toEqual(new Set(["mime"]));
    });

    test("the space played is the one shown on the board", () => {
        const excluded_kinds = ["fate" as const];
        const position = BOARD.length + 1;
        expect(
            activeSpace(room({ excluded_kinds, positions: [position, 0, 0] })),
        ).toBe(boardWithout(excluded_kinds)[1]);
    });
});

describe("listMoves", () => {
    test("only the team whose turn it is moves, by how many it found", () => {
        expect(listMoves(room(), 5)).toEqual([REWARDS.best, 0, 0]);
        expect(listMoves(room(), 3)).toEqual([REWARDS.correct, 0, 0]);
        expect(listMoves(room(), 2)).toEqual([0, 0, 0]);
    });
});

describe("impostorMoves", () => {
    test("unmasked: every other team moves", () => {
        expect(impostorMoves(room(), 2, true)).toEqual([
            REWARDS.correct,
            0,
            REWARDS.correct,
        ]);
    });

    test("not unmasked: only the impostor's team moves", () => {
        expect(impostorMoves(room(), 2, false)).toEqual([0, REWARDS.best, 0]);
    });
});

test("every screen picks the same impostor, whatever the order of the players", () => {
    const players = [player("Ana", 1), player("Bo", 2), player("Cy", 3)];
    const picked = impostorOf(room(), players);
    expect(picked).toBeDefined();
    expect(impostorOf(room(), [...players].reverse())).toEqual(picked);
});

describe("everyoneAnswered", () => {
    const team = (name: string, number: number) => ({
        ...player(name, 1),
        team: number,
    });
    const players = [team("Léa", 1), team("Tom", 1), team("Zoé", 2)];
    const nobodyAbsent = () => false;
    const absent =
        (...names: string[]) =>
        (id: string) =>
            names.includes(id);
    const teamRoom = room({ positions: [0, 0], question_id: "quiz-1" });

    test("waits for every team", () => {
        const answers = [answer(1, 1, { choice: 0 })];
        expect(everyoneAnswered(teamRoom, players, answers, nobodyAbsent)).toBe(
            false,
        );
        expect(
            everyoneAnswered(
                teamRoom,
                players,
                [...answers, answer(2, 2, { choice: 1 })],
                nobodyAbsent,
            ),
        ).toBe(true);
    });

    test("does not wait for a team whose members are all absent", () => {
        const answers = [answer(1, 1, { choice: 0 })];
        expect(
            everyoneAnswered(teamRoom, players, answers, absent("Zoé")),
        ).toBe(true);
        // One member absent is not enough: the other can answer for the team.
        expect(
            everyoneAnswered(
                teamRoom,
                players,
                [answer(2, 1, { choice: 0 })],
                absent("Léa"),
            ),
        ).toBe(false);
    });

    test("Qui de nous ? waits for each person, absent people aside", () => {
        const whoRoom = room({ positions: [0, 0], question_id: "who-1" });
        const votes = [
            { ...answer(1, 1, {}), player_id: "Léa" },
            { ...answer(2, 2, {}), player_id: "Zoé" },
        ];
        expect(everyoneAnswered(whoRoom, players, votes, nobodyAbsent)).toBe(
            false,
        );
        expect(everyoneAnswered(whoRoom, players, votes, absent("Tom"))).toBe(
            true,
        );
    });

    test("never closes before the first answer", () => {
        expect(
            everyoneAnswered(
                teamRoom,
                players,
                [],
                absent("Léa", "Tom", "Zoé"),
            ),
        ).toBe(false);
    });
});
