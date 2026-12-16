"""Lot 0 de l'extension : verdicts des 71 jeux à trancher ou à écarter, règle lue.

Lecture faite le 16 et le 17 décembre 2026 (séance 28). Usage :
    python3 atelier/extension/lot0.py atelier/extension/registre.json
Le registre est réécrit sur place. Chaque verdict porte sa source.

Verdicts :
- ('écarté', motif, source)
- ('gardé', écran, note, source) : la ligne repasse en `à faire` dans le lot
  de ses voisines (ordre du fichier) ; `ecran` vaut calculé, sur mesure, simple.
- ('fusion', fiche, note, source) : pas de tuile, le titre s'ajoute à la fiche.
"""
import json
import sys

RP = 'https://rulespal.com/'

V = {
    1: ('écarté', "victoire immédiate par l'une des trois conditions (Anneau, six races, Terre du Milieu) ; sinon présence dans le plus de régions : aucun point", RP + 'duel-for-middle-earth/rulebook'),
    3: ('gardé', 'calculé', "chaque partie de la campagne a son décompte individuel, comme Clank! (or, cartes, jetons, trésors) ; le registre de campagne reste sur papier", RP + 'clank-legacy/rulebook'),
    6: ('écarté', "score de chaque partie tenu en dollars, en billets du jeu ; règles qui changent d'une partie à l'autre par les enveloppes de la campagne", 'https://rozum.com.ua/upload/iblock/c5e/e6xdvan6jdxys9dwpitvqw38hv7rao7w.pdf'),
    29: ('écarté', "fin dès qu'un camp contrôle le total d'objectifs fixé par le scénario, ou que l'adversaire n'a plus de fusiliers : tout se lit sur le plateau", RP + 'undaunted-normandy/rulebook'),
    36: ('gardé', 'simple', "à la fin du temps, chacun additionne les points d'escadron des vaisseaux adverses détruits (valeurs de sa liste) : total saisi", RP + 'star-wars-x-wing-second-edition/rulebook'),
    40: ('écarté', "médailles de victoire posées devant soi jusqu'au nombre fixé par le scénario : le matériel compte seul", 'https://en.wikipedia.org/wiki/Memoir_%2744'),
    43: ('gardé', 'sur mesure', "famille marqueur à bascule (écran de Twilight Struggle) : un seul marqueur de PV, victoire automatique à 20 ou à 0, puis seuils de victoire et de nul propres à chaque scénario, que l'app applique", RP + 'paths-of-glory/rulebook'),
    52: ('gardé', 'sur mesure', "famille marqueur à bascule : un seul marqueur de PV ; à la fin, les pions d'objectif révélés s'ajoutent, égalité au détenteur de la carte d'initiative", RP + 'combat-commander-europe/rulebook'),
    72: ('gardé', 'sur mesure', "États à attribuer un par un : l'app additionne les grands électeurs (537 en tout, 269 pour la majorité) ; égalité au plus grand nombre d'États, puis au plus de soutien", RP + '1960-making-of-the-president/rulebook'),
    84: ('écarté', "une guilde gagne en remplissant trois quêtes (deux à deux joueurs) ; les pièces se dépensent, pas de score", RP + 'arcadia-quest/rulebook'),
    87: ('écarté', "coopératif ; chacun remplit sa constellation d'étoiles, sans score chiffré", RP + 'forgotten-waters/rulebook'),
    96: ('gardé', 'calculé', "chaque partie se gagne aux points d'agenda (carte d'agenda secrète selon le classement en puissance et en pièces) ; prestige et convoitise de la campagne restent sur les paravents", RP + 'kings-dilemma/rulebook'),
    101: ('écarté', "la santé des QG se lit sur la piste du plateau ; aucun point", RP + 'neuroshima-hex/rulebook'),
    111: ('écarté', "on gagne en posant tous ses marqueurs de victoire ; le score d'hiver est le nombre de marqueurs restant dans sa réserve, visibles", RP + 'maria/rulebook'),
    129: ('gardé', 'simple', "après six tours, chacun additionne le coût en points de flotte des vaisseaux et escadrons adverses détruits, plus ses jetons d'objectif : total saisi", RP + 'star-wars-armada/rulebook'),
    135: ('gardé', 'calculé', "au dernier tour, un point par province politique contrôlée (18 en tout), égalité à Carthage : provinces à cocher", RP + 'hannibal-rome-vs-carthage/rulebook'),
    154: ('gardé', 'calculé', "PV de chaque puissance = base (clés) + spéciaux + bonus ; fin à 25, domination à 5 d'avance dès le tour 4, sinon au tour 9 ; égalité au total du tour précédent", RP + 'here-i-stand/rulebook'),
    158: ('gardé', 'calculé', "marge de victoire de chaque faction calculée par sa formule (soutien, population contrôlée, bases, patronage), égalités dans un ordre fixé", RP + 'fire-in-the-lake/rulebook'),
    159: ('écarté', "bannières de victoire gagnées et posées devant soi jusqu'au nombre fixé par le scénario", RP + 'commands-and-colors-napoleonics/rulebook'),
    172: ('écarté', "chaque scénario fixe ses conditions de victoire (objectifs), sans total de points", 'https://en.wikipedia.org/wiki/Advanced_Squad_Leader'),
    187: ('écarté', "aucun point : le premier détective qui résout l'affaire gagne, sinon le Ciseau", RP + 'detective-city-of-angels/rulebook'),
    191: ('gardé', 'calculé', "victoire par carte de personnalité, sinon, pioche épuisée : 5 par sbire, coût des bâtiments, 1 par dollar, dettes déduites (15 si impayées)", RP + 'discworld-ankh-morpork/rulebook'),
    193: ('gardé', 'simple', "le plus de points de mission l'emporte (départ égal à l'écart de liste adverse, puis selon le scénario) : total saisi", RP + 'star-wars-x-wing-second-edition/rulebook'),
    194: ('écarté', "trois conditions de victoire par camp (ressources, gouvernance, califat, arme de destruction massive) : aucun point", RP + 'labyrinth/rulebook'),
    202: ('gardé', 'calculé', "Peuples libres : PV imprimés des champs de bataille et chemins ; Ombre : un par jeton de corruption ; anneaux non utilisés à la fin ; fin anticipée à 10 d'écart, égalité à l'Ombre", RP + 'war-of-the-ring-the-card-game/rulebook'),
    203: ('écarté', "aucun point : il faut faire entrer ses magiciens et remplir ses fioles", RP + 'wandering-towers/rulebook'),
    215: ('écarté', "points de conquête sur la piste du plateau, victoire à 15 ou objectif spécial", RP + 'starcraft-the-board-game/rulebook'),
    226: ('écarté', "destin et histoire avancent sur les pistes du plateau vers un but secret ; pas de total à faire", RP + 'tales-of-the-arabian-nights/rulebook'),
    238: ('gardé', 'calculé', "PV = niveau de production (le plus bas d'industrie, population, ressources) + recherche atomique + capitales ennemies + dividendes de paix - déclarations de guerre ; victoire économique à 25", RP + 'triumph-and-tragedy/rulebook'),
    239: ('écarté', "on gagne en renversant Díaz selon le régime en cours ; à défaut, le plus d'or, compté en pièces", RP + 'pax-porfiriana/rulebook'),
    246: ('gardé', 'calculé', "fin à six oiseaux ; points des oiseaux, 1 par œuf, 1 par carte glissée, objectifs avancés", RP + 'wingspan-pocket/rulebook'),
    265: ('écarté', "jeu par équipes réglé par compteurs de vagues et de vies fournis : aucun point", RP + 'guards-of-atlantis/rulebook'),
    272: ('écarté', "conditions de victoire (Bolg, Beorn, piste du destin, 10 PV de l'Ombre en forteresses et colonies visibles sur la carte)", RP + 'battle-of-five-armies/rulebook'),
    277: ('écarté', "aucun point : le premier à poser son dernier marqueur de contrôle gagne", RP + 'caesar/rulebook'),
    285: ('gardé', 'calculé', "PV des marqueurs d'alignement politique ; règles d'écart (plus de 20, premier contre les deux autres), ajustements -5, -3, +5 si l'Axe n'a pas capitulé ; égalités fixées", RP + 'churchill/rulebook'),
    300: ('gardé', 'calculé', "à la fin, la faction dont les sénateurs cumulent le plus d'influence gagne : somme par faction", RP + 'republic-of-rome/rulebook'),
    319: ('écarté', "aucun point : on gagne par l'effondrement de l'État adverse", RP + 'wir-sind-das-volk/rulebook'),
    327: ('écarté', "volonté politique américaine et conditions de scénario : pas de total de points", RP + 'empire-of-the-sun/rulebook'),
    406: ('gardé', 'calculé', "barème détaillé de PV en fin de scénario : portée de chaque homme valide, tués, blessés, prisonniers, blindés", RP + 'up-front/rulebook'),
    433: ('gardé', 'calculé', "points par manche : espion 2 ou 4, chaque autre 1, l'accusateur 2 ; le plus de points après les manches convenues", RP + 'spyfall/rulebook'),
    442: ('écarté', "jetons de 2 et de 1 point pris au fil des manches et comptés sur la table : rien à calculer", RP + 'concept/rulebook'),
    458: ('gardé', 'simple', "le plus de PV gagne ; PV par unités détruites et hexagones tenus aux tours de décompte, selon chaque combat : total saisi", RP + 'conflict-of-heroes-awakening-the-bear/rulebook'),
    464: ('gardé', 'calculé', "PV = base (clés) + bonus + Virginia Dare, comme Here I Stand ; victoire automatique militaire ou religieuse", RP + 'virgin-queen/rulebook'),
    468: ('fusion', 'catan-le-jeu-de-cartes', "nouvelle édition du jeu de cartes de Catane (Catan : Le Duel) : la version se choisit au lancement, seuil de 7 (initiation), 12 (thèmes) ou 13 (duel des princes)", RP + 'rivals-for-catan/rulebook'),
    521: ('écarté', "premier à 5 PV, en jetons gagnés un par un", RP + 'super-fantasy-brawl/rulebook'),
    523: ('gardé', 'calculé', "points d'expérience, puis titres de fin (savoir, commandement, conquête, aventure, désastre) avec bonus au premier", RP + 'star-trek-frontiers/rulebook'),
    529: ('fusion', 'android-netrunner', "extension d'Android: Netrunner, même victoire à 7 points d'agenda : le titre s'ajoute à la recherche", 'https://nullsignal.games/players/learn-to-play/'),
    530: ('écarté', "jetons de victoire comptés sur la table, au bout de six tours", RP + 'star-wars-legion/rulebook'),
    533: ('écarté', "étoiles imprimées sur quelques bâtiments, comptées d'un coup d'œil", RP + 'mint-works/rulebook'),
    546: ('écarté', "on gagne à un seuil d'influence donné par les cartes d'agenda : pas de points", RP + 'fallout/rulebook'),
    558: ('écarté', "trésors d'un point (le rubis 1,5) gardés devant soi, comptés à la mort du dragon", RP + 'karak/rulebook'),
    563: ('écarté', "jeu d'argent : des mises en jetons, pas de points", 'https://fr.wikipedia.org/wiki/Poker'),
    565: ('écarté', "objectifs à remplir, coopératif ou en course : aucun point", RP + 'tiny-epic-zombies/rulebook'),
    567: ('gardé', 'simple', "dans la plupart des scénarios, le plus de PV gagne (égalité à l'initiative) : total saisi", RP + 'tide-of-iron/rulebook'),
    574: ('gardé', 'calculé', "PV = valeur des cités amies + 1 par chef ennemi tué ; victoire à 10 en fin d'année, sinon au plus de PV après l'an 5 (égalité à qui tient Rome)", RP + 'julius-caesar/rulebook'),
    577: ('écarté', "aucun point : la volonté stratégique adverse doit tomber au niveau du scénario", RP + 'for-the-people/rulebook'),
    592: ('gardé', 'sur mesure', "famille marqueur à bascule : un seul marqueur de PV, mort subite à 11, conditions de fin d'année", RP + 'wilderness-war/rulebook'),
    598: ('écarté', "le score se tient sur la piste de chaque tranchée, un touchdown à la fois", RP + 'blood-bowl-second-season-edition/rulebook'),
    604: ('écarté', "points de gloire en jetons passés de l'envahisseur au défenseur à chaque tour", RP + 'stronghold/rulebook'),
    609: ('écarté', "honneur tenu en jetons, victoire par province forte, 25 d'honneur ou honneur adverse épuisé", RP + 'legend-of-the-five-rings-the-card-game/rulebook'),
    622: ('écarté', "le premier à vaincre le méchant gagne : aucun point", RP + 'a-touch-of-evil-the-supernatural-game/rulebook'),
    633: ('gardé', 'calculé', "marge de chaque faction = somme de ses deux conditions (soutien, opposition, forts, villages, contrôles), comme Fire in the Lake", RP + 'liberty-or-death/rulebook'),
    637: ('gardé', 'calculé', "victoire par carte de personnalité, sinon : 5 par agent, coût des bâtiments, 1 par livre ; rien dans les quartiers des grenadiers", RP + 'nanty-narking/rulebook'),
    648: ('gardé', 'sur mesure', "famille marqueur à bascule : marqueur de PV et marqueur d'événements, morts subites, victoire totale soviétique à 34", RP + 'no-retreat-the-russian-front/rulebook'),
    655: ('écarté', "premier à 5 PV, en personnages et trésor sortis posés devant soi", RP + 'dungeon-twister/rulebook'),
    671: ('gardé', 'calculé', "chacun gagne s'il a plus de capital que le rival de sa carte secrète (ou trois adversaires battus) ; le fédéraliste à 25 de menace : l'app dit qui gagne", RP + 'new-angeles/rulebook'),
    691: ('gardé', 'calculé', "piste de score, puis ajout des ressources non utilisées ; égalité au plus loin du premier joueur", RP + 'barony/rulebook'),
    692: ('écarté', "premier à 15 PV sur la piste du plateau, sans rien à compter", RP + 'catan-starfarers/rulebook'),
    707: ('écarté', "aucun point : premier à rapporter ses pierres précieuses", RP + 'niagara/rulebook'),
    712: ('écarté', "on compare les pions de sa couleur sur le plateau : l'aide n'y gagne rien", 'https://en.wikipedia.org/wiki/Reversi'),
    715: ('écarté', "on compare les graines des deux greniers : l'aide n'y gagne rien", 'https://en.wikipedia.org/wiki/Kalah'),
}


