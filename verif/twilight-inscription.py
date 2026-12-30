# Twilight Inscription (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone. À trois : la
# partie lue sur les photos (93 et 75, tous deux dans la première case de Mecatol Rex), cartes Objectif, reliques,
# population, industrie, réserves, unités, nœuds, guerre II saisie force par force, résultats à la main, annulation,
# reprise après rechargement, fin, détail, correction. Puis à huit sur petit écran, enfin seul contre l'IA (défaite).
# Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-twilight-inscription'
NOM = 'twilight inscription'
VOLETS = ['Navigation', 'Expansion', 'Industrie', 'Guerre']

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def volet(page, nom): page.locator('.sis-volet', has_text=nom).click(); page.wait_for_selector(f'.sis-volet[aria-pressed="true"]:has-text("{nom}")')
def ferme(page): page.wait_for_selector('.feuille', state='detached')
def ouverte(page, titre): page.wait_for_selector(f'.feuille:has(h2:has-text("{titre}"))')
def choisir(page, texte): page.locator('.feuille .action', has_text=texte).first.click()
def chiffre(page, n): page.locator('.in-nombres').get_by_role('button', name=str(n), exact=True).click()
def fermer_feuille(page): page.locator('.feuille .fermer').click(); ferme(page)
def suite(page, quoi, n): page.locator(f'.in-cercles[data-suite="{quoi}"] .in-cercle').nth(n - 1).click()
def cercles(page, rang, *ks):
    for k in ks: page.locator(f'.in-rang[data-rang="{rang}"] .in-cercle').nth(k).click()
def reserve(page, cle, n): page.locator(f'[data-reserve="{cle}"]').click(); chiffre(page, n); ferme(page)
def relique(page, n): page.get_by_role('button', name='Ajouter une relique').click(); chiffre(page, n); ferme(page)
def carte(page, objectif, quand):
    """Choisit la carte de la table, puis dit quand le joueur l'a remplie."""
    page.locator('.in-carte').click(); choisir(page, objectif); ouverte(page, objectif)
    choisir(page, quand); ferme(page)
def remplir(page, quand): page.locator('.in-carte').click(); choisir(page, quand); ferme(page)
def mecatol(page, texte): page.locator('.in-mecatol').click(); page.locator('.feuille .action', has_text=texte).first.click(); ferme(page)
def somme_lue(page): return [int(t.replace('−', '-')) for t in page.locator('.in-somme b').all_inner_texts()]
def totaux_lus(page): return [int(t.replace('−', '-')) for t in page.locator('.lc-total').all_inner_texts()]
def sous_totaux(page): return [int(t.replace('−', '-')) for t in page.locator('.in-volet b').all_inner_texts()]
def batailles(page): return [t.replace('\n', ' ').replace('−', '-') for t in page.locator('.in-bataille').all_inner_texts()]
def geste(page, cle): return page.locator(f'[data-geste="{cle}"]')

def textes_tiennent(page, nom):
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, c) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      for (const e of document.querySelectorAll('.lc-onglet, .sis-volet, .sis-geste, .sis-manche, .sis-titre, .in-cercle, .in-rang, .in-carte, .in-mecatol, .in-reserves button, .in-tour, .in-bataille, .in-somme, .in-guerre, .in-nombres button, .in-bilan')) {
        if (!e.offsetParent) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.className + ' ' + e.textContent.slice(0, 40));
        for (const f of e.children) if (f.offsetParent && !dans(f, e)) s.push('sort de son cadre : ' + e.className + ' ' + e.textContent.slice(0, 30) + ' / ' + f.textContent.slice(0, 20));
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def tous_les_volets(page, nom, largeur, hauteur):
    for i, v in enumerate(VOLETS):
        volet(page, v)
        tient(page, largeur, hauteur, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
        calme(page); cap(page, f'e12-twilight-{nom}-{i + 1}')
        page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }')
        if page.locator('.sis-corps').evaluate('(e) => e.scrollTop') > 4: cap(page, f'e12-twilight-{nom}-{i + 1}-bas')
        page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = 0; }')
        touches_assez_grandes(page, f'{JEU} button:not(.lc-onglet)'); textes_tiennent(page, f'{nom}, {v}')
    volet(page, 'Navigation')

