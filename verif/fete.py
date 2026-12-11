# Vérification de la fête de fin de partie, jouée par Claude dans un navigateur à la taille d'un iPhone.
# Les trois scènes (confettis par défaut, feu d'artifice de Skyjo, liesse de Château Combo) : la fête part à la fin d'une partie,
# dure 3 secondes, s'efface et se retire ; elle ne part ni depuis l'historique, ni après une correction, ni avec
# « Réduire les animations » ; elle ne bloque aucun bouton. Chaque écran ne charge que le son de victoire de son jeu ;
# les seize enregistrements du dossier sons/ sont ensuite rendus hors écran et mesurés (quatorze durent 3,35 s, deux 2,35 s).
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
CAP = '/home/claude/verif/captures/'
erreurs = []
sons_charges = []   # (fichier, code) de chaque enregistrement demandé par l'app

def lancer(p, w=390, h=844, calme=False):
    nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark', locale='fr-FR', timezone_id='Europe/Paris', reduced_motion='reduce' if calme else 'no-preference')
    page = ctx.new_page()
    page.add_init_script("""window.__fete = []; addEventListener('DOMContentLoaded', () => new MutationObserver((liste) => { for (const m of liste) {
      for (const n of m.addedNodes) if (n.classList?.contains('fete')) window.__fete.push({ debut: performance.now() });
      for (const n of m.removedNodes) if (n.classList?.contains('fete')) window.__fete.at(-1).fin = performance.now();
      if (m.type === 'attributes' && m.target.classList.contains('fete') && m.target.classList.contains('fondu')) window.__fete.at(-1).fondu ??= performance.now();
    } }).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'], subtree: true }));""")
    page.on('console', lambda m: erreurs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: erreurs.append(f'pageerror: {e}'))
    page.on('response', lambda r: sons_charges.append((r.url.rsplit('/', 1)[-1], r.status)) if '/sons/' in r.url else None)
    return nav, ctx, page

def joueur(page, nom):
    page.get_by_role('button', name='Nouveau joueur').first.click()
    page.fill('#nom-joueur', nom)
    page.get_by_role('button', name='Créer le joueur').click()
    page.wait_for_selector('.voile', state='detached')

def nouvelle_partie(page, recherche, noms, attente):
    page.click('.onglets [data-onglet="jeux"]'); page.fill('#recherche', recherche); page.locator('.tuile').first.click()
    page.get_by_role('button', name='Nouvelle partie').click()
    for nom in noms: page.locator('.puce-joueur', has_text=nom).click()
    page.get_by_role('button', name='Commencer la partie').click(); page.wait_for_selector(attente)

def saisir(page, valeurs):
    for v in valeurs:
        for c in str(abs(v)): page.keyboard.press(c)
        if v < 0: page.keyboard.press('-')
        page.keyboard.press('Enter')

def suivre_fete(page, scene, prefixe):
    """La fête vient de partir : la photographier, mesurer sa durée, vérifier qu'elle se retire."""
    page.wait_for_selector('.ecran-fin')
    assert page.locator('.fete').count() == 1, f'{prefixe} : pas de fête'
    assert page.locator(f'.fete.fete-{scene}').count() == 1, f'{prefixe} : scène attendue « {scene} »'
    assert page.evaluate("getComputedStyle(document.querySelector('.fete')).pointerEvents") == 'none'
    for i, attente in enumerate([450, 1000, 1000]):     # vers 0,5 s, 1,5 s et 2,6 s
        page.wait_for_timeout(attente); page.screenshot(path=f'{CAP}{prefixe}-{i + 1}.png')
    page.wait_for_selector('.fete', state='detached', timeout=5000)
    t = page.evaluate('window.__fete.at(-1)')
    fondu, fin = t['fondu'] - t['debut'], t['fin'] - t['debut']
    # « debut » est relevé à la fin de la tâche qui affiche l'écran de fin : quelques dizaines de ms après le vrai départ.
    assert 2880 <= fondu <= 3150, f'{prefixe} : fondu à {fondu:.0f} ms'
    assert 3330 <= fin <= 3650, f'{prefixe} : retirée à {fin:.0f} ms'
    assert 430 <= fin - fondu <= 520, f'{prefixe} : fondu de {fin - fondu:.0f} ms'
    page.screenshot(path=f'{CAP}{prefixe}-4-apres.png')
    return round(fondu), round(fin)

