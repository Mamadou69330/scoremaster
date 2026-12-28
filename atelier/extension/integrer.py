"""Verse les fiches de l'extension (fiches.py) dans donnees/catalogue.json et tient le registre à jour.

Usage, depuis la racine du dépôt : python3 atelier/extension/integrer.py
- chaque fiche de FICHES remplace ou rejoint le catalogue (clé : id) ; ALIAS ajoute des titres à la recherche d'une
  fiche des 300 premiers jeux, RETOUCHES y remplace des champs (réédition) ; le catalogue est retrié de A à Z
  par js/tri.js (même ordre que l'accueil) et réécrit une fiche par ligne ;
- le registre (atelier/extension/registre.json) passe la ligne n de la fiche à « fiche faite » (champ id),
  chaque entrée de FUSIONS à « fusionné » (champ id : la fiche qui porte son titre en alias),
  et chaque entrée de ECARTS à « écarté » avec son motif et sa source.
Les champs n et ecran de FICHES restent dans l'atelier : ils ne vont pas au catalogue. Une fiche dont l'écran est
fait à la main (ecran='fait main', étape 12) n'y verse que son identité et son thème : son module porte la règle.
"""
import json, os, subprocess, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
sys.path.insert(0, ICI)
from fiches import FICHES, ECARTS, FUSIONS, ALIAS, RETOUCHES  # noqa: E402

ORDRE = ['id', 'nom', 'en', 'alias', 'categorie', 'mode', 'sens', 'annee', 'decompte', 'picto', 'couleur', 'gabarit', 'seuil',
         'depasse', 'nbManches', 'lignes', 'max', 'paliers', 'joueurs', 'equipes', 'theme', 'rappel', 'source']


# Champs que porte le module d'un écran fait à la main (étape 12) : la fiche du catalogue ne les garde pas.
FAIT_MAIN = {'gabarit', 'seuil', 'depasse', 'nbManches', 'lignes', 'max', 'paliers', 'joueurs', 'equipes', 'rappel', 'source'}


def fiche_catalogue(f):
    if f.get('ecran') == 'fait main': f = {k: v for k, v in f.items() if k not in FAIT_MAIN}  # la fiche provisoire reste dans l'atelier
    elif f.get('lignes') and not f.get('gabarit'): f = {**f, 'gabarit': 'categories'}  # l'écran calculé
    sortie = {k: f[k] for k in ORDRE if k in f and f[k] is not None}
    inconnus = set(f) - set(ORDRE) - {'n', 'ecran', 'scene'}
    if inconnus: raise SystemExit(f"{f['id']} : champs inconnus {sorted(inconnus)}")
    return sortie


def scenes():
    """Recopie la scène de chaque fiche dans atelier/scenes.py (une ligne par jeu, remplacée si elle existe)."""
    chemin = os.path.join(RACINE, 'atelier', 'scenes.py')
    lignes = open(chemin, encoding='utf-8').read().split('\n')
    ids = {f['id'] for f in FICHES if f.get('scene')}
    lignes = [l for l in lignes if not any(l.startswith(repr(i) + ':') for i in ids)]
    fin = max(i for i, l in enumerate(lignes) if l.strip() == '}')
    neuves = [f"{f['id']!r}: {f['scene']!r}," for f in FICHES if f.get('scene')]
    lignes[fin:fin] = neuves
    open(chemin, 'w', encoding='utf-8').write('\n'.join(lignes))


def anciens_retouches(j):
    """Une fiche des 300 premiers jeux qui reçoit une réédition : titres en plus, champs remplacés."""
    if j['id'] not in ALIAS and j['id'] not in RETOUCHES: return j
    if j['id'] in {f['id'] for f in FICHES}: raise SystemExit(f"{j['id']} : ALIAS et RETOUCHES ne visent que les 300 premiers jeux")
    j = {**j, **RETOUCHES.get(j['id'], {})}
    if j['id'] in ALIAS:
        # Titre par titre : l'atelier se relance à chaque retouche, un titre déjà là ne s'ajoute pas une fois de plus.
        titres = [t for bloc in (j.get('alias'), ALIAS[j['id']]) if bloc for t in bloc.split(' · ') if t]
        j['alias'] = ' · '.join(dict.fromkeys(titres))
    inconnus = set(j) - set(ORDRE)
    if inconnus: raise SystemExit(f"{j['id']} : champs inconnus {sorted(inconnus)}")
    return {k: j[k] for k in ORDRE if k in j}


def trier(jeux):
    script = ("import { comparerJeux } from './js/tri.js';"
              "let s='';process.stdin.on('data',(d)=>s+=d).on('end',()=>{"
              "const j=JSON.parse(s);j.sort(comparerJeux);process.stdout.write(JSON.stringify(j.map((x)=>x.id)));});")
    r = subprocess.run(['node', '--input-type=module', '-e', script], input=json.dumps(jeux), capture_output=True,
                       text=True, cwd=RACINE, check=True)
    rang = {i: k for k, i in enumerate(json.loads(r.stdout))}
    return sorted(jeux, key=lambda j: rang[j['id']])


def main():
    chemin = os.path.join(RACINE, 'donnees', 'catalogue.json')
    cat = json.load(open(chemin, encoding='utf-8'))
    ids = [f['id'] for f in FICHES]
    if len(set(ids)) != len(ids): raise SystemExit('identifiant en double dans fiches.py')
    anciens = {j['id'] for j in cat}
    nouveaux = {f['id']: fiche_catalogue(f) for f in FICHES}
    cat = [nouveaux.pop(j['id'], j) for j in cat] + list(nouveaux.values())
    cat = [anciens_retouches(j) for j in cat]
    cat = trier(cat)
    open(chemin, 'w', encoding='utf-8').write(
        '[\n' + ',\n'.join(json.dumps(j, ensure_ascii=False, separators=(',', ':')) for j in cat) + '\n]\n')

    chemin_r = os.path.join(ICI, 'registre.json')
    reg = json.load(open(chemin_r, encoding='utf-8'))
    par_n = {l['n']: l for l in reg}
    for f in FICHES:
        l = par_n[f['n']]
        l['st'] = 'fiche faite'
        l['id'] = f['id']
        l['ecran'] = f.get('ecran', 'calculé')
        l['src'] = f['source']
    for n, id_fiche in FUSIONS.items():
        l = par_n[n]
        if id_fiche not in {f['id'] for f in FICHES} | anciens: raise SystemExit(f'fusion {n} : fiche {id_fiche} inconnue')
        l['st'] = 'fusionné'
        l['id'] = id_fiche
    for n, (motif, source) in ECARTS.items():
        l = par_n[n]
        l['st'] = 'écarté'
        l['note'] = motif
        l['src'] = source
    open(chemin_r, 'w', encoding='utf-8').write('[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False) for l in reg) + '\n]\n')
    scenes()
    neufs = sum(1 for i in ids if i not in anciens)
    print(f'{len(cat)} jeux au catalogue ({neufs} fiches nouvelles, {len(ids) - neufs} remplacées) ; {len(ECARTS)} écarts notés.')


if __name__ == '__main__':
    main()
