# Vérification des cinq écrans du lot D de l'étape 7 (jeux de plateau à décompte final), jouée par Claude dans un
# navigateur à la taille d'un iPhone. Une partie complète par jeu, totaux recalculés à part dans ce fichier, reprise
# après rechargement, détail, correction, fête, options du lancement, tablées extrêmes sur petit écran.
# 7 Wonders : la maquette (88 points), science placée au mieux, dettes de Cities, total négatif, départage aux pièces.
# Kingdomino : la maquette (42 points), pinceau glissé à la souris et au doigt, château, gomme, Grand Duel.
# Les Aventuriers du Rail : la maquette (130 points), talons de billets, recompte des routes, Europe et ses gares,
# Scandinavie et son Globe-trotter. Citadelles : la maquette (34 points), première cité complète, cité à 8 quartiers.
# Dominion : la maquette (53 points), piles dépassées, Jardins, égalité départagée au nombre de tours.
# Avec un nom de jeu en argument, un seul : wonders, kingdomino, aventuriers, citadelles, dominion.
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
    # « recherche » : le texte tapé, ou (texte, identifiant de la fiche) quand plusieurs fiches répondent
    texte, fiche = recherche if isinstance(recherche, tuple) else (recherche, None)
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', texte)
    (page.locator(f'.tuile[data-id="{fiche}"]') if fiche else page.locator('.tuile').first).click()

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
    page.wait_for_selector('.fete', state='detached', timeout=5000)

def scores_fin(page):
    return page.evaluate("import('./js/contexte.js').then((m) => { const p = m.app.depot.parties()[0]; return { etat: p.etat, module: p.module, scores: p.resultat?.scores, rangs: p.resultat?.rangs, vainqueurs: p.resultat?.vainqueurs, detail: p.detail }; })")

def police(page, nom):
    page.wait_for_function(f"document.fonts.check(\"20px '{nom}'\")")

