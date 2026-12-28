# Briques de la séance 30 de l'extension, jouées dans un navigateur à la taille d'un iPhone sur les vraies fiches :
# facteur et produit (Le Bien & le Malt), demi-points (Clash of Cultures), écart au plus bas (Glen More II).
# Séance 33 : le plus bas de deux totaux (Beer & Bread), primes selon le nombre de joueurs (Medici à trois).
# Séance 34 : joker réparti sur la couleur la plus faible (Yellow & Yangtze), prime des ex æquo (Thebes à trois).
# Séance 37 : égalité au rang au-dessous (Belfort à trois), facteur négatif (Dogs of War).
# Séance 39 : part du total retenue (Imperial Steam), points de fin jokers (Crown of Emara).
# Séance 40 : majorité qui change le décompte et plus bas score gagnant (Parade), écart au barème (Dinosaur World), jeu solo (Coffee Roaster).
# Séance 41 : valeur selon le rang, maison neutre à deux (Red Rising), portée négative (Up Front), le plus bas suivi d'autres lignes (Merchants of the Dark Road).
# Séance 38 : partage au plancher (Vegas Showdown), barème par réseau et alias (Railroad Ink Challenge), barème négatif à 0 (SpaceCorp).
# Séance 43 : primes par rang de la compagnie UP (Union Pacific), ordre de départ (Faiyum), dixièmes d'étoile (Rolling Realms).
# Séance 45 : pénalités et zone qui grandit de manche en manche (Pixies), dernière course doublée (Winner's Circle).
# Séance 46 : le plus haut de trois scores, le plus petit gagne (The Prodigals Club), places partagées à trois (Discoveries).
# Séance 47 : prime du meilleur à chaque titre (Star Trek : Frontiers à trois), gemmes doublées et dangers retournés (Dice Miner).
# Séance 51 : barème long (Vanuatu à trois), trois paires facteur et produit (It's a Wonderful Kingdom).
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
    for n in ('Ana', 'Bilal', 'Chloé', 'David'): joueur(page, n)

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
    terminer(page, 'Ana gagne')
    fermer(page)

    # Yellow & Yangtze, à deux : noir, rouge, bleu, vert (comparés, rien dessous), puis le jaune, joker réparti par l'app.
    partie(page, 'yellow', ['Ana', 'Bilal'])
    saisir(page, [8, 4, 5, 4, 9, 4, 6, 2, 3, 0])
    for rang in range(4):
        if points_sous(page, rang): erreurs.append(f'Yellow & Yangtze : des points sous la couleur {rang} {points_sous(page, rang)}')
    if points_sous(page, 4) != ['7 pts', '2 pts']: erreurs.append(f'Yellow & Yangtze : jaune {points_sous(page, 4)}')
    if totaux(page) != [7, 2]: erreurs.append(f'Yellow & Yangtze : totaux {totaux(page)} au lieu de [7, 2]')
    if 'joker' not in page.locator('.g-rangs .g-rang').nth(4).inner_text(): erreurs.append('Yellow & Yangtze : indice « joker » absent')
    controle(page, 'ext-yellow'); cap(page, 'ext-yellow')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Thebes, à trois : artefacts, expositions, congrès (barème), savoir de Grèce à égalité (3 chacun), de Crète seul (5).
    partie(page, 'thebes', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [20, 15, 10, 5, 0, 4, 3, 1, 0, 4, 4, 1, 2, 0, 0])
    if points_sous(page, 2) != ['6 pts', '1 pt', '0 pt']: erreurs.append(f'Thebes : congrès {points_sous(page, 2)}')
    if points_sous(page, 3) != ['3 pts', '3 pts', '0 pt']: erreurs.append(f'Thebes : savoir de Grèce {points_sous(page, 3)}')
    if points_sous(page, 4) != ['5 pts', '0 pt', '0 pt']: erreurs.append(f'Thebes : savoir de Crète {points_sous(page, 4)}')
    if totaux(page) != [39, 19, 14]: erreurs.append(f'Thebes : totaux {totaux(page)} au lieu de [39, 19, 14]')
    controle(page, 'ext-thebes'); cap(page, 'ext-thebes')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Belfort, à trois : piste, puis deux quartiers ; à égalité, la prime du rang au-dessous (3 et 3, puis rien au deuxième ex æquo).
    partie(page, 'belfort', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 28, 28, 3, 3, 1, 4, 2, 2])
    if points_sous(page, 1) != ['3 pts', '3 pts', '0 pt']: erreurs.append(f'Belfort : quartier 1 {points_sous(page, 1)}')
    if points_sous(page, 2) != ['5 pts', '0 pt', '0 pt']: erreurs.append(f'Belfort : quartier 2 {points_sous(page, 2)}')
    if totaux(page) != [38, 31, 28]: erreurs.append(f'Belfort : totaux {totaux(page)} au lieu de [38, 31, 28]')
    controle(page, 'ext-belfort'); cap(page, 'ext-belfort')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Dogs of War, à trois : une maison de valeur négative (-1) × ses jetons retire des points.
    partie(page, 'dogs of war', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [11, 10, 9, 5, 1, 0, 5, 0, 0, -1, -1, -1, 2, 1, 0])
    if points_sous(page, 3): erreurs.append(f'Dogs of War : des points sous la valeur {points_sous(page, 3)}')
    if totaux(page) != [16, 9, 9]: erreurs.append(f'Dogs of War : totaux {totaux(page)} au lieu de [16, 9, 9] ; sous la maison {points_sous(page, 4)}')
    controle(page, 'ext-dogs-of-war'); cap(page, 'ext-dogs-of-war')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Vegas Showdown, à trois : piste, casino, hôtel, entrées, population (ex æquo en tête : 4 et 4), revenu, dollars, losanges.
    partie(page, 'vegas showdown', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 28, 25, 1, 0, 0, 0, 1, 0, 1, 0, 0, 9, 9, 5, 8, 6, 4, 29, 10, 9, 2, 0, 1, 3, 1, 0])
    if points_sous(page, 4) != ['4 pts', '4 pts', '1 pt']: erreurs.append(f'Vegas Showdown : population {points_sous(page, 4)}')
    if points_sous(page, 6) != ['2 pts', '1 pt', '0 pt']: erreurs.append(f'Vegas Showdown : dollars {points_sous(page, 6)}')
    if totaux(page) != [60, 44, 28]: erreurs.append(f'Vegas Showdown : totaux {totaux(page)} au lieu de [60, 44, 28]')
    controle(page, 'ext-vegas-showdown'); cap(page, 'ext-vegas-showdown')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Railroad Ink Challenge, trouvé par le titre de l'autre boîte : deux réseaux au barème, un réseau d'une seule sortie ne vaut rien.
    partie(page, 'shining yellow', ['Ana', 'Bilal'])
    saisir(page, [4, 12, 5, 1])
    if points_sous(page, 0) != ['12 pts', '45 pts']: erreurs.append(f'Railroad Ink Challenge : réseau 1 {points_sous(page, 0)}')
    if points_sous(page, 1) != ['16 pts', '0 pt']: erreurs.append(f'Railroad Ink Challenge : réseau 2 {points_sous(page, 1)}')
    if totaux(page) != [28, 45]: erreurs.append(f'Railroad Ink Challenge : totaux {totaux(page)} au lieu de [28, 45]')
    controle(page, 'ext-railroad-challenge'); cap(page, 'ext-railroad-challenge')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # SpaceCorp, à deux : aucune colonie (0 saisi) retire un point.
    partie(page, 'spacecorp', ['Ana', 'Bilal'])
    saisir(page, [50, 50, 0, 4])
    if totaux(page) != [49, 63]: erreurs.append(f'SpaceCorp : totaux {totaux(page)} au lieu de [49, 63] ; {points_sous(page, 1)}')
    controle(page, 'ext-spacecorp'); cap(page, 'ext-spacecorp')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Imperial Steam, à quatre : 10 % du total retenus par investisseur, au dixième près, sous la case et au total.
    partie(page, 'imperial steam', ['Ana', 'Bilal', 'Chloé', 'David'])
    saisir(page, [203, 150, 480, 90, 0, 3, 5, 1, 0, 0, 120, 0, 1, 2, 4, 0, 0, 0, 90, 0, 0, 0, 40, 0, 0, 0, 0, 0, 1, 0, 3, 10])
    if points_sous(page, 7) != ['−21,3 pts', '0 pt', '−240 pts', '−100 pts']: erreurs.append(f'Imperial Steam : investisseurs {points_sous(page, 7)}')
    if textes_totaux(page) != ['191,7', '210', '560', '0']: erreurs.append(f'Imperial Steam : totaux {textes_totaux(page)}')
    controle(page, 'ext-imperial-steam'); cap(page, 'ext-imperial-steam')
    terminer(page, 'Chloé gagne')
    fermer(page)

    # Crown of Emara, à deux : le plus petit des deux totaux, les points de fin donnés un à un au plus faible.
    partie(page, 'crown of emara', ['Ana', 'Bilal'])
    saisir(page, [66, 69, 68, 60, 6, 7])
    if totaux(page) != [70, 67]: erreurs.append(f'Crown of Emara : totaux {totaux(page)} au lieu de [70, 67]')
    controle(page, 'ext-crown-of-emara'); cap(page, 'ext-crown-of-emara')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Parade, à deux : deux cartes d'avance pour la majorité, le plus petit score gagne, total des valeurs laissé à zéro.
    partie(page, 'parade', ['Ana', 'Bilal'])
    saisir(page, [21, 12, 4, 2, 9, 5, 2, 1] + [0] * 16)
    if points_sous(page, 1) != ['4 pts', '12 pts']: erreurs.append(f'Parade : majorité à deux {points_sous(page, 1)}')
    if totaux(page) != [13, 17]: erreurs.append(f'Parade : totaux {totaux(page)} au lieu de [13, 17]')
    controle(page, 'ext-parade'); cap(page, 'ext-parade')
    terminer(page, 'Ana gagne'); cap(page, 'ext-parade-fin')
    fermer(page)

    # Dinosaur World, à trois : seuls comptent les visiteurs dévorés en trop sur le parc le plus sûr.
    partie(page, 'dinosaur world', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [90, 95, 80, 12, 4, 25, 7, 14, 2])
    if points_sous(page, 2) != ['−5 pts', '−21 pts', '0 pt']: erreurs.append(f'Dinosaur World : dévorés {points_sous(page, 2)}')
    if totaux(page) != [87, 74, 85]: erreurs.append(f'Dinosaur World : totaux {totaux(page)} au lieu de [87, 74, 85]')
    controle(page, 'ext-dinosaur-world'); cap(page, 'ext-dinosaur-world')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Coffee Roaster : première fiche pour un joueur seul.
    partie(page, 'coffee', ['Ana'])
    saisir(page, [31, 10, 3, 5, 2, 1, 0, 1])
    if totaux(page) != [41]: erreurs.append(f'Coffee Roaster : total {totaux(page)} au lieu de [41]')
    controle(page, 'ext-coffee-roaster'); cap(page, 'ext-coffee-roaster')
    terminer(page, 'Ana'); cap(page, 'ext-coffee-roaster-fin')
    fermer(page)

    # Red Rising, à trois puis à deux : 4, 2 ou 1 point par influence selon le rang, ex æquo au même rang.
    partie(page, 'red rising', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [180, 200, 170, 5, 10, 0, 4, 2, 7, 1, 0, 0, 6, 6, 3, 0, 2, 0])
    if points_sous(page, 4) != ['24 pts', '24 pts', '6 pts']: erreurs.append(f'Red Rising : influence à trois {points_sous(page, 4)}')
    if totaux(page) != [241, 253, 197]: erreurs.append(f'Red Rising : totaux {totaux(page)} au lieu de [241, 253, 197]')
    controle(page, 'ext-red-rising'); cap(page, 'ext-red-rising')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Up Front, à deux : une portée négative donne des points négatifs, puis les pertes adverses.
    partie(page, 'up front', ['Ana', 'Bilal'])
    saisir(page, [4, 2, 3, 5, 0, -1, 0, 2] + [0] * 8 + [3, 1, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0])
    if totaux(page) != [25, 10]: erreurs.append(f'Up Front : totaux {totaux(page)} au lieu de [25, 10]')
    controle(page, 'ext-up-front'); cap(page, 'ext-up-front')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Merchants of the Dark Road, à deux : le plus petit de deux nombres, puis des points qui s'y ajoutent.
    partie(page, 'dark road', ['Ana', 'Bilal'])
    saisir(page, [12, 20, 9, 14, 2, 0, 1, 0])
    if totaux(page) != [12, 14]: erreurs.append(f'Merchants of the Dark Road : totaux {totaux(page)} au lieu de [12, 14]')
    controle(page, 'ext-dark-road'); cap(page, 'ext-dark-road')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Coffee Traders, à trois : coopératives à 16 et 8 (pas de troisième prix), partagées à l'arrondi supérieur ; la plus longue fiche avec Coal Baron.
    partie(page, 'coffee traders', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [20, 15, 18, 2, 3, 1, 1, 0, 2, 5, 5, 2, 4, 2, 2, 0, 3, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0,
                  4, 6, 5, 1, 0, 2, 1, 0, 0, 7, 9, 4, 8, 6, 10])
    if points_sous(page, 3) != ['12 pts', '12 pts', '0 pt']: erreurs.append(f'Coffee Traders : coopérative 1 {points_sous(page, 3)}')
    if points_sous(page, 4) != ['16 pts', '4 pts', '4 pts']: erreurs.append(f'Coffee Traders : coopérative 2 {points_sous(page, 4)}')
    if totaux(page) != [109, 87, 63]: erreurs.append(f'Coffee Traders : totaux {totaux(page)} au lieu de [109, 87, 63]')
    controle(page, 'ext-coffee-traders'); cap(page, 'ext-coffee-traders')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Rurik, à trois : deux joueurs en tête de la guerre prennent 3 points chacun, le suivant rien.
    partie(page, 'rurik', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [8, 5, 1, 3, 8, 5, 1, 3, 8, 4, 4, 2, 1, 0, 1, 2, 1, 3])
    if points_sous(page, 3) != ['3 pts', '3 pts', '0 pt']: erreurs.append(f'Rurik : guerre {points_sous(page, 3)}')
    if totaux(page) != [19, 20, 19]: erreurs.append(f'Rurik : totaux {totaux(page)} au lieu de [19, 20, 19]')
    controle(page, 'ext-rurik'); cap(page, 'ext-rurik')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Nightmare Productions, trouvé par son titre d'origine.
    partie(page, 'traumfabrik', ['Ana', 'Bilal'])
    saisir(page, [47, 52, 2, 1, 1, 0, 6, 9])
    if totaux(page) != [73, 66]: erreurs.append(f'Nightmare Productions : totaux {totaux(page)} au lieu de [73, 66]')
    controle(page, 'ext-nightmare'); cap(page, 'ext-nightmare')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Union Pacific, à trois : compagnies en somme, actions UP payées par rang, ex æquo partagés.
    partie(page, 'union pacific', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [5, 3, 2, 10, 8, 6, 2, 1, 0, 12, 9, 7, 4, 4, 4, 15, 14, 10, 3, 5, 1])
    if points_sous(page, 4) != ['12 pts', '12 pts', '12 pts']: erreurs.append(f'Union Pacific : troisième dividende {points_sous(page, 4)}')
    if totaux(page) != [80, 74, 49]: erreurs.append(f'Union Pacific : totaux {totaux(page)} au lieu de [80, 74, 49]')
    controle(page, 'ext-union-pacific'); cap(page, 'ext-union-pacific')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Faiyum, à trois : la catastrophe selon l'ordre de départ (10, 6, rien au dernier).
    partie(page, 'faiyum', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [70, 66, 78, 1, 2, 3])
    if points_sous(page, 1) != ['10 pts', '6 pts', '0 pt']: erreurs.append(f'Faiyum : départ {points_sous(page, 1)}')
    if totaux(page) != [80, 72, 78]: erreurs.append(f'Faiyum : totaux {totaux(page)} au lieu de [80, 72, 78]')
    controle(page, 'ext-faiyum'); cap(page, 'ext-faiyum')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Rolling Realms, à deux : un dixième d'étoile par ressource restante, sans poussière de calcul.
    partie(page, 'rolling realms', ['Ana', 'Bilal'])
    saisir(page, [11, 10, 3, 6, 9, 9, 0, 2, 12, 12, 4, 1])
    if points_sous(page, 1) != ['0,3 pt', '0,6 pt']: erreurs.append(f'Rolling Realms : ressources {points_sous(page, 1)}')
    if textes_totaux(page) != ['32,7', '31,9']: erreurs.append(f'Rolling Realms : totaux {textes_totaux(page)}')
    controle(page, 'ext-rolling-realms'); cap(page, 'ext-rolling-realms')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Santa Monica, à deux : on ne remplit que la tuile Objectif de la partie (la bleue).
    partie(page, 'santa monica', ['Ana', 'Bilal'])
    saisir(page, [22, 25, 6, 4, 9, 8, 3, 0, 5, 4, 4, 3, 5, 6, 2, 1])
    if points_sous(page, 7) != ['−4 pts', '−2 pts']: erreurs.append(f'Santa Monica : non placés {points_sous(page, 7)}')
    if totaux(page) != [59, 57]: erreurs.append(f'Santa Monica : totaux {totaux(page)} au lieu de [59, 57]')
    controle(page, 'ext-santa-monica'); cap(page, 'ext-santa-monica')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Riverboat, à trois : le port entier en tête, la moitié arrondie au-dessus pour les autres, les agents par rang.
    partie(page, 'riverboat', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [70, 64, 58, 3, 0, 1, 2, 1, 0, 1, 0, 2, 19, 0, 0, 0, 19, 7, 2, 3, 1])
    if points_sous(page, 5) != ['0 pt', '10 pts', '4 pts']: erreurs.append(f'Riverboat : port {points_sous(page, 5)}')
    if totaux(page) != [118, 101, 72]: erreurs.append(f'Riverboat : totaux {totaux(page)} au lieu de [118, 101, 72]')
    controle(page, 'ext-riverboat'); cap(page, 'ext-riverboat')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Cat Lady, à deux : treize lignes, herbe à chat multipliée par les chats nourris.
    partie(page, 'cat lady', ['Ana', 'Bilal'])
    saisir(page, [21, 15, 1, 0, 2, 4, 5, 4, 0, 0, 0, 0, 1, 0, 1, 2, 1, 0, 2, 2, 0, 0, 1, 0, 1, 3])
    if points_sous(page, 3) != ['5 pts', '8 pts']: erreurs.append(f'Cat Lady : herbe {points_sous(page, 3)}')
    if totaux(page) != [38, 30]: erreurs.append(f'Cat Lady : totaux {totaux(page)} au lieu de [38, 30]')
    controle(page, 'ext-cat-lady'); cap(page, 'ext-cat-lady')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Comic Hunters, à trois : trois pistes à places, égalité partagée.
    partie(page, 'comic hunters', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [18, 14, 20, 6, 3, 6, 6, 4, 4, 3, 5, 1, 2, 1, 4, 5, 6, 7])
    if points_sous(page, 2) != ['15 pts', '7 pts', '7 pts']: erreurs.append(f'Comic Hunters : piste {points_sous(page, 2)}')
    if totaux(page) != [68, 48, 58]: erreurs.append(f'Comic Hunters : totaux {totaux(page)} au lieu de [68, 48, 58]')
    controle(page, 'ext-comic-hunters'); cap(page, 'ext-comic-hunters')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Tiny Epic Quest, à deux : barèmes négatifs, 0 compris.
    partie(page, 'tiny epic quest', ['Ana', 'Bilal'])
    saisir(page, [0, 6, 1, 5, 4, 0, 1, 0])
    if points_sous(page, 0) != ['−4 pts', '6 pts']: erreurs.append(f'Tiny Epic Quest : sorts {points_sous(page, 0)}')
    if totaux(page) != [7, 12]: erreurs.append(f'Tiny Epic Quest : totaux {totaux(page)} au lieu de [7, 12]')
    controle(page, 'ext-tiny-epic-quest'); cap(page, 'ext-tiny-epic-quest')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Pixies, à deux : douze lignes, croix en moins, zone à 2, 3 puis 4 points par carte.
    partie(page, 'pixies', ['Ana', 'Bilal'])
    saisir(page, [21, 18, 15, 6, 4, 2, 4, 3, 20, 24, 5, 9, 3, 1, 5, 4, 22, 19, 8, 4, 2, 5, 6, 3])
    if points_sous(page, 11) != ['24 pts', '12 pts']: erreurs.append(f'Pixies : zone {points_sous(page, 11)}')
    if totaux(page) != [129, 102]: erreurs.append(f'Pixies : totaux {totaux(page)} au lieu de [129, 102]')
    controle(page, 'ext-pixies'); cap(page, 'ext-pixies')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Winner's Circle, à deux, trouvé par son premier titre : la troisième course compte double.
    partie(page, 'royal turf', ['Ana', 'Bilal'])
    saisir(page, [850, 500, 2, 0, 1, 0, 400, 700, 0, 1, 0, 2, 500, 350, 1, 0, 0, 1])
    lus = [t.replace('\u202f', '').replace('\xa0', '').replace(' ', '') for t in textes_totaux(page)]
    if lus != ['2550', '1600']: erreurs.append(f'Winner’s Circle : totaux {lus}')
    controle(page, 'ext-winners-circle'); cap(page, 'ext-winners-circle')
    terminer(page, 'Ana gagne')
    fermer(page)

    # The Prodigals Club, à deux : seul le plus haut des trois scores compte, et le plus petit total gagne.
    partie(page, 'prodigals', ['Ana', 'Bilal'])
    saisir(page, [12, 4, 7, 15, 5, 8])
    if points_sous(page, 0) or points_sous(page, 1): erreurs.append('The Prodigals Club : des points sous une ligne comparée')
    if points_sous(page, 2) != ['12 pts', '15 pts']: erreurs.append(f'The Prodigals Club : plus haut {points_sous(page, 2)}')
    if totaux(page) != [12, 15]: erreurs.append(f'The Prodigals Club : totaux {totaux(page)} au lieu de [12, 15]')
    controle(page, 'ext-prodigals'); cap(page, 'ext-prodigals')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Discoveries, à trois : séries d'espèces, deux ex æquo aux tipis se partagent 12 et 6.
    partie(page, 'discoveries', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 22, 26, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 2, 1, 7, 7, 3])
    if points_sous(page, 5) != ['9 pts', '9 pts', '0 pt']: erreurs.append(f'Discoveries : tipis {points_sous(page, 5)}')
    if totaux(page) != [71, 60, 53]: erreurs.append(f'Discoveries : totaux {totaux(page)} au lieu de [71, 60, 53]')
    controle(page, 'ext-discoveries'); cap(page, 'ext-discoveries')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Star Trek : Frontiers, à trois : 3 au meilleur de chaque titre, 1 chacun à égalité, désastres en moins.
    partie(page, 'star trek : frontiers', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [40, 38, 45, 7, 5, 5, 6, 6, 3, 3, 1, 0, 2, 2, 4, 14, 8, 0, 1, 0, 2, 0, 0, 0])
    if points_sous(page, 1) != ['10 pts', '5 pts', '5 pts']: erreurs.append(f'Star Trek : Frontiers : savoir {points_sous(page, 1)}')
    if points_sous(page, 2) != ['7 pts', '7 pts', '3 pts']: erreurs.append(f'Star Trek : Frontiers : commandement {points_sous(page, 2)}')
    if totaux(page) != [87, 64, 57]: erreurs.append(f'Star Trek : Frontiers : totaux {totaux(page)} au lieu de [87, 64, 57]')
    controle(page, 'ext-star-trek-frontiers'); cap(page, 'ext-star-trek-frontiers')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Dice Miner, à deux : trois manches, gemmes doublées au seul premier, dangers à -1 sans outil.
    partie(page, 'dice miner', ['Ana', 'Bilal'])
    saisir(page, [6, 3, 3, 4, 2, 0, 4, 2, 0, 1, 1, 3, 9, 1, 2, 2, 0, 1, 0, 1, 0, 0, 0, 2, 0, 10, 5, 1, 0, 0, 3, 1, 2, 0, 2, 0])
    if points_sous(page, 1) != ['3 pts', '8 pts']: erreurs.append(f'Dice Miner : gemmes {points_sous(page, 1)}')
    if points_sous(page, 3) != ['8 pts', '−2 pts']: erreurs.append(f'Dice Miner : éboulis {points_sous(page, 3)}')
    if totaux(page) != [38, 24]: erreurs.append(f'Dice Miner : totaux {totaux(page)} au lieu de [38, 24]')
    controle(page, 'ext-dice-miner'); cap(page, 'ext-dice-miner')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Merchant of Venus, à deux : la renommée vaut 10, ou 20 après un double, infamie déduite au même taux.
    partie(page, 'merchant of venus', ['Ana', 'Bilal'])
    saisir(page, [840, 900, 5, 4, 1, 0, 37, 30, 2, 1])
    if points_sous(page, 2): erreurs.append('Merchant of Venus : des points sous « Dés doubles »')
    if [t.replace('\u202f', '').replace('\xa0', '').replace(' ', '') for t in textes_totaux(page)] != ['2540', '1990']: erreurs.append(f'Merchant of Venus : totaux {textes_totaux(page)}')
    controle(page, 'ext-merchant'); cap(page, 'ext-merchant')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Three Kingdoms Redux, à trois : classements où 0 compte, ex æquo au deuxième rang, 1 point par grade.
    partie(page, 'three kingdoms', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [12, 9, 10, 5, 4, 3, 2, 1, 0, 6, 6, 4, 9, 0, 0, 9, 5, 3, 4, 3, 2, 0, 0, 1, 7, 5, 6, 0, 1, 0])
    if points_sous(page, 3) != ['3 pts', '3 pts', '0 pt']: erreurs.append(f'Three Kingdoms : développement {points_sous(page, 3)}')
    if points_sous(page, 4) != ['5 pts', '1 pt', '1 pt']: erreurs.append(f'Three Kingdoms : entente {points_sous(page, 4)}')
    if points_sous(page, 6) != ['9 pts', '5 pts', '2 pts']: erreurs.append(f'Three Kingdoms : grades {points_sous(page, 6)}')
    if totaux(page) != [44, 25, 24]: erreurs.append(f'Three Kingdoms : totaux {totaux(page)} au lieu de [44, 25, 24]')
    controle(page, 'ext-three-kingdoms'); cap(page, 'ext-three-kingdoms')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Sushi Roll, à trois : makis en rangs serrés, séries qui recommencent, puddings à +6 et -6.
    partie(page, 'sushi roll', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [4, 4, 3, 2, 6, 1, 1, 0, 3, 4, 1, 0, 2, 0, 3] + [0, 5, 2, 3, 2, 9, 3, 0, 0, 0, 2, 3, 3, 1, 0] + [2, 0, 1, 1, 3, 4, 0, 4, 2, 3, 0, 1, 1, 2, 4] + [5, 2, 1, 3, 4, 1])
    if points_sous(page, 0) != ['6 pts', '6 pts', '3 pts']: erreurs.append(f'Sushi Roll : makis {points_sous(page, 0)}')
    if points_sous(page, 15) != ['6 pts', '0 pt', '−6 pts']: erreurs.append(f'Sushi Roll : puddings {points_sous(page, 15)}')
    if totaux(page) != [27 + 24 + 17 + 7, 13 + 13 + 19 + 2, 25 + 22 + 25 - 6]: erreurs.append(f'Sushi Roll : totaux {totaux(page)}')
    controle(page, 'ext-sushi-roll'); cap(page, 'ext-sushi-roll')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Wendake, à deux : la plus basse piste de chaque paire (totaux de l'exemple de la règle).
    partie(page, 'wendake', ['Ana', 'Bilal'])
    saisir(page, [19, 25, 24, 17, 21, 19, 18, 19, 1, 0])
    if points_sous(page, 0): erreurs.append('Wendake : des points sous une piste comparée')
    if points_sous(page, 1) != ['19 pts', '17 pts']: erreurs.append(f'Wendake : première paire {points_sous(page, 1)}')
    if totaux(page) != [38, 36]: erreurs.append(f'Wendake : totaux {totaux(page)} au lieu de [38, 36]')
    controle(page, 'ext-wendake'); cap(page, 'ext-wendake')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Automania, à trois : 10, 6 et 3 points selon l'argent.
    partie(page, 'automania', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [61, 58, 50, 2, 0, 1, 5, 7, 3, 12, 8, 7])
    if points_sous(page, 3) != ['10 pts', '6 pts', '3 pts']: erreurs.append(f'Automania : argent {points_sous(page, 3)}')
    if totaux(page) != [78, 71, 57]: erreurs.append(f'Automania : totaux {totaux(page)} au lieu de [78, 71, 57]')
    controle(page, 'ext-automania'); cap(page, 'ext-automania')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Lockup, à deux : dix-sept lignes, trois produits, un homme-rat seul à -3.
    partie(page, 'lockup', ['Ana', 'Bilal'])
    saisir(page, [40, 38, 6, 0, 0, 6, 2, 0, 1, 0, 4, 5, 3, 1, 8, 2, 1, 0, 4, 0, 5, 0, 3, 0, 1, 5, 2, 0, 1, 0, 0, 1, 1, 0])
    if points_sous(page, 6) != ['12 pts', '5 pts']: erreurs.append(f'Lockup : cultistes {points_sous(page, 6)}')
    if points_sous(page, 12) != ['−3 pts', '25 pts']: erreurs.append(f'Lockup : hommes-rats {points_sous(page, 12)}')
    if totaux(page) != [112, 75]: erreurs.append(f'Lockup : totaux {totaux(page)} au lieu de [112, 75]')
    controle(page, 'ext-lockup'); cap(page, 'ext-lockup')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Euthia, à deux : or par 5, six paliers, une mort au combat.
    partie(page, 'euthia', ['Ana', 'Bilal'])
    saisir(page, [11, 8, 34, 27, 8, 3, 14, 6, 4, 1, 1, 0, 5, 2, 3, 0, 1, 0])
    if points_sous(page, 1) != ['6 pts', '5 pts']: erreurs.append(f'Euthia : or {points_sous(page, 1)}')
    if points_sous(page, 3) != ['9 pts', '0 pt']: erreurs.append(f'Euthia : élémentaires {points_sous(page, 3)}')
    if totaux(page) != [50, 17]: erreurs.append(f'Euthia : totaux {totaux(page)} au lieu de [50, 17]')
    controle(page, 'ext-euthia'); cap(page, 'ext-euthia')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Le Lièvre et la Tortue, à trois : un championnat de trois courses, la première est l'exemple de la règle (8, 5, 4).
    partie(page, 'hare', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [1, 1, 0, 1, 0, 0, 0, 0, 2])
    if totaux(page) != [8, 5, 4]: erreurs.append(f'Lièvre et Tortue : première course {totaux(page)} au lieu de [8, 5, 4]')
    saisir(page, [0, 2, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1])
    if totaux(page) != [13, 15, 14]: erreurs.append(f'Lièvre et Tortue : totaux {totaux(page)} au lieu de [13, 15, 14]')
    controle(page, 'ext-lievre'); cap(page, 'ext-lievre')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Vanuatu, à trois : vatus au barème (24 = 11, 9 = 3), trésors et touristes doublés, premier joueur.
    partie(page, 'vanuatu', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [40, 38, 45, 24, 9, 2, 7, 5, 0, 8, 10, 4, 1, 0, 0])
    if points_sous(page, 1) != ['11 pts', '3 pts', '0 pt']: erreurs.append(f'Vanuatu : vatus {points_sous(page, 1)}')
    if totaux(page) != [84, 71, 53]: erreurs.append(f'Vanuatu : totaux {totaux(page)} au lieu de [84, 71, 53]')
    controle(page, 'ext-vanuatu'); cap(page, 'ext-vanuatu')
    terminer(page, 'Ana gagne')
    fermer(page)

    # It's a Wonderful Kingdom, à deux : l'exemple de la règle (39) et deux types récompensés.
    partie(page, 'wonderful kingdom', ['Ana', 'Bilal'])
    saisir(page, [11, 14, 9, 3, 4, 2, 0, 5, 0, 3, 0, 0, 0, 0, 2, 1, 0, 0])
    if points_sous(page, 2) != ['36 pts', '6 pts']: erreurs.append(f'Wonderful Kingdom : type 1 {points_sous(page, 2)}')
    if totaux(page) != [39, 31]: erreurs.append(f'Wonderful Kingdom : totaux {totaux(page)} au lieu de [39, 31]')
    controle(page, 'ext-kingdom'); cap(page, 'ext-kingdom')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Allemagne, à trois : Globe-trotter et six couleurs de voyageurs, ex æquo en tête puis au deuxième rang.
    partie(page, 'allemagne', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [60, 72, 55, 21, 30, 12, 7, 0, 0, 2, 2, 1, 5, 3, 1, 4, 4, 2, 4, 2, 2, 0, 1, 0, 3, 0, 2, 1, 5, 4])
    if points_sous(page, 3) != ['15 pts', '15 pts', '0 pt']: erreurs.append(f'Allemagne : Globe-trotter {points_sous(page, 3)}')
    if points_sous(page, 5) != ['20 pts', '20 pts', '0 pt']: erreurs.append(f'Allemagne : verts {points_sous(page, 5)}')
    if points_sous(page, 6) != ['20 pts', '10 pts', '10 pts']: erreurs.append(f'Allemagne : bleus {points_sous(page, 6)}')
    if totaux(page) != [169, 197, 97]: erreurs.append(f'Allemagne : totaux {totaux(page)} au lieu de [169, 197, 97]')
    controle(page, 'ext-allemagne'); cap(page, 'ext-allemagne')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Imhotep : Le Duel, à deux, face A : l'exemple de la règle (69), l'adversaire devant aux obélisques.
    partie(page, 'the duel', ['Ana', 'Bilal'])
    saisir(page, [2, 4, 0, 0, 0, 0, 7, 3, 4, 2, 6, 1])
    for _ in range(2): page.keyboard.press('Enter')  # petite pyramide (face B) : laissée vide, un 0 coûterait 6 points
    saisir(page, [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0])
    if points_sous(page, 0) != ['2 pts', '10 pts']: erreurs.append(f'Imhotep : obélisques {points_sous(page, 0)}')
    if totaux(page) != [69, 21]: erreurs.append(f'Imhotep : totaux {totaux(page)} au lieu de [69, 21]')
    controle(page, 'ext-imhotep'); cap(page, 'ext-imhotep')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Coloma, à deux : ponts plafonnés, hôtels à 6 points au plus.
    partie(page, 'coloma', ['Ana', 'Bilal'])
    saisir(page, [30, 34, 3, 5, 7, 0, 0, 4, 6, 0, 0, 2, 9, 0, 0, 5, 9, 4, 2, 2, 5, 1])
    if points_sous(page, 6) != ['12 pts', '0 pt']: erreurs.append(f'Coloma : dollars {points_sous(page, 6)}')
    if points_sous(page, 9) != ['12 pts', '8 pts']: erreurs.append(f'Coloma : hôtels {points_sous(page, 9)}')
    if totaux(page) != [86, 92]: erreurs.append(f'Coloma : totaux {totaux(page)} au lieu de [86, 92]')
    controle(page, 'ext-coloma'); cap(page, 'ext-coloma')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Edge of Darkness, à trois : primes de 2, ou 1 chacun à égalité, et reste au quart de point.
    partie(page, 'edge of darkness', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [12, 9, 12, 7, 8, 3, 6, 5, 4, 14, 10, 10, 16, 12, 11, 15, 4, 6])
    if points_sous(page, 0) != ['13 pts', '9 pts', '13 pts']: erreurs.append(f'Edge of Darkness : réputation {points_sous(page, 0)}')
    if points_sous(page, 2) != ['2 pts', '0 pt', '0 pt']: erreurs.append(f'Edge of Darkness : cartes {points_sous(page, 2)}')
    if textes_totaux(page) != ['57,75', '42', '38,5']: erreurs.append(f'Edge of Darkness : totaux {textes_totaux(page)}')
    controle(page, 'ext-edge'); cap(page, 'ext-edge')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Hacienda, à deux : l'exemple de la règle (53 et 52) au premier décompte, puis un second.
    partie(page, 'hacienda', ['Ana', 'Bilal'])
    saisir(page, [5, 4, 7, 10, 6, 11, 17, 11, 12, 8])
    if totaux(page) != [53, 52]: erreurs.append(f'Hacienda : premier décompte {totaux(page)} au lieu de [53, 52]')
    saisir(page, [6, 7, 9, 12, 8, 11, 20, 14, 5, 31])
    if totaux(page) != [120, 132]: erreurs.append(f'Hacienda : totaux {totaux(page)} au lieu de [120, 132]')
    controle(page, 'ext-hacienda'); cap(page, 'ext-hacienda')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Kahuna, à deux : 1 point, égalité, puis l'écart d'îles.
    partie(page, 'kahuna', ['Ana', 'Bilal'])
    saisir(page, [3, 5, 4, 4, 7, 3])
    if points_sous(page, 2) != ['4 pts', '0 pt']: erreurs.append(f'Kahuna : manche 3 {points_sous(page, 2)}')
    if totaux(page) != [4, 1]: erreurs.append(f'Kahuna : totaux {totaux(page)} au lieu de [4, 1]')
    controle(page, 'ext-kahuna'); cap(page, 'ext-kahuna')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Rialto, à trois : le quartier de l'exemple (11, 5 et 2), un second où Chloé n'est pas ; réserve arrondie au-dessus.
    partie(page, 'rialto', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 28, 35, 7, 4, 5, 9, 12, 6, 1, 2, 3, 11, 11, 11, 2, 1, 0, 9, 9, 9])
    if points_sous(page, 1) != ['4 pts', '2 pts', '3 pts']: erreurs.append(f'Rialto : réserve {points_sous(page, 1)}')
    if points_sous(page, 4) != ['11 pts', '5 pts', '2 pts']: erreurs.append(f'Rialto : quartier 1 {points_sous(page, 4)}')
    if totaux(page) != [58, 56, 46]: erreurs.append(f'Rialto : totaux {totaux(page)} au lieu de [58, 56, 46]')
    controle(page, 'ext-rialto'); cap(page, 'ext-rialto')
    terminer(page, 'Ana gagne')
    fermer(page)

    # Le Petit Prince, à deux : l'exemple de la règle (39 et 41), les volcans ne coûtent qu'à celui qui en a le plus.
    partie(page, 'make me a planet', ['Ana', 'Bilal'])
    saisir(page, [0, 0, 0, 9, 0, 0, 2, 0, 0, 0, 4, 0, 0, 3, 6, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 3, 0, 4, 6, 2])
    if points_sous(page, 3) != ['7 pts', '0 pt']: erreurs.append(f'Petit Prince : roi {points_sous(page, 3)}')
    if points_sous(page, 14)[1] != '0 pt': erreurs.append(f'Petit Prince : volcans {points_sous(page, 14)}')
    if totaux(page) != [39, 41]: erreurs.append(f'Petit Prince : totaux {totaux(page)} au lieu de [39, 41]')
    controle(page, 'ext-prince'); cap(page, 'ext-prince')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Monumental, à trois : dominations à 3 points, à chacun des ex æquo.
    partie(page, 'monumental', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [6, 7, 6, 2, 5, 5, 1, 0, 2, 3, 4, 1])
    if points_sous(page, 1) != ['2 pts', '8 pts', '8 pts']: erreurs.append(f'Monumental : savoirs {points_sous(page, 1)}')
    if totaux(page) != [16, 29, 23]: erreurs.append(f'Monumental : totaux {totaux(page)} au lieu de [16, 29, 23]')
    controle(page, 'ext-monumental'); cap(page, 'ext-monumental')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Fire & Axe, à trois, trouvé par son ancien titre : villes au seul meneur (ex æquo compris), sagas au rang décalé.
    partie(page, 'viking fury', ['Ana', 'Bilal', 'Chloé'])
    saisir(page, [30, 28, 25, 4, 4, 2, 3, 0, 2, 2, 4, 0, 0, 0, 3, 3, 3, 2, 1, 2, 2, 0, 1, 2])
    if points_sous(page, 1) != ['12 pts', '12 pts', '0 pt']: erreurs.append(f'Fire & Axe : villes {points_sous(page, 1)}')
    if points_sous(page, 5) != ['30 pts', '30 pts', '0 pt']: erreurs.append(f'Fire & Axe : Norvège {points_sous(page, 5)}')
    if points_sous(page, 6) != ['0 pt', '20 pts', '20 pts']: erreurs.append(f'Fire & Axe : Suède {points_sous(page, 6)}')
    if totaux(page) != [79, 103, 76]: erreurs.append(f'Fire & Axe : totaux {totaux(page)} au lieu de [79, 103, 76]')
    controle(page, 'ext-fire-axe'); cap(page, 'ext-fire-axe')
    terminer(page, 'Bilal gagne')
    fermer(page)

    # Amyitis, à deux : la faveur demande cinq jardins, puis sept.
    partie(page, 'amyitis', ['Ana', 'Bilal'])
    saisir(page, [40, 38, 6, 7, 2, 0])
    if points_sous(page, 1) != ['5 pts', '10 pts']: erreurs.append(f'Amyitis : faveur {points_sous(page, 1)}')
    if totaux(page) != [47, 48]: erreurs.append(f'Amyitis : totaux {totaux(page)} au lieu de [47, 48]')
    controle(page, 'ext-amyitis'); cap(page, 'ext-amyitis')
    terminer(page, 'Bilal gagne')
    nav.close()

print('\n'.join(erreurs) if erreurs else 'extension : RAS')
sys.exit(1 if erreurs else 0)
