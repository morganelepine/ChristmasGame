import type { GameKind } from "@/data/board";
import type { CardType } from "@/data/cards";

// Each game of the board also plays alone. Esprit commun and Qui de nous ? use the card
// engine (and its screens); the others use the board's, without the board.
export type SingleGame = GameKind;
export type Game = SingleGame | "board";
export type Screen = "tv" | "play";

// Order of the home page.
export const SINGLE_GAMES: SingleGame[] = [
    "quiz",
    "common",
    "mime",
    "who",
    "list",
    "impostor",
];

export const isCardGame = (game: Game): game is CardType =>
    game === "common" || game === "who";

type GamePaths = Record<"rules" | "home" | "play", string>;

// Phones of the card engine (Esprit commun, Qui de nous ?) and of the board's.
const CARD_PLAY = "/play";
const BOARD_PLAY = "/board/play";
// Only the board has a shared screen: the games played alone are on the phones only.
const BOARD_TV = "/board/tv";

const single = (path: string, play: string): GamePaths => ({
    rules: path,
    home: `${path}/jouer`,
    play,
});

// Pages of each game: its rules, its home page, then its phones, followed by /CODE.
export const GAME_PATHS: Record<Game, GamePaths> = {
    quiz: single("/culture-g", BOARD_PLAY),
    common: single("/esprit-commun", CARD_PLAY),
    who: single("/qui-de-nous", CARD_PLAY),
    mime: single("/mime", BOARD_PLAY),
    list: single("/cite-5", BOARD_PLAY),
    impostor: single("/imposteur", BOARD_PLAY),
    board: { rules: "/", home: "/board", play: BOARD_PLAY },
};

// Where a game is created: the board on the shared screen, the others on a phone.
export const creationScreen = (game: Game): Screen =>
    game === "board" ? "tv" : "play";

export const roomPath = (game: Game, screen: Screen, code: string) =>
    `${screen === "tv" ? BOARD_TV : GAME_PATHS[game].play}/${code}`;
