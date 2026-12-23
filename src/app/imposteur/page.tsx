import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import impostorPhone from "../screenshots/impostor-phone.webp";
import impostorTvReveal from "../screenshots/impostor-tv-reveal.webp";

const TAGLINE =
    "Tout le monde a le même mot, sauf une personne : à vous de la démasquer.";

export const metadata: Metadata = {
    title: "Imposteur ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function ImpostorPage() {
    return (
        <SingleGamePage
            game="impostor"
            tagline={TAGLINE}
            screens={{
                tv: impostorTvReveal,
                tvAlt: "Sur la TV : « Chocolat chaud » contre « Vin chaud », Kiwi était l'imposteur et s'en sort : Morgane a reçu 5 votes, Roxane 1. Kiwi gagne 2 points et mène le classement.",
                phone: impostorPhone,
                phoneAlt:
                    "Sur le téléphone de Roxane : son mot secret, « Chocolat chaud », et la liste pour voter contre l'imposteur·ice.",
            }}
        />
    );
}
