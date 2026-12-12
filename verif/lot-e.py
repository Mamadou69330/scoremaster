# Vérification des écrans du lot E de l'étape 7 (cartes à contrats et équipes), jouée par Claude dans un navigateur
# à la taille d'un iPhone. Une partie complète par jeu, totaux recalculés à part dans ce fichier, reprise après
# rechargement, retour sur une donne passée, fin de partie (seuil, fenêtre de confirmation), fête, détail, correction,
# options du lancement, tablée refusée sans équipes, petit écran.
# Avec un nom de jeu en argument, un seul : tichu, belote, coinche, bridge, tarot.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys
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

def table(page, noms):
    # la dernière tablée de ce jeu est déjà cochée : on retire tout le monde, puis on ajoute dans l'ordre voulu
    # (à quatre et par équipes : le 1er et le 3e ensemble, le 2e et le 4e ensemble)
    for nom in page.locator('.table-ligne .nom').all_inner_texts():
        page.get_by_role('button', name=f'Retirer {nom} de la table').click()
    for nom in noms: page.locator('.puce-joueur', has_text=nom).click()
    assert page.locator('.table-ligne .nom').all_inner_texts() == noms

def nouvelle_partie(page, recherche, noms, attente, avant=None):
    ouvrir_jeu(page, recherche)
    page.get_by_role('button', name='Nouvelle partie').click()
    page.wait_for_selector('.lancement')
    table(page, noms)
    if avant: avant()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector(attente)

def message(page, texte):
    page.locator('.message', has_text=texte).first.wait_for(timeout=4000)

def taper(page, valeur):
    for c in str(valeur): page.keyboard.press(c)

def entier(texte):
    return int(texte.replace('−', '-').replace('+', ''))

def totaux(page):
    return [entier(t) for t in page.locator('.le-total').all_inner_texts()]

def bouton(page, nom, exact=True):
    return page.get_by_role('button', name=nom, exact=exact)

def jeton(page, groupe, nom):
    return page.locator(f'.{groupe} .le-jeton', has_text=nom).first

def tient(page, w, h, visibles):
    """Rien ne déborde en largeur, et chaque élément cité est entier à l'écran."""
    assert page.evaluate('document.documentElement.scrollWidth') <= w, 'débordement en largeur'
    for s in visibles:
        b = page.locator(s).first.bounding_box()
        assert b and b['y'] >= 0 and b['y'] + b['height'] <= h + 0.5 and b['x'] >= 0 and b['x'] + b['width'] <= w + 0.5, f'{s} sort de l’écran : {b}'

def sans_defilement(page, selecteur='.le-corps'):
    assert page.evaluate(f"(() => {{ const e = document.querySelector('{selecteur}'); return e.scrollHeight - e.clientHeight; }})()") <= 1, f'{selecteur} défile'

def insets(page, haut=47, bas=34):
    """Simule l'encoche et la barre du bas d'un iPhone : la maquette ne les comptait pas."""
    page.add_style_tag(content=f':root {{ --haut: {haut}px !important; --bas: {bas}px !important; }}')

def fete_puis_fin(page, scene):
    page.wait_for_selector('.ecran-fin')
    assert page.locator(f'.fete.fete-{scene}').count() == 1, f'scène attendue : {scene}'
    page.wait_for_selector('.fete', state='detached', timeout=5000)

def scores_fin(page):
    return page.evaluate("import('./js/contexte.js').then((m) => { const p = m.app.depot.parties()[0]; return { etat: p.etat, module: p.module, scores: p.resultat?.scores, rangs: p.resultat?.rangs, vainqueurs: p.resultat?.vainqueurs, detail: p.detail, participants: p.participants.map((x) => x.id) }; })")

def police(page, nom):
    page.wait_for_function(f"document.fonts.check(\"20px '{nom}'\")")

def recharger(page, recherche, attente):
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    ouvrir_jeu(page, recherche)
    bouton(page, 'Reprendre la partie').click(); page.wait_for_selector(attente)

def valider(page, mot='donne'):
    bouton(page, f'Valider la {mot}').click()

def confirmer(page, nom):
    page.locator('.fenetre').get_by_role('button', name=nom, exact=True).click()
    page.wait_for_selector('.fenetre', state='detached')

def accueil(page):
    """Revient à l'accueil depuis une fin de partie ou un détail (leurs écrans n'ont pas d'onglets)."""
    for _ in range(5):
        if page.locator('.onglets [data-onglet="jeux"]').is_visible(): break
        page.locator('.entete-jeu .bouton-icone, .entete-page .retour, button.retour').first.click(); page.wait_for_timeout(250)
    page.click('.onglets [data-onglet="jeux"]')

QUATRE = ['Camille', 'Inès', 'Hugo', 'Yanis']  # équipes : Camille et Hugo, Inès et Yanis
TOUS = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou']

# --- Tichu ---

def tichu_points(manche):
    """Recalcul à part : { premier, annonces: { joueur: 'tichu' | 'grand' }, double: 0 | 1 | None, cartes } → [A, B]."""
    equipe = {'Camille': 0, 'Hugo': 0, 'Inès': 1, 'Yanis': 1}
    pts = [0, 0]
    if manche.get('double') is not None: pts[manche['double']] = 200
    else: pts = [manche['cartes'], 100 - manche['cartes']]
    for joueur, annonce in manche.get('annonces', {}).items():
        valeur = 200 if annonce == 'grand' else 100
        pts[equipe[joueur]] += valeur if manche.get('premier') == joueur else -valeur
    return pts

def tichu_saisir(page, manche):
    if manche.get('premier'): bouton(page, f"{manche['premier']} sort premier").click()
    for joueur, annonce in manche.get('annonces', {}).items():
        bouton(page, f"{'Grand Tichu' if annonce == 'grand' else 'Tichu'} annoncé par {joueur}").click()
    if manche.get('double') is not None: jeton(page, 'ti-double', ['Camille et Hugo', 'Inès et Yanis'][manche['double']]).click()
    else:
        ecart = manche['cartes'] - 50
        if ecart == 0: page.locator('.ti-centre').click()
        while ecart:
            pas = 10 if ecart >= 10 else 5 if ecart > 0 else -10 if ecart <= -10 else -5
            bouton(page, f"{'Ajouter' if pas > 0 else 'Retirer'} {abs(pas)} points de cartes").click(); ecart -= pas

