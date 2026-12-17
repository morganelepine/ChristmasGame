import type { Metadata } from "next";
import { TextLink } from "@/components/TextLink";
import { PlayActions } from "./PlayActions";

export const metadata: Metadata = {
    title: "Jouer à Esprit commun ~ Les Esprits de Noël",
};

// Set by Vercel at build time.
const SITE_HOST =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    "christmasgame-wine.vercel.app";

export default function PlayPage() {
    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-12 md:max-w-4xl">
            <h1 className="text-center text-5xl font-bold text-balance md:text-6xl">
                Esprit commun
            </h1>
            <PlayActions siteHost={SITE_HOST} />
            <div className="flex justify-center gap-8">
                <TextLink href="/esprit-commun">Voir les règles</TextLink>
                <TextLink href="/faq">FAQ</TextLink>
            </div>
        </main>
    );
}
