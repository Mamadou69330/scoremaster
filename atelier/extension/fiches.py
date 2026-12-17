"""Fiches de l'extension du catalogue, dans l'ordre du fichier de Yanis (champ n = rang_liste).

Une fiche = les champs du catalogue (voir LISEZ-MOI.md), plus :
- n : la ligne du registre ; ecran : 'calculé' (une ligne au moins a une recette), 'simple' ou 'sur mesure' ;
- scene : la scène de la tuile (même écriture que atelier/scenes.py), recopiée dans scenes.py par integrer.py.
Recettes des lignes : js/gabarits/recette.js. Règle lue pour chaque fiche : champ source.
ECARTS : n -> (motif lu dans la règle, source).
Après une modification : python3 atelier/extension/integrer.py, puis python3 atelier/vignettes.py, puis npm test.
"""


def L(id, nom, calcul=None, moins=False, **c):
    ligne = {'id': id, 'nom': nom}
    if moins: ligne['moins'] = True
    if calcul: ligne['calcul'] = {'type': calcul, **c}
    return ligne


PISTE = L('piste', 'Piste de score')


def fois(id, nom, v, **k): return L(id, nom, 'fois', valeur=v, **k)
def par(id, nom, taille, **k): return L(id, nom, 'par', taille=taille, **k)
def case(id, nom, v, **k): return L(id, nom, 'case', valeur=v, **k)
def maj(id, nom, points, **k): return L(id, nom, 'majorite', points=points, **k)


RP = 'https://rulespal.com/'

