import { countOf } from "@/lib/format";
import { CARDS } from "./cards";

export type SpaceKind =
    "start" | "quiz" | "common" | "who" | "fate" | "mime" | "list" | "impostor";

// Kinds of cards the host can leave out of the board.
export type CardKind = Exclude<SpaceKind, "start">;

export const LIST_SECONDS = 30;
export const LIST_TARGET = 5;
// Right answers needed for the smaller reward.
export const LIST_PARTIAL = 3;

export const SPACE_LABELS: Record<SpaceKind, string> = {
    start: "Départ",
    quiz: "Culture G",
    common: "Esprit commun",
    who: "Qui de nous ?",
    fate: "Coup du sort",
    mime: "Mime",
    list: `Cite ${LIST_TARGET}`,
    impostor: "Imposteur",
};

// Text colours meet WCAG AA on each background (see globals.css).
export const SPACE_STYLES: Record<SpaceKind, string> = {
    start: "bg-paper text-ink",
    quiz: "bg-sky text-ink",
    common: "bg-yellow text-ink",
    who: "bg-pine text-white",
    fate: "bg-pink text-ink",
    mime: "bg-olive text-ink",
    list: "bg-lavender text-white",
    impostor: "bg-red text-white",
};

const SPACE_LETTERS: Record<string, CardKind> = {
    q: "quiz",
    c: "common",
    w: "who",
    f: "fate",
    m: "mime",
    l: "list",
    i: "impostor",
};

export const CARD_KINDS = Object.values(SPACE_LETTERS);

// The games the die picks from; Coups du sort only come from the board.
export type GameKind = Exclude<CardKind, "fate">;
export const GAME_KINDS = CARD_KINDS.filter(
    (kind): kind is GameKind => kind !== "fate",
);

// Die faces, in GAME_KINDS order: 1 Culture G … 6 Imposteur. With games left out, the
// remaining ones share the six faces.
export function dieKinds(excluded: readonly CardKind[]): GameKind[] {
    return GAME_KINDS.filter((kind) => !excluded.includes(kind));
}

export const kindOfDie = (die: number, excluded: readonly CardKind[]) => {
    const kinds = dieKinds(excluded);
    return kinds[(die - 1) % kinds.length];
};

// Pawns only move with the cases won, so their place is the score. A pawn that stops on a
// Coup du sort draws it at once: one space in three.
export type TrackSpace = "start" | "fate" | null;
export const BOARD: TrackSpace[] = Array.from({ length: 30 }, (_, i) =>
    i === 0 ? "start" : i % 3 === 0 ? "fate" : null,
);

export const trackOf = (excluded: readonly CardKind[]): TrackSpace[] =>
    excluded.includes("fate")
        ? BOARD.map((space) => (space === "fate" ? null : space))
        : BOARD;

export const cases = (count: number) => countOf(count, "case");

export const REWARDS = { best: 2, correct: 1 } as const;

// A minute: the scenes below take longer to act out than a single word.
export const MIME_SECONDS = 60;

// Letters shown before the Culture G choices, on the TV and the phones.
export const CHOICE_LETTERS = ["A", "B", "C", "D"];

// Mimes and "Cite 5" lists: the team whose turn it is plays against the clock.
export type ChallengeCard = { id: string; text: string };

export const MIMES: ChallengeCard[] = [
    "Ouvrir un cadeau décevant en faisant semblant d'être ravi·e",
    "Le Père Noël coincé dans la cheminée",
    "Décorer un sapin qui tombe (sans utiliser le vrai sapin)",
    "La construction d'un bonhomme de neige",
    "La crèche",
    "Démêler une guirlande lumineuse",
    "Manger une part de bûche de trop",
    "Un bonhomme de neige qui fond",
    "L'ouverture d'un calendrier de l'Avent",
    "La découverte des cadeaux sous le sapin le matin du 25 décembre",
    "Ouvrir une huître pour la première fois",
    "Faire du patin à glace pour la première fois",
    "Emballer un cadeau avec beaucoup trop de scotch",
    "Un renne qui s'envole",
    "Tirer une papillote et lire la blague",
    "Une bataille de boules de neige",
    "Glisser sur une plaque de verglas",
    "Porter un sapin trop lourd jusqu'à la voiture",
    "Tomber à ski dans la poudreuse",
    "Écrire sa lettre au Père Noël",
].map((text, i) => ({ id: `mime-${i + 1}`, text }));

