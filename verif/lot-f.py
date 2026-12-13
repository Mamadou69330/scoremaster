# Vérification des écrans du lot F de l'étape 7 (Rummikub, Mille Bornes, Sushi Go!, Sushi Go Party!), jouée par
# Claude dans un navigateur à la taille d'un iPhone. Une partie complète par jeu, points recalculés à part dans ce
# fichier, reprise après rechargement, retour sur une manche passée, fin de partie, fête, détail, correction,
# tablée refusée, menu de Sushi Go Party!, petit écran.
# Avec un nom de jeu en argument, un seul : rummikub, mille-bornes, sushi-go, party.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys, pathlib, importlib.util
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

# Les gestes communs (lancer, tablée, messages, fin de partie) sont ceux du parcours du lot E.
_spec = importlib.util.spec_from_file_location('lot_e', pathlib.Path(__file__).with_name('lot-e.py'))
e = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(e)
lancer, cap, joueurs, ouvrir_jeu, table, nouvelle_partie, message, entier, bouton, tient, sans_defilement = e.lancer, e.cap, e.joueurs, e.ouvrir_jeu, e.table, e.nouvelle_partie, e.message, e.entier, e.bouton, e.tient, e.sans_defilement
insets, fete_puis_fin, scores_fin, police, recharger, valider, confirmer, accueil, erreurs = e.insets, e.fete_puis_fin, e.scores_fin, e.police, e.recharger, e.valider, e.confirmer, e.accueil, e.erreurs

QUATRE = ['Camille', 'Hugo', 'Inès', 'Yanis']
HUIT = QUATRE + ['Lou', 'Max', 'Zoé', 'Tom']