COURTS = {'artifice', 'carillon'}

def mesurer_sons(p):
    """Rend chaque son de victoire hors écran et mesure sa durée et son niveau."""
    nav = p.chromium.launch(channel='chrome'); page = nav.new_page()
    page.goto(URL); page.wait_for_selector('.tuile')
    mesures = page.evaluate("""async () => {
      const sortie = {};
      for (const nom of ['applaudissements', 'foule', 'artifice', 'train', 'rames', 'oiseaux', 'pieces', 'foret', 'bolide', 'fusee', 'gong', 'rugissement', 'dragon', 'tonnerre', 'carillon', 'grelots', 'tirage', 'fin']) {
        let hors;
        window.AudioContext = function () { hors = new OfflineAudioContext(1, 44100 * 4, 44100); return hors; };
        const sons = await import('./js/socle/sons.js?mesure=' + nom);
        sons.jouer(nom);
        if (!['tirage', 'fin'].includes(nom)) { if (!(await sons.sonPret(nom))) throw new Error('enregistrement absent : ' + nom); await new Promise((r) => setTimeout(r, 50)); }
        const rendu = await hors.startRendering();
        const x = rendu.getChannelData(0);
        let crete = 0, dernier = 0, somme = 0;
        for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > crete) crete = a; if (a > 0.01) dernier = i; somme += a * a; }
        const tranche = (a, b) => { let s = 0; for (let i = Math.floor(a * 44100); i < Math.floor(b * 44100); i++) s += x[i] * x[i]; return Math.sqrt(s / ((b - a) * 44100)); };
        sortie[nom] = { crete: +crete.toFixed(3), fin: +(dernier / 44100).toFixed(2), debut: +tranche(0, 0.5).toFixed(3), milieu: +tranche(0.8, 1.3).toFixed(3), suite: +tranche(2.3, 2.8).toFixed(3), queue: +tranche(3.45, 3.95).toFixed(4) };
      }
      return sortie;
    }""")
    nav.close()
    print('Sons :', mesures)
    reference = {nom: mesures.pop(nom) for nom in ['tirage', 'fin']}   # sons déjà validés par Yanis : repère de niveau
    for nom, m in mesures.items():
        assert 0.15 <= m['crete'] <= 1.0, f'{nom} : niveau de crête {m["crete"]}'
        if nom in COURTS:   # pas rallongés : la source du feu d'artifice manque au projet, le carillon est pris presque en entier
            assert 1.5 <= m['fin'] <= 2.6, f'{nom} : se termine à {m["fin"]} s'
        else:               # rallongés d'une seconde avec la fête (11 décembre 2026) : le son vit encore après 2,3 s et s'éteint avec l'image
            assert 2.9 <= m['fin'] <= 3.4, f'{nom} : se termine à {m["fin"]} s'
            assert m['suite'] > 0.01, f'{nom} : plus rien après 2,3 s : {m}'
        assert m['milieu'] > 0.02 and m['queue'] < 0.005, f'{nom} : {m}'
    return mesures

