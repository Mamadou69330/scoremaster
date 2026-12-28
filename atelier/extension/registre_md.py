import json, sys, collections
L = json.load(open(sys.argv[1], encoding='utf-8'))
def propre(s): return s.replace(chr(0x2013), '-').replace(chr(0x2014), '-').replace('|', '/')
cs = collections.Counter(l['st'] for l in L)
o = []
o.append("# ScoreMaster - registre de l'extension du catalogue (724 jeux)\n")
o.append("Document de travail de Claude, ouvert le 16 décembre 2026 (séance 27). Il suit, jeu par jeu, la liste de 724 jeux déposée par Yanis dans le projet le 12 décembre (fichier CSV « 724 jeux sans doublons » et sa note de méthodologie). La feuille de route et la méthode sont dans `claude/scoremaster-journal.md`, section « Extension du catalogue ».\n")
o.append("Le premier tri (16 décembre) était fait de mémoire. **Le lot 0 est tranché, règle lue (séance 28, 17 décembre)** : 39 jeux écartés (et 4 rééditions de deux d'entre eux), 2 fusions, 30 jeux gardés, rangés dans les lots 1 à 9 à leur place dans l'ordre du fichier (marqués « lot 0 » dans leur note). Les lignes `à lire` des lots 1 à 9 passent encore par la lecture de leur règle avant de devenir une fiche (méthode dans le journal).\n")
o.append("**Lot 1 achevé (séances 29 et 30, 17 et 20 décembre)** : 70 fiches faites (55 écrans calculés, 9 simples, 6 sur mesure en attente de l'étape 12), 6 jeux écartés, 7 rééditions fusionnées avec une fiche du lot (son titre est dans le champ `alias` de la fiche), 1 réédition écartée avec Love Letter. L'identifiant de chaque fiche est en tête de sa note.\n")
o.append("**Lot 2 achevé (séance 31, 20 décembre)** : 65 fiches faites (52 écrans calculés, 5 simples, 8 sur mesure en attente de l'étape 12), 6 jeux écartés, 3 jeux fusionnés avec une fiche du lot 1 (Imperial 2030, Imperium : Legends) ou des 300 premiers jeux (Cartographers Heroes), et 6 rééditions d'une fiche des 300 premiers jeux passées à `fusionné` (titre ajouté à la recherche ; rappel ou lignes de la fiche élargis quand le décompte diffère).\n")
o.append("**Lot 3 achevé (séances 32 à 34, 22 et 23 décembre)** : 67 fiches faites (53 écrans calculés, 6 simples, 8 sur mesure en attente de l'étape 12), 4 jeux écartés (Chicago Express, Mille Fiori, The Downfall of Pompeii, Moonrakers), 4 jeux fusionnés avec une fiche existante (Small World Underground, X-Wing deuxième édition, Time's Up! Title Recall!, Imperium : Horizons) et la première édition de London (ligne 222) passée à `fusionné`.\n")
o.append("**Lot 4 achevé (séances 35 à 38, 23 décembre)** : 67 fiches faites (53 écrans calculés, 9 simples, 5 sur mesure en attente de l'étape 12), 4 jeux écartés (Babylonia, Smart10, Myrmes, Lovecraft Letter), 2 rééditions fusionnées (Forest Shuffle : Dartmoor avec Forêt Mixte, Railroad Ink Challenge : Shining Yellow avec la boîte verte).\n")
o.append("**Lot 5 achevé (séances 39 à 42, 23 décembre)** : 68 fiches faites (52 écrans calculés, 11 simples, 5 sur mesure en attente de l'étape 12), 2 jeux écartés (Cry Havoc, San Marco), 2 fusions avec Thunderstone (Thunderstone Advance, et Dragonspire hors lot).\n")
o.append("**Lot 6 achevé (séances 43 à 46, 23 décembre)** : 66 fiches faites (42 écrans calculés, 18 simples, 6 sur mesure en attente de l'étape 12), 6 jeux écartés (Maharaja, Wasteland Express Delivery Service, Ecos, Oriflamme, Fallout Shelter, Fauna), Small World of Warcraft fusionné avec Small World, et cinq rééditions hors lot passées à `fusionné`. **Lot 7 achevé (23 décembre)** : 67 fiches faites (52 écrans calculés, 5 simples, 10 sur mesure en attente de l'étape 12), 7 jeux écartés (Firenze, Warhammer Underworlds : Shadespire, Automobiles, Loony Quest, Domaine, Vinci, Mégawatts : Elektro Manager), et deux rééditions hors lot passées à `fusionné` (China, CO₂).\n")
o.append("**Lot 8 achevé (séances 51 à 55, 23 au 28 décembre)** : 64 fiches faites (48 écrans calculés, 6 simples, 10 sur mesure en attente de l'étape 12), 9 jeux écartés (Ghost Blitz, Sons of Anarchy, Primordial Soup, Quartermaster General, Rattus, Copenhagen, Super-Skill Pinball : 4-Cade, Evo, Rise of Tribes), Time's Up! Party fusionné avec Time's Up!. **Lot 9 achevé (séances 54 et 55, 24 et 28 décembre)** : 26 fiches faites (17 écrans calculés, 5 simples, 4 sur mesure en attente de l'étape 12), 7 jeux écartés (Imagine, Moustache, Jericho, Dreams, Mediterráneo, Showtime, et La Famiglia faute de règle trouvée). **Plus aucune ligne `à lire` : l'étape 11 est finie.** Restent 33 lignes `fusion`, des rééditions à passer en alias d'un bloc.\n")
o.append("## Comment lire ce registre\n")
o.append("- **n°** : le rang de la ligne dans le fichier de Yanis (colonne `rang_liste`), qui sert de clé.\n- **État** : `à lire` (règle pas encore lue), `à trancher` (des points existent, mais l'utilité d'une aide au comptage est douteuse : règle à lire en premier), `écart proposé` (de mémoire, le jeu se gagne sans points : à confirmer règle en main), `fusion` (réédition ou série d'un jeu déjà présent : pas de nouvelle tuile, le titre s'ajoute à la recherche), `doublon` (déjà au catalogue sous le même titre).\n- **États à venir**, à écrire au fil des lots : `fiche faite` (avec l'identifiant de la fiche), `écarté` (avec le motif lu dans la règle), `fusionné` (avec la fiche qui porte le titre).\n- **Famille** : repère pour le choix du compteur, déduit des catégories du fichier (`plateau`, `cartes`, `feuille` pour les jeux à feuille à cocher, `guerre`, `ambiance`, `abstrait`).\n- **Lots** : le lot 0 réunit les jeux à trancher et les écarts proposés ; les lots 1 à 9 suivent l'ordre du fichier (choix de Yanis, 16 décembre), 70 jeux par lot. Ce sont des tranches de travail : tout est mis en ligne d'un bloc à la fin.\n- **Écran**, à écrire dans la note quand la règle est lue : `calculé` (l'app calcule à partir de ce qu'on compte sur la table), `sur mesure` (écran fait à la main, avec sa famille), `simple` (rien à calculer : dire pourquoi). Yanis veut un écran sur mesure pour le plus de jeux possible.\n")
o.append("## Décompte\n")
o.append("| État | Lignes |\n| --- | --- |")
for k in ('à faire', 'à trancher', 'écart proposé', 'écarté', 'fusion', 'fusionné', 'doublon', 'fiche faite'):
    if not cs[k]: continue
    o.append(f"| {'à lire' if k == 'à faire' else k} | {cs[k]} |")
