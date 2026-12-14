# Les Esprits de Noël

Jeu d'ambiance de Noël qui se joue à plusieurs : la TV (ou un ordinateur) affiche les questions, chacun répond sur son téléphone.

## Le jeu : Esprit commun

Pour chaque carte (« Un dessert de Noël »), chaque joueur écrit deux réponses avant la fin du timer :

| Réponse           | 2 points                       | 1 point                        | 0 point                        |
| ----------------- | ------------------------------ | ------------------------------ | ------------------------------ |
| **Le plus cité**  | réponse la plus donnée         | partagée avec d'autres joueurs | personne d'autre ne l'a donnée |
| **Le moins cité** | personne d'autre ne l'a donnée | partagée par une minorité      | réponse la plus donnée         |

Une réponse envoyée ne peut plus être modifiée. Avant d'afficher les scores, l'hôte vérifie les réponses sur son téléphone : il fusionne celles qui veulent dire la même chose et refuse celles qui sont hors sujet (0 point).

Déroulé : la TV crée la partie et affiche un QR code, les joueurs le scannent. **Le premier inscrit devient l'hôte** : il choisit les cartes et le temps par carte, lance la partie, passe d'une carte à l'autre et peut relancer une partie à la fin.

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

### Mettre à jour une base existante

[`supabase/schema.sql`](supabase/schema.sql) contient toujours le schéma complet. Une base créée avec une version plus ancienne se met à jour en exécutant, dans l'ordre, les fichiers de [`supabase/migrations/`](supabase/migrations/) qu'elle n'a pas encore reçus.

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

## Déploiement

Le projet Vercel est relié au dépôt GitHub : chaque push sur `main` redéploie le site. Les deux variables d'environnement de `.env` doivent être renseignées dans les réglages du projet Vercel.

Une migration SQL s'exécute à la main dans Supabase, de préférence **avant** de pousser le code qui en dépend.

## Organisation du code

```
src/
  app/
    page.tsx, HomeActions.tsx   accueil : créer, rejoindre ou reprendre une partie
    tv/                         écran partagé (TV)
    play/                       écran joueur (téléphone) et contrôles de l'hôte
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

Pour ajouter ou modifier des cartes, éditer [`src/data/cards.ts`](src/data/cards.ts). Les cartes « Qui de nous ? » sont déjà listées mais ce mode n'est pas encore jouable.

## Limites connues

- Sans comptes, une personne qui utilise directement l'API Supabase pourrait lire les réponses avant leur révélation ou modifier une partie. C'est acceptable pour un jeu entre proches.
- L'historique des cartes déjà jouées est enregistré sur le téléphone de l'hôte uniquement.
- Les anciennes parties restent dans la base ; on peut les supprimer depuis le Table Editor de Supabase (table `rooms`, les joueurs et réponses suivent).
