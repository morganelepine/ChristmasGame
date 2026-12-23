import type { Metadata } from "next";
import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { SingleGamePage } from "../SingleGamePage";
import listPhone from "../screenshots/list-phone.webp";
import listPhoneReveal from "../screenshots/list-phone-reveal.webp";

const TAGLINE = `Trouvez ${LIST_TARGET} réponses sur un thème de Noël en ${LIST_SECONDS} secondes.`;

export const metadata: Metadata = {
    title: `Cite ${LIST_TARGET} ~ Les Esprits de Noël`,
    description: TAGLINE,
};

export default function ListPage() {
    return (
        <SingleGamePage
            game="list"
            tagline={TAGLINE}
            screens={[
                {
                    src: listPhone,
                    alt: "Sur le téléphone de Kiwi : le défi « Cite 5 desserts au chocolat », le temps restant et les boutons pour compter les bonnes réponses.",
                },
                {
                    src: listPhoneReveal,
                    alt: "Sur le téléphone de Roxane, les résultats : 5 bonnes réponses, +2 points pour Kiwi, puis le classement.",
                },
            ]}
        />
    );
}
