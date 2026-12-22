import type { Metadata } from "next";
import { TextLink } from "@/components/TextLink";
import { FAQ, type FaqEntry } from "@/data/faq";

export const metadata: Metadata = {
    title: "Questions fréquentes ~ Les Esprits de Noël",
    description:
        "Les règles en détail : points, égalités, réponses proches, arrivée en cours de partie.",
};

// French punctuation must not wrap alone onto the next line.
const keepPunctuation = (text: string) =>
    text.replace(/ (?=[?!:;»])/g, " ").replace(/« /g, "« ");

function FaqTable({ caption, head, rows }: NonNullable<FaqEntry["table"]>) {
    return (
        // Equal columns; no border under the last row, the answer already ends with one.
        <table className="w-full table-fixed text-left">
            <caption className="pb-2 text-left font-semibold">
                {caption}
            </caption>
            <thead>
                <tr className="border-b border-ink/15 text-ink-muted">
                    {head.map((cell) => (
                        <th
                            key={cell}
                            scope="col"
                            className="py-2 pr-4 font-normal"
                        >
                            {cell}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map(([first, ...cells]) => (
                    <tr
                        key={first}
                        className="border-b border-ink/15 last:border-b-0"
                    >
                        <th scope="row" className="py-2 pr-4 font-semibold">
                            {first}
                        </th>
                        {cells.map((cell, i) => (
                            <td key={i} className="py-2 pr-4">
                                {cell}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default function FaqPage() {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-6 py-12 text-lg md:py-20">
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
                    {entries.map(({ question, answer, table }) => (
                        <details
                            key={question}
                            className="border-b border-ink/15"
                        >
                            <summary className="cursor-pointer rounded py-4 font-semibold marker:text-accent hover:text-accent focus-visible:outline-3 focus-visible:outline-accent">
                                {keepPunctuation(question)}
                            </summary>
                            <div className="flex flex-col gap-3 pb-5">
                                {answer.map((paragraph) => (
                                    <p key={paragraph}>
                                        {keepPunctuation(paragraph)}
                                    </p>
                                ))}
                                {table && <FaqTable {...table} />}
                            </div>
                        </details>
                    ))}
                </section>
            ))}
        </main>
    );
}
