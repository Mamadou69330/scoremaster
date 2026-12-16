# Écran calculé (extension du catalogue, étape 10), joué dans un navigateur à la taille d'un iPhone.
# Le catalogue servi est modifié au vol (aucun fichier touché) : la fiche de 7 Wonders Duel reçoit des lignes à recette
# (1 point par 3 pièces, une majorité, une case, un barème) pour éprouver l'écran avant les vraies fiches de l'extension.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import json, sys
from playwright.sync_api import sync_playwright
# Les aides de verif/gabarits.py (lancer, cap, joueur, partie, saisir, totaux, controle, erreurs), sans jouer son parcours.
exec(open('verif/gabarits.py', encoding='utf-8').read().split('def principal')[0])

LIGNES = [
    {'id': 'civils', 'nom': 'Bâtiments civils'},
    {'id': 'pieces', 'nom': 'Pièces', 'calcul': {'type': 'par', 'taille': 3}},
    {'id': 'flotte', 'nom': 'Flotte', 'calcul': {'type': 'majorite', 'points': [6, 3]}},
    {'id': 'route', 'nom': 'Plus longue route', 'calcul': {'type': 'case', 'valeur': 10}},
    {'id': 'serie', 'nom': 'Série', 'calcul': {'type': 'bareme', 'points': [0, 1, 3, 6, 10, 15]}},
    {'id': 'prets', 'nom': 'Prêts', 'moins': True, 'calcul': {'type': 'fois', 'valeur': 15}},
]

def catalogue_modifie(route):
    rep = route.fetch()
    texte = rep.text()
    lignes = []
    for l in texte.split('\n'):
        if '"id":"7-wonders-duel"' in l:
            j = json.loads(l.rstrip(','))
            j['lignes'] = LIGNES
            j['joueurs'] = [2, 4]
            l = json.dumps(j, ensure_ascii=False) + (',' if l.rstrip().endswith(',') else '')
        lignes.append(l)
    route.fulfill(response=rep, body='\n'.join(lignes))

with sync_playwright() as p:
    for (w, hgt) in ((390, 844), (320, 568)):
        nav = p.chromium.launch(channel='chrome')
        # Sans service worker : sinon il sert le catalogue de son cache et la route ne le voit pas.
        ctx = nav.new_context(viewport={'width': w, 'height': hgt}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris', service_workers='block')
        page = ctx.new_page()
        page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
        page.route('**/donnees/catalogue.json', catalogue_modifie)
        page.goto('http://localhost:8765/')
        page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="joueurs"]')
        for n in ('Ana', 'Bilal', 'Chloé'): joueur(page, n)
        try:
            partie(page, '7 wonders duel', ['Ana', 'Bilal', 'Chloé'])
        except Exception:
            page.screenshot(path=CAP + 'calcule-echec.png'); raise
        # Ligne par ligne, chaque joueur : civils, pièces, flotte, route, série, prêts.
        saisir(page, [10, 8, 7, 14, 5, 9, 4, 4, 1, 1, 0, 0, 3, 7, 2, 0, 1, 0])
        t = totaux(page)
        # Ana 10 + 4 (14 pièces) + 4 (flotte partagée 6 + 3) + 10 + 6 ; Bilal 8 + 1 + 4 + 15 - 15 ; Chloé 7 + 3 + 0 + 3.
        attendu = [34, 13, 13]
        if t != attendu: erreurs.append(f'{w}x{hgt} totaux {t} au lieu de {attendu}')
        controle(page, f'calcule-{w}')
        cap(page, f'calcule-{w}')
        page.reload(); page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', '7 wonders duel'); page.locator('.tuile').first.click()
        page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-gabarit')
        if totaux(page) != attendu: erreurs.append(f'{w}x{hgt} totaux perdus au rechargement')
        nav.close()

print('\n'.join(erreurs) if erreurs else 'calcule : RAS')
sys.exit(1 if erreurs else 0)
