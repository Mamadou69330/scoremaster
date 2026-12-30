# Les dix jeux à portefeuille (étape 12, famille 4), joués par Claude dans un navigateur à la taille d'un iPhone.
# 1830 à quatre (cours, actions, compagnies privées, plafond de dix actions, cours manquant, reprise, fin, détail,
# correction) ; Imperial à trois puis Imperial 2030 (points de puissance, obligations uniques, départage aux crédits) ;
# Stockpile à cinq (actions fractionnées, majorités) ; Panamax (primes, renflouements, question de l'ordre du tour) ;
# 1862 à huit sur petit écran (vingt compagnies, seules celles en jeu dans les portefeuilles) ; une ouverture chiffrée
# de chacun des autres jeux ; enfin les petits écrans (320 × 568, 375 × 667). Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : 1830, imperial, stockpile, panamax, 1862, autres, petits (tous par défaut).
import os, re, sys
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-portefeuille'

def exact(texte): return re.compile(f'^{re.escape(str(texte))}$')
def cle(page, c): return page.locator(f'.pf-tuile[data-cle="{c}"]')
def ecrire(page, c, n): cle(page, c).click(); taper(page, [n])
def jeton(page, nom): return page.locator('.pf-jeton', has=page.locator('.pf-jeton-nom', has_text=exact(nom)))
def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def table(page): page.locator('.pf-table').click()
def choisi(page): return page.locator('.lc-onglet[aria-pressed="true"] .ell').text_content()
def active(page): return page.locator('.pf-tuile.actif').get_attribute('data-cle')
def noms_tuiles(page): return page.locator('.pf-tuile .pf-nom').all_inner_texts()
def points(page, c): return page.locator(f'.pf-tuile[data-cle="{c}"] .pf-points').inner_text().replace('−', '-')
def nombre_de(page, c): return page.locator(f'.pf-tuile[data-cle="{c}"] .pf-nombre').inner_text().replace('−', '-')
def lus(page): return totaux(page, '.lc-onglet:not(.pf-table) .lc-total')
def terminer(page): page.get_by_role('button', name='Terminer la partie').click()
def suivant(page): page.get_by_role('button', name='Suivant', exact=True).click()

