# Fire in the Lake et Liberty or Death (étape 12, famille 7, série COIN), joués par Claude dans un navigateur à la
# taille d'un iPhone, sur l'écran des portefeuilles. Fire in the Lake à quatre : les huit valeurs du plateau (le
# patronage s'arrête à 75), les marges écrites sous les tuiles, une faction par joueur (une faction n'a qu'un joueur, un
# joueur peut en mener deux), fin, détail ; puis à deux, une faction sans joueur l'emporte : défaite.
# Liberty or Death à quatre : le traité d'alliance (Oui, Non), les Français derniers sans traité, l'exemple de la
# règle ; puis à trois, un hiver où deux factions remplissent leurs conditions.
# Enfin les petits écrans (320 × 568, 375 × 667). Marges recalculées ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : fire, liberty, petits (tous par défaut).
import os, sys
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'singuliers.py'), encoding='utf-8').read().rsplit('\ndef j_qe(p):', 1)[0], 'singuliers.py', 'exec'), globals())

def plateau(page, valeurs):
    table(page)
    for t, n in valeurs.items(): ecrire(page, f'cours:{t}', n)
def camp(page, nom, *factions):
    onglet(page, nom); cle(page, 'ligne:factions').click()
    for f in factions: jeton(page, f).click()
def sous(page, nom): return jeton(page, nom).locator('.pf-jeton-sous').inner_text()
def regles_entieres(page):
    coupees = page.evaluate("() => [...document.querySelectorAll('.pf-regle')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)")
    assert not coupees, f'lignes de règle coupées : {coupees}'
def marges_du_detail(page): return [t.replace('−', '-') for t in page.locator('.detail-pf .pf-marge').all_inner_texts()]

# États-Unis 30 + 23 - 50 = +3 ; ARVN 28 + 20 - 50 = -2 ; NVA 12 + 7 - 18 = +1 ; VC 25 + 6 - 35 = -4.
FL = {'soutien': 30, 'dispo': 23, 'coin': 28, 'patronage': 20, 'nva': 12, 'basesNva': 7, 'opposition': 25, 'basesVc': 6}
# L'exemple de la règle : Britanniques +1, Patriotes +4, Français -1, Indiens -4.
LD = {'soutien': 24, 'opposition': 27, 'pertesBrit': 12, 'pertesReb': 16, 'forts': 6, 'villages': 8, 'traite': 1}

