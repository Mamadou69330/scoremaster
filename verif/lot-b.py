# Vérification des quatre écrans du lot B de l'étape 7 (dés et feuilles), jouée par Claude dans un navigateur à la
# taille d'un iPhone. Une partie complète par jeu, totaux recalculés à part dans ce fichier, reprise après rechargement,
# détail, correction, fête, options du lancement, tablées extrêmes sur petit écran.
# King of Tokyo : la maquette, bornes de la vie (appui long au-delà de 10), « Annuler », fin à 20 points, dernier debout
# (King of New York), tous K.-O. Yam's : la maquette (129 points), jetons proposés, bonus à 63, partie pleine, variante
# Plus et Moins (annulation), fin avant la fin par le menu. Qwixx : la maquette (55 points), ordre des croix, cadenas,
# rang fermé pour tous, coups manqués, fin à deux rangs fermés. Très Futé : primes en chaîne recalculées par un petit
# simulateur écrit à part, primes à placer, violet qui monte, pistes, manches, renards.
# Avec un nom de jeu en argument, un seul : king, yams, qwixx, fute.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import re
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

def exact(texte): return re.compile(f'^{re.escape(str(texte))}$')

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()

def onglet_choisi(page): return page.locator('.lc-onglet[aria-pressed="true"] .ell').inner_text()

def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()

# --- King of Tokyo et King of New York ---

def monstre(page, nom): return page.locator('.kg-carte', has=page.locator('.kg-nom', has_text=exact(nom)))

def lu_king(page, nom):
    c = monstre(page, nom)
    return int(c.locator('.kg-etoile .num').inner_text()), int(c.locator('.kg-coeur .num').inner_text())

def clic_king(page, quoi, nom, n=1):
    libelle = {'+pts': 'Un point de victoire de plus pour', '-pts': 'Un point de victoire de moins pour', '+vie': 'Un point de vie de plus pour', '-vie': 'Un point de vie de moins pour'}[quoi]
    for _ in range(n): page.get_by_role('button', name=f'{libelle} {nom}', exact=True).click()

def tenir(page, bouton, duree=750):
    bouton.dispatch_event('pointerdown'); page.wait_for_timeout(duree); bouton.dispatch_event('pointerup')

MAQUETTE_KING = {'Camille': (14, 6), 'Hugo': (8, 0), 'Inès': (17, 3), 'Yanis': (11, 9)}

def king(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:6])
    noms = TOUS[:4]
    nouvelle_partie(page, 'king of tokyo', noms, '.jeu-king')
    police(page, 'Alfa Slab One'); insets(page); titre_tient(page)
    assert [lu_king(page, n) for n in noms] == [(0, 10)] * 4 and page.locator('.kg-lice').inner_text() == '4 en lice'
    tient(page, 390, 844, ['.kg-ville', '.kg-cartes', '.barre-action']); sans_defilement(page, '.kg-cartes')
    touches_assez_grandes(page, '.kg-cartes button')
    rappel(page, '20 points de victoire')
    # Bornes : pas de point négatif, pas plus de 10 de vie d'un simple toucher ; tenu, le bouton + dépasse 10 (12 au plus)
    clic_king(page, '-pts', 'Yanis'); assert lu_king(page, 'Yanis') == (0, 10)
    clic_king(page, '+vie', 'Yanis'); message(page, '10 points de vie au plus'); assert lu_king(page, 'Yanis') == (0, 10)
    plus = page.get_by_role('button', name='Un point de vie de plus pour Yanis', exact=True)
    tenir(page, plus); assert lu_king(page, 'Yanis') == (0, 11)
    tenir(page, plus); tenir(page, plus); assert lu_king(page, 'Yanis') == (0, 12)
    calme(page); tenir(page, plus); message(page, 'Pas plus de 12'); assert lu_king(page, 'Yanis') == (0, 12)
    clic_king(page, '-vie', 'Yanis', 2); assert lu_king(page, 'Yanis') == (0, 10)
    # « Annuler » reprend le dernier coup, et seulement lui
    clic_king(page, '+pts', 'Camille', 3); annuler(page); assert lu_king(page, 'Camille') == (2, 10)
    clic_king(page, '-pts', 'Camille', 2)
    # La maquette : Camille 14 et 6, Hugo 8 et K.-O., Inès 17 et 3, Yanis 11 et 9
    for nom, (pts, vie) in MAQUETTE_KING.items():
        clic_king(page, '+pts', nom, pts); clic_king(page, '-vie', nom, 10 - vie)
        if nom == 'Hugo': message(page, 'Hugo est K.-O.')
    assert [lu_king(page, n) for n in noms] == list(MAQUETTE_KING.values())
    assert page.locator('.kg-lice').inner_text() == '3 en lice'
    assert monstre(page, 'Hugo').locator('.kg-puce').inner_text() == 'K.-O.' and 'ko' in monstre(page, 'Hugo').get_attribute('class')
    assert monstre(page, 'Inès').locator('.kg-puce').inner_text() == 'En tête' and monstre(page, 'Camille').locator('.kg-puce').is_hidden()
    calme(page); cap(page, 'b01-king-maquette')
    reprendre(page, 'king of tokyo', '.jeu-king'); insets(page)
    assert [lu_king(page, n) for n in noms] == list(MAQUETTE_KING.values())
    # Terminer avant la fin : une fenêtre demande confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Inès atteint 20 points : l'app l'annonce, sans rien imposer ; pas plus de 20
    clic_king(page, '+pts', 'Inès', 3); message(page, 'Inès atteint 20 points')
    calme(page); clic_king(page, '+pts', 'Inès'); message(page, '20 points : c’est la victoire'); assert lu_king(page, 'Inès') == (20, 3)
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['module'] == 'king-of-tokyo' and fin['scores'] == {'p1': 14, 'p2': 8, 'p3': 20, 'p4': 11}, fin
    assert fin['vainqueurs'] == ['p3'] and fin['rangs'] == {'p3': 1, 'p1': 2, 'p4': 3, 'p2': 4}, fin
    cap(page, 'b02-king-fin')
    fin_puis_detail(page, '.detail-kg')
    texte = page.locator('.detail-kg').inner_text()
    assert 'K.-O.' in texte and '3 points de vie à la fin' in texte, texte
    cap(page, 'b03-king-detail')
    # Correction : Hugo avait en fait 9 points
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-king')
    clic_king(page, '+pts', 'Hugo')
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p2'] == 9
    page.get_by_role('button', name='Fermer').click()

    # King of New York, à deux : le dernier debout gagne, même avec moins de points
    nouvelle_partie(page, 'king of new york', noms[:2], '.jeu-king')
    police(page, 'Alfa Slab One'); insets(page); titre_tient(page)
    assert page.locator('.entete-jeu .titre').inner_text() == 'King of New York'
    clic_king(page, '+pts', 'Camille', 12); clic_king(page, '+pts', 'Hugo', 4)
    clic_king(page, '-vie', 'Camille', 10); message(page, 'Il ne reste que Hugo debout')
    # Tous K.-O. : la partie ne se termine pas
    calme(page); clic_king(page, '-vie', 'Hugo', 10)
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'personne ne gagne')
    clic_king(page, '+vie', 'Hugo', 2)
    calme(page); cap(page, 'b04-king-new-york')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['module'] == 'king-of-new-york' and fin['scores'] == {'p1': 12, 'p2': 4} and fin['vainqueurs'] == ['p2'], fin
    ctx.close(); nav.close()

    # Petit écran, six monstres : une carte par ligne, tout tient
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:6])
    nouvelle_partie(page, 'king of tokyo', TOUS[:6], '.jeu-king')
    assert page.locator('.kg-carte').count() == 6
    tient(page, 375, 667, ['.kg-cartes', '.barre-action']); sans_defilement(page, '.kg-cartes')
    touches_assez_grandes(page, '.kg-cartes button')
    clic_king(page, '+pts', 'Max', 5); clic_king(page, '-vie', 'Lou', 10)
    assert lu_king(page, 'Max') == (5, 10) and lu_king(page, 'Lou') == (0, 0)
    calme(page); cap(page, 'b05-king-six-petit')
    ctx.close(); nav.close()

