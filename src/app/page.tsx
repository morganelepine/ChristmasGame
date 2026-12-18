import { TextLink } from "@/components/TextLink";
import { BoardHowToPlay } from "./BoardHowToPlay";
import { PlayLink } from "./PlayLink";
import { ScreenPair } from "./ScreenPair";
import boardPhone from "./screenshots/board-phone-landed.webp";
import boardTv from "./screenshots/board-tv-common-board.webp";

export default function Home() {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 py-12 md:gap-24 md:px-10 md:py-16">
            <div className="flex flex-col gap-6 lg:gap-14">
                <h1 className="text-6xl font-bold text-balance pb-6 lg:text-center lg:text-8xl">
                    Les Esprits de Noël
                </h1>
                <div className="grid items-start gap-12 lg:grid-cols-[2fr_3fr] lg:gap-12">
                    <div className="flex flex-col items-start gap-6">
                        <p className="font-display text-4xl text-balance">
                            Un jeu de fêtes, pour échanger des cadeaux de façon
                            ludique
                        </p>
                        <div className="text-lg">
                            <p>Six types de jeu sur le plateau&nbsp;:</p>
                            <ul className="list-disc pl-5 marker:text-accent">
                                <li>
                                    <strong>Culture G</strong> : trouver la
                                    bonne réponse la plus rapidement
                                </li>
                                <li>
                                    <strong>Esprit commun</strong> : deviner ce
                                    que les autres vont répondre
                                </li>
                                <li>
                                    <strong>Qui de nous ?</strong> : désigner
                                    qui ferait ça, comme la majorité
                                </li>
                                <li>
                                    <strong>Mime</strong> : faire deviner une
                                    scène de Noël sans parler
                                </li>
                                <li>
                                    <strong>Cite 5</strong> : trouver cinq
                                    réponses en 30 secondes
                                </li>
                                <li>
                                    <strong>Imposteur</strong> : démasquer qui
                                    n&apos;a pas le même mot
                                </li>
                            </ul>
                        </div>
                        <PlayLink href="/plateau" />
                    </div>
                    <ScreenPair
                        tv={boardTv}
                        tvAlt="Sur la TV : le plateau illustré avec les pions des équipes et, au centre, les réponses Esprit commun à « Le nez d'un bonhomme de neige » : la plus citée, la moins citée et les cases gagnées par chaque équipe."
                        phone={boardPhone}
                        phoneAlt="Sur un téléphone : la question « Le nez d'un bonhomme de neige », le temps restant et les réponses Carotte et Bouton saisies pour l'équipe."
                        eager
                    />
                </div>
            </div>
            <BoardHowToPlay />
            <section
                aria-labelledby="esprit-commun-title"
                className="surface flex flex-col items-start gap-4 rounded-2xl p-8 text-lg"
            >
                <h2 id="esprit-commun-title" className="text-4xl font-bold">
                    Envie de jouer uniquement à Esprit commun&nbsp;?
                </h2>
                <p>
                    Sans plateau ni cadeaux&nbsp;: un jeu de cartes où chacun·e
                    devine ce que les autres vont répondre, pour quatre
                    personnes ou plus.
                </p>
                <TextLink href="/esprit-commun">
                    Découvrir Esprit commun
                </TextLink>
            </section>
            <div className="flex flex-col items-center gap-6 border-t border-ink/15 pt-12 text-lg">
                <PlayLink href="/plateau" />
                <TextLink href="/faq">Questions fréquentes</TextLink>
            </div>
        </main>
    );
}
