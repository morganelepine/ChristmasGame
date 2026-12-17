import { REWARDS } from "@/data/board";
import { GameRules, Steps, type Step } from "./HowToPlay";
import boardCommon from "./screenshots/board-tv-common-reveal.webp";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLanded from "./screenshots/board-tv-landed.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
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
        alt: "Sur la TV : le plateau illustré et, au centre, le dé tombé sur 5 : Lait de poule tombe sur Esprit commun.",
    },
    {
        title: "Toutes les équipes répondent",
        text: `Sur une case Culture G ou Esprit commun, toutes les équipes répondent, pas seulement celle qui a lancé le dé. La meilleure avance de ${REWARDS.best} cases, les autres bonnes réponses de ${REWARDS.correct} case.`,
        image: boardCommon,
        alt: "Sur la TV : le plateau illustré et, au centre, les réponses des trois équipes à « Un objet dans la hotte du Père Noël » avec les cases gagnées.",
    },
    {
        title: "Gare aux Coups du sort",
        text: "Échanger son cadeau avec un·e voisin·e, en voler un, le geler, reculer… Les cartes Coup du sort font circuler les vrais cadeaux.",
        image: boardFate,
        alt: "Sur la TV : la carte Coup du sort « Vent de face : reculez de 2 cases », au centre du plateau.",
    },
    {
        title: "Qui gagne ?",
        text: "L'équipe qui a parcouru le plus de chemin à la fin des tours. Et chacun·e repart avec le cadeau qu'il ou elle a en main !",
        image: boardPodium,
        alt: "Sur la TV : le podium final, Lait de poule premier avec 17 cases, devant Pain d'épices et Vin chaud.",
    },
];

export function BoardHowToPlay() {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS} />
        </GameRules>
    );
}