# --- Yam's ---

HAUT_YM = {'As': 1, 'Deux': 2, 'Trois': 3, 'Quatre': 4, 'Cinq': 5, 'Six': 6}
BAS_YM = ['Brelan', 'Carré', 'Full', 'Petite suite', 'Grande suite', 'Yam', 'Chance']

def score_ym(feuille):
    """Total d'une feuille { nom de case: score } : bonus de 35 à 63 en haut ; Plus et Moins comptent si Plus > Moins."""
    haut = sum(feuille.get(c, 0) for c in HAUT_YM)
    bas = sum(feuille.get(c, 0) for c in BAS_YM)
    plus, moins = feuille.get('Plus'), feuille.get('Moins')
    milieu = (plus or 0) + (moins or 0) if plus is None or moins is None else (plus + moins if plus > moins else 0)
    return haut + (35 if haut >= 63 else 0) + bas + milieu

def case_ym(page, nom): return page.locator('.ym-rang', has=page.locator('.ym-nom', has_text=exact(nom)))

def jeton_ym(page, v): return page.locator('.ym-jeton', has=page.locator('.num', has_text=exact(v)))

def ecrire_ym(page, feuille):
    for nom, v in feuille.items():
        case_ym(page, nom).click(); jeton_ym(page, v).click()

def jetons_ym(page): return [int(t) for t in page.locator('.ym-jeton .num').all_inner_texts()]

MAQUETTE_YM = {'As': 3, 'Deux': 6, 'Trois': 9, 'Cinq': 15, 'Brelan': 22, 'Carré': 0, 'Full': 25, 'Petite suite': 30, 'Chance': 19}

