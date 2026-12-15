import type { Metadata } from "next";
import { Garland } from "@/components/Garland";
import { TextLink } from "@/components/TextLink";
import { FAQ } from "@/data/faq";
import { PlayLink } from "../PlayLink";

export const metadata: Metadata = {
    title: "Questions fréquentes ~ Les Esprits de Noël",
    description:
        "Les règles en détail : points, égalités, réponses proches, arrivée en cours de partie.",
};

// French punctuation must not wrap alone onto the next line.
const keepPunctuation = (text: string) =>
    text.replace(/ (?=[?!:;»])/g, " ").replace(/« /g, "« ");

export default function FaqPage() {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-6 pt-16 pb-12 text-lg md:py-20">
            <Garland />
            <div className="flex flex-col items-start gap-4">
                <TextLink href="/">Accueil</TextLink>
                <h1 className="text-5xl font-bold text-balance md:text-6xl">
                    Questions fréquentes
                </h1>
            </div>

            {FAQ.map(({ title, entries }) => (
                <section key={title} className="flex flex-col gap-2">
                    <h2 className="text-3xl font-bold">
                        {keepPunctuation(title)}
                    </h2>
                    {entries.map(({ question, answer }) => (
                        <details
                            key={question}
                            className="border-b border-snow-300/20"
                        >
                            <summary className="cursor-pointer rounded py-4 font-semibold marker:text-gold-300 hover:text-gold-300 focus-visible:outline-3 focus-visible:outline-gold-300">
                                {keepPunctuation(question)}
                            </summary>
                            <div className="flex flex-col gap-3 pb-5">
                                {answer.map((paragraph) => (
                                    <p key={paragraph}>
                                        {keepPunctuation(paragraph)}
                                    </p>
                                ))}
                            </div>
                        </details>
                    ))}
                </section>
            ))}

            <div className="text-center">
                <PlayLink />
            </div>
        </main>
    );
}