def a_trois(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:8])
    a, b, c = TOUS[:3]
    nouvelle_partie(page, NOM, [a, b, c], JEU)
    insets(page); titre_tient(page)
    assert totaux_lus(page) == [0, 0, 0] and sous_totaux(page) == [0, 0, 0, 0]
    cap(page, 'e12-twilight-depart'); rappel(page, 'le suivant est le voisin de gauche')

    # A : la feuille de Michal. Navigation 5 + 35
    carte(page, 'Prospecteur', 'Rempli en premier'); message(page, 'Prospecteur : 5 points.')
    suite(page, 'systemes2', 5); suite(page, 'systemes4', 3); suite(page, 'systemes4', 3); relique(page, 6); relique(page, 4)
    calme(page); mecatol(page, f'{a} arrive en premier'); message(page, 'Mecatol Rex : 7 points, entoure 4 votes.')
    assert somme_lue(page) == [5, 5 * 2 + 2 * 4 + 6 + 4 + 7, 40]
    volet(page, 'Expansion'); carte(page, 'Technocrate', 'Rempli après un autre'); suite(page, 'population', 3); assert somme_lue(page) == [4, 3, 7]
    volet(page, 'Industrie'); carte(page, 'Production diversifiée', 'Rempli en premier'); cercles(page, 'conseil', 0, 1, 2)
    for r in ('rouge', 'bleu', 'jaune'): cercles(page, r, 1, 2)
    reserve(page, 'marchandises', 1); assert somme_lue(page) == [5, 37, 42]  # une seule marchandise ne vaut rien
    volet(page, 'Guerre'); suite(page, 'noeuds', 4); assert totaux_lus(page) == [93, 0, 0] and sous_totaux(page) == [40, 7, 42, 4]
    # Annuler défait le dernier toucher ; on refait
    page.get_by_role('button', name='Annuler', exact=True).click(); assert totaux_lus(page)[0] == 89; suite(page, 'noeuds', 4)

    # B : la feuille de Kuba, arrivé sur Mecatol Rex à la même étape
    onglet(page, b); volet(page, 'Navigation'); page.locator('.in-mecatol').click(); page.wait_for_timeout(350); cap(page, 'e12-twilight-mecatol')
    choisir(page, f'à la même étape que {a}'); ferme(page); message(page, 'Mecatol Rex : 7 points')
    suite(page, 'systemes2', 3); suite(page, 'systemes4', 2); relique(page, 2); relique(page, 4); assert somme_lue(page) == [0, 27, 27]
    volet(page, 'Expansion'); suite(page, 'population', 4); remplir(page, 'Rempli en premier'); assert somme_lue(page) == [7, 4, 11]
    volet(page, 'Industrie'); cercles(page, 'conseil', 0); cercles(page, 'rouge', 0, 1); cercles(page, 'bleu', 0); reserve(page, 'marchandises', 5); reserve(page, 'votes', 3); assert somme_lue(page) == [0, 10, 10]
    volet(page, 'Guerre'); page.locator('.in-carte').click(); page.wait_for_timeout(350); cap(page, 'e12-twilight-cartes')
    choisir(page, 'Front uni'); ouverte(page, 'Front uni'); choisir(page, 'Rempli en premier'); ferme(page)
    suite(page, 'croiseurs', 4); suite(page, 'cuirasses', 2); suite(page, 'noeuds', 10); assert somme_lue(page) == [9, 18, 27] and totaux_lus(page) == [93, 75, 0]

    # C : troisième arrivé, 3 points
    onglet(page, c); volet(page, 'Navigation'); mecatol(page, 'à une autre étape'); assert somme_lue(page) == [0, 3, 3]
    reprendre(page, NOM, JEU); insets(page); assert totaux_lus(page) == [93, 75, 3]

    # La guerre II, force par force : A 6 à 3 contre B ; B 4 à 4 contre C ; C 2 à 5 contre A
    geste(page, 'guerre').click()
    for qui, cote, n in [(a, 'gauche', 6), (b, 'droite', 3), (b, 'gauche', 4), (c, 'droite', 4), (c, 'gauche', 2), (a, 'droite', 5)]:
        ouverte(page, f'{qui} : force à {cote}')
        if n == 6: page.wait_for_timeout(350); cap(page, 'e12-twilight-force')
        chiffre(page, n)
    ouverte(page, 'Guerre de l’étape II')
    issues = page.locator('.in-issue').all_inner_texts()
    assert issues == [f'{a} gagne', 'égalité, personne ne gagne', f'{a} gagne'], issues
    page.wait_for_timeout(350); cap(page, 'e12-twilight-guerre'); textes_tiennent(page, 'guerre'); touches_assez_grandes(page, '.feuille button')
    fermer_feuille(page)
    assert totaux_lus(page) == [93, 74, 2] and 'étape III' in geste(page, 'guerre').inner_text()
    volet(page, 'Guerre'); assert batailles(page)[:2] == ['6 à 3 gagnée', '5 à 2 gagnée'] and batailles(page)[2] == 'à saisir'
    onglet(page, b); assert batailles(page)[:2] == ['4 à 4 égalité', '3 à 6 perdue - 1']

    # Terminer demande confirmation tant qu'une guerre manque ; les autres se notent à la main
    page.get_by_role('button', name='Terminer la partie').click(); assert 'étape III' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    for etape, issue in [('III', 'Égalité'), ('IV', 'Égalité'), ('V', f'{b} gagne')]:
        for k in range(3):
            geste(page, 'guerre').click(); page.wait_for_selector('.in-nombres'); page.locator('.feuille .fermer').click(); ouverte(page, f'étape {etape}')
            page.locator('.in-issue', has_text='résultat à la main').first.click()
            page.locator('.feuille .action', has_text=issue if f'{b}' in page.locator('.feuille h2').inner_text() else 'Égalité').first.click()
            ouverte(page, f'étape {etape}'); fermer_feuille(page)
    # B gagne ses deux guerres de l'étape V : 3 points chacune ; A et C y perdent 1 point
    assert totaux_lus(page) == [92, 80, 1] and 'résolues' in geste(page, 'guerre').inner_text(), totaux_lus(page)
    geste(page, 'objectifs').click(); page.wait_for_timeout(350); cap(page, 'e12-twilight-objectifs'); assert page.locator('.feuille .action').count() == 4; fermer_feuille(page)
    onglet(page, a); tous_les_volets(page, 'grand', 390, 844)
    calme(page); page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'vaisseau')
    fin = scores_fin(page)
    assert fin['module'] == 'twilight-inscription' and fin['scores'] == {'p1': 92, 'p2': 80, 'p3': 1} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-sis')
    texte = page.locator('.detail-sis .lc-fiche').first.inner_text()
    assert 'Mecatol Rex : case 1. Reliques : 6, 4. 3 habitants. Guerres : 2 gagnées, 1 perdue. 0 vote de reste.' in texte, texte
    textes_tiennent(page, 'détail'); cap(page, 'e12-twilight-detail')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(f'{JEU}.ecran-fixe')
    page.get_by_role('button', name='Un point de plus').click(); page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores']['p1'] == 93
    nav.close()

