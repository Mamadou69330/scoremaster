# Vérification des deux écrans sur mesure de l'étape 5, jouée par Claude dans un navigateur à la taille d'un iPhone.
# Skyjo : une partie complète (doublement, score négatif, correction d'une manche passée, reprise après rechargement,
# fin à 100, détail, correction) ; Château Combo : égalité départagée à l'or, menu du jeu, rappel, abandon.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []

def lancer(p, w=390, h=844):
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris')
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    return nav, ctx, page

def cap(page, nom):
    page.wait_for_timeout(300)
    page.screenshot(path=CAP + nom + '.png')

def joueur(page, nom):
    page.get_by_role('button', name='Nouveau joueur').first.click()
    page.fill('#nom-joueur', nom)
    page.get_by_role('button', name='Créer le joueur').click()
    page.wait_for_selector('.voile', state='detached')

def ouvrir_jeu(page, recherche):
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', recherche)
    page.locator('.tuile').first.click()

def saisir(page, valeurs):  # au clavier : chiffres, « - » pour le signe, Entrée pour « Suivant »
    for v in valeurs:
        for c in str(abs(v)): page.keyboard.press(c)
        if v < 0: page.keyboard.press('-')
        page.keyboard.press('Enter')

def attendre_message(page, texte):  # le message bref de l'app contient ce texte
    page.locator('.message', has_text=texte).first.wait_for(timeout=4000)

def totaux(page):
    return [int(t.replace('−', '-')) for t in page.locator('.fs-totaux .fs-total').all_inner_texts()]

def valider(page, n):  # valide la manche n et attend la suivante
    page.get_by_role('button', name=f'Valider la manche {n}').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1}').wait_for()

def manche(page, valeurs, clos, n):
    saisir(page, valeurs)
    page.locator('.puce-clos', has_text=clos).click()
    valider(page, n)

