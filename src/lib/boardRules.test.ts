import { describe, expect, test } from "vitest";
import {
    BOARD,
    dieKinds,
    GAME_KINDS,
    IMPOSTORS,
    kindOfDie,
    trackOf,
    FATE_CARDS,
    COLLISION_CARD,
    GIFT_FATE_CARDS,
    SACK_SIZE,
    VOTE_CARDS,
    PAWN_FATE_CARDS,
    QUIZ,
    REWARDS,
} from "@/data/board";
import {
    choiceOrder,
    drawnGiftChange,
    giftMoves,
    collides,
    everyoneVotedCard,
    fateReason,
    nextFate,
    voteCards,
    votedCard,
    nextStreaks,
    streakTeam,
    commonColumnMoves,
    commonMoves,
    everyoneAnswered,
    everyoneVoted,
    impostorMoves,
    impostorOf,
    isUnmasked,
    listMoves,
    mimeMoves,
    moveTeam,
    neighbor,
    nextFateCard,
    nextQuestionId,
    boardDeck,
    quizMoves,
    randomOther,
    rotateGifts,
    swapGifts,
    landsOnFate,
    teamRanking,
    whoMoves,
    activeSpace,
    cardIdsOf,
    nextChallenge,
    nextGame,
    faceOf,
} from "./boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "./boardTypes";
import type { CardKind } from "@/data/board";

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
    streaks: [0, 0, 0],
    sack: 0,
    gift_moves: [],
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

const player = (name: string, gift: number): BoardPlayer => ({
    id: name,
    room_id: "room-1",
    name,
    user_id: null,
    team: 1,
    gift,
    vote: null,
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
    suspect: null,
    created_at: `2026-12-24T20:00:${String(second).padStart(2, "0")}.000000+00:00`,
    ...values,
});

