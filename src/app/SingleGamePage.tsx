import type { StaticImageData } from "next/image";
import { TextLink } from "@/components/TextLink";
import { SPACE_LABELS } from "@/data/board";
import { isCardGame, type SingleGame } from "@/lib/games";
import { HowToPlay } from "./HowToPlay";
import { PlayLink } from "./PlayLink";
import { ScreenPair } from "./ScreenPair";
import { SetupList } from "./SetupList";
import { SingleGameRules } from "./SingleGameRules";

export type Screens = {
    tv: StaticImageData;
    tvAlt: string;
    phone: StaticImageData;
    phoneAlt: string;
};

// Rules page of a game played alone, without the board. Games without screenshots yet
// keep the text on its own.
export function SingleGamePage({
    game,
    tagline,
    screens,
}: {
    game: SingleGame;
    tagline: string;
    screens?: Screens;
}) {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 pt-16 pb-12 md:gap-24 md:px-10 md:py-20">
            <div className="flex flex-col gap-6">
                <TextLink href="/">Accueil</TextLink>
                <div
                    className={`grid items-center gap-12 ${screens ? "lg:grid-cols-[2fr_3fr] lg:gap-16" : ""}`}
                >
                    <div className="flex flex-col items-start gap-6">
                        <h1 className="text-6xl font-bold text-balance lg:text-7xl">
                            {SPACE_LABELS[game]}
                        </h1>
                        <p className="text-2xl text-balance">{tagline}</p>
                        <PlayLink game={game} />
                        <SetupList
                            players={
                                isCardGame(game)
                                    ? "Chacun·e pour soi, idéalement à quatre ou plus"
                                    : "Chacun·e pour soi, idéalement à quatre ou plus, 16 au plus"
                            }
                        />
                    </div>
                    {screens && <ScreenPair {...screens} eager />}
                </div>
            </div>
            {isCardGame(game) ? (
                <HowToPlay game={game} />
            ) : (
                <SingleGameRules game={game} />
            )}
            <div className="flex flex-col items-center border-t border-ink/15 pt-12 text-lg">
                <PlayLink game={game} />
            </div>
        </main>
    );
}
