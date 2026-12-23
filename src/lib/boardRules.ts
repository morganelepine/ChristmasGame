import {
    COMMON_CARDS,
    FATE_CARDS,
    PAWN_FATE_CARDS,
    IMPOSTORS,
    LIST_PARTIAL,
    LIST_TARGET,
    LISTS,
    MIMES,
    QUIZ,
    REWARDS,
    WHO_CARDS,
    BOARD,
    dieKinds,
    kindOfDie,
    trackOf,
    type CardKind,
    type ChallengeCard,
    type GameKind,
    type QuizQuestion,
} from "@/data/board";
import { computeRound, type Column, type Group } from "./scoring";
import type {
    BoardAnswer,
    BoardPlayer,
    BoardRoom,
    SingleBoardGame,
} from "./boardTypes";
import type { IsAbsent } from "./answered";
import { drawDeck, shuffle } from "./random";
import type { Answer } from "./types";

// Same sequence for the same seed: every screen agrees without storing it.
function seededRandom(seed: string): () => number {
    let state = 0;
    for (const char of seed) {
        state = (Math.imul(state, 31) + (char.codePointAt(0) ?? 0)) | 0;
    }
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const seededShuffle = <T>(items: readonly T[], seed: string): T[] =>
    shuffle(items, seededRandom(seed));

// Game bag: every game comes out once before any comes back, and never twice in a row.
// The deck is reshuffled at each start, so the order changes from one game to the next.
export function nextGame(room: BoardRoom): GameKind {
    const kinds = dieKinds(room.excluded_kinds);
    const seed = `${room.id}:${room.deck[0] ?? ""}:bag`;
    let order: GameKind[] = [];
    for (
        let cycle = 0;
        cycle <= Math.floor(room.round / kinds.length);
        cycle++
    ) {
        const last = order.at(-1);
        order = seededShuffle(kinds, `${seed}:${cycle}`);
        if (order.length > 1 && order[0] === last) order.push(order.shift()!);
    }
    return order[room.round % kinds.length];
}

// The die shows a face of the game drawn from the bag (one of several when games share faces).
export function faceOf(kind: GameKind, excluded: readonly CardKind[]): number {
    const faces = [1, 2, 3, 4, 5, 6].filter(
        (face) => kindOfDie(face, excluded) === kind,
    );
    return faces[Math.floor(Math.random() * faces.length)];
}

// Each room walks through its own shuffled list: no repeat before the list runs out.
const nth = <T>(items: readonly T[], seed: string, index: number): T =>
    seededShuffle(items, seed)[(index - 1) % items.length];

export const teamCount = (room: BoardRoom) => room.positions.length;

export const isSingleGame = (room: BoardRoom) => room.game !== "board";

// The game the die picked, or the Coup du sort the pawn stopped on.
export function activeSpace(room: BoardRoom) {
    if (room.game !== "board") return room.game;
    if (room.status === "fate") return "fate";
    return room.die ? kindOfDie(room.die, room.excluded_kinds) : null;
}

// Only the team whose turn it is, and only when its own cases won stop it there: a pawn
// moved by a Coup du sort, or by another team's game, does not draw one.
export function landsOnFate(room: BoardRoom, positions: number[]) {
    const team = room.active_team;
    if (!team) return false;
    const position = positions[team - 1];
    return (
        position > room.positions[team - 1] &&
        trackOf(room.excluded_kinds)[position % BOARD.length] === "fate"
    );
}

// Without the board, the host's selection is played in order. On the board, the deck holds
// every card, those not played yet first; rooms started before it existed have none.
function nextFrom<T extends { id: string }>(
    room: BoardRoom,
    items: readonly T[],
    seed: string,
): T | undefined {
    if (isSingleGame(room))
        return items.find((item) => item.id === room.deck[room.round]);
    const ids = new Set(items.map((item) => item.id));
    const deck = room.deck.filter((id) => ids.has(id));
    if (!deck.length) return nth(items, seed, room.round + 1);
    const id = deck[room.round % deck.length];
    return items.find((item) => item.id === id);
}

export type QuestionKind = "quiz" | "common" | "who";

const QUESTIONS: Record<QuestionKind, readonly { id: string }[]> = {
    quiz: QUIZ,
    common: COMMON_CARDS,
    who: WHO_CARDS,
};

export const nextQuestionId = (room: BoardRoom, kind: QuestionKind) =>
    nextFrom(room, QUESTIONS[kind], `${room.id}:${kind}`)?.id;

export const currentQuiz = (room: BoardRoom) =>
    QUIZ.find((question) => question.id === room.question_id);

export const currentCommonCard = (room: BoardRoom) =>
    COMMON_CARDS.find((card) => card.id === room.question_id);

export const currentWhoCard = (room: BoardRoom) =>
    WHO_CARDS.find((card) => card.id === room.question_id);

// Answers close on their own once every team has answered, except a team whose members
// are all absent.
export function everyoneAnswered(
    room: BoardRoom,
    players: BoardPlayer[],
    answers: BoardAnswer[],
    isAbsent: IsAbsent,
): boolean {
    return (
        answers.length > 0 &&
        room.positions.every((_, i) => {
            const team = i + 1;
            return (
                answers.some((answer) => answer.team === team) ||
                players
                    .filter((player) => player.team === team)
                    .every((player) => isAbsent(player.id))
            );
        })
    );
}

export const nextFateCard = (room: BoardRoom, playerCount: number) =>
    nth(
        (room.gifts ? FATE_CARDS : PAWN_FATE_CARDS).filter(
            (card) => playerCount >= (card.minPlayers ?? 0),
        ),
        `${room.id}:fate`,
        room.round,
    );

export type ChallengeKind = "mime" | "list" | "impostor";

const CHALLENGES = {
    mime: MIMES,
    list: LISTS,
    impostor: IMPOSTORS,
} satisfies Record<ChallengeKind, readonly ChallengeCard[]>;

// Built by the host's phone at the start: a new game, or a restart, avoids the cards it
// already played. Coups du sort are not in it: they repeat on purpose.
export function boardDeck(
    excluded: readonly string[],
    played: ReadonlySet<string>,
): string[] {
    const kinds = { ...QUESTIONS, ...CHALLENGES };
    return (Object.keys(kinds) as (keyof typeof kinds)[])
        .filter((kind) => !excluded.includes(kind))
        .flatMap((kind) => {
            const ids = kinds[kind].map((card) => card.id);
            return drawDeck(ids, ids.length, played);
        });
}

// The card type of each kind: Imposteur cards also carry the decoy word.
type ChallengeOf<K extends ChallengeKind> = (typeof CHALLENGES)[K][number];

// Cards of a game played without the board, for the host's selection.
export const cardIdsOf = (game: SingleBoardGame) =>
    (game === "quiz" ? QUIZ : CHALLENGES[game]).map((card) => card.id);

// Drawn before the timer starts, so a mime can be read while the host gets ready.
export const nextChallenge = (room: BoardRoom, kind: ChallengeKind) =>
    nextFrom(room, CHALLENGES[kind], `${room.id}:${kind}`);

export const currentChallenge = <K extends ChallengeKind>(
    room: BoardRoom,
    kind: K,
): ChallengeOf<K> | undefined =>
    (CHALLENGES[kind] as readonly ChallengeOf<K>[]).find(
        (card) => card.id === room.question_id,
    );

// Drawn among everyone, whatever their team; same pick on every screen.
export const impostorOf = (room: BoardRoom, players: BoardPlayer[]) =>
    players.length
        ? nth(seatingOrder(players), `${room.id}:impostor`, room.round)
        : undefined;

export const currentFateCard = (room: BoardRoom) =>
    FATE_CARDS.find((card) => card.id === room.fate_card);

// The right answer is often the second one in the data: shuffle the display order.
export const choiceOrder = (room: BoardRoom): number[] =>
    seededShuffle([0, 1, 2, 3], `${room.id}:${room.round}`);

const noMoves = (room: BoardRoom) => room.positions.map(() => 0);

// Postgres timestamps share one format: comparing the strings keeps the microseconds
// (localeCompare would apply language rules).
const byTime = (a: { created_at: string }, b: { created_at: string }) =>
    Number(a.created_at > b.created_at) - Number(a.created_at < b.created_at);

// Fastest right answer: best reward; other right answers: smaller reward.
export function quizMoves(
    room: BoardRoom,
    question: QuizQuestion,
    answers: BoardAnswer[],
): number[] {
    const moves = noMoves(room);
    answers
        .filter((answer) => answer.choice === question.answer)
        .sort(byTime)
        .forEach((answer, i) => {
            moves[answer.team - 1] = i === 0 ? REWARDS.best : REWARDS.correct;
        });
    return moves;
}

// Board answers as card-game answers, to share their scoring and review.
const asCardAnswers = (
    answers: BoardAnswer[],
    playerId: (answer: BoardAnswer) => string,
): Answer[] =>
    answers.map((answer) => ({
        id: answer.id,
        room_id: answer.room_id,
        round: answer.round,
        player_id: playerId(answer),
        most: answer.most,
        least: answer.least,
    }));

// One "player" per team (its number as id).
export const teamAnswers = (answers: BoardAnswer[]) =>
    asCardAnswers(answers, (answer) => String(answer.team));

const commonRound = (room: BoardRoom, answers: BoardAnswer[]) =>
    computeRound(teamAnswers(answers), room);

const COLUMNS = ["most", "least"] as const;

// Cases won by a team in one column (indexed by team - 1): one per right column, no points.
export type ColumnMove = { steps: number; rejected: boolean };
type ColumnMoves = Record<Column, ColumnMove>;

const noColumnMoves = (room: BoardRoom): ColumnMoves[] =>
    room.positions.map(() => ({
        most: { steps: 0, rejected: false },
        least: { steps: 0, rejected: false },
    }));

const sumColumns = (columns: ColumnMoves[]) =>
    columns.map(({ most, least }) => most.steps + least.steps);

// A column is right when the team's answer would score in the card game.
export function commonColumnMoves(
    room: BoardRoom,
    answers: BoardAnswer[],
): ColumnMoves[] {
    const result = noColumnMoves(room);
    const round = commonRound(room, answers);
    for (const column of COLUMNS) {
        for (const group of round[column]) {
            for (const team of group.playerIds) {
                result[Number(team) - 1][column] = {
                    steps: group.points > 0 ? 1 : 0,
                    rejected: group.rejected,
                };
            }
        }
    }
    return result;
}

export const commonMoves = (room: BoardRoom, answers: BoardAnswer[]) =>
    sumColumns(commonColumnMoves(room, answers));

// Teams' votes grouped by name, as in the card game.
export const whoRound = (answers: BoardAnswer[]) =>
    computeRound(teamAnswers(answers), { merges: {}, rejected: [] }, "who");

// The most chosen names (all of them on a tie); none when every vote differs.
export function majorityGroups(groups: Group[]): Group[] {
    const max = Math.max(0, ...groups.map((group) => group.playerIds.length));
    return max > 1
        ? groups.filter((group) => group.playerIds.length === max)
        : [];
}

// A column is right for the teams that chose a name in the lead.
export function whoColumnMoves(
    room: BoardRoom,
    answers: BoardAnswer[],
): ColumnMoves[] {
    const result = noColumnMoves(room);
    const round = whoRound(answers);
    for (const column of COLUMNS) {
        for (const group of majorityGroups(round[column])) {
            for (const team of group.playerIds) {
                result[Number(team) - 1][column] = {
                    steps: 1,
                    rejected: false,
                };
            }
        }
    }
    return result;
}

export const whoMoves = (room: BoardRoom, answers: BoardAnswer[]) =>
    sumColumns(whoColumnMoves(room, answers));

// The miming team scores only if someone finds; the finder scores too.
export function mimeMoves(room: BoardRoom, finder: number | null): number[] {
    const moves = noMoves(room);
    if (finder === null || !room.active_team || finder === room.active_team) {
        return moves;
    }
    moves[room.active_team - 1] = REWARDS.best;
    moves[finder - 1] = REWARDS.correct;
    return moves;
}

// Only the team whose turn it is moves: all the answers for the best reward, a few for the smaller one.
export function listMoves(room: BoardRoom, found: number): number[] {
    const moves = noMoves(room);
    if (!room.active_team) return moves;
    moves[room.active_team - 1] =
        found >= LIST_TARGET
            ? REWARDS.best
            : found >= LIST_PARTIAL
              ? REWARDS.correct
              : 0;
    return moves;
}

// Imposteur: votes received by each suspect.
export function impostorVotes(answers: BoardAnswer[]): Map<string, number> {
    const votes = new Map<string, number>();
    for (const { suspect } of answers)
        if (suspect) votes.set(suspect, (votes.get(suspect) ?? 0) + 1);
    return votes;
}

// Unmasked only with more votes than anyone else: a tie lets the impostor off.
export function isUnmasked(answers: BoardAnswer[], impostorId: string) {
    const votes = impostorVotes(answers);
    const against = votes.get(impostorId) ?? 0;
    return (
        against > 0 &&
        [...votes].every(([id, count]) => id === impostorId || count < against)
    );
}

export const everyoneVoted = (
    players: BoardPlayer[],
    answers: BoardAnswer[],
    isAbsent: IsAbsent,
) =>
    answers.length > 0 &&
    players.every(
        (player) =>
            isAbsent(player.id) ||
            answers.some((answer) => answer.player_id === player.id),
    );

// Unmasked: every other team moves a little. Not unmasked: the impostor's team moves more.
export function impostorMoves(
    room: BoardRoom,
    impostorTeam: number | null,
    unmasked: boolean,
): number[] {
    const moves = noMoves(room);
    if (!impostorTeam) return moves;
    return unmasked
        ? moves.map((_, i) => (i + 1 === impostorTeam ? 0 : REWARDS.correct))
        : moves.map((_, i) => (i + 1 === impostorTeam ? REWARDS.best : 0));
}

export const addMoves = (positions: number[], moves: number[]) =>
    positions.map((position, i) => position + (moves[i] ?? 0));

// A pawn never goes back past the start.
export function moveTeam(positions: number[], team: number, steps: number) {
    return positions.map((position, i) =>
        i === team - 1 ? Math.max(0, position + steps) : position,
    );
}

// Highest distance first; equal distances share a rank.
export function teamRanking(room: BoardRoom) {
    const sorted = room.positions
        .map((position, i) => ({ team: i + 1, position }))
        .sort((a, b) => b.position - a.position);
    return sorted.map((entry) => ({
        ...entry,
        rank:
            sorted.findIndex((other) => other.position === entry.position) + 1,
    }));
}

// A frozen gift does not move at all, whoever triggers the card.
export const isFrozen = (player: BoardPlayer, turn: number) =>
    player.frozen_until >= turn;

// "Turns" on cards are full rounds: every team rolls once per turn.
export const frozenUntil = (room: BoardRoom, turns: number) =>
    room.turn + turns * teamCount(room);

// People sit around the table in the order they joined.
export const seatingOrder = (players: BoardPlayer[]) =>
    [...players].sort(byTime);

export type GiftChange = { players: string[]; gifts: number[] };

const noChange: GiftChange = { players: [], gifts: [] };

export function swapGifts(
    a: BoardPlayer,
    b: BoardPlayer,
    turn: number,
): GiftChange {
    if (a.id === b.id || isFrozen(a, turn) || isFrozen(b, turn)) {
        return noChange;
    }
    return { players: [a.id, b.id], gifts: [b.gift, a.gift] };
}

// Closest person on that side whose gift can move.
export function neighbor(
    players: BoardPlayer[],
    player: BoardPlayer,
    side: "left" | "right",
    turn: number,
): BoardPlayer | null {
    const seats = seatingOrder(players);
    const start = seats.findIndex((seat) => seat.id === player.id);
    const step = side === "left" ? 1 : -1;
    const count = seats.length;
    for (let offset = 1; offset < count; offset++) {
        const seat = seats[(((start + step * offset) % count) + count) % count];
        if (!isFrozen(seat, turn)) return seat;
    }
    return null;
}

// Gifts pass to the left (1) or right (-1); frozen gifts stay where they are.
export function rotateGifts(
    players: BoardPlayer[],
    direction: 1 | -1,
    turn: number,
): GiftChange {
    const moving = seatingOrder(players).filter(
        (player) => !isFrozen(player, turn),
    );
    if (moving.length < 2) return noChange;
    return {
        players: moving.map((player) => player.id),
        gifts: moving.map(
            (_, i) =>
                moving[(i - direction + moving.length) % moving.length].gift,
        ),
    };
}

export function randomOther(
    players: BoardPlayer[],
    player: BoardPlayer,
    turn: number,
    random: () => number = Math.random,
): BoardPlayer | null {
    const others = players.filter(
        (other) => other.id !== player.id && !isFrozen(other, turn),
    );
    return others.length ? others[Math.floor(random() * others.length)] : null;
}
