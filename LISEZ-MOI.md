# ScoreMaster - code de l'app

Web app statique, sans compilation : les fichiers publiés sont les fichiers sources.
Le cadrage est dans le projet « Jeux de société » : `claude/scoremaster-prompt.md` (prompt) et `claude/scoremaster-journal.md` (journal de bord).

## État : étape 8 (finitions) en cours ; étapes 1 à 7 closes, vingt-neuf écrans sur mesure

**Étape 8, finitions** : geste « retour » de l'iPhone, outils qui gardent leur dernier résultat, **photo cadrée à la main** (profil d'un
joueur et image d'une boîte : glisser, deux doigts, réglette ; `js/cadrage.js`), version affichée dans les réglages (la même que dans `sw.js`, un test le vérifie),
compteurs génériques resserrés sous 620 points de haut, planche d'ensemble retirée du site, et le **marqueur à bascule**
(choisi par Yanis le 13 décembre 2026) : **Twilight Struggle** (un seul marqueur de points de victoire, de 20 côté USA à 20 côté
URSS ; on tape les points puis le camp qui les gagne, les deux boutons de camp encadrent le pavé ; victoire à 20 ; à la fin, une
feuille dit comment la partie finit : au marqueur, par l'Europe contrôlée ou par le DEFCON 1) et **Rajas of the Ganges** (une ligne
par joueur : ses marqueurs de gloire et d'argent qui se rapprochent puis se croisent, « Croisés » ou « Pas encore », l'écart au
pavé ; à écart égal en tête, l'app demande qui a croisé le premier). Ces deux jeux se comptaient avant à la piste de score et au
total simple : leurs parties passées restent lues par ces compteurs. Leur thème reste celui de leur fiche du catalogue.


Accueil, joueurs, équipes, parties avec reprise, fin de partie, historique, statistiques, réglages, sauvegarde, hors ligne.
Quatre outils de table : tirage au sort (premier joueur ou équipes), lancer de dés (six au plus), pile ou face, minuteur.
**Étape 7, lot D (jeux de plateau à décompte final)** : cinq écrans sur mesure de plus, pour sept fiches, d'après les maquettes acceptées
par Yanis le 11 décembre 2026. **7 Wonders** (un carnet de cartouches, une ligne par catégorie ; la science se règle avec quatre compteurs
et l'app place les symboles au choix au mieux ; Leaders, Cities et ses dettes, Armada au lancement ; égalité départagée aux pièces),
**Kingdomino** (pas de pavé : on dessine le royaume, un pinceau par terrain, au toucher ou en glissant ; l'app trouve les domaines ;
Harmonie, Empire du milieu et Grand Duel 7 × 7 au lancement), **Les Aventuriers du Rail**, **Europe** et **Scandinavie** (un seul écran
pour les trois boîtes : score de la piste, billets réussis et ratés en talons qu'on touche pour les retirer, chemin le plus long, gares
gardées d'Europe, Globe-trotter de Scandinavie donné par l'app ; « Recompter les routes » dans le menu « … »), **Citadelles** (pas de
pavé : la cité quartier par quartier, une couleur puis un coût ; cinq couleurs trouvées par l'app, première cité complète à désigner,
cité à 7 ou 8 quartiers au lancement), **Dominion** (une tuile par carte à points ; Jardins, Duc et piles contrôlés ; L'Intrigue et
Prospérité au lancement ; à égalité en tête, l'app demande qui a joué le moins de tours).
**Étape 7, lot C (petits jeux de cartes)** : cinq écrans sur mesure de plus, d'après les maquettes acceptées par Yanis le 11 décembre 2026.
**Non Merci !** (pas de pavé : on touche les cartes prises sur une grille de 3 à 35, l'app repère les suites ; jetons au compteur, total des
jetons contrôlé), **Coloretto** (une carte par couleur, jokers et « +2 » ; l'app place les jokers et choisit les trois couleurs au mieux ;
barème classique ou face grise, choisi au lancement), **SCOUT** (cartes gagnées, jetons, cartes en main ; qui a clos la manche ; touche « +10 » ;
fanions pour revenir sur une manche), **Phase 10** (pas de pavé : piste des dix phases, bouton « Réussie », un toucher par carte restée en main ;
fin possible avant la phase 10 par le menu) et **Les Cités Perdues** (pas de pavé : une colonne par expédition, cartes et paris à toucher ;
5 ou 6 expéditions, choisies au lancement ; trois manches).
**Étape 7, lot A (jeux de plis à paris)** : quatre écrans sur mesure, d'après les maquettes acceptées par Yanis.
**Skull King** (une manche à l'écran, un rang par joueur, piste de dix doublons, bonus en jetons à compteur, touche « 10 »),
**Wizard** (feuille de score : pari, plis et points dans chaque case), **Le Renard des Bois** (pas de pavé : une bande de 13 cartes
à toucher ou à glisser, trois 7 à attribuer ; longueur de la partie choisie au lancement) et **Cat in the Box** (pari au toucher,
plis et groupe au pavé, puces du paradoxe).
Les deux premiers écrans sur mesure, dans leur thème : **Skyjo** (feuille de score, manche par manche) et **Château Combo** (grille 3 × 3 par joueur : chaque case est une carte, les points saisis s'affichent dans un sceau de cire, tous les chiffres dans la police du jeu).
**Fête de fin de partie**, pour tous les jeux : quand le classement s'affiche, une animation de 3 secondes au premier plan (2 jusqu'au 11 décembre 2026), puis un fondu, avec un son de victoire. La scène suit le thème du jeu : seize scènes (confettis, feu d'artifice, foule en liesse, train, bolide, fusée, lever de soleil, grande bête, dragon, ver des sables, voilier, envol d'oiseaux, pluie de pièces, chute de feuilles, lanternes, neige). La fiche de chaque jeu dit la sienne (`theme.fete`).
**Étape 6, en cours** : les cinq compteurs génériques sont construits (manches cumulées, piste de score avec décompte final, course à un seuil,
feuille à catégories, score commun). Un jeu prend le sien quand sa fiche du catalogue porte un champ `gabarit`. Cinq jeux d'essai l'ont déjà
(6 qui prend !, Carcassonne, Catan, Wingspan, Hanabi) ; **leurs fiches ne sont pas encore vérifiées sur la règle** (`source` absent).
**Le catalogue est branché sur l'app** : la fiche d'un jeu porte aussi son thème (deux couleurs, une police de titre, un motif d'en-tête,
une scène de fête), son nombre de joueurs et l'indication « par équipes ». Les cinq jeux d'essai ont un thème ; les 295 autres restent à faire.
Les autres gardent le compteur d'essai (un total par joueur, saisi à la fin) : `js/gabarits/total.js`.

## Fichiers

- `index.html` : page unique et pictogrammes des tuiles.
- `css/coquille.css` : accueil, onglets, feuille, message. `css/socle.css` : les écrans du socle. `css/outils.css` : les outils de table.
  `css/jeux.css` : les écrans de jeu à thème propre (Skyjo, Château Combo, puis le lot A de l'étape 7), le menu « … » et le rappel du décompte.
  Préfixes de classes : `g-` (compteurs génériques), `f-` (fête), `pp-` (ce que Skull King et Wizard partagent),
  `sk-`, `wz-`, `rb-`, `cb-` (un par écran du lot A), `lc-` (ce que les écrans du lot C partagent), `nm-`, `co-`, `sc-`, `p10-`, `cp-` (un par écran du lot C).
  Lot C : les hauteurs des cartes et des rangs sont calculées d'après l'écran (`clamp` et `100dvh`), parce que l'encoche et la barre du bas d'un
  iPhone prennent 80 px que les maquettes ne comptaient pas ; `verif/lot-c.py` les simule (`insets`).
  Lot D : `ld-` (ce que ses écrans partagent), `sw-` (7 Wonders), `kd-`, `ar-`, `ci-`, `dm-`. Les cartouches de 7 Wonders et les tuiles de
  Dominion se resserrent d'elles-mêmes (grille à rangs `minmax(0, …)` dans une colonne flexible) ; les cases de Kingdomino se calculent
  sur la place restante (unités de conteneur `cqh`, avec un repli en `dvh`) ; la feuille des Aventuriers du Rail défile si les billets
  sont nombreux. `verif/lot-d.py` simule l'encoche comme `verif/lot-c.py`.
  Lot B : `lb-` (ce que ses écrans partagent : croix d'une case cochée, dé dessiné, bouton « Annuler »), `ym-` (Yam's), `qx-` (Qwixx),
  `tf-` (Très Futé), `kg-` (King of Tokyo et King of New York). La feuille de chaque écran prend la hauteur qui reste (colonne flexible,
  rangs `minmax(0, 1fr)`, hauteur mini et maxi) ; sur un très petit écran elle défile, la saisie et les boutons restent en bas.
  Lot E : `le-` (ce que ses écrans partagent : tête de scores, titre de donne entre deux flèches, bascule des deux temps, jetons à
  toucher, cartouche de résultat, feuille de marque, champ saisi au pavé), `ta-` (Tarot), `bc-` (Belote et Coinche), `br-` (Bridge),
  `ti-` (Tichu). Le corps de l'écran (`le-corps`) prend la hauteur qui reste et défile sur un petit écran ; le pavé et la barre restent en bas.
  Lot F : `lf-` (ce que ses écrans partagent : tête de joueurs à toucher, pastille de compte, ligne « ce qui manque », rangée d'outils),
  `mb-` (Mille Bornes), `rk-` (Rummikub), `su-` (Sushi Go! et Sushi Go Party!). Ses écrans reprennent les classes `le-` du lot E.
  Étape 8 : `ts-` (Twilight Struggle) et `rj-` (Rajas of the Ganges) ; sous 700 puis 600 px de haut, ils se resserrent (sous 600 px,
  la bande des coups de Twilight Struggle se cache : on la retrouve au détail de la partie).
  Très Futé : `--z` porte la couleur de la zone (`data-zone`) ; une prime (`.tf-prime`) remet `--z` au noir, sauf les croix et les
  nombres de couleur (`data-genre`).
  Avant d'employer un nom de classe court, le chercher dans les quatre feuilles (`en-cours`, `marche`, `membre` existent déjà).
- `sw.js` : service worker (hors ligne). **À chaque livraison, changer `VERSION`** et tenir `FICHIERS` à jour.
- `manifest.json`, `img/` (icône de Yanis, 180, 192 et 512 px), `polices/` (licences SIL OFL 1.1 jointes).
- `sons/` : les seize sons de victoire, un par scène de fête (applaudissements, foule, feu d'artifice ; train, rames, oiseaux, pièces, forêt ;
  bolide, fusée, gong, rugissement, dragon, tonnerre, carillon, grelots), en MP3 mono : 3,35 s chacun, comme la fête, sauf le feu d'artifice et le
  carillon (2,35 s) ; origine, passages et licence dans `sons/LICENCES.txt`. Ils se refont avec `python3 atelier/sons-de-victoire.py SOURCES SORTIE`
  (les enregistrements d'origine sont dans les fichiers du projet, pas dans le dépôt ; mode d'emploi en tête du fichier).
  Un écran ne charge que le son de son jeu (`preparerFete(jeu)`, `js/ecrans/fete.js`), dans le toucher qui termine la partie.
  Un bruit du monde réel ne se fabrique pas par synthèse (jugé « pas convaincant » par Yanis) : partir d'un enregistrement sous licence libre.
- `donnees/catalogue.json` : les 300 jeux, un par ligne. C'est la référence du catalogue.
  Fiche d'un jeu à compteur générique (champs facultatifs, lus par `js/gabarits/regle.js`, contrôlés par `controleFiche`) :
  `gabarit` (`manches`, `piste`, `seuil`, `categories`, `commun` ; absent = total de fin de partie), `seuil` (nombre, ou
  `{ "2": 15, "defaut": 10 }` s'il dépend du nombre de joueurs), `depasse` (`true` : la partie ne finit qu'au-delà du seuil, comme les
  « plus de 66 » de 6 qui prend !), `nbManches` (nombre, ou comme le seuil un objet par nombre de joueurs avec `defaut`), `lignes` (`[{ id, nom, moins? }]`, lignes du bloc de score ou du
  décompte final ; `moins` = on saisit un nombre positif, il est retranché ; `calcul` = recette de l'écran calculé de l'extension : on saisit ce qu'on compte sur la table et l'app applique le barème, voir `js/gabarits/recette.js` : `fois`, `par`, `bareme`, `case`, `majorite` (`arrondi: 'haut'` : partage arrondi au-dessus ; `selon` : primes propres à un nombre de joueurs ; `egalite: 'dessous'` : à égalité, la prime du rang suivant ; `egalite: 'serre'` : l'égalité ne décale pas le rang suivant ; `exaequo` : primes que prend chacun des ex æquo à la place de celle du rang ; `dernier` : ce que perd le plus petit nombre, dès trois joueurs ; `zero: true` : 0 entre dans le classement ; `unite` : valeur de chaque unité en plus de la prime), `ecart`, `facteur` et `produit`, `bas` (le plus petit de plusieurs totaux ; `joker: true` : le nombre de la ligne est donné point par point au total le plus faible), `retenue` (chaque unité ôte 1/`parts` du total des lignes qui précèdent), `majoritaire` (Parade : qui a le plus de cartes marque 1 point par carte, les autres le total saisi à la ligne facteur `par` ; `avance` : écart exigé à un nombre de joueurs), `rang` (Red Rising : chaque unité vaut `points[rang]` selon la place du joueur ; `neutre` : maison neutre à un nombre de joueurs), `haut` (le plus grand de plusieurs totaux), et deux options : `prime: [seul, égalité]` sur `fois` (ce que prend en plus le plus grand nombre de la tablée ; `'double'` : ses points comptent deux fois) et `sans` sur `produit` (ce que vaut chaque unité quand le facteur est vide ou nul), bornes `max` et `min` ; chaque case montre dessous les points obtenus ; parcours `verif/calcule.py`), `max` et `paliers` (`[{ min, nom }]`, barème d'un score commun),
  `joueurs` (`[min, max]` : la tablée est refusée en dehors ; on compte les joueurs, équipes comprises), `equipes` (`true` : l'interrupteur
  « Par équipes » est déjà mis), `rappel` (lignes rédigées avec nos mots) et `source` (règle consultée : sans elle, le rappel
  reste « non vérifié »). Un grand seuil (500, 10 000…) se joue avec `gabarit: "piste"` et un `seuil` : pavé d'ajout et jauge.
  `theme` : `{ fond, accent, clair?, police, motif, fete }`. `fond` est la couleur dominante du jeu et `accent` sa couleur vive (« #RRGGBB ») ;
  toute la palette en est calculée, contrastes garantis (`themeDeFiche`, `js/socle/theme.js`). `clair: true` pour un écran clair.
  `police` : une clé de `POLICES` (`js/jeux/themes.js` : bricolage, grandstander, grenze, almendra, alfa-slab, playfair, kaisei, orbitron).
  `motif` : une clé de `MOTIFS` (`js/jeux/motifs.js`, 24 dessins au trait). `fete` : une famille de `FAMILLES_FETE` (`js/socle/fete.js`) ;
  une famille pas encore dessinée joue les confettis. Sans `theme`, le jeu garde le thème provisoire tiré de `couleur`.
  `couleur` et `picto` servent de secours : la tuile montre la couleur en attendant son dessin, et le pictogramme si le dessin manque.
  **Pour écrire des fiches** : un fichier `{ "id": { champs… } }`, puis `python3 verif/fiches.py lot.json` (fusion, un jeu par ligne), puis `npm test`.

- `donnees/vignettes.json` : les 300 dessins de tuile (style « Vignette »), un par ligne : id du jeu → contenu d'un SVG au cadre 64 × 60.
  **Ce fichier est fabriqué, on ne le retouche pas à la main.** Sa source est `atelier/` :
  `atelier/scenes.py` décrit chaque tuile en une ligne (« fond | sujet:couleurs@x,y,taille,rotation | … »), `atelier/dessin.py` contient
  les briques (fonds, sujets, palette ; mode d'emploi en tête du fichier) et `python3 atelier/vignettes.py` écrit le fichier.
  Avec le mot `planche`, il écrit aussi `atelier/planche.html` (les 300 tuiles sur une page) ; avec `sujets`, `atelier/sujets.html`
  (chaque brique seule). Pour retoucher une tuile : changer sa ligne dans `scenes.py`, relancer, puis `npm test`.
  Dessins originaux seulement : ni logo, ni personnage, ni illustration d'éditeur. Lettres et chiffres sont permis (décision de Yanis,
  10 décembre) : ils se tracent au trait avec `_signe` et `_nombre` de `dessin.py` (briques `tuilelettre`, `grillelettres`, `tuilechiffre`),
  jamais avec une balise de texte, qui dépendrait d'une police.
  L'accueil pose un dessin quand sa tuile approche de l'écran (`guetteur` dans `js/app.js`) ; la photo posée par Yanis passe avant le dessin.

### `js/`

- `app.js` : démarrage, accueil, onglets, menu d'appui long, mise à jour de l'app.
- `contexte.js` : ce que tous les écrans partagent (dépôt, catalogue). `navigation.js` : onglets et pile de pages.
- `cadrage.js` : cadrer une photo à la main (étape 8) : `cadrerPhoto(fichier, { cote, rond, titre })` ouvre une fenêtre où l'on fait
  glisser la photo, zoome à deux doigts, à la réglette ou à la molette (quatre fois au plus) ; un rond (pastille d'un joueur) ou un carré
  (tuile d'un jeu) montre ce qui sera gardé ; rend l'image cadrée, ou null. Sert au profil d'un joueur et aux deux « Changer l'image ».
- `geste-retour.js` : geste « retour » de l'iPhone (étape 8). Glisser du bord gauche vers la droite déclenche le bouton de retour de la page
  ouverte (les boutons marqués `data-retour` par `entetePage` et `enteteJeu`) ; un témoin rond suit le doigt. Rien sur un onglet, sous une
  feuille ou une fenêtre, ni sur une zone en `touch-action: none`. La logique, sans écran, est dans `socle/geste.js`.
- `ui.js` : briques d'interface (pastille d'un joueur, vignette d'un jeu, feuille, message, fenêtre de confirmation `confirmer`).
- `tri.js` : classement de A à Z et recherche.

### `js/socle/` - données et calculs, sans affichage

- `depot.js` : toutes les données (joueurs, parties, favoris, images, réglages) ; chaque changement est écrit aussitôt.
  Les écrans et les modules de jeu passent toujours par lui.
- `stockage.js` : écriture sur le téléphone (base du navigateur, sinon stockage local, sinon mémoire).
  `magasin-memoire.js` : la même chose en mémoire, pour les tests.
- `sauvegarde.js` : fichier d'export, numéro de schéma (`SCHEMA`), migrations, rappel de sauvegarde.
- `classement.js`, `statistiques.js`, `dates.js`, `pave.js` (pavé numérique), `theme.js` (contraste, thème provisoire d'un jeu, couleurs de joueurs).
- `hasard.js` : tirages équitables (dés, pile ou face, premier joueur, équipes équilibrées, ordre de table). `dernierValide` contrôle le dernier résultat
  des outils relu du téléphone : il est rangé avec leurs habitudes (`reglages.outils.dernier`) et survit à une fermeture de l'app.
- `cadrage.js` : calcul du cadrage d'une photo (`cadrageInitial` : le carré du centre ; `deplacer`, `zoomer` autour d'un point,
  `borner` : la photo couvre toujours le cadre ; `zoneSource` : le carré à garder, en pixels de l'image). Tests : `tests/cadrage.test.js`.
- `photo.js` : `lireImage` (photo lue et ramenée à 1600 pixels au plus), `imageCarree` (un carré de l'image en JPEG), `choisirFichier`.
- `geste.js` : logique du geste « retour » (bord de 20 points, seuil de 80, abandon si le doigt défile).
- `minuteur.js` : compte à rebours calculé sur l'heure du téléphone (prêt, en marche, en pause, fini).
- `sons.js` : sons « Bois » des outils, fabriqués par synthèse, sans fichier ; et les sons de victoire de la fête, qui sont de vrais enregistrements
  (dossier `sons/`, chargés au toucher qui termine la partie). Tout est coupé par le réglage « Sons ».
- `fete.js` : règles de la fête de fin de partie, les mêmes pour tous les jeux (déclenchement, durée de 3 s, fondu, scènes et leur son). **Pour donner une scène à un jeu : lire l'en-tête de ce fichier.**

### `js/ecrans/`

- `joueurs.js` : onglet Joueurs, fiche d'un joueur, création et modification d'un profil, joueurs archivés.
- `jeu.js` : page d'un jeu et lancement d'une partie (ordre de table, équipes).
- `partie.js` : comptage du compteur d'essai, fin de partie, consultation, correction ; aiguille vers l'écran de la partie (`SUR_MESURE` :
  jeux sur mesure et compteurs génériques).
- `gabarits.js` : les écrans des cinq compteurs génériques (comptage et détail), d'après les maquettes choisies par Yanis :
  tableau de saisie partagé (`tableDeSaisie`), cartes de joueur, bandeau du seuil, changement de seuil en cours de partie.
- `commun-jeu.js` : ce que partagent les écrans de jeu (en-tête avec menu « … », pavé numérique, clavier, rappel du décompte, abandon).
- `skyjo.js`, `chateau-combo.js` : écran de comptage et détail d'une partie de chaque jeu sur mesure.
- `plis-a-paris.js` : ce que partagent Skull King et Wizard : saisie en deux temps (`atelierPlis` : paris, puis plis ; passage au joueur
  suivant quand un chiffre suffit ; retour sur une manche passée), pavé sans signe (`pavePlis`), bascule « 1 Paris / 2 Plis »,
  feuille « une case par joueur et par manche » (`rangsDeFeuille`) et détail d'une partie (`detailDePlis`).
- `skull-king.js`, `wizard.js`, `renard-des-bois.js`, `cat-in-the-box.js` : les quatre écrans du lot A (comptage et détail).
  Dans ces écrans, la manche suivante s'affiche avant l'enregistrement : une touche tapée aussitôt ne tombe pas dans la manche validée.
- `lot-c-commun.js` : ce que partagent les écrans du lot C : onglets de joueurs avec leur total (`ongletsJoueurs`), pavé à touche « +10 »
  (`paveDizaine` : « +10 » puis « 3 » font 13), bouton qu'on peut tenir (`maintien`), puces de manches (`pucesDeManches`), en-tête
  (`enteteComptage`), fin de partie ou correction (`conclure`), fiches du détail (`teteDeJoueur`).
- `non-merci.js`, `coloretto.js`, `scout.js`, `phase-10.js`, `les-cites-perdues.js` : les cinq écrans du lot C (comptage et détail).
- `lot-d-commun.js` : ce que partagent les écrans du lot D : pictogramme au trait (`trace`), boutons - et + qu'on peut tenir (`pasAPas`,
  à créer une fois par écran puis `actualiser()`), saisie d'un nombre au pavé (`saisieAuPave`). Le menu « … » d'un jeu accepte des
  actions propres à l'écran (`ouvrirMenuJeu(idPartie, { actions })`).
- `7-wonders.js`, `kingdomino.js`, `aventuriers-du-rail.js` (les trois boîtes), `citadelles.js`, `dominion.js` : les cinq écrans du lot D
  (comptage et détail). Pas de manches : un seul décompte, un onglet par joueur, « Terminer la partie » quand tout est saisi.
  Une partie terminée s'enregistre sans la manche vide qui suivait la dernière manche jouée.
- `lot-b-commun.js` : ce que partagent les écrans du lot B : mémoire des derniers coups et bouton « Annuler » (`memoireDesCoups`,
  `boutonAnnuler` : la mémoire ne dure que le temps de l'écran), croix d'une case cochée (`croix`), dé dessiné (`de`), confirmation
  avant de terminer une partie qui n'est pas arrivée à sa fin (`terminerAvantLaFin`).
- `lot-e-commun.js` : ce que partagent les écrans du lot E, marqués donne par donne : `atelierDeDonnes` (donne regardée, flèches pour
  revenir sur une donne passée, saisie en deux temps, validation, fenêtre « Partie terminée ? » au seuil, fenêtre « Terminer la partie ? »,
  correction), `teteDeScores`, `titreDeDonne`, `basculeDeTemps`, `groupeDeJetons`, `cartoucheDeResultat` (le calcul en toutes lettres),
  `feuilleDeMarque` (un toucher revient sur la donne), `champAuPave` et `paveDeDonnes` (touche « ½ » au Tarot à trois et à cinq),
  `detailDeDonnes`. Les totaux de la tête ne comptent que les donnes validées ; la donne en cours s'ajoute à sa validation.
- `tarot.js`, `belote-coinche.js` (un écran pour les deux jeux : la Coinche se saisit en deux temps), `bridge.js`, `tichu.js` : les
  écrans du lot E (comptage et détail). Tarot et Coinche : « 1 Contrat / 2 Décompte » ; Bridge et Tichu : pas de pavé.
- `lot-f-commun.js` : ce que partagent les écrans du lot F, marqués manche par manche et saisis joueur par joueur : `teteDeJoueurs`
  (tuiles à toucher : le joueur en cours de saisie est cerclé, les points de sa manche s'écrivent sous son total), `cartoucheDeJoueur`,
  `compteur`. L'atelier, le titre de manche, la barre et le détail sont ceux du lot E.
- `rummikub.js`, `mille-bornes.js`, `sushi-go.js` (un fichier pour Sushi Go! et Sushi Go Party! ; Party commence par l'écran du menu,
  que « Changer le menu » rouvre depuis le menu du jeu) : les écrans du lot F (comptage et détail), sans pavé.
- `twilight-struggle.js`, `rajas-of-the-ganges.js` : les deux écrans du marqueur à bascule (étape 8, comptage et détail ; préfixes `ts-`
  et `rj-`). Twilight Struggle : piste dessinée en HTML (`gaucheDuPion` : 20 côté USA à gauche), pavé à cinq colonnes, « Annuler » du
  lot B, feuille de fin. Rajas : `bascule(valeur)` dessine les deux marqueurs d'un joueur ; le pavé reste éteint tant qu'on n'a pas dit
  « Croisés » ou « Pas encore ».
- `king-of-tokyo.js` (les deux jeux), `yams.js`, `qwixx.js`, `tres-fute.js` : les quatre écrans du lot B (comptage et détail), sans pavé.
  King : une carte par monstre, étoile et cœur entre leurs boutons - et + ; le bouton + du cœur, tenu, dépasse 10 de vie.
  Yam's : on touche une case, puis un des scores possibles (jetons) ; toucher le score inscrit vide la case.
  Qwixx : la feuille entière, chaque rang sur deux lignes de six cases ; seule la dernière croix d'un rang se retire.
  Très Futé : la feuille entière ; jaune et bleu se cochent case par case, vert, orange et violet par la rangée puis le bandeau
  du bas (dé, « Cocher », effacer) ; le même bandeau montre les primes à placer. Dans ces écrans, l'état vit dans une variable
  `detail` remplacée à chaque coup (les règles rendent un nouveau détail), ce qui rend « Annuler » simple.
- `fete.js` : le calque de la fête de fin de partie et le dessin de chaque scène (confettis, feu d'artifice, personnages en liesse ;
  étape 6 : train, voilier, envol d'oiseaux, pluie de pièces, chute de feuilles, puis bolide, fusée, soleil, bête, dragon, ver des sables,
  lanternes et neige, classes en « f- » ; la bête et le dragon prennent la couleur vive du jeu).
- `historique.js`, `reglages.js`, `lignes.js` (ligne d'une partie, classement en lignes).
- `outils.js` : les quatre outils de table et le choix du jeu après un tirage. Le minuteur vit en dehors de son écran :
  il continue si l'on change d'écran. Le dernier résultat de chaque outil reste en mémoire tant que l'app est ouverte.

### `js/gabarits/` et `js/jeux/` - logique de score, sans affichage

- `gabarits/total.js` : gabarit « Total de fin de partie ».
- `gabarits/manches.js`, `piste.js`, `seuil.js`, `categories.js`, `commun.js` : les cinq gabarits de l'étape 6.
  `gabarits/regle.js` : fiche de règle tirée du catalogue au lancement (`regleDuJeu`), copiée dans le détail de la partie (`detail.regle`),
  et contrôle des fiches du catalogue (`controleFiche`).
- `jeux/skyjo.js`, `jeux/chateau-combo.js` : règle de chaque jeu sur mesure (points d'une manche, totaux, ce qui manque, résultat, rappel du décompte).
- `jeux/plis.js` : socle des jeux de plis à paris (`jeuDePlis` : manche n à n cartes, total des plis contrôlé) ; `jeux/skull-king.js`
  (barème 2022, bonus `BONUS_SKULL`) et `jeux/wizard.js` s'en servent. `jeux/renard-des-bois.js` (13 plis à partager, les trois 7,
  seuil 16, 21 ou 35) et `jeux/cat-in-the-box.js` (paris permis selon la tablée, groupe en bonus, paradoxe) ont leur propre forme.
  Un jeu peut proposer des options au lancement (`options`, `optionsDe`, lues par `optionsDuJeu` et `departDuJeu`) et départager
  une égalité par un second nombre (`classer(participants, scores, sens, departage)`).
- Lot D : `jeux/7-wonders.js` (lignes du carnet, `scienceAuMieux`, trésor et dettes), `jeux/kingdomino.js` (`domainesDe`, `peindreCase`,
  Harmonie, Empire du milieu, royaume de 5 ou 7), `jeux/aventuriers-du-rail.js` (une fabrique pour les trois boîtes : barème des routes,
  billets, gares, Globe-trotter), `jeux/citadelles.js` (coûts, cinq types, cité complète à 7 ou 8), `jeux/dominion.js` (cartes à points
  du jeu de base, de L'Intrigue et de Prospérité, piles selon la tablée, départage au nombre de tours).
- Lot E : `jeux/donnes.js` (socle des jeux marqués donne par donne : `jeuDeDonnes` ajoute `depart`, `jouees`, `totaux`, `finie`,
  `blocage`, `resultat` et `refus`, le contrôle « deux équipes de deux » ; détail `{ réglages, donnes: [...] }`), `jeux/tarot.js`
  (3 à 5 joueurs, points à faire, primes, demi-point, partage à somme nulle), `jeux/belote-coinche.js` (une fiche, deux jeux et un
  seuil choisis au lancement ; coinche : points faits + contrat), `jeux/bridge.js` (`marqueBridge` : marque du duplicate),
  `jeux/tichu.js` (cartes, doublé, annonces, 1000 ou 500 points). Chaque `marque(donne, partie, nom)` rend les points et le
  calcul écrit (`titre`, `lignes`, `court`).
- Lot F : `jeux/donnes.js` accepte en plus `nbManches` (partie en un nombre fixe de manches), `final(partie)` (points comptés une
  seule fois, à la fin : `scores` les ajoute aux totaux), `departage(partie)` et `refuse(participants)`. `jeux/rummikub.js` (tuiles
  restantes, joker 30, pioche vide), `jeux/mille-bornes.js` (barème classique : bornes, bottes, coups-fourrés, primes du voyage ; 5000
  points ; 2 à 4 camps), `jeux/sushi-go.js` (une fabrique pour les deux jeux : `TUILES`, `MENUS`, `casesDuMenu`, `menuRefuse`,
  `comptes` joueur par joueur, desserts dans `final`).
- Lot B : `jeux/king-of-tokyo.js` (une fabrique pour les deux jeux : points de victoire et vie, `changer`, `finie`, classement des
  monstres debout avant les éliminés), `jeux/yams.js` (`CASES_YAMS` et leurs scores possibles, bonus à 63, option Plus et Moins),
  `jeux/qwixx.js` (`etat` d'une case, `cocher`, `decocher`, cadenas, rangs fermés, fin de partie), `jeux/tres-fute.js` (la feuille
  photographiée par Yanis en constantes, `marquer` qui enchaîne les primes, primes à placer, pistes, manches, renards).
- Étape 8 : `jeux/twilight-struggle.js` (`position` du marqueur, arrêtée à 20 ; `ajouter`, `annuler`, `echanger` les camps ; `issue` :
  camp gagnant et raison, piste, Europe, DEFCON ou marqueur) et `jeux/rajas-of-the-ganges.js` (`saisie`, `croiser`, `ecrire`, `valeur`
  signée, `aDepartager` : égalité en tête parmi ceux qui ont croisé). Tests : `tests/bascule.test.js`.
- Étape 12 (extension, écrans faits à la main, par familles ; tests : `tests/etape-12.test.js`) :
  - `jeux/aventuriers-du-rail.js` : cinq boîtes de plus sur la fabrique `boite()` (compteurs « extras », plafonds, piste absente) ;
  - `jeux/kingdomino.js` : fabrique `boite()` pour Kingdomino et Kingdomino Origins (`TERRAINS_ORIGINS`, volcan stérile, feux, `TOTEMS`,
    `TRIBU`, `tribuDe` : chaque homme des cavernes compte ses huit voisines, guerriers par groupes ; modes Découverte, Totem, Tribu) ;
  - `jeux/sushi-go.js` : Sushi Roll (`des: true`, cases fixes `CASES_ROLL`, séries de trois dés, puddings et jetons à la fin) ;
  - `jeux/bascule.js` : la fabrique `bascule()` du marqueur unique entre deux camps (piste en écart ou graduée d'un bout à l'autre,
    victoire immédiate ou non, piste ouverte, `verdict` du marqueur, `variantes`, `departage`, `fins` particulières, `verdicts`, `poser`)
    et les sept jeux `BASCULES` (Paths of Glory, Combat Commander, Imperial Struggle, 1989, 13 Days, Wilderness War, No Retreat!) ;
    `jeux/twilight-struggle.js` en sort aussi. L'écran `ecrans/twilight-struggle.js` les sert tous (classes `usa` et `urss` : côté
    gauche et côté droit de la piste, quel que soit le jeu ; couleurs des camps posées par l'écran).
  - Famille 3, les feuilles à cocher (tests : `tests/feuilles.test.js`) : `jeux/qwinto.js` (trois rangées décalées `RANGEES_QWINTO`,
    cinq colonnes de trois cases et leur pentagone `COLONNES_BONUS`, `motif` d'un nombre refusé, `permis`, case `perdue`, `inscrire`,
    `effacer`, `rater`, fin à deux rangées pleines ou au quatrième lancer raté) et son écran `ecrans/qwinto.js` (préfixe `qw-`) :
    la rangée entière est le bouton, l'endroit touché choisit la case, deux flèches la corrigent, le pavé des sommes de 1 à 18
    n'allume que les nombres qui entrent. Couleurs fixes : `COULEURS_QWINTO` de `jeux/themes.js`.
    `jeux/encore.js` (Encore! : `GRILLE_ENCORE`, sept rangs de quinze cases relus sur la règle de l'éditeur, `ETOILES_ENCORE`,
    `POINTS_COLONNES`, `etat` d'une case : une croix part de la colonne H ou touche une croix, `cocher` rend les `gains`, `prise` haut
    ou bas d'une colonne ou d'une couleur donnée au premier qui la finit dans l'app et qu'on `basculer` à la main, jokers, solo de
    trente lancers) et son écran `ecrans/encore.js` (préfixe `en-`) : la grille et les points des colonnes sont chacun une seule
    surface, l'endroit touché donne la case. Couleurs fixes : `COULEURS_FEUILLE_ENCORE` de `jeux/themes.js`.
    `jeux/next-station-london.js` (Next Station : London, tests : `tests/next-station.test.js` : `PLAN_LONDRES`, dix rangs de dix
    cases relus sur la feuille entière dessinée page 6 de la règle de l'éditeur, 13 quartiers, `SITES`, `DEPARTS`, `TAMISE` ; liaisons
    calculées : la station la plus proche dans chacune des huit directions ; `tracer`, `motif`, `possibles`, `effacer`, `doubler`,
    `objectif`, `decompteLigne`, `decompte` ; l'exemple de la règle, 119 points, sert de test du plan entier) et son écran
    `ecrans/next-station-london.js` (préfixe `ns-`) : le plan est une seule surface, l'endroit touché donne la station ; un crayon
    en main, une station entourée d'où part la prochaine section ; la zone de score jaune se remplit seule. Couleurs fixes :
    `COULEURS_PLAN_LONDRES` de `jeux/themes.js`.
    `jeux/chateaux-de-bourgogne-des.js` (Les Châteaux de Bourgogne : Le Jeu de Dés, tests : `tests/chateaux-de-bourgogne-des.test.js` :
    `DUCHES` (le duché A, sept rangs de cases relus sur la feuille dessinée dans la règle et sur une feuille numérisée ; B, C et D
    restent à ajouter : une entrée de plus suffit), régions et voisinage calculés, `POINTS_REGION`, `PRIMES_COULEUR` ; `tours` : un
    lancer du dé Sablier par manche, d'où la phase de chaque coup, les ventes au double et les primes de couleur ; `choisirDepart`,
    `valeurs`, `motif`, `remplir`, `ouvrier`, `effacer`, `utiliser`, `lancer`, `retirerLancer`, `bonus`, `primes`, `decompte`) et son
    écran `ecrans/chateaux-de-bourgogne-des.js` (préfixe `bd-`) : le duché est une seule surface, l'endroit touché donne la case, le
    pavé des six faces donne le nombre ; colonnes du temps de la table, jetons de bonus, zone de score remplie seule. Couleurs
    fixes : `COULEURS_DUCHE` de `jeux/themes.js`.
    `jeux/welcome-to-the-moon.js` (Welcome to the Moon, tests : `tests/welcome-to-the-moon.test.js`, parcours : `verif/moon.py`) : pas
    d'écran à lui, c'est la feuille à catégories (`pageCategories` et `detailCategories` de `ecrans/gabarits.js`, qui acceptent un
    `module`) avec les lignes de l'aventure choisie au lancement (`AVENTURES_MOON`, `lignesMoon` : huit zones de score écrites en
    lignes de recette), son départage (`departage` : la ligne facteur qui départage et son sens), `sousTitre` et `titre` (l'aventure
    jouée, sous le titre de l'écran et au-dessus du détail). Une option de lancement à plus de quatre choix se range par quatre
    (`.segments-grille`, `css/socle.css`). Un produit peut porter son `indice` (« × valeur »).
    `jeux/three-sisters.js` (Three Sisters, tests : `tests/three-sisters.test.js`, parcours : `verif/three-sisters.py`) : la feuille
    entière, relue sur les dessins de la règle. `PIEDS` (vingt-quatre pieds de maïs et de haricots, `piedsDe(zone)`), `COURGES` (la
    ronde des douze, `lien` : la vivace entre une courge et la suivante, `courgesDe(zone)`), `VIVACES`, `RUCHER`, `FRUITS`, `OUTILS`
    (une case : `rond`, `m` marchandises, `c` compost, `a` actions, `p` points), `MARCHE`, `MANCHES`. Gestes : `planter`, `arroser`,
    `pluie`, `avancer(section, piste)`, `marchandises`, `compost`, `depenser`, `pelle`, `provisions`, `marche`, `rayer`,
    `mancheSuivante` ; `effets(avant, apres)` dit ce qu'un coup a rapporté. Le carnet (`carnet`) garde les actions à jouer : un
    geste raye la plus précise qui lui correspond ; plusieurs plants à la suite dans une zone font une seule action (`semis`).
    Son écran `ecrans/three-sisters.js` (préfixe `sis-`) : cinq volets (jardin zone par zone, vivaces, verger et rucher, remise,
    réserves) ; un plant est un bouton, une piste entière est le bouton qui coche sa case suivante ; sous la feuille, le carnet,
    la manche et les deux réserves. Couleurs fixes : `COULEURS_THREE_SISTERS` de `jeux/themes.js`. Le solo n'y est pas.
    `jeux/fleet-the-dice-game.js` (Fleet : The Dice Game, tests : `tests/fleet-the-dice-game.test.js`, parcours : `verif/fleet-des.py`) :
    la feuille entière, relue sur la photo du bloc de la deuxième édition publiée par l'éditeur. `ESPECES` (points d'un bateau,
    points de la licence de niveau 3), `COLONNE` (les douze cases d'une flotte : `L`, `B`, `?` pour « L ou B »), `PORT` (`P` : une
    pêche pour soi), `QUAI`, `MARCHE`, `BONUS_CRABE`, `PHASES`. Gestes : `cocher(section, piste, option)` (`motif` dit s'il faut un
    choix : `choix` au rond « L ou B », `bonus` à la licence du crabe royal), `hexagone`, `etoileChantier`, `pieces`, `deEnPiece`,
    `marche`, `preferer` (ce que prennent les huîtres à la pêche), `rayer`, `avancer(detail, ids)` : la phase suivante, qui paie
    les revenus de tous ou fait pêcher tous les bateaux. `etat` donne licences, bateaux lancés et pleins, poissons, revenus.
    Ne pas nommer une méthode `options` : ce nom est celui des options de lancement d'une partie (`optionsDuJeu`).
    Son écran `ecrans/fleet-the-dice-game.js` reprend les cases, les pistes, les réserves et le carnet de Three Sisters (classes
    `sis-`, variables `--sis-*` reposées sous `.jeu-fleet-des`) et ajoute les siennes (préfixe `fl-`) : quatre volets (flottes,
    port, quai, réserves). Couleurs fixes : `COULEURS_FLEET` de `jeux/themes.js`. Le solo n'y est pas.
    `jeux/fliptown.js` (Fliptown, tests : `tests/fliptown.test.js`, parcours : `verif/fliptown.py`) : le plateau entier, relu sur
    les photos du plateau imprimé (le livret « Not Final » donne + 3 et + 6 aux armes, le plateau + 2 et + 4 : le plateau fait
    foi). `PISTE` (treize arrêts), `CIBLES` (quatre rangs de trois), `MINE` (quatorze salles ; `acces` : salle du dessus et cartes
    du passage ; `compte` : ce que comptent les étoiles d'argent d'une salle du fond), `VILLE` (treize bâtiments et leur `prime`
    de première visite), `CIMETIERE` (douze récompenses entre tombes voisines), `MAINS`, `PEINES`. Une récompense s'écrit
    `{ etoiles, dollars, or, avis, gracie, batee, marteau, bonus }` (`gracie` : avis barrés ; `bonus` : une action dans une
    région, notée au carnet et rayée par le geste suivant dans cette région). Gestes : `arret`, `braquer(carte, reussi)`,
    `descendre`, `visiter(batiment, choix)` (`motifVisite` dit pourquoi une visite est refusée), `fouiller`, `banquePaie`,
    `prime`, `poser` et `reprendre` (cartes de poker), `ajuster`, `rayer`. Manches : `avancer(detail, ids)` finit les tours (la
    main lue par `mainDe` est payée, puis batées et marteaux ; 0 ou 1 avis : libre d'office) ou passe à la manche suivante ;
    shérif : `soudoyer`, `reveler(detail, carte)` (une carte pour la table), `juger(choix)`, `verdict`.
    Son écran `ecrans/fliptown.js` (préfixe `ft-`, classes `sis-` reposées sous `.jeu-fliptown`) : six volets (piste, Badlands,
    mine, ville, tombes, réserves) ; le bouton de la manche pose la carte de poker du tour, finit la manche, appelle le shérif.
    Les formes des couleurs de cartes viennent de `ecrans/bridge.js` (`FORMES`). Couleurs fixes : `COULEURS_FLIPTOWN` de
    `jeux/themes.js`. Ni personnages, ni cartes Prime, ni cowbots.
    `jeux/paper-dungeons.js` (Paper Dungeons, tests : `tests/paper-dungeons.test.js`, parcours : `verif/paper-dungeons.py`) : la
    feuille entière et toutes les cartes, relues sur les photos de whatsericplaying.com. `SALLES` (42 salles : `sbire` et `niveau`,
    ou `piege` ; `gemme`, `potions`, `bonus`), `MURS` et `EAUX` (« b:C4 » : sous C4 ; « d:D2 » : à droite de D2), `DONJONS` (salles
    des monstres 1, 2, 3 et sept pans de mur), `MONSTRES`, `POUVOIRS`, `OBJECTIFS` (`paliers`, `mesure`), `MISSIONS` (`faite`),
    `PISTE_GEMMES`, `PISTE_SBIRES`, `PENALITES`. `passage(donjon, a, b)` dit s'il y a un mur ou une rivière entre deux salles (les
    arches relient A2 à F2 et A4 à F4). `faits` rassemble ce que mesurent objectifs et missions. Gestes : `entrer` (`motifPas`),
    `monter`, `fabriquer`, `brasser`, `tuer`, `blesser`, `soigner`, `rayer`, `ajuster` ; cartes : `choisirDonjon`, `choisirMonstre`,
    `choisirMission`, `choisirPouvoir`, `choisirObjectif`. Manches : `cranes(detail, ids, n)`, puis `avancer(detail, ids)` mène le
    combat des manches 3, 6 et 8 (phase 1) ou passe à la suivante. Toute écriture passe par `avec`, qui date de la manche les
    missions remplies ; `pointsMission` compare ces dates (4 aux premiers ; en solo, selon la manche).
    Son écran `ecrans/paper-dungeons.js` (préfixe `pd-`, classes `sis-` reposées sous `.jeu-paper-dungeons`) : quatre volets (donjon,
    équipe, vie, cartes) ; le plan est une grille de boutons sous un calque SVG (murs, rivières, route) ; une puce du carnet ouvre
    la feuille qui joue ou raye l'action. Couleurs fixes : `COULEURS_DONJON` de `jeux/themes.js`. Pas de mode campagne.
    `jeux/twilight-inscription.js` (Twilight Inscription, tests : `tests/twilight-inscription.test.js`, parcours :
    `verif/twilight-inscription.py`) : le décompte des quatre feuilles et la table, pas les 32 feuilles (toutes différentes). Valeurs
    imprimées communes : `PISTE_POPULATION`, `INDUSTRIE`, `UNITES`, `MECATOL` et `MECATOL_IA`, `PISTE_IA` ; `OBJECTIFS` (trois cartes
    par feuille : 5/3, 7/4, 9/5) ; `PLAFONDS`. Gestes d'un joueur : `compter`, `cercle`, `relique`, `atteindre`, `ajuster` (par feuille).
    Table : `choisirObjectif`, `conquerir(detail, qui, avecAvant, nb)` et `placeMecatol` (à la même étape, tous prennent la case la
    plus haute), `frontieres` (paires de voisins : le joueur suivant est à gauche ; à un ou deux, « ia » ferme le tour, `changerCote`),
    `noterForce`, `noterForceIA`, `noterIssue`, `guerre`, `guerresDe`, `prochaineGuerre`. `niveau` : titre ou défaite contre l'IA ;
    battu, personne ne gagne (`vainqueurs` vide : la page de fin écrit « Défaite » et la fête ne part pas, pour tout jeu).
    Son écran `ecrans/twilight-inscription.js` (préfixe `in-`, classes `sis-` reposées sous `.jeu-twilight-inscription`, fond sombre) :
    quatre volets, un par feuille, avec leur sous-total ; le bouton de guerre demande une à une les forces qui manquent. Couleurs
    fixes : `COULEURS_INSCRIPTION` de `jeux/themes.js`.
    `jeux/fute-commun.js` : le cadre des deux suites de Très Futé ! (fabrique `feuilleFutee(regles)`) : manches et leur prime,
    pistes d'actions (un rond par action gagnée, le dernier donne une prime), primes en chaîne, « ? » à placer (`primes` de la
    feuille : la marque suivante dans la zone l'honore, sinon un « ? » noir), renards (zone la plus faible, jamais moins que 0),
    égalité à la meilleure zone. Chaque jeu apporte `zonesDe`, `primes`, `marquer`, `retirer`, `points`. Très Futé ! garde son module.
    `jeux/vraiment-tres-fute.js` (Vraiment Très Futé !, tests : `tests/vraiment-tres-fute.test.js`) : argent (quatre rangs, primes
    de colonne), jaune (`GRILLE_JAUNE` : dix nombres, 0 rien, 1 entouré, 2 barré ; primes aux cercles, points aux croix), bleu
    (sommes qui ne remontent pas), vert (`FOIS_VERT`, `etoilesVertes` : la première case de la paire moins la seconde), rose
    (`SEUILS_ROSES`). Pistes de six ronds : relances, retours, dés en plus.
    `jeux/clever-cubed.js` (Clever Cubed, tests : `tests/clever-cubed.test.js`) : jaune (trois rangs, `GRISES_JAUNES`, primes entre
    deux rangs), turquoise (`TEINTES_TURQUOISE` : les cases teintées commandent les primes), bleu (`{ gauche, droite }` autour du 7,
    `suiteBleue`, `bleuPermis`), brun (`CASES_BRUNES`, toujours à droite de la dernière croix, primes entre deux cases), rose
    (`{ de, mode }` : « prime », la moitié et la prime ; « points », le dé fois l'étoile ; `ecritRose`). Pistes de sept ronds :
    relances, jokers (`JOKERS`), dés en plus.
    Leurs écrans `ecrans/vraiment-tres-fute.js` (préfixe `vf-`) et `ecrans/clever-cubed.js` (préfixe `cc-`) passent par
    `ecrans/fute-commun.js` (`pageFeuilleFutee`, `detailFeuilleFutee` ; préfixe `fu-`), sur les classes `tf-` de Très Futé ! :
    l'écran porte `jeu-tf jeu-fu` et sa propre classe (`jeu-vf`, `jeu-cc`). Un jeu donne `corps(o)` (ses zones) et `bandeau(o)` (ce
    que le bandeau du bas propose pour la rangée choisie ; `haut: true` : deux étages). Couleurs des zones : `COULEURS_FUTE` de
    `jeux/themes.js`. Parcours des deux : `verif/fute.py` (arguments `vraiment`, `cubed`), avec un simulateur écrit à part.
  - Famille 4, les portefeuilles (tests : `tests/portefeuille.test.js` pour le socle, `tests/portefeuilles.test.js` pour les dix jeux) :
    `jeux/portefeuille.js` est la fabrique `portefeuille(regles)` des jeux où la fortune est faite de parts multipliées par une
    valeur commune à la table, saisie une seule fois (`cours`, `facteur`), plus des lignes propres à chacun : parts au pavé
    (`sortes` pondérées : action fractionnée), obligations en jetons uniques par titre, lignes en nombre (`fois`) ou en jetons
    (`unique`), `majorite`, `departage` par une ligne, par les crédits ou par une question, titres choisis par une option de
    lancement (`variantes`). Les écritures (`fixerCours`, `fixerLigne`, `fixerParts`, `basculer`) rendent un nouveau détail.
    `jeux/portefeuilles.js` décrit les dix jeux (`PORTEFEUILLES` : 1830, 1846, Shikoku 1889, 1862, 18Chesapeake, Imperial et
    Imperial 2030, Skymines, Stockpile, Chicago 1875, Panamax), avec les textes de l'écran (`textes`) et sa mise en grille
    (`colonnes`, `colonnesTable`, `colonnesLignes`, `filtre` : un portefeuille ne montre que les titres cotés ou détenus).
    Un seul écran, `ecrans/portefeuille.js` (`pageComptagePortefeuille(module)`, `detailPortefeuille(module)` ; préfixe `pf-`) :
    l'onglet de la table puis un onglet par joueur (rangée qui défile, pastille seule à partir de cinq joueurs), des tuiles
    qu'on touche (`data-cle` : `cours:prr`, `ligne:argent`, `parts:<sorte>:<titre>`, `titre:<nation>`), le pavé ou les jetons
    de la tuile choisie. Parcours : `verif/portefeuille.py` (arguments `1830`, `imperial`, `stockpile`, `panamax`, `1862`, `autres`).
  - Famille 5, les valeurs communes (tests : `tests/valeurs-communes.test.js`, et la fin de `tests/portefeuille.test.js` pour les
    réglages du socle) : `jeux/valeurs-communes.js` décrit sur le même socle et le même écran les jeux où ce que chacun possède
    est multiplié par une valeur commune à la table (`VALEURS_COMMUNES` : Reef Encounter, Arkadia, Dogs of War, Merchants Cove,
    Les Basses Terres, Botswana, Rialto). Réglages ajoutés au socle pour eux : `cours.min` (négatif : le pavé de la table reçoit la touche +/−),
    `cours.somme` (les cinq couleurs de Reef Encounter font 15), un titre de `signe: -1` (le repaire de Merchants Cove), une
    ligne `par: 2` (1 point par 2 pièces ; `arrondi: 'haut'`), une sorte de parts réservée à des `titres` et de poids négatif
    (les jetons de brèche des Basses Terres), une ligne `appui: 2` (la carte Soutien de Dogs of War : ses jetons sont les
    titres, un seul par joueur), le départage `par: 'unites'` et sa suite `puis` (une question). Une grille de tuiles sans
    ligne de règle porte `pf-sans-regle` (tuiles moins hautes). `regles.main` nomme ce qu'un joueur saisit (« Figurines de
    Camille », « Il manque les figurines de Camille »). Botswana se joue manche par manche : `portefeuilleParManches(regles)`
    (en bas de `jeux/portefeuille.js`) garde une feuille par manche (`{ manches: [{ cours, mains }] }`, `feuille` : le
    portefeuille d'une manche, `ecrire`, `ouvrir`, `jouees`, `totalManche`, `enTete`) ; l'écran lui ajoute le bandeau
    `pf-manche` (flèches vers les manches jouées, « Finir ici » avant le nombre prévu, « Une de plus » après), le bouton
    « Manche suivante », et propose une manche de plus en cas d'égalité en tête. Rialto classe au lieu de multiplier :
    `rangs: { ligne: 'doge' }` (`places(partie, titre)` : le plus de parts, puis le mieux placé sur la piste ; le premier
    prend la valeur commune, chaque suivant la moitié du précédent ; `gain` remplace alors `valeur` dans les totaux), une
    ligne `ordre: true` (les places « 1er », « 2e »... d'une piste : une par joueur, un joueur par place), le départage
    `par: 'ordre'`, et `virtuel` (à deux, un joueur virtuel a son onglet `pf-virtuel` après les joueurs, sa place et ses
    parts, sans rien marquer ; `rivaux(partie)` le compte). Parcours : `verif/valeurs-communes.py` (arguments `dogs`,
    `reef`, `arkadia`, `cove`, `terres`, `botswana`, `rialto`, `petits` ; il reprend les aides de `verif/portefeuille.py` ;
    tout rejouer prend environ quatre minutes).
  - Famille 6, les partages (tests : `tests/partages.test.js`, et la fin de `tests/portefeuille.test.js` pour les réglages
    du socle) : `jeux/partages.js` décrit sur le socle et l'écran des portefeuilles les deux jeux où la valeur d'un titre
    se partage par une règle à elle (`PARTAGES` : Wyatt Earp, Startups). Le socle a appris pour eux : `partage(valeur,
    [{ id, unites }])` qui rend `{ gains, reste }` (`bilan(partie, idTitre)` le donne, `gain` y lit la part d'un joueur ;
    la tuile d'un joueur montre sa part, celle de la table dit ce qui reste par `textes.surTable`) ; `cours.fixe` (pas de
    valeur commune à saisir : l'écran n'a pas d'onglet de table) ; une ligne `exige: true` (`sansLigne(partie)`) ; le
    départage `par: 'calcul'` (`critere(partie, id, jeu)`), avec la question en suite ; et, par manches, `seuil` (la
    partie finit après une manche où un total l'atteint : `prevues(partie)` rend alors null, `atteint(partie)` le dit)
    et `duel` (la question qui tranche l'égalité finale, sa réponse dans `detail.departage`). Parcours :
    `verif/partages.py` (arguments `earp`, `startups`, `petits` ; il reprend les aides de `verif/valeurs-communes.py` ;
    tout rejouer prend environ trois minutes). Après une retouche de `ecrans/portefeuille.js`, rejouer aussi
    `verif/portefeuille.py` et `verif/valeurs-communes.py`.
  - Famille 7, trois formes singulières (tests : `tests/singuliers.test.js`, et la fin de `tests/portefeuille.test.js`
    pour les réglages du socle) : `jeux/singuliers.js` décrit sur le socle et l'écran des portefeuilles QE, Cléopâtre et
    la Société des Architectes et New Angeles. Réglages ajoutés au socle (son en-tête les décrit) : un titre `si(n)`
    qui n'existe qu'à certaines tablées (le détail garde `tablee`, donné par `depart(options, n)`), une ligne à
    `bareme` (tableau, ou fonction de la tablée), une ligne `muet` (saisie sans points ; `ecrit`, `clair` et `aide`
    pour un très grand nombre), un jeton `seul` (et `unique` : un joueur par jeton ; `chez` : ce qu'un jeton pris
    écrit), `cours.exige`, `sortes: []`, et cinq crochets : `bonus` (primes calculées), `hors` (joueurs éliminés :
    derniers, jamais vainqueurs), `gagnants` (vainqueurs désignés par la règle, plusieurs ou aucun), `sort` (une
    phrase sous les tuiles d'un joueur et dans le détail), `controle` (un message qui retient la fin) ; `fin`
    (`plusieurs`, `phrase`) règle ce que la page de fin écrit. Le pavé accepte plus de cinq chiffres quand le maximum
    d'une ligne en compte davantage (`appuyer(saisie, touche, chiffresMax)` de `socle/pave.js`), et
    `rangAffiche` (`socle/classement.js`) n'écrit pas « 1er » quand tous perdent à égalité. Parcours :
    `verif/singuliers.py` (arguments `qe`, `cleopatre`, `angeles`, `petits` ; il reprend les aides de
    `verif/valeurs-communes.py` ; tout rejouer prend environ quatre minutes).
  - Famille 7, série COIN (tests : `tests/coin.test.js`) : Fire in the Lake et Liberty or Death sont dans le même
    `jeux/singuliers.js`, bâtis par `jeuCoin(regles)` : les valeurs lues sur le plateau sont les titres de l'onglet de la
    table (toutes exigées), chaque joueur prend sa ou ses factions en jetons (une ligne `muet`, `unique`, `exige`, sans
    `seul`), `margesFire` et `margesLiberty` calculent la marge de chaque faction, `bonus` donne au joueur la plus
    faible des siennes, `gagnants` rend une liste vide quand une faction sans joueur l'emporte, `hors` classe derniers
    les Français sans traité. Réglages ajoutés au socle : un titre peut porter `max` (`maxCours`) et `ecrit(v)` (« Oui »,
    « Non ») ; le crochet `tableau(partie, jeu)` rend les lignes que l'onglet de la table écrit sous ses tuiles et que le
    détail reprend (`ligneDeTableau` de `ecrans/portefeuille.js`, classe `pf-marge`). Parcours : `verif/coin.py`
    (arguments `fire`, `liberty`, `petits` ; il reprend les aides de `verif/singuliers.py` ; tout rejouer prend environ
    quatre minutes).
  - Famille 7, Colosseum (tests : `tests/colosseum.test.js`) : décrit dans `jeux/baremes.js` pour le socle des manches à
    barème. Le total d'un joueur est sa meilleure manche (`cumul: 'max'` du socle des donnes, `libelleTotal` pour le bas
    du détail) ; un nombre au pavé (le programme) et sept jetons à toucher, chacun avec son maximum (`fois` et
    `tropDeFois` d'une carte, lus par `foisDe` : à 1, la carte s'allume et se reprend d'un second toucher). Les podiums
    sont donnés par l'app : `derouleColosseum(partie)` déroule la partie tour après tour sans passer par le module
    (qui s'en sert pour compter : un appel à `totaux` depuis `main`, `si`, `controle` ou `court` tournerait en rond) ;
    à égalité, une coche chez les ex æquo à la manche suivante. Parcours : `verif/colosseum.py` (arguments `partie`,
    `petits` ; il reprend les aides de `verif/baremes.py` ; trois minutes).
  - Famille 7, 1960 : Kennedy contre Nixon (tests : `tests/1960.test.js`) : `jeux/1960.js` (`ETATS` : code, nom, grands
    électeurs et case de la carte en carreaux ; `attribuer`, `resteA`, `voix`, `aTrancher`, `issue`) et son écran
    `ecrans/1960.js` (préfixe `kn-`) : les deux candidats et « Personne » servent de crayons, on touche les États sur la
    carte, la barre montre la course à 269. Les camps des joueurs viennent de `deuxCamps(gauche, droite)`, sorti de
    `jeux/bascule.js`. Parcours : `verif/1960.py` (arguments `partie`, `egalite`, `petits` ; une minute ; il reprend les
    aides de `verif/lot-d.py`).
- Étape 13 (revue d'ensemble) : `socle/entete.js` (`motifCache`, tests : `tests/entete.test.js`) et `ecrans/entete.js`
  (`ajusterEntete`, appelé par `app.js` après chaque page) : un titre trop long pour sa ligne en prend deux (classe
  `deux-lignes`), le motif de l'en-tête s'efface là où le titre vient (`--motif-cache`). `verif/revue.py` ouvre tous les jeux
  du catalogue, à la plus grande et à la plus petite tablée, aux trois tailles, et relève ce qui déborde (huit minutes ;
  `python3 verif/revue.py 320x568 skyjo` pour un jeu, avec capture).
  - Famille 6, les manches à barème (tests : `tests/bareme.test.js` pour le socle, `tests/baremes.test.js` pour les jeux) :
    `jeux/bareme.js` est la fabrique `jeuABareme(regle)`, posée sur le socle des donnes (`jeux/donnes.js`) : une manche est
    `{ table: { cle: valeur }, mains: { p1: { cle: valeur } } }` et chaque jeu décrit ses champs (son en-tête les détaille) :
    `jetons` (un choix ; `colonnes`), `puces` (un nombre, une puce par nombre, avec une note dessous ; `ruban` : une seule
    rangée qui défile), `cartes` (des cartes ou des dés à toucher, en rangs ; `fois`, `total`, `rien`, `facultatif`), `pave`
    (un nombre tapé), `coche`, `pas` (pas à pas), `faces` (les cartes choisies dans un autre champ, rangées dans l'ordre où
    on les a touchées, chacune à l'endroit ou retournée : Tussie Mussie). La tablée prend des jetons, des puces, une coche ou un pas à pas (pas de
    cartes ni de pavé). Un champ peut ne se
    montrer que sous condition (`si`) : ce qu'il portait s'efface quand il se cache. `main(main, contexte)` rend les points
    et le calcul en toutes lettres d'un joueur ; `compter(donne, partie, contexte)` le remplace quand les joueurs dépendent
    les uns des autres (l'aperçu attend alors une manche complète et qui tient debout) ; `controle` refuse une manche qui ne
    tient pas debout ; `court` la résume ; `final` et `libelleFinal` comptent à la fin seulement (pénalités de When I Dream).
    Des cartes disent quand le compte y est (`assez`), et `manque` reçoit ce qui est déjà posé.
    Écritures pures : `poser`, `toucher`, `retirer`, `retourner` ; lectures : `champsDe`, `tousLesChamps`, `tableDe`, `complete`,
    `apercu` (les points d'un joueur dès que sa main est complète). `jeux/baremes.js` décrit les jeux (`BAREMES` :
    L.A.M.A., Gang of Four, Stick 'Em, Tumblin' Dice, Crescendo, puis Nokosu Dice, Haggis, When I Dream et Blueprints
    depuis la séance 71, Tussie Mussie depuis la séance 72). Haggis remplace `finie` après coup : à égalité en tête, le seuil ne suffit pas. Un seul écran,
    `ecrans/bareme.js`
    (`pageComptageBareme(module)`, `detailBareme(module)` ; préfixe `bm-`, classes `jeu-bareme` et `jeu-<id>`), dans la
    lignée du lot F : tête de joueurs à toucher, manche entre deux flèches, champs du joueur choisi (bâtis une fois, puis
    cachés ou montrés), cartouche du calcul, pavé seulement si le jeu a un champ `pave`. Un champ `avance: true` fait passer
    au joueur suivant qui reste à saisir. Pour ce socle, `jeux/donnes.js` accepte `sens: 'bas'` (le plus petit total gagne)
    et un `nbManches` qui est une fonction de la partie (`manches(partie)` le lit : la prolongation de Tumblin' Dice) ;
    l'atelier de `ecrans/lot-e-commun.js` relit ce nombre à chaque fois (`atelier.fixe`) et `teteDeJoueurs` (lot F) prend
    `bas`. Parcours : `verif/baremes.py` (arguments `lama`, `gang`, `stick`, `tumblin`, `crescendo`, `nokosu`, `haggis`,
    `reve`, `plans`, `petits`, `petits2` ; il reprend les aides de `verif/lot-f.py` ; tout rejouer prend environ dix minutes,
    en deux fois ; son contrôle refuse aussi une légende coupée ; après une retouche de `lot-e-commun.js` ou
    de `lot-f-commun.js`, rejouer aussi `verif/lot-e.py` et `verif/lot-f.py`).
- Lot C : `jeux/non-merci.js` (suites, jetons selon la tablée, 24 cartes en jeu), `jeux/coloretto.js` (deux barèmes, `decompte` essaie tous les
  placements des jokers), `jeux/scout.js` (une manche par joueur, main du joueur qui a clos), `jeux/phase-10.js` (dix phases, cartes restées
  en main, classement par phases puis par points), `jeux/les-cites-perdues.js` (score d'une expédition, 5 ou 6 expéditions, trois manches).
- `jeux/index.js` : quel module pour quel jeu (`moduleDuJeu`, `departDuJeu` : module et détail de départ), quel module pour une partie
  enregistrée (`moduleDe`), `blocage`, `rappelDuJeu`.
- `jeux/themes.js` : thème de chaque jeu sur mesure (palette, police de titre, scène de la fête de fin de partie, couleurs du sceau de Château Combo) ;
  polices de titre (`POLICES`) ; `themeDuJeu` : thème sur mesure, sinon thème de la fiche du catalogue, sinon `themeProvisoire`.
- `jeux/motifs.js` : motifs d'en-tête (petit dessin au trait en haut à droite de l'écran d'un jeu, teinté d'une couleur du thème).
- `jeux/index.js` porte aussi `refusTablee` (bornes de joueurs) et `parEquipes`.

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
  - `chateau-combo` : `{ grilles: { p1: [neuf cases] }, cles: { p1: 2 }, or: { p1: 3 } }` (l'or seulement pour un départage) ;
  - `skull-king` : `{ manches: [{ paris: { p1: 2 }, plis: { p1: 2 }, bonus: { p1: { c14: 1, pirate: 1 } } }] }` ; `wizard` : pareil, sans `bonus` ;
  - `le-renard-des-bois` : `{ seuil: 21, manches: [{ plis: 8, sept: { cloche: 'p1', cle: 'p2', lune: null } }] }` (`plis` : ceux du premier joueur) ;
  - `cat-in-the-box` : `{ manches: [{ paris: { p1: 2 }, plis: { p1: 2 }, groupes: { p1: 4 }, paradoxe: 'p2' }] }` ;
    dans ces quatre jeux, la dernière manche est celle en cours ;
  - `non-merci` : `{ cartes: { p1: [12, 13, 14] }, jetons: { p1: 9 } }` (une carte n'est qu'à un joueur) ;
  - `coloretto` : `{ bareme: 'classique' | 'gris', cartes: { p1: { orange: 5, bleu: 1, jokers: 2, plus2: 2 } } }` (un champ jamais saisi vaut zéro) ;
  - `scout` : `{ manches: [{ gagnees: { p1: 6 }, jetons: { p1: 2 }, main: { p1: 0 }, clos: 'p1' }] }` ;
  - `phase-10` : `{ manches: [{ reussies: { p1: true }, mains: { p2: { petites: 2, grandes: 0, passer: 0, joker: 1 } } }] }` ;
  - `les-cites-perdues` : `{ expeditions: 5 | 6, manches: [{ p1: { jaune: { paris: 1, cartes: [4, 6, 7] } }, p2: { … } }] }` ;
    dans ces trois derniers jeux, la dernière manche est celle en cours tant que la partie n'est pas terminée ;
  - `manches` : `{ regle, manches: [{ scores: { p1: 12 } }] }` (la dernière manche est celle en cours) ;
  - `piste` : `{ regle, ajouts: [{ p: 'p1', n: 8 }], final: { idLigne: { p1: 3 } }, phase?: 'final' }` ;
  - `twilight-struggle` : `{ camps?: { usa: 'p1', urss: 'p2' }, coups: [{ c: 'urss', n: 3 }], fin?: { type: 'marqueur' | 'europe' | 'defcon', camp? } }`
    (position du marqueur positive côté USA ; scores : la position vue du camp de chacun) ; les sept autres bascules gardent la même
    forme sous les noms de leurs camps, avec leurs réglages (`scenario` de Paths of Glory, `annee` de Wilderness War) et leurs fins
    (`{ type: 'marqueur', variante? }`, `'departage'`, `'victoire'`, ou une fin propre au jeu : `reddition`, `nucleaire`, `decompte`…) ;
  - `kingdomino-origins` : comme `kingdomino`, plus `{ mode: 'decouverte' | 'totem' | 'tribu', ressources: { p1: 4 }, totems: { silex: 'p1' } }` ;
    une case porte, après la lettre du terrain, un nombre de feux, `r` (ressource en bois) ou la lettre d'un homme des cavernes ;
  - `sushi-roll` : comme `sushi-go`, sans menu ; cases `ravioli`, `pudding` et `jetons` (ceux de la dernière manche comptent) ;
  - `rajas-of-the-ganges` : `{ marqueurs: { p1: { croise: true, ecart: 4 } }, premier?: 'p1' }` (score : l'écart, négatif si pas croisés) ;
  - `seuil` : `{ regle, points: { p1: 7 } }` ; `categories` : `{ regle, cases: { idLigne: { p1: 38 } } }` ; `commun` : `{ regle, score: 21 }`.
  `regle` est la fiche du jeu au jour de la partie (`seuil`, `nbManches`, `lignes`, `max`, `paliers`).
  Une partie garde le module avec lequel elle a été jouée : les parties de Skyjo saisies au compteur d'essai restent lues par `total`.

Changer la forme de ces données : augmenter `SCHEMA`, ajouter la migration dans `sauvegarde.js`, et la tester.

## Tests

`npm test` (Node 22, aucun paquet à installer) : tri et recherche, classement et pavé, dates et thèmes,
dépôt et sauvegarde, statistiques, gabarit, tirages (équité, équipes), minuteur, liste des fichiers hors ligne,
règles de Skyjo et de Château Combo (`tests/jeux.test.js`), règles des quatre jeux du lot A, options de lancement et couleurs fixes de leurs écrans (`tests/lot-a.test.js`), règles des cinq jeux du lot C, options de lancement et couleurs fixes de leurs écrans (`tests/lot-c.test.js`), règles des sept fiches du lot D, options de lancement et couleurs fixes de leurs écrans (`tests/lot-d.test.js`), règles des cinq fiches du lot B, feuille de Très Futé, option de lancement et couleurs fixes de leurs écrans (`tests/lot-b.test.js`), règles des quatre fiches du lot E (les exemples des maquettes rejoués), textes de la marque, équipes exigées, options de lancement et couleurs fixes de leurs écrans (`tests/lot-e.test.js`), règles du Rummikub, du Mille Bornes, de Sushi Go! et de Sushi Go Party!, menus, tablées et couleurs fixes de leurs écrans (`tests/lot-f.test.js`), les cinq gabarits, la fiche de règle et le contrôle du catalogue (`tests/gabarits-etape6.test.js`), lisibilité des thèmes (`tests/jeux-themes.test.js`), fête de fin de partie (`tests/fete.test.js`), thème calculé, motifs, bornes de joueurs, équipes
et contrôle de chaque fiche du catalogue (`tests/fiches.test.js`).

## Vérifications dans un navigateur

`verif/parcours.py` joue le parcours complet (joueurs, lancement, saisie, reprise, fin, correction, équipes, coopératif,
abandon, historique, fiche, archivage, export puis import, favori, image) ; `verif/extras.py` vérifie le mode clair,
un petit écran, le hors-ligne, la mise à jour et la reprise des favoris de l'étape 2. `verif/outils.py` joue les quatre outils
(dés, pièce, minuteur, tirages, partie lancée après un tirage, sons coupés, mode clair, petit écran, animations réduites, hors ligne).
`verif/jeux.py` joue une partie complète de Skyjo et de Château Combo (doublement, correction, reprise, fin à 100, égalité départagée à l'or,
menu, rappel, abandon, huit joueurs, petit écran). `verif/fete.py` joue la fête de fin de partie (les trois scènes, durée mesurée, pas de fête depuis l'historique ni après une correction,
animations réduites, petit écran), vérifie que les trois enregistrements se chargent et mesure leur niveau et leur durée. `verif/etape-12.py` joue les écrans sur mesure de l'étape 12 (cinq boîtes des Aventuriers du Rail : `londres`, `newyork`, `monde`, `allemagne`, `marklin` ; Kingdomino Origins : `origins` ; Sushi Roll : `roll` ; les sept bascules : `bascules` ; Qwinto : `qwinto`, Encore! : `encore`, Next Station : London : `station`, `bourgogne`, règles dans `tests/feuilles.test.js` ; règles dans `tests/etape-12.test.js` ; il reprend les aides de `lot-d.py`, `lot-f.py` et `finitions.py`). `verif/moon.py` joue Welcome to the Moon (huit aventures au lancement, La Colonie à trois : produits, majorité, pénalités ; reprise après rechargement, détail, aventure reproposée, Le Décollage départagé aux fusées finales, Le Dôme à six sur petit écran ; il reprend les aides de `verif/gabarits.py`). `verif/finitions.py` joue les finitions de l'étape 8 (arguments : `geste`, `defauts`, `twilight`, `rajas`, `photo`) : geste « retour » simulé par des événements tactiles (accueil, page d'un jeu, partie en cours, feuille ouverte, bande à glisser), fête arrêtée à l'ouverture du détail, numéro de manche en police commune, onglets de Château Combo à cinq, aucun tiret long à l'écran ; une partie complète de Twilight Struggle (tablée refusée à trois, coups, échange des camps, « Annuler », reprise après rechargement, feuille de fin, DEFCON, correction au marqueur, victoire à 20) et de Rajas of the Ganges (croisés ou non, écart manquant, pas croisés à 0 refusé, égalité en tête et premier à croiser, fin avant que personne ait croisé), petit écran avec encoche ; photo cadrée à la main (photo d'essai en trois bandes de couleur : carré du centre par défaut, glisser, réglette, deux doigts simulés, « Annuler » et Échap, image d'une boîte par l'appui long sur sa tuile, geste « retour » muet sur la fenêtre, petit écran). `tests/tirets.test.js` interdit le tiret long dans tous les fichiers de texte du dépôt ; `tests/geste.test.js` couvre la logique du geste. `verif/gabarits.py` joue une partie complète sur chacun des cinq compteurs génériques (reprise après rechargement, détail, correction, seuil modifié, six joueurs sur petit écran). `verif/themes.py` ouvre les cinq jeux d'essai dans leur thème (police chargée, motif), joue les cinq scènes de fête de l'étape 6 et le changement du nombre de manches, sur un catalogue retouché à la volée. `verif/ouvertures.py` ouvre chaque jeu dont la fiche est faite (champ `source`) avec une tablée permise et contrôle que rien ne déborde (une capture par jeu). `verif/tuiles.py` contrôle les dessins de tuile sur l'accueil (posés au fil du défilement, plein cadre, bandeau opaque) et sur la page d'un jeu. `verif/lot-a.py` joue une partie complète de chacun des quatre jeux du lot A (avec un nom de jeu en argument, un seul : `skull`, `wizard`, `renard`, `cat`) : totaux recalculés à part, total des plis refusé s'il ne tombe pas juste, bonus comptés et perdus, manche passée corrigée, reprise après rechargement, fin, détail, correction, tablées extrêmes sur petit écran. `verif/lot-c.py` joue une partie complète de chacun des cinq jeux du lot C (avec un nom de jeu en argument, un seul : `nonmerci`, `coloretto`, `scout`, `phase10`, `cites`) : totaux recalculés à part, contrôles refusés (cartes, jetons, jokers), reprise après rechargement, fin, détail, correction, options de lancement, encoche d'iPhone simulée, tablées extrêmes sur petit écran. `verif/lot-d.py` joue une partie complète de chacun des cinq écrans du lot D (avec un nom de jeu en argument, un seul : `wonders`, `kingdomino`, `aventuriers`, `citadelles`, `dominion`) : totaux recalculés à part, royaume peint à la souris et au doigt, contrôles refusés (piles, billets, quartiers), départages, reprise après rechargement, fin, détail, correction, options de lancement, les trois boîtes des Aventuriers du Rail, encoche d'iPhone simulée, tablées extrêmes sur petit écran. `verif/lot-b.py` joue une partie complète de chacun des quatre écrans du lot B (avec un nom de jeu en argument, un seul : `king`, `yams`, `qwixx`, `fute`) : totaux recalculés à part (pour Très Futé, par un petit simulateur de la feuille écrit dans le parcours, qui enchaîne les primes de son côté), bornes et appui long de King of Tokyo, dernier debout à King of New York, jetons proposés au Yam's et variante Plus et Moins, ordre des croix, cadenas et rang fermé à Qwixx, primes à placer, violet qui monte, pistes et manches de Très Futé, « Annuler », reprise après rechargement, fin, détail, correction, encoche d'iPhone simulée, tablées extrêmes sur petit écran. `verif/fiches.py` n'est pas une vérification : c'est l'outil qui fusionne des fiches dans le catalogue. Ils ne font pas partie de l'app. `verif/lot-e.py` joue une partie complète de chacun des cinq écrans du lot E (avec un nom de jeu en argument, un seul : `tichu`, `belote`, `coinche`, `bridge`, `tarot`) : points recalculés à part dans le parcours, exemples des maquettes, tablée refusée sans équipes, retour sur une donne passée (flèches, feuille de marque), reprise après rechargement, fin au seuil et avant le seuil (fenêtres), fête, détail, correction, options de lancement, Tarot à trois, quatre et cinq (demi-point, joueur appelé, preneur seul), encoche d'iPhone simulée, petit écran. `verif/lot-f.py` fait de même pour les quatre écrans du lot F (`rummikub`, `mille-bornes`, `sushi-go`, `party`) : manches des maquettes, limites du jeu (huit tuiles d'une valeur, deux jokers, une seule carte de chaque botte, deux cartes de 200 bornes), tablées refusées, équipes au Mille Bornes, trois manches et desserts de Sushi Go!, menu de Sushi Go Party! (menus de la règle, menu composé, « Changer le menu », cartes interdites à deux et à huit), reprise après rechargement, fin de partie, fête, détail, correction, petit écran. Il reprend les gestes de `verif/lot-e.py`.

## Planche d'ensemble (retirée du site)

La planche d'ensemble (`planche.html` et `atelier/planche-ensemble.js` : les 300 tuiles, leurs couleurs, leur scène de fête et leur fiche) a
servi à contrôler les étapes 6 et 7. Yanis a choisi le 13 décembre 2026 de la retirer du site à la fin des finitions : elle n'est plus dans le
dépôt depuis l'étape 8. Elle reste publiée dans ses artefacts Claude, et sa source dans l'historique du dépôt (dernier commit qui la contient :
`a3085ae`, branche de l'étape 8). Pour la retrouver : `git show a3085ae:planche.html` et `git show a3085ae:atelier/planche-ensemble.js`.
`python3 atelier/vignettes.py planche` écrit toujours `atelier/planche.html` (les tuiles seules, pour l'atelier ; non suivi par git).
