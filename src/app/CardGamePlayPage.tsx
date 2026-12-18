import type { Metadata } from "next";
import { TextLink } from "@/components/TextLink";
import { CARD_TYPE_LABELS, type CardType } from "@/data/cards";
import { GAME_PATHS } from "@/lib/games";
import { SITE_HOST } from "@/lib/site";
import { PlayActions } from "./PlayActions";

export const cardGamePlayMetadata = (game: CardType): Metadata => ({
    title: `Jouer à ${CARD_TYPE_LABELS[game]} ~ Les Esprits de Noël`,
});

// Home page of a card game: resume, join or create a game.
export function CardGamePlayPage({ game }: { game: CardType }) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-12 md:max-w-4xl">
            <h1 className="text-center text-5xl font-bold text-balance md:text-6xl">
                {CARD_TYPE_LABELS[game]}
            </h1>
            <PlayActions game={game} siteHost={SITE_HOST} />
            <div className="flex justify-center gap-8">
                <TextLink href={GAME_PATHS[game].rules}>
                    Voir les règles
                </TextLink>
                <TextLink href="/faq">FAQ</TextLink>
            </div>
        </main>
    );
}