describe("questions", () => {
    const KINDS = dieKinds([]).length;

    test("the same room always gets the same question", () => {
        expect(nextQuestionId(room(), "quiz")).toBe(
            nextQuestionId(room(), "quiz"),
        );
    });

    test("no quiz question comes back before the list runs out", () => {
        const ids = QUIZ.map((_, i) =>
            nextQuestionId(room({ round: i * KINDS }), "quiz"),
        );
        expect(new Set(ids).size).toBe(QUIZ.length);
    });

    test("the board's deck puts the cards played last, kind by kind", () => {
        const played = new Set(QUIZ.slice(0, 40).map((q) => q.id));
        const deck = boardDeck([], played);
        const quiz = deck.filter((id) => id.startsWith("quiz-"));
        expect(quiz).toHaveLength(QUIZ.length);
        expect(
            quiz.slice(0, QUIZ.length - 40).every((id) => !played.has(id)),
        ).toBe(true);
        expect(deck.some((id) => id.startsWith("mime-"))).toBe(true);
        expect(
            boardDeck(["mime"], played).some((id) => id.startsWith("mime-")),
        ).toBe(false);
    });

    test("on the board, cards come from the deck in order", () => {
        const deck = boardDeck([], new Set());
        const quiz = deck.filter((id) => id.startsWith("quiz-"));
        expect(nextQuestionId(room({ deck, round: 0 }), "quiz")).toBe(quiz[0]);
        expect(nextQuestionId(room({ deck, round: 3 * KINDS }), "quiz")).toBe(
            quiz[3],
        );
    });

    test.each([[[]], [["mime", "who"]]] as CardKind[][][])(
        "a long game never repeats an Imposteur card too early (without %j)",
        (excluded) => {
            const deck = boardDeck(excluded, new Set());
            const cards: (string | undefined)[] = [];
            const games = IMPOSTORS.length * dieKinds(excluded).length;
            for (let round = 0; round < games; round++) {
                const before = room({ deck, excluded_kinds: excluded, round });
                if (nextGame(before) !== "impostor") continue;
                cards.push(nextChallenge(before, "impostor")?.id);
            }
            expect(cards).toHaveLength(IMPOSTORS.length);
            expect(new Set(cards).size).toBe(IMPOSTORS.length);
        },
    );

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

test("the roll-again card keeps the id the server checks (migration 035)", () => {
    expect(
        FATE_CARDS.find((card) => card.effect.kind === "rollAgain")?.id,
    ).toBe("roll-again");
});

describe("nextFateCard", () => {
    const drawn = (gifts: boolean, playerCount = 4) =>
        FATE_CARDS.map(
            (_, i) =>
                nextFateCard(room({ gifts, round: i + 1 }), playerCount).id,
        );

    test("without gifts, only cards that move pawns are drawn", () => {
        const pawnIds = PAWN_FATE_CARDS.map((card) => card.id);
        expect(drawn(false).every((id) => pawnIds.includes(id))).toBe(true);
        expect(PAWN_FATE_CARDS.every((card) => !/cadeau/.test(card.text))).toBe(
            true,
        );
    });

    test("cards that need more people are left out", () => {
        const ids = (count: number) =>
            FATE_CARDS.filter((card) => (card.minPlayers ?? 0) > count).map(
                (card) => card.id,
            );
        for (const count of [2, 3]) {
            const left = drawn(true, count);
            expect(ids(count).length).toBeGreaterThan(0);
            expect(left.some((id) => ids(count).includes(id))).toBe(false);
        }
    });

    test("with gifts, every gift card can be drawn, and no other", () => {
        expect(new Set(drawn(true))).toEqual(
            new Set(GIFT_FATE_CARDS.map((card) => card.id)),
        );
        expect(GIFT_FATE_CARDS.every((card) => /cadeau/.test(card.text))).toBe(
            true,
        );
    });

    test("everyone alone: no card about swapping teams", () => {
        const ids = FATE_CARDS.map(
            (_, i) =>
                nextFateCard(room({ gifts: true, solo: true, round: i + 1 }), 8)
                    .id,
        );
        const teamCard = FATE_CARDS.find((card) => card.teamsOnly)!.id;
        expect(ids).not.toContain(teamCard);
    });

    test("another start gives another order", () => {
        const order = (deck: string[]) =>
            FATE_CARDS.map(
                (_, i) =>
                    nextFateCard(room({ gifts: true, deck, round: i + 1 }), 8)
                        .id,
            );
        expect(order(["quiz-1"])).not.toEqual(order(["quiz-2"]));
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
    // One vote per team: [team, most, least].
    const votes = (list: [number, string, string][]) =>
        list.map(([team, most, least], i) => answer(team, i, { most, least }));

    test("one case per column voted like the majority, ties included", () => {
        const answers = votes([
            [1, "Léa", "Tom"],
            [2, "Léa", "Zoé"],
            [3, "Tom", "Zoé"],
            [4, "Léa", "Tom"],
        ]);
        // "most": Léa leads with 3 votes; "least": Tom and Zoé tie with 2.
        expect(whoMoves(room({ positions: [0, 0, 0, 0] }), answers)).toEqual([
            2, 2, 1, 2,
        ]);
    });

    test("nobody moves in a column where every vote differs", () => {
        const answers = votes([
            [1, "Léa", "Tom"],
            [2, "Tom", "Tom"],
        ]);
        expect(whoMoves(room(), answers)).toEqual([1, 1, 0]);
    });
});

describe("commonMoves", () => {
    test("one case per column that scores in the card game", () => {
        const moves = commonMoves(room(), [
            answer(1, 1, { most: "Bûche", least: "Huîtres" }),
            answer(2, 2, { most: "bûches", least: "Foie gras" }),
            answer(3, 3, { most: "Chocolat", least: "Huîtres" }),
        ]);
        // "most": Bûche shared by teams 1 and 2, Chocolat alone; "least": Foie gras alone, Huîtres most given.
        expect(moves).toEqual([1, 2, 0]);
    });

    test("the TV details the cases of each column", () => {
        const columns = commonColumnMoves(room(), [
            answer(1, 1, { most: "Bûche", least: "Huîtres" }),
            answer(2, 2, { most: "bûches", least: "Foie gras" }),
            answer(3, 3, { most: "Chocolat", least: "Huîtres" }),
        ]);
        const score = (steps: number) => ({ steps, rejected: false });
        expect(columns).toEqual([
            { most: score(1), least: score(0) },
            { most: score(1), least: score(1) },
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

    test("equal distances share a rank", () => {
        expect(teamRanking(room({ positions: [5, 9, 5] }))).toEqual([
            { team: 2, position: 9, rank: 1 },
            { team: 1, position: 5, rank: 2 },
            { team: 3, position: 5, rank: 2 },
        ]);
    });
});

describe("gifts", () => {
    const [ana, ben, cleo, dan] = [
        player("ana", 1),
        player("ben", 2),
        player("cleo", 3),
        player("dan", 4),
    ];
    const players = [dan, cleo, ben, ana];

    test("two people swap their gifts", () => {
        expect(swapGifts(ana, ben)).toEqual({
            players: ["ana", "ben"],
            gifts: [2, 1],
        });
        expect(swapGifts(ana, ana).players).toEqual([]);
    });

    test("neighbours follow the joining order and wrap", () => {
        expect(neighbor(players, ben, "left")?.id).toBe("cleo");
        expect(neighbor(players, ana, "right")?.id).toBe("dan");
        expect(neighbor(players, dan, "left")?.id).toBe("ana");
    });

    test("rotation passes every gift to the next person", () => {
        expect(rotateGifts(players, 1)).toEqual({
            players: ["ana", "ben", "cleo", "dan"],
            gifts: [4, 1, 2, 3],
        });
    });

    test("random swaps never pick oneself", () => {
        for (const value of [0, 0.5, 0.99]) {
            const other = randomOther(players, ana, () => value);
            expect(["ben", "cleo", "dan"]).toContain(other?.id);
        }
    });
});

describe("gifts moved by chance or by the ranking", () => {
    const players = Array.from({ length: 7 }, (_, i) => ({
        ...player(`p${i + 1}`, i + 1),
        team: (i % 3) + 1,
    }));
    const change = (kind: string, changes: Partial<BoardRoom> = {}) =>
        drawnGiftChange(
            room({
                gifts: true,
                fate_card: FATE_CARDS.find((card) => card.effect.kind === kind)!
                    .id,
                ...changes,
            }),
            players,
        )!;
    const giftOf = (id: string) =>
        players.find((player) => player.id === id)!.gift;
    const teamOf = (gift: number) =>
        players.find((player) => player.gift === gift)!.team;

    test.each(["shuffleAll", "swapPairs", "swapExtremes", "swapTeams"])(
        "%s: gifts only change hands, and nobody listed keeps their own",
        (kind) => {
            for (let turn = 1; turn <= 30; turn++) {
                const { players: ids, gifts } = change(kind, { turn });
                expect(ids.length).toBeGreaterThan(0);
                expect([...gifts].sort()).toEqual(ids.map(giftOf).sort());
                ids.forEach((id, i) => expect(gifts[i]).not.toBe(giftOf(id)));
            }
        },
    );

    test("everyone moves in a shuffle, all but one in pairs when odd", () => {
        expect(change("shuffleAll").players).toHaveLength(7);
        expect(change("swapPairs").players).toHaveLength(6);
    });

    test("the first and last teams swap, member by member", () => {
        const { players: ids, gifts } = change("swapExtremes", {
            positions: [2, 9, 5],
        });
        // Team 1 has three members, team 2 two: one gift stays.
        expect(ids).toHaveLength(4);
        expect(new Set(gifts.map(teamOf))).toEqual(new Set([1, 2]));
    });

    test("the team swaps with another one", () => {
        for (let turn = 1; turn <= 10; turn++) {
            const teams = new Set(
                change("swapTeams", { turn }).gifts.map(teamOf),
            );
            expect(teams.size).toBe(2);
            expect(teams).toContain(1);
        }
    });

    test("the screens show the draw before, then who holds what", () => {
        const drawn = room({
            gifts: true,
            fate_card: FATE_CARDS.find(
                (card) => card.effect.kind === "shuffleAll",
            )!.id,
        });
        const before = giftMoves(drawn, players)!;
        const { players: ids, gifts } = drawnGiftChange(drawn, players)!;
        expect(before.map(({ player }) => player.id)).toEqual(ids);
        expect(before.map(({ gift }) => gift)).toEqual(gifts);

        // Once applied, the gifts in hand are the new ones: nothing is drawn again.
        const after = giftMoves(
            { ...drawn, gift_moves: ["p2", "p1"] },
            players,
        );
        expect(after?.map(({ player, gift }) => [player.id, gift])).toEqual([
            ["p2", 2],
            ["p1", 1],
        ]);
        expect(giftMoves(room({ fate_card: "fate-5" }), players)).toBeNull();
    });

    test("nothing is drawn for the other cards", () => {
        expect(change("steal")).toBeNull();
    });
});

describe("what comes before the next turn", () => {
    // Three pawns: a vote every six rolls.
    const gifts = (changes: Partial<BoardRoom> = {}) =>
        room({ gifts: true, turn: 5, positions: [1, 7, 8], ...changes });

    test("nothing, until the sack is full", () => {
        expect(nextFate(gifts({ sack: 0 }), [1, 0, 0], 6)).toBeNull();
        const full = gifts({ sack: SACK_SIZE - 1 });
        const card = nextFate(full, [0, 0, 0], 6);
        expect(GIFT_FATE_CARDS).toContain(card);
    });

    test("the sack also works without gifts, not without Coups du sort", () => {
        const full = room({ sack: SACK_SIZE - 1, turn: 6 });
        expect(PAWN_FATE_CARDS).toContain(nextFate(full, [0, 0, 0], 6));
        expect(
            nextFate({ ...full, excluded_kinds: ["fate"] }, [0, 0, 0], 6),
        ).toBeNull();
        expect(nextFate({ ...full, game: "quiz" }, [0, 0, 0], 6)).toBeNull();
    });

    test("a pawn that joins another one collides, with gifts only", () => {
        const near = gifts({ positions: [5, 7, 0] });
        expect(nextFate(near, [2, 0, 0], 6)).toBe(COLLISION_CARD);
        expect(nextFate({ ...near, gifts: false }, [2, 0, 0], 6)).toBeNull();
    });

    test("no collision when joined by another, already together or at the start", () => {
        expect(collides(gifts({ positions: [7, 5, 0] }), [7, 7, 0])).toBe(
            false,
        );
        expect(collides(gifts({ positions: [4, 4, 0] }), [5, 5, 0])).toBe(
            false,
        );
        expect(collides(gifts({ positions: [28, 0, 5] }), [30, 0, 5])).toBe(
            false,
        );
        // One lap ahead, on the same space.
        expect(collides(gifts({ positions: [35, 7, 0] }), [37, 7, 0])).toBe(
            true,
        );
    });

    test("a collision swaps with a team on the same space", () => {
        const players = [1, 2, 3].map((n) => ({
            ...player(`p${n}`, n),
            team: n,
        }));
        const crash = gifts({
            positions: [37, 5, 7],
            fate_card: COLLISION_CARD.id,
        });
        expect(drawnGiftChange(crash, players)).toEqual({
            players: ["p1", "p3"],
            gifts: [3, 1],
        });
    });

    test("a vote once every pawn has rolled, four rolls apart at least", () => {
        const turns = (pawns: number) =>
            Array.from({ length: 24 }, (_, i) => i + 1).filter(
                (turn) =>
                    voteCards(
                        gifts({ turn, positions: Array(pawns).fill(0) }),
                        8,
                    ).length === 2,
            );
        expect(turns(8)).toEqual([8, 16, 24]);
        expect(turns(4)).toEqual([4, 8, 12, 16, 20, 24]);
        expect(turns(2)).toEqual([4, 8, 12, 16, 20, 24]);
        expect(turns(3)).toEqual([6, 12, 18, 24]);
        expect(nextFate(gifts({ turn: 6, sack: 2 }), [0, 0, 0], 6)).toBe(
            "vote",
        );
        expect(voteCards(gifts({ turn: 6 }), 2)).toEqual([]);
        expect(voteCards(gifts({ turn: 6, gifts: false }), 6)).toEqual([]);
    });

    test("the most chosen card wins, a tie still picks one", () => {
        const voting = gifts({ turn: 6 });
        const voters = (...votes: (number | null)[]) =>
            votes.map((vote, i) => ({ ...player(`p${i}`, i + 1), vote }));
        const cards = voteCards(voting, 3);
        expect(VOTE_CARDS).toEqual(expect.arrayContaining(cards));
        expect(votedCard(voting, voters(1, 1, 0))).toBe(cards[1]);
        expect(votedCard(voting, voters(0, 1, 0))).toBe(cards[0]);
        expect(cards).toContain(votedCard(voting, voters(0, 1, null)));
        expect(everyoneVotedCard(voters(0, null), () => false)).toBe(false);
        expect(everyoneVotedCard(voters(0, null), () => true)).toBe(true);
        expect(everyoneVotedCard(voters(null, null), () => true)).toBe(false);
    });

    test("screens say when the card comes from the vote or the sack", () => {
        const shown = (changes: Partial<BoardRoom>) =>
            fateReason(gifts({ fate_card: "fate-1", ...changes }), 6);
        expect(shown({ turn: 6 })).toBe("vote");
        expect(shown({ positions: [4, 0, 0] })).toBe("sack");
        expect(shown({ positions: [3, 0, 0] })).toBeNull();
        expect(shown({ fate_card: COLLISION_CARD.id })).toBeNull();
    });
});

describe("streaks", () => {
    const playing = (changes: Partial<BoardRoom> = {}) =>
        room({ gifts: true, die: 1, streaks: [2, 1, 0], ...changes });

    test("a game won adds one, a game lost starts again", () => {
        expect(nextStreaks(playing(), [1, 0, 2])).toEqual([3, 0, 1]);
    });

    test("Cite 5 only counts for the team that plays it", () => {
        expect(nextStreaks(playing({ die: 5 }), [0, 0, 0])).toEqual([0, 1, 0]);
    });

    test("not counted without gifts", () => {
        expect(nextStreaks(playing({ gifts: false }), [1, 0, 0])).toBeNull();
    });

    test("teams that earned it go one after the other", () => {
        expect(streakTeam([2, 3, 3])).toBe(2);
        expect(streakTeam([2, 0, 3])).toBe(3);
        expect(streakTeam([2, 0, 0])).toBeNull();
    });

    test("from four pawns, it takes one more game", () => {
        expect(streakTeam([3, 3, 0, 0])).toBeNull();
        expect(streakTeam([3, 4, 0, 0])).toBe(2);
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

describe("the game bag", () => {
    const games = (count: number, excluded: readonly CardKind[] = []) =>
        Array.from({ length: count }, (_, round) =>
            nextGame(
                room({
                    round,
                    excluded_kinds: [...excluded],
                    deck: ["quiz-3"],
                }),
            ),
        );

    test("every game comes out once before any comes back", () => {
        const drawn = games(18);
        for (let cycle = 0; cycle < 3; cycle++) {
            expect([...drawn.slice(cycle * 6, cycle * 6 + 6)].sort()).toEqual(
                [...GAME_KINDS].sort(),
            );
        }
    });

    test("no game twice in a row, even between two rounds of the bag", () => {
        for (const excluded of [
            [],
            ["common", "who", "list", "impostor"],
        ] as const) {
            const drawn = games(40, excluded);
            drawn
                .slice(1)
                .forEach((kind, i) => expect(kind).not.toBe(drawn[i]));
        }
    });

    test("the die shows a face of the game drawn", () => {
        const excluded = ["common", "who", "list", "impostor"] as const;
        for (const kind of ["quiz", "mime"] as const) {
            for (let i = 0; i < 10; i++) {
                expect(kindOfDie(faceOf(kind, excluded), excluded)).toBe(kind);
            }
        }
    });
});

describe("the die", () => {
    test("each face plays one game, in order", () => {
        expect([1, 2, 3, 4, 5, 6].map((face) => kindOfDie(face, []))).toEqual([
            "quiz",
            "common",
            "who",
            "mime",
            "list",
            "impostor",
        ]);
    });

    test("the games left share the faces", () => {
        const excluded = ["common", "who", "list", "impostor"] as const;
        expect([1, 2, 3, 4].map((face) => kindOfDie(face, excluded))).toEqual([
            "quiz",
            "mime",
            "quiz",
            "mime",
        ]);
    });

    test("the game played is the one the die picked, not the pawn's space", () => {
        expect(
            activeSpace(
                room({ status: "landed", die: 4, positions: [3, 0, 0] }),
            ),
        ).toBe("mime");
        expect(activeSpace(room({ status: "fate", die: 4 }))).toBe("fate");
    });
});

describe("Coups du sort on the board", () => {
    test("one space in three, the start aside", () => {
        expect(BOARD[0]).toBe("start");
        expect(BOARD.filter((space) => space === "fate")).toHaveLength(9);
        expect(trackOf(["fate"])).not.toContain("fate");
    });

    test("drawn when the team whose turn it is stops there with its cases", () => {
        const turn = room({ positions: [1, 1, 0] });
        expect(landsOnFate(turn, [3, 1, 0])).toBe(true);
        expect(landsOnFate(turn, [2, 1, 0])).toBe(false);
        // Another team stopping there draws nothing.
        expect(landsOnFate(turn, [1, 3, 0])).toBe(false);
        expect(
            landsOnFate({ ...turn, excluded_kinds: ["fate"] }, [3, 1, 0]),
        ).toBe(false);
    });

    test("not when the pawn stays where it was", () => {
        expect(landsOnFate(room({ positions: [3, 0, 0] }), [3, 0, 0])).toBe(
            false,
        );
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

describe("impostor votes", () => {
    // Player n votes for "player-<suspect>".
    const vote = (voter: number, suspect: number) => ({
        ...answer(voter, voter, {}),
        player_id: `player-${voter}`,
        suspect: `player-${suspect}`,
    });

    test("unmasked with more votes than anyone else", () => {
        const answers = [vote(1, 3), vote(2, 3), vote(3, 1)];
        expect(isUnmasked(answers, "player-3")).toBe(true);
        expect(isUnmasked(answers, "player-1")).toBe(false);
    });

    test("a tie lets the impostor off", () => {
        const answers = [vote(1, 3), vote(2, 1), vote(3, 2), vote(4, 3)];
        expect(isUnmasked([...answers, vote(5, 1)], "player-3")).toBe(false);
    });

    test("no vote against the impostor: not unmasked", () => {
        expect(isUnmasked([], "player-1")).toBe(false);
    });

    test("waits for everyone who is still there", () => {
        const players = [1, 2, 3].map((n) => ({
            id: `player-${n}`,
        })) as BoardPlayer[];
        const answers = [vote(1, 2), vote(2, 1)];
        expect(everyoneVoted(players, answers, () => false)).toBe(false);
        expect(everyoneVoted(players, answers, (id) => id === "player-3")).toBe(
            true,
        );
    });
});

test("past impostors can be picked again, everyone about as often", () => {
    const players = Array.from({ length: 8 }, (_, i) =>
        player(`player-${i}`, i + 1),
    );
    const picks = Array.from(
        { length: 800 },
        (_, round) => impostorOf(room({ round }), players)!.id,
    );
    // Twice in a row: one time in eight on average.
    const repeats = picks.filter((id, i) => id === picks[i - 1]).length;
    expect(repeats).toBeGreaterThan(50);
    expect(repeats).toBeLessThan(150);
    for (const { id } of players) {
        const times = picks.filter((pick) => pick === id).length;
        expect(times).toBeGreaterThan(50);
        expect(times).toBeLessThan(150);
    }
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

    test("Qui de nous ? waits for one vote per team, as the other questions", () => {
        const whoRoom = room({ positions: [0, 0], question_id: "who-1" });
        const votes = [answer(1, 1, {}), answer(2, 2, {})];
        expect(everyoneAnswered(whoRoom, players, votes, nobodyAbsent)).toBe(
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
