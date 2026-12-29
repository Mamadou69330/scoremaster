# Three Sisters (étape 12, famille 3), joué par Claude dans un navigateur à la taille d'un iPhone : la feuille entière
# en cinq volets. À deux : planter, arroser, récolter deux courges voisines (marchandises, étoile, crocus au carnet),
# jouer les actions du carnet, finir le tracteur, provisions, marché, compost, manches, pluie, annulation, reprise après
# rechargement, fin (25 à 0), détail, correction. Puis à quatre sur petit écran : chaque volet tient, chaque texte tient
# dans sa case. Totaux recalculés ici, à la main.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot D : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-d.py'), encoding='utf-8').read().rsplit('\nprincipal()', 1)[0], 'lot-d.py', 'exec'), globals())

JEU = '.jeu-three-sisters'
VOLETS = ['Jardin', 'Vivaces', 'Verger et rucher', 'Remise', 'Réserves']

def onglet(page, nom): page.locator('.lc-onglet', has_text=nom).click()
def annuler(page): page.get_by_role('button', name='Annuler', exact=True).click()
def volet(page, nom):
    page.locator('.sis-volet', has_text=nom).click()
    assert page.locator('.sis-volet[aria-pressed="true"]').inner_text().replace('\n', ' ') == nom
def zone(page, z): page.locator('.sis-zone').nth(z - 1).click()
def plant(page, sorte, k): page.locator(f'.sis-plant.{sorte}').nth(k).click()
def arroser(page, z): page.get_by_role('button', name=f'Arroser la zone {z}', exact=True).click()
def piste(page, nom): page.locator(f'.sis-piste[data-piste="{nom}"]').click()
def outil(page, nom): page.locator(f'.sis-outil[data-outil="{nom}"]').click()
def geste(page, texte): page.locator('.sis-geste', has_text=texte).first.click()
def carnet(page): return page.locator('.sis-puce').all_inner_texts()
def reserves(page): return [int(t) for t in page.locator('.sis-compteurs b').all_inner_texts()]
def cochees(page, selecteur): return page.locator(f'{selecteur} .sis-boite.cochee').count()
def manche(page): return page.locator('.sis-manche').inner_text().replace('\n', ' ')
def score(page): return [int(t) for t in page.locator('.sis-papier .sis-score dd').all_inner_texts()]