def fire(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, 'fire in the lake', [a, b, c, d], JEU)
    # L'onglet du plateau d'abord : huit valeurs, rien sous les tuiles tant que rien n'est saisi.
    assert choisi(page) == 'Plateau' and page.locator('.pf-compte').inner_text() == '0/8', choisi(page)
    assert noms_tuiles(page) == ['Soutien', 'Dispo. US', 'COIN', 'Patronage', 'NVA', 'Bases NVA', 'Oppos.', 'Bases VC'], noms_tuiles(page)
    assert consigne(page) == 'Valeurs du plateau Lues sur la carte' and bilans(page) == [], (consigne(page), bilans(page))
    rappel(page, 'seuil dépassé')
    # Le patronage s'arrête à 75, les autres valeurs à 99.
    cle(page, 'cours:patronage').click(); taper(page, [7, 6]); message(page, 'Pas plus de 75'); calme(page)
    ecrire(page, 'cours:soutien', 30); ecrire(page, 'cours:dispo', 23)
    assert bilans(page) == ['États-Unis +3 · sans joueur · seuil dépassé'], bilans(page)
    plateau(page, FL)
    assert page.locator('.pf-compte').inner_text() == '8/8'
    assert bilans(page) == ['États-Unis +3 · sans joueur · seuil dépassé', 'ARVN -2 · sans joueur', 'NVA +1 · sans joueur · seuil dépassé', 'VC -4 · sans joueur'], bilans(page)
    controle(page, 'Fire in the Lake, le plateau', 390, 844, 'coin-fire-plateau'); regles_entieres(page)
    # Chaque joueur : une seule tuile, ses factions, en jetons.
    suivant(page); assert choisi(page) == a and noms_tuiles(page) == ['Factions'] and page.locator('.pf-vide').count() == 0
    assert consigne(page) == 'Faction de Camille Sa faction, ou ses deux', consigne(page)
    assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['US', 'ARVN', 'NVA', 'VC'] and sous(page, 'US') == 'États-Unis'
    jeton(page, 'US').click()
    assert nombre_de(page, 'ligne:factions') == 'US' and regle(page, 'ligne:factions') == 'États-Unis' and bilans(page) == ['Marge : États-Unis +3'], bilans(page)
    # Un joueur peut mener deux factions : seule la plus faible de ses deux marges compte.
    jeton(page, 'ARVN').click()
    assert nombre_de(page, 'ligne:factions') == 'US + ARVN' and regle(page, 'ligne:factions') == 'États-Unis, Sud-Vietnam', nombre_de(page, 'ligne:factions')
    assert bilans(page) == ['Marge : ARVN -2', 'Compte la plus faible (États-Unis +3)'] and lus(page) == [-2, None, None, None], (bilans(page), lus(page))
    controle(page, 'Fire in the Lake, Camille et ses deux factions', 390, 844, 'coin-fire-deux')
    # Une faction n'a qu'un joueur : chez Hugo, l'ARVN est dite prise ; la prendre la retire à Camille.
    onglet(page, b); cle(page, 'ligne:factions').click()
    assert sous(page, 'ARVN') == 'chez Camille' and sous(page, 'NVA') == 'Nord-Vietnam' and sous(page, 'VC') == 'Viêt-cong'
    jeton(page, 'ARVN').click(); message(page, 'Repris à Camille'); calme(page)
    camp(page, c, 'NVA')
    assert lus(page) == [3, -2, 1, None] and meneurs(page) == [a], (lus(page), meneurs(page))
    # Il manque la faction de Yanis : la partie ne se termine pas, et l'app mène à son onglet.
    terminer(page); message(page, 'Il manque la faction de Yanis'); calme(page)
    assert choisi(page) == d
    jeton(page, 'VC').click()
    assert lus(page) == [3, -2, 1, -4] and bilans(page) == ['Marge : VC -4'], (lus(page), bilans(page))
    controle(page, 'Fire in the Lake, Yanis', 390, 844, 'coin-fire-yanis')
    table(page)
    assert bilans(page) == ['États-Unis +3 · Camille · seuil dépassé', 'ARVN -2 · Hugo', 'NVA +1 · Inès · seuil dépassé', 'VC -4 · Yanis'], bilans(page)
    insets(page); page.wait_for_timeout(200)
    controle(page, 'Fire in the Lake, le plateau et ses joueurs', 390, 844, 'coin-fire-plateau-joueurs')
    reprendre(page, 'fire in the lake', JEU); assert lus(page) == [3, -2, 1, -4] and meneurs(page) == [a]
    calme(page); terminer(page); fete_puis_fin(page, 'artifice')
    fin = fin_de(page)
    assert fin['module'] == 'fire-in-the-lake' and fin['scores'] == {'p1': 3, 'p2': -2, 'p3': 1, 'p4': -4} and fin['vainqueurs'] == ['p1'], fin
    assert fin['rangs'] == {'p1': 1, 'p2': 3, 'p3': 2, 'p4': 4}, fin
    print('Fire in the Lake :', fin['scores'], 'vainqueurs', fin['vainqueurs'])
    assert 'la plus grande marge l’emporte' in page.locator('.fin-tete p').last.inner_text(), page.locator('.fin-tete').inner_text()
    cap(page, 'coin-fire-fin')
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').all_inner_texts() == ['Soutien 30', 'Dispo. US 23', 'COIN 28', 'Patronage 20', 'NVA 12', 'Bases NVA 7', 'Oppos. 25', 'Bases VC 6'], page.locator('.detail-pf .pf-cote').all_inner_texts()
    assert marges_du_detail(page) == ['États-Unis +3 · Camille · seuil dépassé', 'ARVN -2 · Hugo', 'NVA +1 · Inès · seuil dépassé', 'VC -4 · Yanis'], marges_du_detail(page)
    fiches = page.locator('.detail-pf .lc-fiche').all_inner_texts()
    assert 'Camille' in fiches[0] and 'Factions : États-Unis' in fiches[0] and 'Marge : États-Unis' in fiches[0], fiches[0]
    cap(page, 'coin-fire-detail')
    fermer_detail(page)
    # À deux : Camille mène les États-Unis et l'ARVN, Hugo le VC ; la NVA, sans joueur, monte à +3 et l'emporte.
    nouvelle_partie(page, 'fire in the lake', [a, b], JEU)
    plateau(page, {**FL, 'nva': 14})
    camp(page, a, 'US', 'ARVN'); camp(page, b, 'VC')
    assert lus(page) == [-2, -4] and meneurs(page) == [] and bilans(page) == ['Marge : VC -4', 'Battu par la NVA (sans joueur)'], (lus(page), meneurs(page), bilans(page))
    onglet(page, a); assert bilans(page) == ['Marge : ARVN -2', 'Battu par la NVA (sans joueur)'], bilans(page)
    table(page); assert bilans(page)[2] == 'NVA +3 · sans joueur · seuil dépassé', bilans(page)
    calme(page); terminer(page); page.wait_for_selector('.ecran-fin')
    assert page.locator('.fin-tete h1').inner_text() == 'Défaite' and page.locator('.fete').count() == 0
    fin = fin_de(page)
    assert fin['vainqueurs'] == [] and fin['scores'] == {'p1': -2, 'p2': -4}, fin
    cap(page, 'coin-fire-defaite')
    ctx.close(); nav.close()

