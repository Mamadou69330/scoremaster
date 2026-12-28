"""Rééditions des 300 premiers jeux (séance 56, 28 décembre) : les 33 dernières lignes « fusion » du registre.

Chaque ligne rejoint la fiche du jeu d'origine : son titre s'ajoute à la recherche (ALIAS) et, quand la boîte
change le décompte ou la tablée, la fiche est complétée (RETOUCHES). Aucune tuile nouvelle : décision de Yanis
du 16 décembre (une seule tuile par jeu, autorisation de retoucher la fiche existante).
Medina (ligne 667) rejoint une fiche de l'extension : son alias est écrit dans lot8.py.
"""

RP = 'https://rulespal.com/'

# Ligne du registre -> fiche qui porte aussi son titre.
FUSIONS = {
    2: 'eclipse', 4: 'great-western-trail', 11: 'agricola', 14: 'concordia', 15: 'through-the-ages', 19: 'dominion',
    21: 'twilight-imperium', 26: 'dominion', 30: '7-wonders', 44: 'camel-up', 49: 'century-la-route-des-epices', 62: 'kemet',
    80: 'dixit', 218: 'azul', 329: 'dixit', 340: 'smash-up', 362: 'railroad-ink', 372: 'saint-petersbourg',
    410: 'castles-of-mad-king-ludwig', 431: 'kingsburg', 468: 'catan-le-jeu-de-cartes', 491: 'smash-up', 495: 'ascension',
    503: 'le-sherif-de-nottingham', 529: 'android-netrunner', 542: 'ascension', 544: '6-qui-prend', 554: 'smash-up',
    568: 'smash-up', 647: 'carcassonne', 667: 'medina', 681: 'smash-up', 688: 'catan',
}

# Titres ajoutés à la recherche.
ALIAS = {
    'eclipse': 'Eclipse : Second Dawn for the Galaxy',
    'great-western-trail': 'Great Western Trail (deuxième édition)',
    'agricola': 'Agricola (édition révisée)',
    'concordia': 'Concordia Venus',
    'through-the-ages': 'Through the Ages : L’Histoire vous appartient · Through the Ages: A Story of Civilization',
    'dominion': 'Dominion : L’Intrigue · Dominion: Intrigue · Dominion (deuxième édition)',
    'twilight-imperium': 'Twilight Imperium (troisième édition) · Twilight Imperium: Third Edition',
    '7-wonders': '7 Wonders (deuxième édition)',
    'camel-up': 'Camel Up (deuxième édition)',
    'century-la-route-des-epices': 'Century : Édition Golem · Century: Golem Edition',
    'kemet': 'Kemet : Blood and Sand',
    'dixit': 'Dixit Odyssey · Dixit Journey',
    'azul': 'Azul : Maître Chocolatier · Azul: Master Chocolatier',
    'smash-up': 'Smash Up: Awesome Level 9000 · Science Fiction Double Feature · Pretty Pretty Smash Up · Monster Smash · It’s Your Fault!',
    'railroad-ink': 'Railroad Ink: Blazing Red Edition',
    'saint-petersbourg': 'Saint-Pétersbourg (deuxième édition)',
    'castles-of-mad-king-ludwig': 'Castles of Mad King Ludwig: Collector’s Edition',
    'kingsburg': 'Kingsburg (deuxième édition)',
    'catan-le-jeu-de-cartes': 'Rivals for Catan · Les Princes de Catane · Catan : Duel',
    'ascension': 'Ascension: Storm of Souls · Ascension: Return of the Fallen',
    'le-sherif-de-nottingham': 'Le Shérif de Nottingham (deuxième édition)',
    'android-netrunner': 'System Gateway · Netrunner',
    '6-qui-prend': '6 nimmt! · 6 nimmt! 25 Jahre',
    'carcassonne': 'Carcassonne : Hiver · Carcassonne: Winter Edition',
    'catan': 'Star Trek : Catan',
}