def appliquer(chemin):
    L = json.load(open(chemin, encoding='utf-8'))
    lot0 = {l['n'] for l in L if l['lot'] == 0}
    assert lot0 == set(V), (sorted(lot0 - set(V)), sorted(set(V) - lot0))
    lots = sorted((l['n'], l['lot']) for l in L if isinstance(l['lot'], int) and l['lot'] > 0)
    def lot_voisin(n):
        avant = [lt for m, lt in lots if m < n]
        return avant[-1] if avant else 1
    for l in L:
        v = V.get(l['n'])
        if not v:
            continue
        if v[0] == 'écarté':
            l.update(st='écarté', note=v[1], src=v[2])
        elif v[0] == 'gardé':
            l.update(st='à faire', lot=lot_voisin(l['n']), ecran=v[1], note=v[2], src=v[3], lot0=True)
        else:
            l.update(st='fusion', lot='-', note=f"fusion avec {v[1]} : {v[2]}", src=v[3])
    # Une réédition d'un jeu écarté est écartée avec lui.
    par_n = {l['n']: l for l in L}
    for l in L:
        if l['st'] == 'fusion' and l['note'].startswith('même jeu que la ligne '):
            m = par_n[int(l['note'].split('ligne ')[1].split(' ')[0])]
            if m['st'] == 'écarté':
                l.update(st='écarté', note=f"même jeu que la ligne {m['n']}, écartée : {m['note']}", src=m['src'])
    ecrire(L, chemin)


def ecrire(L, chemin):
    """Une entrée par ligne, pour des différences lisibles."""
    texte = '[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False) for l in L) + '\n]\n'
    open(chemin, 'w', encoding='utf-8').write(texte)


if __name__ == '__main__':
    appliquer(sys.argv[1])