def liberty(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, 'liberty or death', [a, b, c, d], JEU)
    assert choisi(page) == 'Plateau' and page.locator('.pf-compte').inner_text() == '0/7'
    assert noms_tuiles(page) == ['Soutien', 'Oppos.', 'CBC', 'CRC', 'Forts', 'Villages', 'Traité'], noms_tuiles(page)
    rappel(page, 'conditions remplies')
    # Le traité d'alliance : 1 ou 0, écrit Oui ou Non.
    cle(page, 'cours:traite').click(); taper(page, [2]); message(page, 'Pas plus de 1'); calme(page)
    taper(page, [1]); assert nombre_de(page, 'cours:traite') == 'Oui'
    ecrire(page, 'cours:traite', 0); assert nombre_de(page, 'cours:traite') == 'Non'
    # Sans traité, les Français finissent derniers, quelle que soit leur marge (+17 ici).
    plateau(page, {**LD, 'pertesBrit': 30, 'traite': 0})
    assert bilans(page) == ['Britanniques -17 · sans joueur', 'Patriotes +4 · sans joueur', 'Français +17 · sans joueur · sans traité : derniers', 'Indiens -4 · sans joueur'], bilans(page)
    camp(page, a, 'BRI'); camp(page, b, 'PAT'); camp(page, c, 'FRA'); camp(page, d, 'IND')
    assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['BRI', 'PAT', 'FRA', 'IND'] and sous(page, 'FRA') == 'chez Inès'
    assert lus(page) == [-17, 4, 17, -4] and barres(page) == [c] and meneurs(page) == [b], (lus(page), barres(page), meneurs(page))
    onglet(page, c); assert bilans(page) == ['Marge : Français +17', 'Dernier : traité d’alliance non signé'], bilans(page)
    controle(page, 'Liberty or Death, les Français sans traité', 390, 844, 'coin-liberty-sans-traite')
    table(page); controle(page, 'Liberty or Death, le plateau sans traité', 390, 844, 'coin-liberty-plateau'); regles_entieres(page)
    # Le traité signé, ils reprennent leur place : en tête.
    ecrire(page, 'cours:traite', 1)
    assert barres(page) == [] and meneurs(page) == [c] and bilans(page)[2] == 'Français +17 · Inès', (barres(page), meneurs(page), bilans(page))
    # L'exemple de la règle.
    ecrire(page, 'cours:pertesBrit', 12)
    assert lus(page) == [1, 4, -1, -4] and meneurs(page) == [b], (lus(page), meneurs(page))
    assert bilans(page) == ['Britanniques +1 · Camille', 'Patriotes +4 · Hugo', 'Français -1 · Inès', 'Indiens -4 · Yanis'], bilans(page)
    reprendre(page, 'liberty or death', JEU); assert lus(page) == [1, 4, -1, -4]
    calme(page); terminer(page); fete_puis_fin(page, 'artifice')
    fin = fin_de(page)
    assert fin['module'] == 'liberty-or-death' and fin['scores'] == {'p1': 1, 'p2': 4, 'p3': -1, 'p4': -4} and fin['vainqueurs'] == ['p2'], fin
    assert fin['rangs'] == {'p1': 2, 'p2': 1, 'p3': 3, 'p4': 4}, fin
    print('Liberty or Death :', fin['scores'], 'vainqueurs', fin['vainqueurs'])
    cap(page, 'coin-liberty-fin')
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').all_inner_texts() == ['Soutien 24', 'Oppos. 27', 'CBC 12', 'CRC 16', 'Forts 6', 'Villages 8', 'Traité Oui'], page.locator('.detail-pf .pf-cote').all_inner_texts()
    assert marges_du_detail(page) == ['Britanniques +1 · Camille', 'Patriotes +4 · Hugo', 'Français -1 · Inès', 'Indiens -4 · Yanis'], marges_du_detail(page)
    cap(page, 'coin-liberty-detail')
    fermer_detail(page)
    # À trois, un hiver : Camille mène Britanniques et Indiens, qui remplissent tous deux leurs conditions.
    nouvelle_partie(page, 'liberty or death', [a, b, c], JEU)
    plateau(page, {'soutien': 40, 'opposition': 25, 'pertesBrit': 12, 'pertesReb': 16, 'forts': 4, 'villages': 8, 'traite': 1})
    camp(page, a, 'BRI', 'IND'); camp(page, b, 'PAT'); camp(page, c, 'FRA')
    assert lus(page) == [16, -16, -19] and meneurs(page) == [a], (lus(page), meneurs(page))
    onglet(page, a); assert nombre_de(page, 'ligne:factions') == 'BRI + IND' and bilans(page) == ['Marge : Indiens +16', 'Compte la plus faible (Britanniques +19)'], bilans(page)
    table(page)
    assert bilans(page) == ['Britanniques +19 · Camille · conditions remplies', 'Patriotes -16 · Hugo', 'Français -19 · Inès', 'Indiens +16 · Camille · conditions remplies'], bilans(page)
    controle(page, 'Liberty or Death, un hiver', 390, 844, 'coin-liberty-hiver')
    ctx.close(); nav.close()

