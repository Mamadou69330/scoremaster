# Vérification des finitions de l'étape 8, jouée par Claude dans un navigateur à la taille d'un iPhone :
# geste « retour » (glisser du bord gauche), fête arrêtée quand on ouvre le détail, numéro de manche lisible
# dans une police de titre, onglets de Château Combo à cinq joueurs, valeurs vides écrites sans tiret long ;
# marqueur à bascule de Twilight Struggle et de Rajas of the Ganges (arguments : twilight, rajas) ;
# photo cadrée à la main, d'un joueur et d'une boîte de jeu (argument : photo).
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys, pathlib, importlib.util
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

_spec = importlib.util.spec_from_file_location('lot_e', pathlib.Path(__file__).with_name('lot-e.py'))
e = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(e)
lancer, cap, joueurs, ouvrir_jeu, table, nouvelle_partie, message, bouton, accueil, erreurs = e.lancer, e.cap, e.joueurs, e.ouvrir_jeu, e.table, e.nouvelle_partie, e.message, e.bouton, e.accueil, e.erreurs
taper, tient, insets, fete_puis_fin, scores_fin, recharger, confirmer = e.taper, e.tient, e.insets, e.fete_puis_fin, e.scores_fin, e.recharger, e.confirmer

GLISSER = """async ([x0, y0, x1, y1, lacher]) => {
  const cible = document.elementFromPoint(Math.max(1, x0), y0) ?? document.body;
  const toucher = (x, y) => new Touch({ identifier: 1, target: cible, clientX: x, clientY: y });
  const envoyer = (type, x, y, fin = false) => cible.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: fin ? [] : [toucher(x, y)], targetTouches: fin ? [] : [toucher(x, y)], changedTouches: [toucher(x, y)] }));
  envoyer('touchstart', x0, y0);
  for (let i = 1; i <= 8; i++) { envoyer('touchmove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await new Promise((r) => setTimeout(r, 12)); }
  const temoin = document.querySelector('.geste-retour');
  const etat = { suivi: temoin.classList.contains('suivi'), pret: temoin.classList.contains('pret') };
  if (lacher) envoyer('touchend', x1, y1, true);
  return etat;
}"""

def glisser(page, x0, y0, x1, y1, lacher=True): return page.evaluate(GLISSER, [x0, y0, x1, y1, lacher])
def temoin(page): return page.locator('.geste-retour').evaluate("e => ({ suivi: e.classList.contains('suivi'), pret: e.classList.contains('pret'), opacite: getComputedStyle(e).opacity })")

