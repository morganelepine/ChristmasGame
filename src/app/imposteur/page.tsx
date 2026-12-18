import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";

const TAGLINE =
    "Tout le monde a le même mot, sauf une personne : à vous de la démasquer.";

export const metadata: Metadata = {
    title: "Imposteur ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function ImpostorPage() {
    return <SingleGamePage game="impostor" tagline={TAGLINE} />;
}