def tichu(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    # Sans équipes, ou à trois contre un : la partie ne se lance pas.
    ouvrir_jeu(page, 'tichu'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE)
    page.get_by_role('switch').click()
    bouton(page, 'Commencer la partie').click(); message(page, 'deux équipes de deux')
    page.get_by_role('switch').click()
    assert [o.inner_text().split('\n')[0] for o in page.locator('.option-jeu .segments button').all()] == ['1000 points', '500 points']
    bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-tichu')
    police(page, 'Kaisei Decol'); insets(page)
    assert page.locator('.le-qui .ell').all_inner_texts() == ['Camille et Hugo', 'Inès et Yanis']
    assert page.locator('.ti-nom').all_inner_texts() == ['Camille', 'Inès', 'Hugo', 'Yanis']
    cap(page, 'e-tichu-01-vide')
    # Rien de saisi : on ne valide pas, on ne termine pas.
    valider(page, 'manche'); message(page, 'points de cartes')
    bouton(page, 'Terminer').click(); message(page, 'Aucune manche jouée')
    # Cinq manches, pour arriver à 520 et 380 comme sur la maquette.
    manches = [
        {'premier': 'Camille', 'double': 0},
        {'cartes': 20},
        {'premier': 'Hugo', 'annonces': {'Hugo': 'tichu'}, 'cartes': 100},
        {'premier': 'Inès', 'annonces': {'Inès': 'grand'}, 'cartes': 50},
        {'cartes': 50},
    ]
    attendu = [0, 0]
    for i, manche in enumerate(manches):
        assert page.locator('.le-titre').inner_text() == f'Manche {i + 1}'
        tichu_saisir(page, manche)
        pts = tichu_points(manche)
        titre = page.locator('.le-resultat-titre').inner_text()
        assert titre == f"Camille et Hugo {'+' if pts[0] >= 0 else '−'}{abs(pts[0])}, Inès et Yanis {'+' if pts[1] >= 0 else '−'}{abs(pts[1])}", titre
        assert totaux(page) == attendu, 'la manche en cours ne compte pas avant sa validation'
        valider(page, 'manche')
        attendu = [attendu[0] + pts[0], attendu[1] + pts[1]]
        page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Manche {i + 2}'")
        assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [520, 380]
    # La manche de la maquette : Grand Tichu manqué de Hugo, Tichu réussi de Yanis, 65 de cartes.
    maquette = {'premier': 'Yanis', 'annonces': {'Hugo': 'grand', 'Yanis': 'tichu'}, 'cartes': 65}
    # Une annonce sans premier sorti : neutre, et la manche ne se valide pas.
    bouton(page, 'Grand Tichu annoncé par Hugo').click()
    assert page.locator('.ti-annonce.reussie, .ti-annonce.manquee').count() == 0
    page.locator('.ti-centre').click(); valider(page, 'manche'); message(page, 'sorti premier')
    bouton(page, 'Grand Tichu annoncé par Hugo').click()
    assert page.locator('.ti-annonce[aria-pressed="true"]').count() == 0
    page.locator('.ti-cartes').get_by_role('button', name='Ajouter 5 points de cartes').click()
    bouton(page, 'Retirer 5 points de cartes').click()
    tichu_saisir(page, {**maquette, 'cartes': 65})
    assert page.locator('.ti-valeur').inner_text() == '65' and page.locator('.ti-reste').inner_text() == 'I. et Y. : 35'
    assert page.locator('.ti-annonce.manquee').inner_text() == 'Grand Tichu' and page.locator('.ti-annonce.reussie').inner_text() == 'Tichu'
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['65 de cartes - 200 de Grand Tichu manqué (Hugo)', '35 de cartes + 100 de Tichu réussi (Yanis)']
    tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu']); sans_defilement(page)
    cap(page, 'e-tichu-02-maquette')
    # Bornes des cartes, doublé contre le premier sorti.
    for _ in range(7): bouton(page, 'Ajouter 10 points de cartes').click()
    message(page, 'De -25 à 125'); assert page.locator('.ti-valeur').inner_text() == '125'
    for _ in range(6): bouton(page, 'Retirer 10 points de cartes').click()
    assert page.locator('.ti-valeur').inner_text() == '65'
    jeton(page, 'ti-double', 'Camille et Hugo').click()
    assert 'doublé' in page.locator('.le-resultat-titre').inner_text()
    bouton(page, 'Ajouter 5 points de cartes').click(); message(page, 'Avec un doublé')
    jeton(page, 'ti-double', 'Aucun').click()
    # Reprise après rechargement : la manche en cours revient telle quelle.
    recharger(page, 'tichu', '.jeu-tichu'); insets(page)
    assert page.locator('.le-titre').inner_text() == 'Manche 6' and totaux(page) == [520, 380]
    assert page.locator('.ti-valeur').inner_text() == '65' and page.locator('.ti-joueur.premier .ti-nom').inner_text() == 'Yanis'
    # Retour sur une manche passée : la corriger change les totaux.
    bouton(page, 'Manche précédente').click(); bouton(page, 'Manche précédente').click()
    assert page.locator('.le-titre').inner_text() == 'Manche 4'
    assert bouton(page, 'Revenir à la manche 6').count() == 1
    bouton(page, 'Ajouter 10 points de cartes').click()  # 60 et 40 au lieu de 50 et 50
    assert totaux(page) == [530, 370]
    bouton(page, 'Retirer 10 points de cartes').click()
    bouton(page, 'Revenir à la manche 6').click()
    assert page.locator('.le-titre').inner_text() == 'Manche 6' and totaux(page) == [520, 380]
    valider(page, 'manche')
    attendu = [520 - 135, 380 + 135]
    assert totaux(page) == attendu
    # Terminer avant les 1000 points : fenêtre, on annule puis on confirme. La manche 7, entamée, n'est pas comptée.
    bouton(page, 'Camille sort premier').click()
    bouton(page, 'Tichu annoncé par Inès').click()
    bouton(page, 'Terminer').click()
    texte = page.locator('.fenetre').inner_text()
    assert '6 manches jouées' in texte and 'La manche 7, incomplète, ne sera pas comptée' in texte and 'Les 1000 points ne sont pas atteints' in texte, texte
    cap(page, 'e-tichu-03-terminer')
    confirmer(page, 'Annuler'); assert page.locator('.jeu-tichu').count() == 1
    bouton(page, 'Terminer').click(); confirmer(page, 'Terminer')
    fete_puis_fin(page, 'dragon')
    fin = scores_fin(page)
    assert fin['etat'] == 'terminee' and fin['module'] == 'tichu' and len(fin['detail']['donnes']) == 6
    a, b = fin['participants']
    assert fin['scores'] == {a: attendu[0], b: attendu[1]} and fin['vainqueurs'] == [b], fin
    cap(page, 'e-tichu-04-fin')
    # Détail, puis correction : le Tichu de Yanis à la manche 6 devient un Grand Tichu.
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 6
    assert [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == attendu
    cap(page, 'e-tichu-05-detail')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-tichu')
    assert page.locator('.le-titre').inner_text() == 'Manche 6' and totaux(page) == attendu
    assert bouton(page, 'Terminer').count() == 0
    bouton(page, 'Grand Tichu annoncé par Yanis').click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    fin = scores_fin(page)
    assert fin['scores'] == {a: attendu[0], b: attendu[1] + 100}, fin
    # Partie courte en 500 points : au seuil, l'app propose de terminer ; on continue, puis on termine.
    accueil(page)
    nouvelle_partie(page, 'tichu', QUATRE, '.jeu-tichu', avant=lambda: page.locator('.option-jeu .segments button', has_text='500 points').click())
    assert page.locator('.le-sous').inner_text() == 'Partie en 500 points'
    tichu_saisir(page, {'premier': 'Camille', 'annonces': {'Camille': 'tichu'}, 'double': 0}); valider(page, 'manche')
    tichu_saisir(page, {'premier': 'Camille', 'double': 0}); valider(page, 'manche')
    texte = page.locator('.fenetre').inner_text()
    assert 'Camille et Hugo : 500 points' in texte and '500 points' in texte, texte
    cap(page, 'e-tichu-06-seuil')
    confirmer(page, 'Continuer')
    assert page.locator('.le-titre').inner_text() == 'Manche 3' and totaux(page) == [500, 0]
    tichu_saisir(page, {'cartes': 50}); valider(page, 'manche'); confirmer(page, 'Terminer la partie')
    fete_puis_fin(page, 'dragon')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [550, 50] and fin['detail']['seuil'] == 500, fin
    # Rejouer garde l'option ; petit écran : l'écran défile, la barre reste en bas.
    nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'tichu', QUATRE, '.jeu-tichu'); police(page, 'Kaisei Decol')
    tichu_saisir(page, maquette)
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.le-tete', '.le-donne'])
    cap(page, 'e-tichu-07-petit')
    nav.close()

# --- Belote et Coinche ---

EQUIPES = ['Camille et Hugo', 'Inès et Yanis']

def belote_points(d):
    """Recalcul à part d'une donne de belote : { preneurs: 0 | 1, points, capot, belote: 0 | 1 | None } → [A, B]."""
    pre, de = d['preneurs'], 1 - d['preneurs']
    bel = [20 if d.get('belote') == e else 0 for e in (0, 1)]
    pts = [0, 0]
    if d.get('capot'): pts[pre] = 252
    elif d['points'] == 0: pts[de] = 252
    elif d['points'] + bel[pre] > 162 - d['points'] + bel[de]: pts[pre], pts[de] = d['points'], 162 - d['points']
    else: pts[de] = 162
    return [pts[0] + bel[0], pts[1] + bel[1]]

def coinche_points(d):
    """Recalcul à part d'une donne de coinche : { preneurs, contrat: 80..160 | 'capot', coinche: 0 | 1 | 2, points, capot, belote } → [A, B]."""
    pre, de = d['preneurs'], 1 - d['preneurs']
    bel = [20 if d.get('belote') == e else 0 for e in (0, 1)]
    valeur = 250 if d['contrat'] == 'capot' else d['contrat']
    faits = 162 if d.get('capot') else d['points']
    reussi = bool(d.get('capot')) if d['contrat'] == 'capot' else faits + bel[pre] >= valeur
    fois = [1, 2, 4][d.get('coinche', 0)]
    pts = [0, 0]
    if fois > 1: pts[pre if reussi else de] = (160 + valeur) * fois
    elif reussi:
        arrondi = 250 if d.get('capot') else (faits + 5) // 10 * 10
        pts[pre] = arrondi + valeur; pts[de] = 0 if d.get('capot') else 160 - arrondi
    else: pts[de] = 160 + valeur
    return [pts[0] + bel[0], pts[1] + bel[1]]

def belote_decompte(page, d):
    if d.get('capot'): bouton(page, 'Capot').click()
    else: taper(page, d['points'])
    if d.get('belote') is not None: jeton(page, 'bc-belote', EQUIPES[d['belote']]).click()

def belote(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    ouvrir_jeu(page, 'belote'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE)
    assert [o.inner_text().split('\n')[0] for o in page.locator('.option-jeu .segments button').all()] == ['Belote', 'Coinche', '501', '1000', '1500', '2000']
    assert page.locator('.option-jeu .segments button[aria-pressed="true"]').all_inner_texts() == ['Belote\nClassique', '1000\npoints']
    page.locator('.option-jeu .segments button', has_text='501').click()
    page.get_by_role('switch').click(); bouton(page, 'Commencer la partie').click(); message(page, 'deux équipes de deux'); page.get_by_role('switch').click()
    bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-belote')
    police(page, 'Alfa Slab One'); insets(page)
    assert page.locator('.entete-jeu .titre').inner_text() == 'Belote' and page.locator('.le-sous').inner_text() == 'Partie en 501 points'
    assert page.locator('.le-bascule').count() == 0
    valider(page); message(page, 'Indique les preneurs')
    # La donne de la maquette : Inès et Yanis prennent et font 96 points.
    jeton(page, 'bc-preneurs', 'Inès et Yanis').click()
    assert 'Saisis les points' in page.locator('.le-resultat-titre').inner_text()
    taper(page, 96)
    assert page.locator('.le-champ-valeur').inner_text() == '96' and page.locator('.le-champ-precision').inner_text() == 'Défense : 66'
    assert page.locator('.le-resultat-titre').inner_text() == 'Réussi : 96 pour Inès et Yanis'
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['Camille et Hugo : 66', 'Il faut 82 points pour ne pas être dedans']
    tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-pave', '.le-resultat']); sans_defilement(page)
    cap(page, 'e-belote-01-maquette')
    taper(page, 9); message(page, 'Pas plus de 162')  # 969 : refusé, la valeur reste
    assert page.locator('.le-champ-valeur').inner_text() == '96'
    valider(page)
    attendu = belote_points({'preneurs': 1, 'points': 96})
    assert attendu == [66, 96] and totaux(page) == attendu
    donnes = [
        {'preneurs': 0, 'points': 81},                 # 81 partout : dedans
        {'preneurs': 0, 'points': 75, 'belote': 0},    # la belote fait gagner : 95 à 87
        {'preneurs': 1, 'points': 60, 'belote': 1},    # dedans, la belote reste
        {'preneurs': 0, 'capot': True, 'belote': 1},   # capot, belote à la défense
    ]
    for i, d in enumerate(donnes):
        assert page.locator('.le-titre').inner_text() == f'Donne {i + 2}'
        jeton(page, 'bc-preneurs', EQUIPES[d['preneurs']]).click()
        belote_decompte(page, d)
        pts = belote_points(d)
        titre = page.locator('.le-resultat-titre').inner_text()
        gagnant = 0 if pts[0] - (20 if d.get('belote') == 0 else 0) > 0 else 1
        assert titre.endswith(f'{pts[gagnant]} pour {EQUIPES[gagnant]}'), (titre, pts)
        if i == 2: cap(page, 'e-belote-02-dedans')
        valider(page)
        attendu = [attendu[0] + pts[0], attendu[1] + pts[1]]
        if i < len(donnes) - 1:
            page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Donne {i + 3}'")
            assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [66 + 0 + 95 + 162 + 252, 96 + 162 + 87 + 20 + 20], attendu
    # 575 points pour Camille et Hugo : le seuil de 501 est passé, l'app propose de terminer.
    texte = page.locator('.fenetre').inner_text()
    assert 'Camille et Hugo : 575 points' in texte and '501 points' in texte, texte
    confirmer(page, 'Terminer la partie')
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu and fin['detail']['jeu'] == 'belote' and fin['detail']['seuil'] == 501 and len(fin['detail']['donnes']) == 5, fin
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-court').all_inner_texts()[2:4] == ['3\nPrise de Camille et Hugo', '4\nPrise d’Inès et Yanis, dedans'], page.locator('.le-detail-court').all_inner_texts()
    assert [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == attendu
    cap(page, 'e-belote-03-detail')
    # Rejouer : le jeu et le seuil de la dernière partie sont gardés.
    page.locator('.entete-jeu .bouton-icone').first.click()
    bouton(page, 'Rejouer avec les mêmes joueurs').click(); page.wait_for_selector('.jeu-belote')
    assert page.locator('.entete-jeu .titre').inner_text() == 'Belote' and page.locator('.le-sous').inner_text() == 'Partie en 501 points'
    assert page.locator('.le-qui .ell').all_inner_texts() == EQUIPES
    nav.close()
    # Petit écran : le pavé et la barre restent en bas.
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'belote', QUATRE, '.jeu-belote'); police(page, 'Alfa Slab One')
    jeton(page, 'bc-preneurs', 'Inès et Yanis').click(); taper(page, 96)
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.le-pave', '.le-champ'])
    cap(page, 'e-belote-04-petit')
    nav.close()

def coinche_enchere(page, d):
    jeton(page, 'bc-preneurs', EQUIPES[d['preneurs']]).click()
    jeton(page, 'bc-contrat', 'Capot' if d['contrat'] == 'capot' else str(d['contrat'])).click()
    if d.get('coinche'): jeton(page, 'bc-coinche', ['Non', 'Coinché', 'Surcoinché'][d['coinche']]).click()
    bouton(page, 'Passer au décompte').click()

def coinche(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'coinche', QUATRE, '.jeu-coinche', avant=lambda: page.locator('.option-jeu .segments button', has_text='Coinche').click())
    police(page, 'Alfa Slab One'); insets(page)
    assert page.locator('.entete-jeu .titre').inner_text() == 'Coinche' and page.locator('.le-sous').inner_text() == 'Partie en 1000 points'
    assert page.locator('.le-bascule button[aria-pressed="true"]').text_content() == '1Enchère'
    # Premier temps : pas de pavé, les chiffres tapés ne vont nulle part, et l'on ne passe pas sans enchère.
    assert not page.locator('.le-pave').is_visible()
    taper(page, 55)
    bouton(page, 'Passer au décompte').click(); message(page, 'Indique les preneurs')
    jeton(page, 'bc-preneurs', 'Camille et Hugo').click()
    page.locator('.le-bascule button', has_text='Décompte').click(); message(page, 'Indique le contrat')
    # La donne de la maquette : Camille et Hugo demandent 100, font 112, avec la belote.
    maquette = {'preneurs': 0, 'contrat': 100, 'points': 112, 'belote': 0}
    jeton(page, 'bc-contrat', '100').click()
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-feuille'])
    cap(page, 'e-coinche-01-enchere')
    bouton(page, 'Passer au décompte').click()
    assert page.locator('.le-rappel').inner_text() == 'Camille et Hugo ont demandé 100 (pas de coinche)'
    assert page.locator('.le-champ-valeur').inner_text() == '·', 'les chiffres tapés au premier temps ne comptent pas'
    belote_decompte(page, maquette)
    assert page.locator('.le-champ-precision').inner_text() == 'Défense : 50'
    assert page.locator('.le-resultat-titre').inner_text() == 'Contrat réussi : 230 pour Camille et Hugo'
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['110 de points faits + 100 de contrat + 20 de belote', 'Inès et Yanis : 50']
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-pave', '.le-resultat'])
    cap(page, 'e-coinche-02-decompte')
    valider(page)
    attendu = coinche_points(maquette); assert attendu == [230, 50] and totaux(page) == attendu
    donnes = [
        {'preneurs': 1, 'contrat': 110, 'points': 140},                              # 250 et 20
        {'preneurs': 0, 'contrat': 90, 'coinche': 1, 'points': 70},                   # coinché, chuté : 500 à la défense
        {'preneurs': 1, 'contrat': 80, 'points': 85, 'belote': 0},                    # 85 arrondi à 90
        {'preneurs': 0, 'contrat': 130, 'points': 120},                               # chute simple : 290
    ]
    libelles = ['100, Camille et Hugo', '110, Inès et Yanis', '90 coinché, Camille et Hugo, chuté', '80, Inès et Yanis', '130, Camille et Hugo, chuté']
    for i, d in enumerate(donnes):
        assert page.locator('.le-titre').inner_text() == f'Donne {i + 2}'
        assert page.locator('.le-feuille-rang .le-court').all_inner_texts() == list(reversed(libelles[:i + 1]))
        coinche_enchere(page, d); belote_decompte(page, d)
        pts = coinche_points(d)
        valider(page)
        attendu = [attendu[0] + pts[0], attendu[1] + pts[1]]
        if i == len(donnes) - 1:
            # 1260 pour Inès et Yanis : le seuil est passé, la fenêtre s'ouvre ; on choisit de continuer.
            assert 'Inès et Yanis : 1260 points' in page.locator('.fenetre').inner_text()
            confirmer(page, 'Continuer')
        page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Donne {i + 3}'")
        assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [230 + 20 + 0 + 90 + 0, 50 + 250 + 500 + 170 + 290], attendu
    assert page.locator('.le-tuile.en-tete .le-qui .ell').inner_text() == 'Inès et Yanis'
    nav.close()

def coinche_suite(p):
    """Seconde partie de coinche : feuille de marque, retour sur une donne, reprise, capot, surcoinche, fin, correction."""
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'coinche', QUATRE, '.jeu-coinche', avant=lambda: (page.locator('.option-jeu .segments button', has_text='Coinche').click(), page.locator('.option-jeu .segments button', has_text='2000').click()))
    police(page, 'Alfa Slab One'); insets(page)
    donnes = [
        {'preneurs': 0, 'contrat': 100, 'points': 112, 'belote': 0},
        {'preneurs': 1, 'contrat': 110, 'points': 140},
        {'preneurs': 0, 'contrat': 90, 'coinche': 1, 'points': 70},
        {'preneurs': 0, 'contrat': 'capot', 'capot': True},
        {'preneurs': 1, 'contrat': 120, 'coinche': 2, 'points': 100, 'belote': 0},
    ]
    attendu = [0, 0]
    for i, d in enumerate(donnes):
        coinche_enchere(page, d); belote_decompte(page, d)
        pts = coinche_points(d)
        if i == 3:
            assert page.locator('.le-champ.eteint').count() == 1 and page.locator('.le-rappel').inner_text() == 'Camille et Hugo ont demandé le capot (pas de coinche)'
            assert page.locator('.le-resultat-titre').inner_text() == 'Contrat réussi : 500 pour Camille et Hugo'
        if i == 4:
            assert page.locator('.le-resultat-titre').inner_text() == 'Contrat chuté : 1140 pour Camille et Hugo'
            cap(page, 'e-coinche-03-surcoinche')
        valider(page)
        attendu = [attendu[0] + pts[0], attendu[1] + pts[1]]
        page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Donne {i + 2}'")
        assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [230 + 20 + 0 + 500 + 1140, 50 + 250 + 500 + 0 + 0], attendu
    assert page.locator('.le-tuile.en-tete .le-qui .ell').inner_text() == 'Camille et Hugo'
    # La feuille de marque : la donne la plus récente en haut ; un toucher y revient.
    assert page.locator('.le-feuille-rang .le-court').first.inner_text() == '120 surcoinché, Inès et Yanis, chuté'
    assert page.locator('.le-feuille-rangs .le-feuille-rang').nth(3).locator('.le-col').all_inner_texts() == ['20', '250']
    cap(page, 'e-coinche-04-feuille')
    bouton(page, 'Revoir la donne 2').click()
    assert page.locator('.le-titre').inner_text() == 'Donne 2' and page.locator('.le-champ-valeur').inner_text() == '140'
    taper(page, 85)  # 85 points pour un contrat de 110 : chuté, 270 à la défense
    assert page.locator('.le-resultat-titre').inner_text() == 'Contrat chuté : 270 pour Camille et Hugo'
    assert totaux(page) == [attendu[0] - 20 + 270, attendu[1] - 250]
    taper(page, 140); page.keyboard.press('Backspace'); page.keyboard.press('Backspace'); page.keyboard.press('Backspace')
    assert page.locator('.le-champ-valeur').inner_text() == '·'
    taper(page, 140)
    bouton(page, 'Revenir à la donne 6').click()
    assert totaux(page) == attendu and page.locator('.le-titre').inner_text() == 'Donne 6'
    # Reprise après rechargement, au milieu d'une enchère.
    jeton(page, 'bc-preneurs', 'Inès et Yanis').click(); jeton(page, 'bc-contrat', '160').click()
    recharger(page, 'coinche', '.jeu-coinche'); insets(page)
    assert page.locator('.le-titre').inner_text() == 'Donne 6' and totaux(page) == attendu
    assert page.locator('.le-bascule button[aria-pressed="true"]').text_content() == '2Décompte', 'l’enchère est complète : on reprend au décompte'
    assert page.locator('.le-rappel').inner_text() == 'Inès et Yanis ont demandé 160 (pas de coinche)'
    taper(page, 162)
    valider(page)
    pts = coinche_points({'preneurs': 1, 'contrat': 160, 'points': 162}); assert pts == [0, 320]
    attendu = [attendu[0], attendu[1] + 320]
    # Terminer avant 2000 : fenêtre, puis la salle en liesse.
    bouton(page, 'Terminer').click()
    texte = page.locator('.fenetre').inner_text()
    assert '6 donnes jouées' in texte and 'Les 2000 points ne sont pas atteints' in texte and 'incomplète' not in texte, texte
    confirmer(page, 'Terminer')
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu and fin['detail']['jeu'] == 'coinche' and fin['detail']['seuil'] == 2000, fin
    cap(page, 'e-coinche-05-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-court').all_inner_texts()[3] == '4\nCapot, Camille et Hugo'
    cap(page, 'e-coinche-06-detail')
    # Correction : la donne 6 était coinchée.
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-coinche')
    assert page.locator('.le-titre').inner_text() == 'Donne 6'
    page.locator('.le-bascule button', has_text='Enchère').click()
    jeton(page, 'bc-coinche', 'Coinché').click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [attendu[0], attendu[1] - 320 + 640], fin
    nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'coinche', QUATRE, '.jeu-coinche', avant=lambda: page.locator('.option-jeu .segments button', has_text='Coinche').click()); police(page, 'Alfa Slab One')
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.bc-coinche'])
    cap(page, 'e-coinche-07-petit-enchere')
    coinche_enchere(page, {'preneurs': 0, 'contrat': 100}); taper(page, 112)
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.le-pave', '.le-champ'])
    cap(page, 'e-coinche-08-petit-decompte')
    nav.close()

