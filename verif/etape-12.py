# Vérification des écrans sur mesure de l'étape 12 (extension du catalogue), jouée par Claude dans un navigateur
# à la taille d'un iPhone. Famille 1 : cinq boîtes sur l'écran des Aventuriers du Rail.
# Londres (quartiers en points, exemple de la règle : 43), New York (pas de piste : trajets comptés par longueur,
# attractions, exemple : 32), Autour du Monde (ports à 20, 30, 40, trois par joueur, exemple : 184), Allemagne
# (voyageurs à 20 et 10 par couleur, Globe-trotter à 15, reprise après rechargement, petit écran), Märklin
# (Globe-trotter à 10, pas de recompte). Totaux recalculés à part dans ce fichier.
# Avec un nom en argument, un seul : londres, newyork, monde, allemagne, marklin.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D (même écran) : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

def boite(nom): return ('aventuriers du rail', 'les-aventuriers-du-rail-' + nom)

def pas(page, nom, n=1, sens='Ajouter'):
    for _ in range(n): page.get_by_role('button', name=f'{sens} : {nom}', exact=True).click()

def ligne_extra(page, nom): return page.locator('.ar-extra', has=page.get_by_role('button', name=f'Ajouter : {nom.lower()}', exact=True))

def points_extra(page, nom): return ligne_extra(page, nom).locator('.ar-points-extra').inner_text()

def sans_recompte(page):
    page.get_by_role('button', name='Menu du jeu').click()
    assert page.get_by_role('button', name='Recompter les routes').count() == 0
    page.keyboard.press('Escape'); page.wait_for_selector('.voile', state='detached')

def finir(page, scene, module, scores, vainqueurs):
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, scene)
    fin = scores_fin(page)
    assert fin['module'] == module and fin['scores'] == scores and fin['vainqueurs'] == vainqueurs, fin

def londres(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, boite('londres'), TOUS[:2], '.jeu-aventuriers')
    assert 'Londres' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-interrupteur').count() == 0 and page.locator('.ar-gares').count() == 0 and page.locator('.ar-extra').count() == 1
    rappel(page, 'quartier')
    taper(page, [28]); billets_ar(page, 'Billets réussis', [9, 4]); billets_ar(page, 'Billets ratés', [4])
    pas(page, 'quartiers reliés', 6)
    assert points_extra(page, 'Quartiers reliés') == '+6' and totaux(page, '.lc-total') == [28 + 13 - 4 + 6, None] == [43, None]
    pas(page, 'quartiers reliés', 1, 'Retirer'); pas(page, 'quartiers reliés', 1)
    # Le recompte parle de bus, et s'arrête à quatre
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Recompter les routes').click()
    assert page.locator('.ar-longueur').all_inner_texts()[0].split('\n')[0].strip() == '1 bus' and page.locator('.ar-longueur').count() == 4
    page.keyboard.press('Escape'); page.wait_for_selector('.voile', state='detached')
    page.locator('.ar-piste').click()
    tient(page, 390, 844, ['.lc-onglets', '.ar-feuille', '.pave', '.barre-action']); touches_assez_grandes(page, '.ar-feuille button')
    calme(page); cap(page, 'e12-ar-londres')
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [30])
    finir(page, 'vehicule', 'les-aventuriers-du-rail-londres', {'p1': 43, 'p2': 30}, ['p1'])
    fin_puis_detail(page, '.detail-ar'); assert 'quartiers reliés +6' in page.locator('.detail-ar .lc-fiche').first.inner_text()
    nav.close()