export const LISTS: ChallengeCard[] = [
    "chants de Noël",
    "films de Noël",
    "choses qu'on trouve sur la table du réveillon",
    "choses qu'on accroche au sapin",
    "mots qui riment avec SAPIN",
    "gourmandises de Noël",
    "choses qu'on emporte au ski",
    "personnages de Noël",
    "sports d'hiver",
    "vêtements qui tiennent chaud",
    "boissons chaudes",
    "épices",
    "animaux qui vivent dans le froid",
    "jeux de société",
    "choses rouges",
    "desserts au chocolat",
    "mots qui riment avec CADEAU",
    "fromages",
    "choses qui brillent",
].map((theme, i) => ({
    id: `list-${i + 1}`,
    text: `Cite ${LIST_TARGET} ${theme}`,
}));

export const GAME_DESCRIPTIONS: Record<GameKind, string> = {
    quiz: "trouver la bonne réponse le plus rapidement",
    common: "deviner ce que les autres vont répondre",
    who: "désigner qui serait le·a plus susceptible de faire ça",
    mime: "faire deviner une scène sans parler",
    list: `trouver ${LIST_TARGET} réponses en ${LIST_SECONDS} secondes`,
    impostor: "démasquer qui n'a pas le même mot",
};

// No timer is shown: the table takes the time it needs. The server still wants a duration,
// so this is its maximum.
export const IMPOSTOR_SECONDS = 300;

// With two, the impostor knows at once that the other has a different word.
export const IMPOSTOR_MIN_PLAYERS = 3;

// Everyone gets the word, except the impostor who gets the decoy and does not know it.
export type ImpostorCard = ChallengeCard & { decoy: string };

export const IMPOSTORS: ImpostorCard[] = [
    ["Raclette", "Fondue"],
    ["Moufles", "Gants"],
    ["Grinch", "Scrooge"],
    ["Père Noël", "Saint Nicolas"],
    ["Guirlande", "Boule"],
    ["Chalet", "Igloo"],
    ["Traîneau", "Luge"],
    ["Lutin", "Elfe"],
    ["Patins", "Skis"],
    ["Bûche", "Galette des rois"],
    ["Champagne", "Cidre"],
    ["Huîtres", "Moules"],
    ["Bonnet", "Écharpe"],
    ["Marché de Noël", "Fête foraine"],
    ["Étoile", "Ange"],
    ["Chocolat chaud", "Vin chaud"],
    ["Cheminée", "Radiateur"],
    ["Renne", "Élan"],
    ["Crèche", "Maison de poupée"],
    ["Marrons glacés", "Pâtes de fruits"],
].map(([text, decoy], i) => ({ id: `impostor-${i + 1}`, text, decoy }));

// Used as the pawn's ring; the name always goes with the colour.
export const TEAMS = [
    { name: "Sucre d'orge", color: "#de7a1b" },
    { name: "Étoile filante", color: "#4588e6" },
    { name: "Pain d'épices", color: "#947dc9" },
    { name: "Boule de neige", color: "#168f8f" },
    { name: "Vin chaud", color: "#a39901" },
    { name: "Lait de poule", color: "#f24106" },
    { name: "Papier cadeau", color: "#f582aa" },
    { name: "Marrons glacés", color: "#5e2a18" },
    { name: "Pull de Noël", color: "#2f6b4f" },
    { name: "Fruits confits", color: "#b0187a" },
] as const;

// Both limits are also checked by the database (supabase/migrations/031_20_players.sql).
// Every game:
export const MAX_PLAYERS = 20;
// On the board: one pawn per team, or per person in solo mode.
export const MAX_PAWNS = TEAMS.length;

export type QuizQuestion = {
    id: string;
    prompt: string;
    choices: [string, string, string, string];
    answer: 0 | 1 | 2 | 3;
};

