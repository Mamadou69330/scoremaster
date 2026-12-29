# Vérification des écrans sur mesure de l'étape 12 (extension du catalogue), jouée par Claude dans un navigateur
# à la taille d'un iPhone. Famille 1 : cinq boîtes sur l'écran des Aventuriers du Rail.
# Londres (quartiers en points, exemple de la règle : 43), New York (pas de piste : trajets comptés par longueur,
# attractions, exemple : 32), Autour du Monde (ports à 20, 30, 40, trois par joueur, exemple : 184), Allemagne
# (voyageurs à 20 et 10 par couleur, Globe-trotter à 15, reprise après rechargement, petit écran), Märklin
# (Globe-trotter à 10, pas de recompte). Totaux recalculés à part dans ce fichier.
# Kingdomino Origins sur l'écran de Kingdomino (modes Tribu, Totem et Découverte, Néolithique à deux).
# Sushi Roll sur l'écran de Sushi Go! (trois manches de dés, puddings et jetons à la fin).
# Famille 2, la bascule : sept jeux sur l'écran de Twilight Struggle (Imperial Struggle, Paths of Glory, 13 Days,
# 1989, Combat Commander, Wilderness War, No Retreat!).
# Famille 3, les feuilles à cocher : Qwinto (les deux feuilles dessinées dans la règle, 43 et 33 points), Encore!
# (colonne finie le premier ou après un autre, feuille cochée en entier : 73 points, solo de trente lancers).
# Next Station : London : la feuille entière de John dessinée dans la règle (119 points), liaison prise, croisement,
# mode avancé sur petit écran (objectifs communs, station double).
# Les Châteaux de Bourgogne : Le Jeu de Dés : le duché A rempli à deux (fleuve, ville, pâturage, château, ventes au double
# sablier, primes de couleur, passage en phase II : 50 à 23), puis seul sur petit écran (huit manches par phase).
# Avec un nom en argument, un seul : londres, newyork, monde, allemagne, marklin, origins, roll, bascules, qwinto, encore, station, bourgogne.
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

# --- Kingdomino Origins, sur l'écran de Kingdomino ---
TERRAINS_KO = {'P': 'Prairie', 'L': 'Lac', 'J': 'Jungle', 'Q': 'Carrière', 'D': 'Désert', 'V': 'Volcan'}
RESSOURCES_KO = {'P': 'mammouth', 'L': 'poisson', 'J': 'champignon', 'Q': 'silex'}
TRIBU_KO = {'h': ('Chasseur', 3, 'mammouth'), 'e': ('Pêcheur', 3, 'poisson'), 'c': ('Cueilleuse', 4, 'champignon'), 's': ('Sculpteur', 5, 'silex'),
            'a': ('Peintre', 2, 'ressource'), 'f': ('Dame du feu', 1, 'feu'), 'm': ('Chamane', 2, 'tribu')}
GUERRIERS_KO = {'x': ('Guerrier 1', 1), 'y': ('Guerrier 2', 2), 'z': ('Guerrier 3', 3)}
# Le territoire des tests, en mode Tribu : 21 points de régions, 40 de tribu, complet, hutte au centre.
TRIBU_ESSAI = [['Pr', 'Ph', 'Pr', 'L2', 'Lr'], ['Pr', 'J2', 'Jr', 'Lf', 'D0'], ['Qr', 'Js', 'C', 'Dx', 'Dy'], ['Q1', 'Qr', 'V0', 'D1', 'Pm'], ['L0', 'La', 'Jr', 'J1', 'Pz']]

