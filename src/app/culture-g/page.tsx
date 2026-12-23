import type { Metadata } from "next";
import { SingleGamePage } from "../SingleGamePage";
import quizPhone from "../screenshots/quiz-phone.webp";
import quizPhoneReveal from "../screenshots/quiz-phone-reveal.webp";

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
            screens={[
                {
                    src: quizPhone,
                    alt: "Sur le téléphone de Roxane : la question « Combien d'esprits des Noëls rendent visite à Scrooge ? », le temps restant et quatre réponses au choix.",
                },
                {
                    src: quizPhoneReveal,
                    alt: "Sur un téléphone, les résultats : la bonne réponse, 3, choisie d'abord par Kiwi (+2) puis par Morgane et Arthur (+1) ; Kiwi mène le classement.",
                },
            ]}
        />
    );
}