def totaux(page): return [entier(t) for t in page.locator('.le-total').all_inner_texts()]
def manche_ecrite(page): return [t.strip() for t in page.locator('.lf-manche').all_text_contents()]
def choisir(page, nom): page.locator('.lf-tuile', has_text=nom).click()
def choisi(page): return page.locator('.lf-tuile[aria-pressed="true"] .le-qui .ell').inner_text()
def titre(page): return page.locator('.le-titre').inner_text()
def resultat(page): return page.locator('.le-resultat-titre').inner_text()
def lignes(page): return page.locator('.le-resultat-lignes p').all_inner_texts()
def signe(n): return f'+{n}' if n >= 0 else f'−{-n}'
def attendre_titre(page, texte): page.wait_for_function(f"document.querySelector('.le-titre').textContent === '{texte}'")
def abandonner(page):
    bouton(page, 'Menu du jeu').click(); bouton(page, 'Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click(); message(page, 'Partie abandonnée')

# --- Rummikub ---

def rk_points(gagnant, tuiles, noms):
    """Recalcul à part. tuiles : { joueur: [valeurs, 'J' pour un joker] } ; gagnant : un joueur, ou None (pioche vide)."""
    sommes = {n: 0 if n == gagnant else sum(30 if t == 'J' else t for t in tuiles.get(n, [])) for n in noms}
    if gagnant: return [sum(sommes.values()) if n == gagnant else -sommes[n] for n in noms]
    mini = min(sommes.values()); gagnants = [n for n in noms if sommes[n] == mini]
    pot = sum(sommes[n] - mini for n in noms)
    return [pot // len(gagnants) if n in gagnants else -(sommes[n] - mini) for n in noms]

def rk_saisir(page, gagnant, tuiles):
    page.locator('.rk-gagnant .le-jeton', has_text=gagnant or 'Personne').click()
    for nom, liste in tuiles.items():
        choisir(page, nom)
        for t in liste: page.locator('.rk-tuile').nth(13 if t == 'J' else t - 1).click()

def rummikub(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE + ['Lou'])
    # À cinq : la partie ne se lance pas.
    ouvrir_jeu(page, 'rummikub'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE + ['Lou']); bouton(page, 'Commencer la partie').click(); message(page, '4')
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-rummikub')
    police(page, 'Alfa Slab One'); insets(page)
    assert titre(page) == 'Manche 1' and page.locator('.le-sous').inner_text() == '0 manche jouée'
    assert choisi(page) == 'Camille' and page.locator('.rk-tuile').count() == 14
    cap(page, 'f-rummikub-01-vide')
    valider(page, 'manche'); message(page, 'Indique qui a posé')
    bouton(page, 'Terminer', ).click(); message(page, 'Aucune manche jouée')
    manches = [
        ('Camille', {'Hugo': [10, 9], 'Inès': [5], 'Yanis': [13, 1]}),
        (None, {'Camille': [5], 'Hugo': [12, 'J'], 'Inès': [5], 'Yanis': [13, 7]}),
    ]
    attendu = [0, 0, 0, 0]
    for i, (gagnant, tuiles) in enumerate(manches):
        rk_saisir(page, gagnant, tuiles)
        pts = rk_points(gagnant, tuiles, QUATRE)
        assert manche_ecrite(page) == [signe(v) for v in pts], (manche_ecrite(page), pts)
        assert totaux(page) == attendu, 'la manche en cours ne compte pas avant sa validation'
        valider(page, 'manche'); attendre_titre(page, f'Manche {i + 2}')
        attendu = [a + b for a, b in zip(attendu, pts)]
        assert totaux(page) == attendu, (totaux(page), attendu)
    assert attendu == [38 + 26, -19 - 37, -5 + 26, -14 - 15]
    assert page.locator('.le-sous').inner_text() == '2 manches jouées'
    # La manche de la maquette : Yanis pose tout ; 37, 16 et 8 points restent chez les autres.
    page.locator('.rk-gagnant .le-jeton', has_text='Yanis').click()
    assert choisi(page) == 'Camille'
    assert 'Touche les tuiles restées chez Camille' in resultat(page)
    choisir(page, 'Yanis'); page.locator('.rk-tuile').nth(4).click(); message(page, 'Yanis a posé toutes ses tuiles')
    assert page.locator('.rk-pose').inner_text() == 'A posé toutes ses tuiles'
    rk_saisir(page, 'Camille', {})  # on se trompe de gagnant, puis on revient à Yanis
    page.locator('.rk-gagnant .le-jeton', has_text='Yanis').click()
    for nom, liste in {'Hugo': [10, 6], 'Inès': [8], 'Camille': [11, 9, 13, 4]}.items():
        choisir(page, nom)
        for t in liste: page.locator('.rk-tuile').nth(t - 1).click()
    assert page.locator('.rk-petite').all_inner_texts() == ['11', '9', '13', '4'] and page.locator('.rk-somme').inner_text() == '37 points'
    assert page.locator('.rk-tuile .lf-compte:visible').all_inner_texts() == ['×1'] * 4
    assert resultat(page) == 'Yanis gagne la manche : +61' and lignes(page) == ['Camille −37, Hugo −16, Inès −8', 'Le gagnant marque le total des tuiles restées chez les autres']
    assert manche_ecrite(page) == ['−37', '−16', '−8', '+61']
    tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu', '.rk-tuiles']); sans_defilement(page)
    cap(page, 'f-rummikub-02-maquette')
    # Limites du jeu : huit tuiles d'une valeur, deux jokers ; retirer et vider.
    choisir(page, 'Hugo')
    for _ in range(3): page.locator('.rk-tuile').nth(13).click()
    message(page, 'que 2 jokers')
    for _ in range(8): page.locator('.rk-tuile').nth(1).click()
    page.locator('.rk-tuile').nth(1).click(); message(page, 'que 8 tuiles 2')
    assert page.locator('.rk-somme').inner_text() == f'{16 + 60 + 16} points'
    assert page.evaluate("(() => { const r = document.querySelector('.rk-rangee'); return r.scrollWidth > r.clientWidth && r.scrollLeft > 0; })()"), 'le chevalet plein défile jusqu’à la dernière tuile'
    tient(page, 390, 844, ['.rk-chevalet', '.barre-action .bouton-plein'])
    bouton(page, 'Retirer la dernière tuile').click(); assert page.locator('.rk-somme').inner_text() == '90 points'
    bouton(page, 'Vider le chevalet').click(); assert page.locator('.rk-somme').inner_text() == '0 points'
    bouton(page, 'Vider le chevalet').click(); message(page, 'déjà vide')
    valider(page, 'manche'); message(page, 'chez Hugo')
    for t in [10, 6]: page.locator('.rk-tuile').nth(t - 1).click()
    # Reprise après rechargement : la manche en cours revient telle quelle.
    recharger(page, 'rummikub', '.jeu-rummikub'); insets(page)
    assert titre(page) == 'Manche 3' and totaux(page) == attendu and resultat(page) == 'Yanis gagne la manche : +61'
    # Retour sur une manche passée : la corriger change les totaux.
    bouton(page, 'Manche précédente').click(); bouton(page, 'Manche précédente').click()
    assert titre(page) == 'Manche 1' and bouton(page, 'Revenir à la manche 3').count() == 1
    choisir(page, 'Inès'); page.locator('.rk-tuile').nth(0).click()  # Inès : 5 + 1
    assert totaux(page) == [attendu[0] + 1, attendu[1], attendu[2] - 1, attendu[3]]
    bouton(page, 'Retirer la dernière tuile').click()
    bouton(page, 'Revenir à la manche 3').click(); assert titre(page) == 'Manche 3' and totaux(page) == attendu
    valider(page, 'manche'); attendre_titre(page, 'Manche 4')
    attendu = [a + b for a, b in zip(attendu, [-37, -16, -8, 61])]
    assert totaux(page) == attendu == [27, -72, 13, 32]
    assert page.locator('.lf-tuile.meneur .le-qui .ell').inner_text() == 'Yanis'
    # Terminer : la manche 4, entamée, n'est pas comptée.
    page.locator('.rk-gagnant .le-jeton', has_text='Hugo').click()
    bouton(page, 'Terminer').click()
    texte = page.locator('.fenetre').inner_text()
    assert '3 manches jouées' in texte and 'La manche 4, incomplète, ne sera pas comptée' in texte, texte
    confirmer(page, 'Annuler'); bouton(page, 'Terminer').click(); confirmer(page, 'Terminer')
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['etat'] == 'terminee' and fin['module'] == 'rummikub' and len(fin['detail']['donnes']) == 3
    assert list(fin['scores'].values()) == attendu and fin['vainqueurs'] == [fin['participants'][3]], fin
    cap(page, 'f-rummikub-03-fin')
    # Détail, puis correction : Inès avait un 9 et non un 8 à la manche 3.
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 3
    assert [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == attendu
    assert 'Pioche vide, Camille et Inès' in page.locator('.le-detail-court').nth(1).inner_text()
    cap(page, 'f-rummikub-04-detail')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-rummikub')
    assert titre(page) == 'Manche 3' and bouton(page, 'Terminer').count() == 0
    choisir(page, 'Inès'); bouton(page, 'Vider le chevalet').click(); page.locator('.rk-tuile').nth(8).click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == [27, -72, 12, 33]
    # Petit écran, à deux : l'écran défile si besoin, la barre reste en bas.
    accueil(page); page.set_viewport_size({'width': 375, 'height': 667})
    nouvelle_partie(page, 'rummikub', ['Camille', 'Hugo'], '.jeu-rummikub')
    rk_saisir(page, 'Hugo', {'Camille': [13, 'J']})
    assert resultat(page) == 'Hugo gagne la manche : +43'
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete'])
    cap(page, 'f-rummikub-05-petit')
    nav.close()

# --- Mille Bornes ---

BOTTES = ['As du volant', 'Increvable', 'Citerne', 'Prioritaire']
PRIMES = {'Voyage terminé': 400, 'Allonge': 200, 'Sans les 200': 300, 'Capot': 500, 'Couronnement': 300}

def mb_bornes(camp): return camp.get('bornes', sum(camp.get('cartes', [])))

def mb_points(camp, capots=1):
    """Recalcul à part. camp : { cartes: [km…] ou bornes, bottes: { nom: 'posee' | 'coup' }, primes: [noms] } ; capots : adversaires restés sans borne."""
    bottes = camp.get('bottes', {})
    pts = camp.get('bornes', sum(camp.get('cartes', []))) + 100 * len(bottes) + 300 * sum(1 for x in bottes.values() if x == 'coup') + (300 if len(bottes) == 4 else 0)
    return pts + sum(PRIMES[p] * (max(1, capots) if p == 'Capot' else 1) for p in camp.get('primes', []))

def mb_saisir(page, nom, camp):
    choisir(page, nom)
    if 'bornes' in camp: bouton(page, {700: '700 bornes : voyage court', 1000: '1000 bornes : voyage complet'}[camp['bornes']]).click()
    for km in camp.get('cartes', []): page.locator('.mb-carte', has_text=str(km)).first.click()
    for botte, etat in camp.get('bottes', {}).items():
        for _ in range(2 if etat == 'coup' else 1): page.locator('.mb-botte', has_text=botte).click()
    for prime in camp.get('primes', []): page.locator('.mb-prime', has_text=prime).click()

def mb_manche(page, camps, noms):
    for nom, camp in camps.items(): mb_saisir(page, nom, camp)
    return [mb_points(camps.get(n, {}), sum(1 for a in noms if a != n and mb_bornes(camps.get(a, {})) == 0)) for n in noms]

def mille_bornes(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE + ['Lou'])
    TROIS = ['Camille', 'Hugo', 'Yanis']
    # À cinq sans équipes : la partie ne se lance pas.
    ouvrir_jeu(page, 'mille bornes'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE + ['Lou']); bouton(page, 'Commencer la partie').click(); message(page, 'Par équipes')
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-mille-bornes')
    police(page, 'Bricolage Grotesque'); insets(page)
    assert titre(page) == 'Manche 1' and page.locator('.le-sous').inner_text() == 'Partie en 5000 points' and choisi(page) == 'Camille'
    cap(page, 'f-mille-bornes-01-vide')
    valider(page, 'manche'); message(page, 'au moins un camp')
    bouton(page, 'Terminer').click(); message(page, 'Aucune manche jouée')
    # La manche de la maquette : Camille 475, Hugo 800 et la Citerne, Yanis 1000, un coup-fourré, une botte, voyage terminé.
    maquette = {
        'Camille': {'cartes': [100, 100, 100, 100, 75]},
        'Hugo': {'cartes': [200, 200, 100, 100, 100, 100], 'bottes': {'Citerne': 'posee'}},
        'Yanis': {'cartes': [100] * 6 + [200, 200], 'bottes': {'As du volant': 'coup', 'Increvable': 'posee'}, 'primes': ['Voyage terminé']},
    }
    pts = mb_manche(page, maquette, TROIS)
    assert pts == [475, 900, 1900] and manche_ecrite(page) == ['+475', '+900', '+1900'] and totaux(page) == [0, 0, 0]
    assert resultat(page) == 'Manche de Yanis : 1900 points' and lignes(page) == ['1000 de bornes + 500 de bottes + 400 de voyage terminé']
    assert page.locator('.mb-total').inner_text() == '1000'
    assert page.locator('.mb-carte .lf-compte:visible').all_inner_texts() == ['×6', '×2']
    assert page.locator('.mb-botte small').all_inner_texts() == ['coup-fourré', 'posée', 'chez Hugo', 'non']
    assert page.locator('.lf-manque').is_hidden()
    tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu']); sans_defilement(page)
    cap(page, 'f-mille-bornes-02-maquette')
    # Ce que l'écran refuse.
    page.locator('.mb-botte', has_text='Citerne').click(); message(page, '« Citerne » est chez Hugo')
    page.locator('.mb-carte', has_text='25').first.click(); message(page, '1000 bornes au plus')
    page.locator('.mb-prime', has_text='Sans les 200').click(); message(page, 'Des cartes de 200 bornes')
    page.locator('.mb-prime', has_text='Quatre bottes').click(); message(page, 'Automatique')
    choisir(page, 'Camille')
    page.locator('.mb-prime', has_text='Capot').click(); message(page, 'coche d’abord « Voyage terminé »')
    page.locator('.mb-prime', has_text='Voyage terminé').click(); message(page, 'Yanis a déjà terminé son voyage')
    choisir(page, 'Yanis'); page.locator('.mb-prime', has_text='Capot').click()
    assert 'Capot : Camille a posé des bornes' in page.locator('.lf-manque').inner_text()
    page.locator('.mb-prime', has_text='Capot').click(); choisir(page, 'Camille')
    choisir(page, 'Hugo'); page.locator('.mb-carte', has_text='200').first.click(); message(page, 'Deux cartes de 200')
    # Voyage terminé sans les bornes : la manche ne se valide pas, et l'écran dit pourquoi.
    choisir(page, 'Yanis'); page.locator('.mb-prime', has_text='Voyage terminé').click()
    choisir(page, 'Camille'); page.locator('.mb-prime', has_text='Voyage terminé').click()
    assert '1000 bornes' in page.locator('.lf-manque').inner_text()
    valider(page, 'manche'); message(page, 'Camille doit avoir 1000 bornes')
    page.locator('.mb-prime', has_text='Voyage terminé').click()
    choisir(page, 'Yanis'); page.locator('.mb-prime', has_text='Voyage terminé').click()
    valider(page, 'manche'); attendre_titre(page, 'Manche 2')
    attendu = pts
    assert totaux(page) == attendu and choisi(page) == 'Camille'
    # Manche 2 : deux capots (ni Camille ni Hugo n'ont de borne), sans les 200. Manche 3 : les quatre bottes en coup-fourré chez Hugo, couronnement de Camille.
    pts = mb_manche(page, {'Yanis': {'bornes': 1000, 'primes': ['Voyage terminé', 'Sans les 200', 'Capot']}}, TROIS)
    assert pts == [0, 0, 2700] and resultat(page) == 'Manche de Yanis : 2700 points', 'deux adversaires sans borne : deux capots'
    assert lignes(page) == ['1000 de bornes + 400 de voyage terminé + 300 sans les 200 + 1000 de capot, deux adversaires']
    # Reprise après rechargement.
    recharger(page, 'mille bornes', '.jeu-mille-bornes'); insets(page)
    assert titre(page) == 'Manche 2' and totaux(page) == attendu and manche_ecrite(page) == ['', '', '+2700']
    valider(page, 'manche'); attendre_titre(page, 'Manche 3')
    attendu = [a + b for a, b in zip(attendu, pts)]
    pts = mb_manche(page, {
        'Camille': {'bornes': 1000, 'primes': ['Voyage terminé', 'Couronnement']},
        'Hugo': {'cartes': [200, 200, 100, 100], 'bottes': {b: 'coup' for b in BOTTES}},
        'Yanis': {'cartes': [200, 200, 100, 100, 100, 100, 75, 50, 25]},
    }, TROIS)
    assert pts == [1700, 2500, 950]
    choisir(page, 'Hugo')
    assert lignes(page) == ['600 de bornes + 1900 de bottes, les quatre'] and page.locator('.mb-auto').get_attribute('aria-pressed') == 'true'
    cap(page, 'f-mille-bornes-03-bottes')
    # Retour sur la manche 1 : Hugo perd sa Citerne, puis la retrouve.
    bouton(page, 'Manche précédente').click(); bouton(page, 'Manche précédente').click(); assert titre(page) == 'Manche 1'
    choisir(page, 'Hugo'); page.locator('.mb-botte', has_text='Citerne').click(); page.locator('.mb-botte', has_text='Citerne').click()
    assert totaux(page) == [attendu[0], attendu[1] - 100, attendu[2]]
    page.locator('.mb-botte', has_text='Citerne').click(); assert totaux(page) == attendu
    bouton(page, 'Revenir à la manche 3').click()
    # Au seuil : l'app propose de terminer ; on continue, puis on termine à la manche suivante.
    valider(page, 'manche')
    attendu = [a + b for a, b in zip(attendu, pts)]
    assert attendu == [2175, 3400, 5550]
    texte = page.locator('.fenetre').inner_text(); assert 'Yanis : 5550 points' in texte and '5000 points' in texte, texte
    confirmer(page, 'Continuer'); assert titre(page) == 'Manche 4' and totaux(page) == attendu
    pts = mb_manche(page, {'Hugo': {'bornes': 700, 'primes': ['Voyage terminé', 'Allonge']}, 'Camille': {'bornes': 700}}, TROIS)
    assert pts == [700, 1300, 0]
    valider(page, 'manche'); confirmer(page, 'Terminer la partie')
    fete_puis_fin(page, 'vehicule')
    attendu = [a + b for a, b in zip(attendu, pts)]
    fin = scores_fin(page)
    assert fin['module'] == 'mille-bornes' and len(fin['detail']['donnes']) == 4 and list(fin['scores'].values()) == attendu == [2875, 4700, 5550], fin
    assert fin['vainqueurs'] == [fin['participants'][2]]
    cap(page, 'f-mille-bornes-04-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 4 and [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == attendu
    assert 'Voyage terminé par Yanis' in page.locator('.le-detail-court').nth(0).inner_text()
    cap(page, 'f-mille-bornes-05-detail')
    # Correction : à la manche 4, l'allonge allait à Camille.
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-mille-bornes')
    assert titre(page) == 'Manche 4'
    choisir(page, 'Hugo'); page.locator('.mb-prime', has_text='Allonge').click()
    choisir(page, 'Camille'); page.locator('.mb-prime', has_text='Allonge').click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == [3075, 4500, 5550]
    # Par équipes, à quatre : deux camps ; petit écran.
    accueil(page); page.set_viewport_size({'width': 375, 'height': 667})
    nouvelle_partie(page, 'mille bornes', ['Camille', 'Inès', 'Hugo', 'Yanis'], '.jeu-mille-bornes', avant=lambda: page.get_by_role('switch').click())
    assert page.locator('.le-qui .ell').all_inner_texts() == ['Camille et Hugo', 'Inès et Yanis']
    mb_saisir(page, 'Camille et Hugo', {'bornes': 1000, 'bottes': {'Prioritaire': 'posee'}, 'primes': ['Voyage terminé']})
    choisir(page, 'Inès et Yanis')
    assert page.locator('.mb-botte small').nth(3).inner_text() == 'chez Camille et Hugo'
    assert manche_ecrite(page) == ['+1500', '']
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete', '.mb-bottes'])
    cap(page, 'f-mille-bornes-06-equipes-petit')
    nav.close()

# --- Sushi Go! ---

CASES_SG = ['maki', 'tempura', 'sashimi', 'gyoza', 'omelette', 'saumon', 'calamar', 'flan', 'omelette3', 'saumon3', 'calamar3']  # chaque « × 3 » sous son sushi
SUSHIS = {'omelette': 1, 'saumon': 2, 'calamar': 3, 'omelette3': 3, 'saumon3': 6, 'calamar3': 9}

def sg_points(manche, noms):
    """Recalcul à part de Sushi Go! : makis partagés entre ex æquo, tempura par paire, sashimis par trio, gyoza, sushis."""
    pts = {}
    for n in noms:
        c = manche.get(n, {})
        pts[n] = sum(v * c.get(k, 0) for k, v in SUSHIS.items()) + (c.get('tempura', 0) // 2) * 5 + (c.get('sashimi', 0) // 3) * 10 + [0, 1, 3, 6, 10, 15][min(5, c.get('gyoza', 0))]
    makis = {n: manche.get(n, {}).get('maki', 0) for n in noms}
    niveaux = sorted({v for v in makis.values() if v > 0}, reverse=True)
    if niveaux:
        premiers = [n for n in noms if makis[n] == niveaux[0]]
        for n in premiers: pts[n] += 6 // len(premiers)
        if len(premiers) == 1 and len(niveaux) > 1:
            seconds = [n for n in noms if makis[n] == niveaux[1]]
            for n in seconds: pts[n] += 3 // len(seconds)
    return [pts[n] for n in noms]

def sg_flans(manches, noms):
    flans = {n: sum(m.get(n, {}).get('flan', 0) for m in manches) for n in noms}
    if max(flans.values()) == min(flans.values()): return [0] * len(noms)
    plus = [n for n in noms if flans[n] == max(flans.values())]; moins = [n for n in noms if flans[n] == min(flans.values())]
    return [(6 // len(plus) if n in plus else 0) - (6 // len(moins) if n in moins and len(noms) > 2 else 0) for n in noms]

def su_saisir(page, manche, cases):
    for nom, cartes in manche.items():
        choisir(page, nom)
        for cle, n in cartes.items():
            for _ in range(n): page.locator('.su-carte').nth(cases.index(cle)).click()

def sushi_go(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE + ['Lou', 'Max'])
    ouvrir_jeu(page, 'sushi go'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE + ['Lou', 'Max']); bouton(page, 'Commencer la partie').click(); message(page, '5')
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-sushi-go')
    police(page, 'Grandstander'); insets(page)
    assert titre(page) == 'Manche 1 sur 3' and page.locator('.le-sous').inner_text() == 'Flans comptés à la fin'
    assert page.locator('.su-carte .su-nom').all_inner_texts() == ['Makis', 'Tempura', 'Sashimis', 'Gyoza', 'Omelette', 'Saumon', 'Calamar', 'Flans', 'Omelette × 3', 'Saumon × 3', 'Calamar × 3', 'Retirer']
    cap(page, 'f-sushi-go-01-vide')
    valider(page, 'manche'); message(page, 'Compte les cartes de Camille')
    manches = [
        {'Camille': {'maki': 3, 'sashimi': 3, 'flan': 1}, 'Hugo': {'maki': 3, 'gyoza': 4, 'calamar3': 1}, 'Inès': {'tempura': 4, 'omelette': 2, 'flan': 1}, 'Yanis': {'maki': 1, 'saumon': 3, 'gyoza': 1}},
        {'Camille': {'maki': 3, 'tempura': 1, 'gyoza': 1}, 'Hugo': {'maki': 2, 'sashimi': 3}, 'Inès': {'maki': 4, 'saumon': 2},
         'Yanis': {'maki': 5, 'tempura': 2, 'sashimi': 2, 'gyoza': 3, 'omelette': 1, 'calamar': 1, 'saumon3': 1, 'flan': 2}},
        {'Camille': {'gyoza': 5, 'maki': 2}, 'Hugo': {'omelette3': 1, 'tempura': 2, 'flan': 1}, 'Inès': {'sashimi': 6, 'maki': 2}, 'Yanis': {'calamar': 2, 'flan': 1}},
    ]
    attendu = [0, 0, 0, 0]
    for i, manche in enumerate(manches):
        assert titre(page) == f'Manche {i + 1} sur 3'
        su_saisir(page, manche, CASES_SG)
        pts = sg_points(manche, QUATRE)
        assert manche_ecrite(page) == [f'+{v}' for v in pts], (manche_ecrite(page), pts)
        assert totaux(page) == attendu
        if i == 1:
            # La manche de la maquette : 27 points pour Yanis.
            assert pts == [1, 10, 7, 27]
            assert resultat(page) == 'Manche 2 de Yanis : 27 points'
            assert lignes(page) == ['sushis 10, makis 6 (le plus d’icônes), tempura 5, sashimis 0 (il en faut 3), gyoza 6', 'Flans : 2 en tout. À la fin, le plus de flans gagne 6 points, le moins en perd 6.']
            assert page.locator('.su-carte .lf-compte:visible').all_inner_texts() == ['5', '2', '2', '3', '1', '1', '2', '1']
            assert page.locator('.su-aide-carte').nth(2).inner_text() == '0 pt : il en faut 3' and page.locator('.su-aide-carte.vif').count() == 7
            tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu', '.su-notes']); sans_defilement(page)
            cap(page, 'f-sushi-go-02-maquette')
            # Retirer : le mode se voit, une carte s'enlève, on ne retire pas ce qui n'y est pas.
            bouton(page, 'Retirer').click()
            assert page.locator('.le-note').first.inner_text() == 'Touche une carte pour la retirer'
            page.locator('.su-carte').nth(0).click(); assert manche_ecrite(page) == ['+1', '+10', '+7', '+24'], 'égalité en tête aux makis : 3 chacun, plus de deuxième place'
            page.locator('.su-carte').nth(5).click(); message(page, 'rien à retirer pour Yanis')
            bouton(page, 'Retirer').click(); page.locator('.su-carte').nth(0).click()
            assert manche_ecrite(page) == ['+1', '+10', '+7', '+27']
            recharger(page, 'sushi go', '.jeu-sushi-go'); insets(page)
            assert titre(page) == 'Manche 2 sur 3' and totaux(page) == attendu and manche_ecrite(page) == ['+1', '+10', '+7', '+27']
        attendu = [a + b for a, b in zip(attendu, pts)]
        if i < 2:
            valider(page, 'manche'); attendre_titre(page, f'Manche {i + 2} sur 3'); assert totaux(page) == attendu and choisi(page) == 'Camille'
    # Retour sur la manche 1, puis la dernière manche se valide par « Terminer la partie ».
    bouton(page, 'Manche précédente').click(); bouton(page, 'Manche précédente').click(); assert titre(page) == 'Manche 1 sur 3'
    bouton(page, 'Revenir à la manche 3').click()
    assert bouton(page, 'Valider la manche').count() == 0
    bouton(page, 'Terminer la partie').click()
    fete_puis_fin(page, 'lanternes')
    flans = sg_flans(manches, QUATRE)
    assert flans == [-2, -2, -2, 6]
    final = [a + b for a, b in zip(attendu, flans)]
    fin = scores_fin(page)
    assert fin['module'] == 'sushi-go' and len(fin['detail']['donnes']) == 3 and list(fin['scores'].values()) == final, (fin, final)
    cap(page, 'f-sushi-go-03-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 4 and 'Flans, comptés à la fin' in page.locator('.le-detail-court').nth(3).inner_text()
    assert [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == final
    cap(page, 'f-sushi-go-04-detail')
    # Correction : Camille avait un flan de plus à la manche 3 (elle n'est plus dernière aux flans).
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-sushi-go')
    assert titre(page) == 'Manche 3 sur 3' and bouton(page, 'Terminer').count() == 0
    page.locator('.su-carte').nth(7).click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    manches[2]['Camille']['flan'] = 1
    assert list(scores_fin(page)['scores'].values()) == [a + b for a, b in zip(attendu, sg_flans(manches, QUATRE))]
    # Terminer avant la fin : la fenêtre le dit. À cinq, sur un petit écran.
    accueil(page); page.set_viewport_size({'width': 375, 'height': 667})
    cinq = QUATRE + ['Lou']
    nouvelle_partie(page, 'sushi go', cinq, '.jeu-sushi-go')
    su_saisir(page, {n: {'tempura': 2} for n in cinq}, CASES_SG)
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete'])
    cap(page, 'f-sushi-go-05-cinq-petit')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 3')
    bouton(page, 'Terminer').click()
    texte = page.locator('.fenetre').inner_text(); assert '1 manche jouée' in texte and 'La partie se joue en 3 manches' in texte, texte
    confirmer(page, 'Terminer'); page.wait_for_selector('.ecran-fin')
    assert list(scores_fin(page)['scores'].values()) == [5] * 5
    nav.close()

# --- Sushi Go Party! ---

MENU_MAQUETTE = ['California', 'Onigiri', 'Edamame', 'Anguille', 'Thé', 'Sauce soja', 'Fruits']
CASES_PARTY = ['omelette', 'saumon', 'calamar', 'california', 'anguille', 'onigiri-rond', 'onigiri-triangle', 'onigiri-carre', 'onigiri-rectangle', 'edamame', 'soja', 'couleurs', 'the', 'serie', 'pasteque', 'ananas', 'orange']

def party_points(manche, noms):
    """Recalcul à part pour le menu de la maquette (california, onigiri, edamame, anguille, thé, sauce soja ; fruits à la fin)."""
    res = []
    edamame = [n for n in noms if manche.get(n, {}).get('edamame', 0)]
    couleurs = max(manche.get(n, {}).get('couleurs', 0) for n in noms)
    for n in noms:
        c = manche.get(n, {})
        pts = sum(v * c.get(k, 0) for k, v in SUSHIS.items()) + [0, 8, 5, 2][c.get('california', 0)]
        formes = [c.get(f'onigiri-{f}', 0) for f in ('rond', 'triangle', 'carre', 'rectangle')]
        for k in range(1, max(formes) + 1): pts += [0, 1, 4, 9, 16][sum(1 for v in formes if v >= k)]
        pts += c.get('edamame', 0) * min(4, len([x for x in edamame if x != n]))
        pts += {0: 0, 1: -3}.get(c.get('anguille', 0), 7)
        pts += c.get('the', 0) * c.get('serie', 0)
        pts += 4 * c.get('soja', 0) if c.get('couleurs', 0) == couleurs and couleurs else 0
        res.append(pts)
    return res

def party_fruits(manches, noms):
    return [sum([-2, 0, 1, 3, 6, 10][min(5, sum(m.get(n, {}).get(f, 0) for m in manches))] for f in ('pasteque', 'ananas', 'orange')) for n in noms]

def party(p):
    nav, ctx, page = lancer(p)
    joueurs(page, HUIT)
    nouvelle_partie(page, 'sushi go party', QUATRE, '.jeu-sushi-go-party')
    police(page, 'Grandstander'); insets(page)
    # Le menu d'abord : rien de choisi, la partie ne commence pas.
    assert page.locator('.su-tete-menu h2').inner_text() == 'Le menu de la partie' and page.locator('.su-menu').count() == 8
    bouton(page, 'Commencer la manche 1').click(); message(page, 'Maki : choisis-en un')
    # Un menu de la règle, puis le menu de la maquette, composé à la main.
    bouton(page, 'Menu gourmet').click()
    assert page.locator('.le-jeton[aria-pressed="true"]').all_inner_texts() == ['Temaki', 'Sashimis', 'Tofu', 'Onigiri', 'Cuillère', 'À emporter', 'Fruits']
    assert page.locator('.le-groupe .le-note').all_inner_texts() == ['1 sur 1', '3 sur 3', '2 sur 2', '1 sur 1']
    tient(page, 390, 844, ['.barre-action .bouton-plein', '.su-aide', '.entete-jeu']); sans_defilement(page)
    cap(page, 'f-party-01-menu')
    bouton(page, 'Edamame').click(); message(page, 'trois au plus')
    for nom in ['California', 'Sashimis', 'Tofu', 'Edamame', 'Anguille', 'Cuillère', 'À emporter', 'Thé', 'Sauce soja']: bouton(page, nom, exact=True).click()
    assert page.locator('.le-jeton[aria-pressed="true"]').all_inner_texts() == ['California', 'Anguille', 'Onigiri', 'Edamame', 'Sauce soja', 'Thé', 'Fruits']
    assert page.locator('.su-menu[aria-pressed="true"]').count() == 0
    bouton(page, 'Commencer la manche 1').click(); page.wait_for_selector('.su-cartes')
    assert titre(page) == 'Manche 1 sur 3' and page.locator('.le-sous').inner_text() == 'Desserts comptés à la fin'
    assert page.locator('.su-carte .su-nom').all_inner_texts() == ['Omelette', 'Saumon', 'Calamar', 'California', 'Anguille', 'Rond', 'Triangle', 'Carré', 'Rectangle', 'Edamame', 'Sauce soja', 'Couleurs', 'Thé', 'Grande série', 'Pastèque', 'Ananas', 'Orange', 'Retirer']
    # « Changer le menu », tant qu'on y est : le menu revient tel quel, les cartes comptées sont gardées.
    page.locator('.su-carte').nth(1).click()
    bouton(page, 'Menu du jeu').click(); bouton(page, 'Changer le menu', exact=False).click()
    page.wait_for_selector('.su-tete-menu'); assert len(page.locator('.le-jeton[aria-pressed="true"]').all_inner_texts()) == 7
    recharger(page, 'sushi go party', '.jeu-sushi-go-party'); insets(page)
    assert page.locator('.su-tete-menu').count() == 1, 'le menu à confirmer revient après un rechargement'
    bouton(page, 'Commencer la manche 1').click(); page.wait_for_selector('.su-cartes')
    assert manche_ecrite(page)[0] == '+2'
    bouton(page, 'Retirer').click(); page.locator('.su-carte').nth(1).click(); bouton(page, 'Retirer').click()
    manches = [
        {'Camille': {'calamar': 2, 'california': 1, 'onigiri-rond': 2}, 'Hugo': {'anguille': 2, 'the': 2, 'serie': 3}, 'Inès': {'omelette': 3, 'california': 2, 'pasteque': 1}, 'Yanis': {'saumon': 1, 'anguille': 1, 'ananas': 1}},
        {'Camille': {'saumon': 1, 'edamame': 1, 'couleurs': 3}, 'Hugo': {'calamar': 1, 'edamame': 2, 'couleurs': 4}, 'Inès': {'omelette': 2, 'couleurs': 2},
         'Yanis': {'saumon': 2, 'calamar': 1, 'california': 2, 'onigiri-rond': 1, 'onigiri-triangle': 1, 'onigiri-rectangle': 1, 'edamame': 2, 'anguille': 1, 'the': 1, 'serie': 4, 'soja': 1, 'couleurs': 5, 'pasteque': 2, 'orange': 3}},
        {'Camille': {'onigiri-carre': 1, 'onigiri-triangle': 1, 'orange': 2}, 'Hugo': {'saumon': 3, 'pasteque': 5, 'ananas': 1}, 'Inès': {'california': 3, 'calamar': 1}, 'Yanis': {'omelette': 1}},
    ]
    attendu = [0, 0, 0, 0]
    for i, manche in enumerate(manches):
        su_saisir(page, manche, CASES_PARTY)
        pts = party_points(manche, QUATRE)
        assert manche_ecrite(page) == [f'+{v}'.replace('+-', '−') for v in pts], (manche_ecrite(page), pts)
        if i == 1:
            # La manche de la maquette : 30 points pour Yanis.
            assert pts[3] == 30 and resultat(page) == 'Manche 2 de Yanis : 30 points'
            assert lignes(page)[0] == 'sushis 7, california 5, anguille −3, onigiri 9, edamame 4 (2 adversaires en ont), thé 4, sauce soja 4 (le plus de couleurs)'
            assert lignes(page)[1] == 'Fruits en tout : pastèque 2, ananas 1, orange 3. Comptés à la fin, par sorte.'
            assert page.locator('.su-carte').nth(3).locator('.lf-compte').inner_text() == '2e'
            tient(page, 390, 844, ['.barre-action .bouton-plein', '.entete-jeu', '.su-cartes'])
            cap(page, 'f-party-02-maquette')
            page.locator('.le-corps').evaluate('e => e.scrollTo(0, e.scrollHeight)'); cap(page, 'f-party-03-maquette-bas')
            # Thé sans grande série, sauce soja sans couleurs : la manche attend.
            choisir(page, 'Inès'); page.locator('.su-carte').nth(12).click()
            assert 'Thé : indique la plus grande série' in page.locator('.lf-manque').inner_text()
            bouton(page, 'Retirer').click(); page.locator('.su-carte').nth(12).click(); bouton(page, 'Retirer').click()
            assert page.locator('.lf-manque').is_hidden()
        if i == 2:
            # « Changer le menu » en cours de partie : le bouton dit « Reprendre la partie », rien n'est perdu.
            bouton(page, 'Menu du jeu').click(); bouton(page, 'Changer le menu', exact=False).click(); page.wait_for_selector('.su-tete-menu')
            bouton(page, 'Reprendre la partie').click(); page.wait_for_selector('.su-cartes')
            assert titre(page) == 'Manche 3 sur 3' and manche_ecrite(page) == [f'+{v}'.replace('+-', '−') for v in pts]
        attendu = [a + b for a, b in zip(attendu, pts)]
        if i < 2: valider(page, 'manche'); attendre_titre(page, f'Manche {i + 2} sur 3'); assert totaux(page) == attendu
    bouton(page, 'Terminer la partie').click()
    fete_puis_fin(page, 'artifice')
    fruits = party_fruits(manches, QUATRE)
    assert fruits == [-2 - 2 + 1, 10 + 0 - 2, 0 - 2 - 2, 1 + 0 + 3]
    final = [a + b for a, b in zip(attendu, fruits)]
    fin = scores_fin(page)
    assert fin['module'] == 'sushi-go-party' and list(fin['scores'].values()) == final and fin['detail']['menuFixe'] is True, (fin, final)
    cap(page, 'f-party-04-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.su-menu-joue').inner_text() == 'Menu : California, Anguille, Onigiri, Edamame, Sauce soja, Thé, Fruits'
    assert page.locator('.le-detail-donne').count() == 4 and [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == final
    cap(page, 'f-party-05-detail')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.su-cartes')
    choisir(page, 'Yanis'); page.locator('.su-carte').nth(2).click()  # un calamar de plus à la manche 3
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == final[:3] + [final[3] + 3]
    # Rejouer : le menu de la dernière partie est proposé, pas imposé.
    accueil(page)
    nouvelle_partie(page, 'sushi go party', QUATRE, '.jeu-sushi-go-party')
    assert page.locator('.su-tete-menu').count() == 1 and len(page.locator('.le-jeton[aria-pressed="true"]').all_inner_texts()) == 7
    abandonner(page)
    # À deux : edamame et cuillère ne se jouent pas ; « Dîner à deux » convient.
    accueil(page)
    nouvelle_partie(page, 'sushi go party', ['Camille', 'Hugo'], '.jeu-sushi-go-party')
    assert 'Edamame' in page.locator('.su-aide').inner_text(), page.locator('.su-aide').inner_text()
    bouton(page, 'Menu gourmet').click(); assert 'Cuillère' in page.locator('.su-aide').inner_text()
    bouton(page, 'Commencer la manche 1').click(); message(page, 'ne se joue pas à deux')
    assert page.locator('.le-jeton.estompe').all_inner_texts() == ['Edamame', 'Cuillère']
    bouton(page, 'Dîner à deux').click(); assert page.locator('.su-aide').inner_text() == 'Le menu reste le même pour les trois manches.'
    bouton(page, 'Edamame').click(); message(page, 'ne se joue pas à deux')
    bouton(page, 'Commencer la manche 1').click(); page.wait_for_selector('.su-cartes')
    abandonner(page)
    # À huit, petit écran : la tête passe sur deux rangs, les makis se comptent 6, 4 et 2.
    accueil(page); page.set_viewport_size({'width': 375, 'height': 667})
    nouvelle_partie(page, 'sushi go party', HUIT, '.jeu-sushi-go-party')
    assert page.locator('.le-jeton.estompe').all_inner_texts() == ['Menu', 'Commande']
    bouton(page, 'Menu classique').click(); bouton(page, 'Commencer la manche 1').click(); page.wait_for_selector('.su-cartes')
    assert page.locator('.lf-tete.deux-rangs .lf-tuile').count() == 8
    su_saisir(page, {n: {'maki': 8 - i} for i, n in enumerate(HUIT)}, CASES_SG)
    assert manche_ecrite(page) == ['+6', '+4', '+2', '+0', '+0', '+0', '+0', '+0']
    tient(page, 375, 667, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete'])
    cap(page, 'f-party-06-huit-petit')
    nav.close()

JEUX = {'rummikub': rummikub, 'mille-bornes': mille_bornes, 'sushi-go': sushi_go, 'party': party}

if __name__ == '__main__':
    choix = sys.argv[1:] or list(JEUX)
    with sync_playwright() as p:
        for nom in choix: JEUX[nom](p); print('fait :', nom)
    print('ERREURS:', erreurs if erreurs else 'aucune')
    assert not erreurs
