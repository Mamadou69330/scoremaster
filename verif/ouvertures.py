# Vérification des fiches du catalogue (étape 6), jouée par Claude dans un navigateur à la taille d'un iPhone :
# chaque jeu dont la fiche est faite (champ « source ») s'ouvre avec une tablée permise, dans son thème, sans rien qui déborde ;
# les noms de lignes tiennent dans le tableau (un nom sur trois lignes ou plus est signalé par un AVIS, sans échec). Une capture par jeu dans /home/claude/verif/captures/ouv-<id>.png.
# Usage : python3 verif/ouvertures.py [id …] (sans argument : toutes les fiches faites). App servie sur http://localhost:8765/.
# Par tranche, pour un catalogue de près de mille jeux : python3 verif/ouvertures.py 0:150 (fiches 0 à 149 de la liste).
import json, re, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
NOMS = ['Ana', 'Bob', 'Cléo', 'Dan']  # quatre : Mah-jong et les jeux par équipes en demandent quatre
SUR_MESURE = {'skyjo', 'chateau-combo'}

def principal():
    jeux = json.loads(open('donnees/catalogue.json', encoding='utf-8').read())
    tranche = next((a for a in sys.argv[1:] if re.fullmatch(r'\d*:\d*', a)), None)
    voulus = set(a for a in sys.argv[1:] if a != tranche)
    cibles = [j for j in jeux if j.get('source') and j['id'] not in SUR_MESURE and (not voulus or j['id'] in voulus)]
    if tranche:
        de, a = (int(x) if x else None for x in tranche.split(':'))
        cibles = cibles[de:a]
    soucis, erreurs, avis = [], [], []
    with sync_playwright() as p:
        nav = p.chromium.launch(channel='chrome')
        ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', service_workers='block')
        page = ctx.new_page()
        page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: erreurs.append(str(e)))
        page.goto(URL); page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="joueurs"]')
        for nom in NOMS:
            page.get_by_role('button', name='Nouveau joueur').first.click(); page.fill('#nom-joueur', nom)
            page.get_by_role('button', name='Créer le joueur').click(); page.wait_for_selector('.voile', state='detached')
        for j in cibles:
            mini, maxi = j.get('joueurs', [2, 4])
            nb = min(len(NOMS), max(mini, min(3, maxi)))
            try:
                page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', j['nom']); page.locator('.tuile').first.click()
                page.get_by_role('button', name='Nouvelle partie').click()
                for i, nom in enumerate(NOMS):
                    puce = page.locator('.puce-joueur', has_text=nom).first
                    coche = 'coche' in (puce.get_attribute('class') or '')
                    if coche != (i < nb): puce.click()
                page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.entete-jeu', timeout=5000)
                page.wait_for_timeout(250)
                etat = page.evaluate("""async () => { await document.fonts.ready;
                  const coupes = [...document.querySelectorAll('.jeu-gabarit th, .jeu-gabarit .g-nom-ligne, .jeu-gabarit td:first-child')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
                  const brut = /\\b(null|undefined|NaN)\\b/.test((document.querySelector('.jeu-gabarit') ?? document.body).innerText ?? '');
                  const longs = [...document.querySelectorAll('.g-rangs .g-libelle')].filter((e) => e.getBoundingClientRect().height >= 3 * (parseFloat(getComputedStyle(e).lineHeight) || 14) - 1).map((e) => e.textContent.trim());
                  return { jeu: document.documentElement.dataset.jeu, deborde: document.documentElement.scrollWidth > innerWidth, coupes, brut, longs }; }""")
                if etat['longs']: avis.append(f"{j['id']} : nom sur trois lignes {etat['longs'][:4]}")
                if not etat['jeu']: soucis.append(f"{j['id']} : thème non posé")
                if etat['deborde']: soucis.append(f"{j['id']} : l’écran déborde en largeur")
                if etat['brut']: soucis.append(f"{j['id']} : une valeur brute (null, undefined, NaN) est affichée")
                if etat['coupes']: soucis.append(f"{j['id']} : textes coupés {etat['coupes'][:4]}")
                page.screenshot(path=f"{CAP}ouv-{j['id']}.png")
                page.get_by_role('button', name='Menu du jeu').click()
                page.get_by_role('button', name='Abandonner la partie').click()
                page.locator('.fenetre').get_by_role('button', name='Abandonner').click()
                page.wait_for_selector('.entete-jeu', state='detached'); page.wait_for_timeout(150)
            except Exception as e:
                soucis.append(f"{j['id']} : {str(e).splitlines()[0][:140]}")
                page.goto(URL); page.wait_for_selector('.tuile')
        nav.close()
    for a in avis: print('AVIS', a)
    for s in soucis: print('SOUCI', s)
    for e in erreurs[:10]: print('ERREUR console', e[:200])
    print(f'{len(cibles)} fiches ouvertes, {len(soucis)} souci(s), {len(erreurs)} erreur(s) de console.')
    if soucis or erreurs: sys.exit(1)

if __name__ == '__main__':
    principal()
