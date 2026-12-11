# Vérification des cinq compteurs génériques de l'étape 6, jouée par Claude dans un navigateur à la taille d'un iPhone :
# manches (6 qui prend !), piste de score et décompte final (Carcassonne), course à un seuil (Catan),
# feuille à catégories (Wingspan), score commun (Hanabi). Reprise après rechargement, détail, correction, petit écran.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []

def lancer(p, w=390, h=844):
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris')
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    return nav, ctx, page

def cap(page, nom):
    page.wait_for_timeout(300)
    page.screenshot(path=CAP + nom + '.png')

def joueur(page, nom):
    page.get_by_role('button', name='Nouveau joueur').first.click()
    page.fill('#nom-joueur', nom)
    page.get_by_role('button', name='Créer le joueur').click()
    page.wait_for_selector('.voile', state='detached')

def partie(page, recherche, noms):
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', recherche)
    page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in noms: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click()
    page.wait_for_selector('.jeu-gabarit')

def saisir(page, valeurs):  # au clavier : chiffres, Entrée pour « Suivant »
    for v in valeurs:
        for c in str(abs(v)): page.keyboard.press(c)
        if v < 0: page.keyboard.press('-')
        page.keyboard.press('Enter')

def message(page, texte):
    page.locator('.message', has_text=texte).first.wait_for(timeout=4000)

def totaux(page):
    return [int(t.split('\n')[0].replace('−', '-')) for t in page.locator('.g-totaux .g-total').all_inner_texts()]

def controle(page, nom):  # rien ne déborde, chaque bouton de l'écran de jeu mesure au moins 44 px de haut
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      for (const b of document.querySelectorAll('.jeu-gabarit button')) {
        const r = b.getBoundingClientRect();
        if (r.width && r.height < 43.5) s.push('bouton trop bas : ' + (b.getAttribute('aria-label') || b.textContent).slice(0, 30) + ' ' + r.height);
        if (r.right > innerWidth + 0.5) s.push('bouton hors écran : ' + b.textContent.slice(0, 30));
      }
      const pied = document.querySelector('.barre-action').getBoundingClientRect();
      if (pied.bottom > innerHeight + 0.5) s.push('barre d’action hors écran');
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def fin(page, titre):
    page.wait_for_selector('.ecran-fin')
    assert titre in page.locator('.fin-tete h1').inner_text(), page.locator('.fin-tete h1').inner_text()

def fermer(page):
    page.get_by_role('button', name='Fermer', exact=True).click()

