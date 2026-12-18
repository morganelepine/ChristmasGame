export type Game = "card" | "board";
export type Screen = "tv" | "play";

// Pages of each game: its home page, then the shared screen and the phones, followed by /CODE.
export const GAME_PATHS: Record<Game, Record<"home" | Screen, string>> = {
    card: { home: "/jouer", tv: "/tv", play: "/play" },
    board: { home: "/board", tv: "/board/tv", play: "/board/play" },
};

export const roomPath = (game: Game, screen: Screen, code: string) =>
    `${GAME_PATHS[game][screen]}/${code}`;
