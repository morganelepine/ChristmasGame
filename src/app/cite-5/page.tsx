import type { Metadata } from "next";
import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { SingleGamePage } from "../SingleGamePage";

const TAGLINE = `Trouvez ${LIST_TARGET} réponses sur un thème de Noël en ${LIST_SECONDS} secondes.`;

export const metadata: Metadata = {
    title: `Cite ${LIST_TARGET} ~ Les Esprits de Noël`,
    description: TAGLINE,
};

export default function ListPage() {
    return <SingleGamePage game="list" tagline={TAGLINE} />;
}