def principal():
  with sync_playwright() as p:
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    QUATRE = ['Camille', 'Hugo', 'Inès', 'Yanis']
    for nom in QUATRE + ['Léa', 'Marc']: joueur(page, nom)

    # ——— Manches : 6 qui prend ! (fin après 66, le plus bas gagne) ———
    partie(page, '6 qui', QUATRE)
    assert 'Fin après 66' in page.locator('.sous-titre-jeu').inner_text()
    page.get_by_role('button', name='Valider la manche 1').click(); message(page, 'Aucune manche')
    saisir(page, [12, 5, 0, 21]); controle(page, 'manches')
    page.get_by_role('button', name='Valider la manche 1').click()
    page.locator('.titre-jeu', has_text='Manche 2').wait_for()
    page.get_by_role('button', name='Valider la manche 2').click(); message(page, 'Saisis d’abord')
    saisir(page, [7, 14, 3])
    page.get_by_role('button', name='Valider la manche 2').click(); message(page, 'Il manque un score')
    page.keyboard.press('9')
    assert totaux(page) == [19, 19, 3, 30], totaux(page)
    assert page.locator('.g-total.devant').count() == 1 and 'en tête' in page.locator('.g-total.devant').inner_text()
    cap(page, 'g01-manches')
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    page.fill('#recherche', '6 qui'); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-gabarit')
    assert totaux(page) == [19, 19, 3, 30], 'reprise après rechargement'
    page.get_by_role('button', name='Valider la manche 2').click()
    page.locator('.titre-jeu', has_text='Manche 3').wait_for()
    saisir(page, [1, 11, 16, 40])
    assert totaux(page) == [20, 30, 19, 70]
    page.get_by_role('button', name='Terminer la partie').click()
    fin(page, 'Inès gagne'); cap(page, 'g02-manches-fin')
    page.get_by_role('button', name='Voir le détail').click()
    assert page.locator('.g-detail .g-rangs .g-rang').count() == 3
    assert '1er' in page.locator('.g-places').inner_text(); cap(page, 'g03-manches-detail')
    page.get_by_role('button', name='Retour', exact=True).click()
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-gabarit')
    page.get_by_role('button', name='M1, Inès').click(); saisir(page, [30])
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    fin(page, 'Camille gagne'); fermer(page)

    # ——— Piste de score : Carcassonne ———
    partie(page, 'carcassonne', QUATRE)
    assert 'Décompte final à la fin' in page.locator('.sous-titre-jeu').inner_text()
    page.get_by_role('button', name='Ajouter à Camille').click(); message(page, 'Tape d’abord')
    page.locator('.g-carte', has_text='Hugo').click()
    page.keyboard.press('8')
    assert page.locator('.g-bulle').inner_text() == '+8'
    page.get_by_role('button', name='Ajouter 8 à Hugo').click()
    page.locator('.g-carte', has_text='Yanis').click(); page.keyboard.press('1'); page.keyboard.press('2')
    page.get_by_role('button', name='Ajouter 12 à Yanis').click()
    page.locator('.g-carte', has_text='Camille').click(); page.keyboard.press('3'); page.keyboard.press('-')
    page.get_by_role('button', name='Retirer 3 à Camille').click()
    scores = lambda: [int(t.replace('−', '-')) for t in page.locator('.g-carte .g-score').all_inner_texts()]
    assert scores() == [-3, 8, 0, 12], scores()
    page.get_by_role('button', name='Annuler le dernier').click(); message(page, 'Ajout annulé')
    assert scores() == [0, 8, 0, 12]
    assert 'dernier ajout : +12' in page.locator('.g-carte', has_text='Yanis').inner_text()
    page.locator('.g-carte', has_text='Inès').click(); page.keyboard.press('6')
    controle(page, 'piste'); cap(page, 'g04-piste')
    page.get_by_role('button', name='Ajouter 6 à Inès').click()
    page.get_by_role('button', name='Décompte final').click()
    page.locator('.titre-jeu', has_text='Décompte final').wait_for()
    assert page.locator('.g-fige').all_inner_texts() == ['0', '8', '6', '12']
    saisir(page, [3, 5, 2, 4, 6, 4, 8])
    assert totaux(page) == [9, 17, 16, 16], totaux(page)
    controle(page, 'piste final'); cap(page, 'g05-piste-final')
    page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
    page.fill('#recherche', 'carcassonne'); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Reprendre la partie').click()
    page.locator('.titre-jeu', has_text='Décompte final').wait_for()
    assert totaux(page) == [9, 17, 16, 16], 'reprise du décompte final'
    page.locator('.g-modifiable').click(); page.locator('.titre-jeu', has_text='En cours de partie').wait_for()
    page.get_by_role('button', name='Décompte final').click()
    page.get_by_role('button', name='Terminer la partie').click()
    fin(page, 'Hugo gagne')
    page.get_by_role('button', name='Voir le détail').click()
    assert 'Pendant la partie' in page.locator('.g-detail').inner_text() and '3 ajouts' in page.locator('#page').inner_text()
    cap(page, 'g06-piste-detail')
    page.get_by_role('button', name='Retour', exact=True).click(); fermer(page)

    # ——— Course à un seuil : Catan (premier à 10) ———
    partie(page, 'catan', QUATRE)
    assert 'Premier à 10 points' in page.locator('.sous-titre-jeu').inner_text()
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Aucun point')
    plus = lambda nom, n=1: [page.get_by_role('button', name=f'Ajouter un point à {nom}').click() for _ in range(n)]
    plus('Yanis', 7); plus('Camille', 5); plus('Inès', 6); plus('Hugo', 9)
    page.get_by_role('button', name='Retirer un point à Inès').click()
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer maintenant' in page.locator('.fenetre').inner_text(), 'fenêtre de confirmation avant le seuil'
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    plus('Hugo')
    assert 'Hugo atteint 10 points' in page.locator('.g-bandeau').inner_text()
    assert page.locator('.g-carte', has_text='Hugo').locator('.g-pions i.plein').count() == 10
    controle(page, 'seuil'); cap(page, 'g07-seuil')
    page.get_by_role('button', name='Continuer').click()
    assert page.locator('.g-bandeau').count() == 0
    page.locator('.g-modifiable').click(); page.locator('.feuille .pave button', has_text='1').first.click()
    page.locator('.feuille .pave button', has_text='2').first.click(); cap(page, 'g08-seuil-modifier')
    page.get_by_role('button', name='Enregistrer le seuil').click()
    assert 'Premier à 12 points' in page.locator('.sous-titre-jeu').inner_text()
    plus('Hugo', 2)
    page.get_by_role('button', name='Terminer la partie').click()
    fin(page, 'Hugo gagne')
    page.get_by_role('button', name='Voir le détail').click()
    assert 'Course à 12 points' in page.locator('#page').inner_text()
    page.get_by_role('button', name='Retour', exact=True).click(); fermer(page)

    # ——— Feuille à catégories : Wingspan ———
    partie(page, 'wingspan', QUATRE)
    page.get_by_role('button', name='Terminer la partie').click(); message(page, '4 joueurs n’ont encore aucun point')
    saisir(page, [38, 31, 42, 35, 7, 12, 4, 9, 14, 17, 11, 13, 12, 9, 15])
    assert totaux(page) == [71, 69, 72, 57], totaux(page)
    controle(page, 'catégories'); cap(page, 'g09-categories')
    page.get_by_role('button', name='Terminer la partie').click()
    fin(page, 'Inès gagne')
    page.get_by_role('button', name='Voir le détail').click()
    assert page.locator('.g-detail .g-rangs .g-rang').count() == 6; cap(page, 'g10-categories-detail')
    page.get_by_role('button', name='Retour', exact=True).click(); fermer(page)

    # ——— Score commun : Hanabi ———
    partie(page, 'hanabi', QUATRE)
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'Saisis le score commun')
    page.keyboard.press('2'); page.keyboard.press('6')
    page.get_by_role('button', name='Terminer la partie').click(); message(page, 'ne dépasse pas 25')
    page.keyboard.press('Backspace'); page.keyboard.press('1')
    assert 'Éblouissant' in page.locator('.g-palier.atteint').inner_text()
    controle(page, 'commun'); cap(page, 'g11-commun')
    page.get_by_role('button', name='Terminer la partie').click()
    fin(page, 'Score commun : 21')
    page.get_by_role('button', name='Voir le détail').click()
    assert 'Éblouissant' in page.locator('.g-detail .g-palier.atteint').inner_text(); cap(page, 'g12-commun-detail')
    page.get_by_role('button', name='Retour', exact=True).click(); fermer(page)

    # ——— Historique : les cinq parties, chacune avec son module ———
    modules = page.evaluate("(async () => (await import('./js/contexte.js')).app.depot.parties().map((x) => x.module).sort())()")
    assert modules == ['categories', 'commun', 'manches', 'piste', 'seuil'], modules
    nav.close()

    # ——— Petit écran, six joueurs ———
    nav, ctx, page = lancer(p, 320, 568)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    SIX = QUATRE + ['Léa', 'Marc']
    for nom in SIX: joueur(page, nom)
    partie(page, '6 qui', SIX)
    saisir(page, [12, 5, 0, 21, 104, 9]); controle(page, 'manches, petit écran'); cap(page, 'g13-manches-petit')
    page.get_by_role('button', name='Quitter').click()
    partie(page, 'catan', QUATRE)
    page.get_by_role('button', name='Ajouter un point à Hugo').click(); controle(page, 'seuil, petit écran'); cap(page, 'g14-seuil-petit')
    page.get_by_role('button', name='Quitter').click()
    partie(page, 'wingspan', SIX[:5])
    saisir(page, [38, 31, 42, 35, 104]); controle(page, 'catégories, petit écran'); cap(page, 'g15-categories-petit')
    page.get_by_role('button', name='Quitter').click()
    partie(page, 'carcassonne', SIX[:5])
    page.keyboard.press('8'); controle(page, 'piste, petit écran'); cap(page, 'g16-piste-petit')
    nav.close()

  assert not erreurs, erreurs
  print('Gabarits : tout est passé.')

principal()