def coinche_tout(p):
    coinche(p); coinche_suite(p)

# --- Bridge ---

COULEURS = {'T': 'Trèfle', 'K': 'Carreau', 'C': 'Cœur', 'P': 'Pique', 'SA': 'Sans-atout'}
CAMPS = ['Nord-Sud', 'Est-Ouest']

def bridge_points(d):
    """Recalcul à part (marque du duplicate) : { niveau, couleur, contre: 0 | 1 | 2, vul, ecart } → (réussi, points)."""
    n, c, x, vul, e = d['niveau'], d['couleur'], d.get('contre', 0), d.get('vul', False), d.get('ecart', 0)
    if e < 0:
        k = -e
        if x == 0: return False, k * (100 if vul else 50)
        base = sum((200 if i == 0 else 300) if vul else (100 if i == 0 else 200 if i < 3 else 300) for i in range(k))
        return False, base * x
    levee = 20 if c in 'TK' else 30
    demandees = (levee * n + (10 if c == 'SA' else 0)) * (1, 2, 4)[x]
    total = demandees + (300 if not vul else 500 if demandees >= 100 else 0)
    if demandees < 100: total = demandees + 50
    if n == 6: total += 750 if vul else 500
    if n == 7: total += 1500 if vul else 1000
    total += (0, 50, 100)[x]
    total += e * (levee if x == 0 else (200 if vul else 100) * x)
    return True, total