def yams(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    noms = TOUS[:4]
    nouvelle_partie(page, ('yam', 'yam-s-yahtzee'), noms, '.jeu-yams')
    police(page, 'Playfair Display'); insets(page); titre_tient(page)
    assert page.locator('.entete-jeu .titre').inner_text() == 'Yam’s' and page.locator('.ym-rang').count() == 13
    assert onglet_choisi(page) == 'Camille' and 'Touche une case' in page.locator('.ym-invite').inner_text()
    tient(page, 390, 844, ['.lc-onglets', '.ym-feuille', '.ym-rappel', '.ym-saisie', '.barre-action']); sans_defilement(page, '.ym-corps')
    rappel(page, 'bonus vaut 35 points')
    # Les jetons proposés pour chaque sorte de case
    case_ym(page, 'Six').click(); assert jetons_ym(page) == [0, 6, 12, 18, 24, 30]
    assert page.locator('.ym-jeton .ym-sous').all_inner_texts() == ['barrer', '1 dé', '2 dés', '3 dés', '4 dés', '5 dés']
    touches_assez_grandes(page, '.ym-saisie button')
    case_ym(page, 'Full').click(); assert jetons_ym(page) == [0, 25]
    case_ym(page, 'Grande suite').click(); assert jetons_ym(page) == [0, 40]
    case_ym(page, 'Brelan').click(); assert jetons_ym(page) == [0] + list(range(5, 31))
    case_ym(page, 'Chance').click(); assert jetons_ym(page) == list(range(5, 31))
    case_ym(page, 'Chance').click(); assert page.locator('.ym-jeton').count() == 0 # un second toucher referme la case
    # Yanis, comme sur la maquette
    onglet(page, 'Yanis'); ecrire_ym(page, MAQUETTE_YM)
    assert score_ym(MAQUETTE_YM) == 129 and totaux(page, '.lc-total') == [0, 0, 0, 129]
    assert page.locator('.ym-rappel').inner_text().split() == ['Haut', '33', 'Bonus', '0', 'Bas', '96', 'Total', '129']
    assert page.locator('.ym-bonus-tete .num').inner_text() == '33 sur 63' and page.locator('.ld-consigne').inner_text().endswith('Tour 10 sur 13')
    assert case_ym(page, 'Carré').locator('.ym-regle').inner_text() == 'barré'
    case_ym(page, 'Six').click()
    cap(page, 'b11-yams-maquette')
    # Toucher le score inscrit vide la case ; un autre score le remplace
    jeton_ym(page, 18).click(); assert totaux(page, '.lc-total')[3] == 147
    jeton_ym(page, 18).click(); assert totaux(page, '.lc-total')[3] == 129 and case_ym(page, 'Six').locator('.ym-case').inner_text() == ''
    # Terminer trop tôt : l'app dit ce qui manque
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il reste 43 cases à remplir')
    reprendre(page, ('yam', 'yam-s-yahtzee'), '.jeu-yams'); insets(page)
    assert totaux(page, '.lc-total') == [0, 0, 0, 129]
    # On finit la partie : Yanis atteint 63 tout juste en haut (bonus), Camille fait un sans-faute, Hugo barre tout
    feuilles = {
        'Yanis': {**MAQUETTE_YM, 'Quatre': 12, 'Six': 18, 'Grande suite': 0, 'Yam': 50},
        'Camille': {'As': 5, 'Deux': 10, 'Trois': 15, 'Quatre': 20, 'Cinq': 25, 'Six': 30, 'Brelan': 30, 'Carré': 30, 'Full': 25, 'Petite suite': 30, 'Grande suite': 40, 'Yam': 50, 'Chance': 30},
        'Hugo': {'As': 0, 'Deux': 0, 'Trois': 0, 'Quatre': 0, 'Cinq': 0, 'Six': 0, 'Brelan': 0, 'Carré': 0, 'Full': 0, 'Petite suite': 0, 'Grande suite': 0, 'Yam': 0, 'Chance': 5},
        'Inès': {'As': 2, 'Deux': 6, 'Trois': 9, 'Quatre': 12, 'Cinq': 15, 'Six': 18, 'Brelan': 17, 'Carré': 9, 'Full': 25, 'Petite suite': 0, 'Grande suite': 40, 'Yam': 0, 'Chance': 23},
    }
    onglet(page, 'Yanis'); ecrire_ym(page, {k: v for k, v in feuilles['Yanis'].items() if k not in MAQUETTE_YM})
    assert page.locator('.ym-bonus.gagne').count() == 1 and 'Feuille pleine' in page.locator('.ld-consigne').inner_text()
    page.get_by_role('button', name='Joueur suivant').click(); assert onglet_choisi(page) == 'Camille'
    for nom in ['Camille', 'Hugo', 'Inès']:
        onglet(page, nom); ecrire_ym(page, feuilles[nom])
    attendus = [score_ym(feuilles[n]) for n in noms]
    assert attendus == [375, 5, 176, 244] and totaux(page, '.lc-total') == attendus, totaux(page, '.lc-total')
    onglet(page, 'Camille'); calme(page); cap(page, 'b12-yams-pleine')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['module'] == 'yam-s-yahtzee' and fin['scores'] == dict(zip(['p1', 'p2', 'p3', 'p4'], attendus)) and fin['vainqueurs'] == ['p1'], fin
    assert fin['rangs'] == {'p1': 1, 'p4': 2, 'p3': 3, 'p2': 4} and fin['detail']['plusMoins'] is False
    fin_puis_detail(page, '.detail-ym')
    assert 'bonus 35' in page.locator('.detail-ym').inner_text()
    cap(page, 'b13-yams-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-yams')
    onglet(page, 'Hugo'); case_ym(page, 'Chance').click(); jeton_ym(page, 30).click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p2'] == 30
    page.get_by_role('button', name='Fermer').click()

    # Variante Plus et Moins, à deux : 15 cases ; un Plus qui ne dépasse pas le Moins annule les deux lignes
    nouvelle_partie(page, ('yam', 'yam-s-yahtzee'), noms[2:], '.jeu-yams', avant=lambda: option(page, 'Plus et Moins', 'Avec'))
    insets(page)
    assert page.locator('.ym-rang').count() == 15 and 'Tour 1 sur 15' in page.locator('.ld-consigne').inner_text()
    onglet(page, 'Yanis'); ecrire_ym(page, {**MAQUETTE_YM, 'Moins': 11})
    assert totaux(page, '.lc-total') == [0, 140]
    case_ym(page, 'Plus').click()
    assert jetons_ym(page) == list(range(5, 31)) and '12 ou plus pour compter' in page.locator('.ym-consigne').inner_text()
    assert page.locator('.ym-jeton.pale .num').all_inner_texts() == ['5', '6', '7', '8', '9', '10', '11']
    tient(page, 390, 844, ['.lc-onglets', '.ym-feuille', '.ym-milieu', '.ym-saisie', '.barre-action']); sans_defilement(page, '.ym-corps')
    cap(page, 'b14-yams-plus-moins')
    jeton_ym(page, 11).click()
    assert totaux(page, '.lc-total') == [0, 129] == [0, score_ym({**MAQUETTE_YM, 'Moins': 11, 'Plus': 11})]
    assert case_ym(page, 'Plus').locator('.ym-regle').inner_text() == 'annulé' and case_ym(page, 'Moins').locator('.ym-regle').inner_text() == 'annulé'
    jeton_ym(page, 24).click(); assert totaux(page, '.lc-total') == [0, 164] == [0, score_ym({**MAQUETTE_YM, 'Moins': 11, 'Plus': 24})]
    case_ym(page, 'Moins').click(); assert '23 ou moins pour compter' in page.locator('.ym-consigne').inner_text()
    # Arrêt avant la fin, par le menu : les cases vides valent zéro ; l'option est gardée pour rejouer
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 0, 'p2': 164} and fin['vainqueurs'] == ['p2'] and fin['detail']['plusMoins'] is True, fin
    page.get_by_role('button', name='Rejouer avec les mêmes joueurs').click(); page.wait_for_selector('.jeu-yams')
    assert page.locator('.ym-rang').count() == 15
    abandonner(page)
    ctx.close(); nav.close()

    # Petit écran, huit joueurs, la variante : la feuille défile au besoin, la saisie et les boutons restent à l'écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, ('yam', 'yam-s-yahtzee'), TOUS, '.jeu-yams', avant=lambda: option(page, 'Plus et Moins', 'Avec'))
    assert page.locator('.lc-onglet').count() == 8
    case_ym(page, 'Brelan').click()
    tient(page, 375, 667, ['.lc-onglets', '.ym-saisie', '.barre-action'])
    jeton_ym(page, 17).click(); assert totaux(page, '.lc-total')[0] == 17
    case_ym(page, 'Moins').scroll_into_view_if_needed(); case_ym(page, 'Moins').click(); jeton_ym(page, 9).click()
    assert totaux(page, '.lc-total')[0] == 26
    cap(page, 'b15-yams-huit-petit')
    ctx.close(); nav.close()

