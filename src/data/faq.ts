import { countOf } from "@/lib/format";
import {
    IMPOSTOR_MIN_PLAYERS,
    MAX_PAWNS,
    MAX_PLAYERS,
    LIST_PARTIAL,
    LIST_SECONDS,
    LIST_TARGET,
    MIME_SECONDS,
    REWARDS,
    cases,
} from "./board";

const best = countOf(REWARDS.best, "point");
const correct = countOf(REWARDS.correct, "point");

export type FaqEntry = {
    question: string;
    // One string per paragraph.
    answer: string[];
    // Shown after the paragraphs; the first cell of each row heads it.
    table?: { caption: string; head: string[]; rows: string[][] };
};

// Keep in step with the rules in lib/scoring.ts, the limits in supabase/schema.sql,
// the delays in hooks/usePresence.ts and the round options in app/board/BoardSettings.tsx.
export const FAQ: { title: string; entries: FaqEntry[] }[] = [
    {
        title: "Avant de jouer",
        entries: [
            {
                question: "Que faut-il pour jouer ?",
                answer: [
                    "Un téléphone par personne et une connexion internet. Il n'y a ni compte à créer, ni application à installer.",
                    "Le plateau de Noël se joue en plus sur un écran que tout le monde voit (TV avec un navigateur, ou ordinateur).",
                ],
            },
            {
                question: "À combien peut-on jouer ?",
                answer: [
                    `Culture G, Mime et Cite ${LIST_TARGET} se jouent dès 2 personnes, Imposteur à partir de ${IMPOSTOR_MIN_PLAYERS}. Esprit commun et Qui de nous ? sont plus intéressants à partir de 3 : à deux, les réponses se recoupent peu et les égalités sont fréquentes.`,
                    `Tous les jeux acceptent jusqu'à ${MAX_PLAYERS} personnes. Sur le plateau de Noël, ce sont jusqu'à ${MAX_PAWNS} équipes, ou ${MAX_PAWNS} personnes en chacun pour soi.`,
                ],
            },
            {
                question: "Peut-on jouer à distance ?",
                answer: [
                    "Oui. Chaque personne rejoint la partie avec le code et répond sur son téléphone. Pour le plateau, partagez aussi le grand écran dans l'appel vidéo.",
                ],
            },
            {
                question: "Que fait l'hôte·sse ?",
                answer: [
                    "C'est la première personne inscrite. Elle choisit les réglages, lance la partie et passe à la suite après chaque carte. Elle joue aussi, comme tout le monde.",
                    "Sur le plateau, elle choisit les jeux, le nombre de tours, les équipes ou chacun pour soi, et l'option cadeaux. Sans plateau, elle choisit le nombre de cartes, tirées au hasard pour qu'elle ne les connaisse pas. À Culture G, Esprit commun et Qui de nous ?, elle règle aussi le temps de réponse : de 20 à 60 secondes, ou jusqu'à 90 à Esprit commun et Qui de nous ? sans plateau.",
                    `Certains jeux lui demandent d'arbitrer : elle vérifie les réponses d'Esprit commun, indique qui a trouvé le mime et compte les bonnes réponses de Cite ${LIST_TARGET}.`,
                    "Elle peut donner son rôle à quelqu'un d'autre à tout moment, depuis son téléphone.",
                ],
            },
        ],
    },
    {
        title: "Le plateau de Noël",
        entries: [
            {
                question: "Faut-il apporter des cadeaux ?",
                answer: [
                    "Non, c'est une option que l'hôte·sse coche en créant la partie. Chaque personne apporte alors un cadeau emballé et y écrit le numéro donné par son téléphone. Les Coups du sort font circuler les cadeaux, et chacun·e repart avec celui qu'il ou elle a en main à la fin.",
                ],
            },
            {
                question: "Peut-on choisir les types de cartes ?",
                answer: [
                    "Oui. Ils sont tous cochés au départ : l'hôte·sse décoche ceux dont il ou elle ne veut pas en créant la partie, ou avant de la lancer. Les jeux qui restent se partagent les faces du dé. Le dé ne tombe pas au hasard pur : chaque jeu sort une fois avant qu'un jeu revienne, et jamais deux fois de suite. Sans les Coups du sort, le plateau n'a plus de case Coup du sort.",
                    "Sans les Coups du sort, l'option cadeaux n'est pas proposée : ce sont eux qui font circuler les cadeaux.",
                ],
            },
            {
                question: "Qui répond, en équipes ?",
                answer: [
                    "Une seule réponse par équipe : mettez-vous d'accord, puis l'un·e d'entre vous la valide sur son téléphone. En chacun pour soi, chaque personne est sa propre équipe.",
                ],
            },
            {
                question: "Combien de tours choisir ?",
                answer: [
                    "Comptez environ 2 minutes par lancer de dé, un peu plus pour un Coup du sort quand on échange de cadeaux. Visez 20 à 25 lancers au total : en dessous, un seul bon ou mauvais lancer peut décider du gagnant ; au-dessus, la partie dépasse l'heure.",
                    "Le nombre de pions, c'est le nombre d'équipes, ou de personnes en chacun pour soi.",
                ],
                table: {
                    caption: "Nombre de tours conseillé",
                    head: ["Pions", "Environ 45 min", "Environ 30 min"],
                    rows: [
                        ["3", "8 tours", "6 tours"],
                        ["4", "6 tours", "4 tours"],
                        ["5", "4 tours", "3 tours"],
                        ["8", "3 tours", "2 tours"],
                        ["10", "2 tours", "Trop court"],
                    ],
                },
            },
        ],
    },
    {
        title: "Esprit commun",
        entries: [
            {
                question: "Comment compte-t-on les points ?",
                answer: [
                    "La plus citée : 2 points si votre réponse est celle qui revient le plus, 1 point si d'autres l'ont donnée sans qu'elle soit en tête, 0 si vous êtes seul·e à l'avoir écrite.",
                    "La moins citée : 2 points si vous êtes seul·e à l'avoir écrite, 1 point si d'autres l'ont donnée sans qu'elle soit en tête, 0 si c'est celle qui revient le plus.",
                    "Les deux colonnes sont comptées séparément. On peut donc marquer jusqu'à 4 points par carte.",
                ],
            },
            {
                question: "Que se passe-t-il en cas d'égalité ?",
                answer: [
                    "Si deux réponses arrivent en tête avec le même nombre de personnes, elles comptent toutes les deux comme la plus donnée : 2 points dans « La plus citée », 0 dans « La moins citée ».",
                    "Si toutes les réponses d'une colonne sont différentes, personne ne marque dans « La plus citée » et tout le monde marque 2 points dans « La moins citée ».",
                ],
            },
            {
                question: "« Bûche » et « la buche », est-ce la même réponse ?",
                answer: [
                    "Oui. Le jeu ignore les majuscules, les accents, l'article du début et le pluriel.",
                    "Pour le reste, comme « bûche » et « bûche glacée », l'hôte·sse peut fusionner les réponses avant l'affichage des scores.",
                ],
            },
            {
                question: "Et si une réponse est hors sujet ?",
                answer: [
                    "L'hôte·sse peut la refuser avant l'affichage des scores. Elle rapporte alors 0 point et ne compte pas pour désigner la réponse la plus donnée.",
                ],
            },
        ],
    },
    {
        title: "Qui de nous ?",
        entries: [
            {
                question: "Comment compte-t-on les points ?",
                answer: [
                    "Vous choisissez le prénom le plus susceptible et le prénom le moins susceptible de faire ce que dit la carte.",
                    "Dans les deux cas, il faut voter comme la majorité : 2 points pour le prénom le plus choisi, 1 point si d'autres ont fait le même choix que vous sans qu'il soit en tête, 0 si vous êtes seul·e.",
                    "En cas d'égalité en tête, chacun des prénoms concernés rapporte 2 points.",
                ],
            },
            {
                question: "Peut-on voter pour soi ?",
                answer: [
                    "Oui, dans les deux listes. Être désigné·e ne rapporte et ne coûte aucun point : seuls les votes comptent.",
                ],
            },
            {
                question: "Les votes sont-ils anonymes ?",
                answer: [
                    "Sans plateau, non : chaque téléphone montre qui a voté pour qui, une fois que tout le monde a répondu ou que le temps est écoulé.",
                    "Sur le plateau, le grand écran montre seulement le nombre de votes reçus par chaque prénom.",
                ],
            },
        ],
    },
    {
        title: "Culture G",
        entries: [
            {
                question: "Comment avance-t-on, ou marque-t-on des points ?",
                answer: [
                    "Toutes les équipes répondent, pas seulement celle qui a lancé le dé.",
                    `La bonne réponse la plus rapide avance de ${cases(REWARDS.best)}, les autres bonnes réponses de ${cases(REWARDS.correct)}.`,
                    "Une mauvaise réponse ne fait pas reculer.",
                    `Sans plateau, chacun·e répond pour soi : ${best} pour la bonne réponse la plus rapide, ${correct} pour les autres bonnes réponses.`,
                ],
            },
        ],
    },
    {
        title: "Mime",
        entries: [
            {
                question: "Comment avance-t-on, ou marque-t-on des points ?",
                answer: [
                    `Une personne de l'équipe qui a lancé le dé mime la scène affichée sur son téléphone, sans parler. Les autres équipes devinent à voix haute pendant ${MIME_SECONDS} secondes.`,
                    `Si une équipe trouve à temps, l'équipe qui mime avance de ${cases(REWARDS.best)} et celle qui trouve de ${cases(REWARDS.correct)}. Sinon, personne n'avance. C'est l'hôte·sse qui indique qui a trouvé.`,
                    `Sans plateau, on mime à tour de rôle. Si quelqu'un trouve à temps : ${best} pour qui mime, ${correct} pour qui a trouvé.`,
                ],
            },
        ],
    },
    {
        title: `Cite ${LIST_TARGET}`,
        entries: [
            {
                question: "Comment avance-t-on, ou marque-t-on des points ?",
                answer: [
                    `L'équipe qui a lancé le dé a ${LIST_SECONDS} secondes pour donner ${LIST_TARGET} réponses sur le thème affiché. L'hôte·sse compte les bonnes réponses.`,
                    `${LIST_TARGET} bonnes réponses : ${cases(REWARDS.best)}.\n${LIST_PARTIAL} bonnes réponses ou plus : ${cases(REWARDS.correct)}.\nMoins : l'équipe n'avance pas.\nLes autres équipes n'avancent pas.`,
                    `Sans plateau, chacun·e répond à son tour : ${best} pour ${LIST_TARGET} bonnes réponses, ${correct} à partir de ${LIST_PARTIAL}.`,
                ],
            },
        ],
    },
    {
        title: "Imposteur",
        entries: [
            {
                question: "Comment se joue l'Imposteur ?",
                answer: [
                    "Chaque personne reçoit un mot sur son téléphone, sauf une, tirée au sort, qui reçoit un mot proche (« Bleu » au lieu de « Blanc », par exemple). Elle ne sait pas qu'elle est l'imposteur·ice.",
                    "À tour de rôle, chacun·e dit un mot qui évoque le sien, sans le donner. Puis chacun·e vote sur son téléphone pour la personne qu'il ou elle soupçonne, l'imposteur·ice compris·e. Le vote est définitif.",
                    `Il faut être au moins ${IMPOSTOR_MIN_PLAYERS} : à deux, l'imposteur·ice comprendrait tout de suite. Sur le plateau, à deux, le dé ne propose pas l'Imposteur : les autres jeux se partagent ses faces.`,
                ],
            },
            {
                question: "Comment avance-t-on, ou marque-t-on des points ?",
                answer: [
                    `Si l'imposteur·ice est démasqué·e, toutes les autres équipes avancent de ${cases(REWARDS.correct)}. Sinon, son équipe avance de ${cases(REWARDS.best)}. Démasqué·e veut dire : plus de votes que n'importe qui d'autre. En cas d'égalité, l'imposteur·ice s'en sort.`,
                    `Sans plateau, démasquer l'imposteur·ice rapporte ${correct} à chacun·e des autres. Sinon, l'imposteur·ice marque ${best}.`,
                ],
            },
            {
                question: "Pourquoi n'y a-t-il pas de chrono ?",
                answer: [
                    "Le tour de table et le vote prennent un temps qui dépend du nombre de joueur·euse·s : on prend le temps qu'il faut.",
                ],
            },
        ],
    },
    {
        title: "Coup du sort",
        entries: [
            {
                question: "Que font les cartes Coup du sort ?",
                answer: [
                    "Une case sur trois du plateau est un Coup du sort. Quand les cases gagnées par l'équipe dont c'est le tour arrêtent son pion dessus, elle tire une carte depuis son téléphone. Sans l'option cadeaux, les cartes font avancer ou reculer une équipe d'1 ou 2 cases, ou relancer le dé pour jouer un autre jeu.",
                    "Avec l'option cadeaux, les cartes ne déplacent plus les pions : elles font toutes circuler les cadeaux. Échanger le sien avec un·e voisin·e, en voler un, tous les faire tourner ou les mélanger… Quand le hasard ou le classement décide, la TV et les téléphones indiquent qui prend quel numéro.",
                ],
            },
            {
                question: "Quand sort une carte Coup du sort ?",
                answer: [
                    "Quand le pion de l'équipe dont c'est le tour s'arrête sur une case Coup du sort. Et au plus tard au 3e lancer sans carte : la hotte, affichée sur la TV, est pleine et déborde.",
                    "Avec l'option cadeaux, deux autres cas. Carambolage : si ce pion en rejoint un autre sur sa case, les deux équipes échangent leurs cadeaux. Vote : quand chaque pion a lancé le dé une fois (deux fois avec 2 ou 3 pions), toute la table choisit entre deux cartes.",
                    "Une seule carte sort par lancer, et la hotte se vide à chaque fois.",
                ],
            },
            {
                question:
                    "Que gagne-t-on avec plusieurs jeux gagnés de suite ?",
                answer: [
                    "Avec l'option cadeaux, l'équipe qui avance d'au moins 1 case à 3 jeux de suite (4 à partir de 4 pions) a le choix : prendre un cadeau contre le sien ou, à partir de 3 personnes, les faire tous tourner vers la gauche ou la droite. Sa série repart ensuite de zéro.",
                    "Un jeu sans case gagnée remet la série à zéro, sauf Cite 5 quand c'est une autre équipe qui y joue.",
                ],
            },
            {
                question:
                    "Quand un Coup du sort déplace un pion, joue-t-on la case d'arrivée ?",
                answer: [
                    "Non : le pion s'arrête là et on passe au tour suivant. Sinon, un Coup du sort pourrait en déclencher un autre, et une équipe déplacée jouerait hors de son tour. De même, une autre équipe qui s'arrête sur un Coup du sort grâce au jeu d'une autre n'en tire pas.",
                ],
            },
        ],
    },
    {
        title: "Pendant la partie",
        entries: [
            {
                question: "Que se passe-t-il à la fin du temps ?",
                answer: [
                    "Seules les réponses validées comptent. Une réponse écrite ou choisie mais pas validée est perdue : elle ne rapporte rien.",
                    "Vous pouvez valider en laissant une des deux réponses vide : elle ne rapporte rien.",
                    "Si tout le monde a répondu avant (toutes les équipes, sur le plateau), on n'attend pas la fin du temps.",
                ],
            },
            {
                question: "Peut-on changer une réponse ?",
                answer: [
                    "Oui, tant que vous ne l'avez pas validée. Une réponse validée est définitive.",
                ],
            },
            {
                question: "Peut-on arriver en cours de partie ?",
                answer: [
                    "À Esprit commun et Qui de nous ? sans plateau, oui, tant que le classement final n'est pas affiché. Le code reste visible en haut de chaque téléphone. On commence avec 0 point.",
                    "Sur le plateau et dans les autres jeux, non : les équipes ou les joueur·euse·s sont fixé·e·s au lancement. Pour accueillir quelqu'un, attendez la fin de la partie : l'hôte·sse peut alors la relancer.",
                ],
            },
            {
                question:
                    "J'ai fermé la page ou changé de téléphone, que faire ?",
                answer: [
                    "Sur le même téléphone, rouvrez la partie avec son code : vous retrouvez votre place. Vous pouvez aussi toucher « Jouer » sur la page du jeu, puis « Reprendre la partie ».",
                    "Sur un autre téléphone, à Esprit commun et Qui de nous ? sans plateau, entrez le code de la partie et touchez votre prénom. La demande doit être acceptée sur le téléphone de l'hôte·sse. Sur le plateau et dans les autres jeux, ce n'est pas encore possible. En équipes, la vôtre peut continuer à jouer depuis le téléphone d'un·e coéquipier·ère.",
                ],
            },
            {
                question: "Et si l'hôte·sse n'a plus de batterie ?",
                answer: [
                    "Après 30 secondes d'absence, les téléphones des autres personnes proposent de devenir l'hôte·sse. Sur le plateau, c'est le grand écran qui propose de donner son rôle à une autre personne connectée.",
                ],
            },
            {
                question: "Peut-on rejouer avec les mêmes personnes ?",
                answer: [
                    "Oui. Après le classement final, l'hôte·sse touche « Rejouer avec les mêmes joueur·euse·s ». Sans plateau, les scores repartent à zéro et les cartes pas encore jouées passent en premier.",
                    "Sur le plateau, les pions repartent de la case Départ, et les équipes peuvent être modifiées avant de relancer. Avec l'option cadeaux, chacun·e garde le cadeau qu'il ou elle a en main.",
                ],
            },
        ],
    },
    {
        title: "Vos données",
        entries: [
            {
                question: "Que gardez-vous de nos parties ?",
                answer: [
                    "Les prénoms ou surnoms saisis, les réponses et les scores. Seules les personnes qui ont le code de la partie peuvent les voir.",
                    "Les parties de plus de 7 jours sont supprimées chaque lundi. Une partie est donc effacée au bout de deux semaines au maximum.",
                ],
            },
        ],
    },
];
