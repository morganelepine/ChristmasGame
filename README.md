# Les Esprits de Noël

Un jeu de plateau de Noël qui se joue à plusieurs : la TV (ou un ordinateur) affiche le plateau, chacun·e joue sur son téléphone. Il peut, en option, faire circuler de vrais cadeaux. Ses six mini-jeux se jouent aussi seuls, sans plateau ni cadeaux.

## Le jeu de plateau

- **Mode de jeu**, choisi par l'hôte·sse : en équipes, ou chacun pour soi (10 personnes au plus, un pion chacun·e). Dans les règles ci-dessous, une personne seule compte comme une équipe.
- **Le plateau** est une boucle de 30 cases, affichée sur la TV : le départ, puis une case Coup du sort toutes les 3 cases (9 en tout), les autres numérotées. Chaque équipe a son pion, qui n'avance qu'avec les cases gagnées : sa place est son score.
- **À tour de rôle**, une équipe lance le dé sur son téléphone. Le dé ne fait pas avancer : il choisit le mini-jeu (1 Culture G, 2 Esprit commun, 3 Qui de nous ?, 4 Mime, 5 Cite 5, 6 Imposteur ; les jeux décochés laissent leurs faces aux autres). Il tire dans un sac : chaque jeu sort une fois avant qu'un jeu revienne, jamais deux fois de suite (`nextGame`, calculé par le téléphone qui lance, qui envoie la face à `board_roll`). L'équipe tire la carte sur son téléphone quand tout le monde est prêt (l'hôte·sse peut le faire à sa place).
- **Culture G** : la question s'affiche d'elle-même quelques secondes après le lancer et toutes les équipes y répondent, avec une réponse par équipe. La bonne réponse la plus rapide avance de 2 cases, les autres bonnes réponses d'1 case.
- **Esprit commun** : la carte s'affiche d'elle-même elle aussi, et chaque équipe écrit la réponse qu'elle pense la plus citée et celle qu'elle pense la moins citée. L'hôte·sse vérifie les réponses (fusion, refus), puis l'équipe avance d'1 case par colonne qui rapporte au moins 1 point (barème des [jeux sans plateau](#les-jeux-sans-plateau)).
- **Qui de nous ?** : pour chaque carte (« S'endormir avant minuit au réveillon »), chaque équipe se met d'accord et désigne le ou la plus susceptible et le ou la moins susceptible, avec un seul vote. Sans vérification par l'hôte·sse, elle avance d'1 case par colonne où elle a voté pour le prénom en tête (ou l'un d'eux, en cas d'égalité).
- **Mime** : l'équipe qui a lancé le dé découvre une scène de Noël sur ses téléphones (la TV ne l'affiche pas) et l'un·e de ses membres la mime. Les autres équipes devinent à voix haute pendant 60 secondes et l'hôte·sse désigne celle qui a trouvé : l'équipe qui mime avance alors de 2 cases et celle qui trouve d'1 case. Si personne ne trouve, personne n'avance.
- **Cite 5** : quelques secondes après le lancer, le thème (« Cite 5 desserts de Noël ») s'affiche sur la TV et l'équipe qui a lancé le dé répond à voix haute en 30 secondes. L'hôte·sse compte les bonnes réponses : 5 font avancer de 2 cases, 3 ou 4 d'1 case. Pour le mime comme pour Cite 5, la TV affiche le résultat et les cases gagnées avant que l'hôte·sse avance les pions.
- **Imposteur** : toute la table joue. Une personne est tirée au hasard ; chacun·e reçoit un mot de Noël sur son téléphone, sauf l'imposteur·ice qui reçoit un mot proche (« Bûche » / « Galette des rois ») et ne sait pas qu'il est l'imposteur·ice. Chacun·e dit un mot à son tour, puis vote sur son téléphone, sans chrono (`board_answers.suspect`, une ligne par personne). L'imposteur·ice est démasqué·e s'il ou elle a plus de votes que n'importe qui d'autre (égalité : il ou elle s'en sort) ; le téléphone de l'hôte·sse révèle le résultat dès que tout le monde a voté. Si démasqué·e, les autres équipes avancent d'1 case, sinon son équipe avance de 2 cases.
- **Coup du sort** : quand l'hôte·sse avance les pions et que celui de l'équipe dont c'est le tour s'arrête sur une case Coup du sort, la carte est tirée aussitôt (`board_land_on_fate`) et l'équipe l'applique depuis son téléphone (l'hôte·sse peut le faire à sa place). Elle peut faire avancer ou reculer une équipe d'1 ou 2 cases, ou relancer le dé pour jouer un autre jeu. Avec l'option cadeaux, d'autres cartes les remplacent, qui font toutes circuler les cadeaux (échange avec un·e voisin·e, vol, rotation, mélange, échange entre équipes ou entre premiers et derniers…) ; quand le hasard ou le classement décide, la TV et les téléphones affichent qui prend quel numéro (`drawnGiftChange`). Une fois la carte appliquée, tous les écrans montrent qui a échangé avec qui jusqu'à « Tour suivant » (`board_rooms.gift_moves`). L'ordre des cartes change à chaque partie. Un pion déplacé par une carte, ou par le jeu d'une autre équipe, ne tire pas de Coup du sort.
- **Autres façons de tirer une carte** (`nextFate`, une seule par lancer, dans cet ordre) : avec l'option cadeaux, un **vote** de toute la table entre deux cartes quand chaque pion a lancé le dé (au moins 4 lancers entre deux votes ; statut `vote`, `board_players.vote`), puis un **carambolage** quand le pion dont c'est le tour en rejoint un autre (les deux équipes échangent leurs cadeaux) ; après la case Coup du sort vient enfin la **hotte**, qui déborde au 3e lancer sans carte (`board_rooms.sack`, affichée sur la TV).
- **Jeux gagnés de suite** (option cadeaux) : une équipe qui gagne au moins 1 case à 3 jeux de suite (4 à partir de 4 pions, `streakTarget`) prend un cadeau contre le sien ou les fait tous tourner, avant le tour suivant (`board_rooms.streaks`, statut `streak`, `board_use_streak`). Cite 5 ne change que la série de l'équipe qui y joue.
- **Fin** : après le nombre de lancers par équipe choisi par l'hôte·sse (de 2 à 10), ou plus tôt si l'hôte·sse termine la partie, l'équipe la plus avancée gagne, boucles comprises. Avec l'option cadeaux, chacun·e repart avec le cadeau qu'il ou elle a en main. L'hôte·sse peut ensuite relancer une partie avec les mêmes joueur·euse·s et équipes (modifiables) : les pions repartent de zéro, les cadeaux restent où ils sont.

## Les jeux sans plateau

Les six mini-jeux se jouent aussi seuls, sur les téléphones seulement et chacun pour soi (20 personnes au plus), sans dé ni Coup du sort. Chaque partie n'utilise que les cartes de son jeu.

| Jeu               | À chaque carte                                         | 2 points                                     | 1 point                                 |
| ----------------- | ------------------------------------------------------ | -------------------------------------------- | --------------------------------------- |
| **Culture G**     | choisir la bonne réponse parmi quatre                  | bonne réponse la plus rapide                 | autres bonnes réponses                  |
| **Esprit commun** | écrire la réponse la plus citée et la moins citée      | la plus donnée / donnée par personne d'autre | donnée à plusieurs / par une minorité   |
| **Mime**          | à tour de rôle, faire deviner une scène en 60 secondes | la personne qui mime, si on trouve           | la personne qui trouve                  |
| **Qui de nous ?** | désigner le ou la plus et le ou la moins susceptible   | prénom le plus choisi                        | autre prénom choisi à plusieurs         |
| **Cite 5**        | à tour de rôle, citer 5 réponses en 30 secondes        | 5 bonnes réponses                            | 3 ou 4 bonnes réponses                  |
| **Imposteur**     | dire un mot, puis voter pour démasquer l'imposteur·ice | l'imposteur·ice, si le vote échoue           | chacun·e des autres, si le vote réussit |

### Déroulé d'une partie

1. **Sur un téléphone**, « Créer une partie » ouvre l'écran « Vous êtes l'hôte·sse » : son prénom, le nombre de cartes et, selon le jeu, le temps par carte. Les cartes sont tirées au hasard en commençant par celles jamais jouées sur ce téléphone (une liste à cocher les dévoilerait à l'hôte·sse, qui joue aussi). Rien n'est enregistré avant « Créer la partie ».
2. Chaque téléphone affiche alors le QR code et le code à 4 lettres pour **les autres joueur·euse·s**, qui s'inscrivent avec leur prénom ou un surnom. L'hôte·sse peut encore modifier les réglages, puis lance la partie.
3. Après chaque carte, les téléphones affichent les réponses ou le résultat, les points et le classement.
4. Au classement final, l'hôte·sse peut **rejouer** avec les mêmes joueur·euse·s : scores à zéro, nouvelles cartes.

### Côté code

Deux moteurs, avec les règles de chaque jeu sur sa page (`/culture-g`, `/esprit-commun`, `/mime`, `/qui-de-nous`, `/cite-5`, `/imposteur`) et ses parties sur `…/jouer` :

- `board_rooms` et `/board/play`, partagés avec le plateau : Culture G, Mime, Cite 5 et Imposteur (`board_rooms.game` à `quiz`, `mime`, `list` ou `impostor` ; `positions` sert de score).
- `rooms` et `/play` : Esprit commun et Qui de nous ? (`rooms.game` à `common` ou `who`).

## Hôte·sse, absences et reprise

L'hôte·sse peut **donner son rôle** à un·e autre joueur·euse à tout moment. S'il ou elle est déconnecté·e depuis plus de 30 secondes, les téléphones des autres proposent de devenir l'hôte·sse (`take_host`, `board_take_host`) ; sur le plateau, c'est la TV qui propose de donner le rôle à quelqu'un d'autre. Les joueur·euse·s absent·e·s sont grisé·e·s et ne bloquent pas la fin d'une question.

Une page fermée par erreur se rouvre depuis « Jouer » (« Reprendre la partie ») : le téléphone retrouve automatiquement son·a joueur·euse. Sur le moteur `rooms`, on peut aussi reprendre son nom depuis un autre navigateur, avec l'accord de l'hôte·sse.

Le téléphone de l'hôte·sse retient les cartes déjà jouées, tous jeux confondus, pour éviter de reposer les mêmes d'une partie à l'autre.

Les parties de plus de 7 jours sont supprimées automatiquement chaque lundi (tâche `pg_cron` `delete-old-rooms`).

## Stack

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- [Supabase](https://supabase.com) : base Postgres et temps réel pour synchroniser la TV et les téléphones
- Hébergement sur [Vercel](https://vercel.com)

Il n'y a pas de comptes : chaque appareil reçoit une identité anonyme Supabase. La base elle-même applique les règles : il faut le code d'une partie pour la lire, on ne répond que pour soi (réponse définitive, refusée après le timer), et seul·e l'hôte·sse qui a créé la partie peut la piloter. La création de parties et les essais de codes sont limités.

## Installation

Prérequis : Node.js 22 ou plus récent, npm, un projet Supabase (l'offre gratuite suffit).

1. Installer les dépendances :

    ```bash
    npm install
    ```

2. Dans Supabase, activer **Authentication > Sign In / Providers > Allow anonymous sign-ins**, puis créer la base : ouvrir **SQL Editor**, coller le contenu de [`supabase/schema.sql`](supabase/schema.sql) et cliquer sur **Run** : ce fichier crée toute la base, pour tous les jeux. Les fichiers de [`supabase/migrations`](supabase/migrations) ne servent qu'à mettre à jour une base créée avant eux, dans l'ordre.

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
    page.tsx, BoardHowToPlay.tsx  accueil : présentation et règles du plateau
    board/                        plateau : création, TV, téléphones (aussi pour les jeux de ce moteur)
    culture-g/, mime/, …          règles de chaque jeu, et ses parties dans jouer/
    play/                         téléphones du moteur `rooms`
    screenshots/                  captures d'écran des règles
    faq/                          questions fréquentes (textes dans data/faq.ts)
  components/                     composants d'interface et animations
  data/
    board.ts                      cases, cartes et réglages du plateau
    cards.ts                      cartes Esprit commun et Qui de nous ?
  hooks/                          état de la partie en temps réel, timer, stockage local
  lib/
    games.ts                      liste des jeux et leurs adresses
    board.ts, boardRules.ts       moteur du plateau : actions et règles
    room.ts, scoring.ts           moteur `rooms` : actions et calcul des points
supabase/
  schema.sql                      schéma complet de la base
  migrations/                     mises à jour d'une base existante
```

Pour ajouter ou modifier des cartes, éditer [`src/data/board.ts`](src/data/board.ts) ou [`src/data/cards.ts`](src/data/cards.ts) (Esprit commun et Qui de nous ?). Ajouter les nouvelles cartes **à la fin** de leur liste : l'identifiant d'une carte dépend de sa position, et l'historique des cartes jouées s'en sert.

## Limites connues

- L'offre gratuite de Supabase accepte 200 connexions simultanées (une par téléphone et par TV), soit environ 28 parties de 6 personnes en même temps.
- L'historique des cartes déjà jouées est enregistré sur le téléphone de l'hôte·sse uniquement (même téléphone et même navigateur d'une soirée à l'autre).