def petit_ecran(p):
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:8])
    nouvelle_partie(page, NOM, TOUS[:8], JEU)
    titre_tient(page); assert page.locator('.lc-onglet').count() == 8
    carte(page, 'Mercantiliste', 'Rempli en premier'); suite(page, 'systemes2', 7)
    for n in (9, 5, 6, 4): relique(page, n)
    for k, j in enumerate(TOUS[:8]):
        onglet(page, j); mecatol(page, 'arrive en premier' if not k else 'à une autre étape')
    assert totaux_lus(page) == [7 + 14 + 24 + 7, 5, 3, 2, 2, 2, 2, 2]
    # On remonte le dernier : la place se libère
    page.locator('.in-mecatol').click(); choisir(page, f'Effacer {TOUS[7]}'); ferme(page); assert totaux_lus(page)[7] == 0
    onglet(page, TOUS[0]); volet(page, 'Expansion'); suite(page, 'population', 14); assert somme_lue(page)[1] == 32
    volet(page, 'Industrie')
    for r in ('conseil', 'rouge', 'bleu', 'jaune'): cercles(page, r, 0, 1, 2)
    reserve(page, 'marchandises', 24); reserve(page, 'votes', 25); assert somme_lue(page)[1] == 13 + 27 + 12
    volet(page, 'Guerre')
    for u, n in (('croiseurs', 4), ('cuirasses', 4), ('soleils', 2), ('noeuds', 12)): suite(page, u, n)
    assert somme_lue(page)[1] == 4 + 8 + 8 + 12
    geste(page, 'guerre').click()
    for k in range(16): page.wait_for_selector('.in-nombres'); chiffre(page, 29 if k % 2 == 0 else 12)
    ouverte(page, 'Guerre de l’étape II'); page.wait_for_timeout(350); cap(page, 'e12-twilight-petit-guerre'); textes_tiennent(page, 'guerre, petit'); fermer_feuille(page)
    tous_les_volets(page, 'petit', 320, 568)
    nav.close()

