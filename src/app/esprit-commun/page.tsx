import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import phoneCommon from "../screenshots/phone-common.webp";
import phoneRevealCommon from "../screenshots/phone-reveal-common.webp";

export const metadata: Metadata = {
    title: "Esprit commun ~ Les Esprits de Noël",
    description:
        "Le jeu de cartes des fêtes où il faut deviner ce que les autres vont répondre.",
};

export default function CommonGamePage() {
    return (
        <SingleGamePage
            game="common"
            tagline="Le jeu de cartes où il faut deviner ce que les autres vont répondre."
            screens={[
                {
                    src: phoneCommon,
                    alt: "Sur un téléphone : les deux réponses à la carte « Un dessert de Noël », « Bûche » pour la plus citée et « Panettone » pour la moins citée.",
                },
                {
                    src: phoneRevealCommon,
                    alt: "Sur un téléphone, les résultats : les réponses regroupées avec leurs points ; Kiwi, seul à répondre « Panettone » comme la moins citée, mène le classement.",
                },
            ]}
        />
    );
}
