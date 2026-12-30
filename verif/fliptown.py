# Fliptown (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone : le plateau entier en six
# volets. À deux, trois manches : arrêt de la piste et action au cimetière, braquage raté, mine, magasin et action de
# piste, saloon, croque-mort, banque qui paie, cartes de poker (deux paires, couleur, full), fin des tours payée,
# shérif (arrêté et payé en dollars, payé en pépites, libre), bureau foncier, hôtel, club, cautions, annulation,
# action rayée, reprise après rechargement, fin (22 à 35), détail, correction. Puis à quatre sur petit écran : chaque
# volet tient, chaque texte tient dans sa case. Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-fliptown'
NOM = 'fliptown'
VOLETS = ['Piste', 'Badlands', 'Mine', 'Ville', 'Tombes', 'Réserves']

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()
def volet(page, nom):
    page.locator('.sis-volet', has_text=nom).click()
    assert page.locator('.sis-volet[aria-pressed="true"]').inner_text().split('\n')[-1].strip() == nom
def arret(page, k): page.locator(f'.ft-lieu[data-arret="{k}"]').click()
def salle(page, nom): page.locator(f'.ft-salle[data-salle="{nom}"]').click()
def batiment(page, nom): page.locator(f'.ft-batiment[data-batiment="{nom}"]').click()
def tombe(page, k): page.locator(f'.ft-tombe[data-tombe="{k}"]').click()
def choisir(page, texte):
    page.locator('.feuille .action', has_text=texte).first.click(); page.wait_for_selector('.feuille', state='detached')
def cible(page, carte, issue):
    page.locator(f'.ft-lieu[data-cible="{carte}"]').click(); choisir(page, issue)
def nombre(page, n):
    page.locator('.ft-grille-nombres').get_by_role('button', name=str(n), exact=True).click(); page.wait_for_selector('.feuille', state='detached')
def carnet(page): return [t.strip() for t in page.locator('.sis-puce').all_inner_texts()]
def puce(page, texte): page.locator('.sis-puce', has_text=texte).first.click()
def reserves(page): return [int(t) for t in page.locator('.sis-compteurs b').all_inner_texts()]
def manche(page): return page.locator('.sis-manche').inner_text().replace('\n', ' ')
def suite(page): page.locator('.sis-manche').click()
def geste(page, texte): page.locator('.sis-geste', has_text=texte).first.click()
def score(page): return [int(t) for t in page.locator('.sis-papier .sis-score dd').all_inner_texts()[:6]]
def carte(page, valeur, couleur):
    """Pose la carte de poker du tour par le bouton de la manche : sa valeur, puis sa couleur."""
    suite(page); page.wait_for_selector('.ft-grille-valeurs')
    page.locator('.ft-grille-valeurs').get_by_role('button', name=valeur, exact=True).click()
    page.locator(f'.ft-grille-couleurs button[aria-label="{couleur}"]').click(); page.wait_for_selector('.feuille', state='detached')
def entoures(page, selecteur): return page.locator(f'{selecteur}.entoure').count()

def textes_tiennent(page, nom):
    """Aucun texte ne sort de sa case, de son bouton ou de l'écran."""
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, cadre, marge = 0.5) => { const a = e.getBoundingClientRect(), b = cadre.getBoundingClientRect(); return a.left >= b.left - marge && a.right <= b.right + marge && a.top >= b.top - marge && a.bottom <= b.bottom + marge; };
      for (const e of document.querySelectorAll('.sis-volet, .sis-geste, .ft-lieu, .ft-batiment, .ft-reserve, .ft-colonne, .ft-objet, .ft-rang-tete, .ft-entre, .sis-manche, .sis-compteurs, .sis-marche li, .sis-titre, .sis-puce')) {
        if (!e.offsetParent) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.textContent.slice(0, 30));
        for (const f of e.children) if (f.offsetParent && !dans(f, e, 1)) s.push('sort de son cadre : ' + e.textContent.slice(0, 30) + ' / ' + f.textContent.slice(0, 20));
      }
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

