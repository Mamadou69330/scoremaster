# QE, Cléopâtre et la Société des Architectes, New Angeles (étape 12, famille 7), joués par Claude dans un navigateur à
# la taille d'un iPhone, sur l'écran des portefeuilles. QE à quatre : l'exemple de la règle (45 points), les très
# grands nombres, la dépense exigée, le plus dépensier éliminé, fin, détail ; puis à cinq (l'État, les autres barèmes).
# Cléopâtre à trois : corruption calculée, le plus corrompu livré au crocodile. New Angeles à cinq : la menace, une
# société et une carte Rival par joueur (uniques), plusieurs vainqueurs ; puis à quatre, la menace à 25 : défaite.
# Enfin les petits écrans (320 × 568, 375 × 667). Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : qe, cleopatre, angeles, petits (tous par défaut).
import os, sys
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'valeurs-communes.py'), encoding='utf-8').read().rsplit('\ndef dogs(p):', 1)[0], 'valeurs-communes.py', 'exec'), globals())

FINE = chr(0xA0)
def bouton(page, nom): return page.get_by_role('button', name=nom, exact=True)
def pastilles(page): return {t.get_attribute('data-cle').split(':')[-1]: t.locator('.pf-points').inner_text().replace('−', '-') for t in page.locator('.pf-tuile', has=page.locator('.pf-points')).all()}
def bilans(page): return [t.replace('−', '-') for t in page.locator('.pf-bilan').all_inner_texts()]
def consigne(page): return page.locator('.ld-consigne').inner_text().replace('\n', ' ')
def barres(page): return page.locator('.lc-onglet.pf-hors .ell').all_text_contents()
def meneurs(page): return page.locator('.lc-onglet.en-tete .ell').all_text_contents()
def prendre(page, ligne, nom): cle(page, f'ligne:{ligne}').click(); jeton(page, nom).click()
def fin_de(page):
    return page.evaluate("import('./js/contexte.js').then((m) => { const p = m.app.depot.parties()[0]; return { etat: p.etat, module: p.module, scores: p.resultat?.scores, rangs: p.resultat?.rangs, vainqueurs: p.resultat?.vainqueurs, detail: p.detail }; })")
def saisir(page, nom, lignes=None, parts=None, jetons=None):
    onglet(page, nom)
    for t, n in (lignes or {}).items(): ecrire(page, f'ligne:{t}', n)
    for t, n in (jetons or {}).items(): prendre(page, t, n)
    for t, n in (parts or {}).items(): ecrire(page, f'parts:parts:{t}', n)
def fermer_detail(page):
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Fermer').click()

