# Vérification des thèmes tirés du catalogue (étape 6), jouée par Claude dans un navigateur à la taille d'un iPhone.
# - les cinq jeux d'essai ouvrent leur écran dans le thème de leur fiche : police de titre chargée, motif d'en-tête, rien ne déborde ;
# - les cinq familles de scènes de fête (train, voilier, envol, pièces, feuilles) se jouent, avec leur enregistrement ;
# - les huit scènes de la fin de l'étape 6 (bolide, fusée, soleil, bête, dragon, ver des sables, lanternes, neige) se jouent dans le thème de leur jeu ;
# - le nombre de manches se change en cours de partie ; les bornes de joueurs du catalogue refusent une tablée trop petite.
# Les scènes et le nombre de manches sont essayés sur un catalogue retouché à la volée (aucun fichier n'est modifié).
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import json
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs, sons = [], []

ESSAIS = {  # retouches du catalogue pour l'essai : cinq courses à 3 points, une scène chacune
    'les-aventuriers-du-rail': {'fond': '#1F3F6B', 'accent': '#F2C14E', 'police': 'alfa-slab', 'motif': 'rails', 'fete': 'train'},
    'abyss': {'fond': '#0E3A4A', 'accent': '#7FE0D8', 'police': 'almendra', 'motif': 'vagues', 'fete': 'navire'},
    'wyrmspan': {'fond': '#3A2A5E', 'accent': '#F0A83A', 'police': 'playfair', 'motif': 'oiseaux', 'fete': 'envol'},
    'splendor': {'fond': '#5A1F2A', 'accent': '#F2C14E', 'police': 'playfair', 'motif': 'pieces', 'fete': 'pieces'},
    'cascadia': {'fond': '#DDE8D2', 'accent': '#2E6B3A', 'clair': True, 'police': 'bricolage', 'motif': 'branche', 'fete': 'feuilles'},
    'terraforming-mars': {'fond': '#7A2A12', 'accent': '#F28B5B', 'police': 'orbitron', 'motif': 'planete', 'fete': 'confettis'},
}

FIN_ETAPE_6 = {  # les huit scènes de la séance 17, jouées dans le vrai thème de la fiche : seul le compteur devient une course à 3 points
    'downforce': ('Downforce', 'vehicule'), 'eclipse': ('Eclipse', 'vaisseau'), 'camel-up': ('Camel Up', 'soleil'), 'ark-nova': ('Ark Nova', 'creature'),
    'flamecraft': ('Flamecraft', 'dragon'), 'dune-imperium': ('Dune : Imperium', 'ver'), 'tokaido': ('Tokaido', 'lanternes'), 'pingouins': ('Pingouins', 'neige'),
}

def retoucher(route):
    jeux = json.loads(open('donnees/catalogue.json', encoding='utf-8').read())
    for j in jeux:
        if j['id'] in ESSAIS:
            j.update(gabarit='seuil', seuil=3, theme=ESSAIS[j['id']], joueurs=[2, 5]); j.pop('lignes', None)
        if j['id'] in FIN_ETAPE_6:
            assert j['theme']['fete'] == FIN_ETAPE_6[j['id']][1], j['id']
            j.update(gabarit='seuil', seuil=3, joueurs=[2, 5]); j.pop('lignes', None); j.pop('equipes', None)
        if j['id'] == '6-qui-prend':
            j.pop('seuil', None); j['nbManches'] = 3
    route.fulfill(status=200, content_type='application/json', body=json.dumps(jeux, ensure_ascii=False))

def cap(page, nom): page.screenshot(path=f'{CAP}{nom}.png')

def joueur(page, nom):
    page.get_by_role('button', name='Nouveau joueur').first.click()
    page.fill('#nom-joueur', nom)
    page.get_by_role('button', name='Créer le joueur').click()
    page.wait_for_selector('.voile', state='detached')

