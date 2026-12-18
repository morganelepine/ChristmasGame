import type { Metadata } from "next";
import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { SingleGamePage } from "../SingleGamePage";
import listPhone from "../screenshots/list-phone.webp";
import listTv from "../screenshots/list-tv.webp";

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
            screens={{
                tv: listTv,
                tvAlt: "Sur la TV : « Cite 5 boissons chaudes », Kiwi répond à voix haute, avec le temps restant, le barème et le classement.",
                phone: listPhone,
                phoneAlt:
                    "Sur le téléphone de Kiwi : le thème à citer et les boutons pour compter les bonnes réponses.",
            }}
        />
    );
}
