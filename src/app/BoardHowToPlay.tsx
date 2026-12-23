import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { GameRules, Steps, Term, type Step } from "./HowToPlay";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
import boardMime from "./screenshots/board-tv-mime.webp";
import boardPodium from "./screenshots/board-tv-podium.webp";
import boardRolling from "./screenshots/board-tv-rolling.webp";
import boardWho from "./screenshots/board-tv-who.webp";

const STEPS: Step[] = [
    {
        title: "Rejoignez la partie",
        text: (
            <>
                Chacun·e scanne le QR code de l&apos;écran partagé avec son
                téléphone. On joue seul·e ou en équipes (jusqu&apos;à 8
                personnes ou 8 équipes).
                {"\n"}Avec l&apos;<Term>option cadeaux</Term>, chaque personne
                apporte un vrai cadeau emballé qui sera utilisé dans le jeu.
            </>
        ),
        image: boardLobby,
        alt: "Sur la TV : le QR code, le code de la partie et trois équipes de deux joueur·euse·s.",
    },
    {
        title: "Lancez le dé",
        text: "À tour de rôle, chaque équipe lance le dé sur son téléphone. Le dé décide du mini-jeu (1 Culture G, 2 Esprit commun, 3 Qui de nous ?, 4 Mime, 5 Cite 5, 6 Imposteur), et chaque jeu sort une fois avant qu'un jeu revienne : elle tire la carte quand tout le monde est prêt. Les pions n'avancent qu'avec les cases gagnées.",
        image: boardRolling,
        alt: "Sur la TV : le plateau aux cases colorées et numérotées, avec ses cases Coup du sort roses et, au centre, « Au tour de Sucre d'orge : lancez le dé ! » et le jeu de chaque face du dé.",
    },
    {
        title: "Toutes les équipes répondent",
        text: (
            <>
                À <Term>Culture G</Term>, <Term>Qui de nous ?</Term> ou{" "}
                <Term>Esprit commun</Term>, tous·tes les joueur·euse·s
                répondent, pas seulement l&apos;équipe qui a lancé le dé.
            </>
        ),
        image: boardWho,
        alt: "Sur la TV : le plateau et, au centre, les votes Qui de nous ? pour « Prendre la dernière part de bûche » : Arthur le plus désigné, Kiwi le moins, et les cases gagnées par chaque équipe.",
    },
    {
        title: "Mimez, citez, démasquez",
        text: (
            <>
                Au <Term>Mime</Term>, l&apos;équipe qui a lancé le dé mime une
                scène de Noël, les autres équipes doivent deviner.
                {"\n"}À <Term>Cite {LIST_TARGET}</Term>, elle a {LIST_SECONDS}{" "}
                secondes pour donner {LIST_TARGET} réponses sur le thème donné.
                {"\n"}À l&apos;<Term>Imposteur</Term>, chacun·e reçoit un mot,
                sauf l&apos;imposteur·ice qui en a un autre sans le savoir, puis
                vote sur son téléphone.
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
                reculer, relancer le dé…{"\n"}
                Avec l&apos;<Term>option cadeaux</Term>, les cartes{" "}
                <Term>Coup du sort</Term> font aussi circuler les cadeaux&nbsp;:
                échanger le sien avec un·e voisin·e, en voler un, le geler…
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