def ouvrir(page, recherche, noms):
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', recherche); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in noms:
        puce = page.locator('.puce-joueur', has_text=nom)  # absent si le joueur est déjà à table (dernière tablée du jeu)
        if puce.count() and 'coche' not in (puce.first.get_attribute('class') or ''): puce.first.click()

def commencer(page):
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector('.jeu-gabarit')

def theme_pose(page, quoi, police):
    etat = page.evaluate("""async (police) => {
      await document.fonts.load(`700 25px '${police}'`); await document.fonts.ready;
      const titre = document.querySelector('.entete-jeu .titre');
      const motif = getComputedStyle(document.querySelector('.entete-jeu'), '::after').backgroundImage;
      const b = titre.getBoundingClientRect();
      return { jeu: document.documentElement.dataset.jeu, famille: getComputedStyle(titre).fontFamily, chargee: document.fonts.check(`25px '${police}'`),
               motif: motif.startsWith('url("data:image/svg+xml'), deborde: document.documentElement.scrollWidth > innerWidth, titreLarge: b.right > innerWidth - 40 || b.left < 40,
               rayon: document.querySelector('.pave button') ? getComputedStyle(document.querySelector('.pave button')).borderRadius : 'sans pavé' };
    }""", police)
    assert etat['jeu'], f'{quoi} : thème non posé'
    assert police in etat['famille'] and etat['chargee'], f'{quoi} : police {police} absente ({etat})'
    assert etat['motif'], f'{quoi} : motif d’en-tête absent'
    assert not etat['deborde'] and not etat['titreLarge'], f'{quoi} : {etat}'
    assert etat['rayon'] not in ('0px', ''), f'{quoi} : touches du pavé sans arrondi'

def abandonner(page):
    page.get_by_role('button', name='Menu du jeu').click()
    b = page.get_by_role('button', name='Abandonner la partie'); b.click()
    page.get_by_role('button', name='Toucher encore pour abandonner').click() if page.get_by_role('button', name='Toucher encore pour abandonner').count() else b.click()
    page.wait_for_selector('.jeu-gabarit', state='detached')

