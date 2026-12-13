# Vérification des finitions de l'étape 8, jouée par Claude dans un navigateur à la taille d'un iPhone :
# geste « retour » (glisser du bord gauche), fête arrêtée quand on ouvre le détail, numéro de manche lisible
# dans une police de titre, onglets de Château Combo à cinq joueurs, valeurs vides écrites sans tiret long.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys, pathlib, importlib.util
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

_spec = importlib.util.spec_from_file_location('lot_e', pathlib.Path(__file__).with_name('lot-e.py'))
e = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(e)
lancer, cap, joueurs, ouvrir_jeu, table, nouvelle_partie, message, bouton, accueil, erreurs = e.lancer, e.cap, e.joueurs, e.ouvrir_jeu, e.table, e.nouvelle_partie, e.message, e.bouton, e.accueil, e.erreurs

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

JEUX = {'geste': geste_retour, 'defauts': petits_defauts}

if __name__ == '__main__':
    choix = sys.argv[1:] or list(JEUX)
    with sync_playwright() as p:
        for nom in choix: JEUX[nom](p); print('fait :', nom)
    print('ERREURS:', erreurs if erreurs else 'aucune')
    assert not erreurs
