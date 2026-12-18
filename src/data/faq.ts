export type FaqEntry = {
    question: string;
    // One string per paragraph.
    answer: string[];
};

// Keep in step with the rules in lib/scoring.ts, the limits in supabase/schema.sql,
// the delays in hooks/usePresence.ts and the round options in app/plateau/BoardSettings.tsx.
export const FAQ: { title: string; entries: FaqEntry[] }[] = [
    {
        title: "Avant de jouer",
        entries: [
            {
                question: "Que faut-il pour jouer ?",
                answer: [
                    "Un écran que tout le monde voit (TV avec un navigateur, ou ordinateur), un téléphone par personne et une connexion internet. Il n'y a ni compte à créer, ni application à installer.",
                ],
            },
            {
                question: "À combien peut-on jouer ?",
                answer: [
                    "Idéalement à quatre ou plus. À deux ou trois, les réponses se recoupent peu et les égalités sont fréquentes. Une partie accepte jusqu'à 50 personnes.",
                ],
            },
            {
                question: "Peut-on jouer à distance ?",
                answer: [
                    "Oui. Partagez le grand écran dans un appel vidéo : chaque personne rejoint la partie avec le code et répond sur son téléphone.",
                ],
            },
            {
                question: "Que fait l'hôte·sse ?",
                answer: [
                    "C'est la première personne inscrite. Elle choisit les cartes et le temps de réponse (de 20 à 90 secondes), lance la partie, vérifie les réponses et passe à la carte suivante. Elle joue aussi, comme tout le monde.",
                    "Elle peut donner son rôle à quelqu'un d'autre à tout moment, depuis son téléphone.",
                ],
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
                    "Vous choisissez le prénom le plus susceptible et le prénom le moins susceptible de faire ce que dit la carte. Dans les deux cas, il faut voter comme la majorité : 2 points pour le prénom le plus choisi, 1 point si d'autres ont fait le même choix que vous sans qu'il soit en tête, 0 si vous êtes seul·e.",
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
                    "Non. Le grand écran montre qui a voté pour qui, une fois que tout le monde a répondu ou que le temps est écoulé.",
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
                    "Seules les réponses validées comptent. Un texte écrit mais pas validé est perdu, et rapporte 0 point. Vous pouvez valider en laissant une des deux réponses vide.",
                    "Si tout le monde a répondu avant, on n'attend pas la fin du temps.",
                ],
            },
            {
                question: "Peut-on changer une réponse ?",
                answer: ["Non, une réponse validée est définitive."],
            },
            {
                question: "Peut-on arriver en cours de partie ?",
                answer: [
                    "Oui, tant que le classement final n'est pas affiché. Le code reste visible en haut du grand écran. On commence avec 0 point.",
                ],
            },
            {
                question:
                    "J'ai fermé la page ou changé de téléphone, que faire ?",
                answer: [
                    "Sur le même téléphone, touchez « Jouer », puis « Reprendre la partie » : vous retrouvez votre place et vos points.",
                    "Sur un autre téléphone, entrez le code de la partie et touchez votre prénom. La demande doit être acceptée sur le téléphone de l'hôte·sse ou sur le grand écran.",
                ],
            },
            {
                question: "Et si l'hôte·sse n'a plus de batterie ?",
                answer: [
                    "Après 30 secondes d'absence, le grand écran propose de donner son rôle à une autre personne connectée.",
                ],
            },
            {
                question: "Peut-on rejouer avec les mêmes personnes ?",
                answer: [
                    "Oui. Après le classement final, l'hôte·sse touche « Rejouer » : les scores repartent à zéro et les cartes pas encore jouées passent en premier.",
                ],
            },
        ],
    },
    {
        title: "Le plateau de Noël",
        entries: [
            {
                question: "Combien de tours choisir ?",
                answer: [
                    "Comptez environ 2 minutes par lancer de dé, un peu plus pour un Coup du sort, le temps d'échanger les cadeaux. Visez 20 à 25 lancers au total : en dessous, un seul bon ou mauvais lancer peut décider du gagnant ; au-dessus, la partie dépasse l'heure.",
                    "Pour une partie d'environ 45 minutes : 8 tours à 3 en chacun pour soi, 4 tours à 5, 3 tours à 8, et 6 tours à 8 en équipes de 2.",
                    "Pour une partie plus courte, d'environ 30 minutes : 6 tours à 3, 3 tours à 5, 2 tours à 8, et 4 tours à 8 en équipes de 2.",
                ],
            },
            {
                question:
                    "Quand un Coup du sort déplace un pion, joue-t-on la case d'arrivée ?",
                answer: [
                    "Non : le pion s'arrête là et on passe au tour suivant. Sinon, reculer pourrait faire tomber sur une question et rapporter des cases, un Coup du sort pourrait en déclencher un autre, et une équipe déplacée jouerait hors de son tour.",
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
