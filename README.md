# Les Esprits de Noël

Des jeux d'ambiance de Noël qui se jouent à plusieurs : la TV (ou un ordinateur) affiche le jeu, chacun·e joue sur son téléphone. Le jeu de plateau peut, en option, faire circuler de vrais cadeaux ; chacun de ses six types de jeu se joue aussi seul, sans plateau ni cadeaux.

## Les jeux de cartes (Esprit commun, Qui de nous ?)

Deux jeux distincts qui partagent le même moteur (`rooms`, `/play`), sur les téléphones seulement : chaque partie n'utilise que les cartes de son jeu (colonne `rooms.game`). Règles sur `/esprit-commun` et `/qui-de-nous`, création et reprise d'une partie sur `/esprit-commun/jouer` et `/qui-de-nous/jouer`.

### Esprit commun

Pour chaque carte (« Un dessert de Noël »), chaque joueur·euse écrit deux réponses avant la fin du timer :

| Réponse            | 2 points                       | 1 point                              | 0 point                        |
| ------------------ | ------------------------------ | ------------------------------------ | ------------------------------ |
| **La plus citée**  | réponse la plus donnée         | partagée avec d'autres joueur·euse·s | personne d'autre ne l'a donnée |
| **La moins citée** | personne d'autre ne l'a donnée | partagée par une minorité            | réponse la plus donnée         |

### Qui de nous ?

Pour chaque carte (« Ouvrir ses cadeaux en avance »), chaque joueur·euse choisit parmi les prénoms de la partie (le sien compris) **le ou la plus susceptible** et **le ou la moins susceptible**. Dans chaque colonne, on marque en votant comme la majorité : 2 points pour la personne la plus désignée, 1 point si d'autres ont fait le même choix, 0 point si on est seul·e. Les réponses étant des prénoms, il n'y a pas d'étape de vérification : les scores s'affichent directement.

### Déroulé d'une partie

