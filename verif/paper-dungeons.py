# Paper Dungeons (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone : la feuille entière en
# quatre volets. À deux : carte Donjon choisie, missions, pouvoirs (guérisseur, vétéran), objectifs, crânes, sbires,
# pièges, potions qui encaissent, mur et rivière refusés, artefacts, mission faite, combat du Minotaure (gagné et fui),
# prime, annulation, reprise après rechargement, deux monstres fuis, fin (13 à -5), détail, correction. Puis à huit sur
# petit écran : chaque volet tient, chaque texte tient dans sa case, sbire tué à distance, mort et résurrection.
# Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-paper-dungeons'
NOM = 'paper dungeons'
VOLETS = ['Donjon', 'Équipe', 'Vie', 'Cartes']

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()
def volet(page, nom):
    page.locator('.sis-volet', has_text=nom).click()
    assert page.locator('.sis-volet[aria-pressed="true"]').inner_text().strip() == nom
def salle(page, s): page.locator(f'.pd-salle[data-salle="{s}"]').click()
def heros(page, h): page.locator(f'.pd-piste[data-heros="{h}"]').click()
def artefact(page, a): page.locator(f'.pd-artefact[data-artefact="{a}"]').click()
def carte(page, c): page.locator(f'.pd-carte[data-carte="{c}"]').click(); page.wait_for_selector('.feuille')
def ferme(page): page.wait_for_selector('.feuille', state='detached')
def choisir(page, texte): page.locator('.feuille .action', has_text=texte).first.click(); ferme(page)
def fermer_feuille(page): page.locator('.feuille .fermer').click(); ferme(page)
def carnet(page): return [t.strip() for t in page.locator('.sis-puce').all_inner_texts()]
def jouer(page, texte, choix): page.locator('.sis-puce', has_text=texte).first.click(); choisir(page, choix)
def compteurs(page): return [int(t) for t in page.locator('.sis-compteurs b').all_inner_texts()]
def manche(page): return page.locator('.sis-manche').inner_text().replace('\n', ' ')
def suite(page): page.locator('.sis-manche').click()
def geste(page, texte): page.locator('.sis-geste', has_text=texte).first.click()
def score(page): return [t.replace('−', '-') for t in page.locator('.sis-papier .sis-score dd').all_inner_texts()]
def totaux_lus(page): return [int(t.replace('−', '-')) for t in page.locator('.lc-total').all_inner_texts()]
def cranes(page, n):
    suite(page); page.wait_for_selector('.pd-cranes'); page.locator('.pd-cranes button').nth(n).click(); ferme(page)

def textes_tiennent(page, nom):
    """Aucun texte ne sort de sa case, de son bouton ou de l'écran."""
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, cadre, marge) => { const a = e.getBoundingClientRect(), b = cadre.getBoundingClientRect(); return a.left >= b.left - marge && a.right <= b.right + marge && a.top >= b.top - marge && a.bottom <= b.bottom + marge; };
      for (const e of document.querySelectorAll('.sis-volet, .sis-geste, .pd-salle, .pd-haut, .pd-bas, .pd-piste, .pd-artefact, .sis-pied-outil, .pd-carte, .pd-carte-texte, .pd-trio, .pd-fiole, .pd-suite, .sis-case, .sis-manche, .sis-compteurs, .sis-titre, .sis-puce, .pd-bareme, .pd-liste > span')) {
        if (!e.offsetParent) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.className + ' ' + e.textContent.slice(0, 30));
        for (const f of e.children) if (f.offsetParent && !dans(f, e, 1)) s.push('sort de son cadre : ' + e.className + ' ' + e.textContent.slice(0, 30) + ' / ' + f.textContent.slice(0, 20));
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def tous_les_volets(page, nom, largeur, hauteur):
    for i, v in enumerate(VOLETS):
        volet(page, v)
        tient(page, largeur, hauteur, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
        calme(page); cap(page, f'e12-paper-{nom}-{i + 1}')
        page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }')
        if page.locator('.sis-corps').evaluate('(e) => e.scrollTop') > 4: cap(page, f'e12-paper-{nom}-{i + 1}-bas')
        page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = 0; }')
        touches_assez_grandes(page, f'{JEU} button:not(.lc-onglet)'); textes_tiennent(page, f'{nom}, {v}')
    volet(page, 'Donjon')

