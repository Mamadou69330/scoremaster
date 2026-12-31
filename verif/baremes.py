# Vérification des manches à barème de l'étape 12 (famille 6 : L.A.M.A., Gang of Four, Stick 'Em, Tumblin' Dice,
# Crescendo, Nokosu Dice, Haggis, When I Dream, Blueprints, Tussie Mussie), jouée par Claude dans un navigateur à la taille d'un iPhone. Une partie complète par jeu, points
# recalculés à part dans ce fichier, contrôles refusés, reprise après rechargement, retour sur une manche passée,
# fin de partie, fête, détail, correction, tablées extrêmes sur petit écran.
# Avec un nom de jeu en argument, un seul : lama, gang, stick, tumblin, crescendo, nokosu, haggis, reve, plans, fleurs, petits, petits2, petits3.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import re, sys, pathlib, importlib.util
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

# Les gestes communs sont ceux du lot F (qui reprend ceux du lot E).
_spec = importlib.util.spec_from_file_location('lot_f', pathlib.Path(__file__).with_name('lot-f.py'))
f = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(f)
lancer, cap, joueurs, ouvrir_jeu, table, nouvelle_partie, message, entier, bouton, tient = f.lancer, f.cap, f.joueurs, f.ouvrir_jeu, f.table, f.nouvelle_partie, f.message, f.entier, f.bouton, f.tient
insets, fete_puis_fin, scores_fin, recharger, valider, confirmer, accueil, erreurs = f.insets, f.fete_puis_fin, f.scores_fin, f.recharger, f.valider, f.confirmer, f.accueil, f.erreurs
totaux, manche_ecrite, choisir, choisi, titre, signe, attendre_titre = f.totaux, f.manche_ecrite, f.choisir, f.choisi, f.titre, f.signe, f.attendre_titre

TROIS = ['Camille', 'Hugo', 'Inès']
QUATRE = TROIS + ['Yanis']
HUIT = QUATRE + ['Lou', 'Max', 'Zoé', 'Tom']
DIX = HUIT + ['Léa', 'Noé']

def sous(page): return page.locator('.le-sous').inner_text()
def carte(page, valeur): return page.locator(f'.bm-champ:not([hidden]) .bm-carte[data-valeur="{valeur}"]')
def puce(page, n): return page.locator('.bm-champ:not([hidden]) .bm-puce').nth(n)
def resultat(page): return page.locator('.le-resultat-titre').inner_text()
def lignes(page): return page.locator('.le-resultat-lignes p').all_inner_texts()
def manque(page): return page.locator('.lf-manque').inner_text()
def visibles(page, selecteur): return page.locator(f'{selecteur}:visible')
def principal_dit(page): return page.locator('.barre-action .bouton-plein').inner_text()
def touche(page, t): page.locator('.le-pave button', has_text=t).first.click()
def meneur(page): return page.locator('.lf-tuile.meneur .le-qui .ell').all_inner_texts()
def groupe(page, texte): return page.locator('.bm-champ:not([hidden])', has_text=texte)
def jeton(page, texte, nom): return groupe(page, texte).locator('.le-jeton').filter(has_text=re.compile(f'^{re.escape(nom)}'))
def puce_de(page, texte, n): return groupe(page, texte).locator('.bm-puce').nth(n)
def en_vue(page):
    """Dans la rangée qui défile, le nombre choisi est-il à l'écran ?"""
    return page.evaluate("""() => {
      const r = document.querySelector('.bm-champ:not([hidden]) .bm-ruban'), b = r.querySelector('[aria-pressed="true"]');
      const a = r.getBoundingClientRect(), c = b.getBoundingClientRect();
      return c.left >= a.left - 1 && c.right <= a.right + 1;
    }""")
def taper(page, n):
    for c in str(n): touche(page, c)
def details(page): return [re.sub(r'^\d+\s*', '', d) for d in page.locator('.le-detail-court').all_inner_texts()]

def controle(page, nom, w, h, fichier, mini=40):
    """Rien ne déborde, aucun texte ne sort de son cadre, aucune cible n'est trop petite ; puis une capture."""
    souci = page.evaluate("""(mini) => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, c) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      for (const e of document.querySelectorAll('.lf-tuile, .bm-carte, .bm-puce, .le-jeton, .bm-pas, .le-champ, .le-resultat, .le-donne, .barre-action button, .le-legende, .bm-face, .bm-face-carte')) {
        if (!e.offsetParent) continue;
        if (e.scrollHeight > e.clientHeight + 1) s.push('déborde en hauteur : ' + e.className + ' ' + e.textContent.slice(0, 40));
        for (const x of e.children) if (x.offsetParent && !x.classList.contains('lf-compte') && !dans(x, e)) s.push('sort de son cadre : ' + e.className + ' ' + e.textContent.slice(0, 30) + ' / ' + x.textContent.slice(0, 20));
      }
      for (const e of document.querySelectorAll('.le-legende > span, .bm-pas-titre, .bm-pas-texte small, .le-total, .lf-manche, .bm-carte .num, .bm-face-nom, .bm-face-etat, .bm-puce .num, .bm-puce small, .le-champ-valeur, .le-champ-libelle, .le-champ-precision, .ld-nombre, .bm-rang-titre, .le-titre, .le-jeton small, .barre-action button')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) s.push('coupé : ' + e.className + ' ' + e.textContent);
      for (const e of document.querySelectorAll('.bm-carte, .bm-face, .bm-puce, .bm-champ .le-jeton, .ld-pas, .le-pave button, .le-fleche, .lf-tuile')) {
        if (!e.offsetParent) continue;
        const r = e.getBoundingClientRect();
        if (r.width < mini - 0.5 || r.height < 40 - 0.5) s.push('cible petite : ' + e.className + ' ' + Math.round(r.width) + ' x ' + Math.round(r.height));
      }
      return [...new Set(s)];
    }""", mini)
    assert not souci, f'{nom} : {souci}'
    tient(page, w, h, ['.barre-action .bouton-plein', '.entete-jeu', '.lf-tete', '.le-donne'])
    cap(page, fichier)

def terminer_au_seuil(page, texte, scene):
    """La manche validée atteint le seuil : la fenêtre le dit, on termine."""
    assert texte in page.locator('.fenetre').inner_text(), page.locator('.fenetre').inner_text()
    confirmer(page, 'Terminer la partie'); fete_puis_fin(page, scene)

# --- L.A.M.A. ---

def lama_points(reste, rendu=0):
    return -rendu if not reste else sum(10 if v == 'L' else v for v in set(reste))

def lama_saisir(page, manche):
    """manche : { joueur: (cartes restantes, jeton rendu) } ; une liste vide : il a posé toutes ses cartes."""
    for nom, (reste, rendu) in manche.items():
        choisir(page, nom)
        if not reste:
            bouton(page, 'A posé toutes ses cartes').click()
            if rendu: page.locator('.bm-champ:not([hidden]) .le-jeton', has_text='Noir' if rendu == 10 else 'Blanc').click()
        for v in reste: carte(page, v).click()

