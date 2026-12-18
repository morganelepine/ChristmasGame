import type { Metadata } from "next";
import { CardGamePage } from "../CardGamePage";
import phoneWho from "../screenshots/phone-who.webp";
import tvQuestionWho from "../screenshots/tv-question-who.webp";

export const metadata: Metadata = {
    title: "Qui de nous ? ~ Les Esprits de Noël",
    description:
        "Le jeu de cartes des fêtes où il faut désigner qui, parmi vous, serait le ou la plus susceptible de faire ça.",
};

export default function WhoGamePage() {
    return (
        <CardGamePage
            game="who"
            tagline="Le jeu de cartes où il faut désigner qui, parmi vous, serait le ou la plus susceptible de faire ça."
            tv={tvQuestionWho}
            tvAlt="Sur la TV : la carte « Pleurer devant un film de Noël », le temps restant et les personnes qui ont déjà répondu."
            phone={phoneWho}
            phoneAlt="Sur un téléphone : deux listes pour choisir le prénom le plus et le moins susceptible."
        />
    );
}
