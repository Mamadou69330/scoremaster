# Vérification des quatre écrans du lot A de l'étape 7 (jeux de plis à paris), jouée par Claude dans un navigateur
# à la taille d'un iPhone. Skull King : dix manches (touche « 10 », bonus comptés et perdus, total des plis contrôlé,
# correction d'une manche passée, reprise après rechargement, fin, détail, correction), puis huit joueurs sur petit écran.
# Wizard : dix manches à six joueurs (nombre à deux chiffres, valeur refusée), détail, abandon par le menu.
# Le Renard des Bois : partie courte choisie au lancement, bande touchée et glissée, 7 attribués, manche passée corrigée,
# fin au seuil, « Rejouer » garde la longueur. Cat in the Box : trois joueurs (paris 1, 3, 4), groupe exigé, paradoxe,
# correction ; deux joueurs sans pari ; cinq joueurs sur petit écran.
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

# ——— Skull King ———

def points_skull(pari, plis, cartes, bonus=0):
    if pari == 0: return 10 * cartes if plis == 0 else -10 * cartes
    return 20 * pari + bonus if pari == plis else -10 * abs(plis - pari)

def skull_king(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Hugo', 'Inès', 'Yanis'])
    nouvelle_partie(page, 'skull king', ['Camille', 'Hugo', 'Inès', 'Yanis'], '.jeu-skull')
    police(page, 'Pirata One')
    tient(page, 390, 844, ['.sk-piste', '.sk-rangs', '.sk-bonus', '.pave-plis', '.barre-action'])
    cap(page, 'a1-skull-depart')
    attendu = [0, 0, 0, 0]
    def compter(paris, plis, cartes, bonus=(0, 0, 0, 0)):
        for i in range(4): attendu[i] += points_skull(paris[i], plis[i], cartes, bonus[i])

    # Manche 1 : un pari manque, le bouton le dit
    taper(page, [1, 0, 0])
    page.get_by_role('button', name='Passer aux plis').click(); message(page, 'Il manque le pari de Yanis')
    taper(page, [0])
    page.get_by_role('button', name='Passer aux plis').click()
    assert page.locator('.pp-bascule [aria-pressed="true"]').inner_text().endswith('Plis')
    assert page.locator('.sk-jetons button:disabled').count() == 0
    taper(page, [1, 0, 0, 0]); compter([1, 0, 0, 0], [1, 0, 0, 0], 1)
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2').wait_for()

    # Manche 2 : le total des plis ne tombe pas juste, la validation est refusée
    taper(page, [1, 1, 0, 0]); page.get_by_role('button', name='Passer aux plis').click()
    taper(page, [0, 1, 1, 1])
    assert 'alerte' in page.locator('.sk-controle span').first.get_attribute('class')
    page.get_by_role('button', name='Valider la manche 2').click(); message(page, 'Le total doit faire 2')
    page.get_by_role('button', name='Plis de Yanis').click(); taper(page, [0]); compter([1, 1, 0, 0], [0, 1, 1, 0], 2)
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 3').wait_for()
    # une valeur plus grande que la manche est refusée
    taper(page, [7]); message(page, 'se joue à 3 cartes')
    taper(page, [1, 0, 1, 1]); page.get_by_role('button', name='Passer aux plis').click()
    taper(page, [1, 0, 1, 1]); compter([1, 0, 1, 1], [1, 0, 1, 1], 3)
    page.get_by_role('button', name='Valider la manche 3').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 4').wait_for()
    assert nombres(page, '.sk-total') == attendu, (nombres(page, '.sk-total'), attendu)

    # Reprise après rechargement : on retrouve la manche 4, aux paris
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    ouvrir_jeu(page, 'skull king'); page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-skull')
    assert 'Manche 4' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    assert nombres(page, '.sk-total') == attendu

    # Manche 4, comme sur la maquette : Camille tient son pari de 2 avec un 14 de couleur et un pirate (+80)
    taper(page, [2, 0, 1, 1]); page.get_by_role('button', name='Passer aux plis').click()
    taper(page, [2, 0, 1])
    page.get_by_role('button', name='Camille', exact=True).click()
    page.locator('.sk-prise', has_text='14 couleur').click(); page.locator('.sk-prise', has_text='Pirate').click()
    assert page.locator('.sk-rang', has_text='Camille').locator('.sk-precision').inner_text() == 'bonus +40'
    assert page.locator('.sk-rang', has_text='Camille').locator('.sk-points').inner_text() == '+80'
    assert page.locator('.sk-controle span').first.inner_text() == 'Plis saisis : 3 sur 4'
    tient(page, 390, 844, ['.sk-rangs', '.sk-bonus', '.pave-plis', '.barre-action'])
    cap(page, 'a2-skull-manche4')
    # un compteur revient à zéro après son maximum (14 noir : une seule prise possible)
    noir = page.locator('.sk-prise', has_text='14 noir')
    noir.click(); assert noir.locator('.sk-fois').inner_text() == '×1'
    noir.click(); assert noir.locator('.sk-fois').count() == 0
    page.get_by_role('button', name='Plis de Yanis').click(); taper(page, [1]); compter([2, 0, 1, 1], [2, 0, 1, 1], 4, (40, 0, 0, 0))
    page.get_by_role('button', name='Valider la manche 4').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 5').wait_for()

    # Manche 5 : un bonus noté pour un pari manqué est perdu
    taper(page, [1, 1, 1, 2]); page.get_by_role('button', name='Passer aux plis').click()
    taper(page, [2, 1, 1, 1])
    page.get_by_role('button', name='Camille', exact=True).click(); page.locator('.sk-prise', has_text='Skull King').click()
    assert page.locator('.sk-rang', has_text='Camille').locator('.sk-precision').inner_text() == 'bonus perdu'
    assert page.locator('.sk-bonus-total').inner_text() == 'perdu'
    compter([1, 1, 1, 2], [2, 1, 1, 1], 5)
    page.get_by_role('button', name='Valider la manche 5').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 6').wait_for()
    assert nombres(page, '.sk-total') == attendu, (nombres(page, '.sk-total'), attendu)

    # Retour sur la manche 2 par la piste de doublons : Inès avait parié 1, pas 0
    page.get_by_role('button', name='Manche 2', exact=True).click()
    assert 'Manche 2' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    page.get_by_role('button', name='Pari de Inès').click(); taper(page, [1])
    attendu[2] += points_skull(1, 1, 2) - points_skull(0, 1, 2)
    cap(page, 'a3-skull-retour-manche2')
    page.get_by_role('button', name='Revenir à la manche 6').click()
    assert 'Manche 6' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    assert nombres(page, '.sk-total') == attendu

    # Manches 6 à 9 : un joueur prend tous les plis, les autres tiennent leur zéro
    for n in range(6, 10):
        qui = n % 4
        paris = [n if i == qui else 0 for i in range(4)]
        taper(page, paris); page.get_by_role('button', name='Passer aux plis').click(); taper(page, paris); compter(paris, paris, n)
        page.get_by_role('button', name=f'Valider la manche {n}').click()
        page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1}').wait_for()
    # Manche 10 : la touche « 10 » du pavé
    page.locator('.pave-plis button', has_text='10').click(); taper(page, [0, 0, 0])
    assert page.locator('.sk-rang', has_text='Camille').locator('.sk-pari').inner_text() == '10'
    page.get_by_role('button', name='Passer aux plis').click()
    page.locator('.pave-plis button', has_text='10').click(); taper(page, [0, 0, 0]); compter([10, 0, 0, 0], [10, 0, 0, 0], 10)
    assert nombres(page, '.sk-total') == attendu
    cap(page, 'a4-skull-manche10')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['etat'] == 'terminee' and fin['module'] == 'skull-king'
    assert [fin['scores'][f'p{i}'] for i in range(1, 5)] == attendu, (fin['scores'], attendu)
    print('Skull King, quatre joueurs :', attendu, 'vainqueur', fin['vainqueurs'])
    cap(page, 'a5-skull-fin')

    # Détail : la feuille des dix manches
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-plis')
    assert page.locator('.detail-plis .fs-rangs .fs-rang').count() == 10
    assert nombres(page, '.detail-plis .fs-total') == attendu
    assert page.locator('.detail-plis .pp-points.avec-bonus').count() >= 1
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    cap(page, 'a6-skull-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')

    # Correction : à la manche 10, Hugo avait pris un pli
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-skull')
    assert page.get_by_role('button', name='Enregistrer la correction').count() == 1
    page.get_by_role('button', name='Plis de Hugo').click(); taper(page, [1])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Le total doit faire 10')
    page.get_by_role('button', name='Plis de Camille').click(); taper(page, [9])
    attendu[0] += points_skull(10, 9, 10) - points_skull(10, 10, 10)
    attendu[1] += points_skull(0, 1, 10) - points_skull(0, 0, 10)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); page.wait_for_timeout(300)
    assert page.locator('.fete').count() == 0, 'la fête repart après une correction'
    fin = scores_fin(page)
    assert [fin['scores'][f'p{i}'] for i in range(1, 5)] == attendu, (fin['scores'], attendu)
    ctx.close(); nav.close()

    # Huit joueurs sur un petit écran : les rangs défilent, le pavé et les boutons restent à l'écran
    nav, ctx, page = lancer(p, 375, 667)
    noms = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou', 'Maxime', 'Sacha', 'Noé']
    joueurs(page, noms)
    nouvelle_partie(page, 'skull king', noms, '.jeu-skull')
    taper(page, [0, 1, 0, 0, 0, 0, 0, 0])
    tient(page, 375, 667, ['.sk-piste', '.sk-bonus', '.pave-plis', '.barre-action'])
    assert page.evaluate("(() => { const r = document.querySelector('.sk-rangs'); return r.scrollHeight > r.clientHeight; })()"), 'les rangs devraient défiler'
    b = page.locator('.sk-rang.actif').bounding_box(); zone = page.locator('.sk-rangs').bounding_box()
    assert b['y'] >= zone['y'] - 1 and b['y'] + b['height'] <= zone['y'] + zone['height'] + 1, 'le rang choisi doit rester visible'
    cap(page, 'a7-skull-huit-petit')
    page.get_by_role('button', name='Passer aux plis').click(); taper(page, [0, 1, 0, 0, 0, 0, 0, 0])
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2').wait_for()
    assert nombres(page, '.sk-total') == [10, 20, 10, 10, 10, 10, 10, 10]
    ctx.close(); nav.close()