def abandonner(page):
    page.get_by_role('button', name='Menu du jeu').click()
    page.get_by_role('button', name='Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click()
    message(page, 'Partie abandonnée')

TOUS = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou', 'Max', 'Zoé', 'Noé']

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

def option(page, nom, choix):
    page.locator('.option-jeu', has_text=nom).get_by_role('button', name=choix).click()

def rappel(page, extrait):
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Rappel du décompte').click()
    texte = page.locator('.rappel-decompte').inner_text()
    assert extrait in texte and page.locator('.rappel-decompte .aide').count() == 0, texte
    assert '\u2014' not in texte and '\u2013' not in texte, 'tiret long dans le rappel'
    page.get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')

def calme(page):
    """Attend que le message bref soit parti, pour une capture nette."""
    page.wait_for_function("document.getElementById('message').hidden")

def hauteurs(page, selecteur):
    return page.evaluate('(s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect().height)', selecteur)

def touches_assez_grandes(page, selecteur, mini=44):
    """Chaque bouton visible de la zone fait au moins « mini » px de haut et de large."""
    petits = page.evaluate("""([s, mini]) => [...document.querySelectorAll(s)].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return [b.getAttribute('aria-label') || b.textContent.trim().slice(0, 20), Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < mini - 0.5 || h < mini - 0.5)""", [selecteur, mini])
    assert not petits, f'touches trop petites : {petits}'

def titre_tient(page):
    assert page.evaluate("(() => { const t = document.querySelector('.entete-jeu .titre'); return t.scrollWidth <= t.clientWidth + 1 && t.scrollHeight <= t.clientHeight + 1 && t.getBoundingClientRect().height <= 46; })()"), 'le titre du jeu déborde'

# --- 7 Wonders ---

def science_7w(compas, tablettes, rouages, choix=0):
    """Cartes vertes : carré de chaque symbole, 7 points par série de trois ; les symboles au choix placés au mieux."""
    mieux = 0
    for a in range(choix + 1):
        for b in range(choix + 1 - a):
            n = [compas + a, tablettes + b, rouages + choix - a - b]
            mieux = max(mieux, sum(v * v for v in n) + 7 * min(n))
    return mieux

def ligne_7w(page, nom): return page.locator('.sw-ligne', has=page.locator('.sw-nom', has_text=nom))

def symbole_7w(page, nom, n):
    for _ in range(n): page.get_by_role('button', name=f'Ajouter : {nom}', exact=True).click()

def wonders(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    def toutes(): option(page, 'Leaders', 'Avec'); option(page, 'Cities', 'Avec'); option(page, 'Armada', 'Avec')
    nouvelle_partie(page, '7 wonders', noms, '.jeu-7w', avant=toutes)
    police(page, 'Playfair Display')
    assert page.locator('.sw-ligne').count() == 10 and page.locator('.sw-nom').all_inner_texts() == ['Militaire', 'Trésor', 'Merveille', 'Civil', 'Commerce', 'Science', 'Guildes', 'Leaders', 'Cities', 'Armada']
    tient(page, 390, 844, ['.lc-onglets', '.sw-carnet', '.sw-zone', '.barre-action'])
    rappel(page, 'Science')
    # Camille, comme sur la maquette, tout au clavier : Entrée passe au champ suivant, puis à la ligne suivante
    taper(page, [6]); page.keyboard.press('Enter')
    assert ligne_7w(page, 'Trésor').get_attribute('aria-pressed') == 'true' and page.locator('.sw-champ').count() == 2
    taper(page, [14]); page.keyboard.press('Enter')
    assert page.locator('.sw-champ.actif').inner_text().split() == ['Dettes', '0']
    taper(page, [1]); page.keyboard.press('Enter')
    assert ligne_7w(page, 'Trésor').locator('.sw-precision').inner_text() == '14 pièces, 1 dette' and ligne_7w(page, 'Trésor').locator('.sw-valeur').inner_text() == '3'
    taper(page, [10]); page.keyboard.press('Enter'); taper(page, [13]); page.keyboard.press('Enter'); taper(page, [4]); page.keyboard.press('Enter')
    # La science : quatre compteurs à la place du pavé, le symbole au choix placé au mieux
    assert ligne_7w(page, 'Science').get_attribute('aria-pressed') == 'true' and page.locator('.sw-zone .pave').count() == 0 and page.locator('.sw-symbole').count() == 4
    symbole_7w(page, 'Compas', 2); symbole_7w(page, 'Tablettes', 3); symbole_7w(page, 'Rouages', 1)
    assert page.locator('.sw-total-science').inner_text() == str(science_7w(2, 3, 1)) == '21'
    symbole_7w(page, 'Symbole au choix', 1)
    assert page.locator('.sw-total-science').inner_text() == str(science_7w(2, 3, 1, 1)) == '31'
    assert page.locator('.sw-calcul').inner_text().replace('\n', ' ').startswith('4 + 9 + 4, et 2 séries de 7 points. Symbole au choix compté en rouage.')
    touches_assez_grandes(page, '.sw-science button')
    cap(page, 'd01-7w-science-maquette-en-cours')
    page.keyboard.press('Enter'); taper(page, [7]); page.keyboard.press('Enter'); taper(page, [5]); page.keyboard.press('Enter'); taper(page, [3]); page.keyboard.press('Enter'); taper(page, [6])
    camille = 6 + (14 // 3 - 1) + 10 + 13 + 4 + science_7w(2, 3, 1, 1) + 7 + 5 + 3 + 6
    assert camille == 88 and totaux(page, '.lc-total') == [88, None, None, None]
    assert nombres(page, '.sw-valeur') == [6, 3, 10, 13, 4, 31, 7, 5, 3, 6]
    ligne_7w(page, 'Science').click()
    cap(page, 'd01-7w-maquette')
    # Un nombre trop grand est refusé
    ligne_7w(page, 'Civil').click(); taper(page, [100]); message(page, 'Pas plus de 99')
    assert ligne_7w(page, 'Civil').locator('.sw-valeur').inner_text() == '10'
    ligne_7w(page, 'Civil').click(); taper(page, [13]); assert totaux(page, '.lc-total')[0] == 88
    # Terminer trop tôt : l'app dit ce qui manque
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque le carnet de 3 joueurs')
    assert 'Hugo' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    # Hugo : un total militaire négatif avec la touche +/−, des pièces sans dette, trois compas
    page.locator('.pave button', has_text='3').click(); page.get_by_role('button', name='Changer le signe').click()
    assert ligne_7w(page, 'Militaire').locator('.sw-valeur').inner_text() == '−3'
    ligne_7w(page, 'Trésor').click(); taper(page, [7])
    ligne_7w(page, 'Merveille').click(); taper(page, [3])
    ligne_7w(page, 'Civil').click(); taper(page, [20])
    ligne_7w(page, 'Science').click(); symbole_7w(page, 'Compas', 3)
    ligne_7w(page, 'Guildes').click(); taper(page, [5])
    hugo = -3 + 7 // 3 + 3 + 20 + science_7w(3, 0, 0) + 5
    assert hugo == 36 and totaux(page, '.lc-total') == [88, 36, None, None]
    reprendre(page, '7 wonders', '.jeu-7w')
    assert totaux(page, '.lc-total') == [88, 36, None, None] and 'Inès' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    # Inès finit à égalité avec Camille, avec moins de pièces : Camille reste seule en tête
    ligne_7w(page, 'Civil').click(); taper(page, [85]); ligne_7w(page, 'Trésor').click(); taper(page, [9])
    page.get_by_role('button', name='Joueur suivant').click()
    assert 'Yanis' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    # Yanis : deux symboles au choix seuls (ils valent mieux regroupés), une dette sans pièce
    ligne_7w(page, 'Science').click(); symbole_7w(page, 'Symbole au choix', 2)
    assert page.locator('.sw-total-science').inner_text() == str(science_7w(0, 0, 0, 2)) == '4'
    ligne_7w(page, 'Trésor').click(); page.locator('.sw-champ', has_text='Dettes').click(); taper(page, [2])
    ligne_7w(page, 'Armada').click(); page.keyboard.press('-'); taper(page, [4])
    yanis = 4 - 2 - 4
    assert totaux(page, '.lc-total') == [88, 36, 88, yanis] == [88, 36, 88, -2]
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.sw-carnet', '.sw-zone', '.barre-action']); sans_defilement(page, '.sw-corps')
    assert min(hauteurs(page, '.sw-ligne')) >= 44, hauteurs(page, '.sw-ligne')
    cap(page, 'd02-7w-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'soleil')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 88, 'p2': 36, 'p3': 88, 'p4': -2} and fin['vainqueurs'] == ['p1'] and fin['rangs'] == {'p1': 1, 'p3': 2, 'p2': 3, 'p4': 4}, fin
    print('7 Wonders :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-sw')
    assert page.locator('.detail-sw .lc-fiche').count() == 4 and page.locator('.detail-sw .lc-fiche').first.locator('.sw-lignes-detail > div').count() == 10
    assert nombres(page, '.detail-sw .lc-fiche:first-child .sw-lignes-detail .num') == [6, 3, 10, 13, 4, 31, 7, 5, 3, 6]
    cap(page, 'd03-7w-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Hugo n'avait perdu qu'un jeton de conflit
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-7w')
    page.locator('.lc-onglet', has_text='Hugo').click(); ligne_7w(page, 'Militaire').click(); page.keyboard.press('-'); taper(page, [1])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 88, 'p2': 38, 'p3': 88, 'p4': -2}, fin
    page.get_by_role('button', name='Fermer').click()

    # Jeu de base seul : sept lignes, pas de dette
    def aucune(): option(page, 'Leaders', 'Sans'); option(page, 'Cities', 'Sans'); option(page, 'Armada', 'Sans')
    nouvelle_partie(page, '7 wonders', noms[:3], '.jeu-7w', avant=aucune)
    assert page.locator('.sw-nom').all_inner_texts() == ['Militaire', 'Trésor', 'Merveille', 'Civil', 'Commerce', 'Science', 'Guildes']
    ligne_7w(page, 'Trésor').click(); assert page.locator('.sw-champ').count() == 0
    taper(page, [11]); assert totaux(page, '.lc-total') == [11 // 3, None, None]
    tient(page, 390, 844, ['.sw-carnet', '.sw-zone', '.barre-action'])
    calme(page); cap(page, 'd04-7w-base')
    abandonner(page)
    ctx.close(); nav.close()

    # Petit écran, huit joueurs, les trois extensions
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, '7 wonders', TOUS, '.jeu-7w', avant=toutes)
    assert page.locator('.lc-onglet').count() == 8
    tient(page, 375, 667, ['.lc-onglets', '.sw-carnet', '.sw-zone', '.barre-action']); sans_defilement(page, '.sw-corps')
    assert min(hauteurs(page, '.sw-ligne')) >= 36, hauteurs(page, '.sw-ligne')
    ligne_7w(page, 'Science').click(); symbole_7w(page, 'Tablettes', 4)
    tient(page, 375, 667, ['.sw-carnet', '.sw-science', '.barre-action'])
    assert totaux(page, '.lc-total')[0] == 16
    cap(page, 'd05-7w-huit-petit')
    ctx.close(); nav.close()

# --- Kingdomino ---

TERRAINS = {'B': 'Blé', 'F': 'Forêt', 'L': 'Lac', 'P': 'Pré', 'M': 'Marais', 'N': 'Mine'}

def score_kd(grille, harmonie=False, milieu=False):
    """Décompte refait à part : un domaine vaut ses cases multipliées par ses couronnes. « grille » : lignes de cases
    ('' vide, 'C' château, 'L2' lac à deux couronnes). Rend (total, domaines, plus grand domaine, couronnes)."""
    n = len(grille)
    vus, domaines = set(), []
    for r in range(n):
        for c in range(n):
            t = grille[r][c][:1]
            if (r, c) in vus or t in ('', 'C'): continue
            pile, cases, couronnes = [(r, c)], 0, 0
            vus.add((r, c))
            while pile:
                y, x = pile.pop(); cases += 1; couronnes += int(grille[y][x][1:] or 0)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    v = (y + dy, x + dx)
                    if 0 <= v[0] < n and 0 <= v[1] < n and v not in vus and grille[v[0]][v[1]][:1] == t: vus.add(v); pile.append(v)
            domaines.append((cases, couronnes))
    points = sum(a * b for a, b in domaines)
    plein = all(case for ligne in grille for case in ligne)
    chateau = [(r, c) for r in range(n) for c in range(n) if grille[r][c] == 'C']
    centre = bool(chateau) and all(not grille[r][c] or (abs(r - chateau[0][0]) <= n // 2 and abs(c - chateau[0][1]) <= n // 2) for r in range(n) for c in range(n))
    total = points + (5 if harmonie and plein else 0) + (10 if milieu and centre else 0)
    return total, points, max([a for a, _ in domaines] or [0]), sum(b for _, b in domaines)

def case_kd(page, r, c, n=5): return page.locator('.kd-case').nth(r * n + c)

def peindre_kd(page, grille):
    """Dessine un royaume : un terrain après l'autre, puis les couronnes, puis le château s'il n'est pas au centre."""
    n = len(grille)
    for code, nom in TERRAINS.items():
        cases = [(r, c) for r in range(n) for c in range(n) if grille[r][c][:1] == code]
        if not cases: continue
        page.locator('.kd-pinceau', has_text=nom).click()
        for r, c in cases: case_kd(page, r, c, n).click()
    page.locator('.kd-outil', has_text='Couronne').click()
    for r in range(n):
        for c in range(n):
            for _ in range(int(grille[r][c][1:] or 0) if grille[r][c] != 'C' else 0): case_kd(page, r, c, n).click()
    chateau = [(r, c) for r in range(n) for c in range(n) if grille[r][c] == 'C']
    if chateau and chateau[0] != (n // 2, n // 2):
        page.locator('.kd-outil', has_text='Château').click(); case_kd(page, *chateau[0], n).click()
        if not grille[n // 2][n // 2]: page.locator('.kd-outil', has_text='Gomme').click(); case_kd(page, n // 2, n // 2, n).click()

def lu_kd(page, n=5):
    """Le royaume tel que l'écran le montre : terrain de chaque case et nombre de couronnes dessinées."""
    cases = page.evaluate("[...document.querySelectorAll('.kd-corps .kd-case')].map((c) => [c.dataset.terrain, c.querySelectorAll('.kd-couronne').length])")
    plat = ['' if t == 'vide' else 'C' if t == 'chateau' else t + (str(k) if k else '') for t, k in cases]
    return [plat[i * n:(i + 1) * n] for i in range(n)]

def centre_de(page, r, c, n=5):
    b = case_kd(page, r, c, n).bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

MAQUETTE_KD = [['B', 'B', 'F', 'F', 'L'], ['B1', 'P', 'F1', 'L', 'L2'], ['P', 'P', 'C', 'M', 'N2'], ['F', 'P1', 'M1', 'M', 'N'], ['F', 'F', 'L', 'L1', 'N']]

def kingdomino(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    def regles(h, m, d):
        return lambda: (option(page, 'Harmonie', 'Avec' if h else 'Sans'), option(page, 'Empire du milieu', 'Avec' if m else 'Sans'), option(page, 'Grand Duel', 'Avec' if d else 'Sans'))
    nouvelle_partie(page, 'kingdomino', noms, '.jeu-kingdomino', avant=regles(True, True, False))
    police(page, 'Grandstander')
    assert page.locator('.kd-case').count() == 25 and page.locator('.pave').count() == 0 and page.locator('.kd-pinceau').count() == 6
    tient(page, 390, 844, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.barre-action'])
    rappel(page, 'couronne')
    # Camille, comme sur la maquette : le château se pose seul au centre au premier coup de pinceau
    page.locator('.kd-pinceau', has_text='Blé').click(); case_kd(page, 0, 0).click()
    assert lu_kd(page)[2][2] == 'C' and lu_kd(page)[0][0] == 'B'
    peindre_kd(page, MAQUETTE_KD)
    assert lu_kd(page) == MAQUETTE_KD
    total, points, _, _ = score_kd(MAQUETTE_KD, True, True)
    assert (total, points) == (42, 27) and totaux(page, '.lc-total') == [42, None, None, None]
    assert page.locator('.kd-somme').inner_text().split() == ['Domaines', '27']
    assert sorted(page.locator('.kd-domaine').all_inner_texts()) == sorted(['3 × 2 = 6', '3 × 2 = 6', '4 × 1 = 4', '3 × 1 = 3', '3 × 1 = 3', '3 × 1 = 3', '2 × 1 = 2'])
    assert page.locator('.kd-puce.acquis').all_inner_texts() == ['Harmonie +5', 'Empire du milieu +10']
    page.locator('.kd-pinceau', has_text='Lac').click()
    sans_defilement(page, '.kd-domaines')  # les sept domaines de la maquette se lisent sans défiler
    cap(page, 'd06-kd-maquette')
    # Couronnes : une quatrième touche revient à zéro ; sur une case vide ou le château, rien ne se passe
    page.locator('.kd-outil', has_text='Couronne').click()
    for attendu in ['B1', 'B2', 'B3', 'B']:
        case_kd(page, 0, 0).click(); assert lu_kd(page)[0][0] == attendu
    case_kd(page, 2, 2).click(); assert lu_kd(page)[2][2] == 'C' and totaux(page, '.lc-total')[0] == 42
    # Gomme : le royaume n'est plus complet, l'Harmonie tombe ; on repeint la case
    page.locator('.kd-outil', has_text='Gomme').click(); case_kd(page, 4, 4).click()
    troue = [ligne[:] for ligne in MAQUETTE_KD]; troue[4][4] = ''
    assert totaux(page, '.lc-total')[0] == score_kd(troue, True, True)[0] == 35 and 'Harmonie : royaume incomplet' in page.locator('.kd-bonus').inner_text()
    page.locator('.kd-pinceau', has_text='Mine').click(); case_kd(page, 4, 4).click()
    assert totaux(page, '.lc-total')[0] == 42
    # Terminer trop tôt
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque le royaume de 3 joueurs')
    assert 'Hugo' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    # Hugo : un rang de blé peint en glissant la souris, deux couronnes ; le château, d'abord au centre, part dans un coin
    page.locator('.kd-pinceau', has_text='Blé').click()
    page.mouse.move(*centre_de(page, 0, 0)); page.mouse.down()
    for c in range(1, 5): page.mouse.move(*centre_de(page, 0, c), steps=4)
    page.mouse.up()
    page.locator('.kd-outil', has_text='Couronne').click(); case_kd(page, 0, 0).click(); case_kd(page, 0, 0).click()
    hugo = [['B2', 'B', 'B', 'B', 'B']] + [[''] * 5 for _ in range(4)]; hugo[2][2] = 'C'
    assert lu_kd(page) == hugo and totaux(page, '.lc-total')[1] == score_kd(hugo, True, True)[0] == 20
    page.locator('.kd-outil', has_text='Château').click(); case_kd(page, 4, 4).click()
    hugo[2][2] = ''; hugo[4][4] = 'C'
    assert lu_kd(page) == hugo and totaux(page, '.lc-total')[1] == score_kd(hugo, True, True)[0] == 10
    assert 'Empire du milieu : château excentré' in page.locator('.kd-bonus').inner_text()
    # Sans château, la partie ne se termine pas
    page.locator('.kd-outil', has_text='Gomme').click(); case_kd(page, 4, 4).click()
    page.locator('.lc-onglet', has_text='Inès').click()
    # Inès : un lac de six cases peint au doigt (glissé tactile), deux couronnes
    page.locator('.kd-pinceau', has_text='Lac').click()
    cdp = ctx.new_cdp_session(page)
    def doigt(sorte, x=None, y=None): cdp.send('Input.dispatchTouchEvent', {'type': sorte, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
    trajet = [(1, 0), (1, 1), (1, 2), (2, 1), (3, 1), (3, 0)]
    doigt('touchStart', *centre_de(page, *trajet[0]))
    for a, b in zip(trajet, trajet[1:]):
        (x0, y0), (x1, y1) = centre_de(page, *a), centre_de(page, *b)
        for k in range(1, 5): doigt('touchMove', x0 + (x1 - x0) * k / 4, y0 + (y1 - y0) * k / 4)
    doigt('touchEnd')
    page.locator('.kd-outil', has_text='Couronne').click(); case_kd(page, 1, 0).click(); case_kd(page, 3, 0).click()
    ines = [[''] * 5 for _ in range(5)]
    for r, c in trajet: ines[r][c] = 'L'
    ines[1][0] = ines[3][0] = 'L1'; ines[2][2] = 'C'
    assert lu_kd(page) == ines, lu_kd(page)
    assert totaux(page, '.lc-total')[2] == score_kd(ines, True, True)[0] == 22
    page.wait_for_timeout(200)
    # Yanis : même total qu'Inès, avec un plus petit domaine : Inès passe devant au départage
    page.locator('.lc-onglet', has_text='Yanis').click()
    yanis = [[''] * 5 for _ in range(5)]
    yanis[0][0] = 'F3'; yanis[0][1] = 'F'; yanis[0][2] = 'F'; yanis[0][3] = 'F'; yanis[2][2] = 'C'
    peindre_kd(page, yanis)
    assert lu_kd(page) == yanis and totaux(page, '.lc-total')[3] == score_kd(yanis, True, True)[0] == 22
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque le château du royaume de Hugo')
    assert 'Hugo' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    page.locator('.kd-outil', has_text='Château').click(); case_kd(page, 4, 4).click()
    reprendre(page, 'kingdomino', '.jeu-kingdomino')
    assert totaux(page, '.lc-total') == [42, 10, 22, 22]
    page.locator('.lc-onglet', has_text='Camille').click(); assert lu_kd(page) == MAQUETTE_KD
    page.locator('.lc-onglet', has_text='Inès').click(); assert lu_kd(page) == ines
    page.locator('.lc-onglet', has_text='Camille').click()
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.kd-domaines', '.kd-bonus', '.barre-action'])
    assert min(hauteurs(page, '.kd-corps .kd-case')) >= 44, hauteurs(page, '.kd-corps .kd-case')[:1]
    touches_assez_grandes(page, '.kd-pinceau, .kd-outil')
    cap(page, 'd07-kd-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 42, 'p2': 10, 'p3': 22, 'p4': 22} and fin['vainqueurs'] == ['p1'] and fin['rangs'] == {'p1': 1, 'p3': 2, 'p4': 3, 'p2': 4}, fin
    print('Kingdomino :', fin['scores'], 'vainqueur', fin['vainqueurs'], 'rangs', fin['rangs'])
    fin_puis_detail(page, '.detail-kd')
    assert page.locator('.detail-kd .kd-grille.mini').count() == 4 and page.locator('.detail-kd .kd-case').count() == 100
    cap(page, 'd08-kd-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Hugo avait trois couronnes sur son blé
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-kingdomino')
    page.locator('.lc-onglet', has_text='Hugo').click(); page.locator('.kd-outil', has_text='Couronne').click(); case_kd(page, 0, 0).click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 42, 'p2': 15, 'p3': 22, 'p4': 22}, fin
    page.get_by_role('button', name='Fermer').click()

    # Sans les deux règles : ni Harmonie ni Empire du milieu, pas de puce de bonus
    nouvelle_partie(page, 'kingdomino', noms[:3], '.jeu-kingdomino', avant=regles(False, False, False))
    peindre_kd(page, MAQUETTE_KD)
    assert totaux(page, '.lc-total')[0] == score_kd(MAQUETTE_KD)[0] == 27 and page.locator('.kd-puce').count() == 0
    abandonner(page)

    # Grand Duel à trois : l'app prévient dès l'ouverture, et la partie ne se termine pas
    nouvelle_partie(page, 'kingdomino', noms[:3], '.jeu-kingdomino', avant=regles(True, True, True))
    message(page, 'Le Grand Duel se joue à 2 joueurs')
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Le Grand Duel se joue à 2 joueurs')
    abandonner(page)

    # Grand Duel à deux : royaume de 7 × 7, château au centre
    nouvelle_partie(page, 'kingdomino', noms[:2], '.jeu-kingdomino', avant=regles(True, True, True))
    assert page.locator('.kd-case').count() == 49
    duel = [[''] * 7 for _ in range(7)]
    for c in range(7): duel[0][c] = 'N'
    duel[0][3] = 'N3'; duel[6][6] = 'P2'; duel[6][5] = 'P'; duel[3][3] = 'C'
    peindre_kd(page, duel)
    assert lu_kd(page, 7) == duel and totaux(page, '.lc-total')[0] == score_kd(duel, True, True)[0] == 21 + 4 + 10
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.kd-grille', '.kd-pinceaux', '.kd-outils', '.barre-action'])
    assert min(hauteurs(page, '.kd-corps .kd-case')) >= 36, hauteurs(page, '.kd-corps .kd-case')[:1]
    calme(page); cap(page, 'd09-kd-grand-duel')
    page.locator('.lc-onglet', has_text='Hugo').click()
    page.locator('.kd-pinceau', has_text='Pré').click(); case_kd(page, 6, 6, 7).click()
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 35, 'p2': 10} and fin['detail']['taille'] == 7, fin
    fin_puis_detail(page, '.detail-kd')
    assert page.locator('.detail-kd .kd-case').count() == 98
    cap(page, 'd10-kd-duel-detail')
    ctx.close(); nav.close()

    # Petit écran : quatre joueurs, puis le Grand Duel
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, noms)
    nouvelle_partie(page, 'kingdomino', noms, '.jeu-kingdomino', avant=regles(True, True, False))
    peindre_kd(page, MAQUETTE_KD)
    tient(page, 375, 667, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.kd-domaines', '.kd-bonus', '.barre-action'])
    assert totaux(page, '.lc-total')[0] == 42 and min(hauteurs(page, '.kd-corps .kd-case')) >= 40, hauteurs(page, '.kd-corps .kd-case')[:1]
    cap(page, 'd11-kd-petit')
    abandonner(page)
    nouvelle_partie(page, 'kingdomino', noms[:2], '.jeu-kingdomino', avant=regles(True, True, True))
    peindre_kd(page, duel)
    tient(page, 375, 667, ['.kd-grille', '.kd-pinceaux', '.kd-outils', '.barre-action'])
    assert min(hauteurs(page, '.kd-corps .kd-case')) >= 30, hauteurs(page, '.kd-corps .kd-case')[:1]
    cap(page, 'd12-kd-duel-petit')
    ctx.close(); nav.close()

# --- Les Aventuriers du Rail ---

AR = ('aventuriers du rail', 'les-aventuriers-du-rail')
AR_EUROPE = ('aventuriers du rail', 'les-aventuriers-du-rail-europe')
AR_SCANDINAVIE = ('aventuriers du rail', 'les-aventuriers-du-rail-scandinavie')

def rang_ar(page, titre): return page.locator('.ar-rang', has=page.locator('.ar-titre', has_text=titre))

def talons(page, titre): return rang_ar(page, titre).locator('.ar-talon').all_inner_texts()

def billets_ar(page, titre, valeurs):
    """Ajoute des billets un par un : « + », la valeur au clavier ; Entrée ouvre le billet suivant de la même sorte."""
    rang_ar(page, titre).locator('.ar-ajout').click()
    for i, v in enumerate(valeurs):
        taper(page, [v])
        if i < len(valeurs) - 1: page.keyboard.press('Enter')

def score_ar(piste, reussis=(), rates=(), bonus=0): return piste + sum(reussis) - sum(rates) + bonus

def routes_ar(page, longueur, n):
    for _ in range(n): page.get_by_role('button', name=f'Ajouter : une route de {longueur}', exact=True).click()

def aventuriers(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    nouvelle_partie(page, AR, noms, '.jeu-aventuriers')
    police(page, 'Alfa Slab One')
    assert page.locator('.entete-jeu .titre').inner_text() == 'Les Aventuriers du Rail'; titre_tient(page)
    assert page.locator('.ar-interrupteur').count() == 1 and page.locator('.ar-gares').count() == 0
    tient(page, 390, 844, ['.lc-onglets', '.ar-feuille', '.pave', '.barre-action'])
    rappel(page, 'billet')
    # Camille, comme sur la maquette : la piste, puis les billets ; Entrée après la piste ouvre un premier billet réussi
    taper(page, [87]); page.keyboard.press('Enter'); taper(page, [12]); page.keyboard.press('Enter'); taper(page, [9]); page.keyboard.press('Enter'); taper(page, [20])
    billets_ar(page, 'Billets ratés', [8])
    page.get_by_role('switch', name='Chemin le plus long').click()
    assert talons(page, 'Billets réussis') == ['+12', '+9', '+20'] and talons(page, 'Billets ratés') == ['−8']
    assert rang_ar(page, 'Billets réussis').locator('.ar-titre').inner_text() == 'Billets réussis : 3' and rang_ar(page, 'Billets réussis').locator('.ar-gros').inner_text() == '+41'
    assert rang_ar(page, 'Billets ratés').locator('.ar-gros').inner_text() == '−8' and page.locator('.ar-interrupteur').inner_text().strip() == '+10'
    assert totaux(page, '.lc-total') == [score_ar(87, [12, 9, 20], [8], 10), None, None, None] == [130, None, None, None]
    page.locator('.ar-piste').click()
    touches_assez_grandes(page, '.ar-feuille button')
    cap(page, 'd13-ar-maquette')
    # Un talon touché est retiré ; on le remet
    rang_ar(page, 'Billets réussis').locator('.ar-talon', has_text='+9').click()
    assert talons(page, 'Billets réussis') == ['+12', '+20'] and totaux(page, '.lc-total')[0] == 121
    billets_ar(page, 'Billets réussis', [9]); assert totaux(page, '.lc-total')[0] == 130
    # Un billet ne dépasse pas 99 points, la piste 400
    billets_ar(page, 'Billets réussis', [100]); message(page, 'Un billet ne dépasse pas 99 points')
    assert talons(page, 'Billets réussis')[-1] == '+10'
    rang_ar(page, 'Billets réussis').locator('.ar-talon').last.click()
    page.locator('.ar-piste').click(); taper(page, [4019]); message(page, 'Pas plus de 400 sur la piste')
    page.locator('.ar-piste').click(); taper(page, [87]); assert totaux(page, '.lc-total')[0] == 130
    # Un billet ouvert et laissé vide ne reste pas
    rang_ar(page, 'Billets ratés').locator('.ar-ajout').click(); assert talons(page, 'Billets ratés') == ['−8', '…']
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque le score de piste de 3 joueurs')
    assert 'Hugo' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    page.locator('.lc-onglet', has_text='Camille').click(); assert talons(page, 'Billets ratés') == ['−8']
    # Hugo : piste 100, un billet réussi, un raté
    page.locator('.lc-onglet', has_text='Hugo').click()
    taper(page, [100]); billets_ar(page, 'Billets réussis', [21]); billets_ar(page, 'Billets ratés', [9])
    assert totaux(page, '.lc-total')[1] == score_ar(100, [21], [9]) == 112
    # Inès : la piste paraît fausse, on recompte ses routes par le menu
    page.get_by_role('button', name='Joueur suivant').click()
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Recompter les routes').click()
    assert 'Routes de Inès' in page.locator('.feuille').inner_text() and page.locator('.ar-route').count() == 6
    routes_ar(page, 6, 2); routes_ar(page, 4, 3); routes_ar(page, 2, 5); routes_ar(page, 1, 3); routes_ar(page, 5, 1); routes_ar(page, 3, 2)
    attendu = 2 * 15 + 3 * 7 + 5 * 2 + 3 * 1 + 1 * 10 + 2 * 4
    assert attendu == 82 and page.locator('.ar-total-routes .num').inner_text() == '82'
    assert [int(x) for x in page.locator('.ar-points-routes').all_inner_texts()] == [3, 10, 8, 21, 10, 30]
    cap(page, 'd14-ar-recompte')
    page.get_by_role('button', name='Reporter 82 sur la piste').click(); page.wait_for_selector('.voile', state='detached')
    assert totaux(page, '.lc-total')[2] == 82
    # Beaucoup de billets : la feuille défile, le billet en cours reste en vue, les boutons du bas ne bougent pas
    billets_ar(page, 'Billets réussis', [5, 6, 7, 8, 9, 10, 11, 12, 13, 4])
    billets_ar(page, 'Billets ratés', [3, 4, 5, 6, 7, 8])
    ines = score_ar(82, [5, 6, 7, 8, 9, 10, 11, 12, 13, 4], [3, 4, 5, 6, 7, 8])
    assert totaux(page, '.lc-total')[2] == ines == 134
    tient(page, 390, 844, ['.lc-onglets', '.ar-talon.actif', '.pave', '.barre-action'])
    calme(page); cap(page, 'd15-ar-beaucoup-de-billets')
    # Yanis : 130 comme Camille, sans aucun billet : Camille passe devant au départage
    page.get_by_role('button', name='Joueur suivant').click()
    taper(page, [120]); page.get_by_role('switch', name='Chemin le plus long').click()
    assert totaux(page, '.lc-total') == [130, 112, 134, 130]
    reprendre(page, AR, '.jeu-aventuriers')
    assert totaux(page, '.lc-total') == [130, 112, 134, 130]
    page.locator('.lc-onglet', has_text='Camille').click()
    assert talons(page, 'Billets réussis') == ['+12', '+20', '+9'] and page.locator('.ar-interrupteur').get_attribute('aria-checked') == 'true'
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.ar-feuille', '.pave', '.barre-action']); sans_defilement(page, '.ar-corps')
    cap(page, 'd16-ar-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'train')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 130, 'p2': 112, 'p3': 134, 'p4': 130} and fin['vainqueurs'] == ['p3'] and fin['rangs'] == {'p3': 1, 'p1': 2, 'p4': 3, 'p2': 4}, fin
    print('Les Aventuriers du Rail :', fin['scores'], 'vainqueur', fin['vainqueurs'], 'rangs', fin['rangs'])
    fin_puis_detail(page, '.detail-ar')
    assert page.locator('.detail-ar .lc-fiche').count() == 4 and page.locator('.detail-ar .lc-fiche').first.locator('.ar-talon').count() == 1 + 10 + 6
    cap(page, 'd17-ar-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Inès avait raté son billet de 13
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-aventuriers')
    page.locator('.lc-onglet', has_text='Inès').click()
    rang_ar(page, 'Billets réussis').locator('.ar-talon', has_text='+13').click(); billets_ar(page, 'Billets ratés', [13])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 130, 'p2': 112, 'p3': 108, 'p4': 130} and fin['vainqueurs'] == ['p1'], fin
    page.get_by_role('button', name='Fermer').click()

    # Europe : les gares gardées (4 points chacune, trois au départ), le barème des tunnels de 8
    nouvelle_partie(page, AR_EUROPE, noms[:2], '.jeu-aventuriers')
    assert 'Europe' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-interrupteur').count() == 1 and page.locator('.ar-gares button').count() == 4
    taper(page, [70])
    assert totaux(page, '.lc-total') == [70 + 12, None] and page.locator('.ar-gares button[aria-pressed="true"]').inner_text() == '3'
    page.get_by_role('button', name='1 gare gardée', exact=True).click(); assert totaux(page, '.lc-total')[0] == 74
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Recompter les routes').click()
    assert [t.split()[0] for t in page.locator('.ar-longueur').all_inner_texts()] == ['1', '2', '3', '4', '6', '8']
    routes_ar(page, 8, 1); routes_ar(page, 6, 1); assert page.locator('.ar-total-routes .num').inner_text() == str(21 + 15)
    page.get_by_role('button', name='Reporter 36 sur la piste').click(); page.wait_for_selector('.voile', state='detached')
    assert totaux(page, '.lc-total')[0] == 36 + 4
    billets_ar(page, 'Billets réussis', [8]); billets_ar(page, 'Billets ratés', [8])
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [40]); page.get_by_role('button', name='0 gare gardée', exact=True).click()
    insets(page); page.wait_for_timeout(200)
    billets_ar(page, 'Billets réussis', [8]); billets_ar(page, 'Billets ratés', [8]); page.locator('.ar-piste').click()
    tient(page, 390, 844, ['.lc-onglets', '.ar-feuille', '.pave', '.barre-action']); sans_defilement(page, '.ar-corps')
    touches_assez_grandes(page, '.ar-feuille button')
    calme(page); cap(page, 'd18-ar-europe')
    # Égalité à 40, un billet réussi chacun : Camille garde plus de gares, elle passe devant
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'train')
    fin = scores_fin(page)
    assert fin['module'] == 'les-aventuriers-du-rail-europe' and fin['scores'] == {'p1': 40, 'p2': 40} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-ar'); assert 'gares +4' in page.locator('.detail-ar .lc-fiche').first.inner_text()
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()

    # Scandinavie : pas de chemin le plus long ; le Globe-trotter va au plus grand nombre de billets réussis
    nouvelle_partie(page, AR_SCANDINAVIE, noms[:3], '.jeu-aventuriers')
    assert 'Scandinavie' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-interrupteur').count() == 0 and page.locator('.ar-gares').count() == 0 and 'Globe-trotter' in page.locator('.ar-bonus').inner_text()
    taper(page, [60]); billets_ar(page, 'Billets réussis', [7, 11])
    assert totaux(page, '.lc-total') == [60 + 18 + 10, None, None]
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [75]); billets_ar(page, 'Billets réussis', [24, 5])
    assert totaux(page, '.lc-total') == [88, 75 + 29 + 10, None], 'à égalité de billets, le Globe-trotter va aux deux'
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [90]); billets_ar(page, 'Billets réussis', [3, 4, 6])
    assert totaux(page, '.lc-total') == [78, 104, 90 + 13 + 10]
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Recompter les routes').click()
    assert [t.split()[0] for t in page.locator('.ar-longueur').all_inner_texts()] == ['1', '2', '3', '4', '5', '6', '9']
    routes_ar(page, 9, 1); assert page.locator('.ar-total-routes .num').inner_text() == '27'
    tient(page, 390, 844, ['.ar-recompte'])
    page.get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    assert totaux(page, '.lc-total')[2] == 113, 'fermer le recompte sans reporter ne change rien'
    cap(page, 'd19-ar-scandinavie')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'train')
    fin = scores_fin(page)
    assert fin['module'] == 'les-aventuriers-du-rail-scandinavie' and fin['scores'] == {'p1': 78, 'p2': 104, 'p3': 113} and fin['vainqueurs'] == ['p3'], fin
    ctx.close(); nav.close()

    # Petit écran, cinq joueurs
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, AR, TOUS[:5], '.jeu-aventuriers')
    taper(page, [87]); billets_ar(page, 'Billets réussis', [12, 9, 20]); billets_ar(page, 'Billets ratés', [8])
    page.locator('.ar-piste').click()
    tient(page, 375, 667, ['.lc-onglets', '.ar-piste', '.pave', '.barre-action'])
    assert totaux(page, '.lc-total')[0] == 120
    cap(page, 'd20-ar-cinq-petit')
    ctx.close(); nav.close()

# --- Citadelles ---

def score_ci(quartiers, taille=7, premiere=False, merveilles=0):
    """Décompte refait à part : coûts, +3 pour les cinq types, +4 à la première cité complète, +2 aux autres, bonus des merveilles."""
    complete = len(quartiers) >= taille
    return sum(c for _, c in quartiers) + (3 if len({t for t, _ in quartiers}) == 5 else 0) + ((4 if premiere else 2) if complete else 0) + merveilles

def batir(page, quartiers):
    """Ajoute des quartiers : la couleur, puis le coût."""
    for type_, cout in quartiers:
        page.locator(f'.ci-type[data-type="{type_}"]').click()
        page.get_by_role('button', name=f'Coût {cout}', exact=True).click()

def cite_lue(page):
    return page.evaluate("[...document.querySelectorAll('.ci-corps .ci-cite .ci-carte:not(.vide-ci)')].map((c) => [c.dataset.type, Number(c.textContent)])")

def rang_ci(page, nom): return page.locator('.ld-rang', has_text=nom)

MAQUETTE_CI = [('noble', 3), ('noble', 5), ('religieux', 2), ('marchand', 2), ('marchand', 4), ('militaire', 3), ('merveille', 6)]

def citadelles(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    nouvelle_partie(page, 'citadelles', noms, '.jeu-citadelles', avant=lambda: option(page, 'Cité complète', '7 quartiers'))
    police(page, 'Grenze Gotisch')
    assert page.locator('.pave').count() == 0 and page.locator('.ci-type').count() == 5 and page.locator('.ci-cout').count() == 6 and page.locator('.ci-carte.vide-ci').count() == 7
    tient(page, 390, 844, ['.lc-onglets', '.ci-cite', '.ci-types', '.ci-couts', '.ci-rangs', '.barre-action'])
    rappel(page, 'quartier')
    # Terminer sans aucun quartier
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Aucun quartier n’est saisi')
    # Camille, comme sur la maquette
    batir(page, MAQUETTE_CI[:6])
    assert page.locator('.ld-consigne').first.inner_text().split('\n')[-1] == '6 quartiers sur 7 : 19 pièces' and rang_ci(page, 'Cité complète').locator('.ld-sous').inner_text() == 'Il faut 7 quartiers'
    assert rang_ci(page, 'Cinq couleurs').locator('.ci-bonus').inner_text() == '0' and page.locator('.ci-segments button').count() == 0
    batir(page, MAQUETTE_CI[6:])
    assert [tuple(q) for q in cite_lue(page)] == MAQUETTE_CI and page.locator('.ci-carte.vide-ci').count() == 0
    assert page.locator('.ld-consigne').first.inner_text().split('\n')[-1] == '7 quartiers sur 7 : 25 pièces'
    assert rang_ci(page, 'Cinq couleurs').locator('.ci-bonus').inner_text() == '+3', 'les cinq couleurs sont trouvées par l’app'
    # La cité est complète : sans dire qui a fini en premier, la partie ne se termine pas
    assert page.locator('.ci-segments button[aria-pressed="true"]').inner_text() == '+2' and totaux(page, '.lc-total')[0] == score_ci(MAQUETTE_CI) == 30
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Indique qui a complété sa cité en premier')
    page.get_by_role('button', name='1re +4').click()
    for _ in range(2): page.get_by_role('button', name='Ajouter : un point de merveille').click()
    assert totaux(page, '.lc-total') == [score_ci(MAQUETTE_CI, 7, True, 2), None, None, None] == [34, None, None, None]
    page.locator('.ci-type[data-type="merveille"]').click()
    touches_assez_grandes(page, '.ci-corps button')
    calme(page); cap(page, 'd21-ci-maquette')
    # Un quartier touché est retiré : la cité n'est plus complète ni la première ; on le rebâtit
    page.locator('.ci-corps .ci-cite .ci-carte').nth(1).click()
    assert len(cite_lue(page)) == 6 and totaux(page, '.lc-total')[0] == score_ci(MAQUETTE_CI[:1] + MAQUETTE_CI[2:], 7, False, 2) == 20 + 3 + 2
    batir(page, [('noble', 5)])
    assert page.locator('.ci-segments button[aria-pressed="true"]').inner_text() == '+2'
    page.get_by_role('button', name='1re +4').click(); assert totaux(page, '.lc-total')[0] == 34
    # Hugo : une cité complète aussi, sans merveille ; s'il est désigné premier, Camille ne l'est plus
    page.get_by_role('button', name='Joueur suivant').click()
    hugo = [('noble', 4), ('noble', 5), ('marchand', 1), ('marchand', 2), ('marchand', 3), ('religieux', 5), ('militaire', 3)]
    batir(page, hugo)
    assert totaux(page, '.lc-total')[:2] == [34, score_ci(hugo)] == [34, 25]
    page.get_by_role('button', name='1re +4').click(); assert totaux(page, '.lc-total')[:2] == [32, 27]
    page.locator('.lc-onglet', has_text='Camille').click(); page.get_by_role('button', name='1re +4').click(); assert totaux(page, '.lc-total')[:2] == [34, 25]
    # Inès : quatre quartiers, deux merveilles à bonus ; le compteur ne descend pas sous zéro
    page.locator('.lc-onglet', has_text='Inès').click()
    ines = [('merveille', 6), ('merveille', 5), ('noble', 3), ('religieux', 2)]
    batir(page, ines)
    page.get_by_role('button', name='Retirer : un point de merveille').click()
    for _ in range(3): page.get_by_role('button', name='Ajouter : un point de merveille').click()
    assert totaux(page, '.lc-total')[2] == score_ci(ines, 7, False, 3) == 19
    reprendre(page, 'citadelles', '.jeu-citadelles')
    assert totaux(page, '.lc-total') == [34, 25, 19, None] and 'Yanis' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text()
    # Yanis n'a rien bâti : l'app demande confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Yanis n’a aucun quartier' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    assert page.locator('.ecran-fin').count() == 0
    # Quatorze quartiers au plus : un second rang de cartes, puis un refus
    yanis = [('marchand', 1)] * 14
    batir(page, yanis); assert len(cite_lue(page)) == 14
    batir(page, [('marchand', 1)]); message(page, 'Pas plus de 14 quartiers'); assert len(cite_lue(page)) == 14
    assert totaux(page, '.lc-total')[3] == score_ci(yanis) == 16
    tient(page, 390, 844, ['.ci-cite', '.ci-types', '.ci-couts', '.ci-rangs', '.barre-action'])
    calme(page); cap(page, 'd22-ci-quatorze')
    for _ in range(12): page.locator('.ci-corps .ci-cite .ci-carte').first.click()
    assert totaux(page, '.lc-total') == [34, 25, 19, 2]
    page.locator('.lc-onglet', has_text='Camille').click()
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.ci-cite', '.ci-types', '.ci-couts', '.ci-rangs', '.barre-action']); sans_defilement(page, '.ci-corps')
    calme(page); cap(page, 'd23-ci-iphone')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 34, 'p2': 25, 'p3': 19, 'p4': 2} and fin['vainqueurs'] == ['p1'], fin
    print('Citadelles :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-ci')
    assert page.locator('.detail-ci .lc-fiche').count() == 4 and page.locator('.detail-ci .ci-carte').count() == 7 + 7 + 4 + 2
    assert 'première cité complète +4' in page.locator('.detail-ci .lc-fiche').first.inner_text() and 'cité complète +2' in page.locator('.detail-ci .lc-fiche').nth(1).inner_text()
    cap(page, 'd24-ci-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : c'est Hugo qui avait fini en premier
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-citadelles')
    page.locator('.lc-onglet', has_text='Hugo').click(); page.get_by_role('button', name='1re +4').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 32, 'p2': 27, 'p3': 19, 'p4': 2}, fin
    page.get_by_role('button', name='Fermer').click()

    # Cité à 8 quartiers, choisie au lancement ; un joueur sans quartier accepté à la confirmation ; égalité partagée
    nouvelle_partie(page, 'citadelles', noms[:3], '.jeu-citadelles', avant=lambda: option(page, 'Cité complète', '8 quartiers'))
    assert page.locator('.ci-carte.vide-ci').count() == 8
    batir(page, MAQUETTE_CI)
    assert rang_ci(page, 'Cité complète').locator('.ld-sous').inner_text() == 'Il faut 8 quartiers' and totaux(page, '.lc-total')[0] == score_ci(MAQUETTE_CI, 8) == 28
    batir(page, [('noble', 1)]); page.get_by_role('button', name='1re +4').click()
    assert totaux(page, '.lc-total')[0] == score_ci(MAQUETTE_CI + [('noble', 1)], 8, True) == 33
    tient(page, 390, 844, ['.ci-cite', '.ci-rangs', '.barre-action'])
    calme(page); cap(page, 'd25-ci-huit-quartiers')
    page.get_by_role('button', name='Joueur suivant').click()
    batir(page, [('militaire', 6), ('militaire', 6), ('militaire', 6), ('militaire', 6), ('militaire', 5), ('militaire', 4)])
    assert totaux(page, '.lc-total') == [33, 33, None]
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Inès n’a aucun quartier' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 33, 'p2': 33, 'p3': 0} and sorted(fin['vainqueurs']) == ['p1', 'p2'] and fin['detail']['taille'] == 8, fin
    ctx.close(); nav.close()

    # Petit écran, huit joueurs
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'citadelles', TOUS, '.jeu-citadelles', avant=lambda: option(page, 'Cité complète', '7 quartiers'))
    batir(page, MAQUETTE_CI + [('noble', 1)]); page.get_by_role('button', name='1re +4').click()
    assert page.locator('.lc-onglet').count() == 8 and totaux(page, '.lc-total')[0] == score_ci(MAQUETTE_CI + [('noble', 1)], 7, True) == 33
    tient(page, 375, 667, ['.lc-onglets', '.ci-cite', '.ci-types', '.ci-couts', '.ci-rangs', '.barre-action']); sans_defilement(page, '.ci-corps')
    cap(page, 'd26-ci-huit-petit')
    ctx.close(); nav.close()

# --- Dominion ---

def score_dm(deck):
    """Décompte refait à part. « deck » : nombre de chaque carte, « deck » étant le nombre total de cartes (pour Jardins)."""
    g = lambda k: deck.get(k, 0)
    fixes = {'domaine': 1, 'duche': 3, 'province': 6, 'malediction': -1, 'harem': 2, 'nobles': 2, 'moulin': 1, 'grandhall': 1, 'colonie': 10, 'jetons': 1}
    return sum(g(k) * v for k, v in fixes.items()) + g('jardins') * (g('deck') // 10) + g('duc') * g('duche')

NOMS_DM = {'domaine': 'Domaine', 'duche': 'Duché', 'province': 'Province', 'malediction': 'Malédiction', 'jardins': 'Jardins', 'deck': 'Deck', 'duc': 'Duc', 'harem': 'Harem',
           'nobles': 'Nobles', 'moulin': 'Moulin', 'grandhall': 'Grand Hall', 'colonie': 'Colonie', 'jetons': 'Jetons'}

def tuile(page, cle): return page.locator('.dm-tuile', has=page.get_by_text(NOMS_DM[cle], exact=True))

def remplir_dm(page, deck):
    for cle, n in deck.items():
        tuile(page, cle).click(); taper(page, [n])

MAQUETTE_DM = {'domaine': 3, 'duche': 2, 'province': 4, 'malediction': 1, 'jardins': 1, 'deck': 37, 'duc': 1, 'nobles': 1, 'colonie': 1, 'jetons': 4}

def dominion(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    def boites(i, pr): return lambda: (option(page, 'Intrigue', 'Avec' if i else 'Sans'), option(page, 'Prospérité', 'Avec' if pr else 'Sans'))
    nouvelle_partie(page, 'dominion', noms, '.jeu-dominion', avant=boites(True, True))
    police(page, 'Almendra')
    assert page.locator('.dm-nom').all_inner_texts() == list(NOMS_DM.values())
    tient(page, 390, 844, ['.lc-onglets', '.dm-tuiles', '.pave', '.barre-action'])
    rappel(page, 'Jardins')
    # Camille, comme sur la maquette : au clavier, Entrée passe à la carte suivante
    taper(page, [3]); page.keyboard.press('Enter'); taper(page, [2]); page.keyboard.press('Enter'); taper(page, [4]); page.keyboard.press('Enter'); taper(page, [1]); page.keyboard.press('Enter')
    taper(page, [1]); page.keyboard.press('Enter')
    assert tuile(page, 'deck').get_attribute('aria-pressed') == 'true' and tuile(page, 'jardins').locator('.dm-points').inner_text() == '0'
    taper(page, [37]); assert tuile(page, 'jardins').locator('.dm-points').inner_text() == '+3'
    remplir_dm(page, {'duc': 1, 'nobles': 1, 'colonie': 1, 'jetons': 4})
    assert score_dm(MAQUETTE_DM) == 53 and totaux(page, '.lc-total') == [53, None, None, None]
    attendus = {'domaine': '+3', 'duche': '+6', 'province': '+24', 'malediction': '−1', 'jardins': '+3', 'duc': '+2', 'harem': '0', 'nobles': '+2', 'moulin': '0', 'grandhall': '0', 'colonie': '+10', 'jetons': '+4'}
    for cle, pts in attendus.items(): assert tuile(page, cle).locator('.dm-points').inner_text() == pts, cle
    assert tuile(page, 'deck').locator('.dm-points').count() == 0
    tuile(page, 'province').click()
    cap(page, 'd27-dm-maquette')
    # Le Duc suit les Duchés
    tuile(page, 'duche').click(); taper(page, [5]); assert tuile(page, 'duc').locator('.dm-points').inner_text() == '+5'
    tuile(page, 'duche').click(); taper(page, [2]); assert totaux(page, '.lc-total')[0] == 53
    # Hugo : même total que Camille
    page.get_by_role('button', name='Joueur suivant').click()
    hugo = {'province': 9, 'domaine': 2}
    remplir_dm(page, hugo); assert totaux(page, '.lc-total')[1] == score_dm(hugo) == 56
    # Inès et Yanis
    page.get_by_role('button', name='Joueur suivant').click()
    ines = {'duche': 6, 'jardins': 3, 'malediction': 2}
    remplir_dm(page, ines)
    page.get_by_role('button', name='Joueur suivant').click()
    yanis = {'domaine': 8, 'duche': 4, 'colonie': 1, 'harem': 2, 'moulin': 3, 'grandhall': 2, 'jetons': 1}
    remplir_dm(page, yanis); assert totaux(page, '.lc-total')[3] == score_dm(yanis) == 8 + 12 + 10 + 4 + 3 + 2 + 1
    # Les piles : 13 Provinces à quatre joueurs, la pile n'en compte que 12
    page.get_by_role('button', name='Terminer la partie').click(); message(page, '13 Provinces saisies : à 4 joueurs, la pile n’en compte que 12')
    page.locator('.lc-onglet', has_text='Hugo').click(); tuile(page, 'province').click(); taper(page, [8]); tuile(page, 'domaine').click(); taper(page, [5])
    hugo = {'province': 8, 'domaine': 5}
    assert totaux(page, '.lc-total')[1] == score_dm(hugo) == 53
    # Jardins sans le nombre de cartes du deck : l'app le demande, et ouvre la bonne tuile
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Jardins : tape le nombre de cartes du deck de Inès')
    assert 'Inès' in page.locator('.lc-onglet[aria-pressed="true"]').inner_text() and tuile(page, 'deck').get_attribute('aria-pressed') == 'true'
    # Un deck plus petit que ses cartes à points est refusé
    taper(page, [9]); page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Le deck de Inès compte moins de cartes que ses cartes à points')
    tuile(page, 'deck').click(); taper(page, [41])
    ines['deck'] = 41
    assert totaux(page, '.lc-total') == [53, 53, score_dm(ines), 40] == [53, 53, 18 + 12 - 2, 40]
    reprendre(page, 'dominion', '.jeu-dominion')
    assert totaux(page, '.lc-total') == [53, 53, 28, 40]
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.dm-tuiles', '.pave', '.barre-action']); sans_defilement(page, '.dm-corps')
    assert min(hauteurs(page, '.dm-tuile')) >= 60, hauteurs(page, '.dm-tuile')[:1]
    calme(page); cap(page, 'd28-dm-iphone')
    # Égalité en tête : l'app demande qui a joué le moins de tours ; fermer sans répondre ne termine pas la partie
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Qui a joué le moins de tours' in page.locator('.feuille').inner_text() and 'Camille' in page.locator('.feuille').inner_text() and 'Inès' not in page.locator('.feuille').inner_text()
    cap(page, 'd29-dm-departage')
    page.locator('.feuille').get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    assert page.locator('.ecran-fin').count() == 0
    page.get_by_role('button', name='Terminer la partie').click()
    page.locator('.feuille .action', has_text='Hugo').click()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 53, 'p2': 53, 'p3': 28, 'p4': 40} and fin['vainqueurs'] == ['p2'] and fin['rangs'] == {'p2': 1, 'p1': 2, 'p4': 3, 'p3': 4} and fin['detail']['departage'] == 'p2', fin
    print('Dominion :', fin['scores'], 'vainqueur', fin['vainqueurs'], 'rangs', fin['rangs'])
    fin_puis_detail(page, '.detail-dm')
    assert page.locator('.detail-dm .lc-fiche').count() == 4
    cap(page, 'd30-dm-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Camille avait un Domaine de plus ; plus d'égalité, plus de question
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-dominion')
    tuile(page, 'domaine').click(); taper(page, [4])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 54, 'p2': 53, 'p3': 28, 'p4': 40} and fin['vainqueurs'] == ['p1'], fin
    page.get_by_role('button', name='Fermer').click()

    # Jeu de base seul, à deux : six tuiles, piles de 8 ; égalité, autant de tours : victoire partagée
    nouvelle_partie(page, 'dominion', noms[:2], '.jeu-dominion', avant=boites(False, False))
    assert page.locator('.dm-nom').all_inner_texts() == ['Domaine', 'Duché', 'Province', 'Malédiction', 'Jardins', 'Deck']
    remplir_dm(page, {'province': 5}); page.get_by_role('button', name='Joueur suivant').click(); remplir_dm(page, {'province': 4})
    page.get_by_role('button', name='Terminer la partie').click(); message(page, '9 Provinces saisies : à 2 joueurs, la pile n’en compte que 8')
    tuile(page, 'province').click(); taper(page, [3]); tuile(page, 'duche').click(); taper(page, [4])
    assert totaux(page, '.lc-total') == [30, 30]
    tient(page, 390, 844, ['.dm-tuiles', '.pave', '.barre-action'])
    calme(page); cap(page, 'd31-dm-base')
    page.get_by_role('button', name='Terminer la partie').click()
    page.locator('.feuille .action', has_text='Autant de tours').click()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 30, 'p2': 30} and sorted(fin['vainqueurs']) == ['p1', 'p2'] and fin['detail']['departage'] == 'egal', fin
    ctx.close(); nav.close()

    # Petit écran, six joueurs, les deux extensions : treize tuiles
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:6])
    nouvelle_partie(page, 'dominion', TOUS[:6], '.jeu-dominion', avant=boites(True, True))
    remplir_dm(page, MAQUETTE_DM)
    assert page.locator('.lc-onglet').count() == 6 and totaux(page, '.lc-total')[0] == 53
    tient(page, 375, 667, ['.lc-onglets', '.dm-tuiles', '.pave', '.barre-action']); sans_defilement(page, '.dm-corps')
    assert min(hauteurs(page, '.dm-tuile')) >= 44, hauteurs(page, '.dm-tuile')[:1]
    cap(page, 'd32-dm-six-petit')
    ctx.close(); nav.close()

def principal():
    import sys
    voulus = sys.argv[1:] or ['wonders', 'kingdomino', 'aventuriers', 'citadelles', 'dominion']
    with sync_playwright() as p:
        if 'wonders' in voulus: wonders(p)
        if 'kingdomino' in voulus: kingdomino(p)
        if 'aventuriers' in voulus: aventuriers(p)
        if 'citadelles' in voulus: citadelles(p)
        if 'dominion' in voulus: dominion(p)
    assert not erreurs, erreurs
    print('Lot D : tout est passé, console sans erreur.')

principal()
