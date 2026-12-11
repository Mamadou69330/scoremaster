# Vérification des cinq écrans du lot C de l'étape 7 (petits jeux de cartes), jouée par Claude dans un navigateur
# à la taille d'un iPhone. Une partie complète par jeu, totaux recalculés à part, reprise après rechargement, détail,
# correction, fête, tablées extrêmes sur petit écran. Non Merci ! : la maquette (suites, carte qui change de main, jetons
# au clavier, au compteur et proposés), sept joueurs. Coloretto : jokers placés au mieux, contrôles du nombre de cartes,
# dix cartes « +2 », barème de la face grise choisi au lancement. SCOUT : touche « +10 », manche passée corrigée, main
# du joueur qui a clos, deux joueurs, cinq joueurs. Phase 10 : coche automatique, « Retirer », retour sur une manche,
# fin avant la phase 10 par le menu, partie menée jusqu'à la phase 10, six joueurs. Les Cités Perdues : la maquette
# (108 points), carte refusée, paris limités à trois, six expéditions.
# Avec un nom de jeu en argument, un seul : nonmerci, coloretto, scout, phase10, cites.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []

def lancer(p, w=390, h=844):
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris')
    page = ctx.new_page()
    page.set_default_timeout(6000)
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    page.goto(URL); page.wait_for_selector('.tuile')
    return nav, ctx, page

def cap(page, nom):
    page.wait_for_timeout(300)
    page.screenshot(path=CAP + nom + '.png')

def joueurs(page, noms):
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in noms:
        page.get_by_role('button', name='Nouveau joueur').first.click()
        page.fill('#nom-joueur', nom)
        page.get_by_role('button', name='Créer le joueur').click()
        page.wait_for_selector('.voile', state='detached')

def ouvrir_jeu(page, recherche):
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', recherche)
    page.locator('.tuile').first.click()

def nouvelle_partie(page, recherche, noms, attente, avant=None):
    ouvrir_jeu(page, recherche)
    page.get_by_role('button', name='Nouvelle partie').click()
    page.wait_for_selector('.lancement')
    # la dernière tablée de ce jeu est déjà cochée : on retire les joueurs en trop, on ajoute ceux qui manquent
    for nom in page.locator('.table-ligne .nom').all_inner_texts():
        if nom not in noms: page.get_by_role('button', name=f'Retirer {nom} de la table').click()
    for nom in noms:
        if page.locator('.table-ligne .nom', has_text=nom).count() == 0: page.locator('.puce-joueur', has_text=nom).click()
    assert page.locator('.table-ligne .nom').all_inner_texts() == noms
    if avant: avant()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector(attente)

def message(page, texte):
    page.locator('.message', has_text=texte).first.wait_for(timeout=4000)

def taper(page, valeurs):
    for v in valeurs:
        for c in str(v): page.keyboard.press(c)

def nombres(page, selecteur):
    return [int(t.replace('−', '-')) for t in page.locator(selecteur).all_inner_texts()]

def tient(page, w, h, visibles):
    """Rien ne déborde en largeur, et chaque élément cité est entier à l'écran."""
    assert page.evaluate('document.documentElement.scrollWidth') <= w, 'débordement en largeur'
    for s in visibles:
        b = page.locator(s).first.bounding_box()
        assert b and b['y'] >= 0 and b['y'] + b['height'] <= h + 0.5 and b['x'] >= 0 and b['x'] + b['width'] <= w + 0.5, f'{s} sort de l’écran : {b}'

def fete_puis_fin(page, scene):
    page.wait_for_selector('.ecran-fin')
    assert page.locator(f'.fete.fete-{scene}').count() == 1, f'scène attendue : {scene}'
    page.wait_for_selector('.fete', state='detached', timeout=4000)

def scores_fin(page):
    return page.evaluate("import('./js/contexte.js').then((m) => { const p = m.app.depot.parties()[0]; return { etat: p.etat, module: p.module, scores: p.resultat?.scores, vainqueurs: p.resultat?.vainqueurs, detail: p.detail }; })")

def police(page, nom):
    page.wait_for_function(f"document.fonts.check(\"20px '{nom}'\")")

def abandonner(page):
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click()
    message(page, 'Partie abandonnée')

TOUS = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou', 'Max', 'Zoé']

def totaux(page, selecteur):
    return [None if t.strip() == '·' else int(t.replace('−', '-')) for t in page.locator(selecteur).all_inner_texts()]

