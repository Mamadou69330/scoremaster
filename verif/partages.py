# Wyatt Earp et Startups (étape 12, famille 6), joués par Claude dans un navigateur à la taille d'un iPhone, sur
# l'écran des portefeuilles. Wyatt Earp à trois, manche par manche : primes des affiches, points de capture, partage
# calculé (les exemples de la règle), reste sur l'affiche, prime manquante, reprise, fin au seuil, duel, détail ;
# puis à deux, fin avant le seuil. Startups à quatre : pas d'onglet de table, jetons exigés, paiements au plus gros
# porteur, fin, détail ; puis à trois, la question du dernier joueur. Enfin les petits écrans (320 × 568, 375 × 667).
# Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : earp, startups, petits (tous par défaut).
import os, sys
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'valeurs-communes.py'), encoding='utf-8').read().rsplit('\ndef dogs(p):', 1)[0], 'valeurs-communes.py', 'exec'), globals())

def manche(page): return page.locator('.pf-manche-titre').inner_text()
def bouton(page, nom): return page.get_by_role('button', name=nom, exact=True)
def attendre_manche(page, texte): page.wait_for_function(f"document.querySelector('.pf-manche-titre').textContent === '{texte}'")
def pastilles(page): return {t.get_attribute('data-cle').split(':')[-1]: t.locator('.pf-points').inner_text().replace('−', '-') for t in page.locator('.pf-tuile', has=page.locator('.pf-points')).all()}
def saisir(page, nom, parts):
    onglet(page, nom)
    for t, n in parts.items(): ecrire(page, f'ligne:{t}' if t == 'jetons' else f'parts:parts:{t}', n)

