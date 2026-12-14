# Vérification jouée par Claude dans un navigateur à la taille d'un iPhone (Playwright pour Python, Chrome).
# Avant de lancer : servir le dossier de l'app sur http://localhost:8765/ (python3 -m http.server 8765)
# et adapter les chemins /home/claude/… à la session en cours. Sans effet sur l'app : ce dossier n'est pas mis en cache.
# Parcours complet joué dans un navigateur, à la taille d'un iPhone. Usage : python3 parcours.py
# Jeux joués ici : ceux qui gardent le compteur « Total de fin de partie » (fiche faite, sans gabarit). Depuis l'étape 6, Papayoo, Just One,
# Azul ou Cascadia ont un autre compteur : ne pas y revenir. Tichu (par équipes) a son écran sur mesure depuis le lot E de l'étape 7 : on y joue une manche.
import sys, json
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []

def lancer(p, scheme='dark', w=390, h=844):
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme=scheme, locale='fr-FR', timezone_id='Europe/Paris')
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    return nav, ctx, page

def cap(page, nom):
    page.wait_for_timeout(250)
    page.screenshot(path=CAP + nom + '.png')

def creer_joueur(page, nom):
    page.get_by_role('button', name='Nouveau joueur').first.click()
    page.fill('#nom-joueur', nom)
    page.get_by_role('button', name='Créer le joueur').click()
    page.wait_for_selector('.voile', state='detached')

def taper(page, texte):
    for c in texte:
        page.locator('.pave button', has_text=c).first.click() if c.isdigit() else None

def partie(page, jeu, joueurs_scores, premiere=False):
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', jeu)
    page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    if premiere:
        for nom, _ in joueurs_scores:
            page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click()
    page.wait_for_selector('.score-ligne')
    for i, (nom, score) in enumerate(joueurs_scores):
        taper(page, str(score))
        if i < len(joueurs_scores) - 1:
            page.get_by_role('button', name='Suivant').click()

