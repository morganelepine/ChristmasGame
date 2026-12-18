import type { StaticImageData } from "next/image";
import { TextLink } from "@/components/TextLink";
import { CARD_TYPE_LABELS, type CardType } from "@/data/cards";
import { HowToPlay } from "./HowToPlay";
import { PlayLink } from "./PlayLink";
import { ScreenPair } from "./ScreenPair";
import { SetupList } from "./SetupList";

// Rules page of a card game, played alone without the board.
export function CardGamePage({
    game,
    tagline,
    tv,
    tvAlt,
    phone,
    phoneAlt,
}: {
    game: CardType;
    tagline: string;
    tv: StaticImageData;
    tvAlt: string;
    phone: StaticImageData;
    phoneAlt: string;
}) {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 pt-16 pb-12 md:gap-24 md:px-10 md:py-20">
            <div className="flex flex-col gap-6">
                <TextLink href="/">Accueil</TextLink>
                <div className="grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
                    <div className="flex flex-col items-start gap-6">
                        <h1 className="text-6xl font-bold text-balance lg:text-7xl">
                            {CARD_TYPE_LABELS[game]}
                        </h1>
                        <p className="text-2xl text-balance">{tagline}</p>
                        <PlayLink game={game} />
                        <SetupList players="Chacun·e pour soi, idéalement à quatre ou plus" />
                    </div>
                    <ScreenPair
                        tv={tv}
                        tvAlt={tvAlt}
                        phone={phone}
                        phoneAlt={phoneAlt}
                        eager
                    />
                </div>
            </div>
            <HowToPlay game={game} />
            <div className="flex flex-col items-center border-t border-ink/15 pt-12 text-lg">
                <PlayLink game={game} />
            </div>
        </main>
    );
}