def newyork(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, boite('new-york'), TOUS[:2], '.jeu-aventuriers')
    assert 'New York' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-piste .ld-libelle').inner_text().split('\n')[0] == 'Trajets posés'
    taper(page, [5]); message(page, 'Touche « Trajets posés »'); assert totaux(page, '.lc-total') == [None, None]
    sans_recompte(page)
    page.locator('.ar-piste').click(); page.wait_for_selector('.ar-recompte')
    assert [t.split('\n')[0].strip() for t in page.locator('.ar-longueur').all_inner_texts()] == ['1 taxi', '2 taxis', '3 taxis', '4 taxis']
    for l, n in ((1, 1), (2, 3), (3, 1), (4, 1)): pas(page, f'un trajet de {l}', n)
    assert page.locator('.ar-total-routes .num').inner_text() == str(1 + 6 + 4 + 7)
    cap(page, 'e12-ar-newyork-trajets')
    page.get_by_role('button', name='Enregistrer : 18 points').click(); page.wait_for_selector('.voile', state='detached')
    billets_ar(page, 'Billets réussis', [7, 5]); billets_ar(page, 'Billets ratés', [3])
    pas(page, 'attractions touristiques', 5)
    assert totaux(page, '.lc-total') == [18 + 12 - 3 + 5, None] == [32, None]
    page.locator('.ar-piste').click(); page.wait_for_selector('.ar-recompte')  # le compte rouvert garde les trajets saisis
    assert page.locator('.ar-total-routes .num').inner_text() == '18'
    page.keyboard.press('Escape'); page.wait_for_selector('.voile', state='detached')
    calme(page); cap(page, 'e12-ar-newyork')
    # Terminer sans les trajets du second joueur : refusé
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Il manque les trajets de Hugo')
    page.locator('.ar-piste').click(); page.wait_for_selector('.ar-recompte'); pas(page, 'un trajet de 4', 2)
    page.get_by_role('button', name='Enregistrer : 14 points').click(); page.wait_for_selector('.voile', state='detached')
    finir(page, 'vehicule', 'les-aventuriers-du-rail-new-york', {'p1': 32, 'p2': 14}, ['p1'])
    fin_puis_detail(page, '.detail-ar'); assert 'Trajets 18' in page.locator('.detail-ar .lc-fiche').first.inner_text()
    nav.close()

def monde(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, boite('autour-du-monde'), TOUS[:2], '.jeu-aventuriers')
    assert 'Autour du Monde' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-extra').count() == 4
    rappel(page, 'port'); sans_recompte(page)
    taper(page, [90]); billets_ar(page, 'Billets réussis', [40, 20]); billets_ar(page, 'Billets ratés', [12])
    pas(page, 'ports sur 1 billet'); pas(page, 'ports sur 2 billets'); pas(page, 'ports non construits')
    assert [points_extra(page, n) for n in ('Ports sur 1 billet', 'Ports sur 2 billets', 'Ports sur 3 billets ou plus', 'Ports non construits')] == ['+20', '+30', '0', '−4']
    assert totaux(page, '.lc-total') == [90 + 60 - 12 + 20 + 30 - 4, None] == [184, None]
    pas(page, 'ports sur 3 billets ou plus'); message(page, 'Trois ports par joueur'); assert totaux(page, '.lc-total')[0] == 184
    page.locator('.ar-piste').click(); insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.pave', '.barre-action']); touches_assez_grandes(page, '.ar-feuille button', 40)
    calme(page); cap(page, 'e12-ar-monde')
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [70]); pas(page, 'ports sur 3 billets ou plus', 2)
    assert totaux(page, '.lc-total') == [184, 150]
    finir(page, 'navire', 'les-aventuriers-du-rail-autour-du-monde', {'p1': 184, 'p2': 150}, ['p1'])
    nav.close()