def principal():
  with sync_playwright() as p:
      nav, ctx, page = lancer(p)
      page.goto(URL)
      page.wait_for_selector('.tuile')
      cap(page, '01-accueil')

      # Joueurs
      page.click('.onglets [data-onglet="joueurs"]')
      cap(page, '02-joueurs-vide')
      page.get_by_role('button', name='Nouveau joueur').first.click()
      page.fill('#nom-joueur', 'Camille')
      cap(page, '03-nouveau-joueur')
      page.get_by_role('button', name='Créer le joueur').click()
      for nom in ['Hugo', 'Inès', 'Yanis']:
          creer_joueur(page, nom)
      # doublon refusé
      page.get_by_role('button', name='Nouveau joueur').first.click()
      page.fill('#nom-joueur', 'ines')
      page.get_by_role('button', name='Créer le joueur').click()
      assert page.locator('.erreur').is_visible(), 'doublon accepté'
      page.get_by_role('button', name='Annuler').click()
      cap(page, '04-joueurs')

      # Lancement d'un jeu au total de fin de partie, où le score le plus bas gagne (Gloom ; Skyjo a son écran sur mesure : verif/jeux.py)
      page.click('.onglets [data-onglet="jeux"]')
      page.fill('#recherche', 'gloom')
      page.locator('.tuile').first.click()
      cap(page, '05-jeu-vide')
      page.get_by_role('button', name='Nouvelle partie').click()
      cap(page, '06-lancement-vide')
      for nom in ['Inès', 'Camille', 'Hugo', 'Yanis']:
          page.locator('.puce-joueur', has_text=nom).click()
      cap(page, '07-lancement')
      ordre = page.locator('.table-ligne .nom').all_inner_texts()
      assert ordre == ['Inès', 'Camille', 'Hugo', 'Yanis'], ordre
      # glisser Yanis (4e) en première place
      poignee = page.locator('.table-ligne').nth(3).locator('.poignee-ligne')
      b = poignee.bounding_box()
      page.mouse.move(b['x'] + b['width']/2, b['y'] + b['height']/2)
      page.mouse.down(); page.mouse.move(b['x'] + 20, b['y'] - 100, steps=6); page.mouse.move(b['x'] + 20, b['y'] - 190, steps=6)
      cap(page, '08-glisse')
      page.mouse.up()
      ordre = page.locator('.table-ligne .nom').all_inner_texts()
      assert ordre == ['Yanis', 'Inès', 'Camille', 'Hugo'], ordre
      page.get_by_role('button', name='Commencer la partie').click()
      page.wait_for_selector('.score-ligne')
      cap(page, '09-comptage-vide')
      taper(page, '104'); page.get_by_role('button', name='Suivant').click()
      taper(page, '67'); page.get_by_role('button', name='Suivant').click()
      taper(page, '41')
      cap(page, '10-comptage')
      # terminer trop tôt : refusé
      page.get_by_role('button', name='Terminer la partie').click()
      assert page.locator('#message').inner_text().startswith('Encore un score'), page.locator('#message').inner_text()
      # quitter, recharger : la partie est en cours et la saisie est gardée
      page.locator('.entete-jeu .bouton-icone').first.click()
      cap(page, '11-jeu-en-cours')
      page.reload(); page.wait_for_selector('.tuile')
      page.wait_for_timeout(300)
      assert page.locator('.tuile[data-id="gloom"] .en-cours').count() >= 1, 'étiquette En cours absente'
      cap(page, '12-accueil-en-cours')
      page.locator('.tuile[data-id="gloom"]').first.click()
      page.get_by_role('button', name='Reprendre la partie').click()
      valeurs = page.locator('.score-ligne .valeur').all_inner_texts()
      assert valeurs == ['104', '67', '41', '-'], valeurs
      taper(page, '58')
      page.get_by_role('button', name='Terminer la partie').click()
      page.wait_for_selector('.podium')
      cap(page, '13-fin-podium')
      assert page.locator('.fin-tete h1').inner_text() == 'Camille gagne'
      # note
      page.get_by_role('button', name='Ajouter une note').click()
      page.fill('textarea', 'Yanis a tout retourné trop tôt.')
      page.get_by_role('button', name='Enregistrer la note').click()
      # corriger : Camille passe à 141, Hugo gagne
      page.get_by_role('button', name='Corriger').click()
      page.locator('.score-ligne', has_text='Camille').click()
      taper(page, '141')
      cap(page, '14-correction')
      page.get_by_role('button', name='Enregistrer la correction').click()
      page.wait_for_selector('.podium')
      assert page.locator('.fin-tete h1').inner_text() == 'Hugo gagne', page.locator('.fin-tete h1').inner_text()
      cap(page, '15-fin-corrigee')
      page.get_by_role('button', name='Voir le détail').click()
      cap(page, '16-consultation')
      page.locator('.entete-jeu .bouton-icone').first.click()
      # rejouer : mêmes joueurs, à deux scores égaux → classement simple
      page.get_by_role('button', name='Rejouer avec les mêmes joueurs').click()
      for s in ['20', '20', '35', '50']:
          taper(page, s); page.get_by_role('button', name='Suivant').click()
      page.get_by_role('button', name='Terminer la partie').click()
      page.wait_for_selector('.classement')
      cap(page, '17-fin-egalite')
      assert page.locator('.fin-tete h1').inner_text() == 'Égalité : Yanis et Inès', page.locator('.fin-tete h1').inner_text()
      page.locator('.entete-jeu .bouton-icone').first.click()
      cap(page, '18-jeu-records')

      # D'autres parties : dernière tablée cochée
      partie(page, 'point salad', [('Camille', 49), ('Hugo', 55), ('Inès', 61)], premiere=True)
      page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.podium')
      page.locator('.entete-jeu .bouton-icone').first.click()
      # Par équipes : Tichu
      page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'tichu'); page.locator('.tuile').first.click()
      page.get_by_role('button', name='Nouvelle partie').click()
      for nom in ['Camille', 'Inès', 'Hugo', 'Yanis']:
          page.locator('.puce-joueur', has_text=nom).click()
      cap(page, '19-lancement-equipes')
      page.get_by_role('button', name='Commencer la partie').click()
      page.wait_for_selector('.jeu-tichu')
      assert page.locator('.le-qui .ell').all_inner_texts() == ['Camille et Hugo', 'Inès et Yanis'], page.locator('.le-qui .ell').all_inner_texts()
      page.locator('.ti-double .le-jeton', has_text='Camille et Hugo').click()  # un doublé : 200 à 0
      page.get_by_role('button', name='Valider la manche').click()
      cap(page, '20-comptage-equipes')
      page.get_by_role('button', name='Terminer', exact=True).click()
      page.locator('.fenetre').get_by_role('button', name='Terminer', exact=True).click()
      page.wait_for_selector('.classement')
      cap(page, '21-fin-equipes')
      assert page.locator('.fin-tete h1').inner_text() == 'Camille et Hugo gagnent'
      page.locator('.entete-jeu .bouton-icone').first.click()
      # Coopératif : Dorfromantik (total de fin de partie, score commun)
      page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'dorfromantik'); page.locator('.tuile').first.click()
      page.get_by_role('button', name='Nouvelle partie').click()
      for nom in ['Camille', 'Hugo']:
          page.locator('.puce-joueur', has_text=nom).click()
      page.get_by_role('button', name='Commencer la partie').click()
      page.wait_for_selector('.score-ligne')
      taper(page, '21')
      cap(page, '22-comptage-commun')
      page.get_by_role('button', name='Terminer la partie').click()
      page.wait_for_selector('.commun')
      cap(page, '23-fin-commun')
      page.locator('.entete-jeu .bouton-icone').first.click()
      # Abandon : Bohnanza
      page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'bohnanza'); page.locator('.tuile').first.click()
      page.get_by_role('button', name='Nouvelle partie').click()
      for nom in ['Camille', 'Yanis']:
          page.locator('.puce-joueur', has_text=nom).click()
      page.get_by_role('button', name='Commencer la partie').click()
      page.wait_for_selector('.score-ligne')
      taper(page, '12')
      page.locator('.entete-jeu .bouton-icone').first.click()
      # abandon : une fenêtre de confirmation ; « Annuler » ne change rien, « Abandonner » abandonne
      page.get_by_role('button', name='Abandonner').click()
      fenetre = page.locator('.fenetre')
      assert 'Abandonner cette partie' in fenetre.inner_text(), fenetre.inner_text()
      cap(page, '24-abandon-fenetre')
      fenetre.get_by_role('button', name='Annuler').click()
      page.wait_for_selector('.fenetre', state='detached')
      assert page.locator('.en-cours-carte').count() == 1, 'la partie doit rester en cours après « Annuler »'
      page.get_by_role('button', name='Abandonner').click()
      page.locator('.fenetre').get_by_role('button', name='Abandonner').click()
      page.wait_for_selector('.en-cours-carte', state='detached')
      assert page.locator('.fenetre').count() == 0
      cap(page, '25-jeu-apres-abandon')

      # Historique
      page.click('.onglets [data-onglet="historique"]')
      cap(page, '26-historique')
      n = page.locator('.ligne-partie').count()
      assert n == 6, n
      page.locator('.filtre').nth(1).click()
      cap(page, '27-filtre-joueur')
      page.locator('.feuille .action', has_text='Yanis').click()
      assert page.locator('.ligne-partie').count() == 4, page.locator('.ligne-partie').count()
      cap(page, '28-historique-yanis')
      page.locator('.ligne-partie').first.click()
      cap(page, '29-consultation-abandon')
      page.locator('.entete-jeu .bouton-icone').first.click()

      # Fiche d'un joueur
      page.click('.onglets [data-onglet="joueurs"]')
      cap(page, '30-joueurs')
      page.locator('.ligne', has_text='Camille').click()
      cap(page, '31-fiche')
      page.screenshot(path=CAP + '32-fiche-entiere.png', full_page=True)
      chiffres = page.locator('.chiffres .num').all_inner_texts()
      assert chiffres[:2] == ['6', '1'], chiffres
      page.get_by_role('button', name='Modifier').click()
      cap(page, '33-modifier')
      page.get_by_role('button', name='Annuler').click()
      # archiver Yanis puis le rétablir
      page.locator('.entete-page .retour').click()
      page.locator('.ligne', has_text='Yanis').click()
      page.get_by_role('button', name='Modifier').click()
      page.get_by_role('button', name='Archiver ce joueur').click()
      assert 'Archiver Yanis' in page.locator('.fenetre').inner_text()
      page.locator('.fenetre').get_by_role('button', name='Archiver').click()
      page.wait_for_timeout(200)
      assert page.locator('#vue-joueurs .ligne').count() == 3
      cap(page, '34-apres-archivage')
      page.get_by_role('button', name='Joueurs archivés (1)').click()
      cap(page, '35-archives')
      page.get_by_role('button', name='Rétablir').click()
      page.locator('.entete-page .retour').click()
      assert page.locator('#vue-joueurs .ligne').count() == 4

      # Réglages
      page.click('.onglets [data-onglet="reglages"]')
      cap(page, '36-reglages')
      page.screenshot(path=CAP + '37-reglages-entier.png', full_page=True)

      # Export puis import : identique
      avant = page.evaluate("import('./js/contexte.js').then(m => JSON.stringify(m.app.depot.exporter().donnees))")
      with page.expect_download() as dl:
          page.get_by_role('button', name='Exporter').click()
      chemin = '/home/claude/verif/sauvegarde.json'
      dl.value.save_as(chemin)
      page.wait_for_timeout(300)
      assert 'Jamais' not in page.locator('#vue-reglages').inner_text()
      # on abîme l'état : suppression d'une partie, puis import
      page.click('.onglets [data-onglet="historique"]')
      page.locator('.filtre').nth(1).click()
      page.locator('.feuille .action', has_text='Tous les joueurs').click()
      assert page.locator('.ligne-partie').count() == 6
      page.locator('.ligne-partie').first.click()
      page.get_by_role('button', name='Supprimer la partie').click()
      assert 'Supprimer cette partie' in page.locator('.fenetre').inner_text()
      page.locator('.fenetre').get_by_role('button', name='Annuler').click()
      page.wait_for_selector('.fenetre', state='detached')
      page.get_by_role('button', name='Supprimer la partie').click()
      page.locator('.fenetre').get_by_role('button', name='Supprimer').click()
      page.wait_for_timeout(200)
      assert page.locator('.ligne-partie').count() == 5
      page.click('.onglets [data-onglet="reglages"]')
      with page.expect_file_chooser() as fc:
          page.get_by_role('button', name='Importer').click()
      fc.value.set_files(chemin)
      page.wait_for_selector('.feuille')
      cap(page, '38-import')
      page.get_by_role('button', name='Remplacer toutes les données').click()
      page.wait_for_selector('.voile', state='detached')
      apres = page.evaluate("import('./js/contexte.js').then(m => JSON.stringify(m.app.depot.exporter().donnees))")
      a, b = json.loads(avant), json.loads(apres)
      assert a == b, 'export puis import : données différentes'
      # tout survit à une fermeture
      page.reload(); page.wait_for_selector('.tuile')
      page.click('.onglets [data-onglet="historique"]')
      assert page.locator('.ligne-partie').count() == 6

      # Favori et menu d'appui long
      page.click('.onglets [data-onglet="jeux"]')
      page.locator('.tuile[data-id="gloom"]').first.click(button='right')
      cap(page, '39-menu')
      page.locator('.feuille .action', has_text='Ajouter aux favoris').click()
      page.wait_for_selector('#favoris .tuile')
      assert page.locator('#favoris .tuile').count() == 1
      page.locator('.tuile[data-id="gloom"]').first.click(button='right')
      with page.expect_file_chooser() as fc:
          page.locator('.feuille .action', has_text='Changer l’image').click()
      fc.value.set_files('/home/claude/scoremaster/img/icone-512.png')
      # depuis l'étape 8, la photo se cadre à la main avant d'être gardée
      page.wait_for_selector('.cadrage .cadrage-toile')
      page.get_by_role('button', name='Utiliser la photo').click()
      page.wait_for_selector('.tuile[data-id="gloom"] .visuel img')
      cap(page, '40-accueil-image')
      # le visuel d'origine se rétablit
      page.locator('.tuile[data-id="gloom"]').first.click(button='right')
      page.locator('.feuille .action', has_text='Revenir à l’illustration').click()
      page.wait_for_selector('.voile', state='detached')
      page.wait_for_selector('.tuile[data-id="gloom"] .visuel svg')
      assert page.locator('.tuile[data-id="gloom"] .visuel img').count() == 0, 'illustration rétablie'
      page.locator('.tuile[data-id="gloom"]').first.click(button='right')
      page.locator('.feuille .action', has_text='Historique du jeu').click()
      page.wait_for_selector('#vue-historique:not([hidden])')
      assert page.locator('.ligne-partie').count() == 2, page.locator('.ligne-partie').count()
      cap(page, '41-historique-skyjo')

      print('PARCOURS OK')
      print('Console :', erreurs if erreurs else 'aucune erreur ni avertissement')
      nav.close()

if __name__ == '__main__':
    principal()
