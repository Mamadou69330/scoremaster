# Les jeux à valeur commune (étape 12, famille 5), joués par Claude dans un navigateur à la taille d'un iPhone, sur
# l'écran des portefeuilles. Dogs of War à trois (valeur négative au pavé, carte Soutien, valeur manquante, fin,
# détail, correction) ; Reef Encounter à quatre (valeurs de 1 à 5, somme de 15, exemple de la règle) ; Arkadia à deux ;
# Merchants Cove seul puis à deux (repaire compté en moins, question du départage) ; Les Basses Terres à trois
# (cartes par deux, jetons de brèche, départage à la digue) ; Botswana à quatre, manche par manche (exemple de la
# règle, retour à une manche jouée, fin avant le nombre prévu, égalité et manche de plus, détail, correction) ;
# Rialto à cinq (classement par quartier, égalité tranchée par la piste du Doge, place reprise, égalité finale)
# puis à deux avec le joueur virtuel ; enfin les petits écrans (320 × 568, 375 × 667).
# Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
# Arguments : dogs, reef, arkadia, cove, terres, botswana, rialto, petits (tous par défaut).
import os, sys
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'portefeuille.py'), encoding='utf-8').read().rsplit('\ndef j1830(p):', 1)[0], 'portefeuille.py', 'exec'), globals())

def regle(page, c): return page.locator(f'.pf-tuile[data-cle="{c}"] .pf-regle').inner_text().replace('−', '-')
def signe(page): return page.locator('.pave button', has_text='+/−')
def intertitres(page): return [t.upper() for t in page.locator('.pf-intertitre').all_text_contents()]

