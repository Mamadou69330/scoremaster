"""Fiches du lot 9 de l'extension (lignes 687 à 724 du fichier de Yanis), à partir de la séance 54.

Même écriture que lot2.py à lot8.py ; fiches.py importe ce module à sa fin.
Fait : 687 à 695 en séance 54 (sauf 694, règle introuvable à l'adresse essayée).
Nombre de joueurs : colonne « joueurs » du fichier CSV de Yanis, quand la règle lue ne le donne pas.
"""
from fiches import L, PISTE, fois, par, case, maj, RP  # noqa: E402,F401
from lot2 import bar, bas, fac, prod  # noqa: E402,F401
from lot3 import th  # noqa: E402

FICHES = [
dict(n=687, id='le-petit-prince', nom='Le Petit Prince : Fabrique-moi une planète', en='The Little Prince: Make Me a Planet', categorie='Familial', mode='fin', sens='haut', annee=2013,
     decompte='Quatre personnages, volcans en moins', picto='etoile', couleur='#3A5AA8', joueurs=[2, 5],
     theme=th('#16264E', '#F8DC7A', 'kaisei', 'planete', 'envol'),
     lignes=[fois('vaniteux', 'Vaniteux : serpents', 4), fois('geographe', 'Géographe : tuiles', 1), fois('astronome', 'Astronome : couchers', 2), bar('roi', 'Roi : roses', [0, 14, 7, 0]), fois('allumeur', 'Allumeur : lampes', 1), fois('chasseur', 'Chasseur : espèces', 3),
             fois('ivrogne', 'Buveur : tuiles', 3), fois('blancs', 'Moutons blancs', 2), fois('gris', 'Moutons gris', 3), fois('bruns', 'Moutons bruns', 5), fois('jardinier', 'Jardinier : baobabs', 7), fois('turc', 'Astronome turc', 1),
             fois('couleurs', 'Prince : couleurs', 3), fois('boites', 'Prince : caisses', 1), fois('volcans', 'Volcans', 1, moins=True, tete=True)],
     rappel=['Fin quand chaque planète a ses seize tuiles. Ne remplir que les lignes de ses quatre personnages, et les volcans ; un personnage en double compte deux fois : saisir le double.',
             'Vaniteux : serpents. Géographe : tuiles sans volcan, retournées comprises, sans les personnages. Astronome : couchers de soleil. Roi : 14 points pour une seule rose, 7 pour deux, rien au-delà. Allumeur : réverbères. Chasseur : espèces présentes parmi renard, éléphant, serpent et mouton. Buveur : tuiles retournées par les baobabs. Homme d’affaires : les moutons de la couleur de sa tuile, 2, 3 ou 5 points chacun.',
             'Jardinier : baobabs, deux au plus. Astronome turc : grandes étoiles, personnages compris. Petit Prince : couleurs de moutons présentes, puis caisses. Une tuile retournée ne montre plus rien.',
             'Volcans : chacun saisit les siens ; qui en a le plus perd 1 point par volcan, tous les ex æquo aussi. Égalité : le moins de volcans, sinon victoire partagée.'],
     source=RP + 'the-little-prince-make-me-a-planet/rulebook',
     scene='halo:#16264E,#2A4684 | etoiles:#F8DC7A,8 | planete:#7AC0A8,#F8DC7A,#4A8A7A@46,18,1.15 | telescope:ivoire,#8A5A34,#F2B84A@22,52,1.35'),

dict(n=689, id='dragomino', nom='Dragomino', categorie='Familial', mode='fin', sens='haut', annee=2020,
     decompte='Bébés dragons, maman dragon', picto='pattes', couleur='#5AA84A', joueurs=[2, 4],
     theme=th('#1E4A2A', '#F8D84A', 'bricolage', 'pattes', 'dragon'),
     lignes=[fois('bebes', 'Bébés dragons', 1), case('maman', 'Maman dragon', 1)],
     rappel=['La partie s’arrête quand tous les dominos sont posés.',
             'Bébés dragons : 1 point pour chacun de ceux qu’on a trouvés sous les œufs. Les coquilles vides ne valent rien.',
             'Maman dragon : 1 point à qui l’a devant soi à la fin.',
             'Égalité : le plus de coquilles vides, sinon victoire partagée.'],
     source=RP + 'dragomino/rulebook',
     scene='collines:#D8F2F8,#9AD86A,#4A9A3E | soleil:#F8D84A@52,12,0.75 | dragon:#E8583A,#F8D84A,marine@24,34,1.25 | domino:ivoire,#1E4A2A,2,3@55,49,0.8,14'),

dict(n=690, id='mariposas', nom='Mariposas', categorie='Initié', mode='cours+fin', sens='haut', annee=2020,
     decompte='Piste ; papillons du Michoacán, cycle de vie, pouvoirs', picto='fleur', couleur='#E8883A', joueurs=[2, 5],
     theme=th('#4A2414', '#F8B84A', 'playfair', 'branche', 'envol'),
     lignes=[PISTE, bar('michoacan', 'Michoacán', [0, 3, 7, 12, 17, 21, 24], audela=2), fois('cycle', 'Cartes Cycle de vie', 1), L('pouvoirs', 'Jetons Pouvoir')],
     rappel=['On compte à la fin de l’automne. La piste porte les objectifs des trois saisons, celui de l’automne compris.',
             'Michoacán : ses papillons de quatrième génération revenus là-bas, un papillon double comptant pour deux ; 3, 7, 12, 17, 21 et 24 points d’un à six, puis 2 de plus chacun. Un jeton Pouvoir permet d’y compter un papillon de plus : l’ajouter avant de saisir.',
             'Cartes Cycle de vie : 1 point chacune. Jetons Pouvoir : 1 ou 3 points pour ceux qui rapportent en fin de partie.',
             'Égalité : le plus de papillons au Michoacán, puis de jetons Fleur, puis de cartes Cycle de vie, sinon victoire partagée.'],
     source=RP + 'mariposas/rulebook',
     scene='collines:#FBE8C0,#B8CC6A,#7A9A3E | papillon:#F28A2A,#F8C84A,#2A1A14@23,24,1.25,-10 | papillon:#F28A2A,#F8C84A,#2A1A14@50,14,0.8,14 | fleur:#C85AA0,#F8D84A,#3E7A2E@13,57,0.9 | fleur:#E8583A,#F8D84A,#3E7A2E@49,57,1.2'),

dict(n=691, id='barony', nom='Barony', categorie='Initié', mode='cours+fin', sens='haut', annee=2015, ecran='simple',
     decompte='Piste ; ressources non dépensées', picto='tour', couleur='#8A3A3A', joueurs=[2, 4],
     theme=th('#34181E', '#F2C85A', 'grenze', 'couronne', 'liesse'),
     lignes=[PISTE, L('ressources', 'Ressources')],
     rappel=['Un joueur qui devient duc annonce la fin : on termine la manche, pour que chacun ait joué autant de tours.',
             'La piste porte les titres et les cités : 10 points par cité, 15 par titre gagné.',
             'Ressources : additionner les nombres argentés des jetons qu’on n’a pas dépensés (le nombre doré ne sert qu’à payer un titre). Exemple : 70 points sur la piste et trois jetons qui font 4 donnent 74.',
             'Égalité : le joueur placé le plus loin du premier joueur dans l’ordre du tour.'],
     source=RP + 'barony/rulebook',
     scene='monts:#E8E0D0,#7A8A9A,#6A8A4A,blanc | chateau:#D8D0C0,#8A3A3A,#3A2020@23,56,0.88 | couronne:#F2C85A,#C8323E,#C8963A@51,13,0.75 | sapin:#2E5A3A,#4A3222@48,57,0.95 | sapin:#2E5A3A,#4A3222@58,58,0.75'),

dict(n=693, id='marrakech', nom='Marrakech', categorie='Familial', mode='fin', sens='haut', annee=2007,
     decompte='Dirhams, moitiés de tapis visibles', picto='etoile', couleur='#C8582E', joueurs=[2, 4],
     theme=th('#5A1E1A', '#F8C04A', 'almendra', 'carreaux', 'soleil'),
     lignes=[fois('dirhams', 'Dirhams', 1), fois('tapis', 'Moitiés de tapis', 1)],
     rappel=['La partie s’arrête quand le dernier tapis est posé.',
             'Dirhams : 1 point chacun, en comptant la valeur des pièces.',
             'Tapis : 1 point par moitié visible, donc par case du marché couverte à sa couleur ; un tapis entier visible en fait 2. À deux, additionner ses deux couleurs.',
             'Un joueur à court d’argent est éliminé, et ses tapis posés deviennent neutres. Égalité : le plus de dirhams.'],
     source=RP + 'marrakech/rulebook',
     scene='sol:#FBD09A,#E0904A,#A8502A | dome:#F6E0C0,#C8582E,#F8C04A@15,42,0.95 | palmier:#4A8A3A,#7A4A26@54,44,0.95 | mosaique:#C8323E,#F8C04A,#2E6A9A,#F2E8D0,#3E8A7A,4@34,45,0.95'),

dict(n=695, id='say-anything', nom='Say Anything', categorie='Ambiance', mode='manches', sens='haut', annee=2008, ecran='simple',
     decompte='Manche par manche : 0 à 3 points selon la réponse choisie', picto='crayon', couleur='#8A4AB0', gabarit='manches', nbManches={'3': 9, '4': 12, '5': 10, '6': 12, '7': 7, '8': 8, 'defaut': 12}, joueurs=[3, 8],
     theme=th('#3A1E52', '#F8D85A', 'grandstander', 'gerbes', 'confettis'),
     rappel=['À chaque manche, un juge pose une question, chacun écrit une réponse, le juge en choisit une en secret et les autres misent leurs deux jetons.',
             'Juge : 1 point par jeton posé sur la réponse qu’il a choisie, 3 au plus. Auteur de cette réponse : 1 point. Chaque joueur : 1 point par jeton qu’il y a posé. Jamais plus de 3 points par manche.',
             'Nombre de manches : chacun est juge trois fois à trois ou quatre joueurs, deux fois à cinq ou six, une fois à sept ou huit. Le livret de 2013 prévoit douze manches dans tous les cas : le nombre se change dans les options.',
             'Égalité : dans la première édition, les ex æquo chantent et le dernier du classement choisit le vainqueur.'],
     source=RP + 'say-anything/rulebook',
     scene='diag:#5A3280,#3A1E52 | bulle:blanc@21,20,1.25 | bulle:#F8D85A@46,33,1.0 | crayon:#E8583A,#2A1A3E,#F2A8C0@22,48,1.0 | etoile:#7AE0D0@53,11,0.6'),
]

ECARTS = {}
FUSIONS = {}
ALIAS = {}
RETOUCHES = {}
