import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import impostorPhone from "../screenshots/impostor-phone.webp";
import impostorPhoneReveal from "../screenshots/impostor-phone-reveal.webp";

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
            screens={[
                {
                    src: impostorPhone,
                    alt: "Sur le téléphone de Roxane : son mot secret, « Guirlande », la liste pour voter contre l'imposteur·ice et les six personnes de la partie.",
                },
                {
                    src: impostorPhoneReveal,
                    alt: "Sur le téléphone de Kiwi, les résultats : « Guirlande » contre « Boule » ; Kiwi était l'imposteur·ice et s'en sort avec 2 points, car Morgane a reçu le plus de votes.",
                },
            ]}
        />
    );
}