def reprendre(page, recherche, attente):
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    ouvrir_jeu(page, recherche); page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector(attente)

def fin_puis_detail(page, classe):
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector(classe)

def insets(page, haut=47, bas=34):
    """Simule l'encoche et la barre du bas d'un iPhone : la maquette ne les comptait pas."""
    page.add_style_tag(content=f':root {{ --haut: {haut}px !important; --bas: {bas}px !important; }}')

def sans_defilement(page, selecteur):
    reste = page.evaluate('(s) => { const e = document.querySelector(s); return e.scrollHeight - e.clientHeight; }', selecteur)
    assert reste <= 1, f'{selecteur} défile de {reste} px'

# ——— Non Merci ! ———

def points_nm(cartes):
    c = sorted(cartes)
    return sum(v for i, v in enumerate(c) if i == 0 or c[i - 1] != v - 1)

def carte_nm(page, n): page.locator('.nm-carte').nth(n - 3).click()

def non_merci(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    nouvelle_partie(page, 'non merci', noms, '.jeu-nonmerci')
    police(page, 'Grandstander')
    assert page.locator('.nm-carte').count() == 33 and page.locator('.pave').count() == 0
    tient(page, 390, 844, ['.lc-onglets', '.nm-grille', '.nm-jetons', '.barre-action'])
    mains = {'Camille': [12, 13, 14, 27, 30, 31], 'Hugo': [5, 6, 20, 21, 22, 35], 'Inès': [8, 16, 17, 33], 'Yanis': [10, 23, 24, 25, 29]}
    jetons = {'Camille': 9, 'Hugo': 4, 'Inès': 18, 'Yanis': 13}
    # Le rappel du décompte, rédigé pour ce jeu, s'ouvre depuis le menu
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Rappel du décompte').click()
    assert 'Neuf sont écartées' in page.locator('.rappel-decompte').inner_text() and page.locator('.rappel-decompte .aide').count() == 0
    page.get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    # Camille : ses cartes, puis ses jetons au clavier
    for c in mains['Camille']: carte_nm(page, c)
    assert page.locator('.nm-calcul').inner_text() == '69 points'
    assert page.locator('.nm-jeton.a-confirmer').inner_text() == '11', 'la dotation de départ est proposée'
    assert page.locator('.nm-mini.compte').all_inner_texts() == ['12', '27', '30']
    taper(page, [9])
    assert totaux(page, '.lc-total') == [60, 0, 0, 0] and page.locator('.nm-jeton.a-confirmer').count() == 0
    # Hugo : les jetons au compteur
    page.get_by_role('button', name='Joueur suivant').click()
    for c in mains['Hugo']: carte_nm(page, c)
    for _ in range(7): page.get_by_role('button', name='Un jeton de moins').click()
    # Inès : au clavier, deux chiffres
    page.locator('.lc-onglet', has_text='Inès').click()
    for c in mains['Inès']: carte_nm(page, c)
    taper(page, [18])
    # Yanis : il reste 13 jetons sur 44, l'app les propose
    page.get_by_role('button', name='Joueur suivant').click()
    for c in mains['Yanis']: carte_nm(page, c)
    assert page.locator('.nm-jeton.a-confirmer').inner_text() == '13'
    assert 'À confirmer' in page.locator('.nm-controle').inner_text()
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque 3 cartes')
    page.locator('.nm-jeton').click()
    assert page.locator('.nm-controle').inner_text() == '44 sur 44 jetons comptés'
    attendu = [points_nm(mains[n]) - jetons[n] for n in noms]
    assert attendu == [60, 56, 39, 49] and totaux(page, '.lc-total') == attendu
    assert page.locator('.nm-consigne .num').inner_text() == '21 sur 24'
    assert page.locator('.lc-onglet.en-tete').count() == 1 and 'Inès' in page.locator('.lc-onglet.en-tete').inner_text()
    assert page.locator('.nm-carte.a-moi').count() == 5 and page.locator('.nm-carte.prise').count() == 16
    cap(page, 'c1-nonmerci-maquette')
    # Une carte n'est qu'à un joueur : la toucher la fait changer de main, la toucher encore la libère
    carte_nm(page, 12)
    assert totaux(page, '.lc-total')[0] == 13 + 27 + 30 - 9 and totaux(page, '.lc-total')[3] == 10 + 12 + 23 + 29 - 13
    carte_nm(page, 12)
    assert page.locator('.nm-consigne .num').inner_text() == '20 sur 24'
    page.locator('.lc-onglet', has_text='Camille').click(); carte_nm(page, 12)
    assert totaux(page, '.lc-total') == attendu
    # Reprise après rechargement
    reprendre(page, 'non merci', '.jeu-nonmerci')
    assert totaux(page, '.lc-total') == attendu
    page.locator('.lc-onglet', has_text='Yanis').click()
    for c in [3, 7, 34]: carte_nm(page, c)
    mains['Yanis'] += [3, 7, 34]
    attendu[3] = points_nm(mains['Yanis']) - 13
    assert totaux(page, '.lc-total') == attendu and attendu[3] == 93
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 60, 'p2': 56, 'p3': 39, 'p4': 93} and fin['vainqueurs'] == ['p3'] and fin['module'] == 'non-merci', fin
    print('Non Merci ! :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-nm')
    assert page.locator('.detail-nm .lc-fiche').count() == 4 and 'Inès' in page.locator('.detail-nm .lc-fiche.gagne').inner_text()
    cap(page, 'c2-nonmerci-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : un jeton de trop refusé, puis un jeton passe d'Inès à Hugo
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-nonmerci')
    page.locator('.lc-onglet', has_text='Hugo').click()
    page.get_by_role('button', name='Un jeton de plus').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, '45 comptés pour 44')
    page.locator('.lc-onglet', has_text='Inès').click()
    page.get_by_role('button', name='Un jeton de moins').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    assert scores_fin(page)['scores'] == {'p1': 60, 'p2': 55, 'p3': 40, 'p4': 93}
    page.get_by_role('button', name='Fermer').click()
    # Sur un iPhone, l'encoche et la barre du bas prennent de la place : tout doit encore tenir sans défiler
    nouvelle_partie(page, 'non merci', noms, '.jeu-nonmerci')
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.nm-grille', '.nm-jetons', '.barre-action']); sans_defilement(page, '.nm-corps')
    cap(page, 'c3-nonmerci-iphone')
    abandonner(page)
    ctx.close(); nav.close()

    # Sept joueurs sur un petit écran : 7 jetons chacun
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'non merci', TOUS, '.jeu-nonmerci')
    assert page.locator('.lc-onglets.serre .lc-onglet').count() == 7 and page.locator('.nm-jeton').inner_text() == '7'
    for c in [3, 4, 5, 35]: carte_nm(page, c)
    tient(page, 375, 667, ['.lc-onglets', '.nm-grille', '.barre-action'])
    cap(page, 'c4-nonmerci-sept-petit')
    ctx.close(); nav.close()

