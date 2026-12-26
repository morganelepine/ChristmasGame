import {
    COMMON_CARDS,
    FATE_CARDS,
    COLLISION_CARD,
    GIFT_FATE_CARDS,
    PAWN_FATE_CARDS,
    IMPOSTORS,
    LIST_PARTIAL,
    LIST_TARGET,
    LISTS,
    MIMES,
    QUIZ,
    REWARDS,
    SACK_SIZE,
    VOTE_CARDS,
    VOTE_MIN_ROLLS,
    WHO_CARDS,
    BOARD,
    dieKinds,
    streakTarget,
    kindOfDie,
    trackOf,
    type CardKind,
    type ChallengeCard,
    type FateCard,
    type GameKind,
    type QuizQuestion,
} from "@/data/board";
import { COLUMNS, computeRound, type Column, type Group } from "./scoring";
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

// The deck is reshuffled at each start: a restarted room gets other draws.
const gameSeed = (room: BoardRoom) => `${room.id}:${room.deck[0] ?? ""}`;

// Game bag: every game comes out once before any comes back, and never twice in a row.
// The deck is reshuffled at each start, so the order changes from one game to the next.
export function nextGame(room: BoardRoom): GameKind {
    const kinds = dieKinds(room.excluded_kinds);
    const seed = `${gameSeed(room)}:bag`;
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
    if (!team || isSingleGame(room)) return false;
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
    // How many times this game came out before: each cycle of the bag (nextGame) holds every
    // game once. The round alone would skip cards, then bring some back too early.
    const index = Math.floor(room.round / dieKinds(room.excluded_kinds).length);
    if (!deck.length) return nth(items, seed, index + 1);
    const id = deck[index % deck.length];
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
        (room.gifts ? GIFT_FATE_CARDS : PAWN_FATE_CARDS).filter(
            (card) =>
                playerCount >= (card.minPlayers ?? 0) &&
                !(card.teamsOnly && room.solo),
        ),
        `${gameSeed(room)}:fate`,
        room.round,
    );

const spaceOf = (position: number) => position % BOARD.length;

// The pawn whose turn it is moved onto a space where another one is (the start aside), and
// they were not already together.
export function collides(room: BoardRoom, positions: number[]) {
    const team = room.active_team;
    if (!team) return false;
    const from = room.positions[team - 1];
    const to = positions[team - 1];
    return (
        to > from &&
        spaceOf(to) !== 0 &&
        positions.some(
            (position, i) =>
                i !== team - 1 &&
                spaceOf(position) === spaceOf(to) &&
                spaceOf(room.positions[i]) !== spaceOf(from),
        )
    );
}

// The two cards the table votes on at the end of this turn; none when no vote is due.
export function voteCards(room: BoardRoom, playerCount: number): FateCard[] {
    const pawns = room.positions.length;
    // With two people, every card is the same swap.
    if (!room.gifts || !pawns || !room.turn || playerCount < 3) return [];
    const every = pawns * Math.ceil(VOTE_MIN_ROLLS / pawns);
    if (room.turn % every !== 0) return [];
    const cards = seededShuffle(
        VOTE_CARDS.filter((card) => playerCount >= (card.minPlayers ?? 0)),
        `${gameSeed(room)}:vote:${room.turn}`,
    ).slice(0, 2);
    return cards.length === 2 ? cards : [];
}

// Chance decides a tie, the same way on every screen.
export function votedCard(
    room: BoardRoom,
    players: BoardPlayer[],
): FateCard | undefined {
    const cards = voteCards(room, players.length);
    const votes = cards.map(
        (_, i) => players.filter((player) => player.vote === i).length,
    );
    return seededShuffle(cards, `${gameSeed(room)}:tie:${room.turn}`).find(
        (card) => votes[cards.indexOf(card)] === Math.max(...votes),
    );
}

export const everyoneVotedCard = (players: BoardPlayer[], isAbsent: IsAbsent) =>
    players.some((player) => player.vote !== null) &&
    players.every((player) => player.vote !== null || isAbsent(player.id));

// What comes before the next turn, one at most: the table's vote, a collision, the space
// the pawn stopped on, or the sack that overflows.
export function nextFate(
    room: BoardRoom,
    moves: number[],
    playerCount: number,
): "vote" | FateCard | null {
    if (isSingleGame(room) || room.excluded_kinds.includes("fate")) return null;
    if (voteCards(room, playerCount).length) return "vote";
    const positions = addMoves(room.positions, moves);
    if (room.gifts && collides(room, positions)) return COLLISION_CARD;
    return landsOnFate(room, positions) || room.sack + 1 >= SACK_SIZE
        ? nextFateCard(room, playerCount)
        : null;
}

// Why the current card came out, when the pawn's space does not show it.
export function fateReason(
    room: BoardRoom,
    playerCount: number,
): "vote" | "sack" | null {
    if (room.fate_card === COLLISION_CARD.id) return null;
    if (voteCards(room, playerCount).length) return "vote";
    const position = room.positions[(room.active_team ?? 1) - 1];
    return BOARD[spaceOf(position)] === "fate" ? null : "sack";
}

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
// Each draw ignores the previous ones: otherwise past impostors would be above suspicion.
// The deck changes at each start, so a restarted room draws other people.
export const impostorOf = (room: BoardRoom, players: BoardPlayer[]) =>
    seededShuffle(
        seatingOrder(players),
        `${gameSeed(room)}:impostor:${room.round}`,
    ).at(0);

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