def dogs(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS)
    a, b, c = TOUS[:3]
    nouvelle_partie(page, 'dogs of war', [a, b, c], JEU)
    # On arrive sur la piste des maisons : six maisons, aucune valeur, et un pavé qui porte la touche du signe.
    assert choisi(page) == 'Maisons' and noms_tuiles(page) == ['Harlow', 'Tornborn', 'Bastiani', 'Hackett', 'Talbot', 'Mallory']
    assert page.locator('.pf-compte').inner_text() == '0/6' and active(page) == 'cours:harlow' and signe(page).count() == 1
    rappel(page, 'carte Soutien')
    taper(page, [1]); assert nombre_de(page, 'cours:harlow') == '1'
    # Une maison ne dépasse pas 9 et ne descend pas sous -1.
    ecrire(page, 'cours:hackett', 5); taper(page, [5]); message(page, 'De −1 à 9'); assert nombre_de(page, 'cours:hackett') == '5'
    calme(page); signe(page).click(); assert nombre_de(page, 'cours:hackett') == '5', 'moins cinq est refusé'
    ecrire(page, 'cours:bastiani', 0)
    # La touche +/− du pavé, puis 1 : Talbot est restée à -1.
    cle(page, 'cours:talbot').click(); signe(page).click(); page.locator('.pave button', has_text=exact('1')).click()
    assert nombre_de(page, 'cours:talbot') == '-1' and page.locator('.pf-compte').inner_text() == '4/6'
    controle(page, 'Dogs of War, maisons', 390, 844, 'vc-dogs-maisons')
    # Camille : l'exemple de la règle. 11 points en jetons, 5 pièces (2 points), 3 cartes Tactique et 2 Soldat (5).
    suivant(page); assert choisi(page) == a and active(page) == 'ligne:points' and signe(page).count() == 0
    assert noms_tuiles(page) == ['Points', 'Pièces', 'Cartes', 'Soutien', 'Harlow', 'Tornborn', 'Bastiani', 'Hackett', 'Talbot', 'Mallory']
    assert intertitres(page) == ['JETONS D’INFLUENCE']
    taper(page, [11]); page.keyboard.press('Enter'); taper(page, [5]); assert points(page, 'ligne:pieces') == '+2'
    page.keyboard.press('Enter'); taper(page, [5]); page.keyboard.press('Enter')
    # La carte Soutien : les six maisons en jetons, avec leur valeur ; une seule à la fois.
    assert active(page) == 'ligne:soutien' and page.locator('.pf-jeton').count() == 6 and page.locator('.pave').count() == 0, (active(page), page.locator('.pf-jeton').count(), page.locator('.pave').count())
    assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['Harlow', 'Tornborn', 'Bastiani', 'Hackett', 'Talbot', 'Mallory']
    assert 'à −1' in jeton(page, 'Talbot').inner_text() and 'Sans valeur' in jeton(page, 'Mallory').inner_text()
    jeton(page, 'Hackett').click(); assert points(page, 'ligne:soutien') == '+10' and regle(page, 'ligne:soutien') == 'Hackett'
    jeton(page, 'Harlow').click()
    assert jeton(page, 'Hackett').get_attribute('aria-pressed') == 'false' and jeton(page, 'Harlow').get_attribute('aria-pressed') == 'true'
    assert points(page, 'ligne:soutien') == '+2' and nombre_de(page, 'ligne:soutien') == '2' and regle(page, 'ligne:soutien') == 'Harlow'
    controle(page, 'Dogs of War, carte Soutien', 390, 844, 'vc-dogs-soutien')
    # Ses jetons d'influence : 2 Talbot à -1, 2 Bastiani à 0, 5 Harlow à 1, 1 Hackett à 5.
    ecrire(page, 'parts:parts:talbot', 2); assert points(page, 'parts:parts:talbot') == '-2' and regle(page, 'parts:parts:talbot') == 'à -1'
    ecrire(page, 'parts:parts:bastiani', 2); assert points(page, 'parts:parts:bastiani') == '0'
    ecrire(page, 'parts:parts:harlow', 5); ecrire(page, 'parts:parts:hackett', 1); assert points(page, 'parts:parts:hackett') == '+5'
    assert lus(page) == [28, None, None], lus(page)
    # Pas plus de douze jetons d'une maison.
    ecrire(page, 'parts:parts:mallory', 13); message(page, 'Pas plus de 12'); assert nombre_de(page, 'parts:parts:mallory') == '1'
    page.keyboard.press('Backspace'); assert nombre_de(page, 'parts:parts:mallory') == '·'
    controle(page, 'Dogs of War, Camille', 390, 844, 'vc-dogs-camille')
    # Hugo : 20 points, et la maison Mallory en soutien, sans valeur encore.
    suivant(page); assert choisi(page) == b
    taper(page, [20]); cle(page, 'ligne:soutien').click(); jeton(page, 'Mallory').click(); assert points(page, 'ligne:soutien') == '?'
    # Inès n'a rien saisi : la partie ne se termine pas.
    terminer(page); message(page, 'Il manque le compte d’Inès'); assert choisi(page) == c
    taper(page, [3])
    # Mallory est soutenue sans avoir de valeur : l'app ramène à la piste, sur la bonne tuile.
    calme(page); terminer(page); message(page, 'Il manque la valeur d’une maison : Mallory'); assert choisi(page) == 'Maisons' and active(page) == 'cours:mallory'
    taper(page, [-1]); assert nombre_de(page, 'cours:mallory') == '-1'
    attendus = [28, 18, 3]
    assert lus(page) == attendus, lus(page)
    reprendre(page, 'dogs of war', JEU)
    assert lus(page) == attendus and choisi(page) == 'Maisons' and page.locator('.pf-compte').inner_text() == '5/6'
    insets(page); page.wait_for_timeout(200)
    onglet(page, a); controle(page, 'Dogs of War, iPhone', 390, 844, 'vc-dogs-iphone')
    sans_defilement(page, '.pf-defile')
    calme(page); terminer(page); fete_puis_fin(page, 'liesse')
    fin = scores_fin(page)
    assert fin['module'] == 'dogs-of-war' and fin['scores'] == {'p1': 28, 'p2': 18, 'p3': 3} and fin['vainqueurs'] == ['p1'], fin
    assert fin['detail']['cours'] == {'harlow': 1, 'hackett': 5, 'bastiani': 0, 'talbot': -1, 'mallory': -1} and fin['detail']['mains']['p1']['jetons'] == {'soutien': ['harlow']}, fin['detail']
    print('Dogs of War :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-cote').all_inner_texts() == ['Harlow 1', 'Bastiani 0', 'Hackett 5', 'Talbot −1', 'Mallory −1']
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'Soutien : Harlow × 2' in fiche and 'Pièces × 5' in fiche and 'Talbot × 2 à −1' in fiche, fiche
    cap(page, 'vc-dogs-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : la maison Mallory avait fini à 6 ; le soutien d'Hugo vaut 12, il passe devant.
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(JEU)
    table(page); ecrire(page, 'cours:mallory', 6)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores']['p2'] == 32 and fin['vainqueurs'] == ['p2'], fin
    ctx.close(); nav.close()

def reef(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, 'reef encounter', [a, b, c, d], JEU)
    assert choisi(page) == 'Récif' and noms_tuiles(page) == ['Gris', 'Orange', 'Rose', 'Blanc', 'Jaune'] and signe(page).count() == 0
    rappel(page, '15 pour les cinq couleurs')
    # Une couleur vaut de 1 à 5.
    taper(page, [0]); message(page, 'De 1 à 5'); assert nombre_de(page, 'cours:gris') == '·'
    calme(page); taper(page, [6]); message(page, 'De 1 à 5'); calme(page)
    # L'exemple de la règle : gris 2, rose 3, orange 2, blanc 3, jaune 5. On se trompe d'abord sur le blanc.
    for t, n in (('gris', 2), ('orange', 2), ('rose', 3), ('jaune', 5)): ecrire(page, f'cours:{t}', n)
    controle(page, 'Reef Encounter, récif', 390, 844, 'vc-reef-recif')
    suivant(page); assert choisi(page) == a and noms_tuiles(page) == ['Gris', 'Orange', 'Rose', 'Blanc', 'Jaune'] and intertitres(page) == ['POLYPES MANGÉS']
    for t, n in (('gris', 2), ('blanc', 3), ('jaune', 1)): ecrire(page, f'parts:parts:{t}', n)
    assert points(page, 'parts:parts:blanc') == '?' and regle(page, 'parts:parts:jaune') == '5 points'
    onglet(page, b); ecrire(page, 'parts:parts:rose', 1); ecrire(page, 'parts:parts:jaune', 4); assert points(page, 'parts:parts:jaune') == '+20'
    onglet(page, c); ecrire(page, 'parts:parts:orange', 4); ecrire(page, 'parts:parts:blanc', 4)
    onglet(page, d); ecrire(page, 'parts:parts:gris', 3); ecrire(page, 'parts:parts:rose', 3); ecrire(page, 'parts:parts:jaune', 1)
    # Il manque la valeur du blanc, puis la somme des valeurs n'est pas 15.
    terminer(page); message(page, 'Il manque la valeur d’une couleur : Blanc'); assert choisi(page) == 'Récif' and active(page) == 'cours:blanc'
    taper(page, [4]); calme(page); terminer(page); message(page, 'Les valeurs font 16 en tout : il en faut 15'); assert choisi(page) == 'Récif'
    ecrire(page, 'cours:blanc', 3)
    assert lus(page) == [18, 23, 20, 20], lus(page)
    onglet(page, b); controle(page, 'Reef Encounter, Hugo', 390, 844, 'vc-reef-hugo')
    calme(page); terminer(page); fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 18, 'p2': 23, 'p3': 20, 'p4': 20} and fin['vainqueurs'] == ['p2'] and fin['rangs'] == {'p2': 1, 'p3': 2, 'p4': 2, 'p1': 4}, fin
    print('Reef Encounter :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    ctx.close(); nav.close()

def j_arkadia(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    a, b = TOUS[:2]
    nouvelle_partie(page, 'arkadia', [a, b], JEU)
    assert choisi(page) == 'Château' and noms_tuiles(page) == ['Rouge', 'Olive', 'Noir', 'Argent']
    assert page.locator('.pf-tuile .pf-regle').all_inner_texts() == ['Drapiers', 'Épiciers', 'Charpentiers', 'Orfèvres']
    rappel(page, '7 sceaux rouges')
    # Pas plus de dix cases visibles d'une couleur.
    taper(page, [11]); message(page, 'Pas plus de 10'); assert nombre_de(page, 'cours:rouge') == '1'
    ecrire(page, 'cours:rouge', 3); ecrire(page, 'cours:argent', 4); ecrire(page, 'cours:noir', 0)
    controle(page, 'Arkadia, château', 390, 844, 'vc-arkadia-chateau')
    # L'exemple de la règle : 7 sceaux rouges à 3 et 5 sceaux d'argent à 4 font 41.
    suivant(page); assert noms_tuiles(page) == ['Or', 'Rouge', 'Olive', 'Noir', 'Argent'] and intertitres(page) == ['SCEAUX RESTANTS']
    taper(page, [0]); ecrire(page, 'parts:parts:rouge', 7); ecrire(page, 'parts:parts:argent', 5)
    assert points(page, 'parts:parts:rouge') == '+21' and regle(page, 'parts:parts:rouge') == '3 cases' and lus(page) == [41, None]
    suivant(page); taper(page, [38]); ecrire(page, 'parts:parts:noir', 3); assert points(page, 'parts:parts:noir') == '0' and regle(page, 'parts:parts:noir') == '0 case'
    assert lus(page) == [41, 38]
    controle(page, 'Arkadia, Hugo', 390, 844, 'vc-arkadia-hugo')
    terminer(page); fete_puis_fin(page, 'pieces')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 41, 'p2': 38} and fin['vainqueurs'] == ['p1'], fin
    print('Arkadia :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    ctx.close(); nav.close()

def cove(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:2])
    a, b = TOUS[:2]
    # Seul : 64 or, deux icônes de guerrier (5 aventuriers), une de barde (3), trois de corruption (4 au repaire).
    nouvelle_partie(page, 'merchants cove', [a], JEU)
    assert choisi(page) == 'Halles' and noms_tuiles(page) == ['Guerriers', 'Bardes', 'Mages', 'Nobles', 'Repaire']
    rappel(page, 'icône de corruption')
    for t, n in (('guerriers', 5), ('bardes', 3), ('repaire', 4)): ecrire(page, f'cours:{t}', n)
    controle(page, 'Merchants Cove, halles', 390, 844, 'vc-cove-halles')
    suivant(page); assert noms_tuiles(page) == ['Or', 'Guerriers', 'Bardes', 'Mages', 'Nobles', 'Repaire'] and intertitres(page) == ['ICÔNES']
    taper(page, [64]); ecrire(page, 'parts:parts:guerriers', 2); ecrire(page, 'parts:parts:bardes', 1); ecrire(page, 'parts:parts:repaire', 3)
    assert points(page, 'parts:parts:guerriers') == '+10' and points(page, 'parts:parts:repaire') == '-12' and regle(page, 'parts:parts:repaire') == '-4 par icône'
    assert lus(page) == [65], lus(page)
    controle(page, 'Merchants Cove, seul', 390, 844, 'vc-cove-seul')
    terminer(page); fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 65} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-pf')
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'Repaire × 3 −4 par icône' in fiche and '−12' in fiche, fiche
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()
    # À deux, 70 or chacun : l'app demande qui l'emporte au départage.
    nouvelle_partie(page, 'merchants cove', [a, b], JEU)
    suivant(page); taper(page, [70]); suivant(page); taper(page, [70])
    terminer(page); page.wait_for_selector('.feuille .action')
    assert 'marchandises invendues' in page.locator('.feuille').inner_text()
    cap(page, 'vc-cove-question')
    page.locator('.feuille .action', has_text=b).click()
    fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 70, 'p2': 70} and fin['vainqueurs'] == ['p2'] and fin['detail']['departage'] == 'p2', fin
    print('Merchants Cove :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    ctx.close(); nav.close()

def terres(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:3])
    a, b, c = TOUS[:3]
    nouvelle_partie(page, 'basses terres', [a, b, c], JEU)
    assert choisi(page) == 'Valeurs' and noms_tuiles(page) == ['Digue', 'Moutons']
    rappel(page, 'jeton de brèche')
    taper(page, [3]); ecrire(page, 'cours:mouton', 4)
    controle(page, 'Les Basses Terres, valeurs', 390, 844, 'vc-terres-valeurs')
    # Camille : 11 points de digue à 3, 9 moutons à 4, 14 points de blasons, 5 pièces, 5 cartes Ressource (2 points).
    suivant(page)
    assert noms_tuiles(page) == ['Tuiles « ! »', 'Blasons', 'Pièces', 'Ressources', 'Bonus', 'Digue', 'Moutons', 'Brèches']
    assert intertitres(page) == ['DIGUE ET MOUTONS', 'JETONS DE BRÈCHE · SI LA DIGUE A CÉDÉ'], intertitres(page)
    ecrire(page, 'ligne:blasons', 14); ecrire(page, 'ligne:pieces', 5); ecrire(page, 'ligne:ressources', 5); assert points(page, 'ligne:ressources') == '+2'
    ecrire(page, 'parts:parts:digue', 11); ecrire(page, 'parts:parts:mouton', 9)
    assert points(page, 'parts:parts:digue') == '+33' and regle(page, 'parts:parts:digue') == '3 par point' and regle(page, 'parts:parts:mouton') == '4 par mouton'
    assert lus(page) == [90, None, None], lus(page)
    # La digue a cédé : deux jetons de brèche lui coûtent deux moutons.
    ecrire(page, 'parts:breches:mouton', 2); assert points(page, 'parts:breches:mouton') == '-8' and regle(page, 'parts:breches:mouton') == '-4 chacun'
    assert lus(page)[0] == 82
    controle(page, 'Les Basses Terres, Camille', 390, 844, 'vc-terres-camille')
    # Hugo : sans mouton, un jeton de brèche et 2 pièces : 2 points de moins. Inès : même total que Camille, moins loin sur la digue.
    suivant(page); ecrire(page, 'ligne:pieces', 2); ecrire(page, 'parts:breches:mouton', 1); assert lus(page)[1] == -2
    suivant(page); ecrire(page, 'ligne:blasons', 70); ecrire(page, 'parts:parts:digue', 4)
    assert lus(page) == [82, -2, 82], lus(page)
    onglet(page, b); controle(page, 'Les Basses Terres, total négatif', 390, 844, 'vc-terres-hugo')
    terminer(page); fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 82, 'p2': -2, 'p3': 82} and fin['vainqueurs'] == ['p1'] and fin['rangs'] == {'p1': 1, 'p3': 2, 'p2': 3}, fin
    print('Les Basses Terres :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'Brèches × 2 −4 chacun' in fiche and 'Ressources × 5' in fiche and 'Digue × 11 3 par point' in fiche, fiche
    cap(page, 'vc-terres-detail')
    ctx.close(); nav.close()

def manche(page): return page.locator('.pf-manche-titre').inner_text()
def bouton(page, nom): return page.get_by_role('button', name=nom, exact=True)

def j_botswana(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b, c, d = TOUS[:4]
    nouvelle_partie(page, 'botswana', [a, b, c, d], JEU)
    assert choisi(page) == 'Cartes' and noms_tuiles(page) == ['Girafe', 'Hippopotame', 'Éléphant', 'Suricate', 'Lion']
    assert manche(page) == 'Manche 1 sur 4' and bouton(page, 'Manche suivante').count() == 1 and bouton(page, 'Terminer la partie').count() == 0
    assert bouton(page, 'Manche précédente').is_disabled() and bouton(page, 'Manche d’après').is_disabled() and bouton(page, 'Finir ici').count() == 1
    rappel(page, 'sixième carte')
    # Une carte va de 0 à 5.
    taper(page, [6]); message(page, 'Pas plus de 5'); calme(page)
    # Manche 1 : l'exemple de la règle. Girafe 1, hippopotame 1, éléphant 3, suricate 5, lion 0.
    for t, n in (('girafe', 1), ('hippopotame', 1), ('elephant', 3), ('suricate', 5)): ecrire(page, f'cours:{t}', n)
    controle(page, 'Botswana, cartes', 390, 844, 'vc-botswana-cartes')
    suivant(page); assert choisi(page) == a and intertitres(page) == ['FIGURINES']
    for t, n in (('girafe', 2), ('elephant', 2), ('suricate', 2)): ecrire(page, f'parts:parts:{t}', n)
    assert points(page, 'parts:parts:suricate') == '+10' and page.locator('.ld-consigne').inner_text().replace('\n', ' ') == 'Figurines de Camille Cette manche : 18'
    onglet(page, b); ecrire(page, 'parts:parts:hippopotame', 2); ecrire(page, 'parts:parts:elephant', 2); ecrire(page, 'parts:parts:suricate', 1)
    onglet(page, c); ecrire(page, 'parts:parts:hippopotame', 2); ecrire(page, 'parts:parts:suricate', 1); ecrire(page, 'parts:parts:lion', 2)
    assert points(page, 'parts:parts:lion') == '?'
    # La manche ne se clôt pas : Yanis n'a rien, puis le lion n'a pas sa dernière carte, puis six girafes.
    bouton(page, 'Manche suivante').click(); message(page, 'Il manque les figurines de Yanis'); assert choisi(page) == d and manche(page) == 'Manche 1 sur 4'
    ecrire(page, 'parts:parts:girafe', 4); ecrire(page, 'parts:parts:lion', 2)
    calme(page); bouton(page, 'Manche suivante').click(); message(page, 'Il manque la dernière carte d’une espèce : Lion'); assert choisi(page) == 'Cartes' and active(page) == 'cours:lion'
    taper(page, [0])
    calme(page); bouton(page, 'Manche suivante').click(); message(page, 'Girafe : 6 figurines saisies, il n’en existe que 5')
    onglet(page, d); ecrire(page, 'parts:parts:girafe', 3)
    assert lus(page) == [18, 13, 7, 3], lus(page)
    controle(page, 'Botswana, manche 1', 390, 844, 'vc-botswana-manche-1')
    # Manche 2 : une feuille vide, les totaux de la partie restent sur les onglets.
    calme(page); bouton(page, 'Manche suivante').click(); page.wait_for_function("document.querySelector('.pf-manche-titre').textContent === 'Manche 2 sur 4'")
    assert choisi(page) == 'Cartes' and page.locator('.pf-compte').inner_text() == '0/5' and lus(page) == [18, 13, 7, 3]
    ecrire(page, 'cours:lion', 5); ecrire(page, 'cours:girafe', 0)
    onglet(page, a); ecrire(page, 'parts:parts:girafe', 1); onglet(page, b); ecrire(page, 'parts:parts:lion', 1)
    onglet(page, c); ecrire(page, 'parts:parts:lion', 3); onglet(page, d); ecrire(page, 'parts:parts:girafe', 4)
    assert lus(page) == [18, 18, 22, 3], lus(page)
    # Retour à la manche 1 : ses nombres sont là ; une correction change le total ; puis on revient.
    bouton(page, 'Manche précédente').click(); assert manche(page) == 'Manche 1 sur 4' and nombre_de(page, 'parts:parts:girafe') == '3'
    assert bouton(page, 'Finir ici').count() == 0, 'on ne finit que depuis la dernière manche ouverte'
    ecrire(page, 'parts:parts:lion', 1); assert lus(page) == [18, 18, 22, 3]
    onglet(page, a); ecrire(page, 'parts:parts:suricate', 3); assert lus(page)[0] == 23
    bouton(page, 'Manche suivante').click(); assert manche(page) == 'Manche 2 sur 4' and nombre_de(page, 'parts:parts:girafe') == '1'
    reprendre(page, 'botswana', JEU)
    assert manche(page) == 'Manche 2 sur 4' and lus(page) == [23, 18, 22, 3] and page.locator('.pf-compte').inner_text() == '2/5'
    insets(page); page.wait_for_timeout(200)
    onglet(page, c); controle(page, 'Botswana, iPhone', 390, 844, 'vc-botswana-iphone')
    sans_defilement(page, '.pf-defile')
    # On convient d'arrêter après deux manches : une fenêtre le confirme.
    calme(page); bouton(page, 'Finir ici').click()
    assert 'Après 2 manches sur 4' in page.locator('.fenetre').inner_text()
    cap(page, 'vc-botswana-finir')
    page.locator('.fenetre').get_by_role('button', name='Terminer').click(); fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['module'] == 'botswana' and fin['scores'] == {'p1': 23, 'p2': 18, 'p3': 22, 'p4': 3} and fin['vainqueurs'] == ['p1'], fin
    assert len(fin['detail']['manches']) == 2 and fin['detail']['manches'][0]['cours'] == {'girafe': 1, 'hippopotame': 1, 'elephant': 3, 'suricate': 5, 'lion': 0}, fin['detail']
    print('Botswana :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    assert page.locator('.detail-pf .pf-manches-detail p').all_inner_texts() == ['Manche 1 · Girafe 1 · Hippopotame 1 · Éléphant 3 · Suricate 5 · Lion 0', 'Manche 2 · Girafe 0 · Lion 5']
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'Girafe × 2, Éléphant × 2, Suricate × 3' in fiche and 'Girafe × 1' in fiche, fiche
    cap(page, 'vc-botswana-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    # Correction : à la manche 2, Inès avait quatre lions ; elle passe devant.
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(JEU)
    assert manche(page) == 'Manche 2 sur 4' and bouton(page, 'Finir ici').count() == 0
    onglet(page, c); ecrire(page, 'parts:parts:lion', 4)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin')
    fin = scores_fin(page)
    assert fin['scores']['p3'] == 27 and fin['vainqueurs'] == ['p3'], fin
    page.get_by_role('button', name='Fermer').click()
    # À deux : deux manches prévues ; égalité à la fin, l'app propose une manche de plus, puis on s'arrête sur une égalité.
    nouvelle_partie(page, 'botswana', [a, b], JEU)
    assert manche(page) == 'Manche 1 sur 2'
    ecrire(page, 'cours:lion', 3); onglet(page, a); ecrire(page, 'parts:parts:lion', 2); onglet(page, b); ecrire(page, 'parts:parts:lion', 2)
    bouton(page, 'Manche suivante').click(); page.wait_for_function("document.querySelector('.pf-manche-titre').textContent === 'Manche 2 sur 2'")
    assert bouton(page, 'Terminer la partie').count() == 1 and bouton(page, 'Une de plus').count() == 1
    ecrire(page, 'cours:girafe', 2); onglet(page, a); ecrire(page, 'parts:parts:girafe', 1); onglet(page, b); ecrire(page, 'parts:parts:girafe', 1)
    terminer(page); page.wait_for_selector('.feuille .action')
    assert 'manche de plus' in page.locator('.feuille').inner_text()
    cap(page, 'vc-botswana-egalite')
    page.locator('.feuille .action', has_text='Jouer une manche de plus').click()
    page.wait_for_function("document.querySelector('.pf-manche-titre').textContent === 'Manche 3'")
    assert page.locator('.ecran-fin').count() == 0 and lus(page) == [8, 8]
    # La manche 3 reste vide : on termine quand même, la victoire se partage.
    terminer(page); page.wait_for_selector('.feuille .action'); page.locator('.feuille .action', has_text='S’arrêter là').click()
    fete_puis_fin(page, 'creature')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 8, 'p2': 8} and fin['vainqueurs'] == ['p1', 'p2'], fin
    ctx.close(); nav.close()

QUARTIERS = ['San Polo', 'Santa Croce', 'Dorsoduro', 'Cannaregio', 'San Marco', 'Castello']
def doge(page, place): cle(page, 'ligne:doge').click(); jeton(page, place).click()

def j_rialto(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:5])
    a, b, c, d, e = TOUS[:5]
    nouvelle_partie(page, 'rialto', [a, b, c, d, e], JEU)
    assert choisi(page) == 'Venise' and noms_tuiles(page) == QUARTIERS and page.locator('.pf-virtuel').count() == 0
    rappel(page, 'joueur virtuel')
    # San Marco : des ponts à 5 et 4 et deux gondoles, 11 (l'exemple de la règle). Castello : 9.
    ecrire(page, 'cours:san-marco', 11); ecrire(page, 'cours:castello', 9)
    controle(page, 'Rialto, Venise', 390, 844, 'vc-rialto-venise')
    # Camille : 20 points sur la piste, 7 pièces et conseillers en réserve (4), 9 de bâtiments, troisième sur la piste du Doge.
    suivant(page); assert choisi(page) == a and noms_tuiles(page) == ['Piste', 'Réserve', 'Bâtiments', 'Doge'] + QUARTIERS and intertitres(page) == ['CONSEILLERS']
    taper(page, [20]); ecrire(page, 'ligne:reserve', 7); assert points(page, 'ligne:reserve') == '+4'
    ecrire(page, 'ligne:batiments', 9)
    cle(page, 'ligne:doge').click(); assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['1er', '2e', '3e', '4e', '5e'] and page.locator('.pave').count() == 0
    jeton(page, '3e').click(); assert nombre_de(page, 'ligne:doge') == '3e'
    controle(page, 'Rialto, piste du Doge', 390, 844, 'vc-rialto-doge')
    # Seule à San Marco pour l'instant : première, toute la somme.
    ecrire(page, 'parts:parts:san-marco', 4); assert points(page, 'parts:parts:san-marco') == '1er · 11' and regle(page, 'parts:parts:san-marco') == 'sur 11'
    ecrire(page, 'parts:parts:castello', 2); assert lus(page)[0] == 20 + 4 + 9 + 11 + 9
    # Un quartier sans somme : la place est connue, pas les points.
    ecrire(page, 'parts:parts:dorsoduro', 1); assert points(page, 'parts:parts:dorsoduro') == '?'
    page.keyboard.press('Backspace'); assert nombre_de(page, 'parts:parts:dorsoduro') == '·'
    # Hugo : 30 points, 3 conseillers à San Marco, 2 à Castello comme Camille ; pas encore de place sur la piste du Doge.
    onglet(page, b); taper(page, [30]); ecrire(page, 'parts:parts:san-marco', 3); ecrire(page, 'parts:parts:castello', 2)
    assert points(page, 'parts:parts:san-marco') == '2e · 5' and points(page, 'parts:parts:castello') == '2e · 4', 'Camille a déjà sa place sur la piste : elle passe devant'
    # Premier sur la piste du Doge, il passe devant Camille à Castello.
    cle(page, 'ligne:doge').click(); assert 'chez Camille' in jeton(page, '3e').inner_text()
    jeton(page, '1er').click(); assert points(page, 'parts:parts:castello') == '1er · 9'
    onglet(page, c); taper(page, [25]); ecrire(page, 'parts:parts:san-marco', 2); ecrire(page, 'parts:parts:castello', 5); doge(page, '2e')
    onglet(page, d); taper(page, [40]); ecrire(page, 'parts:parts:san-marco', 1); doge(page, '4e')
    assert points(page, 'parts:parts:san-marco') == '4e · 1'
    onglet(page, e); taper(page, [46])
    assert lus(page) == [46, 39, 36, 41, 46], lus(page)
    onglet(page, a); assert points(page, 'parts:parts:castello') == '3e · 2' and points(page, 'parts:parts:san-marco') == '1er · 11'
    controle(page, 'Rialto, Camille', 390, 844, 'vc-rialto-camille')
    # Lou n'a pas sa place sur la piste du Doge : l'app y mène.
    terminer(page); message(page, 'Il manque la place d’un joueur sur la piste du Doge'); assert choisi(page) == e and active(page) == 'ligne:doge'
    # Elle prend la place d'Hugo, puis la lui rend.
    calme(page); jeton(page, '1er').click(); message(page, 'Repris à Hugo'); calme(page)
    onglet(page, b); assert nombre_de(page, 'ligne:doge') == '·'; cle(page, 'ligne:doge').click(); jeton(page, '1er').click(); message(page, 'Repris à Lou')
    onglet(page, e); doge(page, '5e')
    assert lus(page) == [46, 39, 36, 41, 46], lus(page)
    reprendre(page, 'rialto', JEU)
    assert lus(page) == [46, 39, 36, 41, 46] and page.locator('.pf-table .pf-compte').inner_text() == '2/6'
    insets(page); page.wait_for_timeout(200)
    onglet(page, b); controle(page, 'Rialto, iPhone', 390, 844, 'vc-rialto-iphone')
    sans_defilement(page, '.pf-defile')
    # Camille et Lou à 46 : Camille est plus haut sur la piste du Doge.
    calme(page); terminer(page); fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['module'] == 'rialto' and fin['scores'] == {'p1': 46, 'p2': 39, 'p3': 36, 'p4': 41, 'p5': 46}, fin
    assert fin['vainqueurs'] == ['p1'] and fin['rangs'] == {'p1': 1, 'p5': 2, 'p4': 3, 'p2': 4, 'p3': 5}, fin
    print('Rialto :', fin['scores'], 'vainqueur', fin['vainqueurs'])
    fin_puis_detail(page, '.detail-pf')
    fiche = page.locator('.detail-pf .lc-fiche').first.inner_text()
    assert 'San Marco × 4 · 1er sur 11' in fiche and 'Castello × 2 · 3e sur 9' in fiche and 'Doge : 3e sur la piste' in fiche and 'Réserve × 7' in fiche, fiche
    cap(page, 'vc-rialto-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.get_by_role('button', name='Fermer').click()
    # À deux : le joueur virtuel a son onglet. Il est premier à Dorsoduro et sur la piste du Doge, et ne marque rien.
    nouvelle_partie(page, 'rialto', [a, b], JEU)
    assert page.locator('.lc-onglet').count() == 4 and page.locator('.pf-virtuel .ell').inner_text() == 'Virtuel'
    ecrire(page, 'cours:dorsoduro', 12)
    onglet(page, a); taper(page, [10]); ecrire(page, 'parts:parts:dorsoduro', 2)
    cle(page, 'ligne:doge').click(); assert page.locator('.pf-jeton .pf-jeton-nom').all_inner_texts() == ['1er', '2e', '3e']; jeton(page, '3e').click()
    onglet(page, b); taper(page, [13]); ecrire(page, 'parts:parts:dorsoduro', 1); doge(page, '2e')
    assert lus(page) == [22, 19]
    suivant(page); assert choisi(page) == 'Virtuel' and noms_tuiles(page) == ['Doge'] + QUARTIERS
    assert page.locator('.ld-consigne').inner_text().replace('\n', ' ') == 'Joueur virtuel Piste du Doge : sa place'
    jeton(page, '1er').click(); ecrire(page, 'parts:parts:dorsoduro', 3)
    assert points(page, 'parts:parts:dorsoduro') == '1er' and page.locator('.pf-virtuel .pf-compte').inner_text() == '1er' and lus(page) == [16, 16]
    assert page.locator('.ld-consigne').inner_text().replace('\n', ' ') == 'Joueur virtuel Il ne marque rien'
    controle(page, 'Rialto, joueur virtuel', 390, 844, 'vc-rialto-virtuel')
    onglet(page, a); assert points(page, 'parts:parts:dorsoduro') == '2e · 6'
    # 16 partout : Hugo est plus haut que Camille sur la piste du Doge.
    terminer(page); fete_puis_fin(page, 'navire')
    fin = scores_fin(page)
    assert fin['scores'] == {'p1': 16, 'p2': 16} and fin['vainqueurs'] == ['p2'], fin
    fin_puis_detail(page, '.detail-pf')
    assert 'Joueur virtuel : 1er sur la piste, Dorsoduro × 3.' in page.locator('.detail-pf').inner_text()
    cap(page, 'vc-rialto-detail-virtuel')
    ctx.close(); nav.close()

def petits(p):
    # Petits écrans : Dogs of War à cinq et Les Basses Terres à 320 × 568, Merchants Cove à 375 × 667.
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:5])
    nouvelle_partie(page, 'dogs of war', TOUS[:5], JEU)
    assert page.locator('.lc-onglet').count() == 6
    ecrire(page, 'cours:harlow', 7); ecrire(page, 'cours:tornborn', -1)
    controle(page, 'Dogs of War, petit écran, maisons', 320, 568, 'vc-petit-dogs-maisons', mini=40)
    sans_defilement(page, '.pf-defile')
    onglet(page, 'Lou'); taper(page, [104]); ecrire(page, 'ligne:pieces', 11); ecrire(page, 'parts:parts:harlow', 12); ecrire(page, 'parts:parts:tornborn', 12)
    cle(page, 'ligne:soutien').click(); jeton(page, 'Tornborn').click()
    assert lus(page)[4] == 104 + 5 + 84 - 12 - 2
    controle(page, 'Dogs of War, petit écran, soutien', 320, 568, 'vc-petit-dogs-soutien', mini=40)
    cle(page, 'parts:parts:tornborn').click()
    controle(page, 'Dogs of War, petit écran, jetons', 320, 568, 'vc-petit-dogs-jetons', mini=40)
    abandonner(page)
    nouvelle_partie(page, 'basses terres', TOUS[:4], JEU)
    ecrire(page, 'cours:digue', 2); ecrire(page, 'cours:mouton', 5)
    suivant(page); taper(page, [12]); ecrire(page, 'ligne:blasons', 104); ecrire(page, 'ligne:ressources', 9); ecrire(page, 'parts:parts:digue', 31); ecrire(page, 'parts:parts:mouton', 24); ecrire(page, 'parts:breches:mouton', 3)
    assert lus(page)[0] == 12 + 104 + 4 + 62 + 120 - 15
    controle(page, 'Les Basses Terres, petit écran', 320, 568, 'vc-petit-terres', mini=40)
    abandonner(page)
    nouvelle_partie(page, 'reef encounter', TOUS[:4], JEU)
    for t, n in (('gris', 2), ('orange', 2), ('rose', 3), ('blanc', 3), ('jaune', 5)): ecrire(page, f'cours:{t}', n)
    suivant(page); ecrire(page, 'parts:parts:jaune', 14); ecrire(page, 'parts:parts:blanc', 11)
    assert lus(page)[0] == 70 + 33
    controle(page, 'Reef Encounter, petit écran', 320, 568, 'vc-petit-reef', mini=40)
    abandonner(page)
    nouvelle_partie(page, 'botswana', TOUS[:5], JEU)
    for t, n in (('girafe', 5), ('hippopotame', 4), ('elephant', 3), ('suricate', 2), ('lion', 1)): ecrire(page, f'cours:{t}', n)
    controle(page, 'Botswana, petit écran, cartes', 320, 568, 'vc-petit-botswana-cartes', mini=40)
    sans_defilement(page, '.pf-defile')
    onglet(page, 'Lou'); ecrire(page, 'parts:parts:girafe', 5); ecrire(page, 'parts:parts:hippopotame', 5)
    assert lus(page)[4] == 45
    controle(page, 'Botswana, petit écran, figurines', 320, 568, 'vc-petit-botswana', mini=40)
    abandonner(page)
    nouvelle_partie(page, 'rialto', TOUS[:5], JEU)
    for i, q in enumerate(('san-polo', 'santa-croce', 'dorsoduro', 'cannaregio', 'san-marco', 'castello')): ecrire(page, f'cours:{q}', 14 + i)
    controle(page, 'Rialto, petit écran, Venise', 320, 568, 'vc-petit-rialto-venise', mini=40)
    onglet(page, 'Lou'); taper(page, [102]); ecrire(page, 'ligne:reserve', 13); ecrire(page, 'ligne:batiments', 24); doge(page, '5e')
    controle(page, 'Rialto, petit écran, Doge', 320, 568, 'vc-petit-rialto-doge', mini=40)
    ecrire(page, 'parts:parts:santa-croce', 11); ecrire(page, 'parts:parts:castello', 12)
    assert lus(page)[4] == 102 + 7 + 24 + 15 + 19
    controle(page, 'Rialto, petit écran, quartiers', 320, 568, 'vc-petit-rialto', mini=40)
    ctx.close(); nav.close()
    nav, ctx, page = lancer(p, 375, 667)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, 'merchants cove', TOUS[:4], JEU)
    for t, n in (('guerriers', 12), ('bardes', 7), ('mages', 9), ('nobles', 10), ('repaire', 8)): ecrire(page, f'cours:{t}', n)
    suivant(page); taper(page, [164]); ecrire(page, 'parts:parts:guerriers', 4); ecrire(page, 'parts:parts:nobles', 3); ecrire(page, 'parts:parts:repaire', 5)
    assert lus(page)[0] == 164 + 48 + 30 - 40
    controle(page, 'Merchants Cove, iPhone SE', 375, 667, 'vc-petit-cove', mini=40)
    ctx.close(); nav.close()

def principal():
    parcours = {'dogs': dogs, 'reef': reef, 'arkadia': j_arkadia, 'cove': cove, 'terres': terres, 'botswana': j_botswana, 'rialto': j_rialto, 'petits': petits}
    voulus = sys.argv[1:] or list(parcours)
    with sync_playwright() as p:
        for nom in voulus:
            parcours[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Valeurs communes : tout est passé, console sans erreur.')

principal()