o.append(f"| Total | {len(L)} |\n")
def table(ls, avec_etat=True):
    o.append("| n° | Titre | Année | État | Famille | Note |\n| --- | --- | --- | --- | --- | --- |")
    for l in ls:
        et = 'à lire' if l['st'] == 'à faire' else l['st']
        note = l['note']
        if l.get('ecran'): note = f"écran {l['ecran']} : {note}" if note else f"écran {l['ecran']}"
        if l.get('id'): note = f"`{l['id']}` {note}".strip()
        if l.get('lot0'): note = f"(lot 0) {note}"
        if l.get('src'): note = f"{note} [règle]({l['src']})"
        o.append(f"| {l['n']} | {propre(l['titre'])} | {l['an']} | {et} | {l['fam']} | {propre(note)} |")
    o.append("")
# Lot 0 : ses jeux tranchés (champ lot0), ses écarts et les rééditions écartées avec eux (hors lots 1 à 9, sauf celles
# écartées avec un jeu d'un lot, qui restent dans la section des rééditions).
AVEC_UN_LOT = {189}
lot0 = [l for l in L if l.get('lot0') or l['st'] == 'écarté' and l['lot'] in (0, '-') and l['n'] not in AVEC_UN_LOT
        or l.get('src') and l['st'] == 'fusion']
o.append(f"## Lot 0 : périmètre arrêté, règle lue ({len(lot0)} jeux)\n")
o.append("Yanis laisse à Claude le choix d'écarter un jeu qui ne demande pas vraiment de comptage de points. Les trois questions de la méthode : (a) la partie se termine-t-elle par une comparaison de points ? (b) y a-t-il quelque chose à additionner ou à retenir que le matériel ne fait pas seul ? (c) l'aide fait-elle gagner du temps ou évite-t-elle une erreur ? Une course à un seuil gagnée en jetons ou en pions posés devant soi est écartée ; une somme de valeurs différentes (cartes, villes, coûts) est gardée, comme Catane ou Android: Netrunner au catalogue. Les jeux de guerre à un seul marqueur de PV sont gardés dans la famille de l'écran de Twilight Struggle, parce que l'app y applique les seuils de fin du scénario.\n")
table(sorted(lot0, key=lambda l: ({'écarté': 0, 'fusion': 1}.get(l['st'], 2), l['n'])))
for k in range(1, 10):
    ls = [l for l in L if l['lot'] == k]
    o.append(f"## Lot {k} ({len(ls)} jeux, lignes {ls[0]['n']} à {ls[-1]['n']})\n")
    table(ls)
fus = [l for l in L if l['st'] in ('fusion', 'fusionné', 'doublon') or l['n'] in AVEC_UN_LOT]
o.append(f"## Rééditions, séries et doublons ({len(fus)} lignes)\n")
o.append("Décision de Yanis (16 décembre) : une seule tuile par jeu, qui répond aux deux titres dans la recherche. Si la règle lue montre un décompte différent, la ligne repasse en `à lire` et le jeu garde sa propre tuile.\n")
table(sorted(fus, key=lambda l: l['n']))
t = '\n'.join(o) + '\n'
assert chr(0x2013) not in t and chr(0x2014) not in t
open(sys.argv[2], 'w', encoding='utf-8').write(t)
print(len(t), 'caractères ;', t.count('\n'), 'lignes')
