# Briques de la séance 30 de l'extension, jouées dans un navigateur à la taille d'un iPhone sur les vraies fiches :
# facteur et produit (Le Bien & le Malt), demi-points (Clash of Cultures), écart au plus bas (Glen More II).
# Séance 33 : le plus bas de deux totaux (Beer & Bread), primes selon le nombre de joueurs (Medici à trois).
# Vérifie les totaux, l'absence de points sous une ligne facteur, la virgule décimale et la fin de partie.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import sys
from playwright.sync_api import sync_playwright
exec(open('verif/gabarits.py', encoding='utf-8').read().split('def principal')[0])

def textes_totaux(page):
    return [t.split('\n')[0] for t in page.locator('.g-totaux .g-total').all_inner_texts()]

def terminer(page, titre):
    page.get_by_role('button', name='Terminer la partie').click()
    page.wait_for_timeout(300)
    if page.locator('.fenetre').count():
        page.locator('.fenetre button').filter(has_not_text='Annuler').first.click()
    fin(page, titre)

def points_sous(page, rang):
    return page.locator('.g-rangs .g-rang').nth(rang).locator('.g-pts').all_inner_texts()

with sync_playwright() as p:
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for n in ('Ana', 'Bilal', 'Chloé'): joueur(page, n)

    # Le Bien & le Malt, à deux : valeur du brasseur, ressource en retard, grands, petits, privilège, case du premier.
    partie(page, 'le bien', ['Ana', 'Bilal'])
    saisir(page, [4, 3, 9, 12, 2, 1, 1, 3, 0, 0, 1, 0])
    if points_sous(page, 0): erreurs.append(f'Le Bien & le Malt : des points sous la ligne facteur {points_sous(page, 0)}')
    if points_sous(page, 1) != ['36 pts', '36 pts']: erreurs.append(f'Le Bien & le Malt : produit {points_sous(page, 1)}')
    if totaux(page) != [47, 46]: erreurs.append(f'Le Bien & le Malt : totaux {totaux(page)} au lieu de [47, 46]')
    controle(page, 'ext-bien-malt'); cap(page, 'ext-bien-malt')
    terminer(page, 'Ana gagne'); cap(page, 'ext-bien-malt-fin')
    fermer(page)

    # Clash of Cultures, à deux : colonies et bâtiments, avancées (un demi-point chacune), objectifs.
    partie(page, 'clash of cultures', ['Ana', 'Bilal'])
    saisir(page, [12, 10, 15, 14, 2, 3])
    if textes_totaux(page) != ['23,5', '23']: erreurs.append(f'Clash of Cultures : totaux {textes_totaux(page)}')
    if '×0,5' not in page.locator('.g-rangs .g-rang').nth(1).inner_text(): erreurs.append('Clash of Cultures : indice ×0,5 absent')
    controle(page, 'ext-clash'); cap(page, 'ext-clash')
    terminer(page, 'Ana gagne')
    if '23,5' not in page.inner_text('body'): erreurs.append('Clash of Cultures : 23,5 absent de la fin de partie')
    cap(page, 'ext-clash-fin')
    fermer(page)

    # Glen More II, à trois : piste, puis Écossais (avance sur le plus bas : 1, 2, 3, 5, 8).
    partie(page, 'glen more', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 30, 30, 6, 1, 4])
    if totaux(page) != [38, 30, 33]: erreurs.append(f'Glen More II : totaux {totaux(page)} au lieu de [38, 30, 33]')
    if 'Glen More' not in page.inner_text('body'): erreurs.append('Glen More II : titre absent')
    controle(page, 'ext-glen-more'); cap(page, 'ext-glen-more')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Beer & Bread, à deux : total de bière (comparé, rien dessous), puis total de pain : le plus bas des deux compte.
    partie(page, 'beer & bread', ['Ana', 'Bilal'])
    saisir(page, [31, 24, 27, 40])
    if points_sous(page, 0): erreurs.append(f'Beer & Bread : des points sous la bière {points_sous(page, 0)}')
    if points_sous(page, 1) != ['27 pts', '24 pts']: erreurs.append(f'Beer & Bread : pain {points_sous(page, 1)}')
    if totaux(page) != [27, 24]: erreurs.append(f'Beer & Bread : totaux {totaux(page)} au lieu de [27, 24]')
    controle(page, 'ext-beer-bread'); cap(page, 'ext-beer-bread')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Medici, à trois : départ, enchères du jour 1 (en moins), navires (30, 15 et 0 à trois joueurs).
    partie(page, 'medici', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [40, 40, 40, 12, 20, 5, 24, 19, 8])
    if points_sous(page, 2) != ['30 pts', '15 pts', '0 pt']: erreurs.append(f'Medici : navires {points_sous(page, 2)}')
    if totaux(page) != [58, 35, 35]: erreurs.append(f'Medici : totaux {totaux(page)} au lieu de [58, 35, 35]')
    controle(page, 'ext-medici'); cap(page, 'ext-medici')
    nav.close()

print('\n'.join(erreurs) if erreurs else 'extension : RAS')
sys.exit(1 if erreurs else 0)
