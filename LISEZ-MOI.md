# ScoreMaster – code de l'app

Web app statique, sans compilation : les fichiers publiés sont les fichiers sources.
Le cadrage est dans le projet « Jeux de société » : `claude/scoremaster-prompt.md` (prompt) et `claude/scoremaster-journal.md` (journal de bord).

## État : étape 5, Skyjo et Château Combo

Accueil, joueurs, équipes, parties avec reprise, fin de partie, historique, statistiques, réglages, sauvegarde, hors ligne.
Quatre outils de table : tirage au sort (premier joueur ou équipes), lancer de dés (six au plus), pile ou face, minuteur.
Deux jeux ont leur écran sur mesure, dans leur thème : **Skyjo** (feuille de score, manche par manche) et **Château Combo** (grille 3 × 3 par joueur : chaque case est une carte, les points saisis s'affichent dans un sceau de cire, tous les chiffres dans la police du jeu).
**Fête de fin de partie**, pour tous les jeux : quand le classement s'affiche, une animation de 2 secondes au premier plan, puis un fondu, avec un son de victoire. La scène suit le thème du jeu (feu d'artifice pour Skyjo, confettis, villageois et châtelains pour Château Combo, confettis ailleurs).
Les 298 autres utilisent pour l'instant un compteur d'essai (un total par joueur, saisi à la fin) : `js/gabarits/total.js`.

## Fichiers

- `index.html` : page unique et pictogrammes des tuiles.
- `css/coquille.css` : accueil, onglets, feuille, message. `css/socle.css` : les écrans du socle. `css/outils.css` : les outils de table.
  `css/jeux.css` : les écrans de jeu à thème propre (Skyjo, Château Combo), le menu « … » et le rappel du décompte.
  Avant d'employer un nom de classe court, le chercher dans les quatre feuilles (`en-cours`, `marche`, `membre` existent déjà).
