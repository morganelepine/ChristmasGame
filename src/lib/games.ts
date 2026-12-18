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

type GamePaths = Record<"rules" | "home" | Screen, string>;

const CARD_SCREENS = { tv: "/tv", play: "/play" };
const BOARD_SCREENS = { tv: "/board/tv", play: "/board/play" };

const single = (path: string, screens: typeof CARD_SCREENS): GamePaths => ({
    rules: path,
    home: `${path}/jouer`,
    ...screens,
});

// Pages of each game: its rules, its home page, then the shared screen and the phones,
// followed by /CODE.
export const GAME_PATHS: Record<Game, GamePaths> = {
    quiz: single("/culture-g", BOARD_SCREENS),
    common: single("/esprit-commun", CARD_SCREENS),
    who: single("/qui-de-nous", CARD_SCREENS),
    mime: single("/mime", BOARD_SCREENS),
    list: single("/cite-5", BOARD_SCREENS),
    impostor: single("/imposteur", BOARD_SCREENS),
    board: { rules: "/", home: "/board", ...BOARD_SCREENS },
};

export const roomPath = (game: Game, screen: Screen, code: string) =>
    `${GAME_PATHS[game][screen]}/${code}`;