def contre_ia(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    nouvelle_partie(page, NOM, TOUS[:1], JEU, avant=lambda: option(page, 'L’IA', 'Moyenne'))
    insets(page); assert 'défaite' in page.locator('.in-niveau').inner_text()
    # L'IA arrive la première sur Mecatol Rex : la deuxième case vaut 4 points
    mecatol(page, 'L’IA arrive en premier'); mecatol(page, f'{TOUS[0]} arrive, à une autre étape'); message(page, 'Mecatol Rex : 4 points, entoure 2 votes.')
    geste(page, 'guerre').click(); ouverte(page, 'force à gauche'); chiffre(page, 5)
    ouverte(page, 'Force de l’IA, étape II'); assert page.locator('.in-nombres button').all_inner_texts() == ['1', '2', '3', '4', '5', '6', '7']; chiffre(page, 3)
    ouverte(page, 'force à droite'); chiffre(page, 2); ouverte(page, 'Guerre de l’étape II'); page.wait_for_timeout(350); cap(page, 'e12-twilight-ia-guerre'); fermer_feuille(page)
    volet(page, 'Guerre'); assert batailles(page)[:2] == ['5 à 3 gagnée', '2 à 3 perdue - 1'] and totaux_lus(page) == [3]
    calme(page); cap(page, 'e12-twilight-ia')
    page.get_by_role('button', name='Terminer la partie').click(); page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    page.wait_for_selector('.ecran-fin'); page.wait_for_timeout(400)
    assert page.locator('.fin-tete h1').inner_text() == 'Défaite' and page.locator('.fete').count() == 0
    fin = scores_fin(page); assert fin['vainqueurs'] == [] and fin['scores'] == {'p1': 3}, fin
    cap(page, 'e12-twilight-defaite')
    fin_puis_detail(page, '.detail-sis'); assert 'Face à l’IA : défaite.' in page.locator('.lc-fiche').inner_text()
    nav.close()

    # À deux : l'IA ferme le tour ; les voisins s'échangent
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:2]); a, b = TOUS[:2]
    nouvelle_partie(page, NOM, [a, b], JEU); volet(page, 'Guerre')
    tour = lambda: [t.strip() for t in page.locator('.in-tour > .ell').all_inner_texts()]
    assert tour() == [f'← {b}', 'l’IA →'], tour()
    page.locator('[data-cote]').click(); assert tour() == ['← l’IA', f'{b} →'], tour()
    textes_tiennent(page, 'à deux'); touches_assez_grandes(page, f'{JEU} button:not(.lc-onglet)'); calme(page); cap(page, 'e12-twilight-deux')
    nav.close()

def principal():
    with sync_playwright() as p:
        a_trois(p); petit_ecran(p); contre_ia(p)
    assert not erreurs, erreurs
    print('Twilight Inscription : tout est passé, console sans erreur.')

principal()