# Champs remplacés : seulement là où la règle lue de la réédition change le décompte, le seuil ou la tablée.
RETOUCHES = {
    # Second Dawn : huit manches au lieu de neuf, même décompte (règle lue : RP + 'eclipse-second-dawn-for-the-galaxy/rulebook').
    'eclipse': dict(rappel=[
        'Neuf manches, puis le décompte (huit manches dans Second Dawn for the Galaxy).',
        'Tuiles Réputation 1 à 4 points chacune, 1 point par ambassadeur, 1 à 4 points par hexagone tenu, 2 par tuile Découverte gardée côté points, 3 par monolithe. Chaque piste de technologie : 1 point pour 4 tuiles, 2 pour 5, 3 pour 6, 5 pour 7.',
        'On ajoute le bonus de son espèce ; la carte Traître coûte 2 points. Égalité : le plus de ressources en réserve.']),
    # Blood and Sand : seuil unique de 9 points, vérifié au début de son tour (RP + 'kemet-blood-and-sand/rulebook').
    'kemet': dict(rappel=[
        'Kemet (2012) : on choisit avant de jouer 8 points de victoire pour une partie courte, 10 pour une partie longue. La victoire se vérifie à la fin d’une phase de jour.',
        'Kemet : Blood and Sand : 9 points. On gagne au début de son tour, avant de poser un jeton d’action, si l’on a au moins 9 points et que personne n’en a davantage. Le seuil se change dans le menu de la partie.',
        'Points permanents : gagner une bataille en attaquant, tenir au moins deux temples, sacrifier au sanctuaire. Points temporaires, que l’on peut reperdre : tenir un temple, posséder une pyramide de niveau 4.',
        'Égalité (jeu de 2012) : le plus de points, puis le plus de points de bataille, puis qui a joué le plus tôt dans la phase précédente.']),
    # Odyssey : jusqu'à douze joueurs, second vote dès sept (RP + 'dixit-odyssey/rulebook').
    'dixit': dict(joueurs=[3, 12], rappel=[
        'Si certains joueurs, mais pas tous, trouvent la carte du conteur : 3 points pour lui et pour chacun de ceux qui ont trouvé. Si tous ou aucun ne la trouvent : 0 pour le conteur, 2 pour chacun des autres.',
        'Chaque joueur, hors conteur, gagne 1 point par vote reçu sur sa propre carte (3 au plus dans Dixit Odyssey).',
        'Dixit Odyssey, de 7 à 12 joueurs : chacun peut voter pour une seconde image ; qui n’a utilisé qu’un vote et trouvé la carte du conteur gagne 1 point de plus.',
        'Fin à 30 points dans les boîtes récentes, victoire partagée à égalité ; dans la première édition, quand la pioche est vide (retirer alors le seuil).']),
    # Venus : une déesse de plus, jeu par équipes à quatre ou six (RP + 'concordia-venus/rulebook').
    'concordia': dict(joueurs=[2, 6],
        lignes=[{'id': 'vesta', 'nom': 'Vesta'}, {'id': 'jupiter', 'nom': 'Jupiter'}, {'id': 'saturne', 'nom': 'Saturne'},
                {'id': 'mercure', 'nom': 'Mercure'}, {'id': 'mars', 'nom': 'Mars'}, {'id': 'minerve', 'nom': 'Minerve'},
                {'id': 'venus', 'nom': 'Vénus'}, {'id': 'concordia', 'nom': 'Carte Concordia'}],
        rappel=[
            'Fin quand la dernière carte du marché est achetée ou qu’un joueur pose sa 15e maison : il reçoit la carte Concordia (7 points) et les autres jouent un dernier tour.',
            'Chaque dieu marque autant de fois qu’on a de cartes à son nom. Vesta : 1 point par 10 sesterces, marchandises vendues comprises. Jupiter : 1 par maison hors cité de briques. Saturne : 1 par province occupée.',
            'Mercure : 2 par type de marchandise produit. Mars : 2 par colon. Minerve : selon la carte du spécialiste.',
            'Concordia Venus : Vénus, 2 points par province où l’on a au moins deux maisons. Par équipes (quatre ou six joueurs) : 1 point par province où les deux partenaires ont chacun une maison, et le score de l’équipe est la somme des deux.',
            'Égalité : qui détient le Praefectus Magnus, sinon qui le recevrait le premier.']),
    # Deuxième édition : phase de marché, cinq joueurs (RP + 'saint-petersburg-second-edition/rulebook').
    'saint-petersbourg': dict(joueurs=[2, 5], rappel=[
        'Pendant la partie, les bâtiments et les aristocrates rapportent des points à la fin de leur phase.',
        'Deuxième édition, avec le marché : à chaque phase de marché et pour chaque symbole, le plus avancé marque la première valeur et le suivant la seconde (de 1 et 0 jusqu’à 6 et 3). Des premiers ex æquo prennent tous la première valeur, et personne la seconde. Ces points vont sur la piste.',
        'À la fin : aristocrates différents, 1 point pour un seul, 3 pour deux, 6 pour trois, jusqu’à 55 pour dix ou plus ; 1 point par 10 roubles.',
        '−5 par carte gardée en main. Égalité : le plus de roubles restants, sinon victoire partagée.']),
    # Blazing Red : extensions Lave et Météores (pages de l'éditeur et de boutiques : rulespal n'a pas la règle).
    'railroad-ink': dict(rappel=[
        'Chaque réseau marque selon le nombre de sorties qu’il relie (2 sorties : 4 points ; 12 : 45).',
        '1 point par case de la plus longue route et du plus long rail, et par case centrale dessinée.',
        '−1 par bout de voie qui ne mène nulle part. Égalité : le moins d’erreurs.',
        'Blazing Red, extension Lave : 5 points par lac de lave fermé de tous côtés, 1 point par case de son plus grand lac ; un côté de lave resté ouvert compte comme une erreur. Extension Météores : six manches, ses points se saisissent sur la ligne Extension.']),
    # Rivals for Catan : trois seuils selon la partie (RP + 'rivals-for-catan/rulebook', lue au lot 0).
    'catan-le-jeu-de-cartes': dict(decompte='2 joueurs ; premier à 12 points de victoire (7 ou 13 selon la partie)', rappel=[
        'Deux joueurs. Colonie : 1 point. Ville : 2 points.',
        'Jeton Chevalier (le plus de force) : 1 point. Jeton Moulin (le plus de commerce, avec au moins une ville) : 1 point. Certains bâtiments de ville ajoutent leurs points.',
        'Le premier à 12 points gagne aussitôt.',
        'Rivals for Catan (Les Princes de Catane) : 7 points pour la partie d’initiation, 12 pour une partie à thème, 13 pour le Duel des princes. Le seuil se change dans le menu de la partie.']),
    # Deuxième édition : sixième joueur et partage des bonus (RP + 'sheriff-of-nottingham-2nd-edition/rulebook').
    'le-sherif-de-nottingham': dict(rappel=[
        'La partie s’arrête quand chacun a été shérif deux fois (trois fois à trois joueurs). À six, dans la deuxième édition, deux adjoints par manche : fin quand la pile des adjoints est épuisée pour la troisième fois.',
        'On additionne la valeur des marchandises de son étal, légales et de contrebande, et son or. Les cartes en main ne valent rien.',
        'Bonus du Roi et de la Reine, pour le plus et le deuxième plus de chaque marchandise : pommes 20 et 10, fromage 15 et 10, pain 15 et 10, poulets 10 et 5. Égalité pour le Roi : les deux bonus s’additionnent et se partagent, au plancher, sans bonus de Reine. Égalité pour la Reine : son bonus se partage.',
        'Égalité finale : le plus de marchandises légales, puis de contrebande.']),
}