FICHES = [
dict(n=3, id='clank-legacy', nom='Clank! Legacy : Acquisitions Incorporated', en='Clank! Legacy: Acquisitions Incorporated',
     categorie='Initié', mode='fin', sens='haut', annee=2019, decompte='Artefact, chope, jetons, or et cartes du deck',
     picto='cartes', couleur='#5A2A6E', joueurs=[2, 4],
     theme=dict(fond='#3A2346', accent='#F2B33D', police='grandstander', motif='pieces', fete='dragon'),
     lignes=[L('artefact', 'Artefact'), case('chope', 'Jeton Chope', 20), L('jetons', 'Autres jetons'), fois('or', 'Or', 1),
             L('cartes', 'Cartes du deck')],
     rappel=['Chaque partie de la campagne se compte à part, quand tous les joueurs sont sortis du donjon ou assommés.',
             'On additionne son artefact, 20 points pour le jeton Chope pris en sortant, ses autres jetons, 1 point par pièce d’or et les points des cartes de son deck.',
             'Sans artefact, ou assommé dans la zone de danger, on marque 0. Égalité : l’artefact le plus précieux.'],
     source=RP + 'clank-legacy/rulebook',
     scene='plat:#3A2346,#2A1834 | coffre@46,55,1.15 | chope@18,55,1.1 | pile@31,57,0.9'),

dict(n=8, id='age-of-innovation', nom='Age of Innovation', en='Age of Innovation: A Terra Mystica Game',
     categorie='Expert', mode='cours+fin', sens='haut', annee=2023,
     decompte='Piste de score ; plus grande zone, sciences et ressources à la fin', picto='tour', couleur='#3F6B2A',
     joueurs=[2, 5], theme=dict(fond='#2F4A6B', accent='#E8B84A', police='alfa-slab', motif='hexagones', fete='liesse'),
     lignes=[PISTE, maj('zone', 'Plus grande zone', [18, 12, 6]),
             maj('banque', 'Banque (niveau)', [8, 4, 2]), maj('droit', 'Droit (niveau)', [8, 4, 2]),
             maj('ingenierie', 'Ingénierie (niveau)', [8, 4, 2]),
             maj('medecine', 'Médecine (niveau)', [8, 4, 2]), par('pieces', 'Pièces', 5)],
     rappel=['Six manches. Les points gagnés en cours de partie se lisent sur la piste, où chacun part de 20.',
             'À la fin, on saisit le nombre de bâtiments de sa plus grande zone et son niveau dans chaque science : l’app donne 18, 12 et 6 points pour les zones, 8, 4 et 2 par science (rien au niveau 0), les égalités se partageant à l’arrondi inférieur.',
             'Ressources converties en pièces : 1 point par 5. À deux, la faction neutre peut repousser un joueur d’un rang : vérifier alors ses points.'],
     source=RP + 'age-of-innovation/rulebook',
     scene='collines:ciel,#9AC45A,#5C9C48 | hexas@32,15,0.7 | tour:creme,#2F4A6B@48,54,0.9 | maison@17,55,0.9'),

dict(n=9, id='great-western-trail-nouvelle-zelande', nom='Great Western Trail : Nouvelle-Zélande',
     en='Great Western Trail: New Zealand', categorie='Expert', mode='fin', sens='haut', annee=2023,
     decompte='Bloc de score fourni (douze catégories)', picto='cornes', couleur='#24524A', joueurs=[1, 4],
     theme=dict(fond='#24524A', accent='#E9C46A', police='alfa-slab', motif='vagues', fete='navire'),
     lignes=[par('livres', 'Livres', 5), L('batiments', 'Bâtiments privés'), L('comptoirs', 'Comptoirs'),
             L('ports', 'Ports'), L('eclaireur', 'Éclaireur'), L('dangers', 'Dangers et bonus'),
             L('cartes', 'Cartes et moutons'), L('objectifs', 'Objectifs réussis'),
             L('rates', 'Objectifs ratés', moins=True), L('capitaines', 'Capitaines de port'),
             fois('ouvriers', 'Ouvriers en 5e case', 4), L('entrepots', 'Entrepôts vidés'),
             case('main', 'Limite de main', 3), case('marche', 'Jeton du marché', 5)],
     rappel=['1 point par 5 livres ; points imprimés des bâtiments privés, des dangers, des tuiles bonus, des cartes bonus et des moutons.',
             'Comptoirs (les valeurs négatives se retirent), ports, case atteinte sur la piste de l’éclaireur (15 au plus), tuiles Capitaine de port ; objectifs réussis en plus, ratés en moins.',
             '4 points par ouvrier sur la cinquième case d’une rangée, 2 ou 4 par paire d’entrepôts vidée, 3 pour la limite de main libérée, 5 pour le jeton du marché. Égalité : victoire partagée.'],
     source=RP + 'great-western-trail-new-zealand/rulebook',
     scene='eau:ciel,#3A7A9A,#24524A | montagne@48,50,0.9 | voilier@20,47,1.1 | mouton@44,58,0.7'),

dict(n=12, id='wingspan-asie', nom='Wingspan Asie', en='Wingspan Asia', categorie='Initié', mode='fin', sens='haut',
     annee=2022, decompte='Oiseaux, bonus, objectifs, œufs, nourriture, cartes, carte Duo', picto='feuille',
     couleur='#B5482A', joueurs=[1, 7],
     theme=dict(fond='#E6DCC8', accent='#B5482A', clair=True, police='playfair', motif='oiseaux', fete='envol'),
     lignes=[L('oiseaux', 'Oiseaux'), L('bonus', 'Cartes bonus'), L('objectifs', 'Objectifs de manche'), L('oeufs', 'Œufs'),
             L('nourriture', 'Nourriture stockée'), L('glissees', 'Cartes recouvertes'),
             L('duo', 'Carte Duo')],
     rappel=['Points imprimés sur les oiseaux, sur les cartes bonus et gagnés aux objectifs de manche ; puis 1 point par œuf, par nourriture stockée et par carte glissée sous un oiseau.',
             'En mode Duo, seul le premier d’un objectif marque (les deux à égalité), et chacun ajoute 1 point par jeton de son plus grand groupe relié sur la carte Duo.',
             'En mode Nuée, avec Wingspan, de 6 à 7 joueurs : le décompte reste celui du jeu de base. Égalité : le plus de nourriture inutilisée.'],
     source=RP + 'wingspan-asia/rulebook',
     scene='halo:#E6DCC8,#F2E6D0 | torii:#B5482A@42,56,0.95 | oiseau:#2F5A3A,#E8A33A,blanc@24,20,0.85'),

dict(n=13, id='galactic-cruise', nom='Galactic Cruise', categorie='Expert', mode='cours+fin', sens='haut', annee=2025,
     decompte='Piste de score ; assemblée générale finale', picto='etoile', couleur='#1C2A5A', joueurs=[1, 4],
     theme=dict(fond='#1C2A5A', accent='#F28C5B', police='orbitron', motif='planete', fete='vaisseau'),
     lignes=[PISTE, L('cockpits', 'Cockpits (critères)'), fois('jamais', 'Jamais lancés', 5, moins=True),
             L('segments', 'Segments'), L('progres', 'Progrès (section 3)'),
             L('reputation', 'Réputation'), L('developpements', 'Développements'),
             par('fournitures', 'Fournitures', 3)],
     rappel=['La piste porte les points des passagers, des lancements, de la réputation et des assemblées A et B.',
             'Assemblée C : critères des cockpits, 5 points de moins par vaisseau jamais lancé, points bleus des segments, progrès de la section 3, seuil de réputation atteint et colonne vide la plus à droite des développements.',
             '1 point par 3 fournitures restantes (ressources, argent, publicités, cartes Agenda, plans). Égalité : le plus de cubes de progrès, puis de réputation, puis de points de cockpits.'],
     source=RP + 'galactic-cruise/rulebook',
     scene='uni:#1C2A5A | etoiles:ivoire,7 | planete:#F28C5B,ivoire,#C4623A@48,40,1 | vaisseau@31,22,1.1,-15'),

dict(n=16, id='nucleum', nom='Nucleum', categorie='Expert', mode='cours+fin', sens='haut', annee=2023,
     decompte='Piste de score ; jalons, bâtiments, revenus et ressources à la fin', picto='rouage', couleur='#5A3A2A',
     joueurs=[1, 4], theme=dict(fond='#3A2E2A', accent='#E8A33A', police='grenze', motif='engrenages', fete='train'),
     lignes=[PISTE, L('jalons', 'Jalons'), fois('zero', 'Jalons sur un « 0 »', 3, moins=True),
             L('technologie', 'Technologie ultime'), L('batiments', 'Bâtiments alimentés'),
             L('revenus', 'Pistes de revenus'), par('uranium', 'Uranium (mines)', 2),
             par('ouvriers', 'Ouvriers en réserve', 2), par('thalers', 'Thalers', 5)],
     rappel=['La partie s’arrête quand deux conditions de fin sont remplies (trois à deux joueurs), après un tour de plus pour chacun.',
             'À la fin : jalons (condition remplie × multiplicateur, 3 points de moins par marqueur sur un « 0 »), technologie ultime, bâtiments alimentés (doublés à Prague), 3, 6 ou 10 points par piste de revenus au bout.',
             '1 point par 2 uraniums dans ses mines, par 2 ouvriers en réserve et par 5 thalers. Égalité : victoire partagée.'],
     source=RP + 'nucleum/rulebook',
     scene='sol:#D9C7A8,#8A6A4A,#3A2E2A | rails:#1A1A1A,#8A6A4A@32,57 | usine:#8A4A2A,#3A2E2A,#E8A33A@22,55,1.2 | engrenage:#E8A33A,#3A2E2A@46,17,0.75'),

dict(n=17, id='dwellings-of-eldervale', nom='Dwellings of Eldervale', categorie='Expert', mode='cours+fin', sens='haut',
     annee=2020, decompte='Piste de score ; orbes, puissance, habitations, tableau, coffres, prophéties',
     picto='montagne', couleur='#2A5A3A', joueurs=[1, 5],
     theme=dict(fond='#2A3F2A', accent='#D9A441', police='almendra', motif='montagnes', fete='dragon'),
     lignes=[PISTE, fois('orbes', 'Orbes', 1), L('puissance', 'Puissance élémentaire'),
             L('habitations', 'Habitations'), L('tableau', 'Cartes du tableau'), L('coffres', 'Coffres'),
             L('propheties', 'Prophéties')],
     rappel=['La piste porte la gloire, les habitations bâties (2 points par ruine ou habitation voisine) et les autres gains de la partie.',
             'À la fin, dans l’ordre : 1 point par orbe non dépensé, marqueurs de puissance élémentaire, habitations et cartes du tableau selon la piste de leur élément, coffres, puis prophéties.',
             'Égalité : le plus de ressources, cartes Magie comprises. À deux contre deux, on additionne les deux joueurs de l’équipe.'],
     source=RP + 'dwellings-of-eldervale/rulebook',
     scene='monts:ciel,#5C7A4A,#2A3F2A | dragon:#C4623A,jaune,marine@40,24,1.15 | maison@16,55,1'),

dict(n=18, id='wonderland-s-war', nom='Wonderland’s War', en="Wonderland's War", categorie='Expert', mode='cours+fin',
     sens='haut', annee=2022, decompte='Piste de score ; châteaux, quêtes et éclats de folie', picto='cartes',
     couleur='#3A1F4A', joueurs=[2, 5],
     theme=dict(fond='#3A1F4A', accent='#E8C24A', police='grandstander', motif='cartes', fete='confettis'),
     lignes=[PISTE, L('chateaux', 'Châteaux'), fois('exploits', 'Exploits', 3),
             fois('objectifs', 'Objectifs', 3), fois('quetes', 'Quêtes complètes', 3),
             fois('eclats', 'Éclats de folie', 1, moins=True)],
     rappel=['Trois manches. Les régions gagnées et les étoiles forgées se marquent sur la piste.',
             'À la fin : les châteaux selon sa piste de faction (3 à 6 chacun) ; 3 points par exploit, 3 par objectif, 3 de plus par quête complète ; 1 point de moins par éclat de folie.',
             'Égalité : le moins d’éclats, puis le plus d’unités sur le plateau.'],
     source=RP + 'wonderlands-war/rulebook',
     scene='carreaux:#3A1F4A,#45285A | hautdeforme:#2A1834,#E8C24A@32,24,1.2 | cartejeu:ivoire,vif,1,13@16,44,0.8,-12 | cartejeu:ivoire,noir,2,1@46,44,0.8,12'),

dict(n=20, id='civolution', nom='Civolution', categorie='Expert', mode='cours+fin', sens='haut', annee=2024,
     decompte='Piste de score ; neuf catégories, étages et bonus à la fin', picto='colonnes', couleur='#7A4A1E',
     joueurs=[1, 4], theme=dict(fond='#5A3A1E', accent='#7FC4C9', police='bricolage', motif='branche', fete='liesse'),
     lignes=[PISTE, L('technologie', 'Technologie'), L('prestige', 'Prestige'), L('savoir', 'Savoir'),
             L('construction', 'Construction'), L('culture', 'Culture'), L('evolution', 'Évolution'),
             L('prosperite', 'Prospérité'), L('population', 'Population'), L('expansion', 'Expansion'),
             L('etages', 'Partition des étages'), L('bonus', 'Cartes bonus')],
     rappel=['Quatre ères. La piste porte les points gagnés en jouant et les catégories décomptées à la fin de chaque ère.',
             'À la fin, les neuf catégories se décomptent toutes, chaque unité valant la valeur imprimée sous la catégorie (ou sur la tuile qui la couvre).',
             'Puis la partition des étages (étages 4 et 5 seulement s’ils sont actifs) et les cartes bonus de points. Égalité : le plus d’améliorations de module, puis l’ordre du tour.'],
     source=RP + 'civolution/rulebook',
     scene='sol:#F6CE86,#C89A50,#5A3A1E | hutte@16,54,1 | ampoule@44,24,1.2 | feu@40,56,0.9'),

dict(n=23, id='andromeda-s-edge', nom='Andromeda’s Edge', en="Andromeda's Edge", categorie='Expert', mode='cours+fin',
     sens='haut', annee=2024, decompte='Piste de score ; progrès, développements, modules et dirigeants à la fin',
     picto='etoile', couleur='#14213D', joueurs=[1, 4],
     theme=dict(fond='#14213D', accent='#F2A23A', police='orbitron', motif='etoiles', fete='vaisseau'),
     lignes=[PISTE, L('progres', 'Pistes de progrès'), fois('dev1', 'Développements niv. 1', 5),
             fois('dev2', 'Développements niv. 2', 7), fois('dev3', 'Développements niv. 3', 10),
             fois('endommages', 'Modules endommagés', 2, moins=True), L('coffre', 'Bonus de coffre'),
             L('civilisation', 'Modules de civilisation'), fois('dirigeants', 'Dirigeants', 1),
             L('autres', 'Autres')],
     rappel=['La fin vient quand un marqueur atteint le terme choisi (50 ou 60) : chacun joue encore un tour.',
             'À la fin : points des cinq pistes de progrès ; 5, 7 ou 10 par développement selon son niveau sur la piste ; 2 de moins par module endommagé ; chaque ressource restante vaut son meilleur bonus de coffre.',
             'Puis les modules de civilisation intacts et 1 point par dirigeant resté à la station. Égalité : le plus de modules, puis de ressources.'],
     source=RP + 'andromedas-edge/rulebook',
     scene='uni:#14213D | etoiles:ivoire,6 | galaxie@44,18,0.9 | vaisseau:gris+,#F2A23A,turquoise@30,38,1.15,10'),
]

ECARTS = {
    10: ('Toute l’influence se gagne en cours de partie sur la piste du plateau ; la fin vient après le troisième cycle, sans décompte final à calculer.',
         RP + 'voidfall/rulebook'),
}
