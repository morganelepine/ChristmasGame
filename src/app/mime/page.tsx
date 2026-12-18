import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import mimePhone from "../screenshots/mime-phone.webp";
import mimeTv from "../screenshots/mime-tv.webp";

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
            screens={{
                tv: mimeTv,
                tvAlt: "Sur la TV : Kiwi mime, avec le temps restant, le barème et le classement.",
                phone: mimePhone,
                phoneAlt:
                    "Sur le téléphone de Kiwi : la scène à mimer, « Porter un sapin trop lourd jusqu'à la voiture », et les boutons pour indiquer qui a trouvé.",
            }}
        />
    );
}