# ——— Coloretto ———

CLASSIQUE = [0, 1, 3, 6, 10, 15, 21]

def coloretto(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    noms = TOUS[:3]
    nouvelle_partie(page, 'coloretto', noms, '.jeu-coloretto')
    assert page.locator('.co-bareme').inner_text() == 'Barème classique'
    assert totaux(page, '.lc-total') == [None, None, None]
    tient(page, 390, 844, ['.co-cartes', '.co-rang2', '.co-baremes', '.pave-plis', '.barre-action'])
    # Camille, comme sur la maquette : 5, 1, 0, 3, 2, 4, 1, deux jokers, deux cartes « +2 »
    taper(page, [5, 1, 0, 3, 2, 4, 1, 2, 2])
    assert totaux(page, '.lc-total')[0] == 41
    assert page.locator('.co-cartes .co-points').all_inner_texts() == ['+21', '−1', '', '+6', '−3', '+15', '−1']
    assert page.locator('.co-cartes .co-joker').count() == 2 and 'orange, vert' in page.locator('.co-calcul p').inner_text()
    assert page.locator('.co-calcul .num').all_inner_texts() == ['+42', '−5', '+4']
    cap(page, 'c5-coloretto-maquette')
    # Hugo : orange 4, marron 4, rose 2
    page.get_by_role('button', name='Suivant').click()
    assert page.locator('.lc-onglet[aria-pressed="true"]').get_attribute('aria-label').startswith('Hugo')
    taper(page, [4, 0, 4, 0, 0, 0, 2, 0, 0])
    assert totaux(page, '.lc-total') == [41, CLASSIQUE[4] * 2 + CLASSIQUE[2], None]
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque les cartes de Inès')
    # Inès : six bleues ; trop de jokers, puis dix cartes « +2 » de trop
    page.locator('.co-carte[data-couleur="bleu"]').click(); taper(page, [6])
    page.locator('.co-carte2').nth(0).click(); taper(page, [5]); message(page, 'ne compte que 3 jokers')
    taper(page, [2])
    page.get_by_role('button', name='Terminer la partie').click(); message(page, '4 jokers saisis')
    page.locator('.co-carte2').nth(0).click(); taper(page, [1])
    assert page.locator('.co-carte2[aria-pressed="true"] .co-lib').inner_text() == 'Les +2'
    taper(page, [1, 0])
    assert page.locator('.co-carte2').nth(1).locator('.co-nombre').inner_text() == '10' and totaux(page, '.lc-total')[2] == 21 + 1 + 20
    page.get_by_role('button', name='Terminer la partie').click(); message(page, '12 cartes « +2 » saisies')
    page.keyboard.press('Backspace')
    assert totaux(page, '.lc-total') == [41, 23, 22]
    reprendre(page, 'coloretto', '.jeu-coloretto')
    assert totaux(page, '.lc-total') == [41, 23, 22]
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 41, 'p2': 23, 'p3': 22} and fin['vainqueurs'] == ['p1'] and fin['detail']['bareme'] == 'classique', fin
    print('Coloretto :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-co')
    assert page.locator('.detail-co .lc-fiche').count() == 3 and page.locator('.detail-co .co-joker').count() == 3
    cap(page, 'c6-coloretto-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Hugo avait trois roses
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-coloretto')
    page.locator('.lc-onglet', has_text='Hugo').click()
    page.locator('.co-carte[data-couleur="rose"]').click(); taper(page, [3])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    assert scores_fin(page)['scores'] == {'p1': 41, 'p2': 26, 'p3': 22}
    page.get_by_role('button', name='Fermer').click()

    # Barème de la face grise, choisi au lancement : le sommet est à trois cartes
    nouvelle_partie(page, 'coloretto', noms, '.jeu-coloretto', avant=lambda: page.locator('.option-jeu button', has_text='Face grise').click())
    assert page.locator('.co-bareme').inner_text() == 'Face grise'
    assert [t.replace('\n', ' ') for t in page.locator('.co-baremes > div > span').all_inner_texts()] == ['1 : 1', '2 : 4', '3 : 8', '4 : 7', '5 : 6', '6+ : 5']
    taper(page, [3, 2, 0, 0, 0, 1, 0, 1])
    assert totaux(page, '.lc-total')[0] == 17 and 'bleu' in page.locator('.co-calcul p').inner_text()
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.co-cartes', '.co-rang2', '.pave-plis', '.barre-action']); sans_defilement(page, '.co-corps')
    cap(page, 'c7-coloretto-gris-iphone')
    assert scores_fin(page)['detail']['bareme'] == 'gris'
    abandonner(page)
    ctx.close(); nav.close()

    # Cinq joueurs sur un petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, 'coloretto', TOUS[:5], '.jeu-coloretto')
    taper(page, [6, 6, 6])
    assert totaux(page, '.lc-total')[0] == 63
    tient(page, 375, 667, ['.lc-onglets', '.co-cartes', '.co-rang2', '.pave-plis', '.barre-action'])
    cap(page, 'c8-coloretto-cinq-petit')
    ctx.close(); nav.close()

# ——— SCOUT ———

def scout(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    noms = TOUS[:3]
    nouvelle_partie(page, 'scout', noms, '.jeu-scout')
    police(page, 'Alfa Slab One')
    assert 'Manche 1 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text() and page.locator('.sc-fanion').count() == 3
    tient(page, 390, 844, ['.sc-fanions', '.sc-table', '.zone-clos', '.pave-plis', '.barre-action'])
    total = [0, 0, 0]
    def compter(gagnees, jetons, main, clos):
        for i in range(3): total[i] += gagnees[i] + jetons[i] - (0 if clos == i else main[i])
    # Manche 1 : il faut dire qui a clos
    taper(page, [5, 1, 0, 3, 2, 4, 2, 0, 6])
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'touche le joueur qui a clos')
    page.locator('.puce-clos', has_text='Camille').click()
    compter([5, 3, 2], [1, 2, 0], [0, 4, 6], 0)
    assert totaux(page, '.sc-total > .num:first-child') == total == [6, 1, -4]
    assert page.locator('.sc-gain').all_inner_texts() == ['+6', '+1', '−4'] and page.locator('.sc-etat').all_inner_texts() == ['a clos']
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2 sur 3').wait_for()
    # Manche 2 : douze cartes gagnées, avec la touche « +10 »
    page.get_by_role('button', name='Dix de plus').click()
    assert page.locator('.sc-case.actif').inner_text().replace('\n', '') == '1_', repr(page.locator('.sc-case.actif').inner_text())
    taper(page, [2, 0, 5, 6, 1, 0, 4, 2, 3])
    assert page.locator('.sc-rang').first.locator('.sc-gagnees').inner_text() == '12'
    page.locator('.puce-clos', has_text='Hugo').click()
    compter([12, 6, 4], [0, 1, 2], [5, 0, 3], 1)
    assert totaux(page, '.sc-total > .num:first-child') == total == [13, 8, -1]
    cap(page, 'c9-scout-manche2')
    # Retour sur la manche 1 par son fanion : Inès n'avait que deux cartes en main
    page.get_by_role('button', name='Manche 1', exact=True).click()
    assert 'Manche 1 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    page.locator('.sc-rang').nth(2).locator('.sc-main').click(); taper(page, [2])
    total[2] += 4
    assert totaux(page, '.sc-total > .num:first-child') == total
    page.get_by_role('button', name='Revenir à la manche 2').click()
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 3 sur 3').wait_for()
    reprendre(page, 'scout', '.jeu-scout')
    assert 'Manche 3 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text() and totaux(page, '.sc-total > .num:first-child') == total
    # Manche 3 : Inès clôt la manche avec deux cartes en main, qui ne comptent pas
    taper(page, [4, 5, 0, 4, 0, 4, 3, 0, 2])
    page.locator('.puce-clos', has_text='Inès').click()
    compter([4, 4, 3], [5, 0, 0], [0, 4, 2], 2)
    assert totaux(page, '.sc-total > .num:first-child') == total == [22, 8, 6]
    assert page.locator('.sc-case.hors-compte').count() == 1
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.sc-table', '.zone-clos', '.pave-plis', '.barre-action']); sans_defilement(page, '.sc-rangs')
    cap(page, 'c10-scout-manche3-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 22, 'p2': 8, 'p3': 6} and fin['vainqueurs'] == ['p1'] and len(fin['detail']['manches']) == 3, fin
    print('SCOUT :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-scout')
    assert page.locator('.detail-scout .fs-rangs .fs-rang').count() == 3 and page.locator('.detail-scout .sc-detail.clos').count() == 3
    cap(page, 'c11-scout-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : à la manche 3, c'est Camille qui avait clos
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-scout')
    page.get_by_role('button', name='Manche 3', exact=True).click()
    page.locator('.puce-clos', has_text='Camille').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    assert scores_fin(page)['scores'] == {'p1': 22, 'p2': 8, 'p3': 4}
    page.get_by_role('button', name='Fermer').click()

    # Deux joueurs : deux manches, trois jetons au plus
    nouvelle_partie(page, 'scout', TOUS[:2], '.jeu-scout')
    assert 'Manche 1 sur 2' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    taper(page, [7, 4, 0, 3, 1, 5]); page.locator('.puce-clos', has_text='Camille').click()
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, '3 jetons au plus')
    page.locator('.sc-rang').first.locator('.sc-jetons').click(); taper(page, [2])
    assert totaux(page, '.sc-total > .num:first-child') == [9, -1]
    # trop de cartes : 22 en jeu à deux
    page.locator('.sc-rang').first.locator('.sc-gagnees').click(); page.keyboard.press('+'); page.keyboard.press('+'); taper(page, [5])
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, '33 cartes comptées, 22 en jeu')
    abandonner(page)
    ctx.close(); nav.close()

    # Cinq joueurs sur un petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, 'scout', TOUS[:5], '.jeu-scout')
    taper(page, [3, 1, 2, 4, 0, 1, 2, 2, 5, 1, 0, 0, 0, 1])
    tient(page, 375, 667, ['.sc-fanions', '.zone-clos', '.pave-plis', '.barre-action'])
    b = page.locator('.sc-case.actif').bounding_box(); zone = page.locator('.sc-rangs').bounding_box()
    assert b['y'] >= zone['y'] - 1 and b['y'] + b['height'] <= zone['y'] + zone['height'] + 1, 'la case choisie doit rester visible'
    cap(page, 'c12-scout-cinq-petit')
    ctx.close(); nav.close()

# ——— Phase 10 ———

POINTS_P10 = {'petites': 5, 'grandes': 10, 'passer': 15, 'joker': 25}

def main_p10(page, i, cartes):
    """Choisit le joueur de rang i et touche une fois chaque carte de la liste."""
    page.locator('.p10-rang').nth(i).locator('.p10-joueur').click()
    for c in cartes: page.locator(f'.p10-carte.p10-{c}').click()
    return sum(POINTS_P10[c] for c in cartes)

def reussie(page, i): page.locator('.p10-rang').nth(i).locator('.p10-reussie').click()
def phases_p10(page): return [int(t) for t in page.locator('.p10-badge').all_inner_texts()]

def phase10(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:6])
    noms = TOUS[:3]
    nouvelle_partie(page, 'phase 10', noms, '.jeu-phase10')
    police(page, 'Grandstander')
    assert page.locator('.pave').count() == 0 and page.locator('.p10-etape').count() == 10 and phases_p10(page) == [1, 1, 1]
    assert page.locator('.p10-etape.occupee .p10-pions > *').count() == 3
    tient(page, 390, 844, ['.p10-piste', '.p10-table', '.p10-main', '.barre-action'])
    total = [0, 0, 0]
    # Manche 1 : rien n'est saisi, le bouton le dit
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Un seul joueur vide sa main')
    # Camille vide sa main (rien à toucher) ; Hugo réussit avec trois petites cartes ; Inès garde un Joker et un 11
    total[1] += main_p10(page, 1, ['petites'] * 3); reussie(page, 1)
    total[2] += main_p10(page, 2, ['joker', 'grandes'])
    assert page.locator('.p10-points').inner_text() == '+35' and page.locator('.p10-compte').all_inner_texts() == ['×1', '×1']
    assert 'main vide' in page.locator('.p10-rang').first.locator('.p10-phase').inner_text()
    cap(page, 'c13-phase10-manche1')
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2').wait_for()
    assert phases_p10(page) == [2, 2, 1], 'Camille a vidé sa main : sa phase est cochée pour elle'
    assert totaux(page, '.p10-total > .num:first-child') == total == [0, 15, 35]
    # Manche 2 : Hugo vide sa main ; « Retirer » enlève la dernière carte touchée
    total[0] += main_p10(page, 0, ['passer', 'petites']); reussie(page, 0)
    total[2] += main_p10(page, 2, ['petites', 'petites', 'joker'])
    page.get_by_role('button', name='Retirer la dernière carte').click(); total[2] -= 25
    assert page.locator('.p10-points').inner_text() == '+10'
    reussie(page, 2)
    # une main compte dix cartes au plus
    main_p10(page, 2, ['petites'] * 9); message(page, '10 cartes au plus')
    for _ in range(8): page.get_by_role('button', name='Retirer la dernière carte').click()
    assert totaux(page, '.p10-total > .num:first-child') == total == [20, 15, 45]
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 3').wait_for()
    assert phases_p10(page) == [3, 3, 2]
    # Retour sur une manche passée, puis reprise après rechargement
    page.get_by_role('button', name='Manche précédente').click(); page.get_by_role('button', name='Manche précédente').click()
    assert 'Manche 1' in page.locator('.sous-titre-jeu .titre-jeu').inner_text() and phases_p10(page) == [1, 1, 1]
    page.get_by_role('button', name='Revenir à la manche 3').click()
    reprendre(page, 'phase 10', '.jeu-phase10')
    assert 'Manche 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text() and phases_p10(page) == [3, 3, 2]
    assert totaux(page, '.p10-total > .num:first-child') == total
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.p10-piste', '.p10-main', '.barre-action']); sans_defilement(page, '.p10-rangs')
    cap(page, 'c14-phase10-manche3-iphone')
    # Fin avant la phase 10, par le menu : classement par phases réussies, puis par points
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 20, 'p2': 15, 'p3': 45} and fin['vainqueurs'] == ['p2'] and len(fin['detail']['manches']) == 2, fin
    print('Phase 10, arrêtée à la manche 2 :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-p10')
    assert page.locator('.detail-p10 .fs-rangs .fs-rang').count() == 2 and page.locator('.detail-p10 .p10-detail.reussie').count() == 5
    cap(page, 'c15-phase10-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : à la manche 1, Hugo n'avait pas réussi sa phase
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-phase10')
    page.get_by_role('button', name='Manche précédente').click()
    assert 'Manche 1' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    reussie(page, 1)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 20, 'p2': 15, 'p3': 45} and fin['vainqueurs'] == ['p1'], fin
    page.get_by_role('button', name='Fermer').click()

    # Une partie menée jusqu'à la phase 10, à deux : la dixième manche termine la partie
    nouvelle_partie(page, 'phase 10', ['Camille', 'Hugo'], '.jeu-phase10')
    for m in range(1, 11):
        assert phases_p10(page) == [m, m]
        main_p10(page, 1, ['petites']); reussie(page, 1)
        page.get_by_role('button', name=f'Valider la manche {m}').click()
        if m < 10: page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {m + 1}').wait_for()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 0, 'p2': 50} and fin['vainqueurs'] == ['p1'] and len(fin['detail']['manches']) == 10, fin
    print('Phase 10, jusqu’à la phase 10 :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    ctx.close(); nav.close()

    # Six joueurs sur un petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:6])
    nouvelle_partie(page, 'phase 10', TOUS[:6], '.jeu-phase10')
    main_p10(page, 5, ['joker', 'passer']); reussie(page, 0)
    tient(page, 375, 667, ['.p10-piste', '.p10-main', '.barre-action'])
    b = page.locator('.p10-rang.choisi').bounding_box(); zone = page.locator('.p10-rangs').bounding_box()
    assert b['y'] >= zone['y'] - 1 and b['y'] + b['height'] <= zone['y'] + zone['height'] + 1, 'le rang choisi doit rester visible'
    cap(page, 'c16-phase10-six-petit')
    ctx.close(); nav.close()

# ——— Les Cités Perdues ———

def expedition(cartes, paris):
    if not cartes and not paris: return 0
    return (sum(cartes) - 20) * (1 + paris) + (20 if len(cartes) + paris >= 8 else 0)

def poser(page, couleur, cartes, paris=0):
    col = page.locator(f'.cp-colonne[data-couleur="{couleur}"]')
    for _ in range(paris): col.locator('.cp-pari').click()
    for c in cartes: col.locator('.cp-carte').nth(c - 2).click()
    return expedition(cartes, paris)

def cites(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Yanis'])
    noms = ['Camille', 'Yanis']
    nouvelle_partie(page, 'cités perdues', noms, '.jeu-cites')
    police(page, 'Almendra')
    assert page.locator('.pave').count() == 0 and page.locator('.cp-colonne').count() == 5 and page.locator('.cp-carte').count() == 45
    tient(page, 390, 844, ['.cp-onglets', '.cp-colonnes', '.barre-action'])
    total = [0, 0]
    # Manche 1, comme sur la maquette : Camille marque 108
    pts = poser(page, 'jaune', [4, 6, 7, 9, 10], 1) + poser(page, 'bleu', [3, 5, 8]) + poser(page, 'vert', [3, 5, 6, 7, 8, 9, 10], 1) + poser(page, 'rouge', [6, 8, 10])
    total[0] += pts
    assert pts == 108 and page.locator('.cp-score').all_inner_texts() == ['+32', '−4', '·', '+76', '+4']
    assert [t for t in page.locator('.cp-bonus').all_inner_texts() if t] == ['bonus +20']
    assert 'Manche : +108' in page.locator('.cp-onglet').first.inner_text() and 'Manche à saisir' in page.locator('.cp-onglet').nth(1).inner_text()
    cap(page, 'c17-cites-maquette')
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Il manque les expéditions de Yanis')
    assert 'Yanis' in page.locator('.cp-onglet[aria-pressed="true"]').inner_text()
    # Yanis : le 7 jaune est déjà chez Camille ; il ne reste que deux cartes Pari jaunes
    assert page.locator('.cp-carte.prise').count() == 18
    page.locator('.cp-colonne[data-couleur="jaune"] .cp-carte').nth(5).click(); message(page, 'Camille a déjà le 7 jaune')
    jaune = page.locator('.cp-colonne[data-couleur="jaune"] .cp-pari')
    for attendu in ['Pari ×2', 'Pari ×3', 'Paris']:
        jaune.click(); assert jaune.inner_text().strip().split('\n')[0] == attendu, jaune.inner_text()
    total[1] += poser(page, 'jaune', [2, 3, 5, 8], 2) + poser(page, 'blanc', [9, 10])
    assert total[1] == -7 and totaux(page, '.cp-total') == total
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2 sur 3').wait_for()
    # Manche 2, puis retour sur la manche 1 : Yanis avait aussi le 8 blanc
    total[0] += poser(page, 'rouge', [8, 9, 10])
    page.get_by_role('button', name='Suivant').click()
    total[1] += poser(page, 'bleu', [10])
    page.get_by_role('button', name='Manche 1', exact=True).click()
    page.locator('.cp-onglet', has_text='Yanis').click()
    poser(page, 'blanc', [8]); total[1] += 8
    assert totaux(page, '.cp-total') == total == [115, -9]
    page.get_by_role('button', name='Revenir à la manche 2').click()
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 3 sur 3').wait_for()
    reprendre(page, 'cités perdues', '.jeu-cites')
    assert 'Manche 3 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text() and totaux(page, '.cp-total') == total
    # Manche 3 : Yanis réussit l'expédition parfaite (156 points)
    total[0] += poser(page, 'vert', [7, 8, 9, 10])
    page.get_by_role('button', name='Suivant').click()
    total[1] += poser(page, 'bleu', [2, 3, 4, 5, 6, 7, 8, 9, 10], 3)
    assert totaux(page, '.cp-total') == total == [129, 147] and '+156' in page.locator('.cp-score').all_inner_texts()
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.cp-onglets', '.cp-colonnes', '.barre-action']); sans_defilement(page, '.cp-corps')
    cap(page, 'c18-cites-manche3-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'soleil')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 129, 'p2': 147} and fin['vainqueurs'] == ['p2'] and fin['detail']['expeditions'] == 5, fin
    print('Les Cités Perdues :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-cites')
    assert page.locator('.detail-cites .fs-rangs .fs-rang').count() == 3 and page.locator('.detail-cites .cp-pastille').count() == 4 + 2 + 1 + 1 + 1 + 1
    cap(page, 'c19-cites-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : à la manche 3, Yanis n'avait aucun Pari sur le bleu
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-cites')
    page.get_by_role('button', name='Manche 3', exact=True).click()
    page.locator('.cp-onglet', has_text='Yanis').click()
    page.locator('.cp-colonne[data-couleur="bleu"] .cp-pari').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 129, 'p2': -9 + 54} and fin['vainqueurs'] == ['p1'], fin
    page.get_by_role('button', name='Fermer').click()

    # Six expéditions, choisies au lancement ; une seule manche, terminée par le menu
    nouvelle_partie(page, 'cités perdues', noms, '.jeu-cites', avant=lambda: page.locator('.option-jeu button', has_text='6 expéditions').click())
    assert page.locator('.cp-colonne').count() == 6 and page.locator('.cp-couleur').all_inner_texts()[-1] == 'Pourpre'
    a = poser(page, 'pourpre', [5, 7, 9, 10], 1)
    page.get_by_role('button', name='Suivant').click()
    b = poser(page, 'pourpre', [2, 3, 4, 6, 8], 2)
    assert (a, b) == (22, 9) and totaux(page, '.cp-total') == [22, 9]
    tient(page, 390, 844, ['.cp-colonnes', '.barre-action'])
    cap(page, 'c20-cites-six')
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'soleil')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 22, 'p2': 9} and fin['detail']['expeditions'] == 6, fin
    # « Rejouer » garde les six expéditions
    page.get_by_role('button', name='Rejouer').click(); page.wait_for_selector('.jeu-cites')
    assert page.locator('.cp-colonne').count() == 6
    abandonner(page)
    ctx.close(); nav.close()

    # Petit écran, six expéditions
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, noms)
    nouvelle_partie(page, 'cités perdues', noms, '.jeu-cites', avant=lambda: page.locator('.option-jeu button', has_text='6 expéditions').click())
    poser(page, 'jaune', [8, 9, 10], 1)
    tient(page, 375, 667, ['.cp-onglets', '.barre-action'])
    cap(page, 'c21-cites-six-petit')
    ctx.close(); nav.close()

def principal():
    import sys
    voulus = sys.argv[1:] or ['nonmerci', 'coloretto', 'scout', 'phase10', 'cites']
    with sync_playwright() as p:
        if 'nonmerci' in voulus: non_merci(p)
        if 'coloretto' in voulus: coloretto(p)
        if 'scout' in voulus: scout(p)
        if 'phase10' in voulus: phase10(p)
        if 'cites' in voulus: cites(p)
    assert not erreurs, erreurs
    print('Lot C : tout est passé, console sans erreur.')

principal()