def principal():
  with sync_playwright() as p:
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris', service_workers='block')  # sans service worker : le catalogue retouché doit passer
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    page.on('response', lambda r: sons.append((r.url.rsplit('/', 1)[-1], r.status)) if '/sons/' in r.url else None)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Ana', 'Hugo', 'Lina']: joueur(page, nom)

    # ——— Les cinq jeux d'essai, dans le thème de leur fiche ———
    for recherche, police, nom in [('6 qui', 'Grandstander', 't1-6-qui-prend'), ('Carcassonne', 'Almendra', 't2-carcassonne'), ('Catan', 'Playfair Display', 't3-catan'),
                                   ('Wingspan', 'Playfair Display', 't4-wingspan'), ('Hanabi', 'Kaisei Decol', 't5-hanabi')]:
        if recherche == 'Catan':  # Catan se joue à 3 ou 4 : une tablée de deux est refusée, avec les bornes du catalogue
            ouvrir(page, recherche, ['Ana', 'Hugo'])
            page.get_by_role('button', name='Commencer la partie').click()
            page.locator('.message', has_text='Catan se joue de 3 à 6 joueurs.').first.wait_for(timeout=4000)
            page.goto(URL); page.wait_for_selector('.tuile')
        ouvrir(page, recherche, ['Ana', 'Hugo', 'Lina']); commencer(page)
        theme_pose(page, recherche, police); cap(page, nom)
        abandonner(page)
        page.click('.onglets [data-onglet="jeux"]') if page.locator('.onglets').is_visible() else page.go_back()
        page.goto(URL); page.wait_for_selector('.tuile')

    # ——— Catalogue retouché : scènes de fête et nombre de manches ———
    page.route('**/donnees/catalogue.json', retoucher)
    page.goto(URL); page.wait_for_selector('.tuile')
    for recherche, police, scene in [('Aventuriers du Rail', 'Alfa Slab One', 'train'), ('Abyss', 'Almendra', 'navire'), ('Wyrmspan', 'Playfair Display', 'envol'),
                                     ('Splendor', 'Playfair Display', 'pieces'), ('Cascadia', 'Bricolage Grotesque', 'feuilles'), ('Terraforming', 'Orbitron', 'confettis')]:
        ouvrir(page, recherche, ['Ana', 'Hugo']); commencer(page)
        theme_pose(page, recherche, police)
        for _ in range(3): page.get_by_role('button', name='Ajouter un point à Ana').click()
        page.get_by_role('button', name='Terminer la partie').click()
        page.wait_for_selector(f'.fete.fete-{scene}'); page.wait_for_timeout(1050); cap(page, f's-{scene}')
        nb = page.locator('.fete > *').count()
        assert nb > 0, f'{scene} : scène vide'
        page.wait_for_selector('.fete', state='detached', timeout=4000)
        page.goto(URL); page.wait_for_selector('.tuile')
    # Les huit scènes de la fin de l'étape 6 : chacune est bien celle du jeu, elle n'est pas vide, et rien ne déborde pendant qu'elle joue.
    for recherche, scene in FIN_ETAPE_6.values():
        ouvrir(page, recherche, ['Ana', 'Hugo']); commencer(page)
        for _ in range(3): page.get_by_role('button', name='Ajouter un point à Ana').click()
        page.get_by_role('button', name='Terminer la partie').click()
        page.wait_for_selector(f'.fete.fete-{scene}')
        for i, attente in enumerate([450, 600, 650]):
            page.wait_for_timeout(attente); cap(page, f's-{scene}-{i + 1}')
            assert page.evaluate('document.documentElement.scrollWidth') <= 390, f'{scene} : la page déborde pendant la fête'
        assert page.locator('.fete > *').count() > 0, f'{scene} : scène vide'
        assert page.evaluate("getComputedStyle(document.querySelector('.fete')).pointerEvents") == 'none'
        page.wait_for_selector('.fete', state='detached', timeout=4000)
        page.goto(URL); page.wait_for_selector('.tuile')
    attendus = {'train.mp3', 'rames.mp3', 'oiseaux.mp3', 'pieces.mp3', 'foret.mp3'}
    recus = {f for f, code in sons if code in (200, 206, 304)}
    assert attendus <= recus, f'sons non chargés : {attendus - recus}'

    # Nombre de manches : 3 dans la fiche, ramené à 2 après deux manches → la partie se termine.
    ouvrir(page, '6 qui', ['Ana', 'Hugo']); commencer(page)
    for manche in (1, 2):
        for v in ('5', '7', '3'):  # la dernière tablée du jeu (trois joueurs) est reprise
            page.keyboard.press(v); page.keyboard.press('Enter')
        page.get_by_role('button', name=f'Valider la manche {manche}').click()
        page.get_by_role('button', name=f'Valider la manche {manche + 1}').wait_for()  # l'enregistrement est asynchrone
    page.get_by_role('button', name='3 manches', exact=False).click(); cap(page, 'm-manches-modifier')
    page.locator('.feuille .pave button', has_text='1').first.click()
    page.get_by_role('button', name='Enregistrer', exact=True).click()
    page.locator('.message', has_text='2 manches sont déjà jouées').first.wait_for(timeout=4000)
    page.locator('.feuille').get_by_role('button', name='Effacer le dernier chiffre').click()
    page.locator('.feuille .pave button', has_text='2').first.click()
    page.get_by_role('button', name='Enregistrer', exact=True).click()
    page.wait_for_selector('.voile', state='detached')
    assert '2 manches' in page.locator('.sous-titre-jeu').inner_text()
    page.get_by_role('button', name='Terminer la partie').click()
    page.wait_for_selector('.ecran-fin'); cap(page, 'm-fin')

    graves = [e for e in erreurs if 'Service Worker' not in e and 'Hors-ligne indisponible' not in e]  # le service worker est bloqué par cette vérification
    assert not graves, graves
    nav.close()
    print('Thèmes du catalogue, scènes de fête et nombre de manches : tout est passé.')

principal()