const quiz: Omit<QuizQuestion, "id">[] = [
    {
        prompt: "Combien de rennes tirent le traîneau du Père Noël, Rudolph compris ?",
        choices: ["6", "8", "9", "12"],
        answer: 2,
    },
    {
        prompt: "Quel renne a le nez rouge ?",
        choices: ["Tonnerre", "Rudolph", "Comète", "Fringant"],
        answer: 1,
    },
    {
        prompt: "En quelle année est sorti « Maman, j'ai raté l'avion » ?",
        choices: ["1987", "1990", "1995", "2001"],
        answer: 1,
    },
    {
        prompt: "Comment s'appelle le garçon oublié dans « Maman, j'ai raté l'avion » ?",
        choices: ["Kevin", "Kyle", "Kenny", "Keith"],
        answer: 0,
    },
    {
        prompt: "Quel compositeur a écrit le ballet « Casse-Noisette » ?",
        choices: ["Mozart", "Ravel", "Tchaïkovski", "Stravinsky"],
        answer: 2,
    },
    {
        prompt: "Qui a rendu célèbre « Petit Papa Noël » ?",
        choices: [
            "Charles Aznavour",
            "Tino Rossi",
            "Yves Montand",
            "Luis Mariano",
        ],
        answer: 1,
    },
    {
        prompt: "Au-dessus de quel village vit le Grinch ?",
        choices: ["Chouville", "Noëlville", "Neigeville", "Grinchville"],
        answer: 0,
    },
    {
        prompt: "Quel saint, fêté le 6 décembre, est l'ancêtre du Père Noël ?",
        choices: [
            "Saint Martin",
            "Saint Joseph",
            "Saint Nicolas",
            "Saint Étienne",
        ],
        answer: 2,
    },
    {
        prompt: "Qui accompagne saint Nicolas dans l'est de la France ?",
        choices: [
            "Le Père Fouettard",
            "La Befana",
            "Krampus",
            "Le Marchand de sable",
        ],
        answer: 0,
    },
    {
        prompt: "Combien de desserts sert-on traditionnellement en Provence à Noël ?",
        choices: ["7", "10", "12", "13"],
        answer: 3,
    },
    {
        prompt: "Que mange-t-on traditionnellement à Noël au Japon ?",
        choices: [
            "Des sushis",
            "Du poulet frit",
            "Des ramens",
            "Du bœuf de Kobe",
        ],
        answer: 1,
    },
    {
        prompt: "Sous quelle plante s'embrasse-t-on à Noël ?",
        choices: ["Le houx", "Le lierre", "Le gui", "Le sapin"],
        answer: 2,
    },
    {
        prompt: "Comment s'appelle le bonhomme de neige de « La Reine des neiges » ?",
        choices: ["Sven", "Olaf", "Kristoff", "Hans"],
        answer: 1,
    },
    {
        prompt: "Qui a écrit « Un chant de Noël », l'histoire de Scrooge ?",
        choices: [
            "Victor Hugo",
            "Charles Dickens",
            "Hans Christian Andersen",
            "Jules Verne",
        ],
        answer: 1,
    },
    {
        prompt: "Quel est le prénom de Scrooge ?",
        choices: ["Ebenezer", "Jacob", "Bob", "Fred"],
        answer: 0,
    },
    {
        prompt: "Combien d'esprits des Noëls rendent visite à Scrooge ?",
        choices: ["2", "3", "4", "5"],
        answer: 1,
    },
    {
        prompt: "« Mon beau sapin » est l'adaptation d'un chant de quel pays ?",
        choices: ["Angleterre", "Suède", "Allemagne", "Autriche"],
        answer: 2,
    },
    {
        prompt: "Dans quel pays « Douce nuit » a-t-il été chanté pour la première fois ?",
        choices: ["Autriche", "Suisse", "Allemagne", "Pologne"],
        answer: 0,
    },
    {
        prompt: "De quel pays vient le panettone ?",
        choices: ["Espagne", "Portugal", "Italie", "Grèce"],
        answer: 2,
    },
    {
        prompt: "Qui apporte les cadeaux aux enfants espagnols le 6 janvier ?",
        choices: [
            "Le Père Noël",
            "Les Rois mages",
            "Saint Joseph",
            "La Befana",
        ],
        answer: 1,
    },
    {
        prompt: "En Italie, quelle sorcière apporte des cadeaux le 6 janvier ?",
        choices: ["Baba Yaga", "La Befana", "Morgane", "Lucia"],
        answer: 1,
    },
    {
        prompt: "Où se déroule « Le père Noël est une ordure » ?",
        choices: [
            "Dans un grand magasin",
            "Dans une permanence téléphonique",
            "Dans une station de ski",
            "Dans un commissariat",
        ],
        answer: 1,
    },
    {
        prompt: "Quel rôle joue Hugh Grant dans « Love Actually » ?",
        choices: [
            "Un écrivain",
            "Un chanteur",
            "Le Premier ministre",
            "Un libraire",
        ],
        answer: 2,
    },
    {
        prompt: "Quel est le sapin de Noël le plus vendu en France ?",
        choices: ["L'épicéa", "Le Nordmann", "Le pin sylvestre", "Le Douglas"],
        answer: 1,
    },
    {
        prompt: "Combien de bougies compte une couronne de l'Avent ?",
        choices: ["3", "4", "5", "7"],
        answer: 1,
    },
    {
        prompt: "Qui chante « White Christmas », l'un des disques les plus vendus de l'histoire ?",
        choices: [
            "Frank Sinatra",
            "Dean Martin",
            "Bing Crosby",
            "Elvis Presley",
        ],
        answer: 2,
    },
    {
        prompt: "En quelle année est sorti « All I Want for Christmas Is You » de Mariah Carey ?",
        choices: ["1989", "1994", "1999", "2004"],
        answer: 1,
    },
    {
        prompt: "Quel groupe chante « Last Christmas » ?",
        choices: ["Wham!", "Queen", "ABBA", "Duran Duran"],
        answer: 0,
    },
    {
        prompt: "Contre qui Casse-Noisette se bat-il dans le ballet ?",
        choices: ["Un ours", "Un dragon", "Le roi des souris", "Une sorcière"],
        answer: 2,
    },
    {
        prompt: "Combien de rois mages la tradition compte-t-elle ?",
        choices: ["2", "3", "4", "12"],
        answer: 1,
    },
    {
        prompt: "De quelle couleur sont les baies du houx ?",
        choices: ["Blanches", "Noires", "Rouges", "Bleues"],
        answer: 2,
    },
    {
        prompt: "Que rappelle la forme de la bûche de Noël ?",
        choices: [
            "Le tronc du sapin",
            "La bûche qu'on brûlait dans la cheminée",
            "Le traîneau du Père Noël",
            "La crèche",
        ],
        answer: 1,
    },
    {
        prompt: "Quel dessert flambé les Britanniques servent-ils à Noël ?",
        choices: [
            "Le crumble",
            "Le Christmas pudding",
            "Le trifle",
            "Le cheesecake",
        ],
        answer: 1,
    },
    {
        prompt: "Quel jour fête-t-on traditionnellement l'Épiphanie ?",
        choices: [
            "Le 25 décembre",
            "Le 1er janvier",
            "Le 6 janvier",
            "Le 2 février",
        ],
        answer: 2,
    },
    {
        prompt: "Que cache-t-on dans une galette des rois ?",
        choices: ["Une fève", "Une pièce", "Une amande entière", "Une bague"],
        answer: 0,
    },
    {
        prompt: "Quelle ville accueille l'un des plus anciens marchés de Noël de France, depuis 1570 ?",
        choices: ["Lyon", "Strasbourg", "Lille", "Colmar"],
        answer: 1,
    },
    {
        prompt: "Dans quelle ville d'Alsace trouve-t-on la plus ancienne mention écrite d'un sapin de Noël, en 1521 ?",
        choices: ["Sélestat", "Colmar", "Mulhouse", "Haguenau"],
        answer: 0,
    },
    {
        prompt: "Comment appelle-t-on la femme du Père Noël dans les pays anglophones ?",
        choices: ["Mrs. Claus", "Lady Christmas", "Mrs. Frost", "Mother Holly"],
        answer: 0,
    },
    {
        prompt: "Quel film d'animation imaginé par Tim Burton mélange Halloween et Noël ?",
        choices: [
            "Les Noces funèbres",
            "L'Étrange Noël de monsieur Jack",
            "Frankenweenie",
            "Coraline",
        ],
        answer: 1,
    },
    {
        prompt: "Dans « Love Actually », quelle chanson le chanteur Billy Mack reprend-il en version Noël ?",
        choices: ["Love Is All Around", "My Way", "Yesterday", "Imagine"],
        answer: 0,
    },
    {
        prompt: "Quel pays offre chaque année le sapin de Trafalgar Square, à Londres ?",
        choices: ["La Suède", "La Norvège", "Le Danemark", "La Finlande"],
        answer: 1,
    },
    {
        prompt: "Dans quel pays se trouve le « village du Père Noël » de Rovaniemi ?",
        choices: ["La Norvège", "La Suède", "La Finlande", "L'Islande"],
        answer: 2,
    },
    {
        prompt: "Quelle friandise de Noël a la forme d'une canne rayée de rouge et de blanc ?",
        choices: [
            "Le sucre d'orge",
            "La guimauve",
            "Le nougat",
            "La papillote",
        ],
        answer: 0,
    },
    {
        prompt: "Combien de cases compte un calendrier de l'Avent classique ?",
        choices: ["12", "24", "25", "31"],
        answer: 1,
    },
    {
        prompt: "Comment s'appelle le saint Nicolas néerlandais, qui arrive en bateau ?",
        choices: ["Sinterklaas", "Joulupukki", "Ded Moroz", "Befana"],
        answer: 0,
    },
    {
        prompt: "En Islande, combien de « garçons de Noël » rendent visite aux enfants ?",
        choices: ["3", "7", "13", "24"],
        answer: 2,
    },
    {
        prompt: "Quel compositeur a écrit « Minuit, chrétiens » ?",
        choices: [
            "Adolphe Adam",
            "Georges Bizet",
            "Charles Gounod",
            "Hector Berlioz",
        ],
        answer: 0,
    },
    {
        prompt: "Dans quel pays a été écrit « Jingle Bells » ?",
        choices: [
            "Au Royaume-Uni",
            "Aux États-Unis",
            "Au Canada",
            "En Irlande",
        ],
        answer: 1,
    },
    {
        prompt: "Que veut dire le mot latin natalis, qui a donné « Noël » ?",
        choices: ["Naissance", "Lumière", "Hiver", "Fête"],
        answer: 0,
    },
];

