# Vérification jouée par Claude dans un navigateur à la taille d'un iPhone (Playwright pour Python).
# Avant de lancer : servir le dossier de l'app sur http://localhost:8765/ (python3 -m http.server 8765)
# et adapter les chemins /home/claude/… à la session en cours. Sans effet sur l'app : ce dossier n'est pas mis en cache.
# Étape 4, outils de table : lancer de dés, pile ou face, minuteur, tirage au sort, partie lancée après un tirage,
# sons coupés, mode clair, petit écran, animations réduites, hors ligne. Usage : python3 outils.py
import re
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []

def lancer(p, scheme='dark', w=390, h=844, calme=False):
    nav = p.chromium.launch()
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme=scheme,
                          locale='fr-FR', timezone_id='Europe/Paris', reduced_motion='reduce' if calme else 'no-preference')
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    return nav, ctx, page

def cap(page, nom):
    page.wait_for_timeout(250)
    page.screenshot(path=CAP + nom + '.png')

def creer_joueurs(page, noms):
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in noms:
        page.get_by_role('button', name='Nouveau joueur').first.click()
        page.fill('#nom-joueur', nom)
        page.get_by_role('button', name='Créer le joueur').click()
        page.wait_for_selector('.voile', state='detached')
    page.click('.onglets [data-onglet="jeux"]')

def outil(page, nom):
    page.locator(f'.outil[data-outil="{nom}"]').click()
    page.wait_for_selector('.outil-page')

def retour(page):
    page.locator('.entete-page .retour').click()

def debordement(page):
    return page.evaluate("document.documentElement.scrollWidth - window.innerWidth")

def points(page):
    return page.evaluate("[...document.querySelectorAll('.de')].map(d => d.querySelectorAll('i.p').length)")

def barre_visible(page):
    b = page.locator('.barre-bas').bounding_box()
    return b['y'] + b['height'] <= page.viewport_size['height'] + 1

