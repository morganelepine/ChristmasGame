# Les Esprits de Noël

Jeu d'ambiance de Noël qui se joue à plusieurs : la TV (ou un ordinateur) affiche les questions, chacun·e répond sur son téléphone.

## Le jeu : Esprit commun

Pour chaque carte (« Un dessert de Noël »), chaque joueur·euse écrit deux réponses avant la fin du timer :

| Réponse            | 2 points                       | 1 point                              | 0 point                        |
| ------------------ | ------------------------------ | ------------------------------------ | ------------------------------ |
| **La plus citée**  | réponse la plus donnée         | partagée avec d'autres joueur·euse·s | personne d'autre ne l'a donnée |
| **La moins citée** | personne d'autre ne l'a donnée | partagée par une minorité            | réponse la plus donnée         |

Une réponse envoyée ne peut plus être modifiée. Avant d'afficher les scores, l'hôte·sse vérifie les réponses sur son téléphone : il·elle fusionne celles qui veulent dire la même chose et refuse celles qui sont hors sujet (0 point).

## Déroulé d'une partie

1. **Sur la TV**, « Créer une partie » affiche d'abord un QR code **réservé à l'hôte·sse**, sans le code de la partie : l'hôte·sse le scanne et s'inscrit en premier.
2. La TV affiche alors le QR code et le code à 4 lettres pour **les autres joueur·euse·s**, qui s'inscrivent avec leur prénom ou un surnom tiré au hasard.
3. **L'hôte·sse** choisit les cartes (à la main, « Toutes », « Non jouées » ou 5 / 10 / 15 au hasard) et le temps par carte, puis lance la partie.
4. Pour chaque carte : tout le monde répond, l'hôte·sse vérifie les réponses, puis la TV affiche les réponses, les points et le classement. L'hôte·sse passe à la carte suivante ou termine la partie.
5. Au classement final, l'hôte·sse peut **rejouer** avec les mêmes joueur·euse·s : scores à zéro, nouvelles cartes.

L'hôte·sse peut **donner son rôle** à un·e autre joueur·euse à tout moment. Le téléphone de l'hôte·sse retient les cartes déjà jouées (avec leur date) pour éviter de reposer les mêmes questions lors d'une autre soirée.

Une page fermée par erreur se rouvre depuis l'accueil (« Reprendre la partie ») : le téléphone retrouve automatiquement son·a joueur·euse. Depuis un autre navigateur, le formulaire d'inscription permet de reprendre son nom. Pendant la partie, le code reste affiché au-dessus de la question sur la TV.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- [Supabase](https://supabase.com) : base Postgres et temps réel pour synchroniser la TV et les téléphones
- Hébergement sur [Vercel](https://vercel.com)

Il n'y a pas de comptes : tout passe par la clé publique Supabase. Les règles importantes (réponse définitive, refusée après le timer) sont appliquées par la base elle-même.

## Installation

Prérequis : Node.js 22 ou plus récent, npm, un projet Supabase (l'offre gratuite suffit).

1. Installer les dépendances :

    ```bash
    npm install
    ```

2. Créer la base : dans Supabase, ouvrir **SQL Editor**, coller le contenu de [`supabase/schema.sql`](supabase/schema.sql) et cliquer sur **Run**.

3. Copier `.env.example` en `.env` et le remplir avec les valeurs de **Project Settings > API** :

    ```bash
    NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
    ```

4. Lancer le serveur de développement :

    ```bash
    npm run dev
    ```

    Pour jouer avec de vrais téléphones sur le même Wi-Fi, lancer `npx next dev -H 0.0.0.0` et ouvrir la TV sur l'adresse IP de l'ordinateur (`http://192.168.x.x:3000`, voir `ipconfig`), pas sur `localhost` : le QR code reprend l'adresse de la page.

## Commandes

| Commande               | Rôle                                      |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | serveur de développement                  |
| `npm run build`        | build de production (ce que lance Vercel) |
| `npm start`            | sert le build de production en local      |
| `npm test`             | tests unitaires (Vitest)                  |
| `npm run lint`         | ESLint                                    |
| `npm run format`       | formate le code avec Prettier             |
| `npm run format:check` | vérifie le formatage sans rien modifier   |

## Organisation du code

```
src/
  app/
    page.tsx, HomeActions.tsx   accueil : créer, rejoindre ou reprendre une partie
    tv/                         écran partagé (TV)
    play/                       écran joueur·euse (téléphone) et contrôles de l'hôte·sse
  components/                   composants d'interface et animations
  data/cards.ts                 liste des cartes
  hooks/                        état de la partie en temps réel, timer, stockage local
  lib/
    room.ts                     actions sur la partie (lancer, révéler, scores…)
    scoring.ts                  regroupement des réponses et calcul des points
supabase/
  schema.sql                    schéma complet de la base
  migrations/                   mises à jour d'une base existante
```

Pour ajouter ou modifier des cartes, éditer [`src/data/cards.ts`](src/data/cards.ts).

## Limites connues

- Sans comptes, une personne qui utilise directement l'API Supabase pourrait lire les réponses avant leur révélation ou modifier une partie. C'est acceptable pour un jeu entre proches.
- L'historique des cartes déjà jouées est enregistré sur le téléphone de l'hôte·sse uniquement (même téléphone et même navigateur d'une soirée à l'autre).
- Seul·e l'hôte·sse peut donner son rôle : si son téléphone s'éteint, personne ne peut reprendre les contrôles de la partie en cours.
- N'importe quel·le joueur·euse peut choisir le nom d'un·e autre dans « Déjà dans la partie ? » : pas de comptes, donc pas de vérification.
- Les anciennes parties restent dans la base ; on peut les supprimer depuis le Table Editor de Supabase (table `rooms`, les joueur·euse·s et réponses suivent).
