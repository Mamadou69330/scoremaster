# Colosseum (étape 12, famille 7), joué par Claude dans un navigateur à la taille d'un iPhone, sur l'écran des manches
# à barème. Une partie complète à trois : l'exemple de la règle (70 spectateurs), un jeton par toucher et son maximum
# (l'Empereur se reprend d'un second toucher), un seul Empereur pour la tablée, le podium donné par l'app, la coche des
# ex æquo, le meilleur spectacle au lieu de la somme, reprise après rechargement, fin, fête, détail.
# Puis cinq joueurs sur petit écran (320 × 568, 375 × 667). Points recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : partie, petits (tous par défaut).
import os, sys
sys.dont_write_bytecode = True

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'baremes.py'), encoding='utf-8').read().split('\ndef terminer_au_seuil', 1)[0], os.path.join(ICI, 'baremes.py'), 'exec'), globals())

JEU = '.jeu-colosseum'
def faces(page): return page.locator(f'{JEU} .bm-carte > .num:first-child').all_inner_texts()
def compte(page, valeur): return carte(page, valeur).locator('.lf-compte').inner_text()
def pris(page, valeur): return carte(page, valeur).get_attribute('aria-pressed')
def coche(page): return page.locator('.bm-champ:not([hidden]) .bm-coche')
def entier_a_l_ecran(page, selecteur):
    return page.evaluate("""(s) => { const e = document.querySelector(s).getBoundingClientRect(), c = document.querySelector('.le-corps').getBoundingClientRect(); return e.top >= c.top - 1 && e.bottom <= c.bottom + 1; }""", selecteur)
def comptes_a_cote(page, nom):
    """La pastille du compte d'un jeton ne recouvre pas son nom (mesuré sur le texte lui-même)."""
    souci = page.evaluate("""() => [...document.querySelectorAll('.jeu-colosseum .bm-carte')].filter((c) => {
      const p = c.querySelector('.lf-compte');
      if (!c.offsetParent || !p || !p.textContent) return false;
      const r = document.createRange(); r.selectNodeContents(c.querySelector('.num'));
      const b = p.getBoundingClientRect();
      return [...r.getClientRects()].some((a) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5);
    }).map((c) => c.textContent)""")
    assert not souci, f'{nom} : pastille sur le nom : {souci}'
def spectacle(page, nom, programme, jetons=()):
    choisir(page, nom); taper(page, programme)
    for j in jetons: carte(page, j).click()