with sync_playwright() as p:
    # --- Parcours complet, sombre, 390 × 844 ---
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    creer_joueurs(page, ['Camille', 'Hugo', 'Inès', 'Léa', 'Tom'])

    # Lancer de dés
    outil(page, 'des'); cap(page, 'o1-des-vides')
    assert points(page) == [0, 0], points(page)
    assert page.locator('.somme-des .num').inner_text() == '-'
    page.get_by_role('button', name='Lancer les dés').last.click()
    page.wait_for_timeout(1000)
    faces = points(page)
    assert len(faces) == 2 and all(1 <= f <= 6 for f in faces), faces
    assert page.locator('.somme-des .num').inner_text() == str(sum(faces))
    cap(page, 'o2-des-deux')
    for _ in range(4): page.get_by_role('button', name='Un dé de plus').click()
    assert page.get_by_role('button', name='Un dé de plus').is_disabled()
    assert points(page) == [0] * 6
    page.locator('.plateau-des').click(); page.wait_for_timeout(1100)
    faces = points(page)
    assert len(faces) == 6 and all(1 <= f <= 6 for f in faces), faces
    assert page.locator('.somme-des .num').inner_text() == str(sum(faces))
    cap(page, 'o3-des-six'); assert debordement(page) <= 0 and barre_visible(page)
    # Le dernier lancer reste affiché quand on revient sur l'outil.
    retour(page); outil(page, 'des')
    assert points(page) == faces, 'le dernier lancer devait rester affiché'
    assert 'Dernier lancer' in page.locator('.outil-page').inner_text()
    for _ in range(5): page.get_by_role('button', name='Un dé de moins').click()
    assert page.get_by_role('button', name='Lancer le dé').count() >= 1
    tous = set()
    for _ in range(12):
        page.locator('.plateau-des').click(); page.wait_for_timeout(760); tous.add(points(page)[0])
    assert len(tous) >= 3, tous
    cap(page, 'o4-de-seul'); retour(page)

    # Pile ou face
    outil(page, 'piece'); cap(page, 'o5-piece-depart')
    vus = set()
    for i in range(10):
        page.get_by_role('button', name='Lancer la pièce').last.click(); page.wait_for_timeout(1050)
        cote = page.locator('.resultat-outil').inner_text()
        assert cote in ('Pile', 'Face'), cote
        angle = int(re.search(r'rotateX\((\d+)deg\)', page.locator('.piece').get_attribute('style')).group(1))
        assert (angle % 360 == 180) == (cote == 'Pile'), (angle, cote)   # le côté montré est bien celui annoncé
        vus.add(cote)
        if i == 0: cap(page, 'o6-piece-resultat')
    assert vus == {'Pile', 'Face'}, vus
    retour(page)

    # Minuteur
    outil(page, 'minuteur'); cap(page, 'o7-minuteur-pret')
    assert page.locator('.temps').inner_text() == '1:00'
    page.get_by_role('button', name='30 s').click()
    assert page.locator('.temps').inner_text() == '0:30'
    page.get_by_role('button', name='Autre').click(); page.wait_for_selector('.feuille')
    for _ in range(5): page.get_by_role('button', name='Moins de secondes').click()   # 30 → 5 s
    assert page.locator('.feuille .resultat-outil').inner_text() == '0:05'
    cap(page, 'o8-minuteur-duree')
    page.get_by_role('button', name='Utiliser cette durée').click()
    assert page.locator('.temps').inner_text() == '0:05'
    assert page.locator('.segments button[aria-pressed="true"]').inner_text() == '5 s'
    page.get_by_role('button', name='Démarrer').click(); page.wait_for_timeout(2300)
    assert page.locator('.temps').inner_text() == '0:03', page.locator('.temps').inner_text()
    assert page.get_by_role('button', name='30 s').is_disabled()
    cap(page, 'o9-minuteur-marche')
    page.get_by_role('button', name='Pause').click(); t = page.locator('.temps').inner_text()
    page.wait_for_timeout(1500); assert page.locator('.temps').inner_text() == t and 'En pause' in page.locator('.zone-outil').inner_text()
    page.get_by_role('button', name='Reprendre').click(); page.wait_for_timeout(3300)
    assert page.locator('.temps').inner_text() == '0:00' and 'Temps écoulé' in page.locator('.zone-outil').inner_text()
    page.wait_for_timeout(1900); cap(page, 'o10-minuteur-fini')
    # Relancé puis quitté : le minuteur continue et prévient sur l'accueil.
    page.get_by_role('button', name='Relancer').click(); page.wait_for_timeout(400); retour(page)
    page.wait_for_selector('#message:not([hidden])', timeout=7000)
    assert 'temps écoulé' in page.locator('#message').inner_text()
    outil(page, 'minuteur'); assert 'Temps écoulé' in page.locator('.zone-outil').inner_text()
    page.get_by_role('button', name='Remettre à zéro').click(); assert page.locator('.temps').inner_text() == '0:05'
    page.get_by_role('button', name='1 min').click(); assert page.locator('.temps').inner_text() == '1:00'
    assert debordement(page) <= 0 and barre_visible(page)
    retour(page)

    # Tirage au sort : premier joueur
    outil(page, 'tirage'); cap(page, 'o11-tirage-vide')
    assert page.get_by_role('button', name='Tirer au sort').is_disabled()
    page.get_by_role('button', name='Tout cocher').click()
    assert page.locator('.puce-joueur.coche').count() == 5
    page.get_by_role('button', name='Tirer au sort').click(); page.wait_for_timeout(500); cap(page, 'o12-tirage-roue')
    page.wait_for_selector('.elu'); texte = page.locator('.zone-tirage .resultat-outil').inner_text()
    elu = texte.replace(' commence', ''); assert elu in ['Camille', 'Hugo', 'Inès', 'Léa', 'Tom'], texte
    cap(page, 'o13-tirage-premier')
    page.get_by_role('button', name=f'Lancer une partie, {elu} en tête').click()
    page.fill('.corps-page .champ', 'skyjo'); cap(page, 'o14-choix-jeu'); page.locator('#page .liste .ligne').first.click()
    page.wait_for_selector('.table-ligne')
    noms = page.locator('.table-ligne .nom').all_inner_texts()
    assert noms[0] == elu and sorted(noms) == ['Camille', 'Hugo', 'Inès', 'Léa', 'Tom'], noms
    ordre = ['Camille', 'Hugo', 'Inès', 'Léa', 'Tom']; i = ordre.index(elu); assert noms == ordre[i:] + ordre[:i], noms
    cap(page, 'o15-lancement-premier'); retour(page)
    assert elu in page.locator('.zone-tirage').inner_text(), 'le dernier tirage devait rester affiché'

    # Tirage au sort : équipes, puis partie lancée avec elles
    page.get_by_role('button', name='Équipes', exact=True).click()
    page.get_by_role('button', name='Une équipe de plus').click()
    page.get_by_role('button', name='Tirer au sort').click(); page.wait_for_selector('.equipe-tiree'); page.wait_for_timeout(700)
    tailles = page.evaluate("[...document.querySelectorAll('.equipe-tiree')].map(e => e.querySelectorAll('.membre').length)")
    assert sorted(tailles) == [1, 2, 2], tailles
    equipes = page.evaluate("[...document.querySelectorAll('.equipe-tiree')].map(e => [...e.querySelectorAll('.membre')].map(m => m.querySelector('.ell').innerText.trim()))")
    cap(page, 'o16-tirage-equipes')
    page.get_by_role('button', name='Jouer avec ces équipes').click(); cap(page, 'o17-choix-jeu-liste')
    # Time's Up! : un jeu par équipes à compteur générique (le Tichu, sur mesure, demande deux équipes de deux)
    page.fill('.corps-page .champ', 'time’s up'); page.locator('#page .liste .ligne', has_text='Time’s Up').first.click(); page.wait_for_selector('.table-ligne')
    assert '3 équipes' in page.locator('.lancement').inner_text()
    lignes = page.evaluate("[...document.querySelectorAll('.table-ligne')].map(l => [l.querySelector('.nom').innerText, l.querySelector('.puce-equipe').innerText])")
    for nom, eq in lignes:
        assert nom in equipes[int(eq.split()[-1]) - 1], (nom, eq, equipes)
    cap(page, 'o18-lancement-equipes')
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.g-tete')
    assert page.locator('.g-tete .g-joueur').count() == 3
    page.locator('.entete-jeu .bouton-icone').first.click(); page.wait_for_selector('.zone-tirage'); retour(page)

    # Sons coupés dans Réglages : les outils marchent pareil.
    page.click('.onglets [data-onglet="reglages"]'); page.get_by_role('switch', name='Sons').click(); page.wait_for_timeout(300)
    assert page.get_by_role('switch', name='Sons').get_attribute('aria-checked') == 'false'
    cap(page, 'o19-reglages')
    page.click('.onglets [data-onglet="jeux"]'); outil(page, 'des'); page.locator('.plateau-des').click(); page.wait_for_timeout(900)
    assert 1 <= points(page)[0] <= 6
    de = points(page)[0]
    retour(page); page.wait_for_timeout(300)
    # Les habitudes sont gardées après rechargement (un dé, joueurs cochés, mode équipes).
    page.reload(); page.wait_for_selector('.tuile'); outil(page, 'tirage')
    assert page.locator('.puce-joueur.coche').count() == 5 and page.locator('.segments button[aria-pressed="true"]').inner_text() == 'Équipes'
    # Étape 8 : les derniers résultats aussi (équipes tirées, dé, pièce), comme après une fermeture complète de l'app.
    assert page.locator('.equipe-tiree').count() >= 2, 'les dernières équipes tirées devaient rester affichées'
    retour(page); outil(page, 'des')
    assert points(page) == [de] and 'Dernier lancer' in page.locator('.outil-page').inner_text()
    retour(page); outil(page, 'piece')
    assert page.locator('.resultat-outil').inner_text() == cote and 'Dernier lancer' in page.locator('.outil-page').inner_text()
    nav.close()

    # --- Mode clair ---
    nav, ctx, page = lancer(p, 'light')
    page.goto(URL); page.wait_for_selector('.tuile'); creer_joueurs(page, ['Camille', 'Hugo', 'Inès', 'Maximilien-Alexandre'])
    outil(page, 'des'); page.get_by_role('button', name='Un dé de plus').click(); page.locator('.plateau-des').click(); page.wait_for_timeout(1000); cap(page, 'c1-clair-des'); retour(page)
    outil(page, 'piece'); page.locator('.plateau-piece').click(); page.wait_for_timeout(1100); cap(page, 'c2-clair-piece'); retour(page)
    outil(page, 'minuteur'); page.get_by_role('button', name='30 s').click(); page.get_by_role('button', name='Démarrer').click(); page.wait_for_timeout(9000); cap(page, 'c3-clair-minuteur')
    page.get_by_role('button', name='Remettre à zéro').click(); retour(page)
    outil(page, 'tirage'); page.get_by_role('button', name='Tout cocher').click(); page.get_by_role('button', name='Équipes', exact=True).click()
    page.get_by_role('button', name='Tirer au sort').click(); page.wait_for_timeout(900); cap(page, 'c4-clair-tirage'); assert debordement(page) <= 0
    nav.close()

    # --- Petit écran, 375 × 667 ---
    nav, ctx, page = lancer(p, 'dark', 375, 667)
    page.goto(URL); page.wait_for_selector('.tuile')
    outil(page, 'des')
    for _ in range(4): page.get_by_role('button', name='Un dé de plus').click()
    page.locator('.plateau-des').click(); page.wait_for_timeout(1100); cap(page, 'p1-petit-des')
    assert debordement(page) <= 0
    retour(page); outil(page, 'minuteur'); cap(page, 'p2-petit-minuteur'); assert debordement(page) <= 0 and barre_visible(page)
    retour(page); outil(page, 'piece'); cap(page, 'p3-petit-piece'); assert barre_visible(page)
    nav.close()

    # --- Animations réduites : le résultat vient tout de suite ---
    nav, ctx, page = lancer(p, 'dark', calme=True)
    page.goto(URL); page.wait_for_selector('.tuile'); creer_joueurs(page, ['Ana', 'Bob', 'Chloé'])
    outil(page, 'des'); page.locator('.plateau-des').click(); page.wait_for_timeout(60)
    assert all(1 <= f <= 6 for f in points(page)) and page.locator('.somme-des .num').inner_text() != '…'
    retour(page); outil(page, 'piece'); page.locator('.plateau-piece').click(); page.wait_for_timeout(60)
    assert page.locator('.resultat-outil').inner_text() in ('Pile', 'Face')
    retour(page); outil(page, 'tirage'); page.get_by_role('button', name='Tout cocher').click(); page.get_by_role('button', name='Tirer au sort').click(); page.wait_for_timeout(120)
    assert 'commence' in page.locator('.zone-tirage').inner_text()
    nav.close()

    # --- Hors ligne : les outils s'ouvrent sans réseau ---
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.evaluate("navigator.serviceWorker.ready.then(() => true)"); page.wait_for_timeout(1500)
    ctx.set_offline(True); page.reload(); page.wait_for_selector('.tuile')
    outil(page, 'des'); page.locator('.plateau-des').click(); page.wait_for_timeout(1000); assert all(1 <= f <= 6 for f in points(page))
    retour(page); outil(page, 'minuteur'); assert page.locator('.sablier svg').count() == 1
    assert page.evaluate("getComputedStyle(document.querySelector('.plateau-des, .sablier')).display") != ''
    nav.close()

print('ERREURS DE CONSOLE :', erreurs if erreurs else 'aucune')
assert not erreurs
print('Outils de table : tout est passé.')