def principal():
  with sync_playwright() as p:
    nav, ctx, page = lancer(p)
    page.goto(URL); page.wait_for_selector('.tuile')
    page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo', 'Inès']: joueur(page, nom)
    assert page.locator('.fete').count() == 0

    # ——— Château Combo : liesse ———
    nouvelle_partie(page, 'chateau combo', ['Camille', 'Hugo', 'Inès'], '.grille-cc')
    saisir(page, [6, 4, 8, 3, 10, 5, 7, 4, 2, 2]); saisir(page, [5, 9, 4, 7, 6, 8, 3, 5, 4, 1]); saisir(page, [3, 3, 6, 2, 7, 5, 4, 4, 2]); page.keyboard.press('0')
    page.get_by_role('button', name='Terminer la partie').click()
    print('Château Combo :', suivre_fete(page, 'liesse', 'f1-chateau'))
    assert page.locator('.fete .personnage').count() == 0
    # la fête ne repart pas : détail, retour, puis correction
    page.get_by_role('button', name='Voir le détail').click(); page.wait_for_selector('.detail-cc')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin'); page.wait_for_timeout(300)
    assert page.locator('.fete').count() == 0, 'la fête repart au retour du détail'
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.grille-cc')
    page.get_by_role('button', name='Enregistrer la correction').click(); page.wait_for_selector('.ecran-fin'); page.wait_for_timeout(300)
    assert page.locator('.fete').count() == 0, 'la fête repart après une correction'
    # un bouton reste utilisable pendant la fête : rejouer aussitôt retire le calque
    page.get_by_role('button', name='Rejouer avec les mêmes joueurs').click(); page.wait_for_selector('.grille-cc')
    saisir(page, [1] * 10); saisir(page, [2] * 10); saisir(page, [3] * 9); page.keyboard.press('3')
    page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.fete')
    page.get_by_role('button', name='Fermer').click(); page.wait_for_timeout(200)
    assert page.locator('.fete').count() == 0, 'la fête reste après la fermeture de l’écran de fin'

    # ——— Skyjo : feu d'artifice ———
    nouvelle_partie(page, 'skyjo', ['Camille', 'Hugo'], '.feuille-score')
    for n in range(1, 4):
        saisir(page, [40, 12]); page.locator('.puce-clos', has_text='Hugo').click()
        if n < 3:
            page.get_by_role('button', name=f'Valider la manche {n}').click()
            page.locator('.sous-titre-jeu .titre-jeu', has_text=f'Manche {n + 1}').wait_for()
    page.get_by_role('button', name='Terminer la partie').click()
    print('Skyjo :', suivre_fete(page, 'artifice', 'f2-skyjo'))
    page.get_by_role('button', name='Fermer').click()

    # ——— Un jeu au total de fin de partie dont la fiche demande les confettis (Pickomino) ———
    nouvelle_partie(page, 'pickomino', ['Camille', 'Hugo'], '.scores')
    saisir(page, [41, 58]); page.get_by_role('button', name='Terminer la partie').click()
    print('Pickomino :', suivre_fete(page, 'confettis', 'f3-confettis'))

    # ——— Depuis l'historique : pas de fête ———
    page.get_by_role('button', name='Fermer').click()
    page.click('.onglets [data-onglet="historique"]'); page.locator('.ligne-partie').first.click(); page.wait_for_timeout(400)
    assert page.locator('.fete').count() == 0, 'la fête part depuis l’historique'
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    ctx.close(); nav.close()

    # ——— « Réduire les animations » : le son seulement, pas d'animation ———
    nav, ctx, page = lancer(p, calme=True)
    page.goto(URL); page.wait_for_selector('.tuile'); page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo']: joueur(page, nom)
    nouvelle_partie(page, 'pickomino', ['Camille', 'Hugo'], '.scores')
    saisir(page, [41, 58]); page.get_by_role('button', name='Terminer la partie').click(); page.wait_for_selector('.ecran-fin'); page.wait_for_timeout(300)
    assert page.locator('.fete').count() == 0, 'animations réduites : la fête s’affiche quand même'
    ctx.close(); nav.close()

    # ——— Petit écran ———
    nav, ctx, page = lancer(p, 375, 667)
    page.goto(URL); page.wait_for_selector('.tuile'); page.click('.onglets [data-onglet="joueurs"]')
    for nom in ['Camille', 'Hugo']: joueur(page, nom)
    nouvelle_partie(page, 'chateau combo', ['Camille', 'Hugo'], '.grille-cc')
    saisir(page, [6, 4, 8, 3, 10, 5, 7, 4, 2, 2]); saisir(page, [5, 9, 4, 7, 6, 8, 3, 5, 4]); page.keyboard.press('1')
    page.get_by_role('button', name='Terminer la partie').click()
    print('Château Combo, petit écran :', suivre_fete(page, 'liesse', 'f4-chateau-petit'))
    ctx.close(); nav.close()

    mesurer_sons(p)
    # Un écran ne charge que le son de son jeu : ici Château Combo (foule), Skyjo (artifice) et Pickomino (applaudissements).
    attendus = {'applaudissements.mp3', 'artifice.mp3', 'foule.mp3'}
    assert {nom for nom, code in sons_charges if code == 200} == attendus, sons_charges
    assert all(code == 200 for _, code in sons_charges), sons_charges
    assert not erreurs, erreurs
    print('Fête de fin de partie : tout est passé, console sans erreur.')

principal()
