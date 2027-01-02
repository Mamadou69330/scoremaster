# Vérification de la carte électorale de 1960 : Kennedy contre Nixon (étape 12, famille 7), jouée par Claude dans un
# navigateur à la taille d'un iPhone. « partie » : la vraie élection de 1960 (298 à 220, 19 à personne), un État repris,
# passé d'un camp à l'autre, annulé, le reste donné d'un coup, l'échange des candidats, la reprise après
# rechargement, le détail, la correction. « egalite » : départage au nombre d'États, puis aux cubes de soutien, puis
# victoire partagée. « petits » : 375 × 667 et 320 × 568. Les totaux sont recalculés à part, dans ce fichier.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-1960'
GE = dict(AL=11, AK=3, AZ=4, AR=8, CA=32, CO=6, CT=8, DE=3, FL=10, GA=12, HI=3, ID=4, IL=27, IN=13, IA=10, KS=8, KY=10, LA=10, ME=5, MD=9, MA=16, MI=20, MN=11, MS=8, MO=13,
          MT=4, NE=6, NV=3, NH=4, NJ=16, NM=4, NY=45, NC=14, ND=4, OH=25, OK=8, OR=6, PA=32, RI=4, SC=8, SD=4, TN=11, TX=24, UT=4, VT=3, VA=12, WA=9, WV=8, WI=12, WY=3)
A_KENNEDY = 'AR CT DE GA HI IL LA MD MA MI MN MO NV NJ NM NY NC PA RI SC TX WV'.split()
A_NIXON = 'AK AZ CA CO FL ID IN IA KS KY ME MT NE NH ND OH OK OR SD TN UT VT VA WA WI WY'.split()
somme = lambda codes: sum(GE[c] for c in codes)
n_etats = lambda n: f'{n} État{"s" if n > 1 else ""}'

def crayon(page, a): page.locator(f'.kn-camp.{a}').click()
def etat(page, code): return page.locator(f'.kn-carte [data-etat="{code}"]')
def donner(page, a, codes):
    crayon(page, a)
    for c in codes: etat(page, c).click()
def lu(page):
    """{camp: (grands électeurs, États)} tel qu'écrit en haut, et ce qui reste."""
    r = {a: (int(page.locator(f'.kn-camp.{a} .kn-total').inner_text()), page.locator(f'.kn-etats.{a}').inner_text()) for a in ('kennedy', 'nixon', 'personne')}
    return {**r, 'reste': int(page.locator('.kn-reste-ge').inner_text())}
def attendu(k, n, p=()):
    return {'kennedy': (somme(k), n_etats(len(k))), 'nixon': (somme(n), n_etats(len(n))), 'personne': (somme(p), n_etats(len(p))), 'reste': 537 - somme(k) - somme(n) - somme(p)}
def dit(page): return page.locator('.kn-dit').inner_text()
def terminer(page): page.get_by_role('button', name='Terminer la partie').click()

def textes_tiennent(page, nom):
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, c) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5; };
      const croise = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.left < y.right - 0.5 && y.left < x.right - 0.5 && x.top < y.bottom - 0.5 && y.top < x.bottom - 0.5; };
      for (const e of document.querySelectorAll('.kn-camp, .kn-legende, .kn-etat, .kn-pied, .kn-tout, .barre-action button')) {
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.className + ' ' + e.textContent);
        const f = [...e.children].filter((c) => c.offsetParent && c.textContent);
        f.forEach((c, i) => { if (!dans(c, e)) s.push('sort : ' + e.className + ' / ' + c.textContent); for (const d of f.slice(i + 1)) if (croise(c, d)) s.push('se recouvrent : ' + c.textContent + ' / ' + d.textContent); });
      }
      for (const e of document.querySelectorAll('.kn-reste > *')) for (const c of document.querySelectorAll('.kn-etat')) if (croise(e, c)) s.push('reste sur ' + c.textContent);
      for (const e of document.querySelectorAll('.kn-qui .ell, .kn-nom, .kn-total, .kn-etats, .kn-majorite, .kn-code, .kn-ge')) if (e.scrollWidth > e.clientWidth + 1) s.push('texte coupé : ' + e.textContent);
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def controle(page, nom, w, h, capture, large=26, haut=36):
    tient(page, w, h, ['.kn-camps', '.barre-action'])
    touches_assez_grandes(page, f'{JEU} .kn-camp, {JEU} .kn-tout, {JEU} .barre-action button')
    petites = page.evaluate('([l, t]) => [...document.querySelectorAll(".kn-etat")].map((b) => b.getBoundingClientRect()).filter((r) => r.width < l || r.height < t).map((r) => [r.width, r.height])', [large, haut])
    assert not petites, f'{nom} : cases trop petites {petites[:3]}'
    textes_tiennent(page, nom); titre_tient(page)
    calme(page); cap(page, capture)

