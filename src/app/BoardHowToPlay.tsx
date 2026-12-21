import { LIST_SECONDS, LIST_TARGET } from "@/data/board";
import { GameRules, Steps, Term, type Step } from "./HowToPlay";
import boardFate from "./screenshots/board-tv-fate.webp";
import boardLanded from "./screenshots/board-tv-landed.webp";
import boardLobby from "./screenshots/board-tv-lobby.webp";
import boardMime from "./screenshots/board-tv-mime.webp";
import boardPodium from "./screenshots/board-tv-podium.webp";
import boardWho from "./screenshots/board-tv-who.webp";

const STEPS: Step[] = [
    {
        title: "Rejoignez la partie",
        text: (
            <>
                Chacun·e scanne le QR code de la TV avec son téléphone. On joue
                seul·e ou en équipes (jusqu&apos;à 8 personnes ou 8 équipes).
                {"\n"}Avec l&apos;<Term>option cadeaux</Term>, chaque personne
                apporte un vrai cadeau emballé qui sera utilisé dans le jeu.
            </>
        ),
        image: boardLobby,
        alt: "Sur la TV : le QR code, le code de la partie et trois équipes de deux joueur·euse·s.",
    },
    {
        title: "Lancez le dé",
        text: "À tour de rôle, chaque équipe lance le dé sur son téléphone et avance. La case où elle tombe décide du mini-jeu : elle tire la carte quand tout le monde est prêt.",
        image: boardLanded,
        alt: "Sur la TV : le plateau illustré et, au centre, le dé : Sucre d'orge tombe sur Esprit commun.",
    },
    {
        title: "Toutes les équipes répondent",
        text: (
            <>
                Sur une case <Term>Culture G</Term> ou{" "}
                <Term>Esprit commun</Term>, tous·tes les joueur·euse·s
                répondent, pas seulement l&apos;équipe qui a lancé le dé.
                {"\n"}Sur une case <Term>Qui de nous ?</Term>, chacun·e désigne
                la personne la plus et la moins susceptible de faire ce qui est
                affiché.
            </>
        ),
        image: boardWho,
        alt: "Sur la TV : le plateau illustré et, au centre, les votes Qui de nous ? pour « Prendre une bonne résolution et l'abandonner le 2 janvier » : Inès la plus désignée, Noé la moins, et les cases gagnées par chaque équipe.",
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
                chacun·e reçoit un mot, sauf l&apos;imposteur·ice qui en a un
                autre sans le savoir.
            </>
        ),
        image: boardMime,
        alt: "Sur la TV : « Mime ! » et le compte à rebours au centre du plateau : Lait de poule mime.",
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
        alt: "Sur la TV : la carte Coup du sort « Chassé-croisé : échangez la place de votre pion avec celle d'une autre équipe », au centre du plateau.",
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
        alt: "Sur la TV : le podium final, Lait de poule premier avec 14 cases, devant Sucre d'orge et Pain d'épices.",
    },
];

export function BoardHowToPlay() {
    return (
        <GameRules id="regles" title="Comment jouer ?">
            <Steps steps={STEPS} />
        </GameRules>
    );
}
