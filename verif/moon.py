# Welcome to the Moon (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone : les huit
# aventures au lancement, la zone de score de La Colonie à trois (produits, majorité, pénalités : 75, 53 et 30),
# reprise après rechargement, fin, détail avec l'aventure jouée, aventure reproposée à la partie suivante, Le Décollage
# départagé aux fusées finales, puis Le Dôme (quinze lignes) à six sur petit écran. Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright
# Les aides de verif/gabarits.py (lancer, cap, joueur, saisir, totaux, controle, fin, fermer, message), sans jouer son parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(ICI, 'gabarits.py'), encoding='utf-8').read().split('def principal')[0])

AVENTURES = ['Décollage', 'Voyage', 'Colonie', 'Mine', 'Dôme', 'Virus', 'Fuite', 'Affrontement']

def ouvrir(page):
    page.click('.onglets [data-onglet="jeux"]')
    page.fill('#recherche', 'welcome to the moon')
    page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    page.wait_for_selector('.option-jeu')

def aventure(page, n): page.locator('.option-jeu .segments button').nth(n - 1).click()
def choisie(page): return page.locator('.option-jeu .segments button[aria-pressed="true"] .fort').inner_text()
def commencer(page, noms=()):
    for nom in noms: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click()
    page.wait_for_selector('.jeu-gabarit')
def sous_titre(page): return page.locator('.sous-titre-jeu .titre-jeu').inner_text()
def libelles(page): return [t.replace('\n', ' ') for t in page.locator('.g-rangs .g-libelle').all_inner_texts()]
def options_tiennent(page, nom):
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      for (const b of document.querySelectorAll('.option-jeu .segments button')) {
        const r = b.getBoundingClientRect();
        if (r.height < 43.5) s.push('option trop basse : ' + b.textContent);
        for (const e of b.children) if (e.scrollWidth > e.clientWidth + 0.5 || e.getBoundingClientRect().right > r.right + 0.5) s.push('option qui déborde : ' + b.textContent);
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def principal():
    with sync_playwright() as p:
        nav, ctx, page = lancer(p)
        page.goto(URL); page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="joueurs"]')
        for n in ('Ana', 'Bilal', 'Chloé'): joueur(page, n)

        # --- Lancement : huit aventures, la première par défaut ---
        ouvrir(page)
        assert page.locator('.option-jeu .segments button small').all_inner_texts() == AVENTURES
        assert choisie(page) == '1'
        options_tiennent(page, 'options'); cap(page, 'moon-01-lancement')
        aventure(page, 3); assert choisie(page) == '3'
        commencer(page, ['Ana', 'Bilal', 'Chloé'])
        assert sous_titre(page) == '3 · La Colonie', sous_titre(page)
        noms = libelles(page)
        assert len(noms) == 14 and noms[0] == 'Mission A' and noms[3] == 'Plantes · valeur visible' and noms[4] == 'Plantes entourées · × valeur', noms
        assert noms[10] == 'Astronautes barrés · majorité' and noms[11] == 'Plannings (−)' and noms[13] == 'Erreurs barrées · départage', noms
        page.get_by_role('button', name='Terminer la partie').click(); message(page, '3 joueurs n’ont encore aucun point')
        # Ligne par ligne, chaque joueur : missions A, B, C ; valeur et nombre des plantes, de l'eau, des antennes ;
        # quartiers, astronautes, plannings, erreurs système, erreurs barrées.
        saisir(page, [10, 5, 5, 0, 0, 0, 0, 0, 0, 3, 2, 4, 6, 5, 2, 2, 3, 1, 4, 3, 6, 4, 1, 2, 3, 7, 2, 20, 5, 15, 4, 6, 0, 3, 0, 8, 0, 3, 0, 0, 1, 0])
        # Ana 10 + 18 + 8 + 12 + 20 + 10 - 3 ; Bilal 5 + 10 + 9 + 7 + 5 + 20 - 3 ; Chloé 5 + 8 + 6 + 4 + 15 - 8.
        assert totaux(page) == [75, 53, 30], totaux(page)
        page.wait_for_selector('.message', state='hidden', timeout=8000)
        controle(page, 'colonie'); cap(page, 'moon-03-colonie-haut')
        page.locator('.g-rangs').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'moon-02-colonie-bas')
        assert page.evaluate("(() => { const t = document.querySelector('.sous-titre-jeu .titre-jeu'); return t.getClientRects().length; })()") == 1, 'sous-titre sur deux lignes'

        # --- Reprise après rechargement ---
        page.wait_for_timeout(300); page.reload(); page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', 'welcome to the moon'); page.locator('.tuile').first.click()
        page.get_by_role('button', name='Reprendre la partie').click(); page.wait_for_selector('.jeu-gabarit')
        assert totaux(page) == [75, 53, 30] and sous_titre(page) == '3 · La Colonie'
        page.get_by_role('button', name='Terminer la partie').click()
        fin(page, 'Ana gagne')
        page.get_by_role('button', name='Voir le détail').click()
        assert page.locator('.g-titre-detail').inner_text() == 'Aventure 3 · La Colonie'
        assert page.locator('.g-detail .g-rangs .g-rang').count() == 14; cap(page, 'moon-04-detail')
        page.get_by_role('button', name='Retour', exact=True).click(); fermer(page)

        # --- Partie suivante : l'aventure jouée est reproposée ; Le Décollage, départagé aux fusées finales ---
        ouvrir(page)
        assert choisie(page) == '3', choisie(page)
        aventure(page, 1)
        # La dernière tablée est déjà cochée : on retire Chloé.
        page.locator('.puce-joueur', has_text='Chloé').click() if page.locator('.puce-joueur', has_text='Chloé').count() else None
        commencer(page)
        assert sous_titre(page) == '1 · Le Décollage'
        assert libelles(page) == ['Score visible de la fusée', 'Erreurs non barrées · ×5 (−)', 'Fusées finales barrées · départage'], libelles(page)
        nb = page.locator('.g-tete .g-joueur').count()
        valeurs = {2: [150, 150, 0, 0, 2, 5], 3: [150, 150, 95, 0, 0, 2, 2, 5, 0]}[nb]
        saisir(page, valeurs)
        assert totaux(page) == ([150, 150] if nb == 2 else [150, 150, 85]), totaux(page)
        cap(page, 'moon-05-decollage')
        page.get_by_role('button', name='Terminer la partie').click()
        fin(page, 'Bilal gagne'); cap(page, 'moon-06-fin')
        fermer(page)
        nav.close()

        # --- Petit écran, six joueurs, Le Dôme : quinze lignes ---
        nav, ctx, page = lancer(p, 320, 568)
        page.goto(URL); page.wait_for_selector('.tuile')
        page.click('.onglets [data-onglet="joueurs"]')
        SIX = ['Ana', 'Bilal', 'Chloé', 'Dimitri', 'Élise', 'Farid']
        for n in SIX: joueur(page, n)
        ouvrir(page); options_tiennent(page, 'options, petit écran'); cap(page, 'moon-07-lancement-petit')
        aventure(page, 5); commencer(page, SIX)
        assert sous_titre(page) == '5 · Le Dôme' and len(libelles(page)) == 15
        saisir(page, [9, 6, 4, 4, 10, 12])
        controle(page, 'dôme, petit écran'); cap(page, 'moon-08-dome-petit')
        page.locator('.g-rangs').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'moon-09-dome-petit-bas')
        nav.close()
    assert not erreurs, erreurs
    print('Welcome to the Moon : tout est passé, console sans erreur.')

principal()