# --- Qwixx ---

BAREME_QX = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78]

def score_qx(feuille, manques=0):
    """Total d'une feuille { rang: [nombres cochés] } : le dernier nombre du rang (12, ou 2 en vert et en bleu) ajoute le cadenas."""
    total = 0
    for rang, coches in feuille.items():
        dernier = 12 if rang in ('Rouge', 'Jaune') else 2
        total += BAREME_QX[len(coches) + (1 if dernier in coches else 0)]
    return total - 5 * manques

def cocher_qx(page, feuille):
    for rang, coches in feuille.items():
        for n in coches: page.get_by_role('button', name=f'{rang} {n}', exact=True).click()

MAQUETTE_QX = {'Rouge': [2, 3, 5, 6, 8], 'Jaune': [4, 5, 9], 'Vert': [12, 11, 10, 8, 7, 5, 2], 'Bleu': [11, 9]}

def qwixx(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    noms = TOUS[:4]
    nouvelle_partie(page, 'qwixx', noms, '.jeu-qwixx')
    police(page, 'Bricolage Grotesque'); insets(page); titre_tient(page)
    assert page.locator('.qx-rang').count() == 4 and page.locator('.qx-case').count() == 44
    assert page.locator('.qx-rang[data-rang="vert"] .qx-case .num').all_inner_texts() == [str(n) for n in range(12, 1, -1)]
    tient(page, 390, 844, ['.lc-onglets', '.qx-feuille', '.qx-manques', '.qx-calcul', '.barre-action']); sans_defilement(page, '.qx-corps')
    touches_assez_grandes(page, '.qx-corps button')
    rappel(page, 'cinq croix')
    # Yanis, comme sur la maquette ; le 2 vert ferme le rang
    onglet(page, 'Yanis'); cocher_qx(page, MAQUETTE_QX)
    message(page, 'Rang vert fermé pour tout le monde')
    page.get_by_role('button', name='Coup manqué 1').click()
    assert score_qx(MAQUETTE_QX, 1) == 55 and totaux(page, '.lc-total') == [0, 0, 0, 55]
    assert page.locator('.qx-points').all_inner_texts() == ['15', '6', '36', '3'] and page.locator('.qx-croix').all_inner_texts() == ['5 croix', '3 croix', '8 croix', '2 croix']
    assert page.locator('.qx-boite').all_inner_texts() == ['15', '6', '36', '3', '5', '55']
    assert page.locator('.qx-rang[data-rang="vert"] .qx-ferme').count() == 1 and page.locator('.qx-rang[data-rang="vert"] .qx-cadenas.cochee').count() == 1
    assert page.locator('.qx-rang[data-rang="rouge"] .qx-case.passee .num').all_inner_texts() == ['4', '7']
    calme(page); cap(page, 'b21-qwixx-maquette')
    # On coche de gauche à droite ; le dernier nombre demande cinq croix ; seule la dernière croix se retire
    page.get_by_role('button', name='Rouge 4, passé', exact=True).click(); message(page, 'Ce nombre est passé')
    calme(page); page.get_by_role('button', name='Bleu 2', exact=True).click(); message(page, 'Il faut 5 croix')
    calme(page); page.get_by_role('button', name='Rouge 5, coché', exact=True).click(); message(page, 'Seule la dernière croix')
    page.get_by_role('button', name='Rouge 8, coché', exact=True).click(); assert totaux(page, '.lc-total')[3] == 50
    annuler(page); assert totaux(page, '.lc-total')[3] == 55
    # Le rang vert est fermé pour Camille aussi : ses cases sont éteintes
    onglet(page, 'Camille')
    assert page.locator('.qx-rang[data-rang="vert"] .qx-case.passee').count() == 11 and page.locator('.qx-rang[data-rang="vert"] .qx-ferme').count() == 1
    calme(page); page.get_by_role('button', name='Vert 9', exact=True).click(); message(page, 'Le rang vert est fermé')
    cocher_qx(page, {'Rouge': [3, 4, 7], 'Bleu': [12, 10]})
    # Coups manqués : de gauche à droite ; toucher le dernier le retire
    for i in (1, 2, 3): page.get_by_role('button', name=f'Coup manqué {i}').click()
    assert totaux(page, '.lc-total')[0] == score_qx({'Rouge': [3, 4, 7], 'Bleu': [12, 10]}, 3) == -6
    page.get_by_role('button', name='Coup manqué 3').click(); assert page.locator('.qx-manque.cochee').count() == 2
    camille = {'Rouge': [3, 4, 7], 'Bleu': [12, 10]}
    reprendre(page, 'qwixx', '.jeu-qwixx'); insets(page)
    assert totaux(page, '.lc-total') == [score_qx(camille, 2), 0, 0, 55] and page.get_by_role('button', name='Annuler', exact=True).get_attribute('class').count('en-attente') == 1
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la fin : confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Hugo ferme le rang jaune : deux rangs fermés, la partie est finie. Inès coche le même 12 sur le même lancer.
    hugo = {'Jaune': [2, 3, 4, 6, 8, 12]}
    ines = {'Jaune': [3, 5, 7, 9, 10, 11], 'Rouge': [2]}
    onglet(page, 'Inès'); cocher_qx(page, ines)
    onglet(page, 'Hugo'); calme(page); cocher_qx(page, hugo); message(page, 'Deux rangs sont fermés')
    onglet(page, 'Inès'); page.get_by_role('button', name='Jaune 12', exact=True).click(); ines['Jaune'].append(12)
    attendus = [score_qx(camille, 2), score_qx(hugo), score_qx(ines), 55]
    assert attendus == [-1, 28, 37, 55] and totaux(page, '.lc-total') == attendus, totaux(page, '.lc-total')
    calme(page); cap(page, 'b22-qwixx-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'artifice')
    fin = scores_fin(page)
    assert fin['module'] == 'qwixx' and fin['scores'] == dict(zip(['p1', 'p2', 'p3', 'p4'], attendus)) and fin['vainqueurs'] == ['p4'], fin
    fin_puis_detail(page, '.detail-qx')
    texte = page.locator('.detail-qx').inner_text()
    assert 'Vert : 8 croix, cadenas compris' in texte and '2 coups manqués' in texte, texte
    cap(page, 'b23-qwixx-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-qwixx')
    onglet(page, 'Hugo'); page.get_by_role('button', name='Coup manqué 1').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p2'] == 23
    ctx.close(); nav.close()

    # Petit écran, cinq joueurs
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, 'qwixx', TOUS[:5], '.jeu-qwixx')
    assert page.locator('.lc-onglet').count() == 5
    cocher_qx(page, {'Rouge': [2, 4], 'Bleu': [12]})
    assert totaux(page, '.lc-total')[0] == 4
    tient(page, 375, 667, ['.lc-onglets', '.barre-action'])
    cap(page, 'b24-qwixx-cinq-petit')
    ctx.close(); nav.close()

# --- Très Futé ! ---
# Un petit simulateur de la feuille, écrit à part de l'app, d'après la photo de la feuille : il rejoue chaque marque,
# enchaîne les primes et compte les points.

JAUNE_TF = [3, 6, 5, None, 2, 1, None, 5, 1, None, 2, 4, None, 3, 4, 6]
BLEU_TF = [None, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
P_JAUNE = ['xB', 'o4', 'xG', 'renard']
P_BLEU_R = ['o5', 'xJ', 'renard']
P_BLEU_C = ['relance', 'xG', 'v6', 'plus']
P_VERT = {4: 'plus', 6: 'xB', 7: 'renard', 9: 'v6', 10: 'relance'}
P_ORANGE = {3: 'relance', 5: 'xJ', 6: 'plus', 8: 'renard', 10: 'v6'}
P_VIOLET = {3: 'relance', 4: 'xB', 5: 'plus', 6: 'xJ', 7: 'renard', 8: 'relance', 9: 'xG', 10: 'o6', 11: 'plus'}
P_MANCHE = {1: 'relance', 2: 'plus', 3: 'relance', 4: 'x6'}

class FeuilleTF:
    def __init__(self):
        self.jaune, self.bleu, self.vert, self.orange, self.violet, self.attente, self.vues = set(), set(), 0, [], [], [], {'manche:1'}
    def jc(self, i): return JAUNE_TF[i] is None or i in self.jaune
    def primes(self, manche):
        p = {}
        for r in range(4):
            if all(self.jc(4 * r + c) for c in range(4)): p[f'jr{r}'] = P_JAUNE[r]
        if all(self.jc(i) for i in (0, 5, 10, 15)): p['jd'] = 'plus'
        for r in range(3):
            if all(s in self.bleu for s in BLEU_TF[4 * r:4 * r + 4] if s): p[f'br{r}'] = P_BLEU_R[r]
        for c in range(4):
            if all(s in self.bleu for i, s in enumerate(BLEU_TF) if s and i % 4 == c): p[f'bc{c}'] = P_BLEU_C[c]
        for n, g in P_VERT.items():
            if self.vert >= n: p[f'v{n}'] = g
        for n, g in P_ORANGE.items():
            if len(self.orange) >= n: p[f'o{n}'] = g
        for n, g in P_VIOLET.items():
            if len(self.violet) >= n: p[f'p{n}'] = g
        for n, g in P_MANCHE.items():
            if manche >= n: p[f'manche:{n}'] = g
        return p
    def enchainer(self, manche):
        while True:
            nouvelles = [(k, g) for k, g in self.primes(manche).items() if k not in self.vues]
            if not nouvelles: return
            for k, g in nouvelles:
                self.vues.add(k)
                if g == 'xG' and self.vert < 11: self.vert += 1
                elif g == 'v6' and len(self.violet) < 11: self.violet.append(6)
                elif g in ('o4', 'o5', 'o6') and len(self.orange) < 11: self.orange.append(int(g[1]))
                elif g in ('xJ', 'xB', 'x6'): self.attente.append(g)
    def marquer(self, manche, zone, v=None):
        if zone == 'jaune': self.jaune.add(v)
        elif zone == 'bleu': self.bleu.add(v)
        elif zone == 'vert': self.vert += 1
        else: getattr(self, zone).append(v)
        voulue = {'jaune': 'xJ', 'bleu': 'xB'}.get(zone)
        if voulue in self.attente: self.attente.remove(voulue)
        elif 'x6' in self.attente and (zone in ('jaune', 'bleu', 'vert') or v == 6): self.attente.remove('x6')
        self.enchainer(manche)
    def compte(self, manche, genre): return sum(1 for g in self.primes(manche).values() if g == genre)
    def decompte(self, manche):
        d = {
            'jaune': sum(pts for c, pts in enumerate([10, 14, 16, 20]) if all(self.jc(4 * r + c) for r in range(4))),
            'bleu': [0, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56][len(self.bleu)],
            'vert': [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66][self.vert],
            'orange': sum(v * {3: 2, 6: 2, 8: 2, 10: 3}.get(i, 1) for i, v in enumerate(self.orange)),
            'violet': sum(self.violet),
        }
        d['renard'] = self.compte(manche, 'renard') * min(d.values())
        return d
    def total(self, manche): return sum(self.decompte(manche).values())

def jaune_tf(page, i):
    """La case jaune de position i (0 à 15, ligne par ligne)."""
    return page.locator('.tf-zone[data-zone="jaune"] .tf-case').nth(i)

def marquer_tf(page, sim, manche, zone, v=None):
    if zone == 'jaune': jaune_tf(page, v).click()
    elif zone == 'bleu': page.get_by_role('button', name=f'Bleu {v}', exact=True).click()
    else:
        page.locator(f'.tf-rangee[data-zone="{zone}"]').click()
        if zone == 'vert': page.locator('.tf-cocher').click()
        else: page.get_by_role('button', name=f'Dé de {v}', exact=True).click()
    sim.marquer(manche, zone, v)

def feuille_lue(page, id_joueur):
    return page.evaluate("(id) => import('./js/contexte.js').then((m) => m.app.depot.parties()[0].detail.feuilles[id])", id_joueur)

def accord_tf(page, sim, manche, id_joueur, position):
    """L'app et le simulateur disent la même feuille et le même total."""
    page.wait_for_timeout(120)
    lue = feuille_lue(page, id_joueur)
    assert sorted(lue['jaune']) == sorted(sim.jaune) and sorted(lue['bleu']) == sorted(sim.bleu), (lue, sim.jaune, sim.bleu)
    assert (lue['vert'], lue['orange'], lue['violet'], lue['primes']) == (sim.vert, sim.orange, sim.violet, sim.attente), (lue, vars(sim))
    assert totaux(page, '.lc-total')[position] == sim.total(manche), (totaux(page, '.lc-total'), sim.decompte(manche))

def fute(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    noms = TOUS[:4]
    nouvelle_partie(page, 'très futé', noms, '.jeu-tf')
    police(page, 'Grandstander'); insets(page); titre_tient(page)
    assert page.locator('.tf-manche').count() == 4 and page.locator('.tf-manche.en-jeu .tf-chiffre').inner_text() == '1'
    assert page.locator('.tf-zone[data-zone="jaune"] .tf-case').count() == 16 and page.locator('.tf-case.imprimee').count() == 4
    assert [t.strip() for t in page.locator('.tf-zone[data-zone="jaune"] button.tf-case').all_inner_texts()] == [str(v) for v in JAUNE_TF if v]
    assert [t.strip() for t in page.locator('.tf-zone[data-zone="bleu"] button.tf-case').all_inner_texts()] == [str(v) for v in BLEU_TF if v]
    assert page.locator('.tf-petite').count() == 33 and page.locator('.tf-prime[data-genre="renard"]').count() == 6 # cinq sur la feuille, un au compteur
    tient(page, 390, 844, ['.lc-onglets', '.tf-bande', '.tf-pistes', '.tf-duo', '.tf-rangees', '.tf-saisie', '.barre-action']); sans_defilement(page, '.tf-corps')
    assert min(hauteurs(page, '.tf-case')) >= 30, min(hauteurs(page, '.tf-case'))
    rappel(page, 'Chaque renard vaut')
    cap(page, 'b31-fute-vide')
    onglet(page, 'Yanis')
    y, manche = FeuilleTF(), 1
    # Rang 1 du jaune (3, 6, 5) : une croix bleue à placer, affichée dans le bandeau
    for i in (0, 1, 2): marquer_tf(page, y, manche, 'jaune', i)
    message(page, 'Prime : une croix bleue à placer')
    assert y.attente == ['xB'] and 'croix bleue' in page.locator('.tf-en-attente').inner_text()
    accord_tf(page, y, manche, 'p4', 3)
    # Elle se place sur le 6 bleu ; puis 5, 7, 8 : le rang bleu donne une croix jaune
    for s in (6, 5, 7, 8): marquer_tf(page, y, manche, 'bleu', s)
    assert y.attente == ['xJ']; accord_tf(page, y, manche, 'p4', 3)
    calme(page); cap(page, 'b32-fute-prime-a-placer')
    # Placée sur le 2 jaune (rang 2), puis le 1 et le 5 : le rang jaune inscrit seul un 4 orange
    for i in (4, 5): marquer_tf(page, y, manche, 'jaune', i)
    calme(page); marquer_tf(page, y, manche, 'jaune', 7); message(page, 'Prime : un 4 orange')
    assert y.orange == [4]; accord_tf(page, y, manche, 'p4', 3)
    # Orange : 3, 6 (case 3 : une relance), 5 sur la case ×2 (compte 10)
    for v in (3, 6, 5): marquer_tf(page, y, manche, 'orange', v)
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="orange"] .tf-petite').all_inner_texts()][:5] == ['4', '3', '6', '10', '']
    assert y.decompte(manche)['orange'] == 23; accord_tf(page, y, manche, 'p4', 3)
    # Violet : 2, 4, 5 ; un 3 est refusé (il faut monter), le dé est éteint
    for v in (2, 4, 5): marquer_tf(page, y, manche, 'violet', v)
    page.locator('.tf-rangee[data-zone="violet"]').click()
    assert page.locator('.tf-face.refusee').count() == 5
    calme(page); page.get_by_role('button', name='Dé de 3', exact=True).click(); message(page, 'chaque dé dépasse le précédent')
    cap(page, 'b33-fute-violet')
    # Effacer la dernière case violette, puis la remettre ; « Annuler » reprend le dernier coup
    page.get_by_role('button', name='Effacer la dernière case violette').click(); assert feuille_lue(page, 'p4')['violet'] == [2, 4]
    annuler(page); accord_tf(page, y, manche, 'p4', 3)
    # Vert : sept cases (case 4 : dé en plus ; case 6 : croix bleue ; case 7 : renard)
    for _ in range(7): marquer_tf(page, y, manche, 'vert')
    assert y.attente == ['xB'] and y.compte(manche, 'renard') == 1
    marquer_tf(page, y, manche, 'bleu', 9) # colonne 5 et 9 : une relance
    accord_tf(page, y, manche, 'p4', 3)
    # Colonne 1 du jaune (3, 2, 1) : 10 points
    marquer_tf(page, y, manche, 'jaune', 8)
    d = y.decompte(manche)
    assert (d['jaune'], d['bleu'], d['vert'], d['orange'], d['violet'], d['renard']) == (10, 11, 28, 23, 11, 10), d
    accord_tf(page, y, manche, 'p4', 3)
    assert page.locator('.tf-renards').inner_text().split() == ['1', '×', '10'] and page.locator('.tf-score').all_inner_texts() == ['10', '11']
    assert page.locator('.tf-total').all_inner_texts() == ['28', '23', '11'] and page.locator('.tf-colonne.faite').count() == 1
    # Pistes : relances gagnées (manche 1, orange 3, violet 3, colonne bleue) et utilisées
    assert y.compte(manche, 'relance') == 4 and page.locator('.tf-piste').nth(0).locator('.tf-rond.gagne').count() == 4
    page.locator('.tf-piste').nth(0).click(); page.locator('.tf-piste').nth(0).click()
    assert page.locator('.tf-piste').nth(0).locator('.tf-rond.utilise').count() == 2 and page.locator('.tf-piste').nth(0).locator('.tf-rond.gagne').count() == 2
    assert y.compte(manche, 'plus') == 1 and page.locator('.tf-piste').nth(1).locator('.tf-rond.gagne').count() == 1
    page.locator('.tf-piste').nth(1).click(); calme(page); page.locator('.tf-piste').nth(1).click(); message(page, 'Pas de dé en plus à jouer')
    # Décocher une case jaune par un second toucher, puis la recocher
    jaune_tf(page, 8).click(); assert totaux(page, '.lc-total')[3] == y.total(manche) - 20 # la colonne jaune, et le renard qui retombe à zéro
    jaune_tf(page, 8).click(); assert totaux(page, '.lc-total')[3] == y.total(manche)
    calme(page); cap(page, 'b34-fute-yanis')
    reprendre(page, 'très futé', '.jeu-tf'); insets(page)
    onglet(page, 'Yanis'); accord_tf(page, y, manche, 'p4', 3)
    assert page.locator('.tf-piste').nth(0).locator('.tf-rond.utilise').count() == 2
    # Les autres joueurs : quelques marques chacun
    c, h, i = FeuilleTF(), FeuilleTF(), FeuilleTF()
    onglet(page, 'Camille')
    for s in (2, 3, 4): marquer_tf(page, c, manche, 'bleu', s) # rang 1 du bleu : un 5 orange
    for v in (1, 2): marquer_tf(page, c, manche, 'violet', v)
    marquer_tf(page, c, manche, 'bleu', 7); marquer_tf(page, c, manche, 'bleu', 11) # colonne 3, 7, 11 : un 6 violet, case 3 : relance
    assert c.orange == [5] and c.violet == [1, 2, 6]; accord_tf(page, c, manche, 'p1', 0)
    onglet(page, 'Hugo')
    for v in (6, 6): marquer_tf(page, h, manche, 'orange', v)
    accord_tf(page, h, manche, 'p2', 1)
    onglet(page, 'Inès')
    for _ in range(3): marquer_tf(page, i, manche, 'vert')
    for k in (8, 10, 11): marquer_tf(page, i, manche, 'jaune', k) # rang 3 du jaune : une croix verte, case 4 : dé en plus
    assert i.vert == 4; accord_tf(page, i, manche, 'p3', 2)
    # Manches : chacun reçoit la prime de la manche ; à la manche 4, une croix ou un 6 à placer
    for attendue, texte in ((2, 'chacun reçoit un dé en plus'), (3, 'chacun reçoit une relance'), (4, 'chacun reçoit une croix ou un 6')):
        calme(page); page.get_by_role('button', name='Manche suivante').click(); message(page, f'Manche {attendue} : {texte}')
        manche = attendue
        for f in (y, c, h, i): f.enchainer(manche)
    assert page.locator('.tf-manche.en-jeu .tf-chiffre').inner_text() == '4' and page.get_by_role('button', name='Terminer la partie').count() == 1
    assert i.attente == ['x6'] and 'croix ou 6' in page.locator('.tf-en-attente').inner_text()
    # Inès la place en vert (case 5) ; Hugo par un 6 orange (case 3 : relance) ; un 2 orange ne l'aurait pas honorée
    marquer_tf(page, i, manche, 'vert'); accord_tf(page, i, manche, 'p3', 2)
    onglet(page, 'Hugo'); marquer_tf(page, h, manche, 'orange', 2); assert h.attente == ['x6']; accord_tf(page, h, manche, 'p2', 1)
    marquer_tf(page, h, manche, 'orange', 6); assert h.attente == []; accord_tf(page, h, manche, 'p2', 1)
    # Camille abandonne la sienne d'un toucher ; Yanis la place sur le 10 bleu
    onglet(page, 'Camille'); page.locator('.tf-en-attente').click(); c.attente.remove('x6'); accord_tf(page, c, manche, 'p1', 0)
    onglet(page, 'Yanis'); marquer_tf(page, y, manche, 'bleu', 10); accord_tf(page, y, manche, 'p4', 3)
    attendus = [f.total(manche) for f in (c, h, i, y)]
    assert totaux(page, '.lc-total') == attendus, (totaux(page, '.lc-total'), attendus)
    tient(page, 390, 844, ['.tf-duo', '.tf-rangees', '.tf-saisie', '.barre-action']); sans_defilement(page, '.tf-corps')
    calme(page); cap(page, 'b35-fute-manche-4')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['module'] == 'tres-fute' and fin['scores'] == dict(zip(['p1', 'p2', 'p3', 'p4'], attendus)) and fin['vainqueurs'] == ['p4'] and fin['detail']['manche'] == 4, (fin, attendus)
    fin_puis_detail(page, '.detail-tf')
    texte = page.locator('.detail-tf').inner_text()
    assert '1 renard' in texte and 'Orange : 4, 3, 6, 5' in texte, texte
    cap(page, 'b36-fute-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-tf')
    onglet(page, 'Hugo'); marquer_tf(page, h, manche, 'bleu', 12)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p2'] == h.total(manche)
    ctx.close(); nav.close()

    # Petit écran, en solitaire : six manches ; la feuille défile au besoin, le bandeau et les boutons restent à l'écran
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:1])
    nouvelle_partie(page, 'très futé', TOUS[:1], '.jeu-tf')
    assert page.locator('.tf-manche').count() == 6 and page.locator('.lc-onglet').count() == 1
    s = FeuilleTF()
    marquer_tf(page, s, 1, 'bleu', 12); marquer_tf(page, s, 1, 'orange', 5)
    accord_tf(page, s, 1, 'p1', 0)
    tient(page, 375, 667, ['.lc-onglets', '.tf-saisie', '.barre-action'])
    page.locator('.tf-corps').evaluate('(e) => e.scrollTo(0, 0)'); tient(page, 375, 667, ['.tf-renards'])   # six manches : le compteur de renards reste à l'écran
    cap(page, 'b37-fute-solo-petit')
    # Arrêt avant la dernière manche, par le bouton du menu
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'confettis')
    assert scores_fin(page)['scores'] == {'p1': s.total(1)}
    ctx.close(); nav.close()

def principal():
    import sys
    voulus = sys.argv[1:] or ['king', 'yams', 'qwixx', 'fute']
    with sync_playwright() as p:
        if 'king' in voulus: king(p)
        if 'yams' in voulus: yams(p)
        if 'qwixx' in voulus: qwixx(p)
        if 'fute' in voulus: fute(p)
    assert not erreurs, erreurs
    print('Lot B : tout est passé, console sans erreur.')

principal()