def bridge_saisir(page, d):
    jeton(page, 'br-declarant', CAMPS[d['declarant']]).click()
    jeton(page, 'br-vulnerable', 'Oui' if d.get('vul') else 'Non').click()
    bouton(page, f"Niveau {d['niveau']}").click(); bouton(page, COULEURS[d['couleur']]).click()
    page.locator('.br-contre .le-jeton').nth(d.get('contre', 0)).click()
    for _ in range(abs(d.get('ecart', 0))): bouton(page, 'Une levée de plus' if d['ecart'] > 0 else 'Une levée de moins').click()

def bridge(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    ouvrir_jeu(page, 'bridge'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE)
    assert page.locator('.option-jeu').count() == 0
    page.get_by_role('switch').click(); bouton(page, 'Commencer la partie').click(); message(page, 'deux équipes de deux'); page.get_by_role('switch').click()
    bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-bridge')
    police(page, 'Playfair Display'); insets(page)
    assert page.locator('.le-etiquette').all_inner_texts() == ['NORD-SUD', 'EST-OUEST'] and page.locator('.le-sous').inner_text() == '0 donne jouée'
    valider(page); message(page, 'camp du déclarant')
    bouton(page, 'Une levée de plus').click(); message(page, 'Choisis d’abord le niveau')
    # La donne de la maquette : Nord-Sud, vulnérable, 4 piques et une de mieux.
    maquette = {'declarant': 0, 'vul': True, 'niveau': 4, 'couleur': 'P', 'ecart': 1}
    jeton(page, 'br-declarant', 'Nord-Sud').click()
    valider(page); message(page, 'Indique le contrat')
    bridge_saisir(page, maquette)
    assert page.locator('.br-niveaux .le-note').inner_text() == '4 piques'
    assert page.locator('.br-nb').inner_text() == '11 levées' and page.locator('.br-issue').inner_text() == 'une de mieux'
    assert page.locator('.le-resultat-titre').inner_text() == '650 points pour Nord-Sud'
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['150 de levées (4 piques et une de mieux) + 500 de manche vulnérable']
    assert bridge_points(maquette) == (True, 650)
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-feuille', '.le-resultat'])
    cap(page, 'e-bridge-01-maquette')
    # Bornes des levées : 13 au plus ; changer de niveau garde l'écart tant qu'il reste possible.
    for _ in range(4): bouton(page, 'Une levée de plus').click()
    assert page.locator('.br-nb').inner_text() == '13 levées' and page.locator('.br-issue').inner_text() == '3 de mieux'
    bouton(page, 'Niveau 6').click()
    assert page.locator('.br-nb').inner_text() == '13 levées' and page.locator('.br-issue').inner_text() == 'une de mieux'
    bouton(page, 'Niveau 4').click()
    assert page.locator('.br-nb').inner_text() == '11 levées'
    valider(page)
    attendu = [650, 0]; assert totaux(page) == attendu
    donnes = [
        {'declarant': 1, 'niveau': 3, 'couleur': 'SA'},                                       # 400 à Est-Ouest
        {'declarant': 0, 'niveau': 2, 'couleur': 'C', 'ecart': -1},                            # chute de 1 : 50 à Est-Ouest
        {'declarant': 0, 'vul': True, 'niveau': 4, 'couleur': 'P'},                            # 620
        {'declarant': 1, 'niveau': 4, 'couleur': 'C', 'contre': 1, 'ecart': -3},               # contré, chute de 3 : 500 à Nord-Sud
        {'declarant': 1, 'vul': True, 'niveau': 6, 'couleur': 'SA'},                           # petit chelem vulnérable : 1440
        {'declarant': 0, 'niveau': 2, 'couleur': 'T', 'contre': 2, 'ecart': 1},                # surcontré et une de mieux : 760
        {'declarant': 0, 'vul': True, 'niveau': 7, 'couleur': 'K', 'ecart': -2},               # chute de 2 vulnérable : 200
    ]
    for i, d in enumerate(donnes):
        assert page.locator('.le-titre').inner_text() == f'Donne {i + 2}'
        bridge_saisir(page, d)
        reussi, pts = bridge_points(d)
        camp = d['declarant'] if reussi else 1 - d['declarant']
        titre = page.locator('.le-resultat-titre').inner_text()
        assert titre == f'{pts} points pour {CAMPS[camp]}', (titre, pts)
        if i == 4: cap(page, 'e-bridge-02-chelem')
        valider(page)
        attendu[camp] += pts
        page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Donne {i + 3}'")
        assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [650 + 620 + 500 + 760, 400 + 50 + 1440 + 200], attendu
    assert page.locator('.le-sous').inner_text() == '8 donnes jouées'
    assert page.locator('.le-feuille-rang .le-court').all_inner_texts()[:3] == ['N-S : 7 carreaux chute de 2, vulnérable', 'N-S : 2 trèfles surcontré une de mieux', 'E-O : 6 SA juste fait, vulnérable']
    sans_defilement(page)
    cap(page, 'e-bridge-03-feuille')
    # Retour sur la donne 3 par la feuille, reprise après rechargement, fin.
    bouton(page, 'Revoir la donne 3').click()
    assert page.locator('.le-titre').inner_text() == 'Donne 3' and page.locator('.br-issue').inner_text() == 'chute de 1'
    bouton(page, 'Revenir à la donne 9').click()
    jeton(page, 'br-declarant', 'Est-Ouest').click()
    recharger(page, 'bridge', '.jeu-bridge'); insets(page)
    assert page.locator('.le-titre').inner_text() == 'Donne 9' and totaux(page) == attendu
    bouton(page, 'Terminer').click()
    texte = page.locator('.fenetre').inner_text()
    assert '8 donnes jouées' in texte and 'La donne 9, incomplète, ne sera pas comptée' in texte and 'atteints' not in texte, texte
    confirmer(page, 'Terminer')
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu and len(fin['detail']['donnes']) == 8 and fin['vainqueurs'] == [fin['participants'][0]], fin
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 8 and [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == attendu
    cap(page, 'e-bridge-04-detail')
    # Correction : la donne 8 n'était pas vulnérable (chute de 2 : 100 au lieu de 200).
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-bridge')
    assert page.locator('.le-titre').inner_text() == 'Donne 8'
    jeton(page, 'br-vulnerable', 'Non').click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == [attendu[0], attendu[1] - 100]
    nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    nouvelle_partie(page, 'bridge', QUATRE, '.jeu-bridge'); police(page, 'Playfair Display')
    bridge_saisir(page, maquette)
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.br-couleurs', '.le-donne'])
    cap(page, 'e-bridge-05-petit')
    nav.close()

# --- Tarot ---

A_FAIRE = [56, 51, 41, 36]
FOIS = {'Prise': 1, 'Garde': 2, 'Garde sans': 4, 'Garde contre': 6}

def tarot_points(d, table_):
    """Recalcul à part : { preneur, contrat, bouts, points, petit: 'Preneur' | 'Défense', poignee: 0..3, chelem, appele } → points de chacun."""
    pts = d['points']
    faits = -(-pts // 1) if pts >= A_FAIRE[d['bouts']] else pts // 1
    ecart = int(faits) - A_FAIRE[d['bouts']]
    sens = 1 if ecart >= 0 else -1
    v = sens * (25 + abs(ecart)) * FOIS[d['contrat']]
    v += {'Preneur': 10, 'Défense': -10}.get(d.get('petit'), 0) * FOIS[d['contrat']]
    v += sens * (0, 20, 30, 40)[d.get('poignee', 0)]
    v += {'Annoncé, réussi': 400, 'Réussi': 200, 'Annoncé, manqué': -200, 'De la défense': -200}.get(d.get('chelem'), 0)
    res = {}
    appele = d.get('appele') if d.get('appele') not in (None, 'Seul') else None
    for nom in table_:
        if nom == d['preneur']: res[nom] = v * (len(table_) - 1 - (2 if appele else 0))
        elif nom == appele: res[nom] = v
        else: res[nom] = -v
    assert sum(res.values()) == 0
    return v, res

def tarot_saisir(page, d, table_):
    jeton(page, 'ta-preneur', d['preneur']).click()
    if len(table_) == 5: jeton(page, 'ta-appele', d['appele']).click()
    jeton(page, 'ta-contrat', d['contrat']).click() if d['contrat'] not in ('Garde',) else page.locator('.ta-contrat .le-jeton').nth(1).click()
    bouton(page, 'Passer au décompte').click()
    bouton(page, f"{d['bouts']} bout{'s' if d['bouts'] > 1 else ''}").click()
    taper(page, int(d['points']))
    if d['points'] % 1: bouton(page, 'Un demi-point de plus').click()
    for i, (cle, etats) in enumerate([('petit', [None, 'Preneur', 'Défense']), ('poignee', [0, 1, 2, 3]), ('chelem', [None, 'Annoncé, réussi', 'Réussi', 'Annoncé, manqué', 'De la défense'])]):
        for _ in range(etats.index(d.get(cle, etats[0]))): page.locator('.ta-prime').nth(i).click()

def signe(n):
    return f"{'+' if n >= 0 else '−'}{abs(n)}"

def tarot(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    quatre = ['Camille', 'Hugo', 'Inès', 'Yanis']
    # À deux joueurs, la partie ne se lance pas.
    ouvrir_jeu(page, 'tarot'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, quatre[:2]); bouton(page, 'Commencer la partie').click(); message(page, 'de 3 à 5 joueurs')
    table(page, quatre); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-tarot')
    police(page, 'Almendra'); insets(page)
    assert totaux(page) == [0, 0, 0, 0] and page.locator('.le-total').first.inner_text() == '0'
    bouton(page, 'Passer au décompte').click(); message(page, 'Indique le preneur')
    jeton(page, 'ta-preneur', 'Camille').click()
    bouton(page, 'Passer au décompte').click(); message(page, 'Indique le contrat')
    jeton(page, 'ta-preneur', 'Camille').click()
    # Les trois donnes de la feuille de marque de la maquette.
    donnes = [
        {'preneur': 'Camille', 'contrat': 'Prise', 'bouts': 0, 'points': 60},
        {'preneur': 'Hugo', 'contrat': 'Garde', 'bouts': 2, 'points': 35},
        {'preneur': 'Inès', 'contrat': 'Garde sans', 'bouts': 3, 'points': 46},
    ]
    attendu = {nom: 0 for nom in quatre}
    for i, d in enumerate(donnes):
        tarot_saisir(page, d, quatre)
        v, pts = tarot_points(d, quatre)
        assert page.locator('.le-champ-precision').inner_text() == f"{A_FAIRE[d['bouts']]} à faire"
        titre = page.locator('.le-resultat-titre').inner_text()
        assert titre.endswith(f"{abs(v)} points" + (' pour la défense' if v < 0 else '')), (titre, v)
        valider(page)
        for nom in quatre: attendu[nom] += pts[nom]
        page.wait_for_function(f"document.querySelector('.le-titre').textContent === 'Donne {i + 2}'")
        assert totaux(page) == [attendu[nom] for nom in quatre], (totaux(page), attendu)
    assert [attendu[nom] for nom in quatre] == [87 + 62 - 140, -29 - 186 - 140, -29 + 62 + 420, -29 + 62 - 140]
    assert page.locator('.le-feuille-rang .le-court').all_inner_texts() == ['Garde sans d’Inès', 'Garde de Hugo, chute', 'Prise de Camille']
    assert page.locator('.le-feuille-rangs .le-feuille-rang').first.locator('.le-col').all_inner_texts() == ['−140', '−140', '+420', '−140']
    assert page.locator('.le-tuile.en-tete .le-qui .ell').inner_text() == 'Inès' and page.locator('.le-sous').inner_text() == '3 donnes jouées'
    # La donne de la maquette : Yanis prend une garde, 2 bouts, 49 points, petit au bout, poignée simple.
    jeton(page, 'ta-preneur', 'Yanis').click(); page.locator('.ta-contrat .le-jeton').nth(1).click()
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-feuille'])
    cap(page, 'e-tarot-01-contrat')
    maquette = {'preneur': 'Yanis', 'contrat': 'Garde', 'bouts': 2, 'points': 49, 'petit': 'Preneur', 'poignee': 1}
    tarot_saisir(page, maquette, quatre)
    assert page.locator('.le-rappel').inner_text() == 'Yanis prend une garde (points × 2)'
    assert page.locator('.ta-prime-valeur').all_inner_texts() == ['Preneur', 'Simple (10)', 'Non']
    assert page.locator('.le-resultat-titre').inner_text() == 'Garde réussie de 8 : 106 points'
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['(25 + 8 + 10 de petit au bout) × 2 + 20 de poignée', 'Yanis +318, les trois autres −106 chacun']
    assert bouton(page, 'Un demi-point de plus').count() == 0, 'pas de demi-point à quatre'
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-pave', '.le-resultat'])
    cap(page, 'e-tarot-02-decompte')
    # Le chelem tourne : annoncé et réussi, réussi, annoncé et manqué, de la défense, puis non.
    vus = []
    for _ in range(5):
        page.locator('.ta-prime').nth(2).click(); vus.append(page.locator('.ta-prime-valeur').nth(2).inner_text())
    assert vus == ['Annoncé, réussi', 'Réussi', 'Annoncé, manqué', 'De la défense', 'Non'], vus
    taper(page, 9); message(page, 'Pas plus de 91'); assert page.locator('.le-champ-valeur').inner_text() == '49'  # 499 : refusé
    # Reprise après rechargement, au décompte.
    recharger(page, 'tarot', '.jeu-tarot'); insets(page)
    assert page.locator('.le-titre').inner_text() == 'Donne 4' and page.locator('.le-champ-valeur').inner_text() == '49'
    assert page.locator('.le-bascule button[aria-pressed="true"]').text_content() == '2Décompte'
    valider(page)
    v, pts = tarot_points(maquette, quatre); assert v == 106
    for nom in quatre: attendu[nom] += pts[nom]
    assert totaux(page) == [attendu[nom] for nom in quatre]
    # Retour sur la donne 2 : la garde de Hugo devient une garde contre.
    bouton(page, 'Revoir la donne 2').click()
    assert page.locator('.le-titre').inner_text() == 'Donne 2'
    page.locator('.le-bascule button', has_text='Contrat').click(); jeton(page, 'ta-contrat', 'Garde contre').click()
    assert totaux(page)[1] == attendu['Hugo'] + 186 - 558
    page.locator('.ta-contrat .le-jeton').nth(1).click()
    bouton(page, 'Revenir à la donne 5').click()
    assert totaux(page) == [attendu[nom] for nom in quatre]
    bouton(page, 'Terminer').click()
    assert '4 donnes jouées.' == page.locator('.fenetre p').inner_text(), page.locator('.fenetre').inner_text()
    confirmer(page, 'Terminer')
    fete_puis_fin(page, 'lanternes')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [attendu[nom] for nom in quatre] and sum(fin['scores'].values()) == 0, fin
    assert fin['vainqueurs'] == [fin['participants'][2]], 'Inès gagne'
    cap(page, 'e-tarot-03-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.fs-total').all_inner_texts() == [signe(attendu[nom]) for nom in quatre]
    cap(page, 'e-tarot-04-detail')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-tarot')
    page.locator('.ta-prime').nth(1).click()  # la poignée simple devient double : 10 points de plus par défenseur
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == [attendu['Camille'] - 10, attendu['Hugo'] - 10, attendu['Inès'] - 10, attendu['Yanis'] + 30]
    # À cinq : joueur appelé ou preneur seul, demi-point.
    accueil(page)
    cinq = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Lou']
    nouvelle_partie(page, 'tarot', cinq, '.jeu-tarot'); insets(page)
    jeton(page, 'ta-preneur', 'Yanis').click(); page.locator('.ta-contrat .le-jeton').nth(1).click()
    bouton(page, 'Passer au décompte').click(); message(page, 'joueur appelé')
    assert page.locator('.ta-appele .le-jeton', has_text='Yanis').is_disabled()
    sans_defilement(page)
    cap(page, 'e-tarot-05-cinq-contrat')
    d = {'preneur': 'Yanis', 'appele': 'Inès', 'contrat': 'Garde', 'bouts': 2, 'points': 40.5}
    tarot_saisir(page, d, cinq)
    assert page.locator('.le-rappel').inner_text() == 'Yanis prend une garde (points × 2), avec Inès'
    assert page.locator('.le-champ-valeur').inner_text() == '40 ½'
    assert page.locator('.le-resultat-titre').inner_text() == 'Garde chutée de 1 : 52 points pour la défense'
    assert page.locator('.le-resultat-lignes p').nth(1).inner_text() == 'Yanis −104, Inès −52, les trois autres +52 chacun'
    sans_defilement(page); tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-pave', '.le-resultat'])
    cap(page, 'e-tarot-06-cinq-decompte')
    v, pts = tarot_points(d, cinq); assert v == -52
    valider(page)
    assert totaux(page) == [pts[nom] for nom in cinq]
    seul = {'preneur': 'Lou', 'appele': 'Seul', 'contrat': 'Prise', 'bouts': 1, 'points': 51.5}
    tarot_saisir(page, seul, cinq)
    assert page.locator('.le-rappel').inner_text() == 'Lou prend une prise (points × 1), seul'
    assert page.locator('.le-resultat-lignes p').nth(1).inner_text() == 'Lou +104, les quatre autres −26 chacun'
    v2, pts2 = tarot_points(seul, cinq); assert v2 == 26
    valider(page)
    assert totaux(page) == [pts[nom] + pts2[nom] for nom in cinq]
    bouton(page, 'Terminer').click(); confirmer(page, 'Terminer'); fete_puis_fin(page, 'lanternes')
    assert sum(scores_fin(page)['scores'].values()) == 0
    # À trois, sur un petit écran.
    nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS)
    trois = ['Camille', 'Hugo', 'Inès']
    nouvelle_partie(page, 'tarot', trois, '.jeu-tarot'); police(page, 'Almendra')
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.ta-contrat'])
    cap(page, 'e-tarot-07-petit-contrat')
    d = {'preneur': 'Hugo', 'contrat': 'Garde contre', 'bouts': 3, 'points': 36}
    tarot_saisir(page, d, trois)
    assert page.locator('.le-resultat-lignes p').all_inner_texts() == ['(25 + 0) × 6', 'Hugo +300, les deux autres −150 chacun']
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.le-pave', '.le-champ'])
    cap(page, 'e-tarot-08-petit-decompte')
    valider(page)
    v, pts = tarot_points(d, trois)
    assert totaux(page) == [pts[nom] for nom in trois] == [-150, 300, -150]
    nav.close()

JEUX = {'tichu': tichu, 'belote': belote, 'coinche': coinche_tout, 'bridge': bridge, 'tarot': tarot}

if __name__ == '__main__':
    choix = sys.argv[1:] or list(JEUX)
    with sync_playwright() as p:
        for nom in choix: JEUX[nom](p); print('fait :', nom)
    print('ERREURS:', erreurs if erreurs else 'aucune')
    assert not erreurs
