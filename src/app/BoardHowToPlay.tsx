import {
    LIST_SECONDS,
    LIST_TARGET,
    MAX_PAWNS,
    SACK_SIZE,
    STREAK_LONG_PAWNS,
    streakTarget,
} from "@/data/board";
import { GameRules, Steps, Term, type Step } from "./HowToPlay";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
import boardMime from "./screenshots/board-tv-mime.webp";
import boardPodium from "./screenshots/board-tv-podium.webp";
import boardRolling from "./screenshots/board-tv-rolling.webp";
import boardWho from "./screenshots/board-tv-who.webp";

const STEPS: Step[] = [
    {
        title: "Créez puis rejoignez la partie",
        text: (
            <>
                Une personne crée la partie puis chaque joueur·euse scanne le QR
                code de l&apos;écran partagé avec son téléphone. On joue seul·e
                ou en équipes (jusqu&apos;à {MAX_PAWNS} personnes ou {MAX_PAWNS}{" "}
                équipes).
                {"\n"}Avec l&apos;<Term>option cadeaux</Term>, chaque personne
                apporte un vrai cadeau emballé qui sera utilisé dans le jeu.
            </>
        ),
        image: boardLobby,
        alt: "Sur la TV : le QR code, le code de la partie et trois équipes de deux joueur·euse·s.",
    },
    {
        title: "Lancez le dé",
        text: "À tour de rôle, chaque équipe lance le dé sur son téléphone. Le dé décide du mini-jeu : 1 Culture G, 2 Esprit commun, 3 Qui de nous ?, 4 Mime, 5 Cite 5, 6 Imposteur. On tire ensuite la carte quand tout le monde est prêt.",
        image: boardRolling,
        alt: "Sur la TV : le plateau aux cases colorées et numérotées, avec ses cases Coup du sort roses et, au centre, « Au tour de Sucre d'orge : lancez le dé ! » et le jeu de chaque face du dé.",
    },
    {
        title: "Toutes les équipes répondent",
        text: (
            <>
                À <Term>Culture G</Term>, l&apos;<Term>Imposteur</Term>,
                <Term>Qui de nous ?</Term> ou <Term>Esprit commun</Term>,
                tous·tes les joueur·euse·s répondent, pas seulement
                l&apos;équipe qui a lancé le dé.
            </>
        ),
        image: boardWho,
        alt: "Sur la TV : le plateau et, au centre, les votes Qui de nous ? pour « Prendre la dernière part de bûche » : Arthur le plus désigné, Kiwi le moins, et les cases gagnées par chaque équipe.",
    },
    {
        title: "Jouez en solo",
        text: (
            <>
                Au <Term>Mime</Term>, l&apos;équipe qui a lancé le dé mime une
                scène de Noël, les autres équipes doivent deviner.
                {"\n"}À <Term>Cite {LIST_TARGET}</Term>, elle a {LIST_SECONDS}{" "}
                secondes pour donner {LIST_TARGET} réponses sur le thème donné.
            </>
        ),
        image: boardMime,
        alt: "Sur la TV : « Mime ! » et le compte à rebours au centre du plateau : Lait de poule mime.",
    },
    {
        title: "Gare aux Coups du sort",
        text: (
            <>
                Un pion qui s&apos;arrête sur une case <Term>Coup du sort</Term>{" "}
                grâce à ses cases gagnées tire une carte&nbsp;: avancer,
                reculer, relancer le dé… Après {SACK_SIZE} lancers sans carte,
                la hotte déborde et en sort une.{"\n"}
                Avec l&apos;<Term>option cadeaux</Term>, toutes les cartes font
                circuler les cadeaux&nbsp;: en voler un, tous les mélanger…
                Rejoindre un autre pion fait échanger les deux équipes, et la
                table vote régulièrement pour une carte. Gagner{" "}
                {streakTarget(1)} jeux de suite (
                {streakTarget(STREAK_LONG_PAWNS)} à partir de{" "}
                {STREAK_LONG_PAWNS} pions) permet aussi de prendre celui de son
                choix.
            </>
        ),
        image: boardFate,
        alt: "Sur la TV : la carte Coup du sort « Coup de pouce : choisissez une autre équipe, elle avance d'1 case », au centre du plateau, où le pion de Lait de poule vient de s'arrêter.",
    },
    {
        title: "Qui gagne ?",
        text: (
            <>
                L&apos;équipe la plus avancée à la fin des tours remporte la
                partie.{"\n"}Avec l&apos;
                <Term>option cadeaux</Term>, chacun·e repart avec celui
                qu&apos;il ou elle a en main&nbsp;!
            </>
        ),
        image: boardPodium,
        alt: "Sur la TV : le podium final, Sucre d'orge premier avec 18 cases, devant Pain d'épices et Lait de poule.",
    },
];

export function BoardHowToPlay() {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS} />
        </GameRules>
    );
}
