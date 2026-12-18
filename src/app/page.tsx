import Image from "next/image";
import Link from "next/link";
import { TextLink } from "@/components/TextLink";
import { GAME_DESCRIPTIONS, SPACE_LABELS, SPACE_STYLES } from "@/data/board";
import { GAME_PATHS, SINGLE_GAMES, type SingleGame } from "@/lib/games";
import { BoardHowToPlay } from "./BoardHowToPlay";
import { PlayLink } from "./PlayLink";
import { ScreenPair } from "./ScreenPair";
import boardPhone from "./screenshots/board-phone-landed.webp";
import boardTv from "./screenshots/board-tv-common-board.webp";

// Board illustrations (public/illustrations), none on a background of its own main colour.
const ILLUSTRATIONS: Record<SingleGame, number> = {
    // The bell: the fastest one rings first.
    quiz: 20,
    // The letter to Santa: answers are written down.
    common: 24,
    // Santa himself: someone gets picked.
    who: 10,
    // The gingerbread man, striking a pose.
    mime: 17,
    // The sled full of presents: one thing after another.
    list: 56,
    // The Christmas jumper: a disguise.
    impostor: 54,
};

export default function Home() {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 py-12 md:gap-24 md:px-10 md:py-16">
            <div className="flex flex-col items-center gap-6 lg:gap-14">
                <h1 className="text-5xl font-bold text-center text-balance lg:pb-6 lg:text-8xl">
                    Les Esprits de Noël
                </h1>
                <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr] lg:gap-12">
                    {/* Below lg the column dissolves so the screenshot sits between the subtitle and the list. */}
                    <div className="flex flex-col items-start gap-6 max-lg:contents">
                        <p className="font-display text-2xl text-center lg:text-left lg:text-4xl text-balance">
                            Un jeu de fêtes, pour échanger des cadeaux de façon
                            ludique
                        </p>
                        <div className="text-lg max-lg:order-last">
                            <p>Six types de jeu sur le plateau&nbsp;:</p>
                            <ul className="list-disc pl-5 marker:text-accent">
                                {SINGLE_GAMES.map((kind) => (
                                    <li key={kind}>
                                        <strong>{SPACE_LABELS[kind]}</strong> :{" "}
                                        {GAME_DESCRIPTIONS[kind]}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <ScreenPair
                        tv={boardTv}
                        tvAlt="Sur la TV : le plateau illustré avec les pions des équipes et, au centre, les réponses Esprit commun à « Un objet dans la hotte du Père Noël » : la plus citée, la moins citée et les cases gagnées par chaque équipe."
                        phone={boardPhone}
                        phoneAlt="Sur un téléphone : la question « Un objet dans la hotte du Père Noël », le temps restant et les réponses Carotte et Bouton saisies pour l'équipe."
                        eager
                        tvOnlyOnMobile
                    />
                </div>
                <PlayLink game="board" />
            </div>
            <BoardHowToPlay />
            <section
                aria-labelledby="single-game-title"
                className="surface flex flex-col items-start gap-4 rounded-2xl p-5 text-lg sm:p-8"
            >
                <h2 id="single-game-title" className="text-2xl lg:text-4xl">
                    Envie de jouer à un seul jeu&nbsp;?
                </h2>
                <p>
                    Sans plateau ni cadeaux, chacun·e pour soi, à quatre
                    personnes ou plus&nbsp;:
                </p>
                <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {SINGLE_GAMES.map((game) => (
                        <li key={game} className="flex">
                            <Link
                                href={GAME_PATHS[game].rules}
                                className={`flex min-w-0 flex-1 items-center gap-4 rounded-2xl p-4 shadow-md sm:gap-5 sm:p-6 transition motion-safe:hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent ${SPACE_STYLES[game]}`}
                            >
                                <Image
                                    src={`/illustrations/${ILLUSTRATIONS[game]}.webp`}
                                    alt=""
                                    width={256}
                                    height={256}
                                    unoptimized
                                    className="size-16 shrink-0 object-contain sm:size-24"
                                />
                                <span className="flex min-w-0 flex-col gap-1">
                                    <span className="font-display text-2xl sm:text-3xl">
                                        {SPACE_LABELS[game]}
                                    </span>
                                    <span>{GAME_DESCRIPTIONS[game]}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
            <div className="flex flex-col items-center">
                <TextLink href="/faq">Questions fréquentes</TextLink>
            </div>
        </main>
    );
}
