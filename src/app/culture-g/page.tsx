import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";

const TAGLINE =
    "Le quiz de Noël où la bonne réponse la plus rapide rapporte le plus.";

export const metadata: Metadata = {
    title: "Culture G ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function CultureGPage() {
    return <SingleGamePage game="quiz" tagline={TAGLINE} />;
}
