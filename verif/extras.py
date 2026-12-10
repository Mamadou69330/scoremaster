# Vérification jouée par Claude dans un navigateur à la taille d'un iPhone (Playwright pour Python, Chrome).
# Avant de lancer : servir le dossier de l'app sur http://localhost:8765/ (python3 -m http.server 8765)
# et adapter les chemins /home/claude/… à la session en cours. Sans effet sur l'app : ce dossier n'est pas mis en cache.
# Vérifications complémentaires : mode clair, petit écran, hors ligne, mise à jour, anciens favoris.
import re, shutil
from playwright.sync_api import sync_playwright
from parcours import lancer, cap, creer_joueur, taper, erreurs, URL

def debordement(page):
    return page.evaluate("document.documentElement.scrollWidth - window.innerWidth")

with sync_playwright() as p:
    # ——— Mode clair, 390 × 844 ———
    nav, ctx, page = lancer(p, 'light')
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo', 'Inès', 'Maximilien-Alexandre']:
        creer_joueur(page, nom)
    cap(page, 'c1-clair-joueurs')
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'point salad'); page.locator('.tuile').first.click()
    cap(page, 'c2-clair-jeu')
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Camille', 'Hugo', 'Inès', 'Maximilien']:
        page.locator('.puce-joueur', has_text=nom).click()
    cap(page, 'c3-clair-lancement')
    assert debordement(page) <= 0, 'débordement horizontal au lancement'
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.score-ligne')
    for s in ['112', '98', '87', '-5']:
        taper(page, s)
        if s.startswith('-'): page.locator('.pave button', has_text='+/−').click()
        page.get_by_role('button', name='Suivant').click()
    cap(page, 'c4-clair-comptage')
    assert page.locator('.score-ligne .valeur').all_inner_texts() == ['112', '98', '87', '-5'], page.locator('.score-ligne .valeur').all_inner_texts()
    page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.podium')
    cap(page, 'c5-clair-fin')
    assert debordement(page) <= 0
    page.locator('.entete-jeu .bouton-icone').first.click()
    page.click('.onglets [data-onglet="historique"]'); cap(page, 'c6-clair-historique')
    page.click('.onglets [data-onglet="joueurs"]'); page.locator('.ligne', has_text='Maximilien').click(); cap(page, 'c7-clair-fiche')
    assert debordement(page) <= 0
    page.click('.onglets [data-onglet="reglages"]'); cap(page, 'c8-clair-reglages')
    nav.close()

    # ——— Petit écran, 375 × 667, six joueurs ———
    nav, ctx, page = lancer(p, 'dark', 375, 667)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Ana', 'Bob', 'Chloé', 'Dan', 'Eve', 'Fred']:
        creer_joueur(page, nom)
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'between two cities'); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Ana', 'Bob', 'Chloé', 'Dan', 'Eve', 'Fred']:
        page.locator('.puce-joueur', has_text=nom).click()
    cap(page, 'p1-petit-lancement')
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.score-ligne')
    for s in ['12', '30', '66', '8', '41', '25']:
        taper(page, s); page.get_by_role('button', name='Suivant').click()
    page.locator('.score-ligne').nth(5).click()
    cap(page, 'p2-petit-comptage')
    b = page.locator('.barre-action').bounding_box()
    assert b['y'] + b['height'] <= 667.5, 'la barre d’action sort de l’écran'
    page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.podium')
    cap(page, 'p3-petit-fin')
    page.screenshot(path='/home/claude/verif/captures/p4-petit-fin-entiere.png', full_page=True)
    assert debordement(page) <= 0
    nav.close()

    # ——— Hors ligne, puis mise à jour ———
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.evaluate("navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 800)))")
    ctx.set_offline(True)
    page.reload(); page.wait_for_selector('.tuile')
    assert page.locator('.tuile').count() >= 300
    page.click('.onglets [data-onglet="joueurs"]'); creer_joueur(page, 'Hors Ligne')
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'glass road'); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    page.locator('.puce-joueur', has_text='Hors Ligne').click()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.score-ligne')
    taper(page, '77'); page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.classement')
    polices = page.evaluate("[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).sort().join()")
    assert 'Bricolage' in polices and 'Instrument' in polices, polices
    page.locator('.entete-jeu .bouton-icone').first.click()
    page.click('.onglets [data-onglet="reglages"]')
    assert 'Oui : l’app s’ouvre sans réseau' in page.locator('#vue-reglages').inner_text()
    cap(page, 'h1-hors-ligne-reglages')
    ctx.set_offline(False)
    # Nouvelle version : on change le numéro dans sw.js, l'app la propose
    sw = '/home/claude/scoremaster/sw.js'
    shutil.copy(sw, '/tmp/sw.js.orig')
    try:
        src = open(sw).read()
        open(sw, 'w').write(re.sub(r"scoremaster-(\d{4}-\d{2}-\d{2})-\d+", r"scoremaster-\1-99", src))
        page.get_by_role('button', name='Chercher une mise à jour').click()
        page.wait_for_selector('#bandeau-maj:not([hidden])', timeout=10000)
        cap(page, 'h2-nouvelle-version')
        with page.expect_navigation():
            page.click('#appliquer-maj')
        page.wait_for_selector('.tuile')
        caches = page.evaluate("caches.keys()")
        assert len(caches) == 1 and caches[0].endswith('-99'), caches
        assert page.locator('#bandeau-maj').is_hidden()
        page.click('.onglets [data-onglet="historique"]')
        assert page.locator('.ligne-partie').count() == 1, 'la partie a disparu après la mise à jour'
    finally:
        shutil.copy('/tmp/sw.js.orig', sw)
    nav.close()

    # ——— Favoris de l'étape 2 repris ———
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.evaluate("localStorage.setItem('scoremaster.favoris', JSON.stringify(['skyjo', 'azul'])); localStorage.setItem('scoremaster.demoEnCours', 'true')")
    page.reload(); page.wait_for_selector('#favoris .tuile')
    assert page.locator('#favoris .tuile').count() == 2
    assert page.evaluate("localStorage.getItem('scoremaster.favoris')") is None
    assert page.locator('.tuile .en-cours').count() == 0
    page.reload(); page.wait_for_selector('#favoris .tuile')
    assert page.locator('#favoris .tuile').count() == 2
    nav.close()

    print('EXTRAS OK')
    print('Console :', erreurs if erreurs else 'aucune erreur ni avertissement')