def lama(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TROIS + ['Yanis', 'Lou', 'Max', 'Zoé'])
    # À sept : la partie ne se lance pas.
    ouvrir_jeu(page, 'l.a.m.a'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, TROIS + ['Yanis', 'Lou', 'Max', 'Zoé']); bouton(page, 'Commencer la partie').click(); message(page, 'de 2 à 6 joueurs')
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-lama')
    insets(page)
    assert titre(page) == 'Manche 1' and sous(page) == 'Fin à 40 points', (titre(page), sous(page))
    assert choisi(page) == 'Camille' and visibles(page, '.bm-carte').count() == 7
    assert visibles(page, '.bm-carte').all_inner_texts() == ['1', '2', '3', '4', '5', '6', 'Lama']
    assert resultat(page) == 'Manche de Camille' and 'chez Camille' in manque(page)
    cap(page, 'bm-lama-01-vide')
    valider(page, 'manche'); message(page, 'Touche les cartes restées chez Camille')
    bouton(page, 'Terminer').click(); message(page, 'Aucune manche jouée')
    # Manche 1 : Camille garde un 4, un 6 et des lamas ; Hugo pose tout ; Inès garde un 1 et un lama.
    for v in [4, 6, 'L']: carte(page, v).click()
    assert carte(page, 4).get_attribute('aria-pressed') == 'true' and carte(page, 5).get_attribute('aria-pressed') == 'false'
    assert resultat(page) == 'Camille : 20 points' and lignes(page) == ['4 + 6 + lamas 10'], (resultat(page), lignes(page))
    carte(page, 4).click(); assert resultat(page) == 'Camille : 16 points'   # un toucher reprend la carte
    carte(page, 4).click()
    assert page.locator('.bm-champ:not([hidden]) .le-jeton', has_text='Noir').count() == 0, 'pas de jeton à rendre tant qu’il reste des cartes'
    choisir(page, 'Hugo'); bouton(page, 'A posé toutes ses cartes').click()
    assert choisi(page) == 'Hugo', 'on reste sur celui qui a tout posé : il peut rendre un jeton'
    assert page.locator('.bm-champ:not([hidden]) .le-jeton[aria-pressed="true"]').all_inner_texts()[-1].startswith('Aucun')
    assert resultat(page) == 'Hugo : 0 point' and lignes(page) == ['A posé toutes ses cartes']
    page.locator('.bm-champ:not([hidden]) .le-jeton', has_text='Noir').click()
    assert resultat(page) == 'Hugo : −10 points'
    lama_saisir(page, {'Inès': ([1, 'L'], 0)})
    assert manche_ecrite(page) == ['+20', '−10', '+11']
    valider(page, 'manche'); message(page, 'Hugo n’a que 0 point')
    choisir(page, 'Hugo'); page.locator('.bm-champ:not([hidden]) .le-jeton', has_text='Aucun').click()
    assert manche_ecrite(page) == ['+20', '+0', '+11'] and totaux(page) == [0, 0, 0], 'la manche en cours ne compte pas avant sa validation'
    controle(page, 'L.A.M.A., manche 1', 390, 844, 'bm-lama-02-manche')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2')
    assert totaux(page) == [20, 0, 11] and meneur(page) == ['Hugo'], (totaux(page), meneur(page))
    # Manche 2 : Camille pose tout et rend un jeton noir ; deux joueurs ne peuvent pas tout poser.
    lama_saisir(page, {'Camille': ([], 10), 'Hugo': ([2, 3], 0), 'Inès': ([], 0)})
    valider(page, 'manche'); message(page, 'Un seul joueur')
    choisir(page, 'Inès'); bouton(page, 'A posé toutes ses cartes').click()
    assert 'chez Inès' in manque(page), 'le jeton retouché, la main redevient à saisir'
    carte(page, 5).click()
    pts = [lama_points([], 10), lama_points([2, 3]), lama_points([5])]
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['−10', '+5', '+5']
    # Reprise après rechargement : la manche en cours revient telle quelle.
    recharger(page, 'l.a.m.a', '.jeu-lama'); insets(page)
    assert titre(page) == 'Manche 2' and totaux(page) == [20, 0, 11] and manche_ecrite(page) == ['−10', '+5', '+5']
    # Retour sur la manche 1 : ses cartes sont là ; la retoucher change les totaux.
    bouton(page, 'Manche précédente').click()
    assert titre(page) == 'Manche 1' and bouton(page, 'Revenir à la manche 2').count() == 1
    choisir(page, 'Camille')
    assert [c.get_attribute('data-valeur') for c in page.locator('.bm-carte[aria-pressed="true"]').all()] == ['4', '6', 'L']
    carte(page, 1).click(); assert totaux(page) == [21, 0, 11]
    carte(page, 1).click(); assert totaux(page) == [20, 0, 11]
    bouton(page, 'Revenir à la manche 2').click(); assert titre(page) == 'Manche 2'
    valider(page, 'manche'); attendre_titre(page, 'Manche 3')
    assert totaux(page) == [10, 5, 16] and meneur(page) == ['Hugo']
    # Manche 3 : Inès garde les sept valeurs (31 points) et passe les 40.
    lama_saisir(page, {'Camille': ([1], 0), 'Hugo': ([], 1), 'Inès': ([1, 2, 3, 4, 5, 6, 'L'], 0)})
    assert manche_ecrite(page) == ['+1', '−1', '+31']
    valider(page, 'manche')
    terminer_au_seuil(page, 'Inès : 47 points. La partie s’arrête à 40 points.', 'creature')
    fin = scores_fin(page)
    assert fin['etat'] == 'terminee' and fin['module'] == 'lama' and len(fin['detail']['donnes']) == 3, fin
    assert list(fin['scores'].values()) == [11, 4, 47] and fin['vainqueurs'] == [fin['participants'][1]], fin
    cap(page, 'bm-lama-03-fin')
    # Détail, puis correction : à la manche 3, Camille avait aussi un lama.
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 3
    assert [entier(t) for t in page.locator('.fs-total').all_inner_texts()] == [11, 4, 47]
    assert 'Camille pose tout et rend 10' in page.locator('.le-detail-court').nth(1).inner_text()
    cap(page, 'bm-lama-04-detail')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-lama')
    assert titre(page) == 'Manche 3' and bouton(page, 'Terminer').count() == 0
    choisir(page, 'Camille'); carte(page, 'L').click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert list(scores_fin(page)['scores'].values()) == [21, 4, 47]
    nav.close()

# --- Gang of Four ---

def gang_points(n, oubli=False): return n * (5 if n >= 16 else 4 if n >= 14 else 3 if n >= 11 else 2 if n >= 8 else 1) + (1 if oubli else 0)