def j_qe(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    a, b, c, d, e = TOUS[:5]
    nouvelle_partie(page, 'qe', [a, b, c, d], JEU)
    # Pas de valeur commune : pas d'onglet de table ; quatre secteurs à quatre joueurs.
    assert page.locator('.pf-table').count() == 0 and choisi(page) == a and active(page) == 'ligne:compagnies'
    assert noms_tuiles(page) == ['Compagnies', 'Mises à zéro', 'Sa nation', 'Jeton', 'Dépensé', 'Agricole', 'Logement', 'Finance', 'Industrie'], noms_tuiles(page)
    assert intertitres(page) == ['COMPAGNIES PAR SECTEUR'] and consigne(page) == 'Bilan de Camille Points, secteurs, dépenses', consigne(page)
    rappel(page, 'Le plus dépensé est éliminé')
    # L'exemple de la règle : 13 + 6 + 3 + 6 + 3 + 8 = 39, puis 6 pour le moins dépensé.
    saisir(page, a, {'compagnies': 13, 'zeros': 3, 'nation': 2})
    assert pastilles(page) == {'zeros': '+6', 'nation': '+3'}, pastilles(page)
    cle(page, 'ligne:jeton').click(); assert consigne(page) == 'Bilan de Camille Son jeton Secteur' and page.locator('.pf-jeton').count() == 4
    jeton(page, 'Industrie').click()
    assert nombre_de(page, 'ligne:jeton') == '+1' and regle(page, 'ligne:jeton') == 'Industrie'
    saisir(page, a, parts={'agriculture': 3, 'logement': 2, 'finance': 1})
    assert pastilles(page) == {'zeros': '+6', 'nation': '+3', 'agriculture': '+6', 'logement': '+3', 'finance': '0'}, pastilles(page)
    assert bilans(page) == ['Diversification +8'], bilans(page)
    assert lus(page) == [39, None, None, None], lus(page)
    # Un total dépensé : court sur la tuile, en entier dans la consigne ; quinze chiffres au plus.
    cle(page, 'ligne:depense').click(); assert consigne(page) == 'Bilan de Camille Total des enchères gagnées'
    taper(page, [100]); assert nombre_de(page, 'ligne:depense') == '100' and consigne(page) == 'Bilan de Camille 100'
    saisir(page, b, {'compagnies': 5, 'depense': 12500})
    assert nombre_de(page, 'ligne:depense') == '12,5 k' and consigne(page) == f'Bilan de Hugo 12{FINE}500', consigne(page)
    saisir(page, c, {'compagnies': 4, 'depense': 300})
    # La dépense de Yanis manque : ni prime ni élimination, et la partie ne se termine pas.
    saisir(page, d, {'compagnies': 18})
    assert lus(page) == [39, 5, 4, 18] and barres(page) == [] and meneurs(page) == [a], (lus(page), barres(page), meneurs(page))
    terminer(page); message(page, 'Il manque le total dépensé de Yanis'); assert choisi(page) == d and active(page) == 'ligne:depense'
    taper(page, ['999999999999999']); assert nombre_de(page, 'ligne:depense') == '9,9e14'
    taper(page, [9]); assert nombre_de(page, 'ligne:depense') == '9,9e14', 'un seizième chiffre ne s’écrit pas'
    ecrire(page, 'ligne:depense', 2500000000)
    assert nombre_de(page, 'ligne:depense') == '2,5 Md' and consigne(page) == f'Bilan de Yanis 2{FINE}500{FINE}000{FINE}000', consigne(page)
    # Yanis a le plus dépensé : éliminé, son onglet est barré ; Camille, la moins dépensière, prend 6 points.
    assert bilans(page) == ['Éliminé : a le plus dépensé'] and barres(page) == [d] and meneurs(page) == [a], (bilans(page), barres(page))
    assert lus(page) == [45, 5, 4, 18], lus(page)
    controle(page, 'QE, bilan de Yanis', 390, 844, 'sg-qe-yanis')
    onglet(page, a); assert bilans(page) == ['Diversification +8, Le moins dépensé +6'], bilans(page)
    cle(page, 'ligne:jeton').click(); controle(page, 'QE, jeton de Camille', 390, 844, 'sg-qe-jeton')
    cle(page, 'ligne:compagnies').click(); insets(page); page.wait_for_timeout(200)
    controle(page, 'QE, bilan de Camille', 390, 844, 'sg-qe-camille')
    reprendre(page, 'qe', JEU); assert lus(page) == [45, 5, 4, 18] and barres(page) == [d]
    calme(page); terminer(page); fete_puis_fin(page, 'pieces')
    fin = fin_de(page)
    assert fin['module'] == 'qe' and fin['scores'] == {'p1': 45, 'p2': 5, 'p3': 4, 'p4': 18} and fin['vainqueurs'] == ['p1'], fin
    assert fin['rangs'] == {'p1': 1, 'p2': 2, 'p3': 3, 'p4': 4} and fin['detail']['tablee'] == 4, fin
    print('QE :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    assert 'le plus dépensier est éliminé' in page.locator('.fin-tete p').last.inner_text(), page.locator('.fin-tete').inner_text()
    cap(page, 'sg-qe-fin')
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').count() == 0
    fiches = [f.replace('−', '-') for f in page.locator('.detail-pf .lc-fiche').all_inner_texts()]
    assert 'Camille' in fiches[0] and 'Mises à zéro × 3' in fiches[0] and 'Sa nation × 2' in fiches[0] and 'Jeton : Industrie' in fiches[0] and 'Diversification' in fiches[0] and 'Le moins dépensé' in fiches[0] and 'Dépensé : 100' in fiches[0], fiches[0]
    assert 'Agricole × 3' in fiches[0] and 'Logement × 2' in fiches[0], fiches[0]
    assert 'Yanis' in fiches[3] and 'Éliminé : a le plus dépensé.' in fiches[3] and f'Dépensé : 2{FINE}500{FINE}000{FINE}000' in fiches[3], fiches[3]
    cap(page, 'sg-qe-detail')
    fermer_detail(page)
    # À cinq : l'État en plus, et les barèmes de cinq joueurs ; deux joueurs à égalité au plus dépensé sont éliminés.
    nouvelle_partie(page, 'qe', [a, b, c, d, e], JEU)
    assert noms_tuiles(page)[5:] == ['Agricole', 'Logement', 'Finance', 'Industrie', 'État'], noms_tuiles(page)
    saisir(page, a, {'compagnies': 6, 'nation': 2, 'depense': 10}, {'agriculture': 2, 'logement': 1, 'finance': 1, 'industrie': 1}, {'jeton': 'État'})
    assert pastilles(page) == {'nation': '+6', 'agriculture': '+6', 'logement': '0', 'finance': '0', 'industrie': '0'}, pastilles(page)
    for x, n in ((b, 20), (c, 30), (d, 50), (e, 50)): saisir(page, x, {'compagnies': 9, 'depense': n})
    assert lus(page) == [6 + 6 + 6 + 17 + 7, 9, 9, 9, 9] and barres(page) == [d, e], (lus(page), barres(page))
    onglet(page, a); assert bilans(page) == ['Diversification +17, Le moins dépensé +7'], bilans(page)
    controle(page, 'QE à cinq, bilan de Camille', 390, 844, 'sg-qe-cinq')
    calme(page); terminer(page); fete_puis_fin(page, 'pieces')
    fin = fin_de(page)
    assert fin['vainqueurs'] == ['p1'] and fin['rangs'] == {'p1': 1, 'p2': 2, 'p3': 3, 'p4': 4, 'p5': 4}, fin
    ctx.close(); nav.close()

def j_cleopatre(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:3])
    a, b, c = TOUS[:3]
    nouvelle_partie(page, 'cleopatre', [a, b, c], JEU)
    assert page.locator('.pf-table').count() == 0 and choisi(page) == a and active(page) == 'ligne:talents'
    assert noms_tuiles(page) == ['Talents', 'Marchands', 'Amulettes', 'Cartes', 'Sanctuaires'], noms_tuiles(page)
    assert intertitres(page) == [] and page.locator('.pf-vide').count() == 0 and consigne(page) == 'Trésor de Camille Talents, puis corruption', consigne(page)
    rappel(page, 'Le crocodile')
    # Camille : 31 talents et 2 marchands ; 6 amulettes, 2 cartes corrompues, 3 cases de sanctuaire : 5 amulettes.
    saisir(page, a, {'talents': 31, 'marchands': 2, 'amulettes': 6})
    assert consigne(page) == 'Trésor de Camille Cachées sous sa pyramide'
    saisir(page, a, {'cartes': 2}); assert consigne(page) == 'Trésor de Camille En main : + 1 amulette' and bilans(page) == ['Livré au crocodile : 8 amulettes']
    saisir(page, a, {'sanctuaires': 3}); assert consigne(page) == 'Trésor de Camille − 1 amulette par case', consigne(page)
    assert bilans(page) == ['Livré au crocodile : 5 amulettes'] and pastilles(page) == {'marchands': '+6'}, (bilans(page), pastilles(page))
    saisir(page, b, {'talents': 28, 'amulettes': 1, 'sanctuaires': 4}); assert bilans(page) == [], 'les sanctuaires effacent sa corruption'
    saisir(page, c, {'cartes': 1}); assert bilans(page) == ['Corruption : 1 amulette'], bilans(page)
    terminer(page); message(page, 'Il manque les talents d’Inès'); assert choisi(page) == c and active(page) == 'ligne:talents'
    taper(page, [12])
    assert lus(page) == [37, 28, 12] and barres(page) == [a] and meneurs(page) == [b], (lus(page), barres(page), meneurs(page))
    controle(page, 'Cléopâtre, trésor d’Inès', 390, 844, 'sg-cleo-ines')
    onglet(page, a); insets(page); page.wait_for_timeout(200)
    controle(page, 'Cléopâtre, trésor de Camille', 390, 844, 'sg-cleo-camille')
    reprendre(page, 'cleopatre', JEU); assert lus(page) == [37, 28, 12] and barres(page) == [a]
    calme(page); terminer(page); fete_puis_fin(page, 'soleil')
    fin = fin_de(page)
    assert fin['module'] == 'cleopatre-et-la-societe-des-architectes' and fin['scores'] == {'p1': 37, 'p2': 28, 'p3': 12} and fin['vainqueurs'] == ['p2'], fin
    assert fin['rangs'] == {'p2': 1, 'p3': 2, 'p1': 3}, fin
    print('Cléopâtre :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    assert page.locator('.fin-tete h1').inner_text() == 'Hugo gagne' and 'le plus corrompu est éliminé' in page.locator('.fin-tete p').last.inner_text(), page.locator('.fin-tete').inner_text()
    cap(page, 'sg-cleo-fin')
    fin_puis_detail(page, '.detail-pf')
    fiches = page.locator('.detail-pf .lc-fiche').all_inner_texts()
    assert 'Hugo' in fiches[0] and 'Amulettes : 1' in fiches[0] and 'Sanctuaires : 4' in fiches[0] and 'crocodile' not in fiches[0], fiches[0]
    assert 'Camille' in fiches[2] and 'Marchands × 2' in fiches[2] and 'Amulettes : 6' in fiches[2] and 'Livré au crocodile : 5 amulettes.' in fiches[2], fiches[2]
    cap(page, 'sg-cleo-detail')
    fermer_detail(page)
    # Personne n'a d'amulette : le crocodile reste sur sa faim ; à égalité de talents, la victoire se partage.
    nouvelle_partie(page, 'cleopatre', [a, b, c], JEU)
    for x, n in ((a, 20), (b, 20), (c, 9)): saisir(page, x, {'talents': n})
    assert barres(page) == [] and meneurs(page) == [a, b]
    calme(page); terminer(page); fete_puis_fin(page, 'soleil')
    fin = fin_de(page)
    assert fin['vainqueurs'] == ['p1', 'p2'] and fin['rangs'] == {'p1': 1, 'p2': 1, 'p3': 3}, fin
    ctx.close(); nav.close()

TABLEE = [('Camille', 30, 'JIN', 'NBN'), ('Hugo', 24, 'NBN', 'JIN'), ('Inès', 26, 'WEY', 'WEY'), ('Yanis', 19, 'HB', 'FÉD'), ('Lou', 22, 'MM', 'HB')]

def j_angeles(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    a, b, c, d, e = TOUS[:5]
    nouvelle_partie(page, 'new angeles', [a, b, c, d, e], JEU)
    # L'onglet de la ville d'abord : la menace, de 0 à 25.
    assert choisi(page) == 'Ville' and noms_tuiles(page) == ['Menace'] and regle(page, 'cours:menace') == 'Défaite à 25'
    assert page.locator('.pf-compte').inner_text() == '0/1' and consigne(page) == 'La menace sur la ville De 0 à 25', consigne(page)
    rappel(page, 'carte Rival')
    taper(page, [2, 6]); message(page, 'Pas plus de 25'); calme(page)
    ecrire(page, 'cours:menace', 14)
    controle(page, 'New Angeles, la ville', 390, 844, 'sg-angeles-ville')
    suivant(page); assert choisi(page) == a and noms_tuiles(page) == ['Capital', 'Société', 'Rival'] and page.locator('.pf-vide').count() == 0
    assert consigne(page) == 'Dossier de Camille Capital, société, rival', consigne(page)
    taper(page, [30])
    cle(page, 'ligne:societe').click(); assert consigne(page) == 'Dossier de Camille La société qu’il joue' and page.locator('.pf-jeton').count() == 6
    jeton(page, 'JIN').click(); assert nombre_de(page, 'ligne:societe') == 'JIN' and regle(page, 'ligne:societe') == 'Jinteki'
    cle(page, 'ligne:rival').click(); assert consigne(page) == 'Dossier de Camille Sa carte Rival montre' and page.locator('.pf-jeton').count() == 7
    jeton(page, 'NBN').click(); assert nombre_de(page, 'ligne:rival') == 'NBN' and bilans(page) == [], 'NBN n’a pas encore de joueur'
    controle(page, 'New Angeles, dossier de Camille', 390, 844, 'sg-angeles-camille')
    # Une société n'a qu'un joueur : chez Hugo, Jinteki est dite prise ; la prendre la retire à Camille.
    onglet(page, b); cle(page, 'ligne:societe').click()
    assert jeton(page, 'JIN').locator('.pf-jeton-sous').inner_text() == 'chez Camille' and jeton(page, 'HB').locator('.pf-jeton-sous').inner_text() == 'Haas-Bioroid'
    jeton(page, 'JIN').click(); message(page, 'Repris à Camille'); calme(page)
    onglet(page, a); assert nombre_de(page, 'ligne:societe') == '·'
    prendre(page, 'societe', 'JIN')
    for nom, capital, societe, rival in TABLEE[1:]: saisir(page, nom, {'capital': capital}, jetons={'societe': societe, 'rival': rival})
    assert lus(page) == [30, 24, 26, 19, 22] and meneurs(page) == [a, c, e] and barres(page) == [], (lus(page), meneurs(page))
    sorts = {}
    for nom, *_ in TABLEE: onglet(page, nom); sorts[nom] = bilans(page)
    assert sorts == {a: ['Gagne : plus de capital que NBN (30 contre 24)'], b: ['Perd : pas plus de capital que Jinteki (24 contre 30)'],
                     c: ['Gagne : sa propre société, plus de capital que 3 joueurs'], d: ['Perd : fédéraliste, la menace n’a pas atteint 25'],
                     e: ['Gagne : plus de capital que Haas-Bioroid (22 contre 19)']}, sorts
    # Une carte Rival ne peut pas montrer une société que personne ne joue.
    prendre(page, 'rival', 'GS'); assert bilans(page) == []
    assert jeton(page, 'JIN').locator('.pf-jeton-sous').inner_text() == 'carte de Hugo' and jeton(page, 'FÉD').locator('.pf-jeton-sous').inner_text() == 'carte de Yanis'
    terminer(page); message(page, 'Une carte Rival montre Globalsec, que personne ne joue'); calme(page)
    prendre(page, 'rival', 'HB')
    insets(page); page.wait_for_timeout(200)
    controle(page, 'New Angeles, dossier de Lou', 390, 844, 'sg-angeles-lou')
    reprendre(page, 'new angeles', JEU); assert lus(page) == [30, 24, 26, 19, 22] and meneurs(page) == [a, c, e]
    calme(page); terminer(page); fete_puis_fin(page, 'vaisseau')
    fin = fin_de(page)
    assert fin['module'] == 'new-angeles' and fin['scores'] == {'p1': 30, 'p2': 24, 'p3': 26, 'p4': 19, 'p5': 22} and fin['vainqueurs'] == ['p1', 'p3', 'p5'], fin
    assert fin['rangs'] == {'p1': 1, 'p2': 4, 'p3': 1, 'p4': 4, 'p5': 1}, fin
    print('New Angeles :', fin['scores'], 'vainqueurs', fin['vainqueurs'])
    # Trois vainqueurs ne sont pas une égalité ; la règle en bref est celle du jeu.
    assert page.locator('.fin-tete h1').inner_text() == 'Camille, Inès et Lou gagnent' and 'chacun contre son rival' in page.locator('.fin-tete p').last.inner_text(), page.locator('.fin-tete').inner_text()
    assert page.locator('.rang-ligne .rang').all_inner_texts() == ['1er', '1er', '1er', '4e', '4e'], page.locator('.rang-ligne .rang').all_inner_texts()
    cap(page, 'sg-angeles-fin')
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').all_inner_texts() == ['Menace 14'], page.locator('.detail-pf .pf-cote').all_inner_texts()
    fiches = page.locator('.detail-pf .lc-fiche').all_inner_texts()
    assert 'Camille' in fiches[0] and 'Société : Jinteki' in fiches[0] and 'Rival : NBN' in fiches[0] and 'Gagne : plus de capital que NBN (30 contre 24).' in fiches[0], fiches[0]
    assert any('Yanis' in f and 'Rival : Fédéraliste' in f and 'Perd : fédéraliste' in f for f in fiches), fiches
    cap(page, 'sg-angeles-detail')
    fermer_detail(page)
    # À quatre, la menace atteint 25 et le fédéraliste n'a pas 25 de capital : tout le monde perd.
    nouvelle_partie(page, 'new angeles', [a, b, c, d], JEU)
    ecrire(page, 'cours:menace', 25)
    for nom, capital, societe, rival in [(a, 30, 'JIN', 'NBN'), (b, 24, 'NBN', 'HB'), (c, 26, 'WEY', 'WEY'), (d, 19, 'HB', 'FÉD')]: saisir(page, nom, {'capital': capital}, jetons={'societe': societe, 'rival': rival})
    assert meneurs(page) == [] and bilans(page) == ['Perd : fédéraliste, mais moins de 25 de capital'], (meneurs(page), bilans(page))
    onglet(page, a); assert bilans(page) == ['Perd : la menace est à 25']
    calme(page); terminer(page); page.wait_for_selector('.ecran-fin')
    assert page.locator('.fin-tete h1').inner_text() == 'Défaite' and page.locator('.fete').count() == 0
    assert page.locator('.rang-ligne .rang').all_inner_texts() == ['', '', '', ''], 'tous perdent : pas de « 1er »'
    fin = fin_de(page)
    assert fin['vainqueurs'] == [] and fin['rangs'] == {'p1': 1, 'p2': 1, 'p3': 1, 'p4': 1}, fin
    cap(page, 'sg-angeles-defaite')
    ctx.close(); nav.close()

def petits(p):
    for w, h, nom, haut in [(320, 568, 'petit', 0), (375, 667, 'se', 20)]:
        nav, ctx, page = lancer(p, w, h)
        joueurs(page, TOUS[:6])
        nouvelle_partie(page, 'qe', TOUS[:5], JEU)
        if haut: insets(page, haut, 0)
        for i, x in enumerate(TOUS[:5]):
            saisir(page, x, {'compagnies': 12 + i, 'zeros': i % 3, 'nation': 1 + i % 3, 'depense': [999999999999999, 12500, 3200000000000, 2500000000, 1234567][i]},
                   {'agriculture': 3 - i % 3, 'logement': 1 + i % 2, 'finance': i % 4, 'industrie': 1, 'etat': i % 2}, {'jeton': ['État', 'Agricole', 'Logement', 'Finance', 'Industrie'][i]})
        assert barres(page) == [TOUS[0]] and nombre_de(page, 'ligne:depense') == '1,2 M', (barres(page), nombre_de(page, 'ligne:depense'))
        cle(page, 'ligne:depense').click(); controle(page, f'QE à cinq, Lou, {w} × {h}', w, h, f'sg-{nom}-qe-lou', mini=40)
        onglet(page, TOUS[0]); cle(page, 'ligne:depense').click(); controle(page, f'QE à cinq, Camille, {w} × {h}', w, h, f'sg-{nom}-qe-camille', mini=40)
        cle(page, 'ligne:jeton').click(); controle(page, f'QE à cinq, jeton, {w} × {h}', w, h, f'sg-{nom}-qe-jeton', mini=40)
        onglet(page, TOUS[1]); cle(page, 'parts:parts:etat').click(); controle(page, f'QE à cinq, Hugo, {w} × {h}', w, h, f'sg-{nom}-qe-hugo', mini=40)
        abandonner(page)
        nouvelle_partie(page, 'cleopatre', TOUS[:5], JEU)
        if haut: insets(page, haut, 0)
        for i, x in enumerate(TOUS[:5]): saisir(page, x, {'talents': 100 + 7 * i, 'marchands': i % 3, 'amulettes': 12 - 2 * i, 'cartes': i, 'sanctuaires': 2 * (i % 2)})
        # Corruption : 12, 9, 10, 7, 8 : Camille au crocodile.
        assert barres(page) == [TOUS[0]] and bilans(page) == ['Corruption : 8 amulettes'], (barres(page), bilans(page))
        controle(page, f'Cléopâtre à cinq, Lou, {w} × {h}', w, h, f'sg-{nom}-cleo-lou', mini=40)
        onglet(page, TOUS[0]); controle(page, f'Cléopâtre à cinq, Camille, {w} × {h}', w, h, f'sg-{nom}-cleo-camille', mini=40)
        abandonner(page)
        nouvelle_partie(page, 'new angeles', TOUS[:6], JEU)
        if haut: insets(page, haut, 0)
        ecrire(page, 'cours:menace', 18)
        controle(page, f'New Angeles à six, la ville, {w} × {h}', w, h, f'sg-{nom}-angeles-ville', mini=40)
        societes = ['JIN', 'HB', 'MM', 'WEY', 'GS', 'NBN']
        rivaux = ['HB', 'MM', 'WEY', 'NBN', 'GS', 'FÉD']  # Lou a sa propre société ; la carte Jinteki est restée sous le plateau
        for i, x in enumerate(TOUS[:6]): saisir(page, x, {'capital': 118 - 9 * i}, jetons={'societe': societes[i], 'rival': rivaux[i]})
        # Chacun a plus de capital que le suivant : les quatre premiers gagnent ; Lou ne bat que Max ; Max, fédéraliste, perd.
        assert meneurs(page) == TOUS[:4], meneurs(page)
        assert bilans(page) == ['Perd : fédéraliste, la menace n’a pas atteint 25'], bilans(page)
        controle(page, f'New Angeles à six, Max, {w} × {h}', w, h, f'sg-{nom}-angeles-max', mini=40)
        cle(page, 'ligne:rival').click(); controle(page, f'New Angeles à six, carte Rival, {w} × {h}', w, h, f'sg-{nom}-angeles-rival', mini=40)
        onglet(page, TOUS[4]); assert bilans(page) == ['Perd : sa propre société, plus de capital que 1 joueur, il en fallait 3'], bilans(page)
        controle(page, f'New Angeles à six, Lou, {w} × {h}', w, h, f'sg-{nom}-angeles-lou', mini=40)
        ctx.close(); nav.close()

def principal():
    parcours = {'qe': j_qe, 'cleopatre': j_cleopatre, 'angeles': j_angeles, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Singuliers : tout est passé, console sans erreur.')

principal()
