import type { CardType } from "@/data/cards";

// The card games share the card engine (and its screens); the board has its own.
export type Game = CardType | "board";
export type Screen = "tv" | "play";

type GamePaths = Record<"rules" | "home" | Screen, string>;

const CARD_SCREENS = { tv: "/tv", play: "/play" };

// Pages of each game: its rules, its home page, then the shared screen and the phones,
// followed by /CODE.
export const GAME_PATHS: Record<Game, GamePaths> = {
    common: {
        rules: "/esprit-commun",
        home: "/esprit-commun/jouer",
        ...CARD_SCREENS,
    },
    who: { rules: "/qui-de-nous", home: "/qui-de-nous/jouer", ...CARD_SCREENS },
    board: { rules: "/", home: "/board", tv: "/board/tv", play: "/board/play" },
};

export const roomPath = (game: Game, screen: Screen, code: string) =>
    `${GAME_PATHS[game][screen]}/${code}`;
