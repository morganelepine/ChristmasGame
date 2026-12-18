import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import quizPhone from "../screenshots/quiz-phone.webp";
import quizTvReveal from "../screenshots/quiz-tv-reveal.webp";

const TAGLINE =
    "Le quiz de Noël où la bonne réponse la plus rapide rapporte le plus.";

export const metadata: Metadata = {
    title: "Culture G ~ Les Esprits de Noël",
    description: TAGLINE,
};

export default function CultureGPage() {
    return (
        <SingleGamePage
            game="quiz"
            tagline={TAGLINE}
            screens={{
                tv: quizTvReveal,
                tvAlt: "Sur la TV : la réponse « Du poulet frit » à « Que mange-t-on traditionnellement à Noël au Japon ? », trouvée en premier par Kiwi (+2 points) puis par Morgane et Arthur (+1 point), avec le classement.",
                phone: quizPhone,
                phoneAlt:
                    "Sur le téléphone de Roxane : la question et ses quatre choix, avec le temps restant.",
            }}
        />
    );
}
