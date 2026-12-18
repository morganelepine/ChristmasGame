import {
    LIST_PARTIAL,
    LIST_SECONDS,
    LIST_TARGET,
    MIME_SECONDS,
    REWARDS,
} from "@/data/board";
import { GameRules, Steps, type Step } from "./HowToPlay";
import boardCommon from "./screenshots/board-tv-common-reveal.webp";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLanded from "./screenshots/board-tv-landed.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
import boardMime from "./screenshots/board-tv-mime.webp";
import boardPodium from "./screenshots/board-tv-podium.webp";

const STEPS: Step[] = [
    {
        title: "Apportez un cadeau",
        text: "Chaque personne apporte un vrai cadeau emballé et écrit un numéro dessus.\nOn joue seul·e (jusqu'à 8) ou en équipes (jusqu'à 8 équipes).",
        image: boardLobby,
        alt: "Sur la TV : le QR code, le code de la partie et trois équipes de deux avec le numéro du cadeau de chacun·e.",
    },
    {
        title: "Lancez le dé",
        text: "À tour de rôle, chaque personne/équipe lance le dé sur son téléphone et avance. La case où elle tombe décide du mini-jeu.",
        image: boardLanded,
        alt: "Sur la TV : le plateau illustré et, au centre, le dé : Lait de poule tombe sur Esprit commun.",
    },
    {
        title: "Toutes les équipes répondent",
        text: `Sur une case Culture G ou Esprit commun, tous·tes les joueur·euse·s répondent, pas seulement la personne ou l'équipe qui a lancé le dé. La meilleure avance de ${REWARDS.best} cases, les autres bonnes réponses de ${REWARDS.correct} case.`,
        image: boardCommon,
        alt: "Sur la TV : le plateau illustré et, au centre, les réponses des trois équipes à « Le nez d'un bonhomme de neige » avec les cases gagnées.",
    },
    {
        title: "Mimez, citez, démasquez",
        text: `Sur une case Mime, l'équipe qui a lancé le dé mime une scène de Noël. Si une autre équipe trouve en moins de ${MIME_SECONDS} secondes, l'équipe qui mime avance de ${REWARDS.best} cases et celle qui trouve de ${REWARDS.correct} case.\nSur une case Cite ${LIST_TARGET}, elle a ${LIST_SECONDS} secondes pour donner ${LIST_TARGET} réponses : ${REWARDS.best} cases si elle y arrive, ${REWARDS.correct} dès ${LIST_PARTIAL} bonnes réponses.\nSur une case Imposteur, chacun·e reçoit un mot, sauf l'imposteur qui en a un autre sans le savoir. Démasqué, il fait avancer les autres équipes de ${REWARDS.correct} case ; sinon, son équipe avance de ${REWARDS.best} cases.`,
        image: boardMime,
        alt: "Sur la TV : « Mime ! » et le compte à rebours au centre du plateau : Sucre d'orge mime.",
    },
    {
        title: "Gare aux Coups du sort",
        text: "Échanger son cadeau avec un·e voisin·e, en voler un, le geler, reculer… Les cartes Coup du sort font circuler les vrais cadeaux. Un pion déplacé par une carte ne joue pas sa case d'arrivée.",
        image: boardFate,
        alt: "Sur la TV : la carte Coup du sort « Bon voisinage : échangez votre cadeau avec celui de votre voisin·e de gauche », au centre du plateau.",
    },
    {
        title: "Qui gagne ?",
        text: "L'équipe qui a parcouru le plus de chemin à la fin des tours. Et chacun·e repart avec le cadeau qu'il ou elle a en main !",
        image: boardPodium,
        alt: "Sur la TV : le podium final, Pain d'épices premier avec 21 cases, devant Lait de poule et Sucre d'orge.",
    },
];

export function BoardHowToPlay() {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS} />
        </GameRules>
    );
}
