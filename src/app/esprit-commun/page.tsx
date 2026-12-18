import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import phoneCommon from "../screenshots/phone-common.webp";
import tvReveal from "../screenshots/tv-reveal-common.webp";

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
            screens={{
                tv: tvReveal,
                tvAlt: "Sur la TV : les réponses à « Un dessert de Noël » regroupées avec leurs points ; Kiwi, seul à répondre « Panettone » comme la moins citée, mène le classement.",
                phone: phoneCommon,
                phoneAlt:
                    "Sur un téléphone : les deux réponses à écrire, « Bûche » pour la plus citée et « Panettone » pour la moins citée.",
            }}
        />
    );
}
