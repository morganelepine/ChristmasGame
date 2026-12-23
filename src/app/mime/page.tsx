import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import mimePhone from "../screenshots/mime-phone.webp";
import mimePhoneReveal from "../screenshots/mime-phone-reveal.webp";

const TAGLINE = "Faites deviner des scènes de Noël sans dire un mot.";

export const metadata: Metadata = {
    title: "Mime ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function MimePage() {
    return (
        <SingleGamePage
            game="mime"
            tagline={TAGLINE}
            screens={[
                {
                    src: mimePhone,
                    alt: "Sur le téléphone de Kiwi : la scène à mimer, « Ouvrir une huître pour la première fois », le temps restant et les boutons pour indiquer qui a trouvé.",
                },
                {
                    src: mimePhoneReveal,
                    alt: "Sur le téléphone de Roxane, les résultats : trouvé par Roxane, +2 points pour Kiwi qui mimait et +1 pour elle, puis le classement.",
                },
            ]}
        />
    );
}