def petits(p):
    for w, h, nom, haut in [(320, 568, 'petit', 0), (375, 667, 'se', 20)]:
        nav, ctx, page = lancer(p, w, h)
        joueurs(page, TOUS[:4])
        a, b, c, d = TOUS[:4]
        nouvelle_partie(page, 'fire in the lake', [a, b, c, d], JEU)
        if haut: insets(page, haut, 0)
        # De grandes valeurs : des marges à deux chiffres, des nombres à deux chiffres sur toutes les tuiles.
        plateau(page, {'soutien': 64, 'dispo': 38, 'coin': 42, 'patronage': 75, 'nva': 22, 'basesNva': 12, 'opposition': 58, 'basesVc': 14})
        camp(page, a, 'US'); camp(page, b, 'ARVN'); camp(page, c, 'NVA'); camp(page, d, 'VC')
        assert lus(page) == [52, 67, 16, 37], lus(page)
        controle(page, f'Fire in the Lake, Yanis, {w} × {h}', w, h, f'coin-{nom}-fire-yanis', mini=40)
        table(page); controle(page, f'Fire in the Lake, le plateau, {w} × {h}', w, h, f'coin-{nom}-fire-plateau', mini=40); regles_entieres(page)
        cle(page, 'cours:basesVc').click(); controle(page, f'Fire in the Lake, la dernière tuile, {w} × {h}', w, h, f'coin-{nom}-fire-fin-plateau', mini=40)
        abandonner(page)
        nouvelle_partie(page, 'liberty or death', [a, b], JEU)
        if haut: insets(page, haut, 0)
        plateau(page, {'soutien': 40, 'opposition': 25, 'pertesBrit': 12, 'pertesReb': 16, 'forts': 4, 'villages': 8, 'traite': 0})
        camp(page, a, 'BRI', 'IND'); camp(page, b, 'PAT', 'FRA')
        assert lus(page) == [16, -19] and barres(page) == [b], (lus(page), barres(page))
        motif = page.evaluate("getComputedStyle(document.querySelector('.entete-jeu'), '::after').display")
        assert (motif == 'none') == (w < 350), f'motif de l’en-tête à {w} points : {motif}'
        controle(page, f'Liberty or Death, Hugo sans traité, {w} × {h}', w, h, f'coin-{nom}-liberty-hugo', mini=40)
        onglet(page, a); controle(page, f'Liberty or Death, Camille, {w} × {h}', w, h, f'coin-{nom}-liberty-camille', mini=40); regles_entieres(page)
        table(page); controle(page, f'Liberty or Death, le plateau, {w} × {h}', w, h, f'coin-{nom}-liberty-plateau', mini=40); regles_entieres(page)
        ctx.close(); nav.close()

def principal():
    parcours = {'fire': fire, 'liberty': liberty, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('COIN : tout est passé, console sans erreur.')

principal()