def partie(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Hugo', 'Inès'])
    nouvelle_partie(page, ('1960', '1960'), ['Camille', 'Hugo'], JEU); insets(page); police(page, 'Playfair Display')
    assert lu(page) == attendu([], []) and dit(page) == 'Choisis un candidat, touche ses États.'
    assert page.locator('.kn-etat').count() == 50 and page.locator('.kn-majorite').inner_text() == '269 pour gagner'
    rappel(page, 'Unpledged Electors')
    controle(page, '1960, départ', 390, 844, 'kn-depart'); sans_defilement(page, '.kn-corps')
    terminer(page); message(page, 'Il reste 50 États à donner.')

    # Donner, reprendre, faire passer, annuler.
    donner(page, 'kennedy', ['OH']); assert dit(page) == 'Ohio (25) à Kennedy' and lu(page) == attendu(['OH'], [])
    donner(page, 'nixon', ['OH']); assert dit(page) == 'Ohio (25) à Nixon' and lu(page) == attendu([], ['OH'])
    etat(page, 'OH').click(); assert dit(page) == 'Ohio (25) à donner' and lu(page) == attendu([], [])
    for suite in (attendu([], ['OH']), attendu(['OH'], []), attendu([], [])):
        page.get_by_role('button', name='Annuler', exact=True).click(); assert lu(page) == suite
    page.get_by_role('button', name='Annuler', exact=True).click(); message(page, 'Rien à annuler.')

    # La vraie élection : les États de Kennedy un à un, les deux du Sud à personne, puis le reste à Nixon.
    donner(page, 'kennedy', A_KENNEDY); assert page.locator('.kn-majorite').inner_text() == 'Kennedy a la majorité'
    donner(page, 'personne', ['AL', 'MS']); donner(page, 'nixon', A_NIXON[:9])
    assert lu(page) == attendu(A_KENNEDY, A_NIXON[:9], ['AL', 'MS'])
    controle(page, '1960, en cours', 390, 844, 'kn-en-cours')
    reprendre(page, ('1960', '1960'), JEU); insets(page)
    assert lu(page) == attendu(A_KENNEDY, A_NIXON[:9], ['AL', 'MS']), 'la partie a changé après un rechargement'
    crayon(page, 'nixon'); page.get_by_role('button', name='Le reste à Nixon').click()
    assert dit(page) == f'{len(A_NIXON) - 9} États de plus à Nixon' and lu(page) == attendu(A_KENNEDY, A_NIXON, ['AL', 'MS'])
    assert page.locator('.kn-tout').is_disabled() and page.locator('.kn-reste-etats').inner_text() == 'tout est donné'

    # Échange des candidats : les États restent au candidat, les noms changent de côté.
    noms = lambda: page.locator('.kn-qui .ell').all_inner_texts()
    assert noms() == ['Camille', 'Hugo']
    page.get_by_role('button', name='Menu du jeu').click(); page.locator('.feuille .action', has_text='Échanger les candidats').click()
    message(page, 'Hugo joue maintenant Kennedy, Camille joue Nixon.'); assert noms() == ['Hugo', 'Camille'] and lu(page) == attendu(A_KENNEDY, A_NIXON, ['AL', 'MS'])
    controle(page, '1960, tout donné', 390, 844, 'kn-tout-donne')
    terminer(page); fete_puis_fin(page, 'confettis')
    r = scores_fin(page)
    assert r['module'] == '1960' and r['scores'] == {'p1': 220, 'p2': 298} and r['vainqueurs'] == ['p2'], r
    cap(page, 'kn-fin')
    fin_puis_detail(page, '.detail-kn')
    assert page.locator('.detail-kn .ts-issue').inner_text() == 'Hugo (Kennedy) gagne : 298 grands électeurs contre 220.'
    assert 'À personne : Alabama (11), Mississippi (8).' in page.locator('.detail-kn').inner_text()
    textes_tiennent(page, 'détail'); cap(page, 'kn-detail')
    page.locator('.detail-kn .kn-carte').scroll_into_view_if_needed(); cap(page, 'kn-detail-carte')

    # Correction : le Texas et l'Illinois passent à Nixon, qui gagne.
    page.get_by_role('button', name='Corriger').first.click(); page.wait_for_selector('.ecran-fixe' + JEU)
    donner(page, 'nixon', ['TX', 'IL']); page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    r = scores_fin(page); assert r['scores'] == {'p1': 271, 'p2': 247} and r['vainqueurs'] == ['p1'], r
    nav.close()

def egalite(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Hugo'])
    def jouer(k, n):
        nouvelle_partie(page, ('1960', '1960'), ['Camille', 'Hugo'], JEU); insets(page)
        donner(page, 'kennedy', k); donner(page, 'nixon', n); crayon(page, 'personne'); page.get_by_role('button', name='Le reste à personne').click()
        assert lu(page)['kennedy'][0] == lu(page)['nixon'][0] == 32
        terminer(page)
    def issue(texte):
        fete_puis_fin(page, 'confettis'); r = scores_fin(page)
        fin_puis_detail(page, '.detail-kn'); assert page.locator('.detail-kn .ts-issue').inner_text() == texte, page.locator('.detail-kn .ts-issue').inner_text()
        page.reload(); page.wait_for_selector('.tuile')
        return r
    jouer(['CA'], ['IL', 'ME']); assert issue('Hugo (Nixon) gagne à 32 partout : 2 États contre 1.')['vainqueurs'] == ['p2']
    jouer(['CA'], ['PA']); page.locator('.feuille .action', has_text='Nixon').wait_for(); cap(page, 'kn-egalite')
    page.locator('.feuille .action', has_text='Nixon').click()
    assert issue('Hugo (Nixon) gagne à 32 partout : plus de cubes de soutien.')['vainqueurs'] == ['p2']
    jouer(['CA'], ['PA']); page.locator('.feuille .action', has_text='Autant').click()
    assert issue('Victoire partagée : 32 grands électeurs et 1 État chacun.')['vainqueurs'] == ['p1', 'p2']
    nav.close()

def petits(p):
    for w, h, haut, bas in ((375, 667, 20, 0), (320, 568, 20, 0)):
        nav, ctx, page = lancer(p, w, h)
        joueurs(page, ['Camille', 'Hugo'])
        nouvelle_partie(page, ('1960', '1960'), ['Camille', 'Hugo'], JEU); insets(page, haut, bas); police(page, 'Playfair Display')
        controle(page, f'1960, {w}, départ', w, h, f'kn-{w}-depart')
        donner(page, 'kennedy', A_KENNEDY); donner(page, 'personne', ['AL', 'MS']); donner(page, 'nixon', A_NIXON)
        assert lu(page) == attendu(A_KENNEDY, A_NIXON, ['AL', 'MS'])
        assert page.locator('.kn-camps').bounding_box()['y'] >= 0, 'les candidats restent en vue'
        controle(page, f'1960, {w}, plein', w, h, f'kn-{w}-plein')
        page.locator('.kn-pied').scroll_into_view_if_needed(); cap(page, f'kn-{w}-bas')
        terminer(page); fete_puis_fin(page, 'confettis'); fin_puis_detail(page, '.detail-kn'); textes_tiennent(page, f'détail {w}'); cap(page, f'kn-{w}-detail')
        nav.close()

def principal():
    voulus = sys.argv[1:] or ['partie', 'egalite', 'petits']
    with sync_playwright() as p:
        for nom, parcours in (('partie', partie), ('egalite', egalite), ('petits', petits)):
            if nom in voulus: parcours(p); print(nom, ': passé')
    assert not erreurs, erreurs
    print('1960 : tout est passé, console sans erreur.')

principal()