def principal():
  with sync_playwright() as p:
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo', 'Inès', 'Yanis']: joueur(page, nom)

    # ——— Skyjo ———
    ouvrir_jeu(page, 'skyjo')
    fiche = page.locator('#page').inner_text()
    assert 'doublé' in fiche and 'Compteur d’essai' not in fiche, 'la page de Skyjo doit montrer son rappel rédigé'
    cap(page, 'j01-skyjo-page')
    page.get_by_role('button', name='Nouvelle partie').click()
    page.locator('.puce-joueur', has_text='Camille').click()
    page.get_by_role('button', name='Commencer la partie').click()
    attendre_message(page, 'de 2 à 8 joueurs')
    for nom in ['Hugo', 'Inès', 'Yanis']: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click()
    page.wait_for_selector('.feuille-score')
    assert page.evaluate("document.documentElement.dataset.jeu") == 'skyjo'
    assert 'Grandstander' in page.evaluate("getComputedStyle(document.querySelector('.entete-jeu .titre')).fontFamily")
    page.evaluate('document.fonts.ready'); cap(page, 'j02-skyjo-depart')
    page.get_by_role('button', name='Valider la manche 1').click()
    attendre_message(page, 'Saisis d’abord')

    saisir(page, [12, 21, 15, 7])
    page.get_by_role('button', name='Valider la manche 1').click()
    attendre_message(page, 'qui a clos')
    page.locator('.puce-clos', has_text='Inès').click()
    assert totaux(page) == [12, 21, 30, 7], totaux(page)          # Inès a clos avec 15, pas le plus petit : doublé
    assert '×2' in page.locator('.fs-rangs .fs-rang').nth(0).inner_text()
    cap(page, 'j03-skyjo-manche1')
    valider(page, 1)

    manche(page, [8, -1, 17, 22], 'Hugo', 2)   # Hugo a clos avec −1, le plus petit : pas doublé
    assert totaux(page) == [20, 20, 47, 29], totaux(page)
    saisir(page, [7, 21])                                           # manche 3 commencée, puis rechargement
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    assert page.locator('.tuile[data-id="skyjo"] .en-cours').count() >= 1
    ouvrir_jeu(page, 'skyjo'); page.get_by_role('button', name='Reprendre la partie').click()
    page.wait_for_selector('.feuille-score')
    assert totaux(page) == [27, 41, 47, 29], totaux(page)
    assert page.locator('.fs-rangs .fs-rang').count() == 3

    # correction d'une manche passée : on touche la case, on retape
    page.get_by_role('button', name='Manche 1, Camille').click()
    assert page.locator('.question-clos').inner_text() == 'Qui a clos la manche 1 ?'
    page.keyboard.press('2'); page.keyboard.press('0')
    assert totaux(page) == [35, 41, 47, 29], totaux(page)
    page.keyboard.press('Backspace'); page.keyboard.press('Backspace'); page.keyboard.press('1'); page.keyboard.press('2')
    assert totaux(page) == [27, 41, 47, 29], totaux(page)
    page.get_by_role('button', name='Manche 3, Inès').click()
    manche(page, [11, 4], 'Yanis', 3)
    assert totaux(page) == [27, 41, 58, 33], totaux(page)
    saisir(page, [9, 18, -2, 12]); page.locator('.puce-clos', has_text='Hugo').click()
    assert totaux(page) == [36, 77, 56, 45], totaux(page)           # Hugo doublé : 18 → 36
    cap(page, 'j04-skyjo-manche4')
    valider(page, 4)
    saisir(page, [30, 25, 3, 1]); page.locator('.puce-clos', has_text='Yanis').click()
    assert totaux(page) == [66, 102, 59, 46], totaux(page)
    assert page.locator('.fs-total.seuil').count() == 1
    cap(page, 'j05-skyjo-seuil')
    page.get_by_role('button', name='Terminer la partie').click()   # un joueur à 100 : le bouton termine la partie
    page.wait_for_selector('.podium')
    assert page.locator('.fin-tete h1').inner_text() == 'Yanis gagne'
    cap(page, 'j06-skyjo-fin')
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-skyjo')
    assert page.locator('.detail-skyjo .fs-rangs .fs-rang').count() == 5
    assert page.locator('.detail-skyjo .fs-places').inner_text().split() == ['3e', '4e', '2e', '1er']
    cap(page, 'j07-skyjo-detail')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.feuille-score')
    page.get_by_role('button', name='Manche 5, Yanis').click()
    page.keyboard.press('3'); page.keyboard.press('0')              # Yanis avait 30 et non 1 : il a clos, il est doublé
    assert totaux(page) == [66, 102, 59, 105], totaux(page)
    cap(page, 'j08-skyjo-correction')
    page.get_by_role('button', name='Enregistrer la correction').click()
    page.wait_for_selector('.detail-skyjo')
    assert 'Inès gagne' in page.locator('.fin-tete h1').inner_text()
    page.get_by_role('button', name='Retour').click(); page.get_by_role('button', name='Fermer').click()

    # ——— Château Combo ———
    ouvrir_jeu(page, 'chateau combo')
    assert 'clé' in page.locator('#page').inner_text()
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Camille', 'Hugo']: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click()
    page.wait_for_selector('.grille-cc')
    assert page.evaluate("document.documentElement.dataset.jeu") == 'chateau-combo'
    assert 'Grenze Gotisch' in page.evaluate("getComputedStyle(document.querySelector('.entete-jeu .titre')).fontFamily")
    page.evaluate('document.fonts.ready'); cap(page, 'j10-chateau-depart')
    page.get_by_role('button', name='Terminer la partie').click()
    attendre_message(page, 'Encore 20 saisies')
    saisir(page, [6, 4, 8, 3, 10, 5, 7, 4])
    cap(page, 'j11-chateau-saisie')
    saisir(page, [2, 2])                                            # neuvième carte, puis les clés : passe à Hugo
    assert page.locator('.onglet-cc[aria-pressed="true"]').inner_text().split('\n')[-1].endswith('Hugo')
    assert page.locator('.onglet-cc').nth(0).locator('.num').inner_text() == '51'
    saisir(page, [5, 9, 4, 7, 6, 8, 3, 5, 4]); page.keyboard.press('0')
    assert page.locator('.onglet-cc').nth(1).locator('.num').inner_text() == '51'
    # menu du jeu : rappel, puis favori
    page.get_by_role('button', name='Menu du jeu').click(); cap(page, 'j12-chateau-menu')
    page.get_by_role('button', name='Rappel du décompte').click()
    assert 'Au Cachot' in page.locator('.rappel-decompte').inner_text(); cap(page, 'j13-chateau-rappel')
    page.get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Ajouter aux favoris').click()
    attendre_message(page, 'ajouté aux favoris')
    # égalité à 51 : l'or départage
    page.get_by_role('button', name='Terminer la partie').click()
    page.wait_for_selector('.tete-or')
    assert page.locator('.tete-or h2').inner_text() == 'Égalité à 51 points'
    page.get_by_role('button', name='Départager').click()
    attendre_message(page, 'sans or saisi')
    saisir(page, [3, 5]); cap(page, 'j14-chateau-or')
    page.get_by_role('button', name='Départager').click()
    page.wait_for_selector('.ecran-fin')
    assert page.locator('.fin-tete h1').inner_text() == 'Hugo gagne'
    cap(page, 'j15-chateau-fin')
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-cc')
    assert 'Or restant : 5' in page.locator('.detail-cc').inner_text()
    cap(page, 'j16-chateau-detail')
    page.get_by_role('button', name='Retour').click()
    # rejouer, puis abandonner depuis le menu
    page.get_by_role('button', name='Rejouer avec les mêmes joueurs').click(); page.wait_for_selector('.grille-cc')
    saisir(page, [7])
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click()
    attendre_message(page, 'Partie abandonnée')
    page.click('.onglets [data-onglet="historique"]')
    page.wait_for_timeout(300); histo = page.locator('body').inner_text()
    assert 'Abandonnée' in histo and 'Château Combo' in histo and 'Skyjo' in histo
    cap(page, 'j17-historique')

    # ——— Rummikub (au compteur d'essai jusqu'au lot F de l'étape 7 ; depuis, plus aucun jeu n'y est) : son écran, son menu, son rappel vérifié ———
    ouvrir_jeu(page, 'rummikub'); page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Camille', 'Hugo']: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.jeu-rummikub')
    assert page.evaluate("document.documentElement.dataset.jeu") == 'rummikub'
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Rappel du décompte').click()
    rappel = page.locator('.rappel-decompte').inner_text()
    assert 'non vérifié' not in rappel and 'un joker vaut 30' in rappel; cap(page, 'j18-rummikub-rappel')
    page.get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    page.locator('.rk-gagnant .le-jeton', has_text='Camille').click(); page.locator('.rk-tuile').nth(6).click()
    page.get_by_role('button', name='Valider la manche').click()
    page.get_by_role('button', name='Terminer', exact=True).click()
    page.locator('.fenetre').get_by_role('button', name='Terminer', exact=True).click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Fermer').click()

    # ——— Skyjo à huit, puis un petit écran ———
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Léa', 'Tom', 'Zoé', 'Max']: joueur(page, nom)
    ouvrir_jeu(page, 'skyjo'); page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Léa', 'Tom', 'Zoé', 'Max']: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.feuille-score')
    manche(page, [12, 21, 15, 7, -3, 0, 28, 9], 'Zoé', 1)
    saisir(page, [4, 16, 2]); cap(page, 'j19-skyjo-huit')
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    ctx.close(); nav.close()

    nav, ctx, page = lancer(p, 375, 667)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo', 'Inès', 'Yanis', 'Léa']: joueur(page, nom)
    for jeu, attente, nom_cap in [('skyjo', '.feuille-score', 'j20-skyjo-petit'), ('chateau combo', '.grille-cc', 'j21-chateau-petit')]:
        ouvrir_jeu(page, jeu); page.get_by_role('button', name='Nouvelle partie').click()
        for nom in ['Camille', 'Hugo', 'Inès', 'Yanis', 'Léa']: page.locator('.puce-joueur', has_text=nom).click()
        page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector(attente)
        saisir(page, [12, 5, 7]); cap(page, nom_cap)
        bas = page.evaluate("document.querySelector('.barre-action').getBoundingClientRect().bottom")
        assert bas <= 667.5, f'{jeu} : la barre d’action sort de l’écran ({bas})'
        page.get_by_role('button', name='Quitter').click()
    ctx.close(); nav.close()
    assert not erreurs, erreurs
    print('Parcours des jeux : tout est passé, console sans erreur.')

principal()
