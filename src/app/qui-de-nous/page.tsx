import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import phoneWho from "../screenshots/phone-who.webp";
import phoneRevealWho from "../screenshots/phone-reveal-who.webp";

export const metadata: Metadata = {
    title: "Qui de nous ? ~ Les Esprits de Noël",
    description:
        "Le jeu de cartes des fêtes où il faut désigner qui, parmi vous, serait le ou la plus susceptible de faire ça.",
};

export default function WhoGamePage() {
    return (
        <SingleGamePage
            game="who"
            tagline="Le jeu de cartes où il faut désigner qui, parmi vous, serait le ou la plus susceptible de faire ça."
            screens={[
                {
                    src: phoneWho,
                    alt: "Sur un téléphone : deux séries de prénoms pour choisir le plus et le moins susceptible de « Pleurer devant un film de Noël », ici Arthur et Kiwi.",
                },
                {
                    src: phoneRevealWho,
                    alt: "Sur un téléphone, les résultats : Arthur est le plus désigné comme le plus susceptible et Kiwi comme le moins susceptible, avec les points de chaque vote ; Kiwi mène le classement.",
                },
            ]}
        />
    );
}
