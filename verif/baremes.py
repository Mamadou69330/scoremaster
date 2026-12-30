# Vérification des manches à barème de l'étape 12 (famille 6 : L.A.M.A., Gang of Four, Stick 'Em, Tumblin' Dice,
# Crescendo), jouée par Claude dans un navigateur à la taille d'un iPhone. Une partie complète par jeu, points
# recalculés à part dans ce fichier, contrôles refusés, reprise après rechargement, retour sur une manche passée,
# fin de partie, fête, détail, correction, tablées extrêmes sur petit écran.
# Avec un nom de jeu en argument, un seul : lama, gang, stick, tumblin, crescendo, petits.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys, pathlib, importlib.util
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

def controle(page, nom, w, h, fichier, mini=40):
    """Rien ne déborde, aucun texte ne sort de son cadre, aucune cible n'est trop petite ; puis une capture."""
    souci = page.evaluate("""(mini) => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, c) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      for (const e of document.querySelectorAll('.lf-tuile, .bm-carte, .bm-puce, .le-jeton, .bm-pas, .le-champ, .le-resultat, .le-donne, .barre-action button, .le-legende')) {
        if (!e.offsetParent) continue;
        if (e.scrollHeight > e.clientHeight + 1) s.push('déborde en hauteur : ' + e.className + ' ' + e.textContent.slice(0, 40));
        for (const x of e.children) if (x.offsetParent && !x.classList.contains('lf-compte') && !dans(x, e)) s.push('sort de son cadre : ' + e.className + ' ' + e.textContent.slice(0, 30) + ' / ' + x.textContent.slice(0, 20));
      }
      for (const e of document.querySelectorAll('.le-total, .lf-manche, .bm-carte .num, .bm-puce .num, .bm-puce small, .le-champ-valeur, .le-champ-libelle, .le-champ-precision, .ld-nombre, .bm-rang-titre, .le-titre, .le-jeton small, .barre-action button')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) s.push('coupé : ' + e.className + ' ' + e.textContent);
      for (const e of document.querySelectorAll('.bm-carte, .bm-puce, .bm-champ .le-jeton, .ld-pas, .le-pave button, .le-fleche, .lf-tuile')) {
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

def principal():
    parcours = {'lama': lama, 'gang': gang, 'stick': stick, 'tumblin': tumblin, 'crescendo': crescendo, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Manches à barème : tout est passé, console sans erreur.')

principal()