def gang(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE)
    ouvrir_jeu(page, 'gang of four'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE[:2]); bouton(page, 'Commencer la partie').click(); message(page, 'de 3 à 4 joueurs')
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-gang-of-four')
    insets(page)
    assert titre(page) == 'Manche 1' and sous(page) == 'Fin à 100 points'
    assert visibles(page, '.bm-puce').count() == 17
    notes = [t.split('\n') for t in visibles(page, '.bm-puce').all_inner_texts()]
    assert notes[0] == ['0', 'sorti'] and notes[9] == ['9', '18'] and notes[16] == ['16', '80'], notes
    assert [int(n[1]) for n in notes[1:]] == [gang_points(i) for i in range(1, 17)]
    valider(page, 'manche'); message(page, 'combien de cartes restent à Camille')
    # Une touche par joueur : la saisie passe d'elle-même au suivant.
    for nom, n in zip(QUATRE, [5, 0, 12, 16]):
        assert choisi(page) == nom, (choisi(page), nom)
        puce(page, n).click()
    assert choisi(page) == 'Yanis' and manche_ecrite(page) == ['+5', '+0', '+36', '+80']
    assert resultat(page) == 'Yanis : 80 points' and lignes(page) == ['16 cartes × 5 = 80']
    # La dernière carte non annoncée : 1 point de plus ; la coche ne se propose pas à qui a tout posé.
    choisir(page, 'Hugo'); assert visibles(page, '.bm-coche').count() == 0 and lignes(page) == ['A posé toutes ses cartes']
    choisir(page, 'Inès'); visibles(page, '.bm-coche').click()
    assert resultat(page) == 'Inès : 37 points' and lignes(page) == ['12 cartes × 3 = 36', 'Dernière carte non annoncée : 1']
    controle(page, 'Gang of Four, manche 1', 390, 844, 'bm-gang-01-manche')
    visibles(page, '.bm-coche').click(); assert manche_ecrite(page)[2] == '+36'
    valider(page, 'manche'); attendre_titre(page, 'Manche 2')
    assert totaux(page) == [5, 0, 36, 80] and meneur(page) == ['Hugo']
    # Un joueur, et un seul, pose toutes ses cartes.
    for n in [9, 3, 1, 14]: puce(page, n).click()
    valider(page, 'manche'); message(page, 'touche 0 pour lui')
    choisir(page, 'Inès'); puce(page, 0).click(); choisir(page, 'Hugo'); puce(page, 0).click()
    valider(page, 'manche'); message(page, 'Un seul joueur')
    puce(page, 3).click()
    assert manche_ecrite(page) == ['+18', '+3', '+0', '+56']
    recharger(page, 'gang of four', '.jeu-gang-of-four'); insets(page)
    assert titre(page) == 'Manche 2' and manche_ecrite(page) == ['+18', '+3', '+0', '+56'] and totaux(page) == [5, 0, 36, 80]
    # Yanis passe les 100 points : la fenêtre le dit ; on peut continuer, ou terminer.
    valider(page, 'manche')
    assert 'Yanis : 136 points. La partie s’arrête à 100 points.' in page.locator('.fenetre').inner_text()
    confirmer(page, 'Continuer'); attendre_titre(page, 'Manche 3')
    assert totaux(page) == [23, 3, 36, 136] and meneur(page) == ['Hugo']
    bouton(page, 'Terminer').click(); confirmer(page, 'Terminer'); fete_puis_fin(page, 'dragon')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [23, 3, 36, 136] and fin['vainqueurs'] == [fin['participants'][1]] and len(fin['detail']['donnes']) == 2, fin
    cap(page, 'bm-gang-02-fin')
    # Détail, puis correction : à la manche 2, Hugo avait 13 cartes et non 3 ; Camille passe devant.
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert 'Inès pose tout' in page.locator('.le-detail-court').nth(1).inner_text()
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-gang-of-four')
    choisir(page, 'Hugo'); puce(page, 13).click()
    bouton(page, 'Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [23, 39, 36, 136] and fin['vainqueurs'] == [fin['participants'][0]], fin
    nav.close()

# --- Stick 'Em ---

def stick_saisir(page, manche, clavier=False):
    """manche : { joueur: (cartes de sa couleur maudite, nombre d'autres cartes) }."""
    for nom, (maudites, autres) in manche.items():
        choisir(page, nom)
        for v in maudites: carte(page, v).click()
        if clavier: f.e.taper(page, autres)
        else:
            for c in str(autres): touche(page, c)

def stick(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TROIS)
    nouvelle_partie(page, 'stick', TROIS, '.jeu-stick-em'); insets(page)
    assert titre(page) == 'Manche 1 sur 5' and sous(page) == '0 manche jouée', (titre(page), sous(page))
    assert visibles(page, '.bm-carte').all_inner_texts() == [str(v) for v in range(9)], 'à trois, les valeurs vont de 0 à 8'
    assert visibles(page, '.le-pave button').count() == 11
    valider(page, 'manche'); message(page, 'couleur maudite de Camille')
    # L'exemple de la règle : un 4 annoncé, un 2 et un 5 pris, 14 autres cartes : 3 points.
    stick_saisir(page, {'Camille': ([4, 2, 5], 14)})
    assert resultat(page) == 'Camille : 3 points' and lignes(page) == ['14 cartes des autres couleurs', 'Couleur maudite : 4 + 2 + 5 = −11'], lignes(page)
    assert page.locator('.le-champ-valeur').inner_text() == '14'
    touche(page, '9'); message(page, 'Pas plus de 45'); assert page.locator('.le-champ-valeur').inner_text() == '14'
    stick_saisir(page, {'Hugo': ([0], 13), 'Inès': ([8, 1], 10)}, clavier=True)
    assert manche_ecrite(page) == ['+3', '+13', '+1']
    # Toutes les cartes du jeu sont prises par quelqu'un : 45 à trois joueurs.
    valider(page, 'manche'); message(page, '45 cartes'); assert '43 sont comptées' in manque(page)
    choisir(page, 'Inès'); touche(page, '1'); touche(page, '2')   # la première touche remplace le nombre
    assert manche_ecrite(page) == ['+3', '+13', '+3'] and manque(page) == ''
    controle(page, 'Stick ’Em, manche 1', 390, 844, 'bm-stick-01-manche')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 5'); assert totaux(page) == [3, 13, 3]
    recharger(page, 'stick', '.jeu-stick-em'); insets(page)
    assert titre(page) == 'Manche 2 sur 5' and totaux(page) == [3, 13, 3]
    manche = {'Camille': ([8, 7, 6], 12), 'Hugo': ([5, 4], 13), 'Inès': ([8, 3, 2, 1], 11)}
    pts = [12 - 21, 13 - 9, 11 - 14]
    attendu = [3, 13, 3]
    for m in range(2, 6):
        stick_saisir(page, manche, clavier=m % 2 == 0)
        assert manche_ecrite(page) == [signe(v) for v in pts], manche_ecrite(page)
        attendu = [a + b for a, b in zip(attendu, pts)]
        if m < 5:
            valider(page, 'manche'); attendre_titre(page, f'Manche {m + 1} sur 5'); assert totaux(page) == attendu
    assert principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu == [3 - 36, 13 + 16, 3 - 12] and fin['vainqueurs'] == [fin['participants'][1]], fin
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert page.locator('.le-detail-donne').count() == 5 and 'Meilleure manche : Hugo' in page.locator('.le-detail-court').nth(0).inner_text()
    cap(page, 'bm-stick-02-detail')
    nav.close()

# --- Tumblin' Dice ---

def tumblin_points(des): return sum(int(d.split(':')[0]) * int(d.split(':')[1]) for d in des)

def tumblin_saisir(page, manche):
    for nom, des in manche.items():
        choisir(page, nom)
        if not des: bouton(page, 'Aucun dé sur le plateau').click()
        for d in des: carte(page, d).click()

def tumblin(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TROIS)
    ouvrir_jeu(page, 'tumblin'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    assert 'Fin de partie' in page.locator('.lancement').inner_text() and page.locator('.lancement [aria-pressed="true"]', has_text='Quatre manches').count() == 1
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-tumblin-dice'); insets(page)
    assert titre(page) == 'Manche 1 sur 4'
    assert visibles(page, '.bm-rang-titre').all_inner_texts() == ['× 4', '× 3', '× 2', '× 1', '− 1'] and visibles(page, '.bm-carte').count() == 30
    valider(page, 'manche'); message(page, 'Touche les dés de Camille')
    # Un 4 au niveau 3 vaut 12 ; un dé au niveau -1 retire sa valeur ; « Aucun dé » fait passer au joueur suivant.
    tumblin_saisir(page, {'Camille': ['3:4'], 'Hugo': ['4:6', '-1:5', '1:3']})
    assert resultat(page) == 'Hugo : 22 points' and lignes(page) == ['6 × 4 = 24', '5 × −1 = −5', '3 × 1 = 3']
    assert visibles(page, '.bm-carte .lf-compte').all_inner_texts() == ['×1', '×1', '×1']
    carte(page, '4:6').click(); assert visibles(page, '.bm-carte .lf-compte').all_inner_texts()[0] == '×2'
    carte(page, '2:2').click(); message(page, 'Pas plus de quatre dés')
    bouton(page, 'Retirer le dernier').click(); assert resultat(page) == 'Hugo : 22 points'
    controle(page, 'Tumblin’ Dice, manche 1', 390, 844, 'bm-tumblin-01-manche')
    choisir(page, 'Camille'); choisir(page, 'Inès'); bouton(page, 'Aucun dé sur le plateau').click()
    assert manche_ecrite(page) == ['+12', '+22', '+0'] and lignes(page) == ['Aucun dé sur le plateau']
    bouton(page, 'Retirer le dernier').click(); message(page, 'Rien à retirer')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 4'); assert totaux(page) == [12, 22, 0]
    # Manches 2 et 3, puis une quatrième qui laisse Camille et Hugo à égalité en tête : une manche de plus.
    manches = [{'Camille': ['4:5', '2:2'], 'Hugo': ['1:1'], 'Inès': ['3:3', '3:3']}, {'Camille': ['-1:6'], 'Hugo': ['2:4'], 'Inès': []}]
    attendu = [12, 22, 0]
    for i, manche in enumerate(manches):
        tumblin_saisir(page, manche)
        attendu = [a + tumblin_points(manche[n]) for a, n in zip(attendu, TROIS)]
        valider(page, 'manche'); attendre_titre(page, f'Manche {i + 3} sur 4'); assert totaux(page) == attendu
    assert attendu == [30, 31, 18]
    recharger(page, 'tumblin', '.jeu-tumblin-dice'); insets(page)
    assert titre(page) == 'Manche 4 sur 4' and totaux(page) == attendu and principal_dit(page) == 'Terminer la partie'
    tumblin_saisir(page, {'Camille': ['1:1'], 'Hugo': [], 'Inès': ['1:2']})
    assert titre(page) == 'Manche 4 sur 5' and principal_dit(page) == 'Valider la manche', (titre(page), principal_dit(page))
    valider(page, 'manche'); attendre_titre(page, 'Manche 5 sur 5')
    assert sous(page) == 'Prolongation : égalité en tête' and totaux(page) == [31, 31, 20]
    cap(page, 'bm-tumblin-02-prolongation')
    tumblin_saisir(page, {'Camille': ['2:3'], 'Hugo': ['1:5'], 'Inès': []})
    assert principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [37, 36, 20] and fin['vainqueurs'] == [fin['participants'][0]] and len(fin['detail']['donnes']) == 5, fin
    # À deux, en 301 points : six dés chacun, la partie s'arrête au seuil.
    accueil(page)
    def en_points(): page.locator('.lancement button', has_text='301 points').click()
    nouvelle_partie(page, 'tumblin', TROIS[:2], '.jeu-tumblin-dice', avant=en_points); insets(page)
    assert titre(page) == 'Manche 1' and sous(page) == 'Partie en 301 points'
    six = ['4:6'] * 6
    for m in range(1, 3):
        tumblin_saisir(page, {'Camille': six, 'Hugo': ['4:6'] * 5})
        if m == 1:
            carte(page, '4:6').click(); carte(page, '4:6').click(); message(page, 'Pas plus de six dés'); bouton(page, 'Retirer le dernier').click()
            valider(page, 'manche'); attendre_titre(page, 'Manche 2'); assert totaux(page) == [144, 120]
    tumblin_saisir(page, {})
    valider(page, 'manche'); attendre_titre(page, 'Manche 3'); assert totaux(page) == [288, 240]
    tumblin_saisir(page, {'Camille': ['1:6', '1:6', '1:1'], 'Hugo': six})
    valider(page, 'manche')
    terminer_au_seuil(page, 'Hugo : 384 points. La partie se joue en 301 points.', 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [301, 384] and fin['vainqueurs'] == [fin['participants'][1]] and fin['detail']['fin'] == 'points', fin
    # La partie suivante repropose la même façon de jouer.
    accueil(page); ouvrir_jeu(page, 'tumblin'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    assert page.locator('.lancement [aria-pressed="true"]', has_text='301 points').count() == 1
    nav.close()

# --- Crescendo ---

def crescendo_points(annonceur, fautes, passe=False, defausse=0):
    base = (6 if fautes == 0 else -3 - fautes) if annonceur else (3 if fautes == 0 else -fautes) + (1 if passe else 0)
    return base + defausse

def crescendo_saisir(page, annonce, manche):
    """manche : { joueur: (cartes mal placées, a passé, cartes de sa défausse) }."""
    page.locator('.le-groupe.bm-champ', has_text='Qui a annoncé').locator('.le-jeton', has_text=annonce).click()
    for nom, (fautes, passe, defausse) in manche.items():
        choisir(page, nom); puce(page, fautes).click()
        if passe: visibles(page, '.bm-coche').click()
        for _ in range(defausse): visibles(page, '.ld-pas').nth(1).click()

def crescendo(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TROIS)
    nouvelle_partie(page, 'crescendo', TROIS, '.jeu-crescendo'); insets(page)
    assert titre(page) == 'Manche 1 sur 3'
    assert page.locator('.le-groupe.bm-champ .le-jeton').all_inner_texts()[:3] == TROIS and visibles(page, '.bm-puce').count() == 9
    valider(page, 'manche'); message(page, 'qui a annoncé')
    puce(page, 0).click(); assert resultat(page) == 'Manche de Camille', 'sans annonceur connu, pas de calcul'
    # Camille annonce et réussit, deux cartes dans sa défausse ; Inès a deux cartes mal placées, a passé, une carte défaussée.
    crescendo_saisir(page, 'Camille', {'Camille': (0, False, 2), 'Hugo': (0, False, 0), 'Inès': (2, True, 1)})
    assert manche_ecrite(page) == ['+8', '+3', '+0'] == [signe(crescendo_points(True, 0, defausse=2)), signe(crescendo_points(False, 0)), signe(crescendo_points(False, 2, True, 1))]
    assert lignes(page) == ['2 cartes mal placées : −2', 'A passé à son dernier tour : 1', 'Défausse : 1']
    choisir(page, 'Camille'); assert visibles(page, '.bm-coche').count() == 0, 'l’annonceur n’a pas de dernier tour à passer'
    assert lignes(page) == ['Annonce réussie : 6', 'Défausse : 2'] and visibles(page, '.ld-nombre').inner_text() == '2'
    controle(page, 'Crescendo, manche 1', 390, 844, 'bm-crescendo-01-manche')
    # Si c'est Inès qui avait annoncé : sa coche tombe, les points changent.
    page.locator('.le-groupe.bm-champ .le-jeton', has_text='Inès').click()
    assert manche_ecrite(page) == ['+5', '+3', '−4']
    page.locator('.le-groupe.bm-champ .le-jeton', has_text='Camille').click()
    assert manche_ecrite(page) == ['+8', '+3', '−1'], 'la coche effacée ne revient pas'
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 3'); assert totaux(page) == [8, 3, -1]
    recharger(page, 'crescendo', '.jeu-crescendo'); insets(page); assert totaux(page) == [8, 3, -1]
    crescendo_saisir(page, 'Hugo', {'Camille': (0, True, 0), 'Hugo': (3, False, 0), 'Inès': (0, False, 4)})
    assert manche_ecrite(page) == ['+4', '−6', '+7']
    choisir(page, 'Hugo'); assert lignes(page) == ['Annonce ratée : −3', '3 cartes mal placées : −3']
    valider(page, 'manche'); attendre_titre(page, 'Manche 3 sur 3'); assert totaux(page) == [12, -3, 6]
    # Dernière manche : Inès annonce et réussit, et rejoint Camille à 12 ; même nombre de points d'annonce (6), la dernière manche la fait passer devant.
    crescendo_saisir(page, 'Inès', {'Camille': (1, True, 0), 'Hugo': (0, False, 0), 'Inès': (0, False, 0)})
    assert manche_ecrite(page) == ['+0', '+3', '+6'] and principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [12, 0, 12] and fin['vainqueurs'] == [fin['participants'][2]], fin
    assert list(fin['rangs'].values()).count(1) == 1
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert 'Hugo annonce et se trompe' in page.locator('.le-detail-court').nth(1).inner_text()
    cap(page, 'bm-crescendo-02-detail')
    nav.close()

# --- Nokosu Dice ---

def nokosu_points(paris, plis):
    tenus = [i for i in range(len(paris)) if paris[i] == plis[i]]
    prime = {3: {1: 20, 2: 10}, 4: {1: 30, 2: 20, 3: 10}}[len(paris)].get(len(tenus), 0)
    return [plis[i] + (prime if i in tenus else 0) + (10 if i in tenus and paris[i] == 0 else 0) for i in range(len(paris))]

def nokosu_saisir(page, noms, paris, plis):
    for nom, pari, n in zip(noms, paris, plis):
        choisir(page, nom); puce_de(page, 'Dernier dé', pari).click(); puce_de(page, 'Plis', n).click()

def nokosu(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE + ['Lou'])
    ouvrir_jeu(page, 'nokosu'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE + ['Lou']); bouton(page, 'Commencer la partie').click(); message(page, 'de 3 à 4 joueurs')
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-nokosu-dice')
    insets(page)
    assert titre(page) == 'Manche 1 sur 4', titre(page)
    assert groupe(page, 'Dernier dé').locator('.bm-puce').count() == 7 and groupe(page, 'Plis').locator('.bm-puce').count() == 15
    assert resultat(page) == 'Manche de Camille' and 'pari de Camille' in manque(page)
    cap(page, 'bm-nokosu-01-vide')
    valider(page, 'manche'); message(page, 'Indique le pari de Camille')
    # Manche 1 : Camille et Hugo tiennent leur pari, Inès non, Yanis a annoncé zéro et fait deux plis.
    puce_de(page, 'Dernier dé', 5).click(); assert choisi(page) == 'Camille', 'le pari seul ne fait pas passer au suivant'
    puce_de(page, 'Plis', 5).click(); assert choisi(page) == 'Hugo', 'les plis saisis, on passe au joueur suivant'
    nokosu_saisir(page, QUATRE[1:], [4, 1, 0], [4, 3, 1])
    assert manche_ecrite(page) == ['', '', '', ''] or manche_ecrite(page) == [' ', ' ', ' ', ' '], manche_ecrite(page)
    valider(page, 'manche'); message(page, '14 plis à quatre joueurs : 13 sont comptés')
    choisir(page, 'Yanis'); puce_de(page, 'Plis', 2).click()
    attendu = nokosu_points([5, 4, 1, 0], [5, 4, 3, 2])
    assert manche_ecrite(page) == [signe(v) for v in attendu] == ['+25', '+24', '+3', '+2'], manche_ecrite(page)
    assert lignes(page) == ['2 plis : 2', 'Zéro annoncé, manqué'], lignes(page)
    choisir(page, 'Camille'); assert resultat(page) == 'Camille : 25 points' and lignes(page) == ['5 plis : 5', 'Pari de 5 tenu, comme un autre joueur : 20']
    controle(page, 'Nokosu Dice, manche 1', 390, 844, 'bm-nokosu-02-manche')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 4'); assert totaux(page) == attendu
    recharger(page, 'nokosu', '.jeu-nokosu-dice'); insets(page); assert totaux(page) == attendu and titre(page) == 'Manche 2 sur 4'
    # Manche 2 : Inès annonce zéro et le tient, seule. Manche 3 : tous tiennent. Manche 4 : personne.
    manches = [([6, 3, 0, 2], [7, 4, 0, 3]), ([6, 4, 3, 1], [6, 4, 3, 1]), ([1, 1, 1, 1], [5, 4, 3, 2])]
    for m, (paris, plis) in enumerate(manches, start=2):
        nokosu_saisir(page, QUATRE, paris, plis)
        pts = nokosu_points(paris, plis)
        assert manche_ecrite(page) == [signe(v) for v in pts], (m, manche_ecrite(page), pts)
        if m == 2:
            choisir(page, 'Inès'); assert lignes(page) == ['Aucun pli', 'Zéro tenu, seul : 30', 'Prime du zéro : 10'], lignes(page)
        if m == 3:
            choisir(page, 'Hugo'); assert lignes(page) == ['4 plis : 4', 'Pari de 4 tenu, comme tous : pas de prime'], lignes(page)
        attendu = [a + b for a, b in zip(attendu, pts)]
        if m < 4: valider(page, 'manche'); attendre_titre(page, f'Manche {m + 1} sur 4'); assert totaux(page) == attendu
    assert principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu == [43, 36, 49, 8], (fin['scores'], attendu)
    assert fin['vainqueurs'] == [fin['participants'][2]]
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert details(page) == ['Paris tenus : Camille et Hugo', 'Pari tenu : Inès', 'Paris tenus : Camille, Hugo, Inès et Yanis', 'Aucun pari tenu'], details(page)
    cap(page, 'bm-nokosu-03-detail')
    # À trois : douze plis.
    accueil(page); nouvelle_partie(page, 'nokosu', TROIS, '.jeu-nokosu-dice'); insets(page)
    assert groupe(page, 'Plis').locator('.bm-puce').count() == 13
    nokosu_saisir(page, TROIS, [6, 4, 1], [6, 4, 2])
    assert manche_ecrite(page) == ['+16', '+14', '+2']
    controle(page, 'Nokosu Dice à trois', 390, 844, 'bm-nokosu-04-trois')
    nav.close()

# --- Haggis ---

def haggis_points(noms, premier, manche, deuxieme=None):
    """manche : { joueur: (pari, cartes comptées à sa sortie, points des cartes) }."""
    pts = {}
    for nom, (pari, compte, cartes) in manche.items():
        total = cartes + 5 * (compte or 0) + (pari if nom == premier else 0)
        for autre, (pari_autre, _, _) in manche.items():
            if autre != nom and autre != premier and pari_autre and (nom == premier or not pari): total += pari_autre
        pts[nom] = total
    return [pts[n] for n in noms]

def haggis_saisir(page, premier, manche, deuxieme=None):
    jeton(page, 'Qui est sorti', premier).click()
    if deuxieme: jeton(page, 'Et le deuxième', deuxieme).click()
    for nom, (pari, compte, cartes) in manche.items():
        choisir(page, nom)
        jeton(page, 'Son pari', str(pari) if pari else 'Aucun').click()
        if compte: puce(page, compte - 1).click()
        taper(page, cartes)

def haggis(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE)
    ouvrir_jeu(page, 'haggis'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    assert page.locator('.lancement [aria-pressed="true"]', has_text='250 points').count() == 1
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); message(page, 'de 2 à 3 joueurs')
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-haggis')
    insets(page)
    assert titre(page) == 'Manche 1' and sous(page) == 'Partie en 250 points', (titre(page), sous(page))
    assert groupe(page, 'Qui est sorti le premier').locator('.le-jeton').all_inner_texts() == TROIS
    assert visibles(page, '.bm-puce').count() == 0, 'personne n’est sorti : pas de cartes à compter'
    cap(page, 'bm-haggis-01-vide')
    valider(page, 'manche'); message(page, 'Indique qui est sorti le premier')
    # Manche 1, l'exemple de la règle : Camille sort la première avec un pari de 30, Hugo avait parié 15, Inès sort deuxième.
    jeton(page, 'Qui est sorti', 'Camille').click()
    assert visibles(page, '.bm-puce').count() == 17 and 'plus chargé' in groupe(page, 'plus chargé').inner_text()
    assert visibles(page, '.bm-ruban').count() == 1 and visibles(page, '.bm-ruban').bounding_box()['height'] < 60, 'les dix-sept nombres tiennent sur une rangée qui défile'
    jeton(page, 'Et le deuxième', 'Camille').click()
    m1 = {'Camille': (30, 6, 22), 'Hugo': (15, None, 10), 'Inès': (0, None, 18)}
    haggis_saisir(page, 'Camille', m1, 'Camille')
    valider(page, 'manche'); message(page, 'Le deuxième sorti ne peut pas être le premier')
    jeton(page, 'Et le deuxième', 'Inès').click()
    choisir(page, 'Inès'); assert 'dernier joueur' in manque(page), manque(page)
    puce(page, 2).click()
    m1['Inès'] = (0, 3, 18)
    pts = haggis_points(TROIS, 'Camille', m1)
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['+97', '+10', '+48'], (manche_ecrite(page), pts)
    assert lignes(page) == ['Cartes prises : 18', '3 cartes restées au dernier × 5 = 15', 'Pari manqué de Hugo : 15'], lignes(page)
    choisir(page, 'Camille')
    assert lignes(page) == ['Cartes prises : 22', '6 cartes chez l’adversaire le plus chargé × 5 = 30', 'Pari de 30 tenu : 30', 'Pari manqué de Hugo : 15'], lignes(page)
    controle(page, 'Haggis à trois, manche 1', 390, 844, 'bm-haggis-02-manche')
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-haggis-02-manche-bas')
    choisir(page, 'Hugo'); assert visibles(page, '.bm-puce').count() == 0 and lignes(page) == ['Cartes prises : 10', 'Pari de 15 manqué']
    # Les points des cartes sont contrôlés.
    taper(page, 9); valider(page, 'manche'); message(page, '50 points à trois joueurs : 49 sont comptés')
    choisir(page, 'Hugo'); taper(page, 10)
    valider(page, 'manche'); attendre_titre(page, 'Manche 2'); assert totaux(page) == pts
    recharger(page, 'haggis', '.jeu-haggis'); insets(page); assert totaux(page) == pts
    f.abandonner(page)
    # À deux, en 350 points : l'égalité en tête fait jouer une manche de plus.
    def longue(): page.locator('.lancement button', has_text='350 points').click()
    nouvelle_partie(page, 'haggis', TROIS[:2], '.jeu-haggis', avant=longue); insets(page)
    assert sous(page) == 'Partie en 350 points' and page.locator('.le-groupe.bm-champ', has_text='Et le deuxième').count() == 0
    grosse = lambda qui: {n: ((30, 14, 36) if n == qui else (0, None, 0)) for n in TROIS[:2]}
    attendu = [0, 0]
    for m, qui in enumerate(['Camille', 'Camille', 'Hugo', 'Hugo', 'Hugo'], start=1):
        haggis_saisir(page, qui, grosse(qui))
        pts = haggis_points(TROIS[:2], qui, grosse(qui))
        assert manche_ecrite(page) == [signe(v) for v in pts], (m, manche_ecrite(page))
        if m == 1:
            choisir(page, 'Camille'); assert lignes(page) == ['Cartes prises : 36', '14 cartes restées à Hugo × 5 = 70', 'Pari de 30 tenu : 30'], lignes(page)
            controle(page, 'Haggis à deux', 390, 844, 'bm-haggis-03-deux')
        attendu = [a + b for a, b in zip(attendu, pts)]
        valider(page, 'manche')
        if m < 5: attendre_titre(page, f'Manche {m + 1}'); assert totaux(page) == attendu, (m, totaux(page))
        # Après la manche 4 : 272 partout, sous les 350 points ; après la cinquième : Hugo à 408.
    terminer_au_seuil(page, 'Hugo : 408 points. La partie se joue en 350 points.', 'creature')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [272, 408] and fin['vainqueurs'] == [fin['participants'][1]] and fin['detail']['seuil'] == 350, fin
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert details(page) == ['Camille sort', 'Camille sort', 'Hugo sort', 'Hugo sort', 'Hugo sort'], details(page)
    cap(page, 'bm-haggis-04-detail')
    # En 250 points : à 272 partout, la partie continue.
    accueil(page); ouvrir_jeu(page, 'haggis'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    assert page.locator('.lancement [aria-pressed="true"]', has_text='350 points').count() == 1, 'la partie suivante repropose la même longueur'
    page.locator('.lancement button', has_text='250 points').click()
    bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-haggis'); insets(page)
    moyenne = lambda qui: {n: ((0, 14, 36) if n == qui else (0, None, 0)) for n in TROIS[:2]}
    for m, (qui, manche) in enumerate([('Camille', grosse('Camille')), ('Hugo', grosse('Hugo')), ('Camille', moyenne('Camille')), ('Hugo', moyenne('Hugo'))], start=1):
        haggis_saisir(page, qui, manche); valider(page, 'manche'); attendre_titre(page, f'Manche {m + 1}')
    assert totaux(page) == [242, 242], totaux(page)
    # Camille sort, deux cartes restent à Hugo : 13 + 10 contre 23, tous deux passent les 250 points ensemble.
    haggis_saisir(page, 'Camille', {'Camille': (0, 2, 13), 'Hugo': (0, None, 23)}); valider(page, 'manche'); attendre_titre(page, 'Manche 6')
    assert totaux(page) == [265, 265] and page.locator('.fenetre').count() == 0, 'égalité en tête : pas de fin proposée'
    haggis_saisir(page, 'Camille', {'Camille': (0, 1, 30), 'Hugo': (0, None, 6)}); valider(page, 'manche')
    terminer_au_seuil(page, 'Camille : 300 points. La partie se joue en 250 points.', 'creature')
    nav.close()

# --- When I Dream ---

def reve_points(role, jaunes, bleues, recit=False):
    if role == 'Rêveur': return jaunes + (2 if recit else 0)
    if role == 'Fée': return jaunes
    if role == 'Croque-mitaine': return bleues
    ecart = abs(jaunes - bleues)
    return jaunes + 2 if ecart == 0 else max(jaunes, bleues) if ecart == 1 else min(jaunes, bleues)

def pas_de(page, texte): return page.locator('.bm-pas:not([hidden])', has_text=texte)
def compte_de(page, texte): return int(pas_de(page, texte).locator('.ld-nombre').inner_text())
def regler(page, texte, n):
    """Amène un pas à pas à la valeur voulue."""
    while compte_de(page, texte) < n: pas_de(page, texte).locator('.ld-pas').nth(1).click()
    while compte_de(page, texte) > n: pas_de(page, texte).locator('.ld-pas').nth(0).click()

def reve_saisir(page, jaunes, bleues, roles, recit=False):
    regler(page, 'Côté jaune', jaunes); regler(page, 'Côté bleu', bleues)
    coche = page.locator('.bm-coche', has_text='Le rêveur cite')
    if (coche.get_attribute('aria-pressed') == 'true') != recit: coche.click()
    for nom, role in roles.items():
        choisir(page, nom); jeton(page, 'Son rôle', role).click()

def reve(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE)
    ouvrir_jeu(page, 'when i dream'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); message(page, 'de 4 à 10 joueurs')
    table(page, QUATRE); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-when-i-dream')
    insets(page)
    assert titre(page) == 'Manche 1 sur 4', titre(page)
    assert groupe(page, 'Son rôle').locator('.le-jeton').all_inner_texts() == ['Rêveur', 'Fée', 'Croque-mitaine', 'Marchand de sable']
    assert compte_de(page, 'Côté jaune') == 0 and compte_de(page, 'Côté bleu') == 0
    cap(page, 'bm-reve-01-vide')
    valider(page, 'manche'); message(page, 'Indique le rôle de Camille')
    # Manche 1 : 3 jaunes, 2 bleues, Camille rêve et cite tous les mots.
    jeton(page, 'Son rôle', 'Rêveur').click(); assert choisi(page) == 'Hugo', 'le rôle touché, on passe au joueur suivant'
    choisir(page, 'Camille'); assert resultat(page) == 'Camille : 0 point' and lignes(page) == ['Rêveur : 0 carte jaune'], (resultat(page), lignes(page))
    roles = {'Camille': 'Rêveur', 'Hugo': 'Fée', 'Inès': 'Fée', 'Yanis': 'Marchand de sable'}
    reve_saisir(page, 0, 0, roles)
    valider(page, 'manche'); message(page, 'une seule fée à 4 joueurs')
    choisir(page, 'Inès'); jeton(page, 'Son rôle', 'Croque-mitaine').click()
    valider(page, 'manche'); message(page, 'Compte les cartes des deux côtés')
    roles['Inès'] = 'Croque-mitaine'
    reve_saisir(page, 3, 2, {}, recit=True)
    pts = [reve_points(r, 3, 2, True) for r in roles.values()]
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['+5', '+3', '+2', '+3'], manche_ecrite(page)
    choisir(page, 'Yanis'); assert lignes(page) == ['Marchand de sable : une carte d’écart, le plus grand côté, 3'], lignes(page)
    choisir(page, 'Camille'); assert lignes(page) == ['Rêveur : 3 cartes jaunes', 'Tous les mots cités : 2'], lignes(page)
    # Hugo a donné un indice interdit : une carte de pénalité.
    choisir(page, 'Hugo'); regler(page, 'Cartes de pénalité', 1)
    assert lignes(page) == ['Fée : 3 cartes jaunes', '1 carte de pénalité, à ôter à la fin'], lignes(page)
    controle(page, 'When I Dream, manche 1', 390, 844, 'bm-reve-02-manche')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 4'); assert totaux(page) == pts
    assert compte_de(page, 'Côté jaune') == 0 and page.locator('.bm-coche', has_text='Le rêveur cite').get_attribute('aria-pressed') == 'false', 'une manche neuve repart de zéro'
    recharger(page, 'when i dream', '.jeu-when-i-dream'); insets(page); assert totaux(page) == pts
    # Manche 2 : Camille ne peut pas rêver deux fois ; personne ne rêve ; puis Hugo rêve, égalité des deux côtés.
    reve_saisir(page, 4, 4, {'Camille': 'Rêveur', 'Hugo': 'Fée', 'Inès': 'Croque-mitaine', 'Yanis': 'Marchand de sable'})
    valider(page, 'manche'); message(page, 'Camille a déjà rêvé à la manche 1')
    choisir(page, 'Camille'); jeton(page, 'Son rôle', 'Marchand de sable').click()
    valider(page, 'manche'); message(page, 'Personne ne rêve')
    tours = [(4, 4, False, {'Camille': 'Marchand de sable', 'Hugo': 'Rêveur', 'Inès': 'Croque-mitaine', 'Yanis': 'Marchand de sable'}),
             (6, 2, True, {'Camille': 'Fée', 'Hugo': 'Croque-mitaine', 'Inès': 'Rêveur', 'Yanis': 'Marchand de sable'}),
             (1, 5, False, {'Camille': 'Croque-mitaine', 'Hugo': 'Marchand de sable', 'Inès': 'Fée', 'Yanis': 'Rêveur'})]
    attendu = pts
    for m, (jaunes, bleues, recit, roles) in enumerate(tours, start=2):
        reve_saisir(page, jaunes, bleues, roles, recit)
        pts = [reve_points(r, jaunes, bleues, recit) for r in roles.values()]
        assert manche_ecrite(page) == [signe(v) for v in pts], (m, manche_ecrite(page), pts)
        if m == 2:
            choisir(page, 'Yanis'); assert lignes(page) == ['Marchand de sable : égalité des deux côtés, 4 + 2'], lignes(page)
        if m == 3:
            choisir(page, 'Yanis'); assert lignes(page) == ['Marchand de sable : 4 cartes d’écart, le plus petit côté, 2'], lignes(page)
        attendu = [a + b for a, b in zip(attendu, pts)]
        if m < 4: valider(page, 'manche'); attendre_titre(page, f'Manche {m + 1} sur 4'); assert totaux(page) == attendu, (m, totaux(page), attendu)
    assert attendu == [22, 10, 15, 12], attendu
    assert principal_dit(page) == 'Terminer la partie'
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'lanternes')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [22, 9, 15, 12], fin['scores']   # la pénalité de Hugo est ôtée à la fin
    assert fin['vainqueurs'] == [fin['participants'][0]]
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    d = details(page)
    assert d == ['Camille rêve : 3 jaunes, 2 bleues', 'Hugo rêve : 4 jaunes, 4 bleues', 'Inès rêve : 6 jaunes, 2 bleues', 'Yanis rêve : 1 jaune, 5 bleues', 'Cartes de pénalité'], d
    cap(page, 'bm-reve-03-detail')
    nav.close()

# --- Blueprints ---

def plans_points(scores, prix, rangs=None):
    """scores et prix par joueur, dans l'ordre de la table ; rangs : l'ordre des ex æquo."""
    n = len(scores)
    medailles = {2: [2], 3: [3, 2], 4: [3, 2, 1]}[n]
    ordre = sorted(range(n), key=lambda i: (-scores[i], (rangs or [0] * n)[i]))
    pts = [2 * len(prix[i]) for i in range(n)]
    for place, i in enumerate(ordre):
        if place < len(medailles): pts[i] += medailles[place]
    return pts

def plans_saisir(page, noms, scores, prix, rangs=None):
    for i, nom in enumerate(noms):
        choisir(page, nom); taper(page, scores[i])
        for x in prix[i]:
            if carte(page, x).get_attribute('aria-pressed') != 'true': carte(page, x).click()
    for i, nom in enumerate(noms):
        if rangs and rangs[i]: choisir(page, nom); jeton(page, 'Égalité', '1er' if rangs[i] == 1 else f'{rangs[i]}e').click()

def plans(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE)
    nouvelle_partie(page, 'blueprints', QUATRE, '.jeu-blueprints'); insets(page)
    assert titre(page) == 'Manche 1 sur 3', titre(page)
    assert visibles(page, '.bm-carte').all_inner_texts() == ['Gratte-ciel', 'Intégrité', 'Géomètre', 'Matériaux']
    assert len({round(b.bounding_box()['y']) for b in visibles(page, '.bm-carte').all()}) == 1, 'les quatre prix sur une seule rangée'
    assert page.locator('.bm-champ:not([hidden])', has_text='Égalité').count() == 0
    cap(page, 'bm-plans-01-vide')
    valider(page, 'manche'); message(page, 'Tape le score du bâtiment de Camille')
    # Manche 1 : 23, 19, 30 et 12 points ; Camille a le gratte-ciel, Yanis l'intégrité et les matériaux.
    scores, prix = [23, 19, 30, 12], [['gratte-ciel'], [], [], ['integrite', 'materiaux']]
    plans_saisir(page, QUATRE, scores, prix)
    pts = plans_points(scores, prix)
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['+4', '+1', '+3', '+4'], manche_ecrite(page)
    assert lignes(page) == ['Bâtiment à 12 points : pas de médaille', 'Deux prix (intégrité, matériaux) : 4'], lignes(page)
    choisir(page, 'Camille'); assert lignes(page) == ['Bâtiment à 23 points, le deuxième : médaille d’argent, 2', 'Prix du gratte-ciel : 2'], lignes(page)
    controle(page, 'Blueprints, manche 1', 390, 844, 'bm-plans-02-manche')
    # Un prix ne va qu'à un bâtiment.
    choisir(page, 'Hugo'); carte(page, 'gratte-ciel').click()
    valider(page, 'manche'); message(page, 'Le prix du gratte-ciel ne va qu’à un seul bâtiment')
    carte(page, 'gratte-ciel').click()
    # Hugo monte à 23 : égalité avec Camille, l'app demande qui passe devant.
    taper(page, 23)
    assert page.locator('.bm-champ:not([hidden])', has_text='Égalité').count() == 1 and 'Camille est à égalité' in manque(page), manque(page)
    assert manche_ecrite(page) in (['', '', '', ''], [' ', ' ', ' ', ' ']), 'tant que l’égalité n’est pas tranchée, pas de médailles'
    jeton(page, 'Égalité', '1er').click()
    choisir(page, 'Camille'); jeton(page, 'Égalité', '1er').click()
    valider(page, 'manche'); message(page, 'Camille et Hugo ont 23 points')
    jeton(page, 'Égalité', '2e').click()
    scores = [23, 23, 30, 12]
    pts = plans_points(scores, prix, [2, 1, 0, 0])
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['+3', '+2', '+3', '+4'], manche_ecrite(page)
    assert lignes(page) == ['Bâtiment à 23 points, le troisième : médaille de bronze, 1', 'Prix du gratte-ciel : 2'], lignes(page)
    controle(page, 'Blueprints, égalité', 390, 844, 'bm-plans-03-egalite')
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 3'); assert totaux(page) == pts
    recharger(page, 'blueprints', '.jeu-blueprints'); insets(page); assert totaux(page) == pts
    attendu = pts
    suite = [([10, 28, 17, 31], [[], ['geometre'], [], []]), ([35, 20, 26, 8], [[], [], ['gratte-ciel', 'materiaux'], []])]
    for m, (scores, prix) in enumerate(suite, start=2):
        plans_saisir(page, QUATRE, scores, prix)
        pts = plans_points(scores, prix)
        assert manche_ecrite(page) == [signe(v) for v in pts], (m, manche_ecrite(page), pts)
        attendu = [a + b for a, b in zip(attendu, pts)]
        if m < 3: valider(page, 'manche'); attendre_titre(page, 'Manche 3 sur 3'); assert totaux(page) == attendu
    assert attendu == [6, 7, 10, 7], attendu
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == [6, 7, 10, 7] and fin['vainqueurs'] == [fin['participants'][2]], fin
    # Hugo et Yanis à 7 : Yanis a deux prix, Hugo un seul.
    assert [fin['rangs'][x] for x in fin['participants']] == [4, 3, 1, 2], fin['rangs']
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert details(page) == ['Or : Inès', 'Or : Yanis', 'Or : Camille'], details(page)
    cap(page, 'bm-plans-04-detail')
    # À deux : l'argent seul.
    accueil(page); nouvelle_partie(page, 'blueprints', TROIS[:2], '.jeu-blueprints'); insets(page)
    plans_saisir(page, TROIS[:2], [14, 21], [[], []])
    assert manche_ecrite(page) == ['+0', '+2'] and lignes(page) == ['Bâtiment à 21 points, le meilleur : médaille d’argent, 2'], (manche_ecrite(page), lignes(page))
    nav.close()

# --- Tussie Mussie ---

FLEURS = {'camelia': ('rouge', 1), 'rose-rouge': ('rouge', 0), 'tulipe-rouge': ('rouge', 0), 'amaryllis': ('rouge', 0),
          'pivoine': ('rose', 1), 'phlox': ('rose', 2), 'rose-rose': ('rose', 0), 'pied-d-alouette': ('rose', 0),
          'myosotis': ('violet', 1), 'hyacinthe': ('violet', 0), 'violette': ('violet', 0), 'gueule-de-loup': ('violet', 1),
          'gardenia': ('blanc', 0), 'marguerite': ('blanc', 0), 'orchidee': ('blanc', 1),
          'chevrefeuille': ('jaune', 1), 'oeillet': ('jaune', 0), 'souci': ('jaune', 2)}

def fleurs_points(ordre, souvenirs=()):
    """Le score d'une rangée, recalculé à part : les cœurs, l'effet de chaque fleur, l'orchidée à sa meilleure couleur."""
    def total(orchidee):
        couleurs = [orchidee if x == 'orchidee' else FLEURS[x][0] for x in ordre]
        coeurs = [FLEURS[x][1] for x in ordre]
        bouquet = [x not in souvenirs for x in ordre]
        t = sum(coeurs)
        for i, x in enumerate(ordre):
            voisines = [j for j in (i - 1, i + 1) if 0 <= j < len(ordre)]
            if x == 'rose-rouge': t += sum(coeurs)
            elif x == 'tulipe-rouge': t += couleurs.count('rouge')
            elif x == 'rose-rose': t += couleurs.count('rose')
            elif x == 'violette': t += couleurs.count('violet')
            elif x == 'amaryllis': t += sum(bouquet)
            elif x == 'gardenia': t += len(ordre) - sum(bouquet)
            elif x == 'pivoine': t += 2 if sum(bouquet) == 2 else 0
            elif x == 'myosotis': t += sum(coeurs[j] for j in voisines)
            elif x == 'chevrefeuille': t += sum(1 for j in voisines if bouquet[j])
            elif x == 'hyacinthe': t += 3 if sum(coeurs) == 0 else 0
            elif x == 'marguerite': t += sum(1 for j in range(len(ordre)) if j != i and coeurs[j] == 0)
            elif x == 'oeillet': t += len(set(couleurs))
        return t
    return max(total(c) for c in ('blanc', 'rouge', 'rose', 'violet', 'jaune'))

def face(page, i): return page.locator('.bm-champ:not([hidden]) .bm-face').nth(i)
def sans_cesure(texte): return texte.replace(chr(0xAD), '')
def rangee(page):
    """Les places de la rangée : (nom, état) pour une fleur, None pour une place vide."""
    places = []
    for b in page.locator('.bm-champ:not([hidden]) .bm-face').all():
        vide = 'vide' in b.get_attribute('class')
        places.append(None if vide else (sans_cesure(b.locator('.bm-face-nom').text_content()), b.locator('.bm-face-etat').text_content()))
    return places
def numeros(page):
    """Les pastilles des fleurs choisies, dans l'ordre des dix-huit cartes : { fleur: numéro }."""
    return {c.get_attribute('data-valeur'): c.locator('.lf-compte').text_content() for c in page.locator('.bm-carte[aria-pressed="true"]').all()}

def controle_fleurs(page, nom, w, h, fichier):
    """Le contrôle commun, et sur chaque fleur choisie la pastille du numéro ne recouvre ni le nom ni les cœurs."""
    recouvertes = page.evaluate("""() => [...document.querySelectorAll('.bm-carte[aria-pressed="true"]')].filter((c) => {
      const p = c.querySelector('.lf-compte').getBoundingClientRect();
      const lignes = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
      return [c.querySelector('.num'), c.querySelector('small')].flatMap(lignes).some((t) => t.width > 0 && t.left < p.right - 0.5 && t.right > p.left + 0.5 && t.top < p.bottom - 0.5 && t.bottom > p.top + 0.5);
    }).map((c) => c.dataset.valeur)""")
    assert not recouvertes, f'{nom} : la pastille recouvre le texte de {recouvertes}'
    controle(page, nom, w, h, fichier)

def fleurs_saisir(page, manche):
    """manche : { joueur: (fleurs de gauche à droite, souvenirs) }."""
    for nom, (ordre, souvenirs) in manche.items():
        choisir(page, nom)
        for x in ordre: carte(page, x).click()
        for x in souvenirs: face(page, ordre.index(x)).click()

def fleurs(p):
    nav, ctx, page = lancer(p)
    joueurs(page, QUATRE + ['Lou'])
    # À cinq : la partie ne se lance pas.
    ouvrir_jeu(page, 'tussie'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, QUATRE + ['Lou']); bouton(page, 'Commencer la partie').click(); message(page, 'de 2 à 4 joueurs')
    table(page, TROIS); bouton(page, 'Commencer la partie').click(); page.wait_for_selector('.jeu-tussie-mussie')
    insets(page)
    assert titre(page) == 'Manche 1 sur 3', titre(page)
    assert visibles(page, '.bm-carte').count() == 18 and visibles(page, '.bm-face').count() == 4
    assert rangee(page) == [None] * 4 and [sans_cesure(t) for t in visibles(page, '.bm-face-nom').all_text_contents()] == ['1', '2', '3', '4']
    assert len({round(b.bounding_box()['y']) for b in visibles(page, '.bm-carte').all()}) == 5, 'cinq rangs : un par couleur'
    assert resultat(page) == 'Manche de Camille' and 'fleurs de Camille, de gauche à droite' in manque(page), manque(page)
    cap(page, 'bm-fleurs-01-vide')
    valider(page, 'manche'); message(page, 'Touche les fleurs de Camille')
    face(page, 0).click(); message(page, 'Touche d’abord une fleur')
    # Manche 1. Camille : tulipe rouge, camélia, orchidée, phlox ; le phlox en souvenir.
    for x in ['tulipe-rouge', 'camelia', 'orchidee']: carte(page, x).click()
    assert rangee(page) == [('Tulipe rouge', 'bouquet'), ('Camélia', 'bouquet'), ('Orchidée', 'bouquet'), None], rangee(page)
    assert numeros(page) == {'tulipe-rouge': '1', 'camelia': '2', 'orchidee': '3'}, numeros(page)
    assert resultat(page) == 'Manche de Camille' and 'Camille a 3 fleurs : il en faut 4' in manque(page), manque(page)
    carte(page, 'phlox').click()
    carte(page, 'violette').click(); message(page, 'Quatre fleurs au plus')
    assert resultat(page) == 'Camille : 7 points', resultat(page)
    face(page, 3).click()
    assert rangee(page)[3] == ('Phlox', 'souvenir') and face(page, 3).get_attribute('aria-pressed') == 'true'
    assert lignes(page) == ['Tulipe rouge : 3 (fleurs rouges)', 'Camélia : 1', 'Orchidée : 1 (comptée en rouge)', 'Phlox : 2'], lignes(page)
    # Une fleur reprise libère sa place : les suivantes se resserrent, le phlox reste en souvenir ; reposée, elle va au bout, au bouquet.
    carte(page, 'camelia').click()
    assert rangee(page) == [('Tulipe rouge', 'bouquet'), ('Orchidée', 'bouquet'), ('Phlox', 'souvenir'), None], rangee(page)
    assert numeros(page) == {'tulipe-rouge': '1', 'orchidee': '2', 'phlox': '3'}, numeros(page)
    carte(page, 'camelia').click()
    assert rangee(page)[3] == ('Camélia', 'bouquet')
    face(page, 2).click(); assert rangee(page)[2] == ('Phlox', 'bouquet'), 'un second toucher remet la fleur au bouquet'
    face(page, 2).click()
    camille = (['tulipe-rouge', 'orchidee', 'phlox', 'camelia'], ['phlox'])
    assert resultat(page) == f'Camille : {fleurs_points(*camille)} points' == 'Camille : 7 points'
    # Hugo : myosotis, souci, chèvrefeuille. Avec le souci, une quatrième fleur est refusée à la validation.
    choisir(page, 'Hugo'); assert rangee(page) == [None] * 4, 'chaque joueur a sa rangée'
    for x in ['myosotis', 'souci', 'chevrefeuille', 'violette']: carte(page, x).click()
    assert 'Avec le Souci, Hugo ne garde que trois fleurs' in manque(page), manque(page)
    carte(page, 'violette').click(); face(page, 1).click()
    hugo = (['myosotis', 'souci', 'chevrefeuille'], ['souci'])
    assert lignes(page) == ['Myosotis : 3 (2 cœurs voisins)', 'Souci : 2', 'Chèvrefeuille : 1'], lignes(page)
    ines = (['hyacinthe', 'marguerite', 'amaryllis', 'gardenia'], ['marguerite', 'gardenia'])
    fleurs_saisir(page, {'Inès': ines})
    assert lignes(page) == ['Hyacinthe : 3 (aucun cœur)', 'Marguerite : 3 (autres fleurs sans cœur)', 'Amaryllis : 2 (fleurs du bouquet)', 'Gardénia : 2 (souvenirs)'], lignes(page)
    pts = [fleurs_points(*camille), fleurs_points(*hugo), fleurs_points(*ines)]
    assert manche_ecrite(page) == [signe(v) for v in pts] == ['+7', '+6', '+10'], manche_ecrite(page)
    assert page.locator('.le-corps').evaluate('(e) => e.scrollHeight <= e.clientHeight + 1'), 'à 390 × 844, la rangée, les dix-huit fleurs et les quatre lignes du score tiennent sans défiler'
    controle_fleurs(page, 'Tussie Mussie, manche 1', 390, 844, 'bm-fleurs-02-manche')
    choisir(page, 'Camille'); controle_fleurs(page, 'Tussie Mussie, rangée de Camille', 390, 844, 'bm-fleurs-03-camille')
    # Une fleur n'a qu'un bouquet.
    choisir(page, 'Inès'); carte(page, 'gardenia').click(); carte(page, 'camelia').click()
    valider(page, 'manche'); message(page, 'Camélia est chez Camille et chez Inès')
    carte(page, 'camelia').click(); carte(page, 'gardenia').click(); face(page, 3).click()
    assert manche_ecrite(page) == ['+7', '+6', '+10'], manche_ecrite(page)
    valider(page, 'manche'); attendre_titre(page, 'Manche 2 sur 3'); assert totaux(page) == pts
    # Reprise après rechargement, puis retour sur la manche 1 : les rangées sont là, souvenirs compris.
    recharger(page, 'tussie', '.jeu-tussie-mussie'); insets(page); assert totaux(page) == pts
    bouton(page, 'Manche précédente').click(); assert titre(page) == 'Manche 1 sur 3'
    choisir(page, 'Hugo')
    assert rangee(page) == [('Myosotis', 'bouquet'), ('Souci', 'souvenir'), ('Chèvrefeuille', 'bouquet'), None], rangee(page)
    bouton(page, 'Revenir à la manche 2').click(); attendre_titre(page, 'Manche 2 sur 3')
    attendu = pts
    suite = [
        {'Camille': (['oeillet', 'gardenia', 'orchidee', 'camelia'], ['gardenia']), 'Hugo': (['pivoine', 'rose-rose', 'phlox', 'pied-d-alouette'], ['rose-rose', 'pied-d-alouette']), 'Inès': (['rose-rouge', 'gueule-de-loup', 'myosotis', 'chevrefeuille'], [])},
        {'Camille': (['violette', 'hyacinthe', 'marguerite', 'tulipe-rouge'], ['violette']), 'Hugo': (['amaryllis', 'chevrefeuille', 'souci'], ['chevrefeuille']), 'Inès': (['pied-d-alouette', 'camelia', 'phlox'], ['camelia'])},
    ]
    for m, manche in enumerate(suite, start=2):
        fleurs_saisir(page, manche)
        pts = [fleurs_points(*manche[nom]) for nom in TROIS]
        assert manche_ecrite(page) == [signe(v) for v in pts], (m, manche_ecrite(page), pts)
        attendu = [a + b for a, b in zip(attendu, pts)]
        if m == 2:
            choisir(page, 'Camille'); assert 'Orchidée : 1 (comptée en rose)' in lignes(page), lignes(page)
            controle_fleurs(page, 'Tussie Mussie, manche 2', 390, 844, 'bm-fleurs-04-manche-2')
            choisir(page, 'Hugo'); controle_fleurs(page, 'Tussie Mussie, manche 2, Hugo', 390, 844, 'bm-fleurs-04-manche-2-hugo')
            valider(page, 'manche'); attendre_titre(page, 'Manche 3 sur 3'); assert totaux(page) == attendu
    assert attendu == [23, 22, 22], attendu
    bouton(page, 'Terminer la partie').click(); fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert list(fin['scores'].values()) == attendu and fin['vainqueurs'] == [fin['participants'][0]], fin
    assert [fin['rangs'][x] for x in fin['participants']] == [1, 2, 2], fin['rangs']
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-donnes')
    assert len(details(page)) == 3 and details(page)[0] == 'Meilleur bouquet : Inès', details(page)
    cap(page, 'bm-fleurs-05-detail')
    # À deux.
    accueil(page); nouvelle_partie(page, 'tussie', TROIS[:2], '.jeu-tussie-mussie'); insets(page)
    fleurs_saisir(page, {'Camille': (['phlox', 'myosotis', 'souci'], []), 'Hugo': (['camelia', 'pied-d-alouette', 'violette', 'gardenia'], ['gardenia'])})
    assert manche_ecrite(page) == ['+9', '+3'], manche_ecrite(page)
    nav.close()

# --- Tablées extrêmes sur petit écran ---

def petits(p):
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, HUIT)
    nouvelle_partie(page, 'stick', HUIT, '.jeu-stick-em')
    assert visibles(page, '.bm-carte').count() == 19, 'à huit, les valeurs vont de 0 à 18'
    stick_saisir(page, {'Camille': ([18, 0], 12)})
    assert resultat(page) == 'Camille : −6 points'
    controle(page, 'Stick ’Em à huit, petit écran', 320, 568, 'bm-petit-stick', mini=36)
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-petit-stick-bas')
    f.abandonner(page)
    nouvelle_partie(page, 'l.a.m.a', HUIT[:6], '.jeu-lama')
    lama_saisir(page, {'Camille': ([1, 2, 3, 4, 5, 6, 'L'], 0), 'Hugo': ([], 0)})
    controle(page, 'L.A.M.A. à six, petit écran', 320, 568, 'bm-petit-lama', mini=40)
    f.abandonner(page)
    nouvelle_partie(page, 'tumblin', HUIT[:6], '.jeu-tumblin-dice')
    tumblin_saisir(page, {'Camille': ['4:6', '4:6', '-1:1', '2:3']})
    controle(page, 'Tumblin’ Dice à six, petit écran', 320, 568, 'bm-petit-tumblin', mini=36)
    f.abandonner(page)
    nouvelle_partie(page, 'gang of four', QUATRE, '.jeu-gang-of-four')
    for n in [16, 0, 9]: puce(page, n).click()
    controle(page, 'Gang of Four, petit écran', 320, 568, 'bm-petit-gang', mini=40)
    f.abandonner(page)
    nouvelle_partie(page, 'crescendo', HUIT[:6], '.jeu-crescendo')
    assert visibles(page, '.bm-puce').count() == 8, 'à six, sept cartes'
    crescendo_saisir(page, 'Lou', {'Camille': (3, True, 2)})
    controle(page, 'Crescendo à six, petit écran', 320, 568, 'bm-petit-crescendo', mini=40)
    ctx.close(); nav.close()
    # iPhone SE : 375 × 667, avec l'encoche simulée.
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, QUATRE)
    nouvelle_partie(page, 'stick', QUATRE, '.jeu-stick-em'); insets(page, 20, 0)
    assert visibles(page, '.bm-carte').count() == 12
    stick_saisir(page, {'Camille': ([11, 3], 9)})
    controle(page, 'Stick ’Em à quatre, iPhone SE', 375, 667, 'bm-se-stick', mini=40)
    ctx.close(); nav.close()

def petits2(p):
    """Les jeux de la séance 71 : tablées extrêmes à 320 × 568, puis l'iPhone SE."""
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, DIX)
    nouvelle_partie(page, 'when i dream', DIX, '.jeu-when-i-dream')
    assert titre(page) == 'Manche 1 sur 10'
    reve_saisir(page, 12, 11, {'Camille': 'Rêveur', 'Hugo': 'Marchand de sable', 'Inès': 'Croque-mitaine'}, recit=True)
    choisir(page, 'Hugo'); regler(page, 'Cartes de pénalité', 2)
    controle(page, 'When I Dream à dix, petit écran', 320, 568, 'bm-petit-reve', mini=40)
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-petit-reve-bas')
    f.abandonner(page)
    nouvelle_partie(page, 'nokosu', QUATRE, '.jeu-nokosu-dice')
    nokosu_saisir(page, QUATRE, [5, 4, 1, 0], [5, 4, 3, 2]); choisir(page, 'Camille')
    controle(page, 'Nokosu Dice à quatre, petit écran', 320, 568, 'bm-petit-nokosu', mini=36)
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-petit-nokosu-bas')
    f.abandonner(page)
    nouvelle_partie(page, 'haggis', TROIS, '.jeu-haggis')
    haggis_saisir(page, 'Camille', {'Camille': (30, 17, 22), 'Hugo': (15, None, 10), 'Inès': (0, 3, 18)}, 'Inès'); choisir(page, 'Camille')
    assert en_vue(page), 'revenu sur Camille, le 17 choisi est en vue dans la rangée'
    choisir(page, 'Inès'); assert en_vue(page), 'et le 3 d’Inès aussi'
    choisir(page, 'Camille')
    controle(page, 'Haggis à trois, petit écran', 320, 568, 'bm-petit-haggis', mini=40)
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-petit-haggis-bas')
    f.abandonner(page)
    nouvelle_partie(page, 'blueprints', QUATRE, '.jeu-blueprints')
    plans_saisir(page, QUATRE, [23, 23, 23, 12], [['gratte-ciel', 'integrite', 'geometre', 'materiaux'], [], [], []], [3, 1, 2, 0]); choisir(page, 'Camille')
    assert manche_ecrite(page) == ['+9', '+3', '+2', '+0'], manche_ecrite(page)
    controle(page, 'Blueprints à quatre, petit écran', 320, 568, 'bm-petit-plans', mini=40)
    page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'bm-petit-plans-bas')
    ctx.close(); nav.close()
    # iPhone SE : 375 × 667, avec l'encoche simulée.
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, HUIT)
    nouvelle_partie(page, 'haggis', TROIS, '.jeu-haggis'); insets(page, 20, 0)
    haggis_saisir(page, 'Camille', {'Camille': (30, 6, 22), 'Hugo': (15, None, 10), 'Inès': (0, 3, 18)}, 'Inès'); choisir(page, 'Camille')
    controle(page, 'Haggis à trois, iPhone SE', 375, 667, 'bm-se-haggis', mini=40)
    f.abandonner(page)
    nouvelle_partie(page, 'when i dream', HUIT, '.jeu-when-i-dream'); insets(page, 20, 0)
    reve_saisir(page, 5, 3, {'Camille': 'Rêveur', 'Hugo': 'Fée'})
    controle(page, 'When I Dream à huit, iPhone SE', 375, 667, 'bm-se-reve', mini=40)
    ctx.close(); nav.close()