def parcours(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:8])
    a, b = TOUS[:2]
    nouvelle_partie(page, NOM, [a, b], JEU)
    insets(page); titre_tient(page)
    assert page.locator('.pd-salle').count() == 42 and totaux_lus(page) == [0, 0] and compteurs(page) == [4, 0, 0, 0] and carnet(page) == []
    assert manche(page) == 'Manche 1 sur 8 compter les crânes'
    tient(page, 390, 844, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
    cap(page, 'e12-paper-depart')
    rappel(page, 'ressuscite')

    # La table : le donjon (toucher une salle le demande aussi), trois missions, les cartes de chacun
    salle(page, 'A1'); page.wait_for_selector('.pd-donjons'); assert page.locator('.pd-donjons button').count() == 12
    page.wait_for_timeout(350); cap(page, 'e12-paper-donjons')
    page.locator('.pd-donjons button').nth(0).click(); ferme(page); message(page, 'Donjon choisi.')
    assert page.locator('.pd-salle .pd-monstre').count() == 3 and page.locator('.pd-salle.ouverte').count() == 6
    volet(page, 'Cartes'); carte(page, 'missions')
    for m in ['potions8', 'sante12', 'salles15']: page.locator(f'.pd-missions-choix [data-mission="{m}"]').click()
    assert page.locator('.pd-missions-choix button:not([disabled])').count() == 3
    page.wait_for_timeout(350); cap(page, 'e12-paper-missions'); fermer_feuille(page)
    carte(page, 'pouvoir'); assert page.locator('.feuille .action').count() == 16
    page.wait_for_timeout(350); cap(page, 'e12-paper-pouvoirs')
    choisir(page, 'Guérisseur'); message(page, 'Pouvoir : guérisseur · 2 potions.')
    carte(page, 'objectif'); choisir(page, 'Potions préparées')
    onglet(page, b); carte(page, 'pouvoir'); choisir(page, 'Vétéran'); message(page, 'Pouvoir : vétéran · à jouer : un niveau · à jouer : un niveau.')
    carte(page, 'objectif'); choisir(page, 'Points de vie')
    assert carnet(page) == ['Niveau', 'Niveau']
    jouer(page, 'Niveau', 'Guerrier'); jouer(page, 'Niveau', 'Mage'); assert carnet(page) == [] and compteurs(page) == [6, 0, 0, 0]

    # Manche 1 : un crâne. Camille l'encaisse sur une potion, Hugo sur un cœur
    calme(page); cranes(page, 1); message(page, '1 crâne : un dégât')
    assert compteurs(page) == [5, 0, 0, 0] and manche(page) == 'Finir la manche 1 monstre à la fin de la 3'
    onglet(page, a); assert compteurs(page) == [4, 3, 0, 0]
    # Camille : D1, gobelin de niveau 3 contre un voleur au niveau 1 ; C1, la quatrième potion donne un niveau
    volet(page, 'Donjon'); calme(page); salle(page, 'D2'); message(page, 'On entre par une salle de la rangée du bas.')
    calme(page); salle(page, 'D1'); message(page, 'Salle D1, gobelin de niveau 3 · 2 dégâts · 1 potion.')
    assert compteurs(page) == [4, 2 * 3 - 3, 0, 1]
    calme(page); salle(page, 'D2'); message(page, 'Un mur : il faut la cape')
    calme(page); salle(page, 'F1'); message(page, 'Cette salle ne touche pas la tienne.')
    calme(page); salle(page, 'C1'); message(page, 'Salle C1 · 1 potion · à jouer : un niveau.')
    jouer(page, 'Niveau', 'Clerc'); message(page, 'Clerc au niveau 2'); assert compteurs(page) == [5, 5, 0, 1] and carnet(page) == []
    volet(page, 'Vie'); calme(page); geste(page, 'Préparer 2 potions'); message(page, 'Potions · 2 potions.')
    assert page.locator('.pd-fiole.pleine').count() == 6 and page.locator('.pd-fiole .coeur.plein').count() == 3
    # Hugo : A1, fantôme de niveau 3 contre un mage au niveau 2 ; la rivière l'arrête ; guerrier au niveau 3
    onglet(page, b); volet(page, 'Donjon'); calme(page); salle(page, 'A1'); message(page, 'Salle A1, fantôme de niveau 3 · 1 dégât · 2 potions.')
    calme(page); salle(page, 'A2'); message(page, 'Une rivière')
    volet(page, 'Équipe'); heros(page, 'guerrier'); assert page.locator('.pd-piste[data-heros="guerrier"] .pleine').count() == 3 and compteurs(page) == [7 - 2, 4, 0, 1]
    calme(page); suite(page); message(page, 'Manche 2 sur 8')

    # Manche 2 : pas de crâne
    calme(page); cranes(page, 0); message(page, 'Pas de crâne.')
    volet(page, 'Équipe'); artefact(page, 'couronne'); artefact(page, 'couronne'); message(page, 'Couronne du roi juste : fini.')
    calme(page); artefact(page, 'couronne'); message(page, 'déjà fini')
    assert totaux_lus(page)[1] == 0 + 6 + 1 - 3
    volet(page, 'Vie'); geste(page, 'Préparer 2 potions'); jouer(page, 'Niveau', 'Clerc'); assert compteurs(page) == [8 - 2, 8, 0, 1]
    onglet(page, a); volet(page, 'Donjon'); calme(page)
    salle(page, 'C2'); message(page, 'Salle C2, un piège · 1 dégât.'); salle(page, 'C3')
    volet(page, 'Vie'); calme(page); geste(page, 'Préparer 2 potions'); message(page, 'mission faite : préparer 8 potions'); assert carnet(page) == ['Artefact']
    jouer(page, 'Artefact', 'Épée flamboyante')
    volet(page, 'Donjon'); salle(page, 'D3'); salle(page, 'E3'); jouer(page, 'Niveau', 'Voleur')
    assert compteurs(page) == [6, 2 * 9 - 5, 0, 1] and page.locator('.pd-salle.vue').count() == 6 and page.locator('.pd-salle.ici').get_attribute('data-salle') == 'E3'
    # heros au plus bas : 0 ; épée : 1 ; sbire : 1 ; objectif 9 potions : 4 ; guérisseur : 2 ; mission : 4
    assert totaux_lus(page) == [1 + 1 + 4 + 2 + 4, 4]
    calme(page); cap(page, 'e12-paper-chemin')
    suite(page)

    # Manche 3 : deux crânes, puis le Minotaure
    calme(page); cranes(page, 2); message(page, '2 crânes')
    volet(page, 'Équipe'); heros(page, 'guerrier'); heros(page, 'guerrier'); assert compteurs(page) == [8, 11, 0, 1]
    assert manche(page) == 'Combattre le monstre 1 carte à choisir'
    suite(page); page.wait_for_selector('.feuille'); assert page.locator('.feuille .action').count() == 4
    page.locator('.feuille .action', has_text='Minotaure').click(); page.wait_for_selector('.pd-combat')
    lignes = [t.replace('\n', ' ') for t in page.locator('.pd-combat').all_inner_texts()]
    assert lignes == [f'{a} force 11, 3 dégâts, prime : un niveau + 2', f'{b} fuit : monstre pas atteint − 3'], lignes
    page.wait_for_timeout(350); cap(page, 'e12-paper-combat'); fermer_feuille(page)
    assert carnet(page) == ['Niveau'] and compteurs(page) == [8, 8, 0, 1] and manche(page) == 'Manche 4 commencer' and totaux_lus(page) == [14, 1]
    jouer(page, 'Niveau', 'Mage'); assert totaux_lus(page) == [17, 1]  # le plus faible passe au niveau 2 : 3 points
    # Annuler, puis refaire ; fermer l'app et revenir
    annuler(page); assert totaux_lus(page) == [14, 1] and carnet(page) == ['Niveau']; jouer(page, 'Niveau', 'Mage')
    reprendre(page, NOM, JEU); assert totaux_lus(page) == [17, 1] and manche(page) == 'Manche 4 commencer' and compteurs(page) == [9, 8, 0, 1]
    insets(page)
    suite(page); calme(page); cranes(page, 0)

    # Manche 4 : douze potions (une gemme) ; Hugo vainc l'orque sans dégât, une moitié d'épée
    volet(page, 'Vie'); geste(page, 'Préparer 2 potions'); calme(page); geste(page, 'Préparer 2 potions'); message(page, 'Potions · 1 potion · 1 gemme.')
    calme(page); geste(page, 'Préparer 2 potions'); message(page, 'Les douze potions sont préparées.')
    assert totaux_lus(page)[0] == 17 + 3 + 2
    onglet(page, b); volet(page, 'Donjon'); calme(page); salle(page, 'B1'); message(page, 'Salle B1, orque de niveau 3 · à jouer : un artefact.')
    jouer(page, 'Artefact', 'Épée flamboyante'); assert totaux_lus(page) == [22, 1 + 2 + 1]
    onglet(page, a); tous_les_volets(page, 'grand', 390, 844)
    # Terminer avant la fin demande confirmation ; puis on avance jusqu'au bout, les deux monstres sont fuis
    page.get_by_role('button', name='Terminer la partie').click(); assert 'manche 4' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    suite(page)
    for m in (5, 6, 7, 8):
        calme(page); cranes(page, 0); suite(page)
        if m == 6: choisir_monstre(page, 'Chimère'); suite(page)
        if m == 8: choisir_monstre(page, 'Hydre')
    assert manche(page) == 'Partie finie reste à compter' and page.locator('.sis-manche').is_disabled() and totaux_lus(page) == [22 - 9, 4 - 9]
    volet(page, 'Cartes'); assert score(page) == ['2', '-4', '-5', '3', '1', '3', '1', '0', '0', '8', '4', '13'], score(page)
    calme(page); cap(page, 'e12-paper-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'dragon')
    fin = scores_fin(page)
    assert fin['module'] == 'paper-dungeons' and fin['scores'] == {'p1': 13, 'p2': -5} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-sis')
    fiches = page.locator('.detail-sis .lc-fiche')
    assert fiches.count() == 2 and 'Guerrier 3, Mage 2, Clerc 2, Voleur 2. 6 salles, 1 sbire, 1 gemme, 12 potions.' in fiches.first.inner_text() and 'Artefacts : couronne du roi juste.' in fiches.nth(1).inner_text()
    cap(page, 'e12-paper-detail')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(f'{JEU}.ecran-fixe')
    volet(page, 'Cartes'); page.get_by_role('button', name='Un point de plus').click(); assert score(page)[-2:] == ['1', '14']
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores'] == {'p1': 14, 'p2': -5}
    nav.close()

    # Petit écran, huit joueurs
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:8])
    nouvelle_partie(page, NOM, TOUS[:8], JEU, avant=lambda: option(page, 'Gemmes qui disparaissent', 'Avec'))
    titre_tient(page); assert page.locator('.lc-onglet').count() == 8
    volet(page, 'Cartes'); carte(page, 'donjon'); page.locator('.pd-donjons button').nth(9).click(); ferme(page)
    for k, m in [(1, 'Gargouille'), (2, 'Élémentaire'), (3, 'Guetteur')]: carte(page, f'monstre{k}'); choisir(page, m)
    carte(page, 'missions')
    for m in ['niveaux3', 'quatre4', 'artefacts4']: page.locator(f'.pd-missions-choix [data-mission="{m}"]').click()
    fermer_feuille(page)
    # L'assassin tue deux sbires à distance
    carte(page, 'pouvoir'); choisir(page, 'Assassin'); assert carnet(page) == ['Tuer un sbire', 'Tuer un sbire']
    page.locator('.sis-puce').first.click(); page.wait_for_timeout(350); cap(page, 'e12-paper-sbires')
    page.locator('.pd-sbires-choix button', has_text='A5').click(); ferme(page)
    page.locator('.sis-puce').first.click(); assert page.locator('.pd-sbires-choix button[disabled]').count() == 1
    page.locator('.pd-sbires-choix button', has_text='D6').click(); ferme(page); assert compteurs(page)[3] == 2 and carnet(page) == []
    carte(page, 'objectif'); choisir(page, 'Pièges, murs et rivières franchis')
    # Cinq dégâts pour quatre points de vie : mort et ressuscitée
    volet(page, 'Vie'); calme(page)
    for _ in range(4): geste(page, 'Un dégât')
    calme(page); geste(page, 'Un dégât'); message(page, '1 dégât · mort et ressuscité : − 9 points.'); assert 'Ressuscité' in page.locator('.pd-mort').inner_text()
    volet(page, 'Donjon')
    # Le plan défile : la rangée d'entrée est en vue d'emblée
    assert page.evaluate("(() => { const c = document.querySelector('.sis-corps').getBoundingClientRect(), s = document.querySelector('[data-salle=\"A1\"]').getBoundingClientRect(); return s.top >= c.top - 1 && s.bottom <= c.bottom + 1; })()")
    for s in ['E1', 'F1', 'F2', 'A2']: salle(page, s)
    volet(page, 'Équipe')
    for _ in range(5): heros(page, 'voleur')
    artefact(page, 'medaillon'); artefact(page, 'medaillon'); artefact(page, 'grimoire')
    # voleur au niveau 6 : 1 ; sbires A5, D6, A2 : 4 ; gemme de A2 et du voleur : 6 ; artefacts : 3 + 1 ; objectif : 2 pièges, 0 ; dégâts : au moins 9 cœurs
    tous_les_volets(page, 'petit', 320, 568)
    calme(page); page.get_by_role('button', name='Terminer la partie').click(); page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    fete_puis_fin(page, 'dragon')
    d = scores_fin(page); f = d['detail']['feuilles']['p1']
    perte = max([0] + [v for n, v in [(3, 1), (6, 3), (9, 6), (12, 9)] if f['coeurs'] >= n])
    assert len(f['sbires']) == 3 and d['scores']['p1'] == 1 + 4 + 6 + 4 - 9 - perte, (d['scores'], f)
    nav.close()

def choisir_monstre(page, nom):
    page.wait_for_selector('.feuille'); page.locator('.feuille .action', has_text=nom).click(); page.wait_for_selector('.pd-combat'); fermer_feuille(page)

def principal():
    with sync_playwright() as p:
        parcours(p)
    assert not erreurs, erreurs
    print('Paper Dungeons : tout est passé, console sans erreur.')

principal()