export const QUIZ: QuizQuestion[] = quiz.map((question, i) => ({
    id: `quiz-${i + 1}`,
    ...question,
}));

export const COMMON_CARDS = CARDS.filter((card) => card.type === "common");
export const WHO_CARDS = CARDS.filter((card) => card.type === "who");

// "member": the card targets one person of the team that drew it, chosen by the team.
export type FateEffect =
    | { kind: "swapNeighbor"; side: "left" | "right" }
    // To the left when positive, to the right when negative.
    | { kind: "rotateAll"; steps: number }
    | { kind: "steal" }
    | { kind: "swapRandom" }
    | { kind: "swapTwoOthers" }
    | { kind: "shakeThenSwap" }
    | { kind: "shuffleAll" }
    | { kind: "swapPairs" }
    | { kind: "swapExtremes" }
    | { kind: "swapTeams" }
    | { kind: "collide" }
    | { kind: "move"; steps: number }
    | { kind: "moveOther"; steps: number }
    | { kind: "rollAgain" };

export type FateCard = {
    id: string;
    title: string;
    text: string;
    effect: FateEffect;
    // Fewer people would make the card pointless (same neighbour on both sides, no one
    // else to pick).
    minPlayers?: number;
    // Same as another card when everyone plays alone.
    teamsOnly?: boolean;
};