def allemagne(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:3])
    jeu = boite('allemagne')
    nouvelle_partie(page, jeu, TOUS[:3], '.jeu-aventuriers')
    assert 'Allemagne' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-extra').count() == 6 and page.locator('.ar-pastille').count() == 6
    rappel(page, 'Voyageurs')
    feuilles = [(60, [11, 10], [7], {'rouges': 5, 'verts': 4, 'bleus': 4}), (60, [8, 6], [], {'rouges': 3, 'verts': 4, 'bleus': 2}), (60, [30], [], {'rouges': 1, 'verts': 2, 'bleus': 2})]
    for i, (piste, reussis, rates, voyageurs) in enumerate(feuilles):
        taper(page, [piste]); billets_ar(page, 'Billets réussis', reussis)
        if rates: billets_ar(page, 'Billets ratés', rates)
        for couleur, n in voyageurs.items(): pas(page, f'voyageurs {couleur}', n)
        if i == 0:  # reprise après rechargement : les voyageurs sont gardés
            reprendre(page, jeu, '.jeu-aventuriers')
            page.locator('.lc-onglets button').first.click()  # l'écran rouvre sur le premier joueur sans piste
            assert ligne_extra(page, 'Voyageurs rouges').locator('.ld-nombre').inner_text() == '5'
            assert ligne_extra(page, 'Voyageurs rouges').locator('.ld-libelle').inner_text().strip() == 'Rouges'
        if i < 2: page.get_by_role('button', name='Joueur suivant').click()
    attendu = [60 + 21 - 7 + 15 + 60, 60 + 14 + 15 + 10 + 20 + 10, 60 + 30 + 10]
    assert attendu == [149, 129, 100] and totaux(page, '.lc-total') == attendu, totaux(page, '.lc-total')
    assert [points_extra(page, f'Voyageurs {c}') for c in ('rouges', 'verts', 'bleus', 'jaunes')] == ['0', '0', '+10', '0']  # Inès, troisième
    page.locator('.lc-onglets button').first.click()
    assert [points_extra(page, f'Voyageurs {c}') for c in ('rouges', 'verts', 'bleus')] == ['+20', '+20', '+20']
    assert page.locator('.ar-ligne-bonus', has_text='Globe-trotter').locator('.ar-gros').inner_text() == '+15'
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.pave', '.barre-action']); touches_assez_grandes(page, '.ar-feuille button', 40)
    calme(page); cap(page, 'e12-ar-allemagne')
    page.locator('.ar-feuille').evaluate('(e) => e.parentElement.scrollTo(0, 9999)'); cap(page, 'e12-ar-allemagne-bas')
    # Petit écran : rien ne déborde, la feuille défile
    page.set_viewport_size({'width': 320, 'height': 568}); page.wait_for_timeout(200)
    tient(page, 320, 568, ['.lc-onglets', '.pave', '.barre-action']); cap(page, 'e12-ar-allemagne-petit')
    page.set_viewport_size({'width': 390, 'height': 844})
    finir(page, 'train', 'les-aventuriers-du-rail-allemagne', {'p1': 149, 'p2': 129, 'p3': 100}, ['p1'])
    fin_puis_detail(page, '.detail-ar')
    texte = page.locator('.detail-ar .lc-fiche').first.inner_text()
    assert 'Globe-trotter +15' in texte and 'voyageurs rouges +20' in texte, texte
    cap(page, 'e12-ar-allemagne-detail')
    nav.close()

def marklin(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, boite('marklin'), TOUS[:2], '.jeu-aventuriers')
    assert 'Märklin' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.ar-interrupteur').count() == 0 and page.locator('.ar-extra').count() == 0
    rappel(page, 'Marchandise'); sans_recompte(page)
    taper(page, [96]); billets_ar(page, 'Billets réussis', [10, 8]); billets_ar(page, 'Billets ratés', [5])
    page.get_by_role('button', name='Joueur suivant').click(); taper(page, [80]); billets_ar(page, 'Billets réussis', [21])
    assert totaux(page, '.lc-total') == [96 + 18 - 5 + 10, 80 + 21] == [119, 101]
    page.locator('.lc-onglets button').first.click()
    assert page.locator('.ar-ligne-bonus', has_text='Globe-trotter').locator('.ar-gros').inner_text() == '+10'
    calme(page); cap(page, 'e12-ar-marklin')
    finir(page, 'train', 'les-aventuriers-du-rail-marklin', {'p1': 119, 'p2': 101}, ['p1'])
    nav.close()

def principal():
    voulus = sys.argv[1:] or ['londres', 'newyork', 'monde', 'allemagne', 'marklin']
    with sync_playwright() as p:
        for nom, parcours in (('londres', londres), ('newyork', newyork), ('monde', monde), ('allemagne', allemagne), ('marklin', marklin)):
            if nom in voulus: parcours(p); print(nom, ': passé')
    assert not erreurs, erreurs
    print('Étape 12, Aventuriers du Rail : tout est passé, console sans erreur.')

principal()
