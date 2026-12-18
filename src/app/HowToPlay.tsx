import type { StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { CARD_TYPE_LABELS, COLUMN_LABELS } from "@/data/cards";
import phoneWho from "./screenshots/phone-who.webp";
import tvLobby from "./screenshots/tv-lobby.webp";
import tvQuestionWho from "./screenshots/tv-question-who.webp";
import tvReveal from "./screenshots/tv-reveal-common.webp";
import { ZoomableImage } from "./ZoomableImage";

// Sample round for « Un dessert de Noël », with the points given by computeRound().
const EXAMPLE = [
    { answer: "Bûche", count: 3, most: 2, least: 0 },
    { answer: "Pavlova", count: 2, most: 1, least: 1 },
    { answer: "Nougat", count: 1, most: 0, least: 2 },
];

const STEPS: Step[] = [
    {
        title: "Créez la partie",
        text: "Le grand écran affiche un QR code. La première personne qui le scanne devient l'hôte·sse\u00a0: elle choisit les cartes et lance la partie.",
        image: tvLobby,
        alt: "Sur la TV : le QR code, le code de la partie et les prénoms des six personnes inscrites.",
    },
    {
        title: "Répondez en secret",
        text: "À chaque carte, tout le monde répond sur son téléphone avant la fin du temps. Une réponse envoyée ne se change plus.",
        image: tvQuestionWho,
        alt: "Sur la TV : la carte « Pleurer devant un film de Noël », le temps restant et les personnes qui ont déjà répondu.",
    },
    {
        title: "Comparez vos réponses",
        text: "Les réponses, les points et le classement s'affichent sur le grand écran. Puis on passe à la carte suivante.",
        image: tvReveal,
        alt: "Sur la TV : les réponses regroupées avec leurs points, et le classement.",
    },
];

export type Step = {
    title: string;
    text: ReactNode;
    image: StaticImageData;
    alt: string;
};

// A game term highlighted in the rules (space names, the gifts option).
export function Term({ children }: { children: ReactNode }) {
    return <strong className="text-accent">{children}</strong>;
}

export function Section({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <section className="flex flex-col gap-4">
            <h3 className="text-3xl font-bold">{title}</h3>
            {children}
        </section>
    );
}

export function Steps({ steps }: { steps: Step[] }) {
    return (
        <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map(({ title, text, image, alt }, index) => (
                <li key={title} className="flex flex-col gap-6">
                    <h4 className="font-display text-xl lg:text-2xl">
                        <span className="text-accent">{index + 1}.</span>{" "}
                        {title}
                    </h4>
                    <ZoomableImage
                        src={image}
                        alt={alt}
                        sizes="(min-width: 768px) 33vw, 100vw"
                    />
                    <p className="whitespace-pre-line">{text}</p>
                </li>
            ))}
        </ol>
    );
}

// A game's rules on the home page, with an anchor for the links at the top.
export function GameRules({
    id,
    title,
    children,
}: {
    id: string;
    title: string;
    children: ReactNode;
}) {
    return (
        <section
            id={id}
            aria-labelledby={`${id}-title`}
            className="flex scroll-mt-8 flex-col gap-8 lg:gap-12 text-lg"
        >
            <h2
                id={`${id}-title`}
                className="text-2xl lg:text-4xl text-center lg:text-left"
            >
                {title}
            </h2>
            {children}
        </section>
    );
}

function Points({ value }: { value: number }) {
    return (
        <td
            className={`py-3 text-right font-bold tabular-nums ${value ? "text-accent" : "text-ink-muted"}`}
        >
            {value} pt{value > 1 ? "s" : ""}
        </td>
    );
}

export function HowToPlay() {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS} />

            <p className="text-xl">
                Les cartes posent deux types de questions&nbsp;:
            </p>
            <div className="-mt-6 grid gap-16 lg:grid-cols-2">
                <Section title={CARD_TYPE_LABELS.common}>
                    <p>
                        Donnez deux réponses&nbsp;: celle que tout le monde va
                        écrire, et une à laquelle personne d&apos;autre ne
                        pensera. Par exemple, à six, avec la carte «&nbsp;Un
                        dessert de Noël&nbsp;»&nbsp;:
                    </p>
                    <table className="w-full">
                        <caption className="sr-only">
                            Points selon le nombre de personnes qui ont donné la
                            même réponse
                        </caption>
                        <thead className="text-base text-ink-muted">
                            <tr className="border-b border-ink-muted align-bottom">
                                <th scope="col" className="pb-2 text-left">
                                    Réponse
                                </th>
                                <th
                                    scope="col"
                                    className="pb-2 pl-3 text-right"
                                >
                                    {COLUMN_LABELS.common.most.title}
                                </th>
                                <th
                                    scope="col"
                                    className="pb-2 pl-3 text-right"
                                >
                                    {COLUMN_LABELS.common.least.title}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {EXAMPLE.map(({ answer, count, most, least }) => (
                                <tr
                                    key={answer}
                                    className="border-b border-ink/15"
                                >
                                    <th
                                        scope="row"
                                        className="py-3 text-left font-semibold"
                                    >
                                        {answer}
                                        <span className="block text-base font-normal text-ink-muted">
                                            {count} personne
                                            {count > 1 ? "s" : ""}
                                        </span>
                                    </th>
                                    <Points value={most} />
                                    <Points value={least} />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>

                <Section title={CARD_TYPE_LABELS.who}>
                    <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
                        <div className="flex flex-1 flex-col gap-4">
                            <p>
                                «&nbsp;Pleurer devant un film de
                                Noël&nbsp;»&nbsp;: qui, parmi vous, en est le ou
                                la plus susceptible&nbsp;? Et le ou la moins
                                susceptible&nbsp;? Vous pouvez voter pour vous.
                            </p>
                            <p>
                                Il faut voter comme le groupe&nbsp;: 2 points
                                pour le prénom le plus choisi, 1 point pour un
                                autre prénom choisi à plusieurs, 0 si personne
                                d&apos;autre ne l&apos;a choisi.
                            </p>
                        </div>
                        <ZoomableImage
                            src={phoneWho}
                            alt="Sur un téléphone : deux listes pour choisir le prénom le plus et le moins susceptible."
                            sizes="192px"
                            className="w-48 shrink-0 self-center sm:self-start"
                            imageClassName="aspect-[5/8] object-cover object-top"
                        />
                    </div>
                </Section>
            </div>
        </GameRules>
    );
}