def textes_tiennent(page, nom):
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, c) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      for (const e of document.querySelectorAll('.lc-onglet, .pf-tuile, .pf-jeton, .pf-saisie, .ld-consigne, .pf-bilan, .pf-manche, .barre-action button')) {
        if (!e.offsetParent) continue;
        if (e.scrollHeight > e.clientHeight + 1) s.push('déborde en hauteur : ' + e.className + ' ' + e.textContent.slice(0, 40));
        for (const f of e.children) if (f.offsetParent && !dans(f, e)) s.push('sort de son cadre : ' + e.className + ' ' + e.textContent.slice(0, 30) + ' / ' + f.textContent.slice(0, 20));
      }
      // Un nom coupé par des points de suspension reste permis sur la ligne du nom complet, jamais sur un nombre.
      for (const e of document.querySelectorAll('.pf-nombre, .pf-points, .lc-total, .pf-nom, .pf-jeton-nom, .ld-consigne > span, .pf-table .ell')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) s.push('coupé : ' + e.className + ' ' + e.textContent);
      // La pastille d'une tuile ne recouvre ni son nom ni son nombre.
      const croise = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.left < y.right - 0.5 && y.left < x.right - 0.5 && x.top < y.bottom - 0.5 && y.top < x.bottom - 0.5; };
      for (const t of document.querySelectorAll('.pf-tuile')) {
        const p = t.querySelector('.pf-points');
        if (!p || !t.offsetParent) continue;
        for (const c of ['.pf-nom', '.pf-nombre']) if (croise(p, t.querySelector(c))) s.push('pastille sur ' + c + ' : ' + t.dataset.cle);
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def controle(page, nom, w, h, capture, mini=44):
    tient(page, w, h, ['.pf-onglets', '.pf-saisie', '.barre-action'])
    touches_assez_grandes(page, f'{JEU} .pf-tuile, {JEU} .pf-jeton, {JEU} .pave button, {JEU} .pf-autre, {JEU} .barre-action button', mini)
    textes_tiennent(page, nom)
    calme(page); cap(page, capture)

def j1830(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, ('1830', '1830'), [a, b, c, d], JEU)
    police(page, 'Alfa Slab One')
    # On arrive sur la Bourse : huit compagnies, aucune cotée.
    assert choisi(page) == 'Bourse' and noms_tuiles(page) == ['PRR', 'NYC', 'CPR', 'B&O', 'C&O', 'Erie', 'NNH', 'B&M']
    assert page.locator('.pf-compte').inner_text() == '0/8' and active(page) == 'cours:prr'
    rappel(page, 'certificat du président')
    # Au clavier : Entrée passe à la compagnie suivante.
    taper(page, [126]); page.keyboard.press('Enter'); taper(page, [90]); page.keyboard.press('Enter')
    assert active(page) == 'cours:cpr' and page.locator('.pf-compte').inner_text() == '2/8'
    assert nombre_de(page, 'cours:prr') == '126' and nombre_de(page, 'cours:nyc') == '90'
    # Un cours au-dessus du sommet de la bourse est refusé.
    ecrire(page, 'cours:bo', 351); message(page, 'Pas plus de 350'); assert nombre_de(page, 'cours:bo') == '35'
    page.keyboard.press('Backspace'); page.keyboard.press('Backspace'); assert nombre_de(page, 'cours:bo') == '·'
    controle(page, '1830, Bourse', 390, 844, 'pf-1830-bourse')
    # Camille : 1 200 dollars, Mohawk & Hudson (110), trois actions PRR à 126.
    suivant(page); assert choisi(page) == a and active(page) == 'ligne:argent'
    assert noms_tuiles(page) == ['Argent', 'Privées', 'PRR', 'NYC', 'CPR', 'B&O', 'C&O', 'Erie', 'NNH', 'B&M']
    taper(page, [1200]); page.keyboard.press('Enter')
    assert active(page) == 'ligne:privees' and page.locator('.pf-jeton').count() == 6 and page.locator('.pave').count() == 0
    assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['SV', 'CS', 'DH', 'MH', 'CA', 'BO']
    jeton(page, 'MH').click(); assert jeton(page, 'MH').get_attribute('aria-pressed') == 'true' and points(page, 'ligne:privees') == '+110'
    controle(page, '1830, compagnies privées', 390, 844, 'pf-1830-privees')
    page.keyboard.press('Enter'); assert active(page) == 'parts:parts:prr' and page.locator('.pave').count() == 1
    taper(page, [3]); assert points(page, 'parts:parts:prr') == '+378' and lus(page) == [1200 + 110 + 378, None, None, None]
    # Pas plus de dix actions au pavé.
    taper(page, [0]); assert nombre_de(page, 'parts:parts:prr') == '3'; message(page, 'Pas plus de 10')
    # Une compagnie sans cours : ses actions ne valent rien tant que la Bourse ne l'a pas cotée.
    ecrire(page, 'parts:parts:cpr', 2); assert points(page, 'parts:parts:cpr') == '?' and lus(page)[0] == 1688
    controle(page, '1830, Camille', 390, 844, 'pf-1830-camille')
    # Hugo : 950 dollars, deux PRR, six NYC ; il reprend la compagnie privée de Camille, puis la lui rend.
    suivant(page); assert choisi(page) == b
    taper(page, [950]); ecrire(page, 'parts:parts:prr', 2); ecrire(page, 'parts:parts:nyc', 6)
    assert lus(page)[1] == 950 + 252 + 540
    cle(page, 'ligne:privees').click(); assert 'Camille' in jeton(page, 'MH').inner_text()
    jeton(page, 'MH').click(); message(page, 'Repris à Camille'); assert lus(page)[:2] == [1578, 1742 + 110]
    jeton(page, 'MH').click(); assert lus(page)[:2] == [1578, 1742]
    onglet(page, a); cle(page, 'ligne:privees').click(); jeton(page, 'MH').click(); assert lus(page)[0] == 1688
    # Inès : six PRR. Yanis n'a rien saisi : la partie ne se termine pas.
    onglet(page, c); taper(page, [0]); ecrire(page, 'parts:parts:prr', 6)
    terminer(page); message(page, 'Il manque le portefeuille de Yanis'); assert choisi(page) == d
    taper(page, [500])
    # CPR est détenue par Camille sans être cotée : l'app ramène à la Bourse, sur la bonne tuile.
    terminer(page); message(page, 'Il manque un cours : Canadian Pacific'); assert choisi(page) == 'Bourse' and active(page) == 'cours:cpr'
    taper(page, [67])
    # Onze actions PRR saisies : la compagnie n'en a que dix.
    calme(page); terminer(page); message(page, 'PRR : 11 actions saisies, il n’en existe que 10')
    onglet(page, c); ecrire(page, 'parts:parts:prr', 5)
    attendus = [1688 + 134, 1742, 5 * 126, 500]
    assert lus(page) == attendus, lus(page)
    reprendre(page, ('1830', '1830'), JEU)
    assert lus(page) == attendus and choisi(page) == 'Bourse' and page.locator('.pf-compte').inner_text() == '3/8'
    insets(page); page.wait_for_timeout(200)
    onglet(page, a); controle(page, '1830, iPhone', 390, 844, 'pf-1830-iphone')
    sans_defilement(page, '.pf-defile')
    terminer(page); fete_puis_fin(page, 'train')
    fin = scores_fin(page)
    assert fin['module'] == '1830' and fin['scores'] == {'p1': 1822, 'p2': 1742, 'p3': 630, 'p4': 500} and fin['vainqueurs'] == ['p1'], fin
    assert fin['detail']['cours'] == {'prr': 126, 'nyc': 90, 'cpr': 67} and fin['detail']['mains']['p1']['jetons'] == {'privees': ['mh']}, fin['detail']
    print('1830 :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .lc-fiche').count() == 4 and 'PRR' in page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert page.locator('.detail-pf .pf-cote').all_inner_texts() == ['PRR 126', 'NYC 90', 'CPR 67']
    cap(page, 'pf-1830-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : Hugo avait 100 dollars de plus ; il passe devant.
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(JEU)
    onglet(page, b); ecrire(page, 'ligne:argent', 1050)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores']['p2'] == 1842 and fin['vainqueurs'] == ['p2'], fin
    ctx.close(); nav.close()

def imperial(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:6])
    a, b, c = TOUS[:3]
    nouvelle_partie(page, ('imperial', 'imperial'), [a, b, c], JEU)
    assert choisi(page) == 'Nations' and noms_tuiles(page) == ['Autriche-H.', 'Italie', 'France', 'G.-Bretagne', 'Allemagne', 'Russie']
    rappel(page, 'facteur')
    # Points de puissance : la France à 17 (facteur 3), la Russie à 25 (facteur 5), l'Italie à 4 (facteur 0).
    ecrire(page, 'cours:france', 17); assert points(page, 'cours:france') == '×3'
    ecrire(page, 'cours:russie', 25); assert points(page, 'cours:russie') == '×5'
    ecrire(page, 'cours:italie', 4); assert points(page, 'cours:italie') == '×0'
    ecrire(page, 'cours:russie', 26); message(page, 'Pas plus de 25'); ecrire(page, 'cours:russie', 25)
    controle(page, 'Imperial, puissances', 390, 844, 'pf-imperial-puissances')
    # Camille : 6 millions, l'obligation française de 12 millions (intérêt 5) : 5 × 3 = 15.
    suivant(page); assert choisi(page) == a and noms_tuiles(page)[0] == 'Argent'
    taper(page, [6]); cle(page, 'titre:france').click()
    assert page.locator('.pf-jeton').count() == 9 and page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['2 M', '4 M', '6 M', '9 M', '12 M', '16 M', '20 M', '25 M', '30 M']
    jeton(page, '12 M').click(); assert nombre_de(page, 'titre:france') == '5' and points(page, 'titre:france') == '+15' and lus(page)[0] == 21
    controle(page, 'Imperial, obligations', 390, 844, 'pf-imperial-obligations')
    # Hugo : 2 millions, les obligations russes de 30 et de 2 (intérêts 9 et 1) : 10 × 5 = 50 ; une italienne de 9 : rien.
    suivant(page); taper(page, [2]); cle(page, 'titre:russie').click(); jeton(page, '30 M').click(); jeton(page, '2 M').click()
    cle(page, 'titre:italie').click(); jeton(page, '9 M').click(); assert points(page, 'titre:italie') == '0'
    assert lus(page)[:2] == [21, 52]
    # Une obligation n'existe qu'une fois par nation : Camille reprend la russe de 30 à Hugo.
    onglet(page, a); cle(page, 'titre:russie').click(); assert 'Hugo' in jeton(page, '30 M').inner_text()
    jeton(page, '30 M').click(); message(page, 'Repris à Hugo'); assert lus(page)[:2] == [21 + 45, 2 + 5]
    jeton(page, '30 M').click(); onglet(page, b); cle(page, 'titre:russie').click(); jeton(page, '30 M').click(); assert lus(page)[:2] == [21, 52]
    # Inès : 52 millions tout rond, sans obligation : égalité avec Hugo. Hugo a prêté à la Russie, la plus puissante : il gagne.
    onglet(page, c); taper(page, [52]); assert lus(page) == [21, 52, 52]
    reprendre(page, ('imperial', 'imperial'), JEU); assert lus(page) == [21, 52, 52]
    terminer(page); fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 21, 'p2': 52, 'p3': 52} and fin['vainqueurs'] == ['p2'] and fin['rangs'] == {'p2': 1, 'p3': 2, 'p1': 3}, fin
    print('Imperial :', fin['scores'], 'rangs', fin['rangs'])
    fin_puis_detail(page, '.detail-pf'); assert 'France' in page.locator('.detail-pf').inner_text(); cap(page, 'pf-imperial-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()
    # Imperial 2030 : la même tuile, les six puissances de 2030 ; l'exemple de la règle (l'Inde à 17, obligation de 12).
    nouvelle_partie(page, ('imperial 2030', 'imperial'), [a, b], JEU, avant=lambda: option(page, 'Édition', 'Imperial 2030'))
    assert noms_tuiles(page) == ['Russie', 'Chine', 'Inde', 'Brésil', 'États-Unis', 'Europe']
    ecrire(page, 'cours:inde', 17); suivant(page); taper(page, [0]); cle(page, 'titre:inde').click(); jeton(page, '12 M').click()
    suivant(page); taper(page, [3]); assert lus(page) == [15, 3]
    controle(page, 'Imperial 2030', 390, 844, 'pf-imperial-2030')
    terminer(page); fete_puis_fin(page, 'liesse')
    fin = scores_fin(page); assert fin['scores'] == {'p1': 15, 'p2': 3} and fin['detail']['edition'] == '2030', fin
    ctx.close(); nav.close()

def stockpile(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    noms = TOUS[:5]
    nouvelle_partie(page, 'stockpile', noms, JEU)
    assert choisi(page) == 'Bourse' and noms_tuiles(page) == ['AA', 'BB', 'CC', 'EE', 'LL', 'SS']
    rappel(page, 'majorités')
    for t, n in (('aa', 7), ('bb', 3), ('cc', 10)): ecrire(page, f'cours:{t}', n)
    # Camille : 21, deux AA et une AA fractionnée (4 en tout), une BB.
    suivant(page); taper(page, [21]); ecrire(page, 'parts:simples:aa', 2); ecrire(page, 'parts:doubles:aa', 1); ecrire(page, 'parts:simples:bb', 1)
    assert page.locator('.pf-intertitre').all_text_contents()[-1].startswith('Actions fractionnées')
    # Hugo : 34, trois AA, une BB. Inès : 8, une CC. Yanis et Lou : leurs billets seulement.
    suivant(page); taper(page, [34]); ecrire(page, 'parts:simples:aa', 3); ecrire(page, 'parts:simples:bb', 1)
    suivant(page); taper(page, [8]); ecrire(page, 'parts:simples:cc', 1)
    suivant(page); taper(page, [40]); suivant(page); taper(page, [66])
    # AA : Camille seule (4 contre 3) : 10. BB : égalité, 5 chacun. CC : Inès seule : 10.
    assert lus(page) == [21 + 28 + 3 + 15, 34 + 21 + 3 + 5, 8 + 10 + 10, 40, 66], lus(page)
    onglet(page, noms[0])
    assert 'AA +10' in page.locator('.pf-bilan').inner_text() and 'BB +5' in page.locator('.pf-bilan').inner_text()
    insets(page); page.wait_for_timeout(200)
    # Deux chiffres et une grosse valeur sur une tuile étroite : rien ne se recouvre, rien ne défile.
    ecrire(page, 'parts:doubles:cc', 12); assert points(page, 'parts:doubles:cc') == '+240'
    controle(page, 'Stockpile, tuiles étroites', 390, 844, 'pf-stockpile-etroit'); sans_defilement(page, '.pf-defile')
    cle(page, 'parts:doubles:cc').click(); page.keyboard.press('Backspace'); page.keyboard.press('Backspace'); assert lus(page)[0] == 67
    controle(page, 'Stockpile, Camille', 390, 844, 'pf-stockpile-camille')
    table(page); controle(page, 'Stockpile, Bourse', 390, 844, 'pf-stockpile-bourse')
    terminer(page); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 67, 'p2': 63, 'p3': 28, 'p4': 40, 'p5': 66} and fin['vainqueurs'] == ['p1'], fin
    print('Stockpile :', fin['scores'])
    fin_puis_detail(page, '.detail-pf'); assert 'Majorité' in page.locator('.detail-pf .lc-fiche').first.inner_text(); cap(page, 'pf-stockpile-detail')
    ctx.close(); nav.close()

def panamax(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b = TOUS[:2]
    nouvelle_partie(page, 'panamax', [a, b], JEU)
    assert choisi(page) == 'Marché' and noms_tuiles(page) == ['Rouge', 'Verte', 'Jaune', 'Noire']
    rappel(page, 'renflouement')
    ecrire(page, 'cours:rouge', 9); ecrire(page, 'cours:noire', 6)
    # Camille : 40, conseillers 12, primes des manches 1 et 3 (3 + 7), deux actions rouges, un renflouement.
    suivant(page); assert noms_tuiles(page)[:4] == ['Argent', 'Conseillers', 'Primes', 'Renflouements']
    taper(page, [40]); ecrire(page, 'ligne:conseillers', 12)
    cle(page, 'ligne:primes').click(); assert page.locator('.pf-jeton').count() == 3
    jeton(page, 'Manche 1').click(); jeton(page, 'Manche 3').click(); assert points(page, 'ligne:primes') == '+10'
    ecrire(page, 'ligne:renflouements', 1); assert points(page, 'ligne:renflouements') == '-15'
    ecrire(page, 'parts:parts:rouge', 2)
    assert lus(page)[0] == 40 + 12 + 10 + 18 - 15
    ecrire(page, 'parts:parts:rouge', 6); message(page, 'Pas plus de 5'); ecrire(page, 'parts:parts:rouge', 2)
    controle(page, 'Panamax, Camille', 390, 844, 'pf-panamax-camille')
    # Hugo : 52, conseillers 8, prime de la manche 2 (5), trois actions noires.
    suivant(page); taper(page, [52]); ecrire(page, 'ligne:conseillers', 8); cle(page, 'ligne:primes').click(); jeton(page, 'Manche 2').click()
    ecrire(page, 'parts:parts:noire', 3); assert lus(page) == [65, 83]
    # Égalité en tête : l'ordre du tour final départage ; l'app le demande.
    onglet(page, a); ecrire(page, 'ligne:argent', 58); assert lus(page) == [83, 83]
    terminer(page); assert 'ordre du tour' in page.locator('.feuille').inner_text()
    cap(page, 'pf-panamax-departage')
    page.locator('.feuille').get_by_role('button', name='Fermer').click(); page.wait_for_selector('.voile', state='detached')
    assert page.locator('.ecran-fin').count() == 0
    terminer(page); page.locator('.feuille .action', has_text='Hugo').click()
    fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 83, 'p2': 83} and fin['vainqueurs'] == ['p2'] and fin['detail']['departage'] == 'p2', fin
    print('Panamax :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf'); assert 'ordre du tour' in page.locator('.detail-pf').inner_text(); cap(page, 'pf-panamax-detail')
    ctx.close(); nav.close()

def j1862(p):
    # Petit écran, huit joueurs : neuf onglets qui défilent, vingt compagnies à la Bourse.
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS)
    nouvelle_partie(page, ('1862', '1862'), TOUS, JEU)
    assert page.locator('.pf-tuile').count() == 20 and page.locator('.lc-onglet').count() == 9
    ecrire(page, 'cours:ecr', 200); ecrire(page, 'cours:wsti', 1250)
    controle(page, '1862, Bourse', 320, 568, 'pf-1862-bourse', mini=40)
    # Un portefeuille ne montre que les compagnies cotées.
    suivant(page); assert noms_tuiles(page) == ['Argent', 'ECR', 'WStI']
    taper(page, [12345]); ecrire(page, 'parts:parts:ecr', 3); ecrire(page, 'parts:parts:wsti', 7)
    assert lus(page)[0] == 12345 + 600 + 8750
    controle(page, '1862, Camille', 320, 568, 'pf-1862-camille', mini=40)
    for i in range(1, 8): suivant(page); taper(page, [1000 + i])
    assert choisi(page) == 'Noé' and lus(page) == [21695] + [1000 + i for i in range(1, 8)]
    # L'onglet choisi reste à l'écran quand la rangée défile.
    b = page.locator('.lc-onglet[aria-pressed="true"]').bounding_box(); assert b['x'] >= 0 and b['x'] + b['width'] <= 320.5, b
    controle(page, '1862, Noé', 320, 568, 'pf-1862-noe', mini=40)
    suivant(page); assert choisi(page) == 'Bourse'
    terminer(page); fete_puis_fin(page, 'train')
    fin = scores_fin(page); assert fin['scores']['p1'] == 21695 and fin['vainqueurs'] == ['p1'], fin
    print('1862 :', fin['scores'])
    fin_puis_detail(page, '.detail-pf'); cap(page, 'pf-1862-detail')
    ctx.close(); nav.close()