def earp(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:3])
    a, b, c = TOUS[:3]
    nouvelle_partie(page, 'wyatt earp', [a, b, c], JEU)
    assert choisi(page) == 'Affiches' and noms_tuiles(page) == ['Jesse', 'Billy', 'Belle', 'Wes', 'Butch', 'Sundance', 'Bob'], noms_tuiles(page)
    assert manche(page) == 'Manche 1' and bouton(page, 'Manche suivante').count() == 1 and bouton(page, 'Terminer la partie').count() == 0 and bouton(page, 'Finir ici').count() == 1
    assert regle(page, 'cours:sundance') == 'Sundance Kid'
    rappel(page, '8 points de capture')
    # Manche 1 : les quatre exemples de la règle, sur quatre affiches ; Butch n'est pas capturé.
    for t, n in (('jesse', 9), ('billy', 8), ('belle', 3), ('wes', 6), ('butch', 4)): ecrire(page, f'cours:{t}', n)
    assert pastilles(page) == {}, 'tant que personne n’a de points, l’affiche ne dit rien'
    suivant(page); assert choisi(page) == a and intertitres(page) == ['POINTS DE CAPTURE']
    saisir(page, a, {'jesse': 11, 'billy': 9, 'belle': 4, 'wes': 4, 'butch': 3})
    assert regle(page, 'parts:parts:jesse') == 'Prime 9' and regle(page, 'parts:parts:bob') == 'Prime ?'
    saisir(page, b, {'jesse': 6, 'billy': 5, 'belle': 4, 'wes': 4})
    saisir(page, c, {'jesse': 2, 'billy': 4, 'belle': 2, 'wes': 2, 'sundance': 2})
    assert points(page, 'parts:parts:sundance') == '?'
    # Jesse : 11, 6, 2 pour 9 : tout au premier. Billy : 9, 5, 4 pour 8 : 5 et 3. Belle : 4, 4, 2 pour 3 : rien. Wes : 4, 4, 2 pour 6 : 2, 2, 1.
    assert pastilles(page) == {'jesse': '0', 'billy': '0', 'belle': '0', 'wes': '+1', 'sundance': '?'}, pastilles(page)
    onglet(page, a); assert pastilles(page) == {'jesse': '+9', 'billy': '+5', 'belle': '0', 'wes': '+2', 'butch': '0'}, pastilles(page)
    assert page.locator('.ld-consigne').inner_text().replace('\n', ' ') == 'Captures de Camille Cette manche : 16'
    controle(page, 'Wyatt Earp, captures de Camille', 390, 844, 'pt-earp-camille')
    onglet(page, b); assert pastilles(page) == {'jesse': '0', 'billy': '+3', 'belle': '0', 'wes': '+2'}, pastilles(page)
    # La prime de Sundance manque : la manche ne se clôt pas, l'app mène à l'affiche.
    bouton(page, 'Manche suivante').click(); message(page, 'Il manque la prime d’une affiche : Sundance Kid'); assert choisi(page) == 'Affiches' and active(page) == 'cours:sundance'
    taper(page, [2])
    # L'onglet des affiches dit ce qui reste : Belle garde 3, Wes garde 1, Butch et Sundance courent toujours.
    sorts = {t: regle(page, f'cours:{t}') for t in ('jesse', 'billy', 'belle', 'wes', 'butch', 'sundance', 'bob')}
    assert sorts == {'jesse': 'Payée', 'billy': 'Payée', 'belle': 'Reste 3', 'wes': 'Reste 1', 'butch': 'Libre', 'sundance': 'Libre', 'bob': 'Bob Dalton'}, sorts
    assert pastilles(page) == {}
    assert lus(page) == [16, 5, 1], lus(page)
    controle(page, 'Wyatt Earp, affiches', 390, 844, 'pt-earp-affiches')
    calme(page); bouton(page, 'Manche suivante').click(); attendre_manche(page, 'Manche 2')
    assert choisi(page) == 'Affiches' and page.locator('.pf-compte').inner_text() == '0/7' and lus(page) == [16, 5, 1]
    # Manche 2 : Camille seule contre Jesse, 9 points pour 12 : elle passe les 25. Le bouton mène alors à la fin.
    ecrire(page, 'cours:jesse', 12); saisir(page, b, {'jesse': 0}); saisir(page, c, {'jesse': 0})
    assert bouton(page, 'Manche suivante').count() == 1 and bouton(page, 'Finir ici').count() == 1
    saisir(page, a, {'jesse': 9}); assert lus(page) == [28, 5, 1]
    assert bouton(page, 'Terminer la partie').count() == 1 and bouton(page, 'Manche suivante').count() == 0 and bouton(page, 'Finir ici').count() == 0, 'les 25 000 dollars sont atteints'
    # Retour à la manche 1 : ses nombres sont là ; puis reprise après un rechargement.
    bouton(page, 'Manche précédente').click(); assert manche(page) == 'Manche 1' and nombre_de(page, 'parts:parts:jesse') == '11'
    bouton(page, 'Manche suivante').click(); assert manche(page) == 'Manche 2'
    reprendre(page, 'wyatt earp', JEU)
    assert manche(page) == 'Manche 2' and lus(page) == [28, 5, 1]
    insets(page); page.wait_for_timeout(200)
    # Hugo rejoint Camille à 28 : 9 points contre Billy, seul, pour 23.
    ecrire(page, 'cours:billy', 23); saisir(page, b, {'billy': 9}); assert lus(page) == [28, 28, 1]
    table(page)
    controle(page, 'Wyatt Earp, manche 2', 390, 844, 'pt-earp-manche-2')
    # Égalité en tête : un duel, l'app demande qui l'emporte.
    calme(page); terminer(page); page.wait_for_selector('.feuille .action')
    assert 'duel' in page.locator('.feuille').inner_text() and page.locator('.feuille .action').count() == 3, page.locator('.feuille').inner_text()
    cap(page, 'pt-earp-duel')
    page.locator('.feuille .action', has_text='Hugo').click()
    fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['module'] == 'wyatt-earp' and fin['scores'] == {'p1': 28, 'p2': 28, 'p3': 1} and fin['vainqueurs'] == ['p2'], fin
    assert fin['rangs'] == {'p2': 1, 'p1': 2, 'p3': 3} and fin['detail']['departage'] == 'p2' and len(fin['detail']['manches']) == 2, fin
    print('Wyatt Earp :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-manches-detail p').all_inner_texts() == ['Manche 1 · Jesse 9 · Billy 8 · Belle 3 · Wes 6 · Butch 4 · Sundance 2', 'Manche 2 · Jesse 12 · Billy 23'], page.locator('.detail-pf .pf-manches-detail p').all_inner_texts()
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'Hugo' in fiche and 'Gagne le duel' in fiche and 'Jesse × 6, Billy × 5, Belle × 4, Wes × 4' in fiche, fiche
    cap(page, 'pt-earp-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Fermer').click()
    # À deux : on convient d'arrêter avant les 25 000 dollars.
    nouvelle_partie(page, 'wyatt earp', [a, b], JEU)
    ecrire(page, 'cours:bob', 5); saisir(page, a, {'bob': 6}); saisir(page, b, {'bob': 4})
    assert lus(page) == [3, 2], lus(page)
    calme(page); bouton(page, 'Finir ici').click()
    texte = page.locator('.fenetre').inner_text()
    assert 'Après 1 manche' in texte and '25 000 dollars' in texte, texte
    page.locator('.fenetre').get_by_role('button', name='Terminer').click(); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 3, 'p2': 2} and fin['vainqueurs'] == ['p1'], fin
    ctx.close(); nav.close()

