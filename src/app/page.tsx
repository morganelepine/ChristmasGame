import { Garland } from "@/components/Garland";
import { TextLink } from "@/components/TextLink";
import { HowToPlay } from "./HowToPlay";
import { PlayLink } from "./PlayLink";
import phoneCommon from "./screenshots/phone-common.webp";
import tvQuestion from "./screenshots/tv-question-common.webp";
import { ZoomableImage } from "./ZoomableImage";

export default function Home() {
    return (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 pt-16 pb-12 md:gap-24 md:px-10 md:py-20">
            <Garland />
            <div className="flex flex-col gap-6 lg:gap-14">
                <h1 className="text-6xl font-bold text-balance lg:text-center lg:text-8xl">
                    Les Esprits de Noël
                </h1>
                <div className="grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
                    <div className="flex flex-col items-start gap-6">
                        <p className="text-2xl text-balance">
                            Le jeu des fêtes où il faut deviner ce que les
                            autres vont répondre.
                        </p>
                        <PlayLink />
                        <p className="text-lg text-snow-300">
                            Un grand écran (TV ou ordinateur) et un téléphone
                            par personne. Pas de compte, rien à installer.
                            Idéalement, soyez quatre ou plus.
                        </p>
                    </div>
                    <div className="relative pr-6 pb-12">
                        <ZoomableImage
                            src={tvQuestion}
                            alt="Sur la TV : la carte « Un dessert de Noël », le temps restant et les personnes qui ont déjà répondu."
                            sizes="(min-width: 1024px) 640px, 100vw"
                            loading="eager"
                        />
                        <ZoomableImage
                            src={phoneCommon}
                            alt="Sur un téléphone : les deux réponses à écrire, « Bûche » pour la plus citée et « Panettone » pour la moins citée."
                            sizes="(min-width: 1024px) 160px, 25vw"
                            loading="eager"
                            className="absolute right-0 bottom-0 w-1/4"
                            imageClassName="aspect-[5/8] object-cover object-top"
                        />
                    </div>
                </div>
            </div>
            <HowToPlay />
            <div className="flex flex-col items-center gap-6 border-t border-snow-300/20 pt-12 text-lg">
                <PlayLink />
                <TextLink href="/faq">
                    Égalités, retards, réponses proches&nbsp;: la FAQ
                </TextLink>
            </div>
        </main>
    );
}
