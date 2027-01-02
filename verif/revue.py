# Revue de tous les écrans de comptage (étape 13), jouée par Claude dans un navigateur : chaque jeu du catalogue, écrans
# faits à la main compris, est ouvert à sa plus grande tablée (huit joueurs au plus) puis à la plus petite, sans passer
# par les tuiles (une seconde pour quatre jeux). Relevé : débordement en largeur, titre coupé, titre sur le motif de
# l'en-tête, total sorti de son onglet, bouton du bas sur deux lignes ou caché, valeur brute affichée, erreur de console.
# Usage : python3 verif/revue.py [largeur×hauteur] [id …] (sans taille : 390x844, 375x667 et 320x568).
# Avant de lancer : servir l'app sur http://localhost:8765/. Avec un ou plusieurs id, une capture par jeu et par taille.
import collections, json, re, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
NOMS = ['Alexandre', 'Bob', 'Clémentine', 'Dan', 'Ève', 'Maximilien', 'Gus', 'Hélène']

OUVRIR = """async ([id, grande]) => {
  const { app, jeuDe } = await import('./js/contexte.js'); const { nav } = await import('./js/navigation.js');
  const { departDuJeu, moduleDuJeu, refusTablee, parEquipes } = await import('./js/jeux/index.js'); const { pageComptage } = await import('./js/ecrans/partie.js');
  const jeu = jeuDe(id); const ids = app.depot.joueurs().map((j) => j.id);
  const [min, max] = moduleDuJeu(jeu).joueurs ?? jeu.joueurs ?? [2, 4];
  const seuls = (n) => ids.slice(0, n).map((j) => ({ joueurs: [j] }));
  const duos = (n) => Array.from({ length: n / 2 }, (_, i) => ({ joueurs: [ids[i], ids[i + n / 2]] }));
  const n = grande ? Math.min(8, max) : min;
  const essais = [seuls(n), ...(n % 2 ? [] : [duos(n)]), duos(4)];
  const tablee = essais.find((t) => t.length && !refusTablee(jeu, t));
  if (!tablee) return 'aucune tablée permise';
  const { module, detail } = departDuJeu(jeu, tablee.length, {});
  const p = await app.depot.lancerPartie({ jeu: id, sens: jeu.sens, module: module.id, participants: tablee, detail });
  nav.ouvrir(pageComptage(p.id)); window.__partie = p.id; return null;
}"""
MESURER = """async () => {
  await document.fonts.ready; const s = [];
  const visible = (e) => e && e.offsetParent !== null;
  if (document.documentElement.scrollWidth > innerWidth) s.push('débordement en largeur');
  const t = document.querySelector('.entete-jeu .titre');
  if (!t) return ['pas d’en-tête'];
  if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 2) s.push('titre coupé');
  const motif = getComputedStyle(document.querySelector('.entete-jeu'), '::after');
  const r = document.createRange(); r.selectNodeContents(t); const droite = Math.max(...[...r.getClientRects()].map((x) => x.right));
  const cache = parseFloat(document.querySelector('.entete-jeu').style.getPropertyValue('--motif-cache')) || 0;
  if (motif.display !== 'none' && motif.backgroundImage !== 'none' && droite > innerWidth - 112 + cache) s.push('titre sur le motif');
  for (const e of document.querySelectorAll('.lc-onglet')) if (visible(e)) for (const c of e.children) {
    const a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
    if (visible(c) && (b.right > a.right + 1 || b.left < a.left - 1 || b.bottom > a.bottom + 1)) { s.push('sort de son onglet'); break; }
  }
  const pied = [...document.querySelectorAll('.barre-action button')].filter(visible);
  for (const b of pied) {
    const x = b.getBoundingClientRect();
    if (x.bottom > innerHeight + 1) s.push('bouton du bas hors de l’écran');
    if (b.scrollWidth > b.clientWidth + 1) s.push('bouton du bas coupé');
    const l = document.createRange(); l.selectNodeContents(b); const hauts = new Set([...l.getClientRects()].filter((q) => q.width > 2 && q.height < 40).map((q) => Math.round(q.top / 12)));
    // « Décompte final » tient sur deux lignes depuis l'étape 6 : vu et accepté par Yanis.
    if (b.childElementCount === 0 && hauts.size > 1 && b.textContent !== 'Décompte final') s.push('bouton du bas sur deux lignes');
  }
  if (/\\b(null|undefined|NaN)\\b/.test(document.body.innerText)) s.push('valeur brute affichée');
  return [...new Set(s)];
}"""
FERMER = "async () => { const { app } = await import('./js/contexte.js'); const { nav } = await import('./js/navigation.js'); nav.retourRacine(); if (window.__partie) await app.depot.supprimerPartie(window.__partie); window.__partie = null; }"

def principal():
    tailles = [tuple(map(int, a.split('x'))) for a in sys.argv[1:] if re.fullmatch(r'\d+x\d+', a)] or [(390, 844), (375, 667), (320, 568)]
    voulus = [a for a in sys.argv[1:] if not re.fullmatch(r'\d+x\d+', a)]
    jeux = json.load(open('donnees/catalogue.json', encoding='utf-8'))
    ids = [j['id'] for j in jeux if not voulus or j['id'] in voulus]
    total = 0
    with sync_playwright() as p:
        nav = p.chromium.launch(channel='chrome')
        for w, h in tailles:
            releve, erreurs = collections.defaultdict(list), []
            page = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if voulus else 1, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', service_workers='block').new_page()
            page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
            page.on('pageerror', lambda e: erreurs.append(str(e)))
            page.goto(URL); page.wait_for_selector('.tuile')
            page.evaluate("async (noms) => { const { app } = await import('./js/contexte.js'); for (const nom of noms) await app.depot.creerJoueur({ nom }); }", NOMS)
            encoche = (47, 34) if h > 700 else (20, 0)
            page.add_style_tag(content=f':root {{ --haut: {encoche[0]}px !important; --bas: {encoche[1]}px !important; }}')
            for i in ids:
                for grande in (True, False):
                    avant = len(erreurs)
                    try:
                        refus = page.evaluate(OUVRIR, [i, grande])
                        if refus: releve[refus].append(i); continue
                        page.wait_for_timeout(60)
                        for s in page.evaluate(MESURER): releve[s].append(i)
                        if voulus: page.wait_for_timeout(250); page.screenshot(path=f'{CAP}rev-{w}-{i}-{"max" if grande else "min"}.png')
                    except Exception as e: releve['échec : ' + str(e).splitlines()[0][:110]].append(i)
                    if len(erreurs) > avant: releve['erreur de console : ' + erreurs[-1][:90]].append(i)
                    page.evaluate(FERMER)
            print(f'--- {w} × {h} : {len(ids)} jeux')
            for s, qui in sorted(releve.items(), key=lambda x: -len(x[1])):
                qui = list(dict.fromkeys(qui)); total += len(qui)
                print(f'{s} ({len(qui)}) : {" ".join(qui)}')
        nav.close()
    print('Rien à signaler.' if not total else f'{total} signalement(s).')

if __name__ == '__main__':
    principal()