def partie(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TROIS)
    nouvelle_partie(page, 'colosseum', TROIS, JEU); insets(page)
    assert titre(page) == 'Manche 1 sur 5', titre(page)
    assert faces(page) == ['Ancien', 'Abonné', 'Vedette', 'Médaille', 'Empereur', 'Consul', 'Sénateur'], faces(page)
    assert coche(page).count() == 0 and visibles(page, '.le-pave button').count() == 11
    valider(page, 'manche'); message(page, 'programme de Camille')
    # L'exemple de la règle : 24 + 5 + 15 + 8 + 7 + 5 + 6 = 70.
    spectacle(page, 'Camille', 24, ['abonne', 'ancien', 'ancien', 'ancien', 'vedette', 'vedette', 'empereur', 'consul', 'senateur', 'senateur'])
    assert resultat(page) == 'Camille : 70 points', resultat(page)
    assert lignes(page) == ['Programme : 24', 'Anciens +15, abonnés +5, vedettes +8', 'Empereur +7, Consuls +5, Sénateurs +6'], lignes(page)
    # Un jeton à plusieurs exemplaires porte son compte ; l'Empereur, unique, s'allume et se reprend d'un second toucher.
    assert compte(page, 'ancien') == '×3' and compte(page, 'senateur') == '×2' and compte(page, 'consul') == '×1', compte(page, 'ancien')
    assert pris(page, 'empereur') == 'true' and compte(page, 'empereur') == ''
    carte(page, 'empereur').click(); assert pris(page, 'empereur') == 'false' and resultat(page) == 'Camille : 63 points'
    carte(page, 'empereur').click(); assert resultat(page) == 'Camille : 70 points'
    carte(page, 'consul').click(); carte(page, 'consul').click(); message(page, 'Deux Consuls au plus')
    bouton(page, 'Retirer le dernier').click(); assert compte(page, 'consul') == '×1' and resultat(page) == 'Camille : 70 points'
    # Sur un iPhone de 390 points, le résultat et le début de son calcul se lisent sans faire défiler la page.
    assert entier_a_l_ecran(page, '.le-resultat-titre') and entier_a_l_ecran(page, '.le-resultat-lignes p:nth-child(2)'), 'le résultat est sous le bas de la page'
    controle(page, 'Colosseum, manche 1, Camille', 390, 844, 'co-01-camille'); comptes_a_cote(page, 'Colosseum, manche 1')
    # Un seul Empereur pour la tablée.
    spectacle(page, 'Hugo', 20, ['empereur']); spectacle(page, 'Inès', 0)
    assert resultat(page) == 'Inès : 0 point' and lignes(page) == ['Pas de spectacle à cette manche'], (resultat(page), lignes(page))
    valider(page, 'manche'); message(page, 'Il n’y a qu’un Empereur')
    choisir(page, 'Hugo'); carte(page, 'empereur').click()
    assert manche_ecrite(page) == ['+70', '+20', '+0'] and manque(page) == '', (manche_ecrite(page), manque(page))
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 5'); assert totaux(page) == [70, 20, 0]
    # Manche 2 : Camille a mené, l'app lui donne son podium (10 + 3) ; Hugo l'égale avec 70.
    spectacle(page, 'Camille', 10)
    assert resultat(page) == 'Camille : 13 points' and lignes(page) == ['Programme : 10', 'Podiums +3'] and coche(page).count() == 0, (resultat(page), lignes(page))
    spectacle(page, 'Hugo', 70); spectacle(page, 'Inès', 12)
    valider(page, 'manche'); attendre_titre(page, 'Manche 3 sur 5')
    # Seul le meilleur spectacle compte : Camille garde 70.
    assert totaux(page) == [70, 70, 12], totaux(page)
    recharger(page, 'colosseum', JEU); insets(page)
    assert titre(page) == 'Manche 3 sur 5' and totaux(page) == [70, 70, 12]
    # Manche 3 : égalité pour le podium de la manche 2 ; les deux ex æquo ont une coche, pas Inès.
    spectacle(page, 'Camille', 30); assert coche(page).count() == 1 and 'Podium à l’égalité' in coche(page).inner_text()
    spectacle(page, 'Inès', 50); assert coche(page).count() == 0
    spectacle(page, 'Hugo', 80); assert coche(page).count() == 1
    valider(page, 'manche'); message(page, 'Égalité à la manche 2')
    controle(page, 'Colosseum, manche 3, la coche du podium', 390, 844, 'co-02-coche')
    choisir(page, 'Camille'); coche(page).click(); choisir(page, 'Hugo'); coche(page).click()
    valider(page, 'manche'); message(page, 'Un seul podium pour la manche 2')
    choisir(page, 'Camille'); coche(page).click()
    # Camille : 30 + 3 (son podium de la manche 1) ; Hugo : 80 + 3 (celui de l'égalité).
    assert manche_ecrite(page) == ['+33', '+83', '+50'], manche_ecrite(page)
    valider(page, 'manche'); attendre_titre(page, 'Manche 4 sur 5'); assert totaux(page) == [70, 83, 50]
    # Manche 4 : Hugo a deux podiums (10 + 6) ; Camille ne donne pas de spectacle.
    spectacle(page, 'Camille', 0); spectacle(page, 'Hugo', 10); spectacle(page, 'Inès', 20)
    assert manche_ecrite(page) == ['+0', '+16', '+20'], manche_ecrite(page)
    valider(page, 'manche'); attendre_titre(page, 'Manche 5 sur 5'); assert totaux(page) == [70, 83, 50]
    # Manche 5 : Camille 90 + 3 ; Hugo 5 + 9 (trois podiums) ; Inès 30.
    spectacle(page, 'Camille', 90); spectacle(page, 'Hugo', 5); spectacle(page, 'Inès', 30)
    assert manche_ecrite(page) == ['+93', '+14', '+30'] and lignes(page) == ['Programme : 30'], (manche_ecrite(page), lignes(page))
    choisir(page, 'Hugo'); assert lignes(page) == ['Programme : 5', 'Podiums +9'], lignes(page)
    controle(page, 'Colosseum, manche 5, Hugo', 390, 844, 'co-03-derniere')
    assert principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [93, 83, 50] and fin['vainqueurs'] == [fin['participants'][0]], fin
    assert 'le meilleur spectacle l’emporte' in page.locator('.fin-tete p').last.inner_text(), page.locator('.fin-tete').inner_text()
    print('Colosseum :', list(fin['scores'].values()))
    cap(page, 'co-04-fin')
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert details(page) == ['Podium : Camille', 'Podium : Camille ou Hugo, au plus riche', 'Podium : Hugo', 'Podium : Hugo', 'Meilleur spectacle : Camille (93)'], details(page)
    assert page.locator('.fs-totaux .fs-libelle').inner_text() == 'Meilleur' and page.locator('.fs-totaux .fs-total').all_inner_texts() == ['93', '83', '50']
    cap(page, 'co-05-detail')
    nav.close()

def petits(p):
    for w, h, nom, haut in [(320, 568, 'petit', 0), (375, 667, 'se', 20)]:
        nav, ctx, page = lancer(p, w, h)
        cinq = QUATRE + ['Lou']
        joueurs(page, cinq)
        nouvelle_partie(page, 'colosseum', cinq, JEU)
        if haut: insets(page, haut, 0)
        for i, x in enumerate(cinq): spectacle(page, x, 112 - 9 * i, ['ancien'] * 4 + ['abonne'] * (i + 1) + ['vedette'] * 3 + ['medaille'] * 2 + (['empereur', 'consul'] if i == 0 else ['senateur'] if i < 4 else ['consul']))
        # Camille : 112 + 20 + 5 + 12 + 6 + 7 + 5 = 167.
        assert manche_ecrite(page)[0] == '+167', manche_ecrite(page)
        choisir(page, 'Camille'); assert len(lignes(page)) == 4, lignes(page)
        controle(page, f'Colosseum à cinq, Camille, {w} × {h}', w, h, f'co-{nom}-camille'); comptes_a_cote(page, f'Colosseum à cinq, {w} × {h}')
        valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 5')
        spectacle(page, 'Lou', 200, ['abonne'] * 10)
        controle(page, f'Colosseum à cinq, Lou, {w} × {h}', w, h, f'co-{nom}-lou'); comptes_a_cote(page, f'Colosseum à cinq, {w} × {h}')
        nav.close()

def principal():
    from playwright.sync_api import sync_playwright
    parcours = {'partie': partie, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Colosseum : tout est passé, console sans erreur.')

principal()