def tous_les_volets(page, nom, largeur, hauteur):
    for v in VOLETS:
        volet(page, v)
        tient(page, largeur, hauteur, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
        touches_assez_grandes(page, f'{JEU} button'); textes_tiennent(page, f'{nom}, {v}')
        calme(page); cap(page, f'e12-fliptown-{nom}-{VOLETS.index(v) + 1}')
        if v in ('Ville', 'Réserves'):
            page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, f'e12-fliptown-{nom}-{VOLETS.index(v) + 1}-bas')
            page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = 0; }')
    volet(page, 'Piste')

def parcours(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b = TOUS[:2]
    nouvelle_partie(page, NOM, [a, b], JEU)
    police(page, 'Alfa Slab One'); insets(page); titre_tient(page)
    assert page.locator('.sis-volet').count() == 6 and page.locator('.ft-piste .ft-lieu').count() == 13
    assert totaux(page, '.lc-total') == [2, 2] and reserves(page) == [4, 2, 0, 0] and carnet(page) == []
    assert manche(page) == 'Manche 1 · tour 1 sur 5 poser la carte de poker'
    tient(page, 390, 844, ['.lc-onglets', '.sis-volets', '.sis-bandeau', '.barre-action'])
    touches_assez_grandes(page, f'{JEU} button'); textes_tiennent(page, 'plateau vide')
    cap(page, 'e12-fliptown-depart')
    rappel(page, 'shérif')

    # --- Manche 1, Camille ---
    # Tour 1 : la piste jusqu'au 3 (l'as et le 2 sont perdus), 1 étoile et une action au cimetière, jouée aussitôt
    arret(page, 2); message(page, 'Arrêt du 3, 2 arrêts sautés · + 1 ★ · une action à jouer : Cimetière.')
    assert reserves(page) == [4, 2, 1, 0] and carnet(page) == ['Cimetière'] and page.locator('.ft-piste .ft-lieu.saute').count() == 2 and entoures(page, '.ft-piste .ft-lieu') == 1
    calme(page); arret(page, 1); message(page, 'Cet arrêt est derrière toi')
    volet(page, 'Tombes'); assert entoures(page, '.ft-tombe') == 1 and page.locator('.ft-entre').count() == 12
    calme(page); tombe(page, 7); message(page, 'Cimetière · une batée · + 1 avis.')
    assert reserves(page) == [4, 2, 1, 1] and carnet(page) == [] and page.locator('.ft-entre.prise').count() == 1
    calme(page); tombe(page, 4); message(page, 'La tombe du centre est entourée dès le départ.')
    calme(page); carte(page, 'Q', 'carreau'); message(page, 'Carte de poker 1 sur 5 : Q de carreau.')
    assert manche(page) == 'Manche 1 · tour 2 sur 5 poser la carte de poker'
    # Tour 2 : la diligence du 9, braquage raté : 3 avis, 3 étoiles, pas de dollars
    volet(page, 'Badlands'); calme(page)
    page.locator('.ft-lieu[data-cible="9"]').click()
    assert 'Vaut-elle au moins 9 ?' in page.locator('.feuille').inner_text() and '3 avis de recherche, 6 ★, 4 $' in page.locator('.feuille').inner_text()
    cap(page, 'e12-fliptown-braquage')
    choisir(page, 'Raté'); message(page, 'Diligence du 9 : braquage raté · + 3 ★ · + 3 avis.')
    assert reserves(page) == [4, 2, 4, 4] and page.locator('.ft-lieu.rate').count() == 1
    calme(page); page.locator('.ft-lieu[data-cible="9"]').click(); message(page, 'Cette cible est déjà entourée.')
    carte(page, '8', 'carreau')
    # Tour 3 : la première salle de la mine : un marteau et une pépite
    volet(page, 'Mine'); assert page.locator('.ft-salle').count() == 14 and page.locator('.ft-salle.fermee').count() == 12
    calme(page); salle(page, 'm23'); message(page, 'Aucune salle entourée ne mène ici')
    calme(page); salle(page, 'm11'); message(page, 'Mine, niveau 1 · + 1 or · un marteau.')
    assert reserves(page) == [4, 3, 4, 4] and page.locator('.ft-salle.fermee').count() == 10
    carte(page, 'Q', 'pique')
    # Tour 4 : le bandana du magasin (1 dollar) et l'action de piste de la première visite : l'arrêt du 5, 12 dollars
    volet(page, 'Ville'); assert page.locator('.ft-batiment').count() == 13
    calme(page); batiment(page, 'magasin')
    assert 'Première visite : une action sur la piste en plus.' in page.locator('.feuille').inner_text()
    cap(page, 'e12-fliptown-magasin')
    choisir(page, 'Bandana'); message(page, 'Magasin général : bandana · − 1 $ · une action à jouer : Piste.')
    assert reserves(page) == [3, 3, 4, 4] and carnet(page) == ['Piste'] and entoures(page, '.ft-batiment') == 1
    volet(page, 'Piste'); calme(page); arret(page, 4); message(page, 'Arrêt du 5, 1 arrêt sauté · + 12 $.')
    assert reserves(page) == [15, 3, 4, 4] and carnet(page) == []
    carte(page, '4', 'cœur')
    # Tour 5 : trois étoiles au saloon (6 dollars), une de plus pour la première visite ; la main fait deux paires
    volet(page, 'Ville'); calme(page); batiment(page, 'saloon')
    assert page.locator('.ft-grille-nombres button:not([disabled])').count() == 7, 'avec 15 dollars : sept étoiles au plus'
    nombre(page, 3); message(page, 'Saloon · + 4 ★ · − 6 $.')
    assert reserves(page) == [9, 3, 8, 4]
    carte(page, '8', 'trèfle')
    assert manche(page) == 'Finir la manche 1 attend Hugo' and totaux(page, '.lc-total') == [11, 2]
    volet(page, 'Réserves')
    assert page.locator('.ft-colonne.ft-du-jour .ft-jouee:not(.ft-libre)').count() == 5 and 'Deux paires' in page.locator('.ft-colonne.ft-du-jour .ft-main').inner_text()
    assert page.locator('.sis-marche li.atteint').inner_text().replace('\n', ' ') == 'Deux paires 3 $ et 2 ★'
    assert score(page) == [8, 2, 1, 0, 0, 11]
    calme(page); cap(page, 'e12-fliptown-reserves')

    # --- Manche 1, Hugo ---
    onglet(page, b); assert reserves(page) == [4, 2, 0, 0]
    # Tour 1 : le croque-mort (plus d'avis au cimetière) et son action à la mine : la salle de droite, une batée
    volet(page, 'Ville'); calme(page); batiment(page, 'croque-mort'); message(page, 'Croque-mort : plus d’avis de recherche au cimetière · une action à jouer : Mine.')
    volet(page, 'Mine'); calme(page); salle(page, 'm12'); message(page, 'Mine, niveau 1 · + 1 or · une batée.')
    assert reserves(page) == [4, 3, 0, 0] and carnet(page) == []
    carte(page, '2', 'cœur')
    # Tour 2 : une tombe sans avis de recherche ; entre elle et le centre, un marteau
    volet(page, 'Tombes'); calme(page); tombe(page, 1); message(page, 'Cimetière · un marteau.')
    assert reserves(page) == [4, 3, 0, 0] and 'Ami du croque-mort' in page.locator('.ft-objet.acquis').inner_text()
    carte(page, '3', 'cœur')
    # Tour 3 : la banque, mise sur le rouge
    volet(page, 'Ville'); calme(page); batiment(page, 'banque'); choisir(page, 'Miser sur le rouge'); message(page, 'Banque : miser sur le rouge · + 1 ★ · − 4 $.')
    assert reserves(page) == [0, 3, 1, 0] and carnet(page) == ['Banque rouge']
    calme(page); batiment(page, 'banque'); assert page.locator('.feuille .action[disabled]').count() == 2; annuler_feuille(page)
    carte(page, '5', 'cœur')
    # Tour 4 : les trois cartes sont rouges, la banque paie 1 étoile (manche 1) ; puis l'as de la piste, 2 étoiles
    calme(page); puce(page, 'Banque rouge'); message(page, 'La banque paie (rouge) · + 1 ★.')
    volet(page, 'Piste'); calme(page); arret(page, 0); message(page, 'Arrêt de l’as · + 2 ★.')
    assert reserves(page) == [0, 3, 4, 0]
    carte(page, '9', 'cœur')
    # Tour 5 : l'arrêt du 2, un marteau ; cinq cœurs : couleur
    calme(page); arret(page, 1); choisir(page, 'Un marteau'); message(page, 'Arrêt du 2 · un marteau.')
    carte(page, 'K', 'cœur')
    assert manche(page) == 'Finir la manche 1 poker, pépites, dollars, shérif' and totaux(page, '.lc-total') == [11, 5]
    # Fin des tours : couleur (6 dollars, 5 étoiles), 1 pépite de la batée, 4 dollars des deux marteaux ; sans avis, libre
    calme(page); suite(page); message(page, 'Fin des tours. Hugo : couleur, + 5 ★, + 10 $, + 1 or. Au shérif.')
    assert reserves(page) == [10, 4, 9, 0] and manche(page) == 'Manche 1 · shérif attend Camille'
    assert page.locator('.sis-volet[aria-pressed="true"]').inner_text().split('\n')[-1].strip() == 'Réserves' and 'Hugo : libre.' in page.locator('.ft-regle').inner_text()
    calme(page); suite(page); message(page, 'Le shérif attend Camille.')
    # Camille : deux paires (3 dollars, 2 étoiles), 1 pépite, 2 dollars ; 4 avis : la carte du shérif, un 3, l'arrête
    onglet(page, a); assert reserves(page) == [14, 4, 10, 4] and manche(page) == 'Manche 1 · shérif à régler'
    calme(page); suite(page)
    assert 'Shérif : 4 avis de recherche' in page.locator('.feuille h2').inner_text() and page.locator('.feuille .action[disabled]').count() == 0
    cap(page, 'e12-fliptown-sherif')
    page.locator('.ft-grille-valeurs').get_by_role('button', name='3', exact=True).click(); message(page, 'Carte du shérif : 3. 1 arrêté : Camille.')
    page.wait_for_selector('.feuille .action'); assert 'Tu es arrêté' in page.locator('.feuille').inner_text()
    choisir(page, 'Payer 10 $'); message(page, 'Arrêté · − 10 $.')
    assert reserves(page) == [4, 4, 10, 4] and manche(page) == 'Manche 2 commencer' and totaux(page, '.lc-total') == [13, 13]
    assert 'Camille : arrêté, payé en dollars.' in page.locator('.ft-regle').inner_text() and 'carte : 3' in page.locator('.sis-papier').inner_text()
    calme(page); suite(page); message(page, 'Manche 2 sur 3')
    assert manche(page) == 'Manche 2 · tour 1 sur 5 poser la carte de poker'

    # --- Manche 2, Camille ---
    # Le bureau foncier : deux cases (4 dollars) qui valent 3 et 1 étoiles ; annulé, refait ; l'action au cimetière rayée
    volet(page, 'Ville'); calme(page); batiment(page, 'terres')
    assert page.locator('.feuille .bouton-plein').is_disabled()
    page.locator('.ft-terrain button').nth(0).click(); page.locator('.ft-terrain button').nth(1).click()
    assert 'Deux cases : 4 $, 4 ★.' in page.locator('.feuille').inner_text()
    cap(page, 'e12-fliptown-terres')
    page.locator('.feuille .bouton-plein').click(); page.wait_for_selector('.feuille', state='detached')
    message(page, 'Bureau foncier : 2 cases · + 4 ★ · − 4 $ · une action à jouer : Cimetière.')
    assert reserves(page) == [0, 4, 14, 4] and carnet(page) == ['Cimetière']
    annuler(page); assert reserves(page) == [4, 4, 10, 4] and carnet(page) == []
    batiment(page, 'terres'); page.locator('.ft-terrain button').nth(0).click(); page.locator('.ft-terrain button').nth(1).click()
    page.locator('.feuille .bouton-plein').click(); page.wait_for_selector('.feuille', state='detached')
    calme(page); puce(page, 'Cimetière'); message(page, 'Action rayée : Cimetière.'); assert carnet(page) == []
    # Fermer l'app et revenir : tout est là
    reprendre(page, NOM, JEU)
    assert reserves(page) == [0, 4, 14, 4] and manche(page) == 'Manche 2 · tour 1 sur 5 poser la carte de poker' and totaux(page, '.lc-total') == [16, 13]
    volet(page, 'Ville'); assert '2 cases sur 9' in page.locator('.ft-batiment[data-batiment="terres"]').inner_text() and entoures(page, '.ft-batiment') == 3
    carte(page, '2', 'trèfle')
    # La même carte ne se pose pas deux fois dans une manche
    suite(page); page.wait_for_selector('.ft-grille-valeurs'); page.locator('.ft-grille-valeurs').get_by_role('button', name='2', exact=True).click()
    assert page.locator('.ft-grille-couleurs button[aria-label="trèfle"]').is_disabled() and page.locator('.ft-grille-couleurs button:not([disabled])').count() == 3
    annuler_feuille(page)
    for v, c in [('7', 'carreau'), ('9', 'pique'), ('J', 'cœur'), ('K', 'trèfle')]: carte(page, v, c)
    volet(page, 'Réserves'); calme(page); geste(page, 'Reprendre la dernière'); message(page, 'Carte reprise')
    assert manche(page) == 'Manche 2 · tour 5 sur 5 poser la carte de poker'
    carte(page, 'K', 'trèfle')

    # --- Manche 2, Hugo ---
    onglet(page, b)
    # Deux nuits à l'hôtel (étoile d'argent à 7) et l'action aux Badlands : le poulet du 2, réussi
    volet(page, 'Ville'); calme(page); batiment(page, 'hotel'); choisir(page, 'Passer une nuit'); message(page, 'Hôtel : passer une nuit · − 2 $ · une action à jouer : Badlands.')
    calme(page); batiment(page, 'hotel'); choisir(page, 'Passer une nuit')
    assert reserves(page) == [6, 4, 9, 0] and carnet(page) == ['Badlands', 'Banque rouge'] and '2 nuits : 7 ☆' in page.locator('.ft-batiment[data-batiment="hotel"]').inner_text()
    volet(page, 'Badlands'); calme(page); cible(page, '2', 'Réussi'); message(page, 'Poulet du 2 : braquage réussi · + 2 ★ · + 1 $ · + 1 avis.')
    assert reserves(page) == [7, 4, 11, 1] and carnet(page) == ['Banque rouge']
    # Le club des prospecteurs : 2 pépites, 2 étoiles ; les cautions : la dame traquée sort, 4 dollars
    volet(page, 'Ville'); calme(page); batiment(page, 'club'); nombre(page, 2); message(page, 'Club des prospecteurs · + 2 ★ · − 2 or · une action à jouer : Badlands.')
    calme(page); batiment(page, 'cautions'); choisir(page, 'Traquer la dame'); message(page, 'Cautions : traquer la dame · + 1 ★.')
    assert reserves(page) == [7, 2, 14, 1] and carnet(page) == ['Badlands', 'Banque rouge', 'Traque Q']
    calme(page); puce(page, 'Traque Q'); choisir(page, '4 dollars'); message(page, 'Cautions · + 4 $.')
    assert reserves(page) == [11, 2, 14, 1]
    for v, c in [('A', 'pique'), ('A', 'carreau'), ('A', 'cœur'), ('7', 'trèfle'), ('7', 'pique')]: carte(page, v, c)
    assert totaux(page, '.lc-total') == [16, 14 + 2 + 1 + 7]
    # Fin des tours : Hugo a un full (7 dollars, 6 étoiles), 1 pépite, 4 dollars ; avec 1 avis il est libre
    calme(page); suite(page); message(page, 'Fin des tours. Hugo : full, + 6 ★, + 11 $, + 1 or. Au shérif.')
    assert reserves(page) == [22, 3, 20, 1]
    # Camille : rien au poker, 1 pépite, 2 dollars ; elle paie le shérif : 4 pépites, les avis restent
    onglet(page, a); assert reserves(page) == [2, 5, 14, 4]
    calme(page); suite(page); choisir(page, 'Payer le shérif : 4 pépites'); message(page, 'Shérif payé · − 4 or.')
    assert reserves(page) == [2, 1, 14, 4] and 'Camille : payé en pépites.' in page.locator('.ft-regle').inner_text()
    calme(page); suite(page); message(page, 'Manche 3 sur 3')

    # --- Manche 3 ---
    # Camille descend au fond de la mine par la gauche : 1 étoile d'argent par tombe entourée (celle du bas et le centre)
    volet(page, 'Mine'); calme(page); salle(page, 'm21'); message(page, 'Mine, niveau 2 · + 1 or · une action à jouer : Badlands.')
    calme(page); salle(page, 'm31'); message(page, 'Mine, niveau 3 · + 1 ★ · + 6 or · + 1 avis.')
    calme(page); salle(page, 'm41'); message(page, 'Mine, niveau 4 · + 1 avis.')
    assert reserves(page) == [2, 8, 15, 6] and '2 ☆' in page.locator('.ft-salle[data-salle="m41"]').inner_text() and totaux(page, '.lc-total')[0] == 15 + 0 + 4 + 2
    calme(page); cap(page, 'e12-fliptown-mine')
    tous_les_volets(page, 'grand', 390, 844)
    # Terminer avant le shérif de la troisième manche demande confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text() and 'manche 3' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    # Personne ne pose de carte : la fin des tours se demande dans les réserves, et prévient
    volet(page, 'Réserves'); calme(page); geste(page, 'Finir la manche 3')
    assert 'Il manque des cartes de poker : Camille 0 sur 5, Hugo 0 sur 5.' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Finir les tours').click(); message(page, 'Fin des tours. Camille : rien, + 2 $, + 1 or. Au shérif.')
    assert reserves(page) == [4, 9, 15, 6] and manche(page) == 'Manche 3 · shérif à régler'
    # La carte du shérif est un roi : Camille est libre
    calme(page); suite(page); page.locator('.ft-grille-valeurs').get_by_role('button', name='K', exact=True).click(); message(page, 'Carte du shérif : K. Personne n’est arrêté.')
    assert manche(page) == 'Partie finie reste à compter' and page.locator('.sis-manche').is_disabled()
    assert totaux(page, '.lc-total') == [22, 35] and score(page) == [15, 1, 4, 2, 0, 22] and 'Tenderfooted Homesteader' in page.locator('.sis-score').inner_text()
    onglet(page, b); assert reserves(page) == [26, 4, 20, 1] and score(page) == [20, 6, 2, 0, 7, 35] and 'Tenderfooted Deputy' in page.locator('.sis-score').inner_text()
    calme(page); cap(page, 'e12-fliptown-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'soleil')
    fin = scores_fin(page)
    assert fin['module'] == 'fliptown' and fin['scores'] == {'p1': 22, 'p2': 35} and fin['vainqueurs'] == ['p2'], fin
    fin_puis_detail(page, '.detail-sis')
    fiches = page.locator('.detail-sis .lc-fiche')
    assert fiches.count() == 2 and 'Poker : manche 1, couleur ; manche 2, full ; manche 3, rien.' in fiches.first.inner_text()
    assert '2 arrêts sur la piste, 1 braquage, 4 salles de la mine, 3 bâtiments, 2 tombes.' in fiches.nth(1).inner_text() and 'Objets : bandana.' in fiches.nth(1).inner_text()
    cap(page, 'e12-fliptown-detail')
    # Correction d'une partie passée : Camille avait une étoile de plus
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(f'{JEU}.ecran-fixe')
    assert page.locator('.sis-manche').is_disabled()
    volet(page, 'Réserves'); page.locator('.ft-reserve[data-reserve="etoiles"]').get_by_role('button', name='Étoiles : ajouter 1').click()
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores'] == {'p1': 23, 'p2': 35}
    nav.close()

    # Petit écran, quatre joueurs : chaque volet tient, chaque texte tient dans sa case
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, NOM, TOUS[:4], JEU)
    police(page, 'Alfa Slab One'); titre_tient(page)
    assert page.locator('.lc-onglet').count() == 4
    # La piste jusqu'au roi d'un coup : douze arrêts sautés
    arret(page, 12); message(page, 'Arrêt du roi, 12 arrêts sautés · + 6 ★ · + 3 avis.')
    # Les trois poulets : l'action au cimetière ; la mine par la droite jusqu'au fond
    volet(page, 'Badlands'); calme(page); cible(page, '2', 'Réussi'); cible(page, '3', 'Raté'); cible(page, '4', 'Réussi')
    assert carnet(page) == ['Cimetière'] and reserves(page) == [4 + 1 + 3, 2, 6 + 2 + 1 + 2, 3 + 3]
    volet(page, 'Mine')
    for s in ['m12', 'm23', 'm34', 'm45', 'm33', 'm44', 'm43']: salle(page, s)
    assert reserves(page) == [8, 2 + 1 + 1 + 2, 11 + 4 + 3, 6 + 1 + 1 + 1 + 2 + 3] and carnet(page) == ['Cimetière', 'Ville']
    # Le cimetière : quatre tombes ; la ville : pistolet puis carabine refusée faute de dollars
    volet(page, 'Tombes')
    for k in [0, 1, 2, 5]: tombe(page, k)
    assert entoures(page, '.ft-tombe') == 5 and page.locator('.ft-entre.prise').count() == 5
    volet(page, 'Ville'); calme(page); batiment(page, 'armurerie'); choisir(page, 'Pistolet')
    # fond de la mine : 3 braquages + 1 arrêt + 7 salles ; étoiles 18 + 2 (cimetière) ; dollars 8 - 3 ; or 6 + 2
    assert totaux(page, '.lc-total')[0] == (18 + 2) + (8 - 3) // 4 + (6 + 2) // 2 + 3 + 1 + 7
    for v, c in [('10', 'pique'), ('J', 'pique'), ('Q', 'pique'), ('K', 'pique'), ('A', 'pique')]: carte(page, v, c)
    volet(page, 'Réserves'); assert 'Quinte flush royale' in page.locator('.ft-colonne.ft-du-jour .ft-main').inner_text()
    tous_les_volets(page, 'petit', 320, 568)
    calme(page); page.get_by_role('button', name='Terminer la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    fete_puis_fin(page, 'soleil')
    assert scores_fin(page)['scores']['p1'] == 20 + 1 + 4 + 11
    nav.close()

def annuler_feuille(page):
    page.locator('.feuille .fermer').click(); page.wait_for_selector('.feuille', state='detached')

def principal():
    with sync_playwright() as p:
        parcours(p)
    assert not erreurs, erreurs
    print('Fliptown : tout est passé, console sans erreur.')

principal()
