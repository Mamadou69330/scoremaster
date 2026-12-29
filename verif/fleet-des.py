# Fleet : The Dice Game (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone : la feuille
# entière en quatre volets. À deux : bonus de départ, licence de cabillaud qui paie chaque bateau, revenus et pêche de
# tous par le bouton de la manche, étoile au carnet, rond « L ou B », crabe royal et son bonus (un seul joueur par
# bonus), club du capitaine, marché, annulation, reprise après rechargement, fin (29 à 10), détail, correction. Puis à
# quatre sur petit écran : chaque volet tient, chaque texte tient dans sa case. Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-fleet-des'
NOM = 'fleet : the dice'
VOLETS = ['Flottes', 'Port', 'Quai', 'Réserves']

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()
def volet(page, nom):
    page.locator('.sis-volet', has_text=nom).click()
    assert page.locator('.sis-volet[aria-pressed="true"]').inner_text().replace('\n', ' ') == nom
def piste(page, nom, fois=1):
    for _ in range(fois): page.locator(f'.sis-piste[data-piste="{nom}"]').click()
def batiment(page, nom): page.locator(f'.sis-outil[data-outil="{nom}"]').click()
def geste(page, texte): page.locator('.sis-geste', has_text=texte).first.click()
def choisir(page, texte):
    page.locator('.feuille .action', has_text=texte).click(); page.wait_for_selector('.feuille', state='detached')
def carnet(page): return page.locator('.sis-puce').all_inner_texts()
def reserves(page): return [int(t) for t in page.locator('.sis-compteurs b').all_inner_texts()]
def cochees(page, selecteur): return page.locator(f'{selecteur} .sis-boite.cochee').count()
def manche(page): return page.locator('.sis-manche').inner_text().replace('\n', ' ')
def phase(page): page.locator('.sis-manche').click()
def score(page): return [int(t) for t in page.locator('.sis-papier .sis-score dd').all_inner_texts()]
def pris(page, espece): return page.locator(f'.fl-flotte[data-espece="{espece}"] .fl-poisson.pris').count()

def textes_tiennent(page, nom):
    """Aucun texte ne sort de sa case, de son bouton ou de l'écran."""
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, cadre, marge = 0.5) => { const a = e.getBoundingClientRect(), b = cadre.getBoundingClientRect(); return a.left >= b.left - marge && a.right <= b.right + marge && a.top >= b.top - marge && a.bottom <= b.bottom + marge; };
      for (const e of document.querySelectorAll('.sis-boite .sis-dans')) if (e.offsetParent && !dans(e, e.parentElement, -1)) s.push('case : ' + e.textContent);
      for (const e of document.querySelectorAll('.sis-volet, .sis-geste, .sis-outil, .sis-piste, .sis-manche, .sis-compteurs, .sis-marche li, .sis-titre, .fl-bateau, .fl-hexagone, .fl-flotte, .sis-nom')) {
        if (!e.offsetParent) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.textContent.slice(0, 30));
        for (const f of e.children) if (f.offsetParent && !dans(f, e, 1)) s.push('sort de son cadre : ' + e.textContent.slice(0, 30) + ' / ' + f.textContent.slice(0, 20));
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def tous_les_volets(page, nom, largeur, hauteur):
    for v in VOLETS:
        volet(page, v)
        tient(page, largeur, hauteur, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
        touches_assez_grandes(page, f'{JEU} button'); textes_tiennent(page, f'{nom}, {v}')
        calme(page); cap(page, f'e12-fleet-{nom}-{VOLETS.index(v) + 1}')
        if v == 'Flottes':
            page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, f'e12-fleet-{nom}-1-bas')
            page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = 0; }')
    volet(page, 'Flottes')