def petits3(p):
    """Tussie Mussie à quatre : 320 × 568, puis l'iPhone SE avec l'encoche simulée."""
    manche = {'Camille': (['tulipe-rouge', 'orchidee', 'phlox', 'camelia'], ['phlox']), 'Hugo': (['myosotis', 'souci', 'chevrefeuille'], ['souci']),
              'Inès': (['hyacinthe', 'marguerite', 'amaryllis', 'gardenia'], ['marguerite', 'gardenia']), 'Yanis': (['pied-d-alouette', 'gueule-de-loup', 'rose-rose', 'oeillet'], ['pied-d-alouette'])}
    for w, h, nom, haut in [(320, 568, 'petit', 0), (375, 667, 'se', 20)]:
        nav, ctx, page = lancer(p, w, h)
        joueurs(page, QUATRE)
        nouvelle_partie(page, 'tussie', QUATRE, '.jeu-tussie-mussie')
        if haut: insets(page, haut, 0)
        fleurs_saisir(page, manche)
        assert manche_ecrite(page) == [signe(fleurs_points(*manche[x])) for x in QUATRE] == ['+7', '+6', '+10', '+6'], manche_ecrite(page)
        assert rangee(page) == [('Pied-d’alouette', 'souvenir'), ('Gueule de loup', 'bouquet'), ('Rose rose', 'bouquet'), ('Œillet', 'bouquet')], rangee(page)
        assert not page.locator('.bm-carte[data-valeur="pied-d-alouette"] .num').first.evaluate('(e) => e.textContent.includes(String.fromCharCode(0xAD))'), 'le pied-d’alouette se coupe à son trait d’union, sans césure de plus'
        controle_fleurs(page, f'Tussie Mussie à quatre, {w} × {h}', w, h, f'bm-{nom}-fleurs')
        page.locator('.le-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, f'bm-{nom}-fleurs-bas')
        choisir(page, 'Inès'); page.locator('.le-corps').evaluate('(e) => { e.scrollTop = 0; }')
        controle_fleurs(page, f'Tussie Mussie, rangée d’Inès, {w} × {h}', w, h, f'bm-{nom}-fleurs-ines')
        choisir(page, 'Hugo'); controle_fleurs(page, f'Tussie Mussie, rangée de Hugo, {w} × {h}', w, h, f'bm-{nom}-fleurs-hugo')
        ctx.close(); nav.close()

def principal():
    parcours = {'lama': lama, 'gang': gang, 'stick': stick, 'tumblin': tumblin, 'crescendo': crescendo, 'nokosu': nokosu, 'haggis': haggis, 'reve': reve, 'plans': plans, 'fleurs': fleurs, 'petits': petits, 'petits2': petits2, 'petits3': petits3}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Manches à barème : tout est passé, console sans erreur.')

principal()