// The ids come from the positions, except the one the server checks (board_roll_again).
const fate: (Omit<FateCard, "id"> & { id?: string })[] = [
    {
        title: "Bon voisinage",
        text: "Échangez votre cadeau avec celui de votre voisin·e de gauche.",
        effect: { kind: "swapNeighbor", side: "left" },
    },
    {
        title: "Changement de cap",
        text: "Échangez votre cadeau avec celui de votre voisin·e de droite.",
        effect: { kind: "swapNeighbor", side: "right" },
    },
    {
        title: "La ronde des paquets",
        text: "Tous les cadeaux passent à la personne de gauche.",
        effect: { kind: "rotateAll", steps: 1 },
    },
    {
        title: "Retour à l'envoyeur",
        text: "Tous les cadeaux passent à la personne de droite.",
        effect: { kind: "rotateAll", steps: -1 },
    },
    {
        title: "Main de lutin",
        text: "Choisissez un cadeau et prenez-le : son ou sa propriétaire reçoit le vôtre.",
        effect: { kind: "steal" },
    },
    {
        title: "Lutin farceur",
        text: "Choisissez deux autres personnes : elles échangent leurs cadeaux.",
        effect: { kind: "swapTwoOthers" },
        minPlayers: 4,
    },
    {
        title: "Oreille fine",
        text: "Secouez le cadeau de votre choix, puis gardez le vôtre ou échangez.",
        effect: { kind: "shakeThenSwap" },
    },
    {
        title: "Pioche surprise",
        text: "Échangez votre cadeau avec celui d'une personne tirée au hasard.",
        effect: { kind: "swapRandom" },
        minPlayers: 3,
    },
    {
        title: "Avalanche de cadeaux",
        text: "Tous les cadeaux sont mélangés : personne ne garde le sien !",
        effect: { kind: "shuffleAll" },
        minPlayers: 3,
    },
    {
        title: "Grand carrousel",
        text: "Tous les cadeaux passent deux personnes plus loin, vers la gauche.",
        effect: { kind: "rotateAll", steps: 2 },
        minPlayers: 4,
    },
    {
        title: "Chassé-croisé",
        text: "Tout le monde échange son cadeau, deux par deux, au hasard.",
        effect: { kind: "swapPairs" },
        minPlayers: 4,
    },
    {
        title: "Le monde à l'envers",
        text: "La tête et la queue du classement échangent leurs cadeaux.",
        effect: { kind: "swapExtremes" },
        minPlayers: 3,
    },
    {
        title: "Collision de traîneaux",
        text: "Votre équipe échange ses cadeaux avec une équipe tirée au hasard.",
        effect: { kind: "swapTeams" },
        minPlayers: 3,
        teamsOnly: true,
    },
    {
        title: "Carambolage",
        text: "Votre pion en rejoint un autre : échangez vos cadeaux !",
        effect: { kind: "collide" },
    },
    {
        title: "Traîneau express",
        text: "Avancez de 2 cases.",
        effect: { kind: "move", steps: 2 },
    },
    {
        title: "Vent de face",
        text: "Reculez d'1 case.",
        effect: { kind: "move", steps: -1 },
    },
    {
        title: "Tempête de neige",
        text: "Choisissez une équipe : elle recule de 2 cases.",
        effect: { kind: "moveOther", steps: -2 },
    },
    {
        title: "Coup de pouce",
        text: "Choisissez une autre équipe : elle avance d'1 case.",
        effect: { kind: "moveOther", steps: 1 },
    },
    {
        id: "roll-again",
        title: "Rennes en forme",
        text: "Relancez le dé et jouez un autre jeu !",
        effect: { kind: "rollAgain" },
    },
];

