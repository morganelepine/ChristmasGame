import type { ReactNode } from "react";
import {
    LIST_PARTIAL,
    LIST_SECONDS,
    LIST_TARGET,
    MIME_SECONDS,
    REWARDS,
} from "@/data/board";
import { countOf } from "@/lib/format";
import type { SingleBoardGame } from "@/lib/boardTypes";
import { GameRules, Section } from "./HowToPlay";

const best = countOf(REWARDS.best, "point");
const correct = countOf(REWARDS.correct, "point");

const RULES: Record<SingleBoardGame, { round: ReactNode; points: ReactNode }> =
    {
        quiz: {
            round: "À chaque question, choisissez la bonne réponse parmi les quatre proposées sur votre téléphone, puis validez-la avant la fin du temps. Une réponse validée ne se change plus.",
            points: `La bonne réponse la plus rapide rapporte ${best}, les autres bonnes réponses ${correct}.`,
        },
        mime: {
            round: `À tour de rôle, une personne reçoit une scène de Noël sur son téléphone, lance son chrono et la mime sans parler pendant ${MIME_SECONDS} secondes. Les autres devinent à voix haute, puis l'hôte·sse indique qui a trouvé.`,
            points: `Trouvé à temps : ${best} pour qui mime, ${correct} pour qui a trouvé. Sinon, personne ne marque.`,
        },
        list: {
            round: `À tour de rôle, une personne lance son chrono et cite ${LIST_TARGET} réponses à voix haute sur un thème de Noël, en ${LIST_SECONDS} secondes. L'hôte·sse compte les bonnes réponses.`,
            points: `${LIST_TARGET} bonnes réponses : ${best}.\n${LIST_PARTIAL} ou ${LIST_TARGET - 1} bonnes réponses : ${correct}.`,
        },
        impostor: {
            round: "Tout le monde reçoit le même mot sur son téléphone, sauf l'imposteur·ice, qui en a un proche sans le savoir. À tour de rôle, chacun·e dit un mot qui évoque le sien, puis chacun·e vote sur son téléphone pour démasquer l'imposteur·ice.",
            points: `Démasqué·e (le plus de votes, sans égalité) : ${correct} pour chacun·e des autres. Sinon, ${best} pour l'imposteur·ice.`,
        },
    };

// Rules of Culture G, Mime, Cite 5 and Imposteur played alone (no screenshots yet).
export function SingleGameRules({ game }: { game: SingleBoardGame }) {
    const { round, points } = RULES[game];
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <ol className="grid max-w-3xl list-decimal gap-4 pl-6 marker:font-display marker:text-accent">
                <li>
                    Créez la partie sur votre téléphone&nbsp;: vous êtes
                    l&apos;hôte·sse. Choisissez le nombre de cartes, faites
                    scanner le QR code aux autres, puis lancez la partie.
                </li>
                <li>{round}</li>
                <li>
                    Les points et le classement s&apos;affichent sur chaque
                    téléphone, puis on passe à la carte suivante.
                </li>
            </ol>
            <div className="max-w-3xl">
                <Section title="Les points">
                    <p>{points}</p>
                </Section>
            </div>
        </GameRules>
    );
}
