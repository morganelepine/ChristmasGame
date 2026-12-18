import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { GameRules, Steps, Term, type Step } from "./HowToPlay";
import boardCommon from "./screenshots/board-tv-common-reveal.webp";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLanded from "./screenshots/board-tv-landed.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
import boardMime from "./screenshots/board-tv-mime.webp";
import boardPodium from "./screenshots/board-tv-podium.webp";

const STEPS: Step[] = [
    {
        title: "Rejoignez la partie",
        text: (
            <>
                Chacun·e scanne le QR code de la TV avec son téléphone. On joue
                seul·e ou en équipes (jusqu&apos;à 8 personnes ou équipes).
                {"\n"}Avec l&apos;<Term>option cadeaux</Term>, chaque personne
                apporte un vrai cadeau emballé qui sera utilisé dans le jeu.
            </>
        ),
        image: boardLobby,
        alt: "Sur la TV : le QR code, le code de la partie et trois équipes de deux avec le numéro du cadeau de chacun·e.",
    },
    {
        title: "Lancez le dé",
        text: "À tour de rôle, chaque équipe lance le dé sur son téléphone et avance. La case où elle tombe décide du mini-jeu.",
        image: boardLanded,
        alt: "Sur la TV : le plateau illustré et, au centre, le dé : Lait de poule tombe sur Esprit commun.",
    },
    {
        title: "Toutes les équipes répondent",
        text: (
            <>
                Sur une case <Term>Culture G</Term> ou{" "}
                <Term>Esprit commun</Term>, tous·tes les joueur·euse·s
                répondent, pas seulement l&apos;équipe qui a lancé le dé.
                {"\n"}Sur une case <Term>Qui de nous ?</Term>, chacun·e désigne
                la personne la plus et la moins susceptible : on marque en
                votant comme la majorité.
            </>
        ),
        image: boardCommon,
        alt: "Sur la TV : le plateau illustré et, au centre, les réponses des trois équipes à « Le nez d'un bonhomme de neige » avec les cases gagnées.",
    },
    {
        title: "Mimez, citez, démasquez",
        text: (
            <>
                Sur une case <Term>Mime</Term>, l&apos;équipe qui a lancé le dé
                mime une scène de Noël, les autres équipes doivent deviner.
                {"\n"}Sur une case <Term>Cite {LIST_TARGET}</Term>, elle a{" "}
                {LIST_SECONDS} secondes pour donner {LIST_TARGET} réponses sur
                le thème donné.{"\n"}Sur une case <Term>Imposteur</Term>,
                chacun·e reçoit un mot, sauf l&apos;imposteur qui en a un autre
                sans le savoir.
            </>
        ),
        image: boardMime,
        alt: "Sur la TV : « Mime ! » et le compte à rebours au centre du plateau : Sucre d'orge mime.",
    },
    {
        title: "Gare aux Coups du sort",
        text: (
            <>
                Avancer, reculer, échanger sa place, relancer le dé…{"\n"}
                Avec l&apos;<Term>option cadeaux</Term>, les cartes{" "}
                <Term>Coup du sort</Term> font aussi circuler les cadeaux&nbsp;:
                échanger le sien avec un·e voisin·e, en voler un, le geler…
            </>
        ),
        image: boardFate,
        alt: "Sur la TV : la carte Coup du sort « Bon voisinage : échangez votre cadeau avec celui de votre voisin·e de gauche », au centre du plateau.",
    },
    {
        title: "Qui gagne ?",
        text: (
            <>
                L&apos;équipe qui a parcouru le plus de chemin à la fin des
                tours remporte la partie.{"\n"}Avec l&apos;
                <Term>option cadeaux</Term>, chacun·e repart avec celui
                qu&apos;il ou elle a en main&nbsp;!
            </>
        ),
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
