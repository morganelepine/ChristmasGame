import type { Room } from "@/lib/types";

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

// Shown while the host merges and refuses answers, in both games.
export const HOST_REVIEWING = "L'hôte·sse vérifie les réponses…";

type ColumnLabels = { title: string; hint: string; scoring: string };

export const COLUMN_LABELS: Record<
    CardType,
    Record<"most" | "least", ColumnLabels>
> = {
    common: {
        most: {
            title: "La plus citée",
            hint: "La réponse que la majorité va donner.",
            scoring: "2 pts pour la réponse la plus donnée, 1 pt si partagée",
        },
        least: {
            title: "La moins citée",
            hint: "Une réponse valable que personne d'autre ne donnera.",
            scoring: "2 pts si unique, 1 pt si peu partagée",
        },
    },
    who: {
        most: {
            title: "Le ou la plus susceptible",
            hint: "La personne que la majorité va désigner.",
            scoring:
                "2 pts pour la personne la plus désignée, 1 pt si partagée",
        },
        least: {
            title: "Le ou la moins susceptible",
            hint: "La personne que la majorité va désigner.",
            scoring:
                "2 pts pour la personne la plus désignée, 1 pt si partagée",
        },
    },
};

const common = [
    "Un mot qui rime avec « crèche »",
    "Un mot qui rime avec « sapin »",
    "Un mot qui rime avec « neige »",
    "Un mot qui rime avec « cadeau »",
    "Un mot qui rime avec « Noël »",
    "Un cadeau qu'on n'a pas envie de recevoir",
    "Ce qu'on met au sommet du sapin",
    "Ce qu'on sert à l'apéro du réveillon",
    "Le nez d'un bonhomme de neige",
    "Ce qu'on laisse au Père Noël près de la cheminée",
    "Un plat du réveillon",
    "Ce qu'on accroche au sapin",
    "Un dessert de Noël",
    "Un film de Noël",
    "Un chant de Noël",
    "Un personnage de Noël",
    "Un cadeau qu'on offre à son père",
    "Un objet dans la hotte du Père Noël",
    "Une couleur de boule de Noël",
    "Ce qu'on boit le soir du 24",
    "Une activité le 25 après-midi",
    "Ce qu'on trouve dans un marché de Noël",
    "Un cadeau de dernière minute",
    "Un vêtement qu'on porte quand il neige",
    "Une boisson chaude",
];

// Prompts complete "Le ou la plus / moins susceptible de…".
const who = [
    "Vouloir ouvrir ses cadeaux en avance",
    "Offrir un cadeau acheté la veille",
    "S'endormir avant minuit au réveillon",
    "Pleurer devant un film de Noël",
    "Décorer son sapin dès novembre",
    "Finir une boîte de chocolats le jour même",
    "Porter un pull de Noël",
    "Revendre ses cadeaux en ligne le 26",
    "Oublier d'acheter un cadeau",
    "Prendre une bonne résolution et l'abandonner le 2 janvier",
    "Se resservir trois fois de bûche",
    "Manger les chocolats du calendrier de l'Avent d'un coup",
    "Offrir une carte cadeau",
    "Chanter à tue-tête les chants de Noël",
    "Arriver en retard au réveillon",
    "Cacher des chocolats pour ne pas les partager",
    "Garder son sapin jusqu'en février",
    "Lancer une bataille de boules de neige",
    "Prendre la dernière part de bûche",
    "Emballer ses cadeaux avec du papier journal",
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

export const cardsOf = (type: CardType) =>
    CARDS.filter((card) => card.type === type);

export function currentCard(room: Pick<Room, "deck" | "round">) {
    return CARDS.find((card) => card.id === room.deck[room.round - 1]);
}

export const currentCardType = (room: Pick<Room, "deck" | "round">) =>
    currentCard(room)?.type ?? "common";
