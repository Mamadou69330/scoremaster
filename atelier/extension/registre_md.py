import json, sys, collections
L = json.load(open(sys.argv[1], encoding='utf-8'))
def propre(s): return s.replace(chr(0x2013), '-').replace(chr(0x2014), '-').replace('|', '/')
cs = collections.Counter(l['st'] for l in L)
o = []
o.append("# ScoreMaster - registre de l'extension du catalogue (724 jeux)\n")
o.append("Document de travail de Claude, ouvert le 16 décembre 2026 (séance 27). Il suit, jeu par jeu, la liste de 724 jeux déposée par Yanis dans le projet le 12 décembre (fichier CSV « 724 jeux sans doublons » et sa note de méthodologie). La feuille de route et la méthode sont dans `claude/scoremaster-journal.md`, section « Extension du catalogue ».\n")
o.append("**Ce premier tri est fait de mémoire, à partir des titres et des colonnes du fichier : aucune règle n'a encore été lue.** Chaque ligne passe par la lecture de sa règle avant de devenir une fiche ou d'être écartée (méthode dans le journal).\n")
o.append("## Comment lire ce registre\n")
o.append("- **n°** : le rang de la ligne dans le fichier de Yanis (colonne `rang_liste`), qui sert de clé.\n- **État** : `à lire` (règle pas encore lue), `à trancher` (des points existent, mais l'utilité d'une aide au comptage est douteuse : règle à lire en premier), `écart proposé` (de mémoire, le jeu se gagne sans points : à confirmer règle en main), `fusion` (réédition ou série d'un jeu déjà présent : pas de nouvelle tuile, le titre s'ajoute à la recherche), `doublon` (déjà au catalogue sous le même titre).\n- **États à venir**, à écrire au fil des lots : `fiche faite` (avec l'identifiant de la fiche), `écarté` (avec le motif lu dans la règle), `fusionné` (avec la fiche qui porte le titre).\n- **Famille** : repère pour le choix du compteur, déduit des catégories du fichier (`plateau`, `cartes`, `feuille` pour les jeux à feuille à cocher, `guerre`, `ambiance`, `abstrait`).\n- **Lots** : le lot 0 réunit les jeux à trancher et les écarts proposés ; les lots 1 à 9 suivent l'ordre du fichier (choix de Yanis, 16 décembre), 70 jeux par lot. Ce sont des tranches de travail : tout est mis en ligne d'un bloc à la fin.\n- **Écran**, à écrire dans la note quand la règle est lue : `calculé` (l'app calcule à partir de ce qu'on compte sur la table), `sur mesure` (écran fait à la main, avec sa famille), `simple` (rien à calculer : dire pourquoi). Yanis veut un écran sur mesure pour le plus de jeux possible.\n")
o.append("## Décompte du premier tri\n")
o.append("| État | Lignes |\n| --- | --- |")
for k in ('à faire', 'à trancher', 'écart proposé', 'fusion', 'doublon'):
    o.append(f"| {'à lire' if k == 'à faire' else k} | {cs[k]} |")
o.append(f"| Total | {len(L)} |\n")
def table(ls, avec_etat=True):
    o.append("| n° | Titre | Année | État | Famille | Note |\n| --- | --- | --- | --- | --- | --- |")
    for l in ls:
        et = 'à lire' if l['st'] == 'à faire' else l['st']
        o.append(f"| {l['n']} | {propre(l['titre'])} | {l['an']} | {et} | {l['fam']} | {propre(l['note'])} |")
    o.append("")
lot0 = [l for l in L if l['lot'] == 0]
o.append(f"## Lot 0 : périmètre à arrêter ({len(lot0)} jeux)\n")
o.append("Règles à lire en premier. Yanis laisse à Claude le choix d'écarter un jeu qui ne demande pas vraiment de comptage de points.\n")
table(sorted(lot0, key=lambda l: (l['st'], l['n'])))
for k in range(1, 10):
    ls = [l for l in L if l['lot'] == k]
    o.append(f"## Lot {k} ({len(ls)} jeux, lignes {ls[0]['n']} à {ls[-1]['n']})\n")
    table(ls)
fus = [l for l in L if l['st'] in ('fusion', 'doublon')]
o.append(f"## Rééditions, séries et doublons ({len(fus)} lignes)\n")
o.append("Décision de Yanis (16 décembre) : une seule tuile par jeu, qui répond aux deux titres dans la recherche. Si la règle lue montre un décompte différent, la ligne repasse en `à lire` et le jeu garde sa propre tuile.\n")
table(sorted(fus, key=lambda l: l['n']))
t = '\n'.join(o) + '\n'
assert chr(0x2013) not in t and chr(0x2014) not in t
open(sys.argv[2], 'w', encoding='utf-8').write(t)
print(len(t), 'caractères ;', t.count('\n'), 'lignes')
