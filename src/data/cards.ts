export type CardType = "common" | "who";

export type Card = {
    id: string;
    type: CardType;
    prompt: string;
};

export const CARD_TYPE_LABELS: Record<CardType, string> = {
    common: "Esprit commun",
    who: "Qui de nous ?",
};

const common = [
    "Un mot qui rime avec « crèche »",
    "Un mot qui rime avec « sapin »",
    "Un cadeau qu'on n'a pas envie de recevoir",
    "Ce qu'on sert à l'apéro du réveillon",
    "Ce qu'on laisse au Père Noël près de la cheminée",
    "Ce qu'on accroche au sapin",
    "Le nez d'un bonhomme de neige",
    "Un dessert de Noël",
    "Un film de Noël",
    "Ce qu'on met au sommet du sapin",
    "Un chant de Noël",
    "Un plat du réveillon",
    "Un cadeau qu'on offre à son père",
    "Un objet dans la hotte du Père Noël",
    "Un mot qui rime avec « neige »",
    "Une couleur de boule de Noël",
    "Ce qu'on boit le soir du 24",
    "Un personnage de Noël",
    "Une activité le 25 après-midi",
];

const who = [
    "Le ou la plus susceptible d'ouvrir ses cadeaux en avance",
    "Le ou la plus susceptible d'offrir un cadeau acheté la veille",
    "Le ou la plus susceptible de s'endormir avant minuit au réveillon",
    "Le ou la plus susceptible de pleurer devant un film de Noël",
    "Le ou la plus susceptible de décorer son sapin dès novembre",
    "Le ou la plus susceptible d'oublier d'acheter un cadeau",
    "Le ou la plus susceptible de finir la boîte de chocolats le jour même",
    "Le ou la plus susceptible de porter un pull de Noël moche toute la journée",
];

export const CARDS: Card[] = [
    ...common.map((prompt, i) => ({
        id: `common-${i + 1}`,
        type: "common" as const,
        prompt,
    })),
    ...who.map((prompt, i) => ({
        id: `who-${i + 1}`,
        type: "who" as const,
        prompt,
    })),
];