# ——— Wizard ———

def points_wizard(pari, plis):
    return 20 + 10 * plis if pari == plis else -10 * abs(plis - pari)

def wizard(p):
    nav, ctx, page = lancer(p)
    noms = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou', 'Maxime']
    joueurs(page, noms)
    # À deux, le jeu refuse la tablée
    ouvrir_jeu(page, 'wizard'); page.get_by_role('button', name='Nouvelle partie').click()
    for nom in noms[:2]: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click(); message(page, 'de 3 à 6 joueurs')
    page.get_by_role('button', name='Wizard').first.click()   # retour à la page du jeu

    # Quatre joueurs, comme sur la maquette, puis abandon par le menu
    nouvelle_partie(page, 'wizard', noms[:4], '.jeu-wizard')
    police(page, 'Almendra')
    assert 'Manche 1 sur 15' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    taper(page, [5]); message(page, 'une seule carte')
    feuille = [([0, 1, 0, 0], [0, 1, 0, 0]), ([1, 0, 1, 1], [1, 0, 0, 1]), ([1, 1, 0, 1], [2, 1, 0, 0]), ([2, 1, 0, 2], [2, 0, 0, 2]), ([1, 2, 1, 1], [1, 3, 1, 0])]
    attendu = [0, 0, 0, 0]
    for n, (paris, plis) in enumerate(feuille, 1):
        taper(page, paris); page.get_by_role('button', name='Passer aux plis').click(); taper(page, plis)
        for i in range(4): attendu[i] += points_wizard(paris[i], plis[i])
        page.get_by_role('button', name=f'Valider la manche {n}').click()
        page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1} sur').wait_for()
    assert nombres(page, '.fs-totaux .fs-total') == attendu == [110, 60, 80, 70], (nombres(page, '.fs-totaux .fs-total'), attendu)
    taper(page, [2, 1])
    assert page.locator('.wz-controle').inner_text() == 'Paris : 3 pour 6 plis'
    tient(page, 390, 844, ['.feuille-score', '.pave-plis', '.barre-action'])
    cap(page, 'b1-wizard-manche6')
    # une manche passée se retouche en touchant sa case : Inès, manche 2
    page.get_by_role('button', name='Manche 2, Inès').click(); taper(page, [0])
    attendu[2] += points_wizard(0, 0) - points_wizard(1, 0)
    assert nombres(page, '.fs-totaux .fs-total') == attendu
    page.get_by_role('button', name='Revenir à la manche 6').click()
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Rappel du décompte').click()
    assert page.locator('.rappel-decompte p').count() >= 4 and page.locator('.rappel-decompte .aide').count() == 0
    cap(page, 'b2-wizard-rappel')
    page.get_by_role('button', name='Fermer').click()
    abandonner(page)

    # Six joueurs : dix manches, jusqu'au bout
    nouvelle_partie(page, 'wizard', noms, '.jeu-wizard')
    assert 'Manche 1 sur 10' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    attendu = [0] * 6
    for n in range(1, 11):
        qui = (n - 1) % 6
        paris = [n if i == qui else 0 for i in range(6)]
        plis = list(paris)
        if n == 4: plis = [1, 0, 0, 3, 0, 0]          # Yanis manque son pari de 4, Camille son zéro
        if n == 7:                                     # le total des plis ne tombe pas juste
            taper(page, paris); page.get_by_role('button', name='Passer aux plis').click(); taper(page, [6, 0, 0, 0, 0, 0])
            page.get_by_role('button', name='Valider la manche 7').click(); message(page, 'Le total doit faire 7')
            page.get_by_role('button', name='Manche 7, Camille').click(); taper(page, [7])
        else:
            taper(page, paris); page.get_by_role('button', name='Passer aux plis').click(); taper(page, plis)
        if n == 10:
            # « 1 » puis « 0 » : dix. La case de Yanis a attendu le second chiffre.
            assert page.locator('.manche-en-cours .pp-case').nth(3).locator('.pp-pari').inner_text() == '10'
            assert page.locator('.manche-en-cours .pp-case').nth(3).locator('.pp-pli').inner_text() == '10'
        for i in range(6): attendu[i] += points_wizard(paris[i], plis[i])
        if n < 10:
            page.get_by_role('button', name=f'Valider la manche {n}').click()
            page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1} sur').wait_for()
    assert nombres(page, '.fs-totaux .fs-total') == attendu, (nombres(page, '.fs-totaux .fs-total'), attendu)
    tient(page, 390, 844, ['.feuille-score', '.pave-plis', '.barre-action'])
    cap(page, 'b3-wizard-six-manche10')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert [fin['scores'][f'p{i}'] for i in range(1, 7)] == attendu, (fin['scores'], attendu)
    print('Wizard, six joueurs :', attendu, 'vainqueur', fin['vainqueurs'])
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-plis')
    assert page.locator('.detail-plis .fs-rangs .fs-rang').count() == 10
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    cap(page, 'b4-wizard-detail')
    ctx.close(); nav.close()

    # Six joueurs sur un petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, noms)
    nouvelle_partie(page, 'wizard', noms, '.jeu-wizard')
    for n in range(1, 4):
        paris = [n if i == 0 else 0 for i in range(6)]
        taper(page, paris); page.get_by_role('button', name='Passer aux plis').click(); taper(page, paris)
        page.get_by_role('button', name=f'Valider la manche {n}').click()
        page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1} sur').wait_for()
    tient(page, 375, 667, ['.fs-totaux', '.pave-plis', '.barre-action'])
    cap(page, 'b5-wizard-six-petit')
    ctx.close(); nav.close()

