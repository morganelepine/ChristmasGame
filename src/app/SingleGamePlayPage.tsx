import type { Metadata } from "next";
import { TextLink } from "@/components/TextLink";
import { SPACE_LABELS } from "@/data/board";
import { GAME_PATHS, isCardGame, type SingleGame } from "@/lib/games";
import { SITE_HOST } from "@/lib/site";
import { BoardActions } from "./board/BoardActions";
import { PlayActions } from "./PlayActions";

export const singleGamePlayMetadata = (game: SingleGame): Metadata => ({
    title: `Jouer à ${SPACE_LABELS[game]} ~ Les Esprits de Noël`,
});

// Home page of a game played alone: resume, join or create a game.
export function SingleGamePlayPage({ game }: { game: SingleGame }) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-12 md:max-w-4xl">
            <h1 className="text-center text-5xl font-bold text-balance md:text-6xl">
                {SPACE_LABELS[game]}
            </h1>
            {isCardGame(game) ? (
                <PlayActions game={game} siteHost={SITE_HOST} />
            ) : (
                <BoardActions game={game} siteHost={SITE_HOST} />
            )}
            <div className="flex justify-center gap-8">
                <TextLink href={GAME_PATHS[game].rules}>
                    Voir les règles
                </TextLink>
                <TextLink href="/faq">FAQ</TextLink>
            </div>
        </main>
    );
}