def j_startups(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, 'startups', [a, b, c, d], JEU)
    # Pas de valeur commune : pas d'onglet de table, on arrive sur le premier joueur, sur ses jetons.
    assert page.locator('.pf-table').count() == 0 and choisi(page) == a and active(page) == 'ligne:jetons'
    assert noms_tuiles(page) == ['Jetons côté 1', 'Les 5', 'Les 6', 'Les 7', 'Les 8', 'Les 9', 'Les 10'], noms_tuiles(page)
    assert bouton(page, 'Terminer la partie').count() == 1 and page.locator('.pf-manche').count() == 0
    rappel(page, 'personne ne paie')
    saisir(page, a, {'jetons': 8, 'e5': 2, 'e10': 1})
    assert regle(page, 'parts:parts:e5') == '5 en tout' and points(page, 'parts:parts:e5') == '0', 'seule porteuse pour l’instant : rien à payer'
    saisir(page, b, {'jetons': 10, 'e5': 1, 'e10': 4})
    saisir(page, c, {'jetons': 9, 'e7': 2})
    saisir(page, d, {'e5': 3, 'e10': 4})
    # Les 5 : Yanis, seul en tête, reçoit 2 et 1 jetons, qui valent 3 chez lui. Les 10 : égalité en tête, personne ne paie.
    assert pastilles(page) == {'e5': '+9', 'e10': '0'}, pastilles(page)
    terminer(page); message(page, 'Il manque les jetons de Yanis'); assert choisi(page) == d and active(page) == 'ligne:jetons'
    taper(page, [7])
    assert lus(page) == [6, 9, 9, 16], lus(page)
    controle(page, 'Startups, cartes de Yanis', 390, 844, 'pt-startups-yanis')
    onglet(page, a); assert pastilles(page) == {'e5': '-2', 'e10': '0'}, pastilles(page)
    controle(page, 'Startups, cartes de Camille', 390, 844, 'pt-startups-camille')
    # Pas plus de dix cartes d'une entreprise.
    cle(page, 'parts:parts:e6').click(); taper(page, [1]); taper(page, [1]); message(page, 'Pas plus de 10'); calme(page)
    ecrire(page, 'parts:parts:e6', 0)
    reprendre(page, 'startups', JEU); assert lus(page) == [6, 9, 9, 16]
    calme(page); terminer(page); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['module'] == 'startups' and fin['scores'] == {'p1': 6, 'p2': 9, 'p3': 9, 'p4': 16} and fin['vainqueurs'] == ['p4'], fin
    assert fin['rangs'] == {'p4': 1, 'p2': 2, 'p3': 2, 'p1': 4}, fin['rangs']
    print('Startups :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').count() == 0, 'pas de valeur commune à rappeler'
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text().replace('−', '-')
    assert 'Yanis' in fiche and 'Les 5 × 3' in fiche and '+9' in fiche and 'Jetons côté 1' in fiche, fiche
    cap(page, 'pt-startups-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Fermer').click()
    # À trois : même total et autant de jetons côté 3, l'app demande qui a joué le dernier.
    nouvelle_partie(page, 'startups', [a, b, c], JEU)
    saisir(page, a, {'jetons': 6}); saisir(page, b, {'jetons': 6}); saisir(page, c, {'jetons': 2})
    calme(page); terminer(page); page.wait_for_selector('.feuille .action')
    assert 'joué le dernier' in page.locator('.feuille').inner_text()
    page.locator('.feuille .action', has_text='Hugo').click(); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 6, 'p2': 6, 'p3': 2} and fin['vainqueurs'] == ['p2'], fin
    ctx.close(); nav.close()