// A pawn moved by a card does not play its new space (explained in the rules and the FAQ).
export const FATE_CARDS: FateCard[] = fate.map((card, i) => ({
    ...card,
    id: card.id ?? `fate-${i + 1}`,
}));

const PAWN_EFFECTS: FateEffect["kind"][] = ["move", "moveOther", "rollAgain"];

const movesPawns = (card: FateCard) => PAWN_EFFECTS.includes(card.effect.kind);

// With real gifts, every card moves gifts; without them, every card moves pawns.
export const PAWN_FATE_CARDS = FATE_CARDS.filter(movesPawns);
export const GIFT_FATE_CARDS = FATE_CARDS.filter(
    (card) => !movesPawns(card) && card.effect.kind !== "collide",
);

// Never drawn: played when a pawn joins another one.
export const COLLISION_CARD = FATE_CARDS.find(
    (card) => card.effect.kind === "collide",
)!;

const COLLECTIVE_EFFECTS: FateEffect["kind"][] = [
    "rotateAll",
    "shuffleAll",
    "swapPairs",
    "swapExtremes",
];

// The whole table votes between two of these: no card about one team or person.
export const VOTE_CARDS = FATE_CARDS.filter((card) =>
    COLLECTIVE_EFFECTS.includes(card.effect.kind),
);

// Santa's sack: after this many rolls without a Coup du sort, it draws one.
export const SACK_SIZE = 3;

// A vote every time each pawn has rolled, but not more often than this many rolls.
export const VOTE_MIN_ROLLS = 4;

// With real gifts: games won in a row (at least one case each) that earn a move of the gifts.
// One more with many pawns: each of them can earn it, so it would come up too often.
// The server follows the same rule (board_streak_target).
export const STREAK_LONG_PAWNS = 4;
export const streakTarget = (pawns: number) =>
    pawns >= STREAK_LONG_PAWNS ? 4 : 3;
