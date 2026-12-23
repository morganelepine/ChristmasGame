import type { StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { COLUMN_LABELS, type CardType } from "@/data/cards";
import { countOf } from "@/lib/format";
import { PHONE_CROP } from "./ScreenPair";
import phoneAnsweredCommon from "./screenshots/phone-answered-common.webp";
import phoneAnsweredWho from "./screenshots/phone-answered-who.webp";
import phoneLobby from "./screenshots/phone-lobby.webp";
import phoneRevealCommon from "./screenshots/phone-reveal-common.webp";
import phoneRevealWho from "./screenshots/phone-reveal-who.webp";
import phoneWho from "./screenshots/phone-who.webp";
import { ZoomableImage } from "./ZoomableImage";

// Sample round for « Un dessert de Noël », with the points given by computeRound().
const EXAMPLE = [
    { answer: "Bûche", count: 3, most: 2, least: 0 },
    { answer: "Pavlova", count: 2, most: 1, least: 1 },
    { answer: "Nougat", count: 1, most: 0, least: 2 },
];

const CREATE_STEP: Step = {
    title: "Créez la partie",
    text: "Créez la partie sur votre téléphone\u00a0: vous êtes l'hôte·sse. Choisissez le nombre de cartes, faites scanner le QR code aux autres, puis lancez la partie.",
    image: phoneLobby,
    alt: "Sur le téléphone de Morgane, l'hôte·sse : le code de la partie, son QR code et les six personnes connectées.",
};

const ANSWER_TITLE = "Répondez en secret";
const ANSWER_TEXT =
    "À chaque carte, tout le monde répond sur son téléphone avant la fin du temps. Une réponse envoyée ne se change plus.";
const REVEAL_TITLE = "Comparez vos réponses";
const REVEAL_TEXT =
    "Les réponses, les points et le classement s'affichent sur chaque téléphone. Puis on passe à la carte suivante.";

// Each game shows its own cards.
const STEPS: Record<CardType, Step[]> = {
    common: [
        CREATE_STEP,
        {
            title: ANSWER_TITLE,
            text: ANSWER_TEXT,
            image: phoneAnsweredCommon,
            alt: "Sur le téléphone de Kiwi : la carte « Un dessert de Noël », le temps restant, ses réponses verrouillées, « Bûche » et « Panettone », et les quatre personnes sur six qui ont déjà répondu.",
        },
        {
            title: REVEAL_TITLE,
            text: REVEAL_TEXT,
            image: phoneRevealCommon,
            alt: "Sur un téléphone : les réponses regroupées avec leurs points ; Kiwi, seul à répondre « Panettone » comme la moins citée, mène le classement.",
        },
    ],
    who: [
        CREATE_STEP,
        {
            title: ANSWER_TITLE,
            text: ANSWER_TEXT,
            image: phoneAnsweredWho,
            alt: "Sur le téléphone de Kiwi : la carte « Pleurer devant un film de Noël », le temps restant, ses votes verrouillés, Arthur et Kiwi, et les quatre personnes sur six qui ont déjà répondu.",
        },
        {
            title: REVEAL_TITLE,
            text: REVEAL_TEXT,
            image: phoneRevealWho,
            alt: "Sur un téléphone : pour « Pleurer devant un film de Noël », Arthur est le plus désigné comme le plus susceptible et Kiwi comme le moins susceptible, avec les points de chaque vote ; Kiwi mène le classement.",
        },
    ],
};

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
            {steps.map(({ title, text, image, alt }, index) => {
                // Full width, a phone would be taller than the screen.
                const portrait = image.height > image.width;
                return (
                    <li key={title} className="flex flex-col gap-6">
                        <h4 className="font-display text-xl lg:text-2xl">
                            <span className="text-accent">{index + 1}.</span>{" "}
                            {title}
                        </h4>
                        <ZoomableImage
                            src={image}
                            alt={alt}
                            sizes={
                                portrait
                                    ? "(min-width: 768px) 25vw, 60vw"
                                    : "(min-width: 768px) 33vw, 100vw"
                            }
                            className={
                                portrait ? "w-3/5 self-center md:w-3/4" : ""
                            }
                            imageClassName={portrait ? PHONE_CROP : ""}
                        />
                        <p className="whitespace-pre-line">{text}</p>
                    </li>
                );
            })}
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
            {countOf(value, "pt")}
        </td>
    );
}

function CommonPoints() {
    return (
        <Section title="Les points">
            <p>
                Donnez deux réponses&nbsp;: celle que tout le monde va écrire,
                et une à laquelle personne d&apos;autre ne pensera. Par exemple,
                à six, avec la carte «&nbsp;Un dessert de Noël&nbsp;»&nbsp;:
            </p>
            <table className="w-full">
                <caption className="sr-only">
                    Points selon le nombre de personnes qui ont donné la même
                    réponse
                </caption>
                <thead className="text-base text-ink-muted">
                    <tr className="border-b border-ink-muted align-bottom">
                        <th scope="col" className="pb-2 text-left">
                            Réponse
                        </th>
                        <th scope="col" className="pb-2 pl-3 text-right">
                            {COLUMN_LABELS.common.most.title}
                        </th>
                        <th scope="col" className="pb-2 pl-3 text-right">
                            {COLUMN_LABELS.common.least.title}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {EXAMPLE.map(({ answer, count, most, least }) => (
                        <tr key={answer} className="border-b border-ink/15">
                            <th
                                scope="row"
                                className="py-3 text-left font-semibold"
                            >
                                {answer}
                                <span className="block text-base font-normal text-ink-muted">
                                    {countOf(count, "personne")}
                                </span>
                            </th>
                            <Points value={most} />
                            <Points value={least} />
                        </tr>
                    ))}
                </tbody>
            </table>
        </Section>
    );
}

function WhoPoints() {
    return (
        <Section title="Les points">
            <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
                <div className="flex flex-1 flex-col gap-4">
                    <p>
                        «&nbsp;Pleurer devant un film de Noël&nbsp;»&nbsp;: qui,
                        parmi vous, en est le ou la plus susceptible&nbsp;? Et
                        le ou la moins susceptible&nbsp;? Vous pouvez voter pour
                        vous.
                    </p>
                    <p>
                        Il faut voter comme le groupe&nbsp;: 2 points pour le
                        prénom le plus choisi, 1 point pour un autre prénom
                        choisi à plusieurs, 0 si personne d&apos;autre ne
                        l&apos;a choisi.
                    </p>
                </div>
                <ZoomableImage
                    src={phoneWho}
                    alt="Sur un téléphone : deux séries de prénoms pour choisir le plus et le moins susceptible, ici Arthur et Kiwi."
                    sizes="192px"
                    className="w-48 shrink-0 self-center sm:self-start"
                    imageClassName={PHONE_CROP}
                />
            </div>
        </Section>
    );
}

export function HowToPlay({ game }: { game: CardType }) {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS[game]} />
            {/* Full width, the table would spread too far apart. */}
            <div className="max-w-3xl">
                {game === "common" ? <CommonPoints /> : <WhoPoints />}
            </div>
        </GameRules>
    );
}