def parcours(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b = TOUS[:2]
    nouvelle_partie(page, NOM, [a, b], JEU)
    police(page, 'Alfa Slab One'); insets(page); titre_tient(page)
    assert page.locator('.sis-volet').count() == 4 and page.locator('.fl-flotte').count() == 5
    assert [page.locator('.fl-flotte').nth(k).locator('.sis-piste .sis-boite').count() for k in range(5)] == [12] * 5
    assert ''.join(page.locator('.fl-flotte').first.locator('.sis-dans').all_inner_texts()) == 'LB?B??'
    assert page.locator('.fl-bateau.a-quai').count() == 15 and page.locator('.fl-flotte[data-espece="huitre"] .fl-poisson').count() == 30
    tient(page, 390, 844, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
    touches_assez_grandes(page, f'{JEU} button'); textes_tiennent(page, 'feuille vide')
    rappel(page, 'poisson')
    assert carnet(page) == [] and 'rien pour l’instant' in page.locator('.sis-carnet').inner_text() and reserves(page) == [0, 0]
    assert manche(page) == 'Manche 1 · Bateaux puis Revenus'
    calme(page); cap(page, 'e12-fleet-vide')

    # Camille : bonus de départ au cabillaud (une licence, un bateau : la licence paie déjà 1 pièce), puis les crevettes
    piste(page, 'cabillaud', 2); message(page, 'Cabillaud, licence 1 : 1 pièce par bateau lancé')
    calme(page); piste(page, 'cabillaud'); message(page, 'Cabillaud : bateau lancé · + 1 pièce.')
    assert reserves(page) == [1, 0] and totaux(page, '.lc-total') == [1, 0]
    calme(page); piste(page, 'crevette', 3); message(page, 'Crevettes : bateau lancé · + 1 pièce.')
    assert reserves(page) == [2, 0] and totaux(page, '.lc-total') == [3, 0] and cochees(page, '.fl-flotte[data-espece="crevette"]') == 3
    # Hugo : bonus de départ au homard
    onglet(page, b); piste(page, 'homard', 3)
    assert totaux(page, '.lc-total') == [3, 1] and reserves(page) == [0, 0]
    # Les revenus de tous : la troisième pièce de Camille est une étoile, qu'elle joue à la conserverie
    calme(page); phase(page); message(page, f'Manche 1, revenus : {a} + 1, {b} + 1.')
    assert manche(page) == 'Manche 1 · Revenus puis Ville' and reserves(page) == [1, 0]
    onglet(page, a); assert reserves(page) == [3, 0] and carnet(page) == ['Étoile']
    volet(page, 'Quai'); assert page.locator('.fl-hexagone:disabled').count() == 5
    calme(page); batiment(page, 'conserverie'); message(page, 'Conserverie : bâtiment fini.')
    assert carnet(page) == [] and totaux(page, '.lc-total') == [4, 1]
    batiment(page, 'conserverie'); message(page, 'Conserverie : bâtiment fini.')
    # La ville : un canoë (1 pièce du cabillaud), puis le marché (2 pièces, la sixième est une étoile)
    calme(page); phase(page); message(page, 'Manche 1 : la ville.')
    volet(page, 'Port'); calme(page); piste(page, 'inuit'); message(page, 'Canoës inuits : lancé · + 1 pièce.')
    volet(page, 'Réserves'); assert 'Dé Marché : + 2 pièces' in page.locator('.sis-papier').inner_text()
    assert page.locator('.sis-marche li.atteint').inner_text().replace('\n', ' ') == '0 à 4 2 pièces'
    calme(page); geste(page, 'Dé Marché'); message(page, 'Marché · + 2 pièces · Une étoile : une case à cocher où tu veux.')
    assert reserves(page) == [6, 0] and carnet(page) == ['Étoile'] and page.locator('.fl-pieces .sis-grain.plein').count() == 6
    volet(page, 'Flottes'); piste(page, 'crevette'); assert carnet(page) == []
    # Manche 2 : le rond « L ou B » des crevettes ouvre un choix ; un deuxième bateau
    calme(page); phase(page); message(page, 'Manche 2 sur 10 : les bateaux.')
    piste(page, 'crevette'); page.wait_for_selector('.feuille')
    assert 'Crevettes : licence ou bateau ?' in page.locator('.feuille').inner_text() and '2 pièces tout de suite' in page.locator('.feuille').inner_text()
    cap(page, 'e12-fleet-choix')
    choisir(page, 'Bateau'); message(page, 'Crevettes : bateau lancé · + 1 pièce.')
    assert ''.join(page.locator('.fl-flotte').first.locator('.sis-dans').all_inner_texts()) == 'LBBB??'
    assert totaux(page, '.lc-total') == [6, 1] and reserves(page) == [7, 0]
    onglet(page, b); piste(page, 'homard'); onglet(page, a)
    # Revenus, puis pêche de tous : quatre bateaux pour Camille, un pour Hugo
    calme(page); phase(page); message(page, f'Manche 2, revenus : {a} + 1, {b} + 1.')
    assert manche(page) == 'Manche 2 · Revenus puis Pêche'
    calme(page); phase(page); message(page, f'Manche 2, pêche : {a} + 4, {b} + 1.')
    assert totaux(page, '.lc-total') == [10, 2] and reserves(page) == [8, 4] and pris(page, 'crevette') == 2 and pris(page, 'cabillaud') == 1
    # Annuler défait la pêche de tous ; on la refait
    calme(page); annuler(page); assert totaux(page, '.lc-total') == [6, 1] and manche(page) == 'Manche 2 · Revenus puis Pêche'
    phase(page); message(page, 'pêche'); assert totaux(page, '.lc-total') == [10, 2]
    calme(page); phase(page); message(page, 'Manche 2 : la ville.')
    # Le crabe royal : la licence fait choisir un bonus ; Hugo ne peut plus prendre celui de Camille
    volet(page, 'Port'); piste(page, 'crabe', 5); page.wait_for_selector('.feuille')
    assert page.locator('.feuille .action').count() == 4 and page.locator('.feuille .action:disabled').count() == 0
    choisir(page, '1 point par 6 poissons'); message(page, 'Crabe royal : 1 point par 6 poissons.')
    assert totaux(page, '.lc-total') == [15, 2] and 'Bonus de fin : 1 point par 6 poissons' in page.locator('.sis-papier').inner_text()
    onglet(page, b); calme(page); piste(page, 'crabe', 5); page.wait_for_selector('.feuille')
    assert page.locator('.feuille .action:disabled').count() == 1 and f'Déjà pris par {a}' in page.locator('.feuille .action:disabled').inner_text()
    cap(page, 'e12-fleet-bonus')
    choisir(page, '2 points par bâtiment fini'); assert totaux(page, '.lc-total') == [15, 7]
    # Le club du capitaine : une pêche pour Camille seule (4 poissons de plus, 8 en tout : 1 point de bonus)
    onglet(page, a); calme(page); piste(page, 'club', 2); message(page, 'Club du capitaine : pêche pour toi seul · + 4 poissons.')
    assert totaux(page, '.lc-total') == [20, 7] and reserves(page) == [8, 8]
    volet(page, 'Réserves'); assert score(page) == [8, 5, 5, 1, 1, 20]
    assert page.locator('.sis-marche li.atteint').inner_text().replace('\n', ' ') == '5 à 11 3 pièces'
    # Les huîtres : ce qu'elles prendront à la pêche
    volet(page, 'Flottes'); calme(page); page.locator('.fl-choix', has_text='1 poisson et 1 pièce').click()
    assert page.locator('.fl-choix[aria-pressed="true"]').inner_text() == '1 poisson et 1 pièce'
    tous_les_volets(page, 'grand', 390, 844)

    # Reprise après rechargement : tout est là, plus rien à annuler
    reprendre(page, NOM, JEU); insets(page)
    assert totaux(page, '.lc-total') == [20, 7] and reserves(page) == [8, 8] and manche(page) == 'Manche 2 · Ville puis manche 3'
    assert page.locator('.fl-choix[aria-pressed="true"]').inner_text() == '1 poisson et 1 pièce'
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la dixième manche : confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text() and 'manche 2' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Jusqu'à la ville de la dixième manche : revenus et pêches se font seuls. Camille : ses quatre bateaux sont pleins
    # à la manche 6 (16 poissons), la conserverie paie alors 4 pièces de plus ; Hugo : 4 poissons.
    appuis = 0
    while not page.locator('.sis-manche').is_disabled():
        calme(page); phase(page); appuis += 1
        assert appuis < 40
    assert appuis == 1 + 4 * 3 + 4 * 4 - 1 and manche(page) == 'Manche 10 · Ville dernière phase'
    assert totaux(page, '.lc-total') == [29, 10] and reserves(page) == [32, 16] and len(carnet(page)) == 8
    onglet(page, b); assert reserves(page) == [10, 4]; onglet(page, a)
    volet(page, 'Réserves'); assert score(page) == [16, 5, 5, 1, 2, 29] and 'Revenus de la manche' in page.locator('.sis-papier').inner_text()
    assert '4 bateaux lancés, 4 bateaux pleins' in page.locator('.sis-papier').inner_text()
    calme(page); cap(page, 'e12-fleet-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['module'] == 'fleet-the-dice-game' and fin['scores'] == {'p1': 29, 'p2': 10} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-sis')
    fiches = page.locator('.detail-sis .lc-fiche')
    assert fiches.count() == 2 and 'Bâtiments finis : conserverie.' in fiches.first.inner_text()
    assert 'Licences : crevettes 1, cabillaud 1 ; crabe royal (1 point par 6 poissons).' in fiches.first.inner_text()
    assert '4 bateaux lancés, 4 pleins. 32 pièces.' in fiches.first.inner_text() and 'Bâtiments finis : aucun.' in fiches.nth(1).inner_text()
    cap(page, 'e12-fleet-detail')
    # Correction d'une partie passée : Hugo avait coché une case de la banque (2 points)
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(f'{JEU}.ecran-fixe')
    assert page.locator('.sis-manche').is_disabled()
    onglet(page, b); volet(page, 'Quai'); batiment(page, 'banque')
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores'] == {'p1': 29, 'p2': 12}
    nav.close()

    # Petit écran, quatre joueurs : chaque volet tient, chaque texte tient dans sa case
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, NOM, TOUS[:4], JEU)
    police(page, 'Alfa Slab One'); titre_tient(page)
    assert page.locator('.lc-onglet').count() == 4
    # Une colonne entière : trois licences et trois bateaux ; à la deuxième licence, 2 pièces
    piste(page, 'huitre', 4); piste(page, 'huitre'); choisir(page, 'Licence 2'); message(page, 'Huîtres, licence 2 : 8 poissons par bateau · + 2 pièces.')
    calme(page); piste(page, 'huitre', 3); piste(page, 'huitre'); choisir(page, 'Licence 3'); piste(page, 'huitre', 3)
    assert cochees(page, '.fl-flotte[data-espece="huitre"]') == 12 and page.locator('.fl-flotte[data-espece="huitre"] .fl-bateau.a-quai').count() == 0
    assert totaux(page, '.lc-total')[0] == 3 * 1 + 3
    calme(page); piste(page, 'huitre'); message(page, 'Huîtres : plus de case à cocher.')
    # Le buffet et ses hexagones, le chantier fini et ses étoiles
    volet(page, 'Quai'); batiment(page, 'buffet')
    page.locator('.fl-hexagone', has_text='Hom.').click(); page.locator('.fl-hexagone', has_text='Huît.').click()
    assert page.locator('.fl-hexagone[aria-pressed="true"]').count() == 2 and totaux(page, '.lc-total')[0] == 6 + 3
    batiment(page, 'chantier'); batiment(page, 'chantier')
    calme(page); geste(page, 'Étoile du chantier'); message(page, 'Chantier : un dé pris comme une étoile')
    assert carnet(page) == ['Étoile'] and 'reste 2' in page.locator('.sis-papier').inner_text()
    page.locator('.sis-puce').first.click(); assert carnet(page) == []
    volet(page, 'Port'); piste(page, 'barge', 3); piste(page, 'recherche', 2)
    # Deux manches : la pêche remplit les huîtres deux par deux
    for _ in range(5): calme(page); phase(page)
    assert manche(page) == 'Manche 2 · Pêche puis Ville'
    volet(page, 'Flottes'); assert pris(page, 'huitre') == 6
    tous_les_volets(page, 'petit', 320, 568)
    calme(page); page.get_by_role('button', name='Terminer la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    fete_puis_fin(page, 'navire')
    # huîtres : 6 poissons, 3 bateaux à 1, licence de niveau 3 ; buffet 3, chantier 2 ; deux navires de recherche
    assert scores_fin(page)['scores']['p1'] == 6 + 3 + 3 + 3 + 2 + 2
    nav.close()

def principal():
    with sync_playwright() as p:
        parcours(p)
    assert not erreurs, erreurs
    print('Fleet : The Dice Game : tout est passé, console sans erreur.')

principal()
