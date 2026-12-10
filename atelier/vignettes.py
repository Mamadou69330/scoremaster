#!/usr/bin/env python3
"""Fabrique donnees/vignettes.json (un dessin de tuile par jeu) a partir de scenes.py.

    python3 atelier/vignettes.py            ecrit donnees/vignettes.json
    python3 atelier/vignettes.py planche    ecrit aussi atelier/planche.html (toutes les tuiles, pour les regarder)
    python3 atelier/vignettes.py sujets     ecrit atelier/sujets.html (chaque brique de dessin, seule)

Pour retoucher une tuile : changer sa ligne dans scenes.py, relancer, puis `npm test`.
"""
import inspect, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dessin
from dessin import FONDS, SUJETS, G, couleur

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def appeler(f, args, jeu):
    params = list(inspect.signature(f).parameters.values())
    if len(args) > len(params): raise ValueError('trop de reglages pour %s' % f.__name__)
    vals = []
    for i, p in enumerate(params):
        brut = args[i] if i < len(args) and args[i] != '' else None
        if isinstance(p.default, (int, float)): vals.append(p.default if brut is None else float(brut))
        else: vals.append(couleur(p.default if brut is None else brut, jeu))
    return f(*vals)

def composer(scene, jeu):
    """Une ligne de scenes.py -> le contenu du SVG."""
    dessin.semer(jeu['id'])
    morceaux = [m.strip() for m in scene.split('|')]
    nom, _, reglages = morceaux[0].partition(':')
    if nom not in FONDS: raise ValueError('fond inconnu : ' + nom)
    sortie = appeler(FONDS[nom], reglages.split(',') if reglages else [], jeu)
    for m in morceaux[1:]:
        quoi, _, place = m.partition('@')
        nom, _, reglages = quoi.partition(':')
        if nom not in SUJETS: raise ValueError('sujet inconnu : ' + nom)
        f = SUJETS[nom]
        forme = appeler(f, reglages.split(',') if reglages else [], jeu)
        p = [float(v) for v in place.split(',')] if place else []
        x, y = (p + [32, 54 if f.debout else 28])[:2] if len(p) < 2 else p[:2]
        s = p[2] if len(p) > 2 else 1
        rot = p[3] if len(p) > 3 else 0
        sortie += G(forme, x, y, abs(s), rot, miroir=s < 0)
    return sortie

def catalogue():
    with open(os.path.join(RACINE, 'donnees', 'catalogue.json'), encoding='utf-8') as f: jeux = json.load(f)
    for j in jeux:
        t = j.get('theme') or {}
        j['F'] = (t.get('fond') or j['couleur']).upper()
        j['A'] = (t.get('accent') or '#F2C14E').upper()
    return jeux

def page(titre, cases):
    return ('<!doctype html><meta charset="utf-8"><title>%s</title><style>body{margin:0;background:#0B1F45;color:#F2EEE4;font:11px/1.2 system-ui,sans-serif}'
            '.g{display:grid;grid-template-columns:repeat(10,112px);gap:8px;padding:10px}.t{border-radius:12px;overflow:hidden;background:#0A0E18}'
            '.t svg{display:block;width:112px;height:104px}.t div{padding:5px 7px;height:30px;overflow:hidden}</style><div class="g">%s</div>'
            % (titre, ''.join('<div class="t"><svg viewBox="0 0 64 60" preserveAspectRatio="xMidYMid slice">%s</svg><div>%s</div></div>' % c for c in cases)))

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ''
    if mode == 'sujets':
        jeu = dict(id='essai', F='#2A4A7A', A='#F2C14E')
        cases = []
        for nom, f in SUJETS.items():
            dessin.semer(nom)
            cases.append((dessin.plein('#55708F') + dessin.R(-30, 54, 124, 20, '#46607C') + G(appeler(f, [], jeu), 32, 54 if f.debout else 28), nom))
        for nom, f in FONDS.items(): cases.append((appeler(f, [], jeu), 'fond ' + nom))
        open(os.path.join(RACINE, 'atelier', 'sujets.html'), 'w', encoding='utf-8').write(page('Sujets', cases))
        return
    from scenes import SCENES
    jeux = catalogue()
    inconnus = set(SCENES) - {j['id'] for j in jeux}
    if inconnus: raise SystemExit('scenes sans jeu : %s' % sorted(inconnus))
    sortie, cases, manquants = {}, [], []
    for j in jeux:
        if j['id'] not in SCENES: manquants.append(j['id']); continue
        try: sortie[j['id']] = composer(SCENES[j['id']], j)
        except Exception as e: raise SystemExit('%s : %s' % (j['id'], e))
        cases.append((sortie[j['id']], j['nom']))
    with open(os.path.join(RACINE, 'donnees', 'vignettes.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in sortie.items()) + '\n}\n')
    print('%d dessins, %d jeux sans dessin, %d Ko' % (len(sortie), len(manquants), os.path.getsize(os.path.join(RACINE, 'donnees', 'vignettes.json')) // 1024))
    if manquants: print('sans dessin :', ' '.join(manquants))
    if mode == 'planche': open(os.path.join(RACINE, 'atelier', 'planche.html'), 'w', encoding='utf-8').write(page('Planche des tuiles', cases))

if __name__ == '__main__': main()
