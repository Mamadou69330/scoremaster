# Vérification des dessins de tuiles (étape 6), jouée par Claude dans un navigateur à la taille d'un iPhone.
# - à l'ouverture, seules les tuiles proches de l'écran portent leur dessin : les autres l'attendent (défilement fluide) ;
# - en descendant jusqu'à Z, les tuiles reçoivent leur dessin ; toutes celles qu'on voit en ont un, qui remplit la zone du visuel ;
# - le bandeau du nom est opaque ; une recherche montre aussitôt le dessin du jeu trouvé ;
# - la vignette carrée du jeu (page du jeu) porte le même dessin ; aucune erreur de console.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import json, os
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
_cat = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'donnees', 'catalogue.json'), encoding='utf-8'))
NB_JEUX = len(_cat['jeux'] if isinstance(_cat, dict) else _cat)  # le catalogue grandit avec l'extension
CAP = '/home/claude/verif/captures/'
erreurs = []

def verifier(condition, message):
    if not condition: erreurs.append(message)

with sync_playwright() as p:
    try: nav = p.chromium.launch()
    except Exception: nav = p.chromium.launch(channel='chrome')
    page = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block').new_page()
    page.on('console', lambda m: erreurs.append('console : ' + m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: erreurs.append('erreur de page : ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('.tuile svg.dessin')
    page.wait_for_timeout(300)

    total = page.locator('.tuile').count()
    dessinees = page.locator('.tuile svg.dessin').count()
    verifier(total == NB_JEUX, f'{total} tuiles au lieu de {NB_JEUX}')
    verifier(0 < dessinees < 80, f'{dessinees} tuiles dessinées dès l’ouverture : les dessins doivent attendre le défilement')
    page.screenshot(path=CAP + 'tuiles-haut.png')

    # Tout ce qui est à l'écran est dessiné, et le dessin remplit la zone du visuel.
    def controle_ecran(quoi):
        etat = page.evaluate('''() => [...document.querySelectorAll('.tuile')].filter((t) => {
            const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
        }).map((t) => {
            const v = t.querySelector('.visuel').getBoundingClientRect(); const s = t.querySelector('svg.dessin');
            const d = s ? s.getBoundingClientRect() : null;
            return { id: t.dataset.id, dessin: !!s, plein: !!d && Math.abs(d.width - v.width) < 1 && Math.abs(d.height - v.height) < 1,
                     bandeau: getComputedStyle(t.querySelector('.bandeau')).backgroundColor,
                     trait: s ? getComputedStyle(s).stroke : 'none' };
        })''')
        verifier(len(etat) > 0, f'{quoi} : aucune tuile à l’écran')
        for e in etat:
            verifier(e['dessin'], f"{quoi} : {e['id']} sans dessin à l’écran")
            verifier(e['plein'] or not e['dessin'], f"{quoi} : le dessin de {e['id']} ne remplit pas la tuile")
            verifier(e['bandeau'] == 'rgb(10, 14, 24)' or not e['dessin'], f"{quoi} : bandeau de {e['id']} pas opaque ({e['bandeau']})")
            verifier(e['trait'] == 'none', f"{quoi} : le dessin de {e['id']} hérite d’un trait ({e['trait']})")

    controle_ecran('ouverture')
    for lettre in ('l-M', 'l-Z'):
        page.evaluate(f"document.getElementById('{lettre}').scrollIntoView()")
        page.wait_for_timeout(400)
        controle_ecran(lettre)
        page.screenshot(path=CAP + f'tuiles-{lettre}.png')
    verifier(page.locator('.tuile svg.dessin').count() < NB_JEUX, 'toutes les tuiles sont dessinées sans avoir été vues')

    # Une seule lettre : des centaines de résultats, posés par tranches. Une saisie plus longue arrête les tranches
    # de la précédente ; à la fin, chaque jeu trouvé a une tuile, une seule fois, dans l'ordre de la recherche.
    page.evaluate('window.scrollTo(0, 0)')
    attendus = lambda q: page.evaluate('''async (q) => {
      const { chercher } = await import('./js/tri.js');
      const { app } = await import('./js/contexte.js');
      return chercher(app.jeux, [], q).jeux.map((j) => j.id);
    }''', q)
    page.fill('#recherche', 'a')
    verifier(0 < page.locator('.tuile').count() < len(attendus('a')), 'recherche « a » : les tuiles ne sont pas posées par tranches')
    page.wait_for_timeout(1200)
    ids = page.evaluate("[...document.querySelectorAll('.tuile')].map((t) => t.dataset.id)")
    verifier(ids == attendus('a'), f'recherche « a » : {len(ids)} tuiles, {len(attendus("a"))} attendues dans cet ordre')
    page.fill('#recherche', 'e')
    page.fill('#recherche', 'el')
    page.wait_for_timeout(1200)
    ids = page.evaluate("[...document.querySelectorAll('.tuile')].map((t) => t.dataset.id)")
    verifier(ids == attendus('el'), f'recherche « el » après « e » : {len(ids)} tuiles, {len(attendus("el"))} attendues')
    page.fill('#recherche', '')
    page.wait_for_timeout(300)
    verifier(page.locator('.tuile').count() == NB_JEUX, 'recherche vidée : la liste complète ne revient pas')
    controle_ecran('retour à la liste')

    page.fill('#recherche', 'wingspan')
    page.wait_for_timeout(300)
    controle_ecran('recherche')
    page.locator('.tuile').first.click()
    page.wait_for_selector('.vignette svg.dessin')
    page.screenshot(path=CAP + 'tuiles-page-jeu.png')
    nav.close()

print('\n'.join(erreurs) if erreurs else 'Dessins de tuiles : tout est bon.')
raise SystemExit(1 if erreurs else 0)