// Games won in a row, once this one is counted. Only the team whose turn it is plays
// Cite 5: the others keep their streak. Null when streaks do not count.
export function nextStreaks(room: BoardRoom, moves: number[]): number[] | null {
    if (!room.gifts || isSingleGame(room)) return null;
    const aloneInPlay = activeSpace(room) === "list";
    return room.positions.map((_, i) => {
        const streak = room.streaks[i] ?? 0;
        if (aloneInPlay && i + 1 !== room.active_team) return streak;
        return moves[i] > 0 ? streak + 1 : 0;
    });
}

// The team that moves the gifts now; several can earn it in the same turn, one after the other.
export function streakTeam(streaks: readonly number[]): number | null {
    const target = streakTarget(streaks.length);
    const index = streaks.findIndex((streak) => streak >= target);
    return index === -1 ? null : index + 1;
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

// People sit around the table in the order they joined.
export const seatingOrder = (players: BoardPlayer[]) =>
    [...players].sort(byTime);

export type GiftChange = { players: string[]; gifts: number[] };

const noChange: GiftChange = { players: [], gifts: [] };

const swapPairs = (pairs: [BoardPlayer, BoardPlayer][]): GiftChange => ({
    players: pairs.flatMap(([a, b]) => [a.id, b.id]),
    gifts: pairs.flatMap(([a, b]) => [b.gift, a.gift]),
});

export const swapGifts = (a: BoardPlayer, b: BoardPlayer): GiftChange =>
    a.id === b.id ? noChange : swapPairs([[a, b]]);

export function neighbor(
    players: BoardPlayer[],
    player: BoardPlayer,
    side: "left" | "right",
): BoardPlayer | null {
    const seats = seatingOrder(players);
    const start = seats.findIndex((seat) => seat.id === player.id);
    if (start === -1 || seats.length < 2) return null;
    const step = side === "left" ? 1 : -1;
    return seats[(start + step + seats.length) % seats.length];
}

// Every gift moves on by some seats, around the given order.
function passGifts(seats: BoardPlayer[], steps: number): GiftChange {
    const count = seats.length;
    if (count < 2) return noChange;
    return {
        players: seats.map((player) => player.id),
        gifts: seats.map(
            (_, i) => seats[(((i - steps) % count) + count) % count].gift,
        ),
    };
}

// Gifts pass to the left (positive) or right (negative).
export const rotateGifts = (players: BoardPlayer[], steps: number) =>
    passGifts(seatingOrder(players), steps);

// Member by member; in uneven teams, the extra people keep their gift.
function swapTeamGifts(players: BoardPlayer[], a: number, b: number) {
    const [first, second] = [a, b].map((team) =>
        seatingOrder(players.filter((player) => player.team === team)),
    );
    return swapPairs(
        first
            .slice(0, second.length)
            .map((player, i): [BoardPlayer, BoardPlayer] => [
                player,
                second[i],
            ]),
    );
}

// Cards whose result is left to chance or to the ranking: the same on every screen, so
// people see who takes which gift before it is applied. Null for the other cards.
export function drawnGiftChange(
    room: BoardRoom,
    players: BoardPlayer[],
): GiftChange | null {
    const seed = `${gameSeed(room)}:gifts:${room.turn}`;
    const mixed = seededShuffle(seatingOrder(players), seed);
    const teams = seededShuffle(
        room.positions.map((_, i) => i + 1),
        seed,
    );
    switch (currentFateCard(room)?.effect.kind) {
        case "shuffleAll":
            // One big circle: nobody can get their own gift back.
            return passGifts(mixed, 1);
        case "swapPairs":
            // With an odd number, the last person keeps their gift.
            return swapPairs(
                Array.from(
                    { length: Math.floor(mixed.length / 2) },
                    (_, i): [BoardPlayer, BoardPlayer] => [
                        mixed[2 * i],
                        mixed[2 * i + 1],
                    ],
                ),
            );
        case "swapExtremes": {
            // Shuffled first: chance decides between teams level on the board.
            const ranked = teams.sort(
                (a, b) => room.positions[b - 1] - room.positions[a - 1],
            );
            return swapTeamGifts(players, ranked[0], ranked[ranked.length - 1]);
        }
        case "collide": {
            // With several pawns on the space, chance picks one.
            const team = room.active_team ?? 1;
            const space = spaceOf(room.positions[team - 1]);
            const other = teams.find(
                (candidate) =>
                    candidate !== team &&
                    spaceOf(room.positions[candidate - 1]) === space,
            );
            return other ? swapTeamGifts(players, team, other) : noChange;
        }
        case "swapTeams": {
            const team = room.active_team ?? 1;
            const other = teams.find((candidate) => candidate !== team);
            return other ? swapTeamGifts(players, team, other) : noChange;
        }
        default:
            return null;
    }
}

// Who holds which gift once the card is applied, or will: for the cards left to chance,
// known before. Null when the screens have nothing to show yet.
export function giftMoves(
    room: BoardRoom,
    players: BoardPlayer[],
): { player: BoardPlayer; gift: number }[] | null {
    const done = room.gift_moves.length > 0;
    const change = done ? null : drawnGiftChange(room, players);
    if (!done && !change) return null;
    return (change?.players ?? room.gift_moves).flatMap((id, i) => {
        const player = players.find((other) => other.id === id);
        return player
            ? [{ player, gift: change?.gifts[i] ?? player.gift }]
            : [];
    });
}

export function randomOther(
    players: BoardPlayer[],
    player: BoardPlayer,
    random: () => number = Math.random,
): BoardPlayer | null {
    const others = players.filter((other) => other.id !== player.id);
    return others.length ? others[Math.floor(random() * others.length)] : null;
}
