"""Fiches du lot 7 de l'extension (lignes 513 à 590 environ du fichier de Yanis), à partir de la séance 46.

Même écriture que lot2.py à lot6.py ; fiches.py importe ce module à sa fin.
Fait : 513 à 522 en séance 46. Laissée : 523 (Star Trek : Frontiers), page de règle trop longue, à relire avec offset 100000.
Nombre de joueurs : colonne « joueurs » du fichier CSV de Yanis, quand la règle lue ne le donne pas.
"""
from fiches import L, PISTE, fois, par, case, maj, RP  # noqa: E402,F401
from lot2 import bar, bas, fac, prod  # noqa: E402,F401
from lot3 import th  # noqa: E402


def haut(id, nom, avec, **k): return L(id, nom, 'haut', avec=avec, **k)  # le plus grand de plusieurs totaux ; avec : lignes facteur


FICHES = [
dict(n=513, id='les-aventuriers-du-rail-new-york', nom='Les Aventuriers du Rail : New York', en='Ticket to Ride: New York', categorie='Familial', mode='fin', sens='haut', annee=2018, ecran='sur mesure',
     decompte='Trajets, billets, attractions touristiques', picto='rouage', couleur='#E8B020', joueurs=[2, 4],
     theme=th('#1E2A44', '#FFC52E', 'alfa-slab', 'damier', 'vehicule'),
     lignes=[fois('t1', 'Trajets de 1 taxi', 1), fois('t2', 'Trajets de 2 taxis', 2), fois('t3', 'Trajets de 3 taxis', 4), fois('t4', 'Trajets de 4 taxis', 7), L('reussis', 'Billets réussis'), L('rates', 'Billets ratés', moins=True), fois('attractions', 'Attractions', 1)],
     rappel=['Fin quand un joueur n’a plus que deux taxis ou moins : chacun, lui compris, joue encore un tour.',
             'Il n’y a pas de piste : saisir le nombre de trajets de chaque longueur, l’app donne 1, 2, 4 et 7 points de 1 à 4 taxis (tableau imprimé sur le plateau).',
             'Billets réussis en plus, ratés en moins. Attractions : 1 point par lieu touristique que touche au moins un de ses trajets.',
             'Égalité : le plus de billets réussis, sinon victoire partagée.'],
     source=RP + 'ticket-to-ride-new-york/rulebook',
     scene='halo:#22304E,#F0905A | ville:#2A3A5E,#4A5E8A,#FFE07A@32,47,1.25 | voiture:#FFC52E,#1A1A22,#CFE6F2@32,56,1.5'),

dict(n=514, id='a-study-in-emerald', nom='A Study in Emerald', categorie='Expert', mode='cours+fin', sens='haut', annee=2013,
     decompte='Piste, moins le camp adverse, les pistes et le dernier', picto='crane', couleur='#1E7A5A', joueurs=[2, 5],
     theme=th('#10362C', '#7AE8B0', 'grenze', 'etoiles', 'liesse'),
     lignes=[PISTE, L('adverses', 'Points perdus', moins=True), L('ecart', 'Écart des pistes', moins=True), case('dernier', 'Camp du dernier', 5, moins=True)],
     rappel=['Règle de la deuxième édition. La partie finit au seuil (28 points à deux, 24 à trois, 22 à quatre, 20 à cinq), quand un marqueur atteint 10, ou quand un Restaurationniste doit se révéler. La piste mêle les points des deux camps.',
             'On révèle les identités. Points perdus : ceux qui ne valent que pour l’autre camp, et, pour un Loyaliste, ceux des cartes qui ont assassiné un agent d’un autre Loyaliste.',
             'Écart des pistes : le camp dont le marqueur est en retard perd l’écart entre les deux ; l’autre laisse la ligne vide.',
             'Camp du dernier : une fois ces totaux affichés, tous les joueurs du camp du plus petit score saisissent 1 et perdent 5 points ; à égalité au plus bas, le Loyaliste est dernier. Le plus haut total gagne ; à égalité, le Restaurationniste passe devant.'],
     source=RP + 'a-study-in-emerald/rulebook',
     scene='halo:#10362C,#1E6A4E | pieuvre:#3AC88A,#D8FFE8,#0C241C@32,36,1.7 | hautdeforme:#0C1814,#7AE8B0@32,14,1.05 | gemme:#7AE8B0,#2E9A6A,blanc@11,48,0.8 | gemme:#7AE8B0,#2E9A6A,blanc@54,48,0.8'),

dict(n=516, id='la-citta', nom='La Città', categorie='Expert', mode='fin', sens='haut', annee=2000,
     decompte='Habitants, villes complètes, famine de la fin', picto='tour', couleur='#C8803A', joueurs=[2, 5],
     theme=th('#4A2618', '#F6D084', 'playfair', 'tours', 'liesse'),
     lignes=[fois('habitants', 'Habitants', 1), fois('villes', 'Villes complètes', 3), case('famine', 'Famine à la fin', 5, moins=True)],
     rappel=['On compte après la sixième année. Habitants : 1 point par figurine d’habitant dans ses villes.',
             'Villes complètes : 3 points par ville qui réunit au moins une arche de culture, une d’éducation et une de santé. Un hôpital fournit à la fois éducation et santé.',
             'Famine : 5 points de moins à qui a perdu au moins un habitant la dernière année, faute de nourriture.',
             'L’or ne vaut rien, mais départage les ex æquo.'],
     source=RP + 'la-citta/rulebook',
     scene='collines:#FBE4B4,#C8B45A,#8AA048 | cathedrale:#F0DDB4,#B8502E,#5A3420,or@31,51,0.95 | maison:#E8C890,#B8502E,#5A3420@10,54,0.85 | maison:#F6E4C0,#C8603A,#5A3420@54,54,0.95'),

dict(n=517, id='time-of-crisis', nom='Time of Crisis', en='Time of Crisis: The Roman Empire in Turmoil, 235-284 AD', categorie='Expert', mode='cours+fin', sens='haut', annee=2017,
     decompte='Piste de renommée ; tours passés empereur', picto='colonnes', couleur='#8A2A3A', joueurs=[2, 4],
     theme=th('#3E1420', '#F2C860', 'almendra', 'couronne', 'liesse'),
     lignes=[L('piste', 'Renommée (piste)'), maj('empereur', 'Empereur : tours', [10, 6, 3], egalite='plein')],
     rappel=['La dernière manche commence quand un empereur finit son tour avec 60 points ou plus (40 en partie courte). L’arrivée de Dioclétien arrête tout aussitôt.',
             'La piste porte ce que l’on gagne à chaque tour, provinces, constructions et soutien de l’Italie, et les batailles gagnées : 2 points, plus 1 par barbare retiré.',
             'Empereur : saisir la case de son second marqueur ; l’app donne 10, 6 et 3 points aux trois premiers, la prime entière à chaque ex æquo, rien à qui n’a jamais été empereur incontesté. Exemple : 5, 5, 3 et 0 tours donnent 10, 10, 3 et 0.',
             'Égalité : l’empereur en place, puis le prétendant, puis le plus de provinces, de légions, sinon un jet de dé.'],
     source=RP + 'time-of-crisis/rulebook',
     scene='sol:#F6D8A8,#D8A868,#A8744A | arc:#F4E8D0,#E8B880@32,49,1.5 | colonne:#F4E8D0,#D0BC98@9,51,1.05 | colonne:#F4E8D0,#D0BC98@55,51,1.05 | couronne:#F2C860,#8A2A3A,#C89A30@32,10,0.6'),

dict(n=518, id='the-prodigals-club', nom='The Prodigals Club', categorie='Expert', mode='fin', sens='bas', annee=2015,
     decompte='Biens, élection, société : le plus haut des trois compte', picto='cartes', couleur='#5A3A6A', joueurs=[2, 5],
     theme=th('#2E1E3A', '#F0C870', 'playfair', 'carreaux', 'pieces'),
     lignes=[fac('biens', 'Biens', indice='comparé'), fac('voix', 'Élection', indice='comparé'), haut('societe', 'Société', ['biens', 'voix'])],
     rappel=['On cherche à tout perdre : le plus petit score gagne. La partie finit après la cinquième manche, ou dès qu’un joueur est à zéro ou moins dans une compétition en fin de manche.',
             'Biens : son argent, plus la valeur de chaque possession gardée augmentée de 3 livres. Élection : ses voix restantes. Société : la somme des nombres sous ses quatre marqueurs d’influence. Un score peut être négatif.',
             'Seul compte le plus haut des trois : l’app le garde. Avec deux compétitions seulement, laisser vide celle qui manque ; si c’est la société, y recopier l’un des deux autres scores.',
             'Égalité : le plus petit deuxième score, puis le plus petit troisième.'],
     source=RP + 'the-prodigals-club/rulebook',
     scene='diag:#4A2E5A,#2E1E3A | billet:#7AB86A,ivoire@14,17,0.95,-24 | billet:#7AB86A,ivoire@50,15,0.95,18 | bouteille:#2E6A4A,#F0E0BC@50,54,1.2 | hautdeforme:#16121E,#C8324E@24,41,1.55'),

dict(n=519, id='discoveries', nom='Discoveries', en='Discoveries: The Journals of Lewis & Clark', categorie='Initié', mode='fin', sens='haut', annee=2015,
     decompte='Cartographie, séries d’espèces, tipis', picto='montagne', couleur='#6A8A4A', joueurs=[2, 4],
     theme=th('#2E3E26', '#F0C87A', 'almendra', 'montagnes', 'envol'),
     lignes=[L('carto', 'Cartographie'), fois('s4', 'Séries de 4 espèces', 24), fois('s3', 'Séries de 3', 15), fois('s2', 'Séries de 2', 8), fois('s1', 'Espèces seules', 3), maj('tipis', 'Tipis', [12, 8, 4], selon={'2': [12, 6], '3': [12, 6]})],
     rappel=['Fin quand la pioche ne permet plus de remplacer une carte explorée : les autres jouent encore un tour. Cartographie : les nombres imprimés sur les cartes de son journal, de 2 à 10.',
             'Espèces : ranger ses cartes en séries, un poisson, un oiseau, un mammifère et une plante au plus dans chacune. Une série de 1, 2, 3 ou 4 espèces vaut 3, 8, 15 ou 24 points.',
             'Tipis : compter ceux de ses cartes Tribu et de son journal. L’app donne 12, 8 et 4 points à quatre joueurs, 12 et 6 à deux ou trois ; à égalité, les ex æquo se partagent leurs places (deux premiers : 10 chacun à quatre).',
             'Égalité : le plus de dés sur son plateau, sinon victoire partagée.'],
     source=RP + 'discoveries-the-journals-of-lewis-and-clark/rulebook',
     scene='monts:#D8E8E4,#7A9A8A,#8AB05A,blanc | tente:#F2E0B8,#8A4A2A@13,53,1.05 | livre:#7A4A2A,#F0C87A,ivoire@38,39,1.25 | plume:ivoire,#2E3E26@54,25,1.05,10'),

dict(n=520, id='history-of-the-world', nom='History of the World', categorie='Expert', mode='fin', sens='haut', annee=1991, ecran='simple',
     decompte='Points de chaque empire, époque par époque', picto='pyramide', couleur='#3A6A9A', joueurs=[3, 6],
     theme=th('#1C304A', '#F0CC7A', 'almendra', 'pyramides', 'liesse'),
     lignes=[L(f'e{k}', f'Époque {k}') for k in range(1, 8)] + [L('marqueurs', 'Prééminence')],
     rappel=['Cinq époques dans l’édition de 2018, sept dans les anciennes : laisser vides celles qui ne servent pas. On compte à la fin de chacun de ses tours, avec toutes ses armées encore en place, anciens empires compris.',
             'Chaque région, au meilleur degré atteint. Présence, une armée : sa valeur à cette époque. Domination, deux armées et plus que chaque adversaire : le double. Suprématie, trois armées et personne d’autre : le triple.',
             'Bâtiments : 2 points par capitale, 1 par ville et par monument ; une bataille gagnée qui réduit un bâtiment vaut 1 point. Exemple : présence 2, domination 6 et 5 de bâtiments font 13.',
             'Prééminence : les marqueurs des anciennes éditions, révélés à la fin. En 2018, deux joueurs ne restent jamais à égalité sur la piste : l’arrivant avance ou recule d’un point.'],
     source=RP + 'history-of-the-world/rulebook',
     scene='halo:#1C304A,#34547E | globe:#4A9AC8,#7AB85A@32,26,1.9 | pyramide:#E8B960,#C28B3A@13,55,0.75 | colonne:#F4E8D0,#D0BC98@32,56,0.6 | usine:#A8502E,#6A7A8A,blanc@50,56,0.7'),

dict(n=522, id='valley-of-the-kings', nom='Valley of the Kings', categorie='Initié', mode='fin', sens='haut', annee=2014,
     decompte='Tombeau : cartes uniques, séries d’objets au carré', picto='pyramide', couleur='#C89A3A', joueurs=[2, 4],
     theme=th('#3E2A14', '#5AD0C8', 'almendra', 'pyramides', 'soleil'),
     lignes=[L('uniques', 'Départ et uniques')] + [bar(i, n, [k * k for k in range(8)]) for i, n in (('livres', 'Livres'), ('sarcophages', 'Sarcophages'), ('canopes', 'Vases canopes'), ('amulettes', 'Amulettes'), ('statues', 'Statues'))],
     rappel=['La partie s’arrête quand la pioche et la pyramide sont vides et que chacun a joué autant de tours. Seules comptent les cartes de son tombeau.',
             'Départ et uniques : les points imprimés sur les cartes de départ et les objets uniques.',
             'Séries : pour chacune, compter les cartes différentes (un double ne vaut rien) ; l’app met ce nombre au carré, de 1 pour une carte à 49 pour sept.',
             'Exemple : trois ouchebtis à 1 point, un sarcophage et deux statues différentes font 3 + 1 + 4 = 8. Égalité : le moins de cartes dans son tombeau, sinon victoire partagée.'],
     source=RP + 'valley-of-the-kings/rulebook',
     scene='dunes:#F8DCA0,#D8A050,#A8743A | pyramide:#F0C870,#C8903E@17,47,0.9 | obelisque:#E8B960,#B8803A@54,55,1.2 | amphore:#2E9A94,#F0C870@37,57,0.85 | ankh:#F6CC4A@37,15,0.8'),
]

ECARTS = {}
FUSIONS = {}
ALIAS = {}
RETOUCHES = {}
