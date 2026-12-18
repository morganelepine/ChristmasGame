import type { Metadata } from "next";
import { TextLink } from "@/components/TextLink";
import { HowToPlay } from "../HowToPlay";
import { PlayLink } from "../PlayLink";
import { ScreenPair } from "../ScreenPair";
import { SetupList } from "../SetupList";
import phoneCommon from "../screenshots/phone-common.webp";
import tvReveal from "../screenshots/tv-reveal-common.webp";

export const metadata: Metadata = {
    title: "Esprit commun ~ Les Esprits de Noël",
    description:
        "Le jeu de cartes des fêtes où il faut deviner ce que les autres vont répondre.",
};

export default function CommonGamePage() {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 pt-16 pb-12 md:gap-24 md:px-10 md:py-20">
            <div className="flex flex-col gap-6">
                <TextLink href="/">Les Esprits de Noël</TextLink>
                <div className="grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
                    <div className="flex flex-col items-start gap-6">
                        <h1 className="text-6xl font-bold text-balance lg:text-7xl">
                            Esprit commun
                        </h1>
                        <p className="text-2xl text-balance">
                            Le jeu de cartes où il faut deviner ce que les
                            autres vont répondre.
                        </p>
                        <PlayLink />
                        <SetupList players="Chacun·e pour soi, idéalement à quatre ou plus" />
                    </div>
                    <ScreenPair
                        tv={tvReveal}
                        tvAlt="Sur la TV : les réponses à « Un dessert de Noël » regroupées avec leurs points, et le classement."
                        phone={phoneCommon}
                        phoneAlt="Sur un téléphone : les deux réponses à écrire, « Bûche » pour la plus citée et « Panettone » pour la moins citée."
                        eager
                    />
                </div>
            </div>
            <HowToPlay />
            <div className="flex flex-col items-center gap-6 border-t border-ink/15 pt-12 text-lg">
                <PlayLink />
                <TextLink href="/faq">Questions fréquentes</TextLink>
            </div>
        </main>
    );
}