1. **Sur un téléphone**, « Créer une partie » ouvre l'écran « Vous êtes l'hôte·sse » : son prénom, le temps par carte et le nombre de cartes, tirées au hasard en commençant par celles jamais jouées sur ce téléphone (une liste à cocher dévoilerait les cartes à l'hôte·sse, qui joue aussi). Rien n'est enregistré avant « Créer la partie ».
2. Chaque téléphone affiche alors le QR code et le code à 4 lettres pour **les autres joueur·euse·s**, qui s'inscrivent avec leur prénom ou un surnom. L'hôte·sse peut encore modifier les réglages, puis lance la partie.
3. Pour chaque carte : tout le monde répond, à Esprit commun, l'hôte·sse vérifie les réponses (fusionne celles qui veulent dire la même chose et refuse celles qui sont hors sujet), puis chaque téléphone affiche les réponses, les points et le classement. L'hôte·sse passe à la carte suivante ou termine la partie.
4. Au classement final, l'hôte·sse peut **rejouer** avec les mêmes joueur·euse·s : scores à zéro, nouvelles cartes.

L'hôte·sse peut **donner son rôle** à un·e autre joueur·euse à tout moment. S'il ou elle est déconnecté·e depuis plus de 30 secondes, les téléphones des autres proposent de devenir l'hôte·sse (fonction `take_host`). Les joueur·euse·s absent·e·s sont grisé·e·s et ne bloquent pas la fin d'une question. Le téléphone de l'hôte·sse retient les cartes déjà jouées (avec leur date) pour éviter de reposer les mêmes questions lors d'une autre partie, plateau compris (`board_rooms.deck`, préparé au lancement).

Une page fermée par erreur se rouvre depuis « Jouer » (« Reprendre la partie ») : le téléphone retrouve automatiquement son·a joueur·euse. Depuis un autre navigateur, le formulaire d'inscription permet de reprendre son nom (seul·e·s les joueur·euse·s déconnecté·e·s sont proposé·e·s), avec l'accord de l'hôte·sse. Pendant la partie, le code reste affiché en haut de chaque téléphone.

Les parties de plus de 7 jours sont supprimées automatiquement chaque lundi (tâche `pg_cron` `delete-old-rooms`).

## Les jeux sans plateau (Culture G, Mime, Cite 5, Imposteur)

Les autres cases du plateau se jouent aussi seules, sur le moteur du plateau (`board_rooms`, `/board/play`), sur les téléphones seulement comme les jeux de cartes (`board_take_host` pour remplacer l'hôte·sse) avec `board_rooms.game` à `quiz`, `mime`, `list` ou `impostor` : chacun pour soi (20 personnes au plus), ni dé ni Coup du sort. L'hôte·sse choisit un nombre de cartes, tirées au hasard en commençant par celles jamais jouées sur son téléphone (`board_rooms.deck`, jouées dans l'ordre) : une liste à cocher dévoilerait les mimes, les mots et les questions. `positions` sert de score (en points), et la partie s'arrête après la dernière carte. Mime et Cite 5 se jouent à tour de rôle : la personne dont c'est le tour lance son chrono (l'hôte·sse peut le faire à sa place), les autres cartes démarrent seules. Règles sur `/culture-g`, `/mime`, `/cite-5` et `/imposteur`, parties sur `…/jouer`.

## Le jeu de plateau

Un second jeu, indépendant du jeu de cartes, pour 20 personnes au plus, en équipes (10 au plus, de 2 en général). En option (case « Échanger de vrais cadeaux », décochée par défaut), chaque personne apporte un vrai cadeau emballé ; à l'inscription, elle reçoit un numéro à coller dessus.

- **Mode de jeu**, choisi par l'hôte·sse : en équipes, ou chacun pour soi (10 personnes au plus, un pion chacun·e). Dans les règles ci-dessous, une personne seule compte comme une équipe.
- **Le plateau** est une boucle de 30 cases, affichée sur la TV : le départ, puis une case Coup du sort toutes les 3 cases (9 en tout), les autres numérotées. Chaque équipe a son pion, qui n'avance qu'avec les cases gagnées : sa place est son score.
- **À tour de rôle**, une équipe lance le dé sur son téléphone. Le dé ne fait pas avancer : il choisit le mini-jeu (1 Culture G, 2 Esprit commun, 3 Qui de nous ?, 4 Mime, 5 Cite 5, 6 Imposteur ; les jeux décochés laissent leurs faces aux autres). Il tire dans un sac : chaque jeu sort une fois avant qu'un jeu revienne, jamais deux fois de suite (`nextGame`, calculé par le téléphone qui lance, qui envoie la face à `board_roll`). L'équipe tire la carte sur son téléphone quand tout le monde est prêt (l'hôte·sse peut le faire à sa place).
- **Cases collectives** (Culture G, Esprit commun) : la question se pose d'elle-même quelques secondes après le lancer, et toutes les équipes jouent, avec une réponse par équipe. Pour Esprit commun, l'hôte·sse vérifie les réponses (fusion, refus) avant l'affichage des points, comme dans le jeu de cartes. Culture G : la bonne réponse la plus rapide avance de 2 cases, les autres bonnes réponses d'1 case. Esprit commun : 1 case par colonne qui rapporterait au moins 1 point au jeu de cartes.
- **Qui de nous ?** : une carte du jeu de cartes (« S'endormir avant minuit au réveillon ») ; chaque équipe se met d'accord et désigne le ou la plus susceptible et le ou la moins susceptible, avec un seul vote. Sans vérification par l'hôte·sse, elle avance d'1 case par colonne où elle a voté pour le prénom en tête (ou l'un d'eux, en cas d'égalité).
- **Mime** : l'équipe qui a lancé le dé découvre une scène de Noël sur ses téléphones (la TV ne l'affiche pas) et l'un·e de ses membres la mime. Les autres équipes devinent à voix haute pendant 60 secondes et l'hôte·sse désigne celle qui a trouvé : l'équipe qui mime avance alors de 2 cases et celle qui trouve d'1 case. Si personne ne trouve, personne n'avance.
- **Cite 5** : quelques secondes après le lancer, le thème (« Cite 5 desserts de Noël ») s'affiche sur la TV et l'équipe qui a lancé le dé répond à voix haute en 30 secondes. L'hôte·sse compte les bonnes réponses : 5 font avancer de 2 cases, 3 ou 4 d'1 case. Pour le mime comme pour Cite 5, la TV affiche le résultat et les cases gagnées avant que l'hôte·sse avance les pions.
- **Imposteur** : toute la table joue. Une personne est tirée au hasard ; chacun·e reçoit un mot de Noël sur son téléphone, sauf l'imposteur·ice qui reçoit un mot proche (« Bûche » / « Galette des rois ») et ne sait pas qu'il est l'imposteur·ice. Chacun·e dit un mot à son tour, puis vote sur son téléphone, sans chrono (`board_answers.suspect`, une ligne par personne). L'imposteur·ice est démasqué·e s'il ou elle a plus de votes que n'importe qui d'autre (égalité : il ou elle s'en sort) ; le téléphone de l'hôte·sse révèle le résultat dès que tout le monde a voté. Si démasqué·e, les autres équipes avancent d'1 case, sinon son équipe avance de 2 cases.
- **Coup du sort** : quand l'hôte·sse avance les pions et que celui de l'équipe dont c'est le tour s'arrête sur une case Coup du sort, la carte est tirée aussitôt (`board_land_on_fate`) et l'équipe l'applique depuis son téléphone (l'hôte·sse peut le faire à sa place). Elle peut faire avancer ou reculer une équipe d'1 ou 2 cases, ou relancer le dé pour jouer un autre jeu. Avec l'option cadeaux, d'autres cartes les remplacent, qui font toutes circuler les cadeaux (échange avec un·e voisin·e, vol, rotation, mélange, échange entre équipes ou entre premiers et derniers…) ; quand le hasard ou le classement décide, la TV et les téléphones affichent qui prend quel numéro (`drawnGiftChange`). Une fois la carte appliquée, tous les écrans montrent qui a échangé avec qui jusqu'à « Tour suivant » (`board_rooms.gift_moves`). L'ordre des cartes change à chaque partie. Un pion déplacé par une carte, ou par le jeu d'une autre équipe, ne tire pas de Coup du sort.
- **Autres façons de tirer une carte** (`nextFate`, une seule par lancer, dans cet ordre) : avec l'option cadeaux, un **vote** de toute la table entre deux cartes quand chaque pion a lancé le dé (au moins 4 lancers entre deux votes ; statut `vote`, `board_players.vote`), puis un **carambolage** quand le pion dont c'est le tour en rejoint un autre (les deux équipes échangent leurs cadeaux) ; après la case Coup du sort vient enfin la **hotte**, qui déborde au 3e lancer sans carte (`board_rooms.sack`, affichée sur la TV).
- **Jeux gagnés de suite** (option cadeaux) : une équipe qui gagne au moins 1 case à 3 jeux de suite (4 à partir de 4 pions, `streakTarget`) prend un cadeau contre le sien ou les fait tous tourner, avant le tour suivant (`board_rooms.streaks`, statut `streak`, `board_use_streak`). Cite 5 ne change que la série de l'équipe qui y joue.
- **Fin** : après le nombre de lancers par équipe choisi par l'hôte·sse (de 2 à 10), ou plus tôt si l'hôte·sse termine la partie, l'équipe la plus avancée gagne, boucles comprises. Avec l'option cadeaux, chacun·e repart avec le cadeau qu'il ou elle a en main. L'hôte·sse peut ensuite relancer une partie avec les mêmes joueur·euse·s et équipes (modifiables) : les pions repartent de zéro, les cadeaux restent où ils sont.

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
    page.tsx, HowToPlay.tsx     accueil : présentation et règles du jeu
    screenshots/                captures d'écran de l'accueil
    faq/                        questions fréquentes (textes dans data/faq.ts)
    jouer/                      créer, rejoindre ou reprendre une partie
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

Pour ajouter ou modifier des cartes, éditer [`src/data/cards.ts`](src/data/cards.ts). Ajouter les nouvelles cartes **à la fin** de leur liste : l'identifiant d'une carte dépend de sa position, et l'historique des cartes jouées s'en sert.

## Limites connues

- L'offre gratuite de Supabase accepte 200 connexions simultanées (une par téléphone et par TV), soit environ 28 parties de 6 personnes en même temps.
- L'historique des cartes déjà jouées est enregistré sur le téléphone de l'hôte·sse uniquement (même téléphone et même navigateur d'une soirée à l'autre).