- `sw.js` : service worker (hors ligne). **À chaque livraison, changer `VERSION`** et tenir `FICHIERS` à jour.
- `manifest.json`, `img/` (icône de Yanis, 180, 192 et 512 px), `polices/` (licences SIL OFL 1.1 jointes).
- `sons/` : les trois sons de victoire (applaudissements, foule, feu d'artifice), 2,35 s chacun, en MP3 mono ; origine et licence dans `sons/LICENCES.txt`.
  Un bruit du monde réel ne se fabrique pas par synthèse (jugé « pas convaincant » par Yanis) : partir d'un enregistrement sous licence libre.
- `donnees/catalogue.json` : les 300 jeux, un par ligne. C'est la référence du catalogue.
  `couleur` et `picto` sont provisoires : les vrais thèmes viennent jeu par jeu (étapes 5 à 7).

### `js/`

- `app.js` : démarrage, accueil, onglets, menu d'appui long, mise à jour de l'app.
- `contexte.js` : ce que tous les écrans partagent (dépôt, catalogue). `navigation.js` : onglets et pile de pages.
- `ui.js` : briques d'interface (pastille d'un joueur, vignette d'un jeu, feuille, message, confirmation par second toucher).
- `tri.js` : classement de A à Z et recherche.

### `js/socle/` – données et calculs, sans affichage

- `depot.js` : toutes les données (joueurs, parties, favoris, images, réglages) ; chaque changement est écrit aussitôt.
  Les écrans et les modules de jeu passent toujours par lui.
- `stockage.js` : écriture sur le téléphone (base du navigateur, sinon stockage local, sinon mémoire).
  `magasin-memoire.js` : la même chose en mémoire, pour les tests.
- `sauvegarde.js` : fichier d'export, numéro de schéma (`SCHEMA`), migrations, rappel de sauvegarde.
- `classement.js`, `statistiques.js`, `dates.js`, `pave.js` (pavé numérique), `theme.js` (contraste, thème provisoire d'un jeu, couleurs de joueurs).
- `photo.js` : photo choisie sur le téléphone, recadrée en carré et allégée.
- `hasard.js` : tirages équitables (dés, pile ou face, premier joueur, équipes équilibrées, ordre de table).
- `minuteur.js` : compte à rebours calculé sur l'heure du téléphone (prêt, en marche, en pause, fini).
- `sons.js` : sons « Bois » des outils, fabriqués par synthèse, sans fichier ; et les sons de victoire de la fête, qui sont de vrais enregistrements
  (dossier `sons/`, chargés au toucher qui termine la partie). Tout est coupé par le réglage « Sons ».
- `fete.js` : règles de la fête de fin de partie, les mêmes pour tous les jeux (déclenchement, durée de 2 s, fondu, scènes et leur son). **Pour donner une scène à un jeu : lire l'en-tête de ce fichier.**

### `js/ecrans/`

- `joueurs.js` : onglet Joueurs, fiche d'un joueur, création et modification d'un profil, joueurs archivés.
- `jeu.js` : page d'un jeu et lancement d'une partie (ordre de table, équipes).
- `partie.js` : comptage du compteur d'essai, fin de partie, consultation, correction ; aiguille vers l'écran sur mesure de la partie (`SUR_MESURE`).
- `commun-jeu.js` : ce que partagent les écrans de jeu (en-tête avec menu « … », pavé numérique, clavier, rappel du décompte, abandon).
- `skyjo.js`, `chateau-combo.js` : écran de comptage et détail d'une partie de chaque jeu sur mesure.
- `fete.js` : le calque de la fête de fin de partie et le dessin de chaque scène (confettis, feu d'artifice, personnages en liesse).
- `historique.js`, `reglages.js`, `lignes.js` (ligne d'une partie, classement en lignes).
- `outils.js` : les quatre outils de table et le choix du jeu après un tirage. Le minuteur vit en dehors de son écran :
  il continue si l'on change d'écran. Le dernier résultat de chaque outil reste en mémoire tant que l'app est ouverte.

### `js/gabarits/` et `js/jeux/` – logique de score, sans affichage

- `gabarits/total.js` : gabarit « Total de fin de partie ». Les cinq autres gabarits arrivent à l'étape 6.
- `jeux/skyjo.js`, `jeux/chateau-combo.js` : règle de chaque jeu sur mesure (points d'une manche, totaux, ce qui manque, résultat, rappel du décompte).
- `jeux/index.js` : quel module pour quel jeu (`moduleDuJeu`), quel module pour une partie enregistrée (`moduleDe`), `blocage`, `rappelDuJeu`.
- `jeux/themes.js` : thème de chaque jeu sur mesure (palette, police de titre, scène de la fête de fin de partie, couleurs du sceau de Château Combo) ; les autres jeux gardent `themeProvisoire`.

Ajouter un écran sur mesure : la logique dans `js/jeux/<jeu>.js` (avec `id`, `joueurs`, `depart`, `blocage`, `resultat`, `rappel`), ses tests,
son thème dans `themes.js`, son écran dans `js/ecrans/<jeu>.js` (une page de comptage, un détail), une ligne dans `SUR_MESURE`
(`jeux/index.js` et `ecrans/partie.js`), ses styles dans `css/jeux.css`, les nouveaux fichiers dans `sw.js`.

## Données enregistrées (schéma 1)

Clés du stockage : `meta`, `reglages`, `favoris`, `joueur/<id>`, `partie/<id>`, `image/<id du jeu>`.

- Réglages : `{ son, derniereSauvegarde, outils? }`. `outils` (facultatif, ajouté à l'étape 4 sans changer le schéma) garde les habitudes
  des outils : `{ nbDes, duree, mode, nbEquipes, coches }`.

- Joueur : `{ id, nom, couleur, photo, creeLe, archiveLe }`.
- Partie : `{ id, jeu, sens, module, etat, debut, fin, participants, detail, resultat, note }`.
  `etat` : `en-cours`, `terminee` ou `abandonnee`. `participants` : `[{ id: 'p1', joueurs: [ids], nom? }]` (plusieurs joueurs = une équipe).
  `resultat` : `{ scores: { p1: 41 }, rangs: { p1: 1 }, vainqueurs: ['p1'] }`. `detail` appartient au module du jeu :
  - `total` : `{ scores: { p1: 41 } }` ;
  - `skyjo` : `{ manches: [{ scores: { p1: 12 }, clos: 'p3' }] }` (scores annoncés, avant doublement ; la dernière manche est celle en cours) ;
  - `chateau-combo` : `{ grilles: { p1: [neuf cases] }, cles: { p1: 2 }, or: { p1: 3 } }` (l'or seulement pour un départage).
  Une partie garde le module avec lequel elle a été jouée : les parties de Skyjo saisies au compteur d'essai restent lues par `total`.

Changer la forme de ces données : augmenter `SCHEMA`, ajouter la migration dans `sauvegarde.js`, et la tester.

## Tests

`npm test` (Node 22, aucun paquet à installer) : tri et recherche, classement et pavé, dates et thèmes,
dépôt et sauvegarde, statistiques, gabarit, tirages (équité, équipes), minuteur, liste des fichiers hors ligne,
règles de Skyjo et de Château Combo (`tests/jeux.test.js`), lisibilité des thèmes (`tests/jeux-themes.test.js`), fête de fin de partie (`tests/fete.test.js`).

## Vérifications dans un navigateur

`verif/parcours.py` joue le parcours complet (joueurs, lancement, saisie, reprise, fin, correction, équipes, coopératif,
abandon, historique, fiche, archivage, export puis import, favori, image) ; `verif/extras.py` vérifie le mode clair,
un petit écran, le hors-ligne, la mise à jour et la reprise des favoris de l'étape 2. `verif/outils.py` joue les quatre outils
(dés, pièce, minuteur, tirages, partie lancée après un tirage, sons coupés, mode clair, petit écran, animations réduites, hors ligne).
`verif/jeux.py` joue une partie complète de Skyjo et de Château Combo (doublement, correction, reprise, fin à 100, égalité départagée à l'or,
menu, rappel, abandon, huit joueurs, petit écran). `verif/fete.py` joue la fête de fin de partie (les trois scènes, durée mesurée, pas de fête depuis l'historique ni après une correction,
animations réduites, petit écran), vérifie que les trois enregistrements se chargent et mesure leur niveau et leur durée. Ils ne font pas partie de l'app.