def geste_retour(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Hugo'])
    # Sur l'accueil : rien à quitter, le geste ne fait rien.
    assert glisser(page, 4, 400, 200, 404) == {'suivi': False, 'pret': False}
    # Sur la page d'un jeu : le témoin sort du bord, se remplit passé le seuil, et lâcher revient à l'accueil.
    ouvrir_jeu(page, 'skyjo'); bouton(page, 'Nouvelle partie').wait_for()
    assert glisser(page, 4, 400, 50, 402, lacher=False) == {'suivi': True, 'pret': False}
    cap(page, 'fin-01-geste-en-cours')
    page.evaluate("document.dispatchEvent(new TouchEvent('touchcancel', { bubbles: true }))")
    assert temoin(page)['suivi'] is False and bouton(page, 'Nouvelle partie').count() == 1, 'un geste interrompu ne fait rien'
    assert glisser(page, 4, 400, 30, 520) == {'suivi': False, 'pret': False}, 'le doigt qui défile n’est pas un retour'
    assert glisser(page, 120, 400, 320, 402) == {'suivi': False, 'pret': False}, 'parti du milieu de l’écran : pas un retour'
    assert bouton(page, 'Nouvelle partie').count() == 1
    assert glisser(page, 4, 400, 140, 406) == {'suivi': True, 'pret': True}
    page.wait_for_selector('.tuile'); page.wait_for_timeout(250)
    assert bouton(page, 'Nouvelle partie').count() == 0 and temoin(page)['opacite'] == '0'
    # Dans une partie : le geste quitte l'écran de comptage, la partie reste en cours.
    nouvelle_partie(page, 'skyjo', ['Camille', 'Hugo'], '.jeu-skyjo')
    for touche in '12': page.keyboard.press(touche)
    # Une feuille ouverte (le menu du jeu) : le geste ne fait rien.
    bouton(page, 'Menu du jeu').click(); page.wait_for_selector('.voile')
    assert glisser(page, 4, 300, 200, 300) == {'suivi': False, 'pret': False} and page.locator('.jeu-skyjo').count() == 1
    page.keyboard.press('Escape'); page.wait_for_selector('.voile', state='detached')
    assert glisser(page, 4, 300, 200, 300)['pret'] is True
    bouton(page, 'Reprendre la partie').wait_for()
    assert page.locator('.jeu-skyjo').count() == 0
    bouton(page, 'Reprendre la partie').click(); page.wait_for_selector('.jeu-skyjo')
    assert page.locator('.carte-score').first.inner_text().strip() == '12', 'la saisie est gardée'
    # Une zone qu'on glisse au doigt garde ses gestes : la bande des plis du Renard des Bois.
    bouton(page, 'Menu du jeu').click(); bouton(page, 'Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click(); message(page, 'Partie abandonnée')
    accueil(page)
    nouvelle_partie(page, 'renard des bois', ['Camille', 'Hugo'], '.jeu-renard')
    bande = page.locator('.rb-bande').bounding_box()
    page.evaluate("document.querySelector('.rb-bande').style.marginLeft = '-' + document.querySelector('.rb-bande').getBoundingClientRect().left + 'px'")
    assert glisser(page, 4, bande['y'] + bande['height'] / 2, 200, bande['y'] + bande['height'] / 2) == {'suivi': False, 'pret': False}
    assert page.locator('.jeu-renard').count() == 1
    nav.close()

def petits_defauts(p):
    nav, ctx, page = lancer(p)
    cinq = ['Camille', 'Hugo', 'Inès', 'Yanis', 'Maximilien']
    joueurs(page, cinq)
    # Numéro de manche d'une fiche à police médiévale : écrit dans la police commune (« Manche 1 », pas « Manche I »).
    nouvelle_partie(page, 'alhambra', cinq[:2], '.sous-titre-jeu')
    assert page.locator('.titre-jeu').inner_text() == 'Manche 1'
    polices = page.evaluate("[getComputedStyle(document.querySelector('.titre-jeu')).fontFamily, getComputedStyle(document.querySelector('.titre-jeu .num')).fontFamily]")
    assert 'Almendra' in polices[0] and 'Almendra' not in polices[1], polices
    cap(page, 'fin-02-manche-almendra')
    # Fin de partie : ouvrir le détail pendant la fête l'arrête.
    for manche in range(3):
        for touche in ['1', '2', 'Enter', '8', 'Enter']: page.keyboard.press(touche)
        page.wait_for_timeout(150)
        page.locator('.bouton-plein.grand').click(); page.wait_for_timeout(200)
    page.wait_for_selector('.ecran-fin'); page.wait_for_selector('.fete')
    bouton(page, 'Voir le détail').click(); page.wait_for_timeout(150)
    assert page.locator('.fete').count() == 0, 'la fête ne doit pas finir par-dessus le détail'
    accueil(page)
    # Château Combo à cinq : les onglets gardent le nom entier ; à quatre, le rang et le nom.
    nouvelle_partie(page, 'chateau combo', cinq, '.jeu-chateau')
    bas = page.evaluate("[...document.querySelectorAll('.onglet-cc .bas')].map((e) => [e.textContent, e.scrollWidth <= e.clientWidth])")
    assert [b[0] for b in bas] == cinq and all(b[1] for b in bas[:4]), bas  # un prénom de dix lettres reste coupé par des points de suspension
    assert page.locator('.onglet-cc').first.get_attribute('aria-label') == 'Camille, 1er, 0 points'
    cap(page, 'fin-03-chateau-cinq')
    bouton(page, 'Menu du jeu').click(); bouton(page, 'Abandonner la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Abandonner').click(); message(page, 'Partie abandonnée')
    accueil(page)
    nouvelle_partie(page, 'chateau combo', cinq[:4], '.jeu-chateau')
    assert page.locator('.onglet-cc .bas').first.inner_text() == '1er · Camille'
    # Aucun tiret long à l'écran : valeurs vides de Château Combo et de Skyjo.
    longs = page.evaluate("/[\\u2014\\u2013]/.test(document.body.innerText)")
    assert longs is False
    nav.close()

def pion(page):
    return page.evaluate("(() => { const v = document.querySelector('.ts-valeur'); return { valeur: v.textContent, sens: document.querySelector('.ts-sens').textContent, gauche: parseFloat(document.querySelector('.ts-pion').style.left) }; })()")

def coups(page):
    return page.locator('.ts-coup').all_inner_texts()

def jouer_ts(page, n, camp):
    taper(page, n); assert page.locator('.ts-saisie').inner_text() == str(n)
    page.locator(f'.ts-pour-{camp}').click(); page.wait_for_timeout(120)

def twilight(p):
    nav, ctx, page = lancer(p)
    joueurs(page, ['Camille', 'Hugo', 'Inès'])
    # Trois joueurs : refusé.
    ouvrir_jeu(page, 'twilight struggle'); bouton(page, 'Nouvelle partie').click(); page.wait_for_selector('.lancement')
    table(page, ['Camille', 'Hugo', 'Inès']); bouton(page, 'Commencer la partie').click(); message(page, 'Twilight Struggle se joue à 2 joueurs.')
    accueil(page)
    nouvelle_partie(page, 'twilight struggle', ['Camille', 'Hugo'], '.jeu-twilight')
    assert page.locator('.ts-camp-usa .ts-nom').inner_text() == 'Camille' and page.locator('.ts-camp-urss .ts-nom').inner_text() == 'Hugo'
    assert pion(page) == {'valeur': '0', 'sens': 'Égalité', 'gauche': 50}
    assert page.locator('.lb-annuler').get_attribute('class').find('en-attente') >= 0, 'rien à annuler au départ'
    # Sans nombre tapé, un camp ne marque rien.
    page.locator('.ts-pour-usa').click(); message(page, 'Tape d’abord le nombre de points')
    jouer_ts(page, 3, 'urss')
    assert pion(page) == {'valeur': '3', 'sens': 'vers l’URSS', 'gauche': 50 + 3 * 2.5}, pion(page)
    assert page.locator('.ts-saisie').inner_text() == '', 'la saisie se vide après le coup'
    jouer_ts(page, 5, 'usa')
    assert pion(page) == {'valeur': '2', 'sens': 'vers les USA', 'gauche': 50 - 2 * 2.5}
    assert coups(page) == ['URSS +3', 'USA +5'], coups(page)
    cap(page, 'fin-10-twilight')
    # Échanger les camps : les noms changent de côté, le marqueur reste.
    bouton(page, 'Échanger les camps').click(); message(page, 'Hugo tient maintenant les USA')
    assert page.locator('.ts-camp-usa .ts-nom').inner_text() == 'Hugo' and pion(page)['valeur'] == '2'
    bouton(page, 'Échanger les camps').click()
    assert page.locator('.ts-camp-usa .ts-nom').inner_text() == 'Camille'
    # Annuler retire le dernier coup, même après un rechargement.
    page.locator('.lb-annuler').click(); page.wait_for_timeout(120)
    assert pion(page)['valeur'] == '3' and coups(page) == ['URSS +3']
    recharger(page, 'twilight struggle', '.jeu-twilight')
    assert pion(page) == {'valeur': '3', 'sens': 'vers l’URSS', 'gauche': 57.5} and coups(page) == ['URSS +3']
    assert page.locator('.ts-camp-usa .ts-nom').inner_text() == 'Camille'
    # Fin : la feuille propose le marqueur, l'Europe et le DEFCON ; « Annuler » la referme sans rien changer.
    bouton(page, 'Terminer la partie').click(); page.wait_for_selector('.feuille')
    actions = page.locator('.feuille .action .texte').all_inner_texts()
    assert len(actions) == 5 and 'Hugo gagne' in actions[0], actions
    cap(page, 'fin-11-twilight-fin')
    page.locator('.feuille').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.voile', state='detached')
    assert page.locator('.jeu-twilight').count() == 1
    # Le DEFCON 1 tombé du fait de l'URSS : Camille (USA) gagne, malgré le marqueur.
    bouton(page, 'Terminer la partie').click()
    page.locator('.feuille .action', has_text='DEFCON 1 par l’URSS').click()
    fete_puis_fin(page, 'artifice')
    r = scores_fin(page)
    assert r['scores'] == {'p1': -3, 'p2': 3} and r['vainqueurs'] == ['p1'] and r['detail']['fin'] == {'type': 'defcon', 'camp': 'urss'}, r
    assert page.locator('.fin-tete h1').inner_text() == 'Camille gagne'
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-ts')
    texte = page.locator('.detail-ts').inner_text()
    assert 'DEFCON' in texte and 'Camille' in texte and 'URSS +3' in texte, texte
    cap(page, 'fin-12-twilight-detail')
    # Correction : fin au marqueur, c'est Hugo (URSS) qui gagne.
    page.locator('.entete-jeu .bouton-icone').first.click(); page.wait_for_selector('.ecran-fin')
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-twilight')
    bouton(page, 'Enregistrer la correction').click()
    page.locator('.feuille .action', has_text='Fin au marqueur').click(); message(page, 'Correction enregistrée')
    r = scores_fin(page)
    assert r['vainqueurs'] == ['p2'] and r['detail']['fin'] == {'type': 'marqueur'}, r
    accueil(page)
    # Vingt points : victoire immédiate, plus aucun coup, « Terminer » sans feuille.
    nouvelle_partie(page, 'twilight struggle', ['Camille', 'Hugo'], '.jeu-twilight')
    jouer_ts(page, 15, 'usa'); jouer_ts(page, 9, 'usa'); message(page, '20 points : les USA gagnent')
    assert pion(page) == {'valeur': '20', 'sens': 'vers les USA', 'gauche': 0}
    assert 'en-attente' not in page.locator('.barre-action .bouton-plein').get_attribute('class')
    jouer_ts(page, 1, 'urss'); message(page, 'La partie est finie')
    assert coups(page) == ['USA +15', 'USA +9']
    bouton(page, 'Terminer la partie').click()
    fete_puis_fin(page, 'artifice')
    assert scores_fin(page)['scores'] == {'p1': 20, 'p2': -20}
    accueil(page)
    # Petit écran avec encoche : tout tient, rien ne déborde, aucun tiret long.
    nav.close()
    nav, ctx, page = lancer(p, 320, 568)
    insets(page)
    joueurs(page, ['Camille', 'Maximilien'])
    nouvelle_partie(page, 'twilight struggle', ['Camille', 'Maximilien'], '.jeu-twilight')
    for n, camp in [(2, 'urss'), (4, 'usa'), (1, 'urss'), (3, 'urss'), (6, 'usa'), (2, 'usa'), (7, 'urss')]: jouer_ts(page, n, camp)
    tient(page, 320, 568, ['.ts-piste', '.ts-pour-usa', '.ts-pour-urss', '.pave', '.barre-action'])
    assert page.evaluate("/[\\u2014\\u2013]/.test(document.body.innerText)") is False
    cap(page, 'fin-13-twilight-petit')
    nav.close()

def ligne_rj(page, nom):
    return page.locator('.rj-ligne', has_text=nom)

def saisir_rj(page, nom, croise, ecart):
    ligne_rj(page, nom).click()
    bouton(page, 'Croisés' if croise else 'Pas encore croisés').click()
    taper(page, ecart)

def rajas(p):
    nav, ctx, page = lancer(p)
    noms = ['Camille', 'Hugo', 'Inès']
    joueurs(page, noms + ['Yanis', 'Lou'])
    nouvelle_partie(page, 'rajas', noms, '.jeu-rajas')
    assert page.locator('.rj-ligne').count() == 3
    assert ligne_rj(page, 'Camille').get_attribute('aria-pressed') == 'true', 'le premier joueur est choisi'
    # Sans dire « croisés » ou non, les chiffres ne s'écrivent pas.
    taper(page, 4); message(page, 'Dis d’abord si les marqueurs de Camille se sont croisés')
    bouton(page, 'Croisés').click(); taper(page, 2)
    assert page.locator('.rj-saisie').inner_text() == '2'
    assert 'Croisés de 2' in ligne_rj(page, 'Camille').inner_text()
    bouton(page, 'Suivant').click()
    assert ligne_rj(page, 'Hugo').get_attribute('aria-pressed') == 'true'
    bouton(page, 'Pas encore croisés').click(); taper(page, 5)
    assert 'À 5 de se croiser' in ligne_rj(page, 'Hugo').inner_text()
    # Il manque Inès : on ne termine pas, et Inès est choisie.
    bouton(page, 'Terminer la partie').click(); message(page, 'Il manque l’écart d’Inès.')
    assert ligne_rj(page, 'Inès').get_attribute('aria-pressed') == 'true'
    bouton(page, 'Croisés').click(); taper(page, 4)
    cap(page, 'fin-14-rajas')
    recharger(page, 'rajas', '.jeu-rajas')
    assert 'Croisés de 4' in ligne_rj(page, 'Inès').inner_text() and 'À 5 de se croiser' in ligne_rj(page, 'Hugo').inner_text()
    bouton(page, 'Terminer la partie').click()
    fete_puis_fin(page, 'liesse')
    r = scores_fin(page)
    assert r['scores'] == {'p1': 2, 'p2': -5, 'p3': 4} and r['vainqueurs'] == ['p3'] and r['rangs'] == {'p3': 1, 'p1': 2, 'p2': 3}, r
    # Correction : Camille à 4 aussi, égalité en tête ; l'app demande qui a croisé le premier.
    bouton(page, 'Corriger').click(); page.wait_for_selector('.jeu-rajas')
    ligne_rj(page, 'Camille').click()
    for _ in range(3): page.keyboard.press('Backspace')
    taper(page, 4)
    bouton(page, 'Enregistrer la correction').click(); page.wait_for_selector('.feuille')
    assert page.locator('.feuille h2').inner_text() == 'Qui a croisé en premier ?'
    cap(page, 'fin-15-rajas-premier')
    page.locator('.feuille .action', has_text='Camille').click(); message(page, 'Correction enregistrée')
    r = scores_fin(page)
    assert r['vainqueurs'] == ['p1'] and r['detail']['premier'] == 'p1' and r['rangs'] == {'p1': 1, 'p3': 2, 'p2': 3}, r
    bouton(page, 'Voir le détail').click(); page.wait_for_selector('.detail-rj')
    texte = page.locator('.detail-rj').inner_text()
    assert 'Camille a croisé en premier' in texte and 'Pas encore croisés' in texte, texte
    accueil(page)
    # Pas encore croisés à 0 : refusé. Personne n'a croisé : on demande avant de terminer.
    nouvelle_partie(page, 'rajas', ['Camille', 'Hugo'], '.jeu-rajas')
    bouton(page, 'Pas encore croisés').click(); taper(page, 0)
    bouton(page, 'Suivant').click(); bouton(page, 'Pas encore croisés').click(); taper(page, 3)
    bouton(page, 'Terminer la partie').click(); message(page, 'Marqueurs de Camille pas encore croisés : l’écart est d’au moins 1.')
    ligne_rj(page, 'Camille').click(); page.keyboard.press('Backspace'); taper(page, 1)
    bouton(page, 'Terminer la partie').click(); page.wait_for_selector('.fenetre')
    assert 'avant la fin' in page.locator('.fenetre h2').inner_text()
    confirmer(page, 'Annuler')
    assert page.locator('.jeu-rajas').count() == 1
    nav.close()
    # Petit écran, quatre joueurs, encoche simulée : tout tient.
    nav, ctx, page = lancer(p, 320, 568)
    insets(page)
    quatre = ['Camille', 'Maximilien', 'Inès', 'Hugo']
    joueurs(page, quatre)
    nouvelle_partie(page, 'rajas', quatre, '.jeu-rajas')
    for i, nom in enumerate(quatre): saisir_rj(page, nom, i % 2 == 0, 3 + i)
    tient(page, 320, 568, ['.rj-choix', '.pave', '.barre-action'])
    assert page.evaluate("/[\\u2014\\u2013]/.test(document.body.innerText)") is False
    cap(page, 'fin-16-rajas-petit')
    nav.close()

BANDES = '/home/claude/verif/bandes.png'

def bandes():
    """Une photo en largeur, 600 x 300, en trois bandes : rouge, verte, bleue (le centre est vert)."""
    from PIL import Image
    image = Image.new('RGB', (600, 300))
    for x in range(600):
        for y in range(300): image.putpixel((x, y), [(220, 30, 30), (30, 170, 60), (30, 60, 220)][x // 200])
    image.save(BANDES)

CENTRE = """async (url) => {
  const img = new Image(); img.src = url; await img.decode();
  const t = document.createElement('canvas'); t.width = img.width; t.height = img.height;
  const c = t.getContext('2d'); c.drawImage(img, 0, 0);
  const [r, v, b] = c.getImageData(img.width >> 1, img.height >> 1, 1, 1).data;
  return { cote: img.width, teinte: r > v && r > b ? 'rouge' : v > r && v > b ? 'vert' : 'bleu' };
}"""

def photo_de(page, nom):
    url = page.evaluate(f"import('./js/contexte.js').then((m) => m.app.depot.joueurs().find((j) => j.nom === '{nom}')?.photo ?? null)")
    return page.evaluate(CENTRE, url) if url else None

def choisir_photo(page, libelle='Choisir une photo'):
    with page.expect_file_chooser() as choix: bouton(page, libelle, exact=False).first.click()
    choix.value.set_files(BANDES)
    page.wait_for_selector('.cadrage .cadrage-toile')

def glisser_souris(page, dx, dy):
    b = page.locator('.cadrage-toile').bounding_box()
    x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
    page.mouse.move(x, y); page.mouse.down()
    for i in range(1, 11): page.mouse.move(x + dx * i / 10, y + dy * i / 10)
    page.mouse.up()

def nouveau_joueur(page, nom):
    bouton(page, 'Nouveau joueur', exact=False).first.click(); page.fill('#nom-joueur', nom)

def creer(page):
    bouton(page, 'Créer le joueur').click(); page.wait_for_selector('.voile', state='detached')

PINCER = """async ([dx]) => {
  const t = document.querySelector('.cadrage-toile'); const r = t.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const ev = (type, id, x, y) => t.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  ev('pointerdown', 1, cx - 20, cy); ev('pointerdown', 2, cx + 20, cy);
  for (let i = 1; i <= 8; i++) { ev('pointermove', 2, cx + 20 + dx * i / 8, cy); await new Promise((f) => setTimeout(f, 10)); }
  ev('pointerup', 2, cx + 20 + dx, cy); ev('pointerup', 1, cx - 20, cy);
  return document.querySelector('.cadrage-reglette').value;
}"""

def photo(p):
    bandes()
    nav, ctx, page = lancer(p)
    page.click('.onglets [data-onglet="joueurs"]')
    # Sans toucher au cadrage : le carré du centre, comme avant.
    nouveau_joueur(page, 'Camille'); choisir_photo(page)
    assert page.locator('.cadrage .fenetre h2').inner_text() == 'Cadrer la photo'
    assert page.locator('.cadrage-reglette').input_value() == '1'
    cap(page, 'fin-20-cadrage')
    # Le geste « retour » se tait par-dessus la fenêtre.
    assert glisser(page, 4, 400, 200, 402) == {'suivi': False, 'pret': False}
    bouton(page, 'Utiliser la photo').click(); page.wait_for_selector('.cadrage', state='detached')
    assert page.locator('.profil-edition .apercu img').count() == 1
    creer(page)
    assert photo_de(page, 'Camille') == {'cote': 256, 'teinte': 'vert'}
    # Glisser la photo vers la gauche jusqu'au bout : on garde sa partie droite, bleue.
    nouveau_joueur(page, 'Hugo'); choisir_photo(page)
    glisser_souris(page, -300, 0)
    bouton(page, 'Utiliser la photo').click(); creer(page)
    assert photo_de(page, 'Hugo')['teinte'] == 'bleu'
    # Zoomer à fond à la réglette, puis glisser vers la droite : un coin de la bande rouge.
    nouveau_joueur(page, 'Inès'); choisir_photo(page)
    page.evaluate("(() => { const r = document.querySelector('.cadrage-reglette'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
    glisser_souris(page, 600, 0)
    bouton(page, 'Utiliser la photo').click(); creer(page)
    assert photo_de(page, 'Inès')['teinte'] == 'rouge'
    # Deux doigts qui s'écartent du double : zoom double.
    nouveau_joueur(page, 'Lou'); choisir_photo(page)
    assert page.evaluate(PINCER, [40]) == '2'
    # « Annuler » (et Échap) referment sans rien changer.
    page.locator('.cadrage').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.cadrage', state='detached')
    assert page.locator('.profil-edition .apercu img').count() == 0
    choisir_photo(page); page.keyboard.press('Escape'); page.wait_for_selector('.cadrage', state='detached')
    assert page.locator('.voile').count() == 1, 'la feuille du joueur reste ouverte'
    creer(page)
    assert photo_de(page, 'Lou') is None
    # L'image d'une boîte, depuis l'appui long sur une tuile : un carré, 360 points.
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'skyjo')
    page.locator('.tuile').first.click(button='right'); page.wait_for_selector('.voile')
    choisir_photo(page, 'Changer l’image')
    assert page.locator('.cadrage .fenetre h2').inner_text() == 'Cadrer l’image'
    glisser_souris(page, 300, 0)
    bouton(page, 'Utiliser la photo').click(); message(page, 'Image de Skyjo changée.')
    image = page.evaluate("import('./js/contexte.js').then((m) => m.app.depot.image('skyjo'))")
    assert page.evaluate(CENTRE, image) == {'cote': 360, 'teinte': 'rouge'}
    nav.close()
    # Petit écran : la fenêtre tient, la photo et les deux boutons sont entiers.
    nav, ctx, page = lancer(p, 320, 568)
    insets(page)
    page.click('.onglets [data-onglet="joueurs"]')
    nouveau_joueur(page, 'Maximilien'); choisir_photo(page)
    tient(page, 320, 568, ['.cadrage-toile', '.cadrage .fenetre-choix'])
    cap(page, 'fin-21-cadrage-petit')
    nav.close()

JEUX = {'geste': geste_retour, 'defauts': petits_defauts, 'twilight': twilight, 'rajas': rajas, 'photo': photo}

if __name__ == '__main__':
    choix = sys.argv[1:] or list(JEUX)
    with sync_playwright() as p:
        for nom in choix: JEUX[nom](p); print('fait :', nom)
    print('ERREURS:', erreurs if erreurs else 'aucune')
    assert not erreurs