def textes_tiennent(page, nom):
    """Aucun texte ne sort de sa case, de son bouton ou de l'écran."""
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const dans = (e, cadre, marge = 0.5) => { const a = e.getBoundingClientRect(), b = cadre.getBoundingClientRect(); return a.left >= b.left - marge && a.right <= b.right + marge && a.top >= b.top - marge && a.bottom <= b.bottom + marge; };
      for (const e of document.querySelectorAll('.sis-boite .sis-dans')) if (e.offsetParent && !dans(e, e.parentElement, -1)) s.push('case : ' + e.textContent);
      for (const e of document.querySelectorAll('.sis-sous')) if (e.offsetParent && e.textContent && !dans(e, e.parentElement, 3)) s.push('sous la case : ' + e.textContent);
      for (const e of document.querySelectorAll('.sis-lien, .sis-volet, .sis-geste, .sis-outil, .sis-piste, .sis-manche, .sis-compteurs, .sis-zone, .sis-plant, .sis-marche li, .sis-titre')) {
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
        calme(page); cap(page, f'e12-sisters-{nom}-{VOLETS.index(v) + 1}')
        if v == 'Jardin':
            for z in (2, 4, 6):
                zone(page, z); textes_tiennent(page, f'{nom}, zone {z}'); touches_assez_grandes(page, f'{JEU} button')
                if z == 2: cap(page, f'e12-sisters-{nom}-zone2')
            zone(page, 1)

def parcours(p):
    nav, ctx, page = lancer(p)
    joueurs(page, TOUS[:4])
    a, b = TOUS[:2]
    nouvelle_partie(page, 'three sisters', [a, b], JEU)
    police(page, 'Grandstander'); insets(page); titre_tient(page)
    assert page.locator('.sis-volet').count() == 5 and page.locator('.sis-zone').count() == 6
    # Zone 1 : trois courges (4, 3 et 1 cases) reliées par quatre vivaces, trois pieds de maïs et de haricots
    assert page.locator('.sis-ronde .sis-plant.courge').count() == 3 and page.locator('.sis-ronde .sis-lien').count() == 4
    assert [page.locator('.sis-plant.courge').nth(k).locator('.sis-boite').count() for k in range(3)] == [4, 3, 1]
    assert page.locator('.sis-ronde .sis-lien b').all_inner_texts() == ['Jonq.', 'Croc.', 'Hort.', 'Iris']
    assert page.locator('.sis-pieds .sis-pied').count() == 3 and page.locator('.sis-plant.mais .sis-boite').count() == 12 and page.locator('.sis-plant.haricot .sis-boite').count() == 6
    assert [page.locator('.sis-zone').nth(z).get_attribute('aria-pressed') for z in range(6)] == ['true'] + ['false'] * 5
    zone(page, 2); assert page.locator('.sis-pieds .sis-pied').count() == 5 and page.locator('.sis-plant.courge').count() == 1
    zone(page, 3); assert page.locator('.sis-pieds .sis-pied').count() == 4 and page.locator('.sis-plant.courge').count() == 2
    zone(page, 1)
    tient(page, 390, 844, ['.lc-onglets', '.sis-volets', '.sis-zones', '.sis-gestes', '.sis-ronde', '.sis-pieds', '.sis-bandeau', '.barre-action'])
    touches_assez_grandes(page, f'{JEU} button'); textes_tiennent(page, 'jardin vide')
    rappel(page, 'jardin')
    assert carnet(page) == [] and 'rien pour l’instant' in page.locator('.sis-carnet').inner_text() and reserves(page) == [0, 1]
    assert manche(page) == 'Manche 1 sur 8 puis Remise'
    calme(page); cap(page, 'e12-sisters-vide')

    # Camille plante deux maïs et deux courges en zone 1, puis arrose
    arroser(page, 1); message(page, 'Rien à arroser en zone 1')
    plant(page, 'mais', 1); plant(page, 'mais', 2); plant(page, 'courge', 0); plant(page, 'courge', 1)
    assert cochees(page, '.sis-plant.mais') == 2 and cochees(page, '.sis-plant.courge') == 2
    plant(page, 'mais', 1); message(page, 'Déjà planté')
    plant(page, 'haricot', 1); message(page, 'Ce haricot attend que son maïs ait deux cases')
    assert page.locator('.sis-plant.haricot.attend').count() == 3
    arroser(page, 1)
    assert cochees(page, '.sis-plant.mais') == 4 and cochees(page, '.sis-plant.courge') == 4 and page.locator('.sis-plant.haricot.attend').count() == 1
    assert page.locator('.sis-zone').first.locator('.sis-pastille').inner_text() == '4'
    calme(page); plant(page, 'haricot', 1)
    # Deuxième arrosage : la courge de trois cases et le haricot sont récoltés ; 1 point, 2 marchandises
    arroser(page, 1); message(page, 'Récolte : 1 haricot, 1 courge · + 2 marchandises.')
    assert totaux(page, '.lc-total') == [1, 0] and reserves(page) == [2, 1] and carnet(page) == []
    # Troisième : deux maïs (6 points), la courge de quatre cases (3 marchandises : la cinquième est une étoile), et le crocus
    calme(page); arroser(page, 1); message(page, 'Récolte : 2 maïs, 1 courge · + 3 marchandises · Une étoile : une action bonus · À jouer : Crocus.')
    assert totaux(page, '.lc-total') == [7, 0] and reserves(page) == [5, 1] and carnet(page) == ['Étoile', 'Crocus']
    assert page.locator('.sis-lien.fait b').all_inner_texts() == ['Croc.'] and page.locator('.sis-plant.recolte').count() == 5
    plant(page, 'courge', 0); message(page, 'Déjà récolté')
    calme(page); cap(page, 'e12-sisters-jardin')
    arroser(page, 1); message(page, 'Rien à arroser en zone 1')

    # Le carnet : le crocus (2 composts), puis l'étoile dépensée en framboise (3 marchandises)
    volet(page, 'Vivaces'); assert page.locator('.sis-piste').count() == 6
    calme(page); piste(page, 'crocus'); message(page, '+ 2 compost.')
    assert carnet(page) == ['Étoile'] and reserves(page) == [5, 3] and cochees(page, '.sis-piste[data-piste="crocus"]') == 1
    volet(page, 'Verger et rucher'); assert page.locator('.sis-piste').count() == 8 and page.locator('.sis-piste.verrou').count() == 3
    calme(page); piste(page, 'miel'); message(page, 'La ruche d’abord')
    calme(page); piste(page, 'framboises'); message(page, '+ 3 marchandises.')
    assert carnet(page) == [] and reserves(page) == [8, 3] and totaux(page, '.lc-total') == [7, 0]
    # Annuler rend l'étoile et reprend la framboise ; on la rejoue
    annuler(page); assert carnet(page) == ['Étoile'] and reserves(page) == [5, 3]
    calme(page); piste(page, 'framboises'); assert reserves(page) == [8, 3]
    # La remise : le tracteur, six cases, 18 points
    volet(page, 'Remise'); assert page.locator('.sis-outil').count() == 15
    for _ in range(6): outil(page, 'tracteur')
    message(page, 'Tracteur : outil fini.')
    assert totaux(page, '.lc-total') == [25, 0] and page.locator('.sis-outil.fini').count() == 1 and cochees(page, '.sis-outil[data-outil="tracteur"]') == 6
    calme(page); outil(page, 'tracteur'); message(page, 'Tracteur : outil fini.')
    assert cochees(page, '.sis-outil[data-outil="tracteur"]') == 6
    # Les réserves : provisions (étoile de la dixième marchandise), marché à 12 marchandises (1 vivace, 1 compost), compost dépensé
    volet(page, 'Réserves')
    assert page.locator('.sis-grille.marchandises .sis-grain').count() == 120 and page.locator('.sis-grille.marchandises .sis-grain.etoile').count() == 24 and page.locator('.sis-grille.compost .sis-grain').count() == 40
    assert page.locator('.sis-grille.marchandises .sis-grain.plein').count() == 8 and page.locator('.sis-marche li.atteint .num').inner_text() == '4 et plus'
    calme(page); geste(page, '1 compost et 4 marchandises'); message(page, '+ 4 marchandises · + 1 compost · Une étoile : une action bonus.')
    assert reserves(page) == [12, 4] and carnet(page) == ['Étoile']
    calme(page); geste(page, 'Aller au marché'); message(page, 'Marché, ligne « 4 et plus » · + 1 compost · À jouer : Vivace.')
    assert reserves(page) == [12, 5] and carnet(page) == ['Étoile', 'Vivace']
    calme(page); geste(page, 'Dépenser 1'); assert reserves(page) == [12, 4] and page.locator('.sis-grain.depense').count() == 1
    assert page.locator('.sis-geste', has_text='Pelle').count() == 0
    assert score(page) == [7, 0, 0, 0, 18, 25]
    # Rayer à la main l'action Vivace qu'on ne jouera pas
    page.locator('.sis-puce', has_text='Vivace').click(); assert carnet(page) == ['Étoile']
    page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = e.scrollHeight; }'); cap(page, 'e12-sisters-score'); page.locator('.sis-corps').evaluate('(e) => { e.scrollTop = 0; }')

    # Manche suivante : la pluie. Hugo plante en zone 2 et laisse pleuvoir
    page.locator('.sis-manche').click(); message(page, 'Manche 2 sur 8. Elle finira par : Pluie.')
    assert manche(page) == 'Manche 2 sur 8 puis Pluie'
    onglet(page, b); assert page.locator('.sis-volet[aria-pressed="true"]').inner_text() == 'Réserves' and reserves(page) == [0, 1] and carnet(page) == []
    volet(page, 'Jardin'); assert page.locator('.sis-geste.du-jour').inner_text() == 'Pluie'
    calme(page); geste(page, 'Pluie'); message(page, 'Rien à arroser : aucun plant en terre')
    zone(page, 2); plant(page, 'mais', 0); plant(page, 'courge', 0)
    calme(page); geste(page, 'Pluie'); message(page, 'Pluie sur les six zones.')
    assert cochees(page, '.sis-plant.mais') == 2 and cochees(page, '.sis-plant.courge') == 2 and totaux(page, '.lc-total') == [25, 0]
    tous_les_volets(page, 'grand', 390, 844)

    # Reprise après rechargement : tout est là, plus rien à annuler
    reprendre(page, 'three sisters', JEU); insets(page)
    assert totaux(page, '.lc-total') == [25, 0] and reserves(page) == [12, 4] and carnet(page) == ['Étoile'] and manche(page) == 'Manche 2 sur 8 puis Pluie'
    assert cochees(page, '.sis-plant.mais') == 8 and page.locator('.sis-lien.fait').count() == 1
    annuler(page); message(page, 'Rien à annuler')
    # Terminer avant la huitième manche : confirmation
    page.get_by_role('button', name='Terminer la partie').click()
    assert 'Terminer avant la fin' in page.locator('.fenetre').inner_text() and 'manche 2' in page.locator('.fenetre').inner_text()
    page.locator('.fenetre').get_by_role('button', name='Annuler').click(); page.wait_for_selector('.fenetre', state='detached')
    for _ in range(6): calme(page); page.locator('.sis-manche').click()
    assert manche(page) == 'Manche 8 sur 8 puis Pluie' and page.locator('.sis-manche').is_disabled()
    calme(page); cap(page, 'e12-sisters-fin')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'feuilles')
    fin = scores_fin(page)
    assert fin['module'] == 'three-sisters' and fin['scores'] == {'p1': 25, 'p2': 0} and fin['vainqueurs'] == ['p1'], fin
    fin_puis_detail(page, '.detail-sis')
    fiches = page.locator('.detail-sis .lc-fiche')
    assert fiches.count() == 2 and 'Outils finis : tracteur.' in fiches.first.inner_text() and 'Jardin : 2 maïs, 1 haricot, 2 courges. Verger : 1 fruit.' in fiches.first.inner_text()
    assert 'Vivaces finies : aucune.' in fiches.nth(1).inner_text() and '12 marchandises, 4 compost restant.' in fiches.first.inner_text()
    cap(page, 'e12-sisters-detail')
    # Correction d'une partie passée : Hugo avait fini sa fourche (1 point)
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector(f'{JEU}.ecran-fixe')
    assert page.locator('.sis-manche').is_disabled()
    onglet(page, b); volet(page, 'Remise'); outil(page, 'fourche')
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    assert scores_fin(page)['scores'] == {'p1': 25, 'p2': 1}
    nav.close()

    # Petit écran, quatre joueurs : chaque volet tient, chaque texte tient dans sa case
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, 'three sisters', TOUS[:4], JEU)
    assert page.locator('.lc-onglet').count() == 4
    # La ruche finie ouvre le rucher ; la pelle finie montre son bouton
    volet(page, 'Verger et rucher')
    for _ in range(5): piste(page, 'ruche')
    message(page, 'Ruche finie')
    assert page.locator('.sis-piste.verrou').count() == 0 and carnet(page) == ['Fruit', 'Fruit', 'Fruit']
    calme(page); piste(page, 'essaim'); assert totaux(page, '.lc-total')[0] == 3
    for _ in range(2): piste(page, 'pommes')
    assert totaux(page, '.lc-total')[0] == 6 and carnet(page) == ['Fruit']
    volet(page, 'Remise'); outil(page, 'pelle'); outil(page, 'pelle')
    volet(page, 'Réserves'); assert page.locator('.sis-geste', has_text='Pelle').count() == 1
    calme(page); geste(page, 'Pelle'); message(page, 'Il faut 3 composts')
    tous_les_volets(page, 'petit', 320, 568)
    calme(page); page.get_by_role('button', name='Terminer la partie').click()
    page.locator('.fenetre').get_by_role('button', name='Terminer').click()
    fete_puis_fin(page, 'feuilles')
    assert scores_fin(page)['scores']['p1'] == 3 + 3 + 1
    nav.close()

def principal():
    with sync_playwright() as p:
        parcours(p)
    assert not erreurs, erreurs
    print('Three Sisters : tout est passé, console sans erreur.')

principal()