def score_ko(grille, mode='decouverte', feu=False, habilis=False, ressources=0, totems=0):
    """Décompte d'Origins refait à part. Une case : '' vide, 'C' hutte, terrain + chiffre de feux, 'r' (ressource) ou
    lettre d'un homme des cavernes. Rend (total, régions, tribu)."""
    n = len(grille)
    feux = lambda case: int(case[1]) if len(case) > 1 and case[1].isdigit() else 0
    vus, regions = set(), 0
    for r in range(n):
        for c in range(n):
            t = grille[r][c][:1]
            if (r, c) in vus or t in ('', 'C', 'V'): continue
            pile, cases, f = [(r, c)], 0, 0
            vus.add((r, c))
            while pile:
                y, x = pile.pop(); cases += 1; f += feux(grille[y][x])
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    v = (y + dy, x + dx)
                    if 0 <= v[0] < n and 0 <= v[1] < n and v not in vus and grille[v[0]][v[1]][:1] == t and grille[v[0]][v[1]] != 'C': vus.add(v); pile.append(v)
            regions += cases * f
    tribu = 0
    autour = lambda r, c: [grille[y][x] for y in range(r - 1, r + 2) for x in range(c - 1, c + 2) if (y, x) != (r, c) and 0 <= y < n and 0 <= x < n]
    for r in range(n):
        for c in range(n):
            sorte = grille[r][c][1:2]
            if sorte not in TRIBU_KO: continue
            _, vaut, quoi = TRIBU_KO[sorte]
            for v in autour(r, c):
                if quoi == 'feu': tribu += vaut * (feux(v) if v[:1] != 'V' else 0)
                elif quoi == 'tribu': tribu += vaut * (v[1:2] in TRIBU_KO or v[1:2] in GUERRIERS_KO)
                elif v[1:2] == 'r' and (quoi == 'ressource' or RESSOURCES_KO.get(v[0]) == quoi): tribu += vaut
    vus = set()
    for r in range(n):
        for c in range(n):
            if (r, c) in vus or grille[r][c][1:2] not in GUERRIERS_KO: continue
            pile, nb, force = [(r, c)], 0, 0
            vus.add((r, c))
            while pile:
                y, x = pile.pop(); nb += 1; force += GUERRIERS_KO[grille[y][x][1]][1]
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    v = (y + dy, x + dx)
                    if 0 <= v[0] < n and 0 <= v[1] < n and v not in vus and grille[v[0]][v[1]][1:2] in GUERRIERS_KO: vus.add(v); pile.append(v)
            tribu += nb * force
    if mode != 'tribu': tribu = 0
    plein = all(case for ligne in grille for case in ligne)
    hutte = [(r, c) for r in range(n) for c in range(n) if grille[r][c] == 'C']
    centre = bool(hutte) and all(not grille[r][c] or (abs(r - hutte[0][0]) <= n // 2 and abs(c - hutte[0][1]) <= n // 2) for r in range(n) for c in range(n))
    total = regions + tribu + (ressources + totems if mode == 'totem' else 0) + (5 if habilis and plein else 0) + (10 if feu and centre else 0)
    return total, regions, tribu

def peindre_ko(page, grille):
    """Dessine un territoire : les terrains, puis les feux, les ressources, les hommes des cavernes, enfin la hutte."""
    n = len(grille)
    cases = lambda vrai: [(r, c) for r in range(n) for c in range(n) if grille[r][c] not in ('', 'C') and vrai(grille[r][c])]
    for code, nom in TERRAINS_KO.items():
        la = cases(lambda x: x[0] == code)
        if la: page.locator('.kd-pinceau', has_text=nom).click()
        for r, c in la: case_kd(page, r, c, n).click()
    page.locator('.kd-outil', has_text='Feu').click()
    for r, c in cases(lambda x: x[1:].isdigit()):
        for _ in range(int(grille[r][c][1:])): case_kd(page, r, c, n).click()
    if cases(lambda x: x[1:] == 'r'):
        page.locator('.kd-membre', has_text='Ressource').click()
        for r, c in cases(lambda x: x[1:] == 'r'): case_kd(page, r, c, n).click()
    for code, nom in [(k, v[0]) for k, v in {**TRIBU_KO, **GUERRIERS_KO}.items()]:
        la = cases(lambda x: x[1:] == code)
        if la: page.locator('.kd-membre', has_text=nom).click()
        for r, c in la: case_kd(page, r, c, n).click()
    hutte = [(r, c) for r in range(n) for c in range(n) if grille[r][c] == 'C']
    if hutte and hutte[0] != (n // 2, n // 2):
        page.locator('.kd-outil', has_text='Hutte').click(); case_kd(page, *hutte[0], n).click()
        if not grille[n // 2][n // 2]: page.locator('.kd-outil', has_text='Gomme').click(); case_kd(page, n // 2, n // 2, n).click()

def lu_ko(page, n=5):
    """Le territoire tel que l'écran le montre : terrain, feux dessinés, ressource ou homme des cavernes de chaque case."""
    cases = page.evaluate("[...document.querySelectorAll('.kd-corps .kd-case')].map((c) => [c.dataset.terrain, c.querySelectorAll('.kd-couronne').length, c.querySelector('.kd-ressource') ? 'r' : (c.querySelector('.kd-tuile')?.dataset.sorte ?? '')])")
    plat = ['' if t == 'vide' else 'C' if t == 'chateau' else t + (pose or str(k)) for t, k, pose in cases]
    return [plat[i * n:(i + 1) * n] for i in range(n)]

def regles_ko(page, mode, feu=False, habilis=False, neolithique=False):
    return lambda: (option(page, 'Mode de jeu', mode), option(page, 'Empire du feu', 'Avec' if feu else 'Sans'),
                    option(page, 'Homo habilis', 'Avec' if habilis else 'Sans'), option(page, 'Néolithique', 'Avec' if neolithique else 'Sans'))

def origins(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    ko = ('kingdomino', 'kingdomino-origins')
    # Mode Tribu, avec les deux primes : le territoire des tests, 21 + 40 + 10 + 5
    nouvelle_partie(page, ko, TOUS[:2], '.jeu-kingdomino', avant=regles_ko(page, 'Tribu', True, True))
    assert 'Origins' in page.locator('.entete-jeu .titre').inner_text(); titre_tient(page)
    assert page.locator('.kd-case').count() == 25 and page.locator('.kd-pinceau').all_inner_texts() == list(TERRAINS_KO.values())
    assert [t.strip() for t in page.locator('.kd-outil').all_inner_texts()] == ['Feu', 'Hutte', 'Gomme']
    assert page.locator('.kd-membre').count() == 11 and page.locator('.kd-tot').count() == 0
    rappel(page, 'feux')
    peindre_ko(page, TRIBU_ESSAI)
    assert lu_ko(page) == TRIBU_ESSAI, lu_ko(page)
    total, regions, tribu = score_ko(TRIBU_ESSAI, 'tribu', True, True)
    assert (total, regions, tribu) == (76, 21, 40) and totaux(page, '.lc-total') == [76, None]
    assert page.locator('.kd-somme').inner_text().split() == ['Régions', '21']
    assert page.locator('.kd-puce.acquis').all_inner_texts() == ['Tribu +40', 'Homo habilis +5', 'Empire du feu +10']
    # Un feu chasse la ressource ; la retoucher la remet
    page.locator('.kd-outil', has_text='Feu').click(); case_kd(page, 0, 0).click()
    assert lu_ko(page)[0][0] == 'P1' and totaux(page, '.lc-total')[0] == 76 - 3 + 4  # un mammouth de moins pour le chasseur, la prairie prend un feu
    page.locator('.kd-membre', has_text='Ressource').click(); case_kd(page, 0, 0).click()
    assert lu_ko(page) == TRIBU_ESSAI
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.kd-tribu', '.kd-domaines', '.barre-action'])
    assert min(hauteurs(page, '.kd-corps .kd-case')) >= 44, hauteurs(page, '.kd-corps .kd-case')[:1]
    touches_assez_grandes(page, '.kd-pinceau, .kd-outil'); touches_assez_grandes(page, '.kd-membre', 40)
    calme(page); cap(page, 'e12-ko-tribu')
    # Hugo : deux prairies, un feu ; la hutte se pose seule au centre
    page.get_by_role('button', name='Joueur suivant').click()
    page.locator('.kd-pinceau', has_text='Prairie').click(); case_kd(page, 0, 0).click(); case_kd(page, 0, 1).click()
    page.locator('.kd-outil', has_text='Feu').click(); case_kd(page, 0, 0).click()
    assert lu_ko(page)[2][2] == 'C' and totaux(page, '.lc-total') == [76, 12]
    assert page.locator('.kd-puce').all_inner_texts() == ['Homo habilis : territoire incomplet', 'Empire du feu +10']
    reprendre(page, ko, '.jeu-kingdomino')
    assert totaux(page, '.lc-total') == [76, 12]
    page.locator('.lc-onglet', has_text='Camille').click(); assert lu_ko(page) == TRIBU_ESSAI
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['module'] == 'kingdomino-origins' and fin['scores'] == {'p1': 76, 'p2': 12} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-kd')
    assert page.locator('.detail-kd .kd-grille.mini').count() == 2 and 'Tribu +40' in page.locator('.detail-kd .lc-fiche').first.inner_text()
    calme(page); cap(page, 'e12-ko-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()

    # Mode Totem, à trois, sur un petit écran : ressources restantes et totems
    page.set_viewport_size({'width': 320, 'height': 568})
    nouvelle_partie(page, ko, TOUS[:3], '.jeu-kingdomino', avant=regles_ko(page, 'Totem'))
    assert page.locator('.kd-membre').count() == 0 and page.locator('.kd-tot').count() == 4
    simple = [['P1', 'P0', '', '', ''], ['', 'J2', '', '', ''], ['', '', 'C', '', ''], ['', '', '', '', ''], ['', '', '', '', '']]
    peindre_ko(page, simple)
    pas(page, 'ressources restantes', 4)
    page.locator('.kd-tot', has_text='Silex').click(); page.locator('.kd-tot', has_text='Mammouth').click()
    assert score_ko(simple, 'totem', ressources=4, totems=9)[0] == 2 + 2 + 4 + 9 == 17 and totaux(page, '.lc-total') == [17, None, None]
    assert page.locator('.kd-puce.acquis').all_inner_texts() == ['Ressources +4', 'Totems +9']
    # Sur un petit écran, la grille garde des cases de 34 px et le bas de la page défile jusqu'aux totems
    assert min(hauteurs(page, '.kd-corps .kd-case')) >= 34, hauteurs(page, '.kd-corps .kd-case')[:1]
    page.evaluate("document.querySelector('.kd-corps').scrollTo(0, 0)")
    tient(page, 320, 568, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.barre-action'])
    page.evaluate("document.querySelector('.kd-corps').scrollTo(0, 999)")
    tient(page, 320, 568, ['.lc-onglets', '.kd-outils', '.kd-totem', '.kd-domaines', '.barre-action'])
    touches_assez_grandes(page, '.kd-tot, .kd-totem .ld-pas', 40)
    calme(page); cap(page, 'e12-ko-totem-petit')
    # Hugo prend le totem du silex : Camille le perd
    page.get_by_role('button', name='Joueur suivant').click()
    assert 'Camille' in page.locator('.kd-tot', has_text='Silex').inner_text()
    page.locator('.kd-pinceau', has_text='Lac').click(); case_kd(page, 0, 0).click()
    page.locator('.kd-tot', has_text='Silex').click()
    assert totaux(page, '.lc-total') == [11, 6, None]
    page.get_by_role('button', name='Joueur suivant').click()
    page.locator('.kd-pinceau', has_text='Désert').click(); case_kd(page, 1, 1).click()
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 11, 'p2': 6, 'p3': 0} and fin['detail']['totems'] == {'silex': 'p2', 'mammouth': 'p1'}, fin
    fin_puis_detail(page, '.detail-kd')
    assert 'Ressources +4' in page.locator('.detail-kd .lc-fiche').first.inner_text() and 'Totems +3' in page.locator('.detail-kd .lc-fiche').first.inner_text()
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()
    page.set_viewport_size({'width': 390, 'height': 844})

    # Mode Découverte : ni totems ni tribu ; Néolithique refusé à trois, 49 cases à deux
    nouvelle_partie(page, ko, TOUS[:3], '.jeu-kingdomino', avant=regles_ko(page, 'Découverte', neolithique=True))
    message(page, 'Le Néolithique se joue à 2 joueurs')
    assert page.locator('.kd-membre').count() == 0 and page.locator('.kd-tot').count() == 0
    abandonner(page)
    nouvelle_partie(page, ko, TOUS[:2], '.jeu-kingdomino', avant=regles_ko(page, 'Tribu', neolithique=True))
    assert page.locator('.kd-case').count() == 49
    page.locator('.kd-pinceau', has_text='Volcan').click(); case_kd(page, 0, 0, 7).click()
    page.locator('.kd-outil', has_text='Feu').click(); case_kd(page, 0, 0, 7).click()
    assert lu_ko(page, 7)[0][0] == 'V0' and lu_ko(page, 7)[3][3] == 'C'  # pas de feu sur un volcan
    insets(page); page.wait_for_timeout(200)
    tient(page, 390, 844, ['.lc-onglets', '.kd-grille', '.kd-pinceaux', '.kd-outils', '.kd-tribu', '.barre-action'])
    calme(page); cap(page, 'e12-ko-neolithique')
    abandonner(page)
    nav.close()

# --- Sushi Roll, sur l'écran de Sushi Go! ---
# Les gestes de cet écran sont ceux du lot F (tête de joueurs, cartouche de manche) : on charge son fichier comme un module.
import importlib.util
_spec_f = importlib.util.spec_from_file_location('lot_f', os.path.join(ICI, 'lot-f.py'))
F = importlib.util.module_from_spec(_spec_f); _spec_f.loader.exec_module(F)
CASES_SR = ['maki', 'ravioli', 'tempura', 'sashimi', 'omelette', 'saumon', 'calamar', 'pudding', 'omelette3', 'saumon3', 'calamar3', 'jetons']
SERIES_SR = {'ravioli': [0, 2, 4, 8], 'tempura': [0, 1, 5, 10], 'sashimi': [0, 0, 6, 13]}

def sr_points(manche, noms):
    """Recalcul à part de Sushi Roll : makis à 6 et 3 en entier aux ex æquo, nigiris, séries de trois dés."""
    pts = {}
    for n in noms:
        c = manche.get(n, {})
        pts[n] = sum(v * c.get(k, 0) for k, v in F.SUSHIS.items()) + sum((c.get(k, 0) // 3) * b[3] + b[c.get(k, 0) % 3] for k, b in SERIES_SR.items())
    makis = {n: manche.get(n, {}).get('maki', 0) for n in noms}
    for place, niveau in enumerate(sorted({v for v in makis.values() if v > 0}, reverse=True)[:2]):
        for n in noms:
            if makis[n] == niveau: pts[n] += (6, 3)[place]
    return [pts[n] for n in noms]

def sr_fin(manches, noms):
    puddings = {n: sum(m.get(n, {}).get('pudding', 0) for m in manches) for n in noms}
    jetons = [manches[-1].get(n, {}).get('jetons', 0) // 2 for n in noms]
    if max(puddings.values()) == min(puddings.values()): return jetons
    return [(6 if puddings[n] == max(puddings.values()) else 0) - (6 if puddings[n] == min(puddings.values()) and len(noms) > 2 else 0) + j for n, j in zip(noms, jetons)]

def roll(p):
    nav, ctx, page = F.lancer(p)
    trois = F.QUATRE[:3]
    F.joueurs(page, F.QUATRE + ['Lou', 'Max'])
    F.nouvelle_partie(page, 'sushi roll', trois, '.jeu-sushi-roll')
    F.police(page, 'Grandstander'); F.insets(page)
    assert F.titre(page) == 'Manche 1 sur 3' and page.locator('.le-sous').inner_text() == 'Puddings et jetons comptés à la fin'
    noms_cases = ['Makis', 'Raviolis', 'Tempuras', 'Sashimis', 'Omelette', 'Saumon', 'Calamar', 'Puddings', 'Omelette × 3', 'Saumon × 3', 'Calamar × 3']
    assert page.locator('.su-carte:visible .su-nom').all_inner_texts() == noms_cases + ['Retirer']  # les jetons attendent la manche 3
    assert page.locator('.su-aide-carte').nth(2).inner_text() == '1, 5, 10' and page.locator('.le-note').first.inner_text() == 'Touche un dé pour l’ajouter'
    F.valider(page, 'manche'); F.message(page, 'Compte les dés de Camille')
    manches = [
        {'Camille': {'maki': 4, 'tempura': 4, 'sashimi': 2, 'pudding': 1}, 'Hugo': {'maki': 4, 'ravioli': 3, 'saumon3': 1}, 'Inès': {'maki': 3, 'omelette': 2, 'pudding': 2}},
        {'Camille': {'ravioli': 4, 'pudding': 2}, 'Hugo': {'sashimi': 3, 'maki': 2, 'pudding': 1}, 'Inès': {'tempura': 2, 'calamar': 1}},
        {'Camille': {'calamar3': 1, 'jetons': 5}, 'Hugo': {'tempura': 3, 'jetons': 2}, 'Inès': {'sashimi': 5, 'maki': 1, 'jetons': 1}},
    ]
    attendu = [0, 0, 0]
    for i, manche in enumerate(manches):
        assert F.titre(page) == f'Manche {i + 1} sur 3'
        F.su_saisir(page, manche, CASES_SR)
        pts = sr_points(manche, trois)
        assert F.manche_ecrite(page) == [f'+{v}' for v in pts], (F.manche_ecrite(page), pts)
        assert F.totaux(page) == attendu
        if i == 0:
            # L'exemple de la règle : 4 tempuras et 2 sashimis font 17 ; makis à égalité en tête, 6 chacun, et 3 au suivant.
            assert pts == [23, 20, 5]
            F.choisir(page, 'Camille')
            assert F.resultat(page) == 'Manche 1 de Camille : 23 points'
            assert F.lignes(page) == ['makis 6 (le plus d’icônes), tempura 11, sashimis 6', 'Puddings : 1 en tout. À la fin, le plus de puddings gagne 6 points, le moins en perd 6.'], F.lignes(page)
            assert page.locator('.su-aide-carte').nth(2).inner_text() == '11 pts'
            F.tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu', '.su-notes']); F.sans_defilement(page)
            F.cap(page, 'e12-roll-manche1')
            F.recharger(page, 'sushi roll', '.jeu-sushi-roll'); F.insets(page)
            assert F.titre(page) == 'Manche 1 sur 3' and F.manche_ecrite(page) == ['+23', '+20', '+5']
        if i == 2:
            F.choisir(page, 'Camille')
            assert page.locator('.su-carte:visible .su-nom').all_inner_texts() == noms_cases + ['Jetons', 'Retirer']
            assert F.lignes(page)[-1] == 'Jetons restants : 5, soit 2 points à la fin.', F.lignes(page)
            F.tient(page, 390, 844, ['.barre-action .bouton-plein', '.le-resultat', '.entete-jeu']); F.sans_defilement(page)
            F.cap(page, 'e12-roll-manche3')
        attendu = [a + b for a, b in zip(attendu, pts)]
        if i < 2:
            F.valider(page, 'manche'); F.attendre_titre(page, f'Manche {i + 2} sur 3'); assert F.totaux(page) == attendu
    assert attendu == [42, 49, 38]
    F.bouton(page, 'Terminer la partie').click()
    F.fete_puis_fin(page, 'confettis')
    fin_sr = sr_fin(manches, trois)
    assert fin_sr == [8, -5, 0]
    final = [a + b for a, b in zip(attendu, fin_sr)]
    fin = F.scores_fin(page)
    assert fin['module'] == 'sushi-roll' and list(fin['scores'].values()) == final == [50, 44, 38] and fin['vainqueurs'] == ['p1'], (fin, final)
    F.bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 4 and 'Puddings et jetons, comptés à la fin' in page.locator('.le-detail-court').nth(3).inner_text()
    assert [F.entier(t) for t in page.locator('.fs-total').all_inner_texts()] == final
    F.cap(page, 'e12-roll-detail')
    # À cinq, sur un petit écran
    F.accueil(page); page.set_viewport_size({'width': 320, 'height': 568})
    cinq = F.QUATRE + ['Lou']
    F.nouvelle_partie(page, 'sushi roll', cinq, '.jeu-sushi-roll')
    F.su_saisir(page, {n: {'tempura': 2, 'pudding': 1} for n in cinq}, CASES_SR)
    assert F.manche_ecrite(page) == ['+5'] * 5
    F.tient(page, 320, 568, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete'])
    F.cap(page, 'e12-roll-cinq-petit')
    F.abandonner(page)
    nav.close()

# --- Famille 2 : la bascule, sept jeux sur l'écran de Twilight Struggle ---
# Les gestes de cet écran (pion, coups, jouer un coup) sont ceux du parcours des finitions.
_spec_t = importlib.util.spec_from_file_location('finitions', os.path.join(ICI, 'finitions.py'))
T = importlib.util.module_from_spec(_spec_t); _spec_t.loader.exec_module(T)
G, D = 'usa', 'urss'  # les classes des deux côtés de la piste, gauche et droite

def camps_ecrits(page): return [t.upper() for t in page.locator('.ts-etiquette').all_inner_texts()]
def graduations(page): return page.locator('.ts-graduations span').all_inner_texts()
def ouvrir_fin(page):
    F.bouton(page, 'Terminer la partie').click(); page.wait_for_selector('.feuille')
    return [t.replace('\n', ' | ') for t in page.locator('.feuille .action .texte').all_inner_texts()]
def fermer_fin(page):
    page.locator('.feuille').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.voile', state='detached')
def actions_fin(page):
    textes = ouvrir_fin(page); fermer_fin(page)
    return textes
def finir_par(page, libelle, scene='artifice'):
    ouvrir_fin(page); page.locator('.feuille .action', has_text=libelle).first.click()
    F.fete_puis_fin(page, scene)
    return F.scores_fin(page)
def detail_puis_accueil(page, extrait):
    F.bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-ts')
    texte = page.locator('.detail-ts').inner_text(); assert extrait in texte, texte
    assert '\u2014' not in texte and '\u2013' not in texte
    F.accueil(page)
def poser(page, n, cote):
    T.taper(page, n); F.bouton(page, 'Menu du jeu').click(); page.locator('.feuille .action', has_text='Poser le marqueur').click()
    page.locator('.feuille .action', has_text=f'À {n}, côté {cote}').click(); page.wait_for_selector('.voile', state='detached')

def bascules(p):
    nav, ctx, page = F.lancer(p)
    duo = ['Camille', 'Hugo']
    F.joueurs(page, duo + ['Inès'])

    # Imperial Struggle : une piste graduée de 0 à 30, partie de 15 ; à 15, la dette départage.
    F.ouvrir_jeu(page, 'imperial struggle'); F.bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    F.table(page, duo + ['Inès']); F.bouton(page, 'Commencer la partie').click(); F.message(page, 'Imperial Struggle se joue à 2 joueurs.')
    F.accueil(page)
    F.nouvelle_partie(page, 'imperial struggle', duo, '.jeu-twilight'); F.insets(page)
    assert camps_ecrits(page) == ['G.-BRETAGNE', 'FRANCE'] and graduations(page) == ['0', '5', '10', '15', '20', '25', '30']
    assert T.pion(page) == {'valeur': '15', 'sens': 'Équilibre', 'gauche': 50}
    rappel(page, 'dette'); titre_tient(page)
    T.jouer_ts(page, 3, D)
    assert T.pion(page) == {'valeur': '18', 'sens': 'vers la France', 'gauche': 60} and T.coups(page) == ['France +3']
    assert actions_fin(page) == ['Fin au marqueur | Hugo gagne : marqueur à 18. Après le décompte final du tour 6.']
    F.tient(page, 390, 844, ['.ts-piste', '.ts-pour-usa', '.ts-pour-urss', '.pave', '.barre-action'])
    F.cap(page, 'e12-bascule-imperial')
    T.jouer_ts(page, 3, G)
    assert actions_fin(page) == ['La Grande-Bretagne a la plus grande dette disponible | Camille gagne. À égalité de dette aussi', 'La France a la plus grande dette disponible | Hugo gagne']
    r = finir_par(page, 'La France a la plus grande dette')
    assert r['module'] == 'imperial-struggle' and r['scores'] == {'p1': 0, 'p2': 0} and r['vainqueurs'] == ['p2'] and r['detail']['fin'] == {'type': 'departage', 'camp': 'france'}, r
    detail_puis_accueil(page, 'Hugo (France) gagne : plus grande dette disponible.')

    # Paths of Glory : parti de 10, seuils du scénario, traité de Brest-Litovsk ; le marqueur peut dépasser 20.
    F.nouvelle_partie(page, 'paths of glory', duo, '.jeu-twilight', avant=lambda: option(page, 'Scénario', 'Campagne'))
    assert camps_ecrits(page) == ['ALLIÉS', 'CENTRAUX'] and graduations(page) == ['0', '5', '10', '15', '20'] and T.pion(page)['valeur'] == '10'
    rappel(page, 'Brest-Litovsk'); titre_tient(page)
    T.jouer_ts(page, 3, D); T.jouer_ts(page, 2, G)
    assert T.pion(page) == {'valeur': '11', 'sens': 'vers les Empires centraux', 'gauche': 55}
    assert actions_fin(page) == ['Fin au marqueur | Partie nulle : marqueur à 11. Selon les seuils du scénario.', 'Fin au marqueur, Brest-Litovsk joué | Hugo gagne : marqueur à 11. Selon les seuils du scénario.']
    T.jouer_ts(page, 12, D)
    assert T.pion(page) == {'valeur': '23', 'sens': 'vers les Empires centraux', 'gauche': 100} and page.locator('.ts-victoire').is_visible()
    T.jouer_ts(page, 12, G)
    r = finir_par(page, 'Brest-Litovsk joué')
    assert r['vainqueurs'] == ['p2'] and r['detail']['fin'] == {'type': 'marqueur', 'variante': 'brest'} and r['detail']['scenario'] == 'campagne', r
    detail_puis_accueil(page, 'Hugo (Centraux) gagne : marqueur à 11.')
    F.nouvelle_partie(page, 'paths of glory', duo, '.jeu-twilight', avant=lambda: option(page, 'Scénario', 'Introduction'))
    T.jouer_ts(page, 1, D)
    assert actions_fin(page) == ['Fin au marqueur | Partie nulle : marqueur à 11. Selon les seuils du scénario.']
    F.abandonner(page)

    # 13 Days : personne ne mène de plus de 5 ; à 0 la lettre personnelle ; la guerre nucléaire.
    F.nouvelle_partie(page, '13 days', duo, '.jeu-twilight'); titre_tient(page)
    assert camps_ecrits(page) == ['USA', 'URSS'] and graduations(page) == ['5', '4', '3', '2', '1', '0', '1', '2', '3', '4', '5']
    assert page.locator('.ts-saisie').get_attribute('data-vide') == 'prestige'
    assert len(actions_fin(page)) == 5 and actions_fin(page)[0] == 'Les USA tiennent la lettre personnelle | Camille gagne'
    T.jouer_ts(page, 7, G)
    assert T.pion(page) == {'valeur': '5', 'sens': 'vers les USA', 'gauche': 0} and not page.locator('.ts-victoire').is_visible()
    T.jouer_ts(page, 2, D)
    assert T.pion(page)['valeur'] == '3' and len(actions_fin(page)) == 4
    F.cap(page, 'e12-bascule-13-days')
    r = finir_par(page, 'Guerre nucléaire des deux côtés')
    assert r['vainqueurs'] == ['p1', 'p2'] and r['scores'] == {'p1': 3, 'p2': -3}, r
    detail_puis_accueil(page, 'Partie nulle : guerre nucléaire, les deux camps perdent.')

    # 1989 : victoire immédiate à 20.
    F.nouvelle_partie(page, '1989', duo, '.jeu-twilight'); titre_tient(page)
    assert camps_ecrits(page) == ['DÉMOCRATE', 'COMMUNISTE'] and len(actions_fin(page)) == 4
    T.jouer_ts(page, 6, D); T.jouer_ts(page, 26, G); F.message(page, '20 points : le Démocrate gagne')
    T.jouer_ts(page, 1, D); F.message(page, 'La partie est finie')
    F.cap(page, 'e12-bascule-1989')
    F.bouton(page, 'Terminer la partie').click(); F.fete_puis_fin(page, 'artifice')
    assert F.scores_fin(page)['scores'] == {'p1': 20, 'p2': -20}
    detail_puis_accueil(page, 'Camille (Démocrate) gagne : le marqueur atteint 20.')

    # Combat Commander : poser le marqueur à la valeur de départ, piste sans bout, reddition.
    F.nouvelle_partie(page, 'combat commander', duo, '.jeu-twilight'); titre_tient(page)
    assert camps_ecrits(page) == ['AXE', 'ALLIÉS'] and graduations(page) == ['40', '30', '20', '10', '0', '10', '20', '30', '40']
    F.bouton(page, 'Menu du jeu').click(); page.locator('.feuille .action', has_text='Poser le marqueur').click(); F.message(page, 'Tape d’abord la case')
    poser(page, 12, 'Alliés')
    assert T.pion(page) == {'valeur': '12', 'sens': 'vers les Alliés', 'gauche': 65} and T.coups(page) == ['Alliés +12']
    T.jouer_ts(page, 50, G); T.jouer_ts(page, 10, G)
    assert T.pion(page) == {'valeur': '48', 'sens': 'vers l’Axe', 'gauche': 0}
    assert actions_fin(page) == ['Fin au marqueur | Camille gagne : 48 vers l’Axe. Une fois révélés les pions d’objectif secrets.',
                                 'Reddition ou dernière unité perdue : l’Axe | Camille perd : Hugo gagne', 'Reddition ou dernière unité perdue : les Alliés | Hugo perd : Camille gagne']
    r = finir_par(page, 'Reddition ou dernière unité perdue : l’Axe')
    assert r['vainqueurs'] == ['p2'] and r['scores'] == {'p1': 48, 'p2': -48}, r
    detail_puis_accueil(page, 'Hugo (Alliés) gagne : reddition ou dernière unité perdue pour l’Axe.')

    # Wilderness War : fin en 1762, mort subite à 11, forteresses ; boutons de camp élargis.
    F.nouvelle_partie(page, 'wilderness war', duo, '.jeu-twilight', avant=lambda: option(page, 'Fin du scénario', '1762'))
    assert camps_ecrits(page) == ['FRANÇAIS', 'BRITANNIQUES'] and page.locator('.jeu-twilight.ts-large').count() == 1
    T.jouer_ts(page, 3, D)
    fins = actions_fin(page)
    assert fins[0] == 'Fin au marqueur | Partie nulle : 3 vers les Britanniques. À la fin du scénario.' and len(fins) == 3 and fins[1].startswith('Les Britanniques tiennent les forteresses | Hugo gagne : toutes les forteresses'), fins
    T.jouer_ts(page, 2, D); assert actions_fin(page)[0].startswith('Fin au marqueur | Hugo gagne : 5 vers les Britanniques')
    T.jouer_ts(page, 6, D); assert page.locator('.ts-victoire').is_visible()
    F.tient(page, 390, 844, ['.ts-piste', '.ts-pour-usa', '.ts-pour-urss', '.pave', '.barre-action'])
    F.cap(page, 'e12-bascule-wilderness')
    r = finir_par(page, 'Les Français atteignent le seuil')
    assert r['vainqueurs'] == ['p1'] and r['detail']['annee'] == '1762', r
    detail_puis_accueil(page, 'Camille (Français) gagne : seuil de l’année atteint.')

    # No Retreat! : on désigne le vainqueur ; le marqueur se pose côté soviétique quand l'initiative change.
    F.nouvelle_partie(page, 'no retreat', duo, '.jeu-twilight')
    assert camps_ecrits(page) == ['AXE', 'SOVIÉTIQUES']
    T.jouer_ts(page, 18, G); poser(page, 12, 'Soviétiques')
    assert T.pion(page) == {'valeur': '12', 'sens': 'vers les Soviétiques', 'gauche': 65} and T.coups(page) == ['Axe +18', 'Soviétiques +30']
    fins = actions_fin(page)
    assert len(fins) == 2 and fins[0].startswith('L’Axe gagne | Camille gagne. Mort subite') and fins[1].startswith('Les Soviétiques gagnent | Hugo gagne. Mort subite'), fins
    F.recharger(page, 'no retreat', '.jeu-twilight')
    assert T.pion(page)['valeur'] == '12'
    r = finir_par(page, 'Les Soviétiques gagnent', 'neige')
    assert r['vainqueurs'] == ['p2'] and r['detail']['fin'] == {'type': 'victoire', 'camp': 'sovietiques'}, r
    detail_puis_accueil(page, 'Hugo (Soviétiques) gagne.')
    nav.close()

    # Petit écran avec encoche : les noms longs tiennent sur leurs boutons.
    nav, ctx, page = F.lancer(p, 320, 568)
    F.insets(page); F.joueurs(page, ['Camille', 'Maximilien'])
    for recherche, capture in (('wilderness war', 'e12-bascule-wilderness-petit'), ('1989', 'e12-bascule-1989-petit'), ('imperial struggle', 'e12-bascule-imperial-petit')):
        F.nouvelle_partie(page, recherche, ['Camille', 'Maximilien'], '.jeu-twilight')
        for n, cote in [(2, D), (4, G), (1, D)]: T.jouer_ts(page, n, cote)
        F.tient(page, 320, 568, ['.ts-piste', '.ts-pour-usa', '.ts-pour-urss', '.pave', '.barre-action'])
        deborde = page.evaluate("[...document.querySelectorAll('.ts-pour-nom')].filter((e) => e.scrollWidth > e.parentElement.clientWidth).map((e) => e.textContent)")
        assert not deborde, deborde
        assert page.evaluate("/[\\u2014\\u2013]/.test(document.body.innerText)") is False
        F.cap(page, capture)
        F.abandonner(page)
    nav.close()

# --- Famille 3, les feuilles à cocher : Qwinto ---
# La feuille : trois rangées décalées, cinq colonnes de trois cases dont une case est un pentagone.
RANGEES_QW = {'orange': [3, 4, 5, 7, 8, 9, 10, 11, 12], 'jaune': [2, 3, 4, 5, 6, 8, 9, 10, 11], 'violet': [1, 2, 3, 4, 6, 7, 8, 9, 10]}
BONUS_QW = [(3, 'violet'), (4, 'orange'), (8, 'orange'), (9, 'jaune'), (10, 'violet')]
# Les deux feuilles dessinées dans la règle : Sarah (décompte : 43 avec deux lancers ratés) et Tim (inscription).
SARAH_QW = {'jaune': {11: 16, 2: 2, 6: 10, 3: 3, 9: 12, 4: 7, 8: 11, 5: 8, 10: 15}, 'orange': {4: 5, 8: 10, 9: 13, 11: 17}, 'violet': {1: 2, 2: 4, 4: 6, 6: 7, 8: 9, 9: 11}}
TIM_QW = {'orange': {3: 3, 8: 10, 9: 12, 12: 16}, 'jaune': {3: 2, 5: 7, 9: 15}, 'violet': {2: 3, 3: 6, 6: 7, 8: 9, 9: 11}}

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()

def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()

def score_qw(feuille, rates=0):
    total = 0
    for r, colonnes in RANGEES_QW.items():
        f = feuille.get(r, {})
        total += f[colonnes[-1]] if len(f) == len(colonnes) else len(f)
    for c, r in BONUS_QW:
        if all(c in feuille.get(x, {}) for x in RANGEES_QW): total += feuille[r][c]
    return total - 5 * rates

def case_qw(page, rangee, colonne):
    """Touche une rangée à l'endroit d'une case : la rangée entière est le bouton, le doigt choisit la case."""
    b = page.locator(f'.qw-case[data-rangee="{rangee}"][data-colonne="{colonne}"]').bounding_box()
    page.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
    page.wait_for_selector(f'.qw-case.choisie[data-rangee="{rangee}"][data-colonne="{colonne}"]')

def touche_qw(page, n): return page.locator('.qw-pave').get_by_role('button', name=str(n), exact=True)

def inscrire_qw(page, feuille):
    for r, nombres in feuille.items():
        for c, n in nombres.items():
            case_qw(page, r, c); touche_qw(page, n).click()
            page.wait_for_selector('.qw-case.choisie', state='detached')

def lu_qw(page):
    """La feuille affichée, relue case par case."""
    return page.evaluate("""() => { const f = {}; for (const c of document.querySelectorAll('.qw-feuille .qw-case')) { const t = c.textContent.trim(); if (t) (f[c.dataset.rangee] ??= {})[c.dataset.colonne] = Number(t); } return f; }""")

def calcul_qw(page): return [t.strip() for t in page.locator('.qw-calcul .num').all_inner_texts()]

def qwinto(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:6])
    noms = TOUS[:3]
    nouvelle_partie(page, 'qwinto', noms, '.jeu-qwinto')
    police(page, 'Grandstander'); insets(page); titre_tient(page)
    assert page.locator('.qw-rangee').count() == 3 and page.locator('.qw-feuille .qw-case').count() == 27 and page.locator('.qw-feuille .qw-case.bonus').count() == 5
    # Les cases d'une même colonne sont à la même abscisse, d'une rangée à l'autre : c'est ce qui fait les colonnes.
    x = page.evaluate("""() => Object.fromEntries([...document.querySelectorAll('.qw-feuille .qw-case')].map((c) => [c.dataset.rangee + c.dataset.colonne, Math.round(c.getBoundingClientRect().left)]))""")
    for c in (3, 4, 8, 9, 10): assert x[f'orange{c}'] == x[f'jaune{c}'] == x[f'violet{c}'], (c, x)
    assert x['jaune2'] == x['violet2'] and x['orange5'] == x['jaune5'] and x['orange12'] > x['jaune11'] > x['violet10']
    tient(page, 390, 844, ['.lc-onglets', '.qw-feuille', '.qw-rates', '.qw-calcul', '.qw-saisie', '.barre-action']); sans_defilement(page, '.qw-corps')
    touches_assez_grandes(page, '.jeu-qwinto button')
    rappel(page, 'pentagone')
    assert 'Touche une case' in page.locator('.qw-saisie').inner_text() and page.locator('.qw-pave').count() == 0
    calme(page); cap(page, 'e12-qwinto-vide')

    # Camille remplit la feuille de Sarah, dans le désordre, et coche deux lancers ratés : 4 + 16 + 6 + 5 + 10 + 12 - 10 = 43
    inscrire_qw(page, {'jaune': SARAH_QW['jaune']})
    message(page, 'Rangée jaune pleine : elle vaut 16 points')
    inscrire_qw(page, {r: f for r, f in SARAH_QW.items() if r != 'jaune'})
    for i in (1, 2): page.get_by_role('button', name=f'Lancer raté {i}', exact=True).click()
    assert score_qw(SARAH_QW, 2) == 43 and totaux(page, '.lc-total') == [43, 0, 0]
    assert calcul_qw(page) == ['4', '16', '6', '', '5', '10', '12', '', '10', '43'], calcul_qw(page)
    assert lu_qw(page) == {r: {str(c): n for c, n in f.items()} for r, f in SARAH_QW.items()}
    calme(page); cap(page, 'e12-qwinto-sarah')
    # Une case choisie : le pavé n'allume que les nombres qui entrent (entre 13 et 17 ici), le reste s'explique
    case_qw(page, 'orange', 10)
    assert 'Orange' in page.locator('.qw-quoi').inner_text() and 'case 7 sur 9' in page.locator('.qw-quoi').inner_text()
    assert page.locator('.qw-pave button').count() == 18
    assert page.evaluate("getComputedStyle(document.querySelector('.qw-pave button')).justifyContent") == 'center'
    assert [t for t in page.locator('.qw-pave button:not(.refuse)').all_inner_texts()] == ['14', '16'], 'entre 13 et 17, sans le 15 de la colonne'
    tient(page, 390, 844, ['.qw-feuille', '.qw-saisie', '.barre-action']); touches_assez_grandes(page, '.jeu-qwinto button')
    calme(page); cap(page, 'e12-qwinto-pave')
    touche_qw(page, 13).click(); message(page, 'les nombres montent de gauche à droite')
    calme(page); touche_qw(page, 15).click(); message(page, 'Le 15 est déjà dans cette colonne')
    assert lu_qw(page)['orange'].get('10') is None
    # Les flèches déplacent le choix d'une case, sans sortir de la rangée ni s'arrêter sur la case manquante
    case_qw(page, 'orange', 5); page.get_by_role('button', name='Case suivante').click()
    assert page.locator('.qw-case.choisie').get_attribute('data-colonne') == '7' and 'case 4 sur 9' in page.locator('.qw-quoi').inner_text()
    case_qw(page, 'orange', 3); assert page.get_by_role('button', name='Case précédente').is_disabled()
    page.get_by_role('button', name='Case suivante').click(); assert 'pentagone' in page.locator('.qw-quoi').inner_text()
    # Toucher la case manquante choisit sa voisine ; retoucher la case choisie referme le pavé
    b = page.locator('.qw-case[data-rangee="orange"][data-colonne="5"]').bounding_box()
    page.mouse.click(b['x'] + b['width'] * 1.3, b['y'] + b['height'] / 2); assert page.locator('.qw-case.choisie').get_attribute('data-colonne') == '5'
    page.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
    page.wait_for_selector('.qw-pave', state='detached')
    # Corriger, effacer, annuler
    case_qw(page, 'orange', 11); assert page.locator('.qw-pave button.actuel').inner_text() == '17'
    touche_qw(page, 18).click(); assert totaux(page, '.lc-total')[0] == 43 and lu_qw(page)['orange']['11'] == 18
    case_qw(page, 'orange', 4); page.get_by_role('button', name='Effacer ce nombre').click()
    assert totaux(page, '.lc-total')[0] == 43 - 1 - 5 and calcul_qw(page)[4] == ''
    annuler(page); annuler(page); assert totaux(page, '.lc-total')[0] == 43 and lu_qw(page)['orange']['11'] == 17
    case_qw(page, 'violet', 3); assert page.get_by_role('button', name='Effacer ce nombre').is_disabled()

    # Hugo remplit la feuille de Tim : deux colonnes pleines (6 et 15), une case où plus rien n'entre
    onglet(page, 'Hugo'); assert page.locator('.qw-pave').count() == 0
    inscrire_qw(page, TIM_QW)
    message(page, 'Colonne pleine : 15 points de bonus')
    assert score_qw(TIM_QW) == 33 and totaux(page, '.lc-total') == [43, 33, 0] and calcul_qw(page) == ['4', '3', '5', '6', '', '', '15', '', '0', '33']
    assert page.locator('.qw-feuille .qw-case.perdue').count() == 1 and page.locator('.qw-case.perdue').get_attribute('data-colonne') == '4'
    calme(page); case_qw(page, 'violet', 4); message(page, 'Plus aucun nombre n’entre dans cette case')
    assert page.locator('.qw-pave button:not(.refuse)').count() == 0
    case_qw(page, 'jaune', 2); assert page.locator('.qw-pave button:not(.refuse)').all_inner_texts() == ['1']
    calme(page); cap(page, 'e12-qwinto-tim')
    # Reprise après rechargement : tout est là, plus rien à annuler
    reprendre(page, 'qwinto', '.jeu-qwinto'); insets(page)
    assert totaux(page, '.lc-total') == [43, 33, 0] and page.locator('.qw-rate.cochee').count() == 2
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la fin : confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Inès coche son quatrième lancer raté : la partie est finie. Toucher le dernier coché le retire.
    onglet(page, 'Inès'); inscrire_qw(page, {'violet': {1: 1, 10: 18}})
    for i in (1, 2, 3, 4): page.get_by_role('button', name=f'Lancer raté {i}', exact=True).click()
    message(page, 'Quatrième lancer raté : la partie est finie')
    assert totaux(page, '.lc-total') == [43, 33, 2 - 20]
    page.get_by_role('button', name='Lancer raté 4', exact=True).click(); assert page.locator('.qw-rate.cochee').count() == 3
    page.get_by_role('button', name='Lancer raté 4', exact=True).click()
    calme(page); cap(page, 'e12-qwinto-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['module'] == 'qwinto' and fin['scores'] == {'p1': 43, 'p2': 33, 'p3': -18} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-qw')
    fiches = page.locator('.detail-qw .lc-fiche')
    assert fiches.count() == 3 and fiches.first.locator('.qw-case').count() == 27 and 'Bonus des colonnes : 5 + 10 + 12' in fiches.first.inner_text()
    assert '2 lancers ratés : −10' in fiches.first.inner_text() and '4 lancers ratés : −20' in fiches.nth(2).inner_text()
    cap(page, 'e12-qwinto-detail')
    # Correction d'une partie passée : Hugo avait un 4 violet de plus (case 1), son total passe à 34
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-qwinto.ecran-fixe')
    onglet(page, 'Hugo'); inscrire_qw(page, {'violet': {1: 1}})
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores'] == {'p1': 43, 'p2': 34, 'p3': -18}
    nav.close()

    # Petit écran, six joueurs : la feuille et le pavé restent entiers ; deux rangées pleines finissent la partie
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:6])
    nouvelle_partie(page, 'qwinto', TOUS[:6], '.jeu-qwinto')
    assert page.locator('.lc-onglet').count() == 6
    pleine = lambda r, depart: {c: depart + i for i, c in enumerate(RANGEES_QW[r])}
    feuille = {'orange': pleine('orange', 5), 'violet': pleine('violet', 10)}
    inscrire_qw(page, feuille)
    message(page, 'Deux rangées pleines : la partie est finie')
    assert score_qw(feuille) == 13 + 18 == 31 and totaux(page, '.lc-total')[0] == 31
    # Le libellé des lancers ratés ne passe pas sous les cases, les nombres du pavé sont au milieu de leur touche
    assert page.evaluate("(() => { const t = document.querySelector('.qw-rates-texte').getBoundingClientRect(); const c = document.querySelector('.qw-rate').getBoundingClientRect(); return t.right <= c.left && document.querySelector('.qw-rates-texte').scrollWidth <= document.querySelector('.qw-rates-texte').clientWidth + 1; })()"), 'libellé des lancers ratés'
    page.locator('.qw-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'e12-qwinto-petit-bas'); page.locator('.qw-corps').evaluate('(e) => { e.scrollTop = 0; }')
    case_qw(page, 'jaune', 6)
    tient(page, 320, 568, ['.lc-onglets', '.qw-feuille', '.qw-saisie', '.barre-action']); touches_assez_grandes(page, '.jeu-qwinto button')
    calme(page); cap(page, 'e12-qwinto-petit')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    assert scores_fin(page)['scores']['p1'] == 31
    nav.close()


# --- Famille 3, les feuilles à cocher : Encore! ---
# La feuille relue sur la règle de l'éditeur : sept rangs de quinze cases, une étoile par colonne.
GRILLE_EN = ['vvvjjjjvbbbojjj', 'ovjvjjoorbboovv', 'bvrvvvvrrrjjovv', 'brrvoobbvvjjorb', 'roooorbbooorrrr', 'rbbrrrrjjorbbbo', 'jjbbbbrjjjvvvoo']
ETOILES_EN = [2, 5, 1, 5, 1, 3, 2, 0, 5, 1, 5, 0, 6, 3, 5]
HAUT_EN = [5, 3, 3, 3, 2, 2, 2, 1, 2, 2, 2, 3, 3, 3, 5]
BAS_EN = [3, 2, 2, 2, 1, 1, 1, 0, 1, 1, 1, 2, 2, 2, 3]
LETTRES_EN = 'ABCDEFGHIJKLMNO'

def toucher_en(page, zone, col, rang, rangs):
    b = page.locator(zone).bounding_box()
    page.mouse.click(b['x'] + b['width'] * (col + 0.5) / 15, b['y'] + b['height'] * (rang + 0.5) / rangs)

def case_en(page, nom):
    """Touche la grille à l'endroit d'une case, écrite « H1 » (colonne, puis rang de 1 en haut à 7 en bas)."""
    toucher_en(page, '.en-grille', LETTRES_EN.index(nom[0]), int(nom[1]) - 1, 7)

def cochees_en(page): return sorted(int(c) for c in page.evaluate("[...document.querySelectorAll('.en-corps .en-case.cochee')].map((c) => c.dataset.case)"))

def calcul_en(page): return [int(t.replace('−', '-')) for t in page.locator('.en-calcul .num').all_inner_texts()]

def encore(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, 'encore', TOUS[:2], '.jeu-encore')
    insets(page); titre_tient(page)
    # La grille affichée est celle de la feuille : couleurs case par case, quinze étoiles, points des colonnes
    assert page.evaluate("[...document.querySelectorAll('.en-grille .en-case')].map((c) => c.dataset.couleur).join('')") == ''.join(GRILLE_EN)
    assert page.evaluate("[...document.querySelectorAll('.en-grille .en-case')].map((c, i) => c.querySelector('.en-etoile') ? i : -1).filter((i) => i >= 0)") == sorted(15 * r + c for c, r in enumerate(ETOILES_EN))
    assert [int(t) for t in page.locator('.en-pied .en-points').all_inner_texts()] == HAUT_EN + BAS_EN
    assert totaux(page, '.lc-total') == [-22, -22] and calcul_en(page) == [0, 0, 8, 30, -22]
    tient(page, 390, 844, ['.lc-onglets', '.en-papier', '.en-couleurs', '.en-jokers', '.en-calcul', '.barre-action']); sans_defilement(page, '.en-corps')
    touches_assez_grandes(page, '.jeu-encore button')
    rappel(page, 'colonne H')
    calme(page); cap(page, 'e12-encore-vide')
    # La première croix part de la colonne H
    case_en(page, 'G1'); message(page, 'Une croix part de la colonne H'); assert cochees_en(page) == []
    calme(page)
    for r in range(1, 8): case_en(page, f'H{r}')
    message(page, 'Colonne H finie : 1 point.')
    assert cochees_en(page) == [15 * r + 7 for r in range(7)] and calcul_en(page) == [1, 0, 8, 28, -19] and totaux(page, '.lc-total') == [-19, -22]
    assert page.locator('.en-pied .en-points.prise').count() == 1 and page.locator('.en-pied .en-points.prise').get_attribute('data-colonne') == 'H'
    # Retoucher une croix la retire : la colonne n'est plus finie ; « Annuler » la remet
    case_en(page, 'H3'); assert calcul_en(page) == [0, 0, 8, 28, -20] and page.locator('.en-pied .en-points.prise').count() == 0
    annuler(page); assert calcul_en(page) == [1, 0, 8, 28, -19]
    # Jokers : toucher la rangée en utilise un, la flèche en rend un
    page.get_by_role('button', name='Utiliser un joker').click(); page.get_by_role('button', name='Utiliser un joker').click()
    assert calcul_en(page)[2] == 6 and page.locator('.en-joker.utilise').count() == 2
    page.get_by_role('button', name='Rendre un joker').click(); assert calcul_en(page) == [1, 0, 7, 28, -20]
    # Une couleur pas finie dit ce qu'il reste ; les points d'une colonne pas finie ne se touchent pas
    calme(page); page.locator('.en-couleur[data-couleur="j"]').click(); message(page, 'Il reste 19 cases jaunes')
    calme(page); toucher_en(page, '.en-pied', 0, 0, 2); message(page, 'La colonne A n’est pas finie')
    calme(page); cap(page, 'e12-encore-debut')

    # Hugo finit la colonne H après Camille : le 1 est barré, il prend le 0 ; au même lancer, il bascule sur le 1
    onglet(page, 'Hugo')
    assert page.locator('.en-pied .en-points.barree').get_attribute('data-colonne') == 'H'
    for r in range(1, 8): case_en(page, f'H{r}')
    message(page, 'Un autre joueur l’avait finie avant')
    assert calcul_en(page) == [0, 0, 8, 28, -20]
    calme(page); toucher_en(page, '.en-pied', 7, 1, 2); message(page, 'Colonne H : 1 point.')
    assert calcul_en(page) == [1, 0, 8, 28, -19]
    calme(page); toucher_en(page, '.en-pied', 7, 0, 2); message(page, 'Colonne H : 0 point.'); assert calcul_en(page)[0] == 0
    # Reprise après rechargement
    reprendre(page, 'encore', '.jeu-encore'); insets(page)
    assert totaux(page, '.lc-total') == [-20, -20] and cochees_en(page) == [15 * r + 7 for r in range(7)]
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la fin : confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Camille coche toute sa feuille, de proche en proche : la deuxième couleur finie annonce la fin
    faites = {15 * r + 7 for r in range(7)}
    voisines = lambda i: [j for j in (i - 15, i + 15, i - 1 if i % 15 else -1, i + 1 if i % 15 != 14 else -1) if 0 <= j < 105]
    fin_dite = False
    while len(faites) < 105:
        for i in range(105):
            if i in faites or not any(v in faites for v in voisines(i)): continue
            toucher_en(page, '.en-grille', i % 15, i // 15, 7); faites.add(i)
            if not fin_dite and page.locator('.message', has_text='Deuxième couleur finie').count(): fin_dite = True
    assert fin_dite, 'la fin de partie n’a pas été annoncée'
    assert cochees_en(page) == list(range(105)) and calcul_en(page) == [sum(HAUT_EN), 25, 7, 0, 41 + 25 + 7] and totaux(page, '.lc-total') == [73, -20]
    assert page.locator('.en-couleur.finie').count() == 5 and page.locator('.en-pied .en-points.prise').count() == 15
    calme(page); cap(page, 'e12-encore-pleine')
    # Hugo voit les cinq 5 barrés, et le nombre du haut de chaque colonne
    onglet(page, 'Hugo'); assert page.locator('.en-bonus b.barree').count() == 5 and page.locator('.en-pied .en-points.barree').count() == 15  # le 1 de la colonne H aussi : Hugo y a pris le 0
    cap(page, 'e12-encore-hugo')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['module'] == 'encore' and fin['scores'] == {'p1': 73, 'p2': -20} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-en')
    fiches = page.locator('.detail-en .lc-fiche')
    assert fiches.count() == 2 and fiches.first.locator('.en-case.cochee').count() == 105 and 'Colonnes 41, couleurs 25' in fiches.first.inner_text()
    assert '14 étoiles non cochées : −28' in fiches.nth(1).inner_text()
    cap(page, 'e12-encore-detail')
    nav.close()

    # Seul, sur petit écran : trente lancers à compter, la feuille reste entière
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:1])
    nouvelle_partie(page, 'encore', TOUS[:1], '.jeu-encore')
    tient(page, 320, 568, ['.lc-onglets', '.en-papier', '.barre-action']); touches_assez_grandes(page, '.jeu-encore button')
    case_en(page, 'H4'); case_en(page, 'G4'); assert cochees_en(page) == [51, 52]
    page.locator('.en-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }')
    assert '0 sur 30' in page.locator('.en-compte').inner_text()
    for _ in range(30): page.get_by_role('button', name='Un lancer de plus').click()
    message(page, 'Trentième lancer : la partie est finie'); assert '30 sur 30' in page.locator('.en-compte').inner_text()
    assert page.locator('.en-corps').evaluate('(e) => e.scrollTop') > 0, 'la feuille est remontée toute seule'
    calme(page); cap(page, 'e12-encore-solo')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    assert scores_fin(page)['scores'] == {'p1': 8 - 30}
    nav.close()

# --- Next Station : London ---

LETTRES_NS = 'ABCDEFGHIJ'
# La feuille de John (règle de l'éditeur, page 6) : 20, 16, 29 et 22 points, 7 passages par des sites, 9 correspondances, 119.
JOHN_NS = {
    'vert': ['D3-A3', 'A3-A4', 'A4-B5', 'B5-C6', 'C6-D7', 'B5-B9', 'B9-A10', 'D3-F1', 'F1-G2'],
    'rose': ['H4-G3', 'G3-G2', 'G2-H1', 'H4-G4', 'G4-F4', 'F4-F5', 'F5-E6'],
    'bleu': ['F8-F5', 'F5-G4', 'G4-J7', 'J7-J8', 'J8-I9', 'I9-J10', 'F8-G9', 'G9-F10', 'F10-E10', 'E10-D10'],
    'violet': ['C6-E4', 'E4-D3', 'E4-F4', 'F4-E5', 'C6-C8', 'C8-D7', 'D7-D8', 'D8-F10', 'F10-F8'],
}

def st_ns(nom): return 10 * (int(nom[1:]) - 1) + LETTRES_NS.index(nom[0])

def toucher_ns(page, nom):
    """Touche le plan à l'endroit d'une station, écrite « D3 » (colonne de A à J, rang de 1 en haut à 10 en bas)."""
    page.locator('.ns-corps').evaluate('(e) => { e.scrollTop = 0; }')
    b = page.locator('.ns-corps .ns-plan').bounding_box()
    page.mouse.click(b['x'] + b['width'] * (LETTRES_NS.index(nom[0]) + 0.5) / 10, b['y'] + b['height'] * (int(nom[1:]) - 0.5) / 10)

def crayon_ns(page, couleur): page.locator(f'.ns-crayon[data-couleur="{couleur}"]').click()

def tracer_ns(page, couleur, sections):
    crayon_ns(page, couleur)
    for s in sections:
        de, vers = s.split('-'); toucher_ns(page, de); toucher_ns(page, vers)

def sections_ns(page, couleur=None): return page.locator('.ns-corps .ns-section' + (f'[data-couleur="{couleur}"]' if couleur else '')).count()

def rang_ns(page, rang): return [t.strip() for t in page.locator(f'.ns-score .ns-val[data-rang="{rang}"]').all_inner_texts()]

def nombre_ns(page, classe): return int(page.locator(f'.ns-score {classe} .num').first.inner_text().replace('−', '-'))

def active_ns(page): return int(page.locator('.ns-corps .ns-active').get_attribute('data-station'))

def station(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, 'next station', TOUS[:2], '.jeu-next-station')
    insets(page); titre_tient(page)
    # Le plan affiché est celui de la feuille : 53 stations, cinq sites, quatre stations de départ, les pointillés
    assert page.locator('.ns-plan .ns-station').count() == 53 and page.locator('.ns-plan .ns-etoile').count() == 5 and page.locator('.ns-plan .ns-station.depart').count() == 4
    assert page.locator('.ns-plan .ns-pointilles').get_attribute('d').count('M') > 100 and page.locator('.ns-objectif').count() == 0 and page.locator('.ns-double').count() == 0
    assert totaux(page, '.lc-total') == [0, 0] and sections_ns(page) == 0
    tient(page, 390, 844, ['.lc-onglets', '.ns-crayons', '.ns-plan', '.barre-action']); touches_assez_grandes(page, '.jeu-next-station button')
    rappel(page, 'Tamise')
    calme(page); cap(page, 'e12-station-vide')
    # Sans crayon, rien ne se trace
    toucher_ns(page, 'D3'); message(page, 'Prends d’abord ton crayon'); assert sections_ns(page) == 0
    calme(page); crayon_ns(page, 'vert')
    assert active_ns(page) == st_ns('D3') and page.locator('.ns-plan .ns-possible').count() == 8
    toucher_ns(page, 'C1'); message(page, 'Pas de liaison directe'); assert sections_ns(page) == 0
    calme(page); cap(page, 'e12-station-depart')
    # La ligne verte de John ; pour repartir de D3, on touche D3 ; F1 se relie seule à D3, la seule station qui l'atteint
    tracer_ns(page, 'vert', JOHN_NS['vert'][:7])
    assert sections_ns(page, 'vert') == 7 and active_ns(page) == st_ns('A10')
    toucher_ns(page, 'F1'); assert sections_ns(page, 'vert') == 8 and active_ns(page) == st_ns('F1')
    toucher_ns(page, 'G2')
    assert [rang_ns(page, r)[0] for r in ('quartiers', 'stations', 'tamise', 'total')] == ['6', '3', '2', '20'] and totaux(page, '.lc-total') == [20 + 2, 0]
    # La gomme retire la dernière section, « Annuler » la remet
    page.get_by_role('button', name='Effacer la dernière section').click()
    # (sans G2, la ligne garde ses 6 quartiers et ses 3 stations de l'ouest : 20 points, mais un seul site)
    assert sections_ns(page, 'vert') == 8 and rang_ns(page, 'total')[0] == '20' and active_ns(page) == st_ns('F1') and page.locator('.ns-score .ns-symbole.coche').count() == 1
    annuler(page); assert sections_ns(page, 'vert') == 9 and page.locator('.ns-score .ns-symbole.coche').count() == 2
    for couleur in ('rose', 'bleu', 'violet'): tracer_ns(page, couleur, JOHN_NS[couleur])
    assert sections_ns(page) == 35
    assert rang_ns(page, 'quartiers') == ['6', '4', '5', '5'] and rang_ns(page, 'stations') == ['3', '4', '5', '4'] and rang_ns(page, 'tamise') == ['2', '0', '4', '2']
    assert rang_ns(page, 'total') == ['20', '16', '29', '22'] and nombre_ns(page, '.ns-somme') == 87
    assert page.locator('.ns-score .ns-symbole.coche').count() == 7 and nombre_ns(page, '.ns-tourisme') == 14
    assert [t.strip() for t in page.locator('.ns-score .ns-nb').all_inner_texts()] == ['9', '0', '0'] and nombre_ns(page, '.ns-echanges') == 18
    assert nombre_ns(page, '.ns-final') == 20 + 16 + 29 + 22 + 14 + 18 == 119 and totaux(page, '.lc-total') == [119, 0]
    assert page.locator('.ns-plan .ns-station.correspondance').count() == 9
    calme(page); cap(page, 'e12-station-john')
    page.locator('.ns-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'e12-station-john-score')

    # Hugo : une liaison ne sert qu'une fois, deux sections ne se croisent pas
    onglet(page, 'Hugo'); assert sections_ns(page) == 0
    tracer_ns(page, 'violet', ['C6-E4'])
    tracer_ns(page, 'vert', ['D3-E4'])
    toucher_ns(page, 'C6'); message(page, 'déjà tracée'); assert sections_ns(page) == 2
    calme(page); tracer_ns(page, 'bleu', ['F8-F5', 'F5-E6'])
    toucher_ns(page, 'C4'); message(page, 'croiserait'); assert sections_ns(page) == 4
    # violet 2 × 1 + 2, vert 2 × 1, bleu 2 × 2 + 2 ; E4 est une correspondance à deux lignes
    assert rang_ns(page, 'total')[:3] == ['4', '2', '6'] and nombre_ns(page, '.ns-echanges') == 2 and totaux(page, '.lc-total') == [119, 4 + 2 + 6 + 2]
    # Reprise après rechargement : le crayon repris est celui de la dernière ligne commencée
    reprendre(page, 'next station', '.jeu-next-station'); insets(page)
    assert totaux(page, '.lc-total') == [119, 14] and sections_ns(page) == 35
    assert page.locator('.ns-crayon[aria-pressed="true"]').get_attribute('data-couleur') == 'violet'
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la fin : Hugo n'a que trois lignes
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    onglet(page, 'Hugo'); tracer_ns(page, 'rose', ['H4-G4'])
    assert totaux(page, '.lc-total') == [119, 16]
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'train')
    fin = scores_fin(page)
    assert fin['module'] == 'next-station-london' and fin['scores'] == {'p1': 119, 'p2': 16} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-ns')
    fiches = page.locator('.detail-ns .lc-fiche')
    assert fiches.count() == 2 and fiches.first.locator('.ns-section').count() == 35 and 'Lignes : 87' in fiches.first.inner_text() and '7 passages' in fiches.first.inner_text()
    cap(page, 'e12-station-detail')
    nav.close()

    # Seul, sur petit écran, avec le mode avancé : deux objectifs communs, la station double
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:1])
    nouvelle_partie(page, 'next station', TOUS[:1], '.jeu-next-station', avant=lambda: (option(page, 'Objectifs communs', 'Avec'), option(page, 'Pouvoirs de crayon', 'Avec')))
    insets(page, 20, 0); titre_tient(page)
    tient(page, 320, 568, ['.lc-onglets', '.ns-crayons', '.ns-plan', '.barre-action']); touches_assez_grandes(page, '.jeu-next-station button')
    assert page.locator('.ns-objectif').count() == 5 and page.locator('.ns-double').count() == 1
    tracer_ns(page, 'rose', ['H4-G4', 'G4-F4'])
    assert rang_ns(page, 'total')[0] == '4'
    page.get_by_role('button', name='Station double').click()
    assert page.locator('.ns-plan .ns-x2').count() == 1 and rang_ns(page, 'stations')[0] == '3' and rang_ns(page, 'total')[0] == '6'
    calme(page); cap(page, 'e12-station-petit')
    page.locator('.ns-objectif', has_text='5 sites').click(); page.locator('.ns-objectif', has_text='6 traversées').click()
    page.locator('.ns-objectif', has_text='13 quartiers').click(); message(page, 'Deux objectifs')
    assert page.locator('.ns-objectif[aria-pressed="true"]').count() == 2 and nombre_ns(page, '.ns-final') == 6 + 1
    # Six traversées : l'objectif est atteint, 10 points
    calme(page); tracer_ns(page, 'bleu', ['F8-F5', 'F5-H7', 'H7-H6', 'H6-I5', 'I5-I8'])
    tracer_ns(page, 'rose', ['H4-H6'])
    assert sections_ns(page, 'rose') == 3 and page.locator('.ns-objectif.atteint').count() == 0, 'cinq traversées'
    tracer_ns(page, 'violet', ['C6-E4'])
    assert page.locator('.ns-objectif.atteint').count() == 1 and nombre_ns(page, '.ns-bonus') == 10
    page.locator('.ns-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); calme(page); cap(page, 'e12-station-petit-score')
    nav.close()

# --- Les Châteaux de Bourgogne : Le Jeu de Dés ---
BD = ('bourgogne', 'les-chateaux-de-bourgogne-le-jeu-de-des')
RANGS_BD = [4, 5, 6, 7, 6, 5, 4]
BLEU_BD = [(16, 5), (17, 6), (5, 1), (0, 5), (1, 6), (24, 1), (25, 5), (30, 6)]

def centre_bd(i):
    """Centre d'une case du duché, en parts de sa largeur et de sa hauteur (cases de 0 à 36, de gauche à droite et de haut en bas)."""
    rang = 0
    while i >= RANGS_BD[rang]: i -= RANGS_BD[rang]; rang += 1
    cote = 3 ** 0.5 * 10
    return ((2 * i + 7 - RANGS_BD[rang] + 1) * cote / 2 + 1.5) / (7 * cote + 3), (10 + 15 * rang + 1.5) / 113

def toucher_bd(page, i):
    page.locator('.bd-corps').evaluate('(e) => { e.scrollTop = 0; }')
    b = page.locator('.bd-corps .bd-duche').bounding_box()
    x, y = centre_bd(i)
    page.mouse.click(b['x'] + b['width'] * x, b['y'] + b['height'] * y)

def face_bd(page, n): page.locator('.bd-pave').get_by_role('button', name=f'Inscrire {n}', exact=True).click()

def remplir_bd(page, coups):
    for i, v in coups:
        toucher_bd(page, i); face_bd(page, v)
        assert nombre_bd(page, i) in (str(v), 'x'), (i, v, nombre_bd(page, i))

def nombre_bd(page, i):
    """Nombre inscrit dans une case ; « x » pour un château coché, None pour une case vide."""
    c = page.locator(f'.bd-corps .bd-case[data-case="{i}"]')
    if c.locator('.bd-coche').count(): return 'x'
    return c.locator('.bd-nombre').text_content() if c.locator('.bd-nombre').count() else None

def lancer_bd(page, n=1): page.get_by_role('button', name=('Double sablier' if n == 2 else 'Un sablier') + ' : manche suivante', exact=False).click()

def jetons_bd(page): return [int(t) for t in page.locator('.bd-jeton .bd-nb').all_inner_texts()]

def sous_totaux_bd(page): return [int(t.replace('−', '-')) for t in page.locator('.bd-sous-total .num').all_inner_texts()]

def allumees_bd(page): return [k + 1 for k, c in enumerate(page.locator('.bd-pave .bd-face').evaluate_all('(l) => l.map((b) => b.className)')) if 'eteint' not in c]

def prime_bd(page, terrain): return page.locator(f'.bd-prime[data-terrain="{terrain}"] .bd-valeur').evaluate_all('(l) => l.map((v) => v.className.includes("gagnee") ? "gagnee" : v.className.includes("partie") ? "partie" : "libre")')

def bourgogne(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, BD, TOUS[:2], '.jeu-bourgogne-des')
    insets(page); titre_tient(page)
    # Le duché A : 37 cases, quatre châteaux et leur carré, trois colonnes de dix sabliers
    assert page.locator('.bd-duche .bd-case').count() == 37 and page.locator('.bd-duche .bd-carre').count() == 4 and page.locator('.bd-colonnes .bd-sablier').count() == 30
    assert [page.locator(f'.bd-duche .bd-case[data-terrain="{t}"]').count() for t in ('violet', 'gris', 'bleu', 'orange', 'vert', 'jaune')] == [7, 4, 6, 9, 4, 7]
    assert totaux(page, '.lc-total') == [0, 0] and jetons_bd(page) == [0, 0, 0, 0] and allumees_bd(page) == []
    tient(page, 390, 844, ['.lc-onglets', '.bd-temps', '.bd-duche', '.bd-pave', '.bd-secours', '.bd-bonus', '.barre-action']); touches_assez_grandes(page, '.jeu-bourgogne-des button')
    rappel(page, 'dé Sablier')
    calme(page); cap(page, 'e12-bourgogne-vide')
    # Rien avant le château de départ
    toucher_bd(page, 16); message(page, 'Marque d’abord ton château de départ'); calme(page)
    face_bd(page, 5); message(page, 'Marque d’abord ton château de départ'); calme(page)
    toucher_bd(page, 26); message(page, 'Château de départ marqué'); assert jetons_bd(page) == [1, 0, 0, 0] and totaux(page, '.lc-total') == [1, 0]
    # Tant qu'aucune case n'est remplie, on change de château
    toucher_bd(page, 10); assert jetons_bd(page) == [0, 0, 1, 0] and page.locator('.bd-case.depart').get_attribute('data-case') == '10' and nombre_bd(page, 26) is None
    onglet(page, 'Hugo'); toucher_bd(page, 10); assert totaux(page, '.lc-total') == [1, 1]
    onglet(page, 'Camille'); calme(page)
    lancer_bd(page); message(page, 'Manche 1, phase I.'); assert page.locator('.bd-sablier.coche').count() == 1
    # Une case loin des cases marquées, puis un fleuve : seuls le 5 et le 6 restent allumés
    calme(page); toucher_bd(page, 0); message(page, 'ne touche encore aucune case'); calme(page)
    toucher_bd(page, 16); assert page.locator('.bd-case.choisie').get_attribute('data-case') == '16' and allumees_bd(page) == [5, 6]
    calme(page); cap(page, 'e12-bourgogne-choisie')
    face_bd(page, 3); message(page, 'Un fleuve prend un 5 ou un 6'); assert nombre_bd(page, 16) is None
    face_bd(page, 5); assert nombre_bd(page, 16) == '5' and allumees_bd(page) == []
    calme(page); toucher_bd(page, 17); face_bd(page, 6); message(page, 'Fleuve fini : 4 points, bonus marchandise.')
    assert totaux(page, '.lc-total') == [5, 1] and jetons_bd(page) == [0, 0, 2, 0]
    # La gomme retire le dernier coup, « Annuler » le remet
    page.get_by_role('button', name='Effacer le dernier coup').click(); assert nombre_bd(page, 17) is None and totaux(page, '.lc-total') == [1, 1]
    annuler(page); assert nombre_bd(page, 17) == '6' and totaux(page, '.lc-total') == [5, 1]
    # Une ville de quatre cases : tous les nombres diffèrent
    calme(page); remplir_bd(page, [(5, 2), (4, 1), (9, 3)])
    toucher_bd(page, 15); assert allumees_bd(page) == [4, 5, 6]
    face_bd(page, 1); message(page, 'déjà dans cette ville'); calme(page)
    face_bd(page, 4); message(page, 'Ville finie : 13 points, bonus ouvrier.')
    assert totaux(page, '.lc-total') == [18, 1] and jetons_bd(page) == [0, 0, 2, 1]
    # Les bonus : un ouvrier se barre, une marchandise se vend au double
    calme(page); page.locator('.bd-jeton[data-bonus="ouvrier"]').click(); message(page, 'Ouvrier utilisé'); assert jetons_bd(page) == [0, 0, 2, 0]
    calme(page); page.locator('.bd-jeton[data-bonus="ouvrier"]').click(); message(page, 'Pas de bonus ouvrier')
    calme(page); page.locator('.bd-jeton[data-bonus="marchandise"]').click(); message(page, 'se vendent seules')
    calme(page); lancer_bd(page, 2); message(page, 'Manche 2, phase I. Double : 3 marchandises vendues.')
    assert totaux(page, '.lc-total') == [22, 3] and jetons_bd(page) == [0, 2, 0, 0] and page.locator('.bd-sablier.coche').count() == 3
    # Un pâturage : le même nombre partout, compté double ; un château : un nombre voisin
    calme(page); remplir_bd(page, [(11, 4)])
    toucher_bd(page, 12); assert allumees_bd(page) == [4]
    face_bd(page, 4); message(page, 'Pâturage fini, compté double : 8 points.'); assert totaux(page, '.lc-total') == [30, 3]
    calme(page); toucher_bd(page, 13); assert allumees_bd(page) == [4]
    face_bd(page, 4); message(page, 'Château fini : 1 point, bonus argent.')
    assert nombre_bd(page, 13) == 'x' and totaux(page, '.lc-total') == [31, 3] and jetons_bd(page) == [0, 3, 0, 0]
    # Le château voisin du fleuve prend un 5 ou un 6 ; toucher de nouveau la case la lâche
    calme(page); toucher_bd(page, 23); assert allumees_bd(page) == [5, 6]
    face_bd(page, 1); message(page, 'Un château prend un nombre déjà inscrit'); assert nombre_bd(page, 23) is None
    toucher_bd(page, 23); assert page.locator('.bd-case.choisie').count() == 0 and allumees_bd(page) == []
    calme(page); page.get_by_role('button', name='Rien à remplir').click(); message(page, 'un ouvrier entouré'); assert jetons_bd(page) == [0, 3, 0, 1]
    # Un sablier touché par erreur se retire en touchant les colonnes du temps, sa vente avec lui
    calme(page); lancer_bd(page, 2); message(page, 'Manche 3, phase I. Double : aucune marchandise à vendre.'); assert page.locator('.bd-sablier.coche').count() == 5
    calme(page); page.locator('.bd-colonnes').click(); assert 'Retirer le dernier lancer' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Retirer').click(); page.wait_for_selector('.fenetre', state='detached')
    assert page.locator('.bd-sablier.coche').count() == 3 and totaux(page, '.lc-total') == [31, 3]
    # Les six cases bleues : la grande prime à Camille
    calme(page); remplir_bd(page, [(0, 5), (1, 6), (24, 1), (25, 5)])
    toucher_bd(page, 30); face_bd(page, 6); message(page, 'Fleuves : couleur finie, prime de 4 points.')
    assert totaux(page, '.lc-total') == [43, 3] and prime_bd(page, 'bleu') == ['gagnee', 'partie'] and prime_bd(page, 'orange') == ['libre', 'libre']
    assert page.locator('.bd-prime[data-terrain="bleu"] .bd-pastille').inner_text() == '6/6'
    calme(page); cap(page, 'e12-bourgogne-camille')
    page.locator('.bd-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'e12-bourgogne-camille-score')
    # Hugo finit le bleu une manche plus tard : la petite prime
    onglet(page, 'Hugo'); lancer_bd(page); message(page, 'Manche 3, phase I.')
    calme(page); remplir_bd(page, BLEU_BD)
    assert totaux(page, '.lc-total') == [43, 3 + 12 + 2] and prime_bd(page, 'bleu') == ['partie', 'gagnee'] and jetons_bd(page) == [0, 1, 3, 0]
    calme(page); lancer_bd(page, 2); message(page, 'Manche 4, phase I. Double : 5 marchandises vendues.')
    assert totaux(page, '.lc-total') == [47, 23] and jetons_bd(page) == [0, 4, 0, 0]
    calme(page); lancer_bd(page, 2); message(page, 'Double : aucune marchandise à vendre.')
    calme(page); lancer_bd(page, 2); message(page, 'Dernière manche de la phase I.')
    assert page.locator('.bd-phase.pleine').count() == 1 and page.locator('.bd-phase.en-jeu .bd-chiffre').inner_text() == 'II'
    # En phase II, un monastère de deux cases ne vaut plus que 3 points
    calme(page); lancer_bd(page); message(page, 'Manche 7, phase II.')
    onglet(page, 'Camille'); calme(page); toucher_bd(page, 18); assert allumees_bd(page) == [1, 2]
    face_bd(page, 2); message(page, 'Monastère fini : 3 points, bonus moine.')
    assert totaux(page, '.lc-total') == [50, 23] and sous_totaux_bd(page) == [47, 3, 0, 50] and jetons_bd(page) == [1, 5, 0, 1]
    assert 'Départ 1 · Régions 37 · Ventes 8 · Primes 4' in page.locator('.bd-ligne').inner_text()
    # Reprise après rechargement
    reprendre(page, BD, '.jeu-bourgogne-des'); insets(page)
    assert totaux(page, '.lc-total') == [50, 23] and nombre_bd(page, 18) == '2' and page.locator('.bd-sablier.coche').count() == 11
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la fin, puis les deux dernières phases
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    for _ in range(10): calme(page); lancer_bd(page, 2)
    message(page, 'Dernière manche de la partie.')
    assert page.locator('.bd-sablier.coche').count() == 30 and page.locator('.bd-lancer.eteint').count() == 2 and totaux(page, '.lc-total') == [50, 23]
    calme(page); lancer_bd(page); message(page, 'Les trois phases sont jouées')
    calme(page); page.locator('.bd-corps').evaluate('(e) => { e.scrollTop = 0; }'); cap(page, 'e12-bourgogne-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['module'] == BD[1] and fin['scores'] == {'p1': 50, 'p2': 23} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-bd')
    fiches = page.locator('.detail-bd .lc-fiche')
    assert fiches.count() == 2 and fiches.first.locator('.bd-nombre').count() == 14 and fiches.first.locator('.bd-coche').count() == 2 and 'Phases : I 47, II 3, III 0.' in fiches.first.inner_text()
    assert 'primes de couleur 4 (fleuves 4)' in fiches.first.inner_text() and '1 moine, 5 argent, 1 ouvrier' in fiches.first.inner_text()
    cap(page, 'e12-bourgogne-detail')
    nav.close()

    # Seul, sur petit écran : huit manches par phase, une case par lancer
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:1])
    nouvelle_partie(page, BD, TOUS[:1], '.jeu-bourgogne-des')
    insets(page, 20, 0); titre_tient(page)
    tient(page, 320, 568, ['.lc-onglets', '.bd-temps', '.bd-duche', '.bd-pave', '.barre-action']); touches_assez_grandes(page, '.jeu-bourgogne-des button')
    assert page.locator('.bd-colonnes .bd-sablier').count() == 24
    toucher_bd(page, 26); assert jetons_bd(page) == [1, 0, 0, 0]
    lancer_bd(page, 2); message(page, 'Manche 1, phase I. Double : aucune marchandise à vendre.'); assert page.locator('.bd-sablier.coche').count() == 1
    calme(page); remplir_bd(page, [(25, 5), (30, 6)]); assert totaux(page, '.lc-total') == [5] and jetons_bd(page) == [1, 0, 1, 0]
    calme(page); lancer_bd(page, 2); message(page, 'Double : 1 marchandise vendue.'); assert totaux(page, '.lc-total') == [7] and jetons_bd(page) == [1, 1, 0, 0]
    calme(page); toucher_bd(page, 31); assert allumees_bd(page) == [1, 2]
    cap(page, 'e12-bourgogne-petit')
    page.locator('.bd-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'e12-bourgogne-petit-score')
    nav.close()

def principal():
    voulus = sys.argv[1:] or ['londres', 'newyork', 'monde', 'allemagne', 'marklin', 'origins', 'roll', 'bascules', 'qwinto', 'encore', 'station', 'bourgogne']
    with sync_playwright() as p:
        for nom, parcours in (('londres', londres), ('newyork', newyork), ('monde', monde), ('allemagne', allemagne), ('marklin', marklin), ('origins', origins), ('roll', roll), ('bascules', bascules), ('qwinto', qwinto), ('encore', encore), ('station', station), ('bourgogne', bourgogne)):
            if nom in voulus: parcours(p); print(nom, ': passé')
    assert not erreurs and not F.erreurs and not T.erreurs, erreurs + F.erreurs + T.erreurs
    print('Étape 12 : tout est passé, console sans erreur.')

principal()
