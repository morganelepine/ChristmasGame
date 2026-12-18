import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";

const TAGLINE = "Faites deviner des scènes de Noël sans dire un mot.";

export const metadata: Metadata = {
    title: "Mime ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function MimePage() {
    return <SingleGamePage game="mime" tagline={TAGLINE} />;
}