def petits(p):
    for w, h, nom, haut in [(320, 568, 'petit', 0), (375, 667, 'se', 20)]:
        nav, ctx, page = lancer(p, w, h)
        joueurs(page, TOUS[:7])
        nouvelle_partie(page, 'wyatt earp', TOUS[:4], JEU)
        if haut: insets(page, haut, 0)
        for t, n in (('jesse', 19), ('billy', 8), ('belle', 13), ('wes', 6), ('butch', 4), ('sundance', 12), ('bob', 7)): ecrire(page, f'cours:{t}', n)
        saisir(page, TOUS[0], {'jesse': 11, 'billy': 9, 'belle': 4, 'wes': 4, 'butch': 3, 'sundance': 12, 'bob': 10})
        saisir(page, TOUS[1], {'jesse': 6, 'billy': 5, 'belle': 4, 'wes': 4})
        saisir(page, TOUS[2], {'billy': 4, 'belle': 2, 'wes': 2}); saisir(page, TOUS[3], {'bob': 8})
        # Jesse 19 à Camille ; Billy 5 et 3 ; Belle (4, 4, 2 pour 13) : 5, 5 et 3 ; Wes 2, 2, 1 ; Butch libre ; Sundance 12 ; Bob (10 et 8 pour 7) : 4 et 3.
        assert lus(page) == [19 + 5 + 5 + 2 + 12 + 4, 3 + 5 + 2, 3 + 1, 3], lus(page)
        controle(page, f'Wyatt Earp à quatre, {w} × {h}', w, h, f'pt-{nom}-earp-yanis', mini=40)
        onglet(page, TOUS[0]); controle(page, f'Wyatt Earp à quatre, Camille, {w} × {h}', w, h, f'pt-{nom}-earp-camille', mini=40)
        table(page); controle(page, f'Wyatt Earp à quatre, affiches, {w} × {h}', w, h, f'pt-{nom}-earp-affiches', mini=40)
        abandonner(page)
        nouvelle_partie(page, 'startups', TOUS[:7], JEU)
        if haut: insets(page, haut, 0)
        for i, x in enumerate(TOUS[:7]): saisir(page, x, {'jetons': 10 + i, 'e5': i % 3, 'e9': (i * 2) % 5, 'e10': 7 - i})
        controle(page, f'Startups à sept, {w} × {h}', w, h, f'pt-{nom}-startups', mini=40)
        onglet(page, TOUS[0]); controle(page, f'Startups à sept, Camille, {w} × {h}', w, h, f'pt-{nom}-startups-camille', mini=40)
        ctx.close(); nav.close()

def principal():
    parcours = {'earp': earp, 'startups': j_startups, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Partages : tout est passé, console sans erreur.')

principal()