# ——— Le Renard des Bois ———

def bande(page, plis, glisser_depuis=None):
    b = page.locator('.rb-bande').bounding_box()
    x = lambda n: b['x'] + b['width'] * n / 13
    y = b['y'] + b['height'] / 2
    if glisser_depuis is None: page.mouse.click(x(plis), y)
    else:
        page.mouse.move(x(glisser_depuis), y); page.mouse.down()
        for n in range(glisser_depuis, plis + 1): page.mouse.move(x(n), y)
        page.mouse.up()

def renard(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Yanis', 'Hugo'])
    # Trois joueurs : refusé. Puis deux joueurs, en partie courte.
    ouvrir_jeu(page, 'renard des bois'); page.get_by_role('button', name='Nouvelle partie').click()
    for nom in ['Camille', 'Yanis', 'Hugo']: page.locator('.puce-joueur', has_text=nom).click()
    assert page.locator('.option-jeu .segments [aria-pressed="true"]').inner_text().startswith('21 points')
    page.get_by_role('button', name='Commencer la partie').click(); message(page, 'se joue à 2 joueurs')
    page.get_by_role('button', name='Retirer Hugo de la table').click()
    page.locator('.option-jeu .segments button', has_text='16 points').click()
    assert page.locator('.option-jeu .segments [aria-pressed="true"]').inner_text().startswith('16 points')
    cap(page, 'c1-renard-lancement')
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.jeu-renard')
    police(page, 'Playfair Display')
    assert page.locator('.rb-sur').all_inner_texts() == ['sur 16', 'sur 16']
    tient(page, 390, 844, ['.rb-panneaux', '.rb-bande', '.rb-sept', '.barre-action'])
    cap(page, 'c2-renard-depart')
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Partage d’abord les 13 plis')

    # Manche 1 : Camille 9 plis et un 7 (+7), Yanis 4 plis et un 7 (+2)
    bande(page, 9)
    page.locator('.rb-tuile').nth(0).click()
    page.locator('.rb-tuile').nth(1).click(); page.locator('.rb-tuile').nth(1).click()
    assert page.locator('.rb-part').all_inner_texts() == ['9 plis\nVictoire : 6 points', '4 plis\nDéfaite : 1 point']
    assert page.locator('.rb-gain').all_inner_texts() == ['+7', '+2']
    assert nombres(page, '.rb-panneau .rb-total') == [7, 2]
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.rb-manche', has_text='Manche 2').wait_for()

    # Manche 2, aux boutons « +1 pli » : on part du milieu. 5 plis (+2) ; 8 plis et deux 7 (+8)
    page.get_by_role('button', name='Un pli de plus pour Yanis').click()
    assert page.locator('.rb-part .rb-plis').all_inner_texts() == ['6 plis', '7 plis']
    page.get_by_role('button', name='Un pli de plus pour Yanis').click()
    for i in (0, 2): page.locator('.rb-tuile').nth(i).click(); page.locator('.rb-tuile').nth(i).click()
    assert page.locator('.rb-gain').all_inner_texts() == ['+2', '+8']
    assert nombres(page, '.rb-panneau .rb-total') == [9, 10]
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.rb-manche', has_text='Manche 3').wait_for()
    assert page.locator('.rb-ligne').all_inner_texts()[0].split('\n') == ['+7', '9 plis, un 7', 'Manche 1', '4 plis, un 7', '+2']
    assert page.locator('.rb-ligne').all_inner_texts()[1].split('\n') == ['+2', '5 plis', 'Manche 2', '8 plis, deux 7', '+8']

    # Reprise après rechargement
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    ouvrir_jeu(page, 'renard des bois'); page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-renard')
    assert nombres(page, '.rb-panneau .rb-total') == [9, 10] and 'Manche 3' in page.locator('.rb-manche').inner_text()

    # Manche 3 comme sur la maquette (8 plis et un 7 chacun), pour la capture ; puis on corrige la manche 1
    bande(page, 8); page.locator('.rb-tuile').nth(0).click(); page.locator('.rb-tuile').nth(1).click(); page.locator('.rb-tuile').nth(1).click()
    assert nombres(page, '.rb-panneau .rb-total') == [16, 13]
    tient(page, 390, 844, ['.rb-panneaux', '.rb-bande', '.rb-sept', '.rb-passees', '.barre-action'])
    cap(page, 'c3-renard-manche3')
    assert page.get_by_role('button', name='Terminer la partie').count() == 1   # 16 points atteints
    page.get_by_role('button', name='Corriger la manche 1').click()
    assert 'Manche 1' in page.locator('.rb-manche').inner_text() and 'Correction' in page.locator('.rb-consigne').first.inner_text()
    bande(page, 10)   # Camille avait pris 10 plis : rien, plus son 7
    assert page.locator('.rb-part').all_inner_texts() == ['10 plis\nCupidité : 0 point', '3 plis\nHumilité : 6 points']
    cap(page, 'c4-renard-correction-manche1')
    page.get_by_role('button', name='Revenir à la manche 3').click()
    assert nombres(page, '.rb-panneau .rb-total') == [10, 18]
    # Manche 3, pour de bon, en glissant le doigt : Camille 4 plis (+1), Yanis 9 plis (+6), aucun 7
    for i in (0, 1):
        while 'Pas sorti' not in page.locator('.rb-tuile').nth(i).inner_text(): page.locator('.rb-tuile').nth(i).click()
    bande(page, 4, glisser_depuis=1)
    assert page.locator('.rb-part .rb-plis').all_inner_texts() == ['4 plis', '9 plis']
    assert nombres(page, '.rb-panneau .rb-total') == [4, 21]
    assert page.locator('.rb-reste').all_inner_texts() == ['encore 12 points', '16 points atteints']
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'feuilles')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 4, 'p2': 21} and fin['vainqueurs'] == ['p2'] and fin['detail']['seuil'] == 16, fin
    print('Le Renard des Bois :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    cap(page, 'c5-renard-fin')
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-renard')
    assert page.locator('.detail-renard .rb-ligne').count() == 3 and 'Partie en 16 points' in page.locator('.rb-note').inner_text()
    cap(page, 'c6-renard-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')

    # Correction après la fin : à la manche 3, un 7 pour Camille
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-renard')
    page.get_by_role('button', name='Corriger la manche 3').click()
    page.locator('.rb-tuile').nth(2).click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    assert scores_fin(page)['scores'] == {'p1': 5, 'p2': 21}
    # « Rejouer » garde la partie courte
    page.get_by_role('button', name='Rejouer avec les mêmes joueurs').click(); page.wait_for_selector('.jeu-renard')
    assert page.locator('.rb-sur').all_inner_texts() == ['sur 16', 'sur 16']
    abandonner(page)
    # et le lancement propose de nouveau 16 points
    ouvrir_jeu(page, 'renard des bois'); page.get_by_role('button', name='Nouvelle partie').click()
    assert page.locator('.option-jeu .segments [aria-pressed="true"]').inner_text().startswith('16 points')
    ctx.close(); nav.close()

    # Petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, ['Camille', 'Yanis'])
    nouvelle_partie(page, 'renard des bois', ['Camille', 'Yanis'], '.jeu-renard')
    bande(page, 6); page.locator('.rb-tuile').nth(0).click()
    page.get_by_role('button', name='Valider la manche 1').click(); page.locator('.rb-manche', has_text='Manche 2').wait_for()
    bande(page, 7)
    tient(page, 375, 667, ['.rb-panneaux', '.rb-bande', '.rb-sept', '.barre-action'])
    cap(page, 'c7-renard-petit')
    ctx.close(); nav.close()

# ——— Cat in the Box ———

def parier(page, nom, n):
    page.get_by_role('button', name=f'Pari de {n} pour {nom}').click()

def cat(p):
    nav, ctx, page = lancer(p)
    noms = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou']
    joueurs(page, noms)
    # Trois joueurs : les paris proposés sont 1, 3 et 4
    nouvelle_partie(page, 'cat in the box', noms[:3], '.jeu-cat')
    police(page, 'Kaisei Decol')
    assert page.locator('.cb-rang').first.locator('.cb-paris button').all_inner_texts() == ['1', '3', '4']
    assert 'Manche 1 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    # Manche 1 : les trois paris sont tenus, il faut donc les trois groupes
    for nom, n in [('Camille', 1), ('Hugo', 3)]: parier(page, nom, n)
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Il manque un pari')
    parier(page, 'Inès', 4)
    taper(page, [1, 3, 4])
    assert page.locator('.cb-etat').all_inner_texts() == ['Pari tenu'] * 3
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Il manque 3 groupes')
    taper(page, [5, 2, 3])
    assert nombres(page, '.cb-total > .num:first-child') == [6, 5, 7]
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2 sur 3').wait_for()
    # Manche 2 : Hugo provoque un paradoxe avec 2 plis
    for nom, n in [('Camille', 3), ('Hugo', 1), ('Inès', 4)]: parier(page, nom, n)
    taper(page, [2, 2, 1])
    page.locator('.puce-clos', has_text='Hugo').click()
    assert page.locator('.cb-etat').all_inner_texts() == ['Pari manqué', 'Paradoxe', 'Pari manqué']
    assert page.locator('.cb-gain').all_inner_texts() == ['+2', '−2', '+1']
    assert page.locator('.cb-boite.inutile').count() == 3
    cap(page, 'd1-cat-trois-paradoxe')
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 3 sur 3').wait_for()
    # Reprise après rechargement
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    ouvrir_jeu(page, 'cat in the box'); page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-cat')
    assert 'Manche 3 sur 3' in page.locator('.sous-titre-jeu .titre-jeu').inner_text()
    assert nombres(page, '.cb-total > .num:first-child') == [8, 3, 8]
    # Manche 3, la dernière : Camille et Inès tiennent leur pari
    for nom, n in [('Camille', 1), ('Hugo', 1), ('Inès', 3)]: parier(page, nom, n)
    taper(page, [1, 4, 3]); taper(page, [3, 2])
    assert nombres(page, '.cb-total > .num:first-child') == [12, 7, 13]
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 12, 'p2': 7, 'p3': 13} and fin['vainqueurs'] == ['p3'], fin
    print('Cat in the Box, trois joueurs :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-cat')
    assert page.locator('.detail-cat .fs-rangs .fs-rang').count() == 3 and page.locator('.detail-cat .cb-case.paradoxe').count() == 1
    cap(page, 'd2-cat-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : pas de paradoxe à la manche 2, finalement
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-cat')
    page.get_by_role('button', name='Manche 2', exact=True).click()
    page.locator('.puce-clos', has_text='Hugo').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    assert scores_fin(page)['scores'] == {'p1': 12, 'p2': 11, 'p3': 13}
    page.get_by_role('button', name='Fermer').click()

    # Quatre joueurs, comme sur la maquette : paris 1, 2, 3
    nouvelle_partie(page, 'cat in the box', noms[:4], '.jeu-cat')
    assert page.locator('.cb-rang').first.locator('.cb-paris button').all_inner_texts() == ['1', '2', '3']
    for nom, n in [('Camille', 1), ('Hugo', 2), ('Inès', 1), ('Yanis', 3)]: parier(page, nom, n)
    taper(page, [1, 2, 3, 2]); taper(page, [3, 2])
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2 sur 4').wait_for()
    for nom, n in [('Camille', 2), ('Hugo', 1), ('Inès', 3), ('Yanis', 1)]: parier(page, nom, n)
    taper(page, [2, 2, 1, 1]); page.locator('.puce-clos', has_text='Hugo').click(); taper(page, [4])
    assert page.locator('.cb-boite.actif').get_attribute('aria-label') == 'Groupe de Yanis'
    tient(page, 390, 844, ['.cb-rangs', '.zone-clos', '.pave-plis', '.barre-action'])
    cap(page, 'd3-cat-quatre-manche2')
    abandonner(page)

    # Deux joueurs : pas de pari, le bonus va à qui gagne 4 plis ou moins
    nouvelle_partie(page, 'cat in the box', noms[:2], '.jeu-cat')
    assert page.locator('.cb-paris').count() == 0 and page.locator('.jeu-cat.sans-pari').count() == 1
    taper(page, [3, 5])
    assert page.locator('.cb-etat').all_inner_texts() == ['Bonus acquis', 'Pas de bonus']
    taper(page, [4])
    assert nombres(page, '.cb-total > .num:first-child') == [7, 5]
    cap(page, 'd4-cat-deux')
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.sous-titre-jeu .titre-jeu', has_text='Manche 2 sur 2').wait_for()
    taper(page, [5, 4]); taper(page, [2])
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 12, 'p2': 11} and fin['vainqueurs'] == ['p1'], fin
    ctx.close(); nav.close()

    # Cinq joueurs sur un petit écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, noms)
    nouvelle_partie(page, 'cat in the box', noms, '.jeu-cat')
    for nom, n in zip(noms, [1, 2, 3, 1, 2]): parier(page, nom, n)
    taper(page, [1, 2, 2, 1, 1]); taper(page, [3])
    tient(page, 375, 667, ['.zone-clos', '.pave-plis', '.barre-action'])
    b = page.locator('.cb-boite.actif').bounding_box(); zone = page.locator('.cb-rangs').bounding_box()
    assert b['y'] >= zone['y'] - 1 and b['y'] + b['height'] <= zone['y'] + zone['height'] + 1, 'la case choisie doit rester visible'
    cap(page, 'd5-cat-cinq-petit')
    ctx.close(); nav.close()

def principal():
    import sys
    voulus = sys.argv[1:] or ['skull', 'wizard', 'renard', 'cat']
    with sync_playwright() as p:
        if 'skull' in voulus: skull_king(p)
        if 'wizard' in voulus: wizard(p)
        if 'renard' in voulus: renard(p)
        if 'cat' in voulus: cat(p)
    assert not erreurs, erreurs
    print('Lot A : tout est passé, console sans erreur.')

principal()