def autres(p):
    # Une ouverture chiffrée de chacun des cinq autres jeux, à 390 × 844 puis une capture.
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:6])
    a, b, c = TOUS[:3]
    # 1846 : 800 dollars, deux IC à 150, 40 de compagnies privées.
    nouvelle_partie(page, ('1846', '1846'), [a, b, c], JEU)
    assert noms_tuiles(page) == ['B&O', 'C&O', 'Erie', 'GT', 'IC', 'NYC', 'PRR']
    ecrire(page, 'cours:ic', 150); suivant(page); taper(page, [800]); ecrire(page, 'ligne:privees', 40); ecrire(page, 'parts:parts:ic', 2)
    assert lus(page)[0] == 1140 and page.locator('.pf-jeton').count() == 0
    controle(page, '1846', 390, 844, 'pf-1846'); abandonner(page)
    # Shikoku 1889 : l'exemple de la règle (1 920 yens).
    nouvelle_partie(page, 'shikoku', [a, b], JEU); police(page, 'Kaisei Decol')
    ecrire(page, 'cours:ar', 110); ecrire(page, 'cours:ir', 90); suivant(page); taper(page, [840]); ecrire(page, 'parts:parts:ar', 6); ecrire(page, 'parts:parts:ir', 3)
    cle(page, 'ligne:privees').click(); assert page.locator('.pf-jeton').count() == 7; jeton(page, 'G').click()
    assert lus(page)[0] == 1920
    controle(page, 'Shikoku 1889', 390, 844, 'pf-1889'); abandonner(page)
    # 18Chesapeake : 812 dollars et dix actions B&O à 410.
    nouvelle_partie(page, '18chesapeake', [a, b], JEU)
    assert noms_tuiles(page) == ['B&O', 'C&A', 'C&O', 'LV', 'N&W', 'PRR', 'P&LE', 'SRR']
    ecrire(page, 'cours:bo', 410); suivant(page); taper(page, [812]); ecrire(page, 'parts:parts:bo', 10); assert lus(page)[0] == 4912
    cle(page, 'ligne:privees').click(); assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']
    controle(page, '18Chesapeake', 390, 844, 'pf-18chesapeake'); abandonner(page)
    # Skymines : 12 CrypCoins, sept parts Astrogo à 6 pièces, hélium 15, recherche 20.
    nouvelle_partie(page, 'skymines', [a, b], JEU); police(page, 'Orbitron')
    assert choisi(page) == 'Stations' and noms_tuiles(page) == ['Astrogo', 'Tawac', 'Skymine', 'Minerva']
    ecrire(page, 'cours:astrogo', 6); suivant(page); taper(page, [12]); ecrire(page, 'ligne:helium', 15); ecrire(page, 'ligne:recherche', 20); ecrire(page, 'parts:parts:astrogo', 7)
    assert lus(page)[0] == 89
    controle(page, 'Skymines', 390, 844, 'pf-skymines'); abandonner(page)
    # Chicago 1875 : seules les compagnies cotées entrent dans les portefeuilles ; égalité départagée aux objectifs.
    nouvelle_partie(page, 'chicago 1875', [a, b], JEU)
    assert page.locator('.pf-tuile').count() == 17
    ecrire(page, 'cours:elgin', 100); controle(page, 'Chicago 1875, Bourse', 390, 844, 'pf-chicago-bourse')
    suivant(page); assert noms_tuiles(page) == ['Argent', 'Objectifs', 'Elgin']
    taper(page, [0]); ecrire(page, 'parts:parts:elgin', 2); suivant(page); taper(page, [0]); ecrire(page, 'ligne:objectifs', 1)
    assert points(page, 'ligne:objectifs') == '+200' and lus(page) == [200, 200]
    controle(page, 'Chicago 1875', 390, 844, 'pf-chicago')
    terminer(page); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page); assert fin['scores'] == {'p1': 200, 'p2': 200} and fin['vainqueurs'] == ['p2'], fin
    print('Chicago 1875 :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    ctx.close(); nav.close()

def petits(p):
    # Petits écrans : Imperial à six (sept onglets) et Stockpile à 320 × 568, Panamax à 375 × 667.
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:6])
    nouvelle_partie(page, ('imperial', 'imperial'), TOUS[:6], JEU)
    assert page.locator('.lc-onglet').count() == 7
    ecrire(page, 'cours:bretagne', 25); ecrire(page, 'cours:autriche', 14)
    controle(page, 'Imperial, petit écran, nations', 320, 568, 'pf-petit-imperial-nations', mini=40)
    onglet(page, 'Max'); assert choisi(page) == 'Max'
    taper(page, [118]); cle(page, 'titre:bretagne').click(); jeton(page, '30 M').click(); jeton(page, '25 M').click(); jeton(page, '20 M').click()
    assert points(page, 'titre:bretagne') == '+120' and lus(page)[5] == 238
    controle(page, 'Imperial, petit écran, obligations', 320, 568, 'pf-petit-imperial-obligations', mini=40)
    # La même obligation chez un autre joueur : son nom tient sur le jeton.
    onglet(page, 'Camille'); cle(page, 'titre:bretagne').click(); assert 'Max' in jeton(page, '30 M').inner_text()
    controle(page, 'Imperial, petit écran, jeton pris', 320, 568, 'pf-petit-imperial-pris', mini=40)
    abandonner(page)
    nouvelle_partie(page, 'stockpile', TOUS[:5], JEU)
    for t, n in (('aa', 7), ('ss', 10)): ecrire(page, f'cours:{t}', n)
    suivant(page); taper(page, [105]); ecrire(page, 'parts:simples:aa', 12); ecrire(page, 'parts:doubles:ss', 11)
    assert lus(page)[0] == 105 + 84 + 220 + 20
    controle(page, 'Stockpile, petit écran', 320, 568, 'pf-petit-stockpile', mini=40)
    ctx.close(); nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, 'panamax', TOUS[:4], JEU)
    ecrire(page, 'cours:rouge', 12); suivant(page); taper(page, [140]); ecrire(page, 'ligne:conseillers', 25); ecrire(page, 'ligne:renflouements', 2); ecrire(page, 'parts:parts:rouge', 5)
    cle(page, 'ligne:primes').click(); jeton(page, 'Manche 2').click()
    assert lus(page)[0] == 140 + 25 + 5 - 30 + 60
    controle(page, 'Panamax, iPhone SE', 375, 667, 'pf-petit-panamax', mini=40)
    ctx.close(); nav.close()

def principal():
    parcours = {'1830': j1830, 'imperial': imperial, 'stockpile': stockpile, 'panamax': panamax, '1862': j1862, 'autres': autres, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Portefeuilles : tout est passé, console sans erreur.')

principal()
