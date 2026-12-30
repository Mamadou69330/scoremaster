# Vraiment Très Futé ! et Clever Cubed (étape 12, famille 3), joués par Claude dans un navigateur à la taille d'un iPhone :
# la feuille entière de chaque jeu. Chaque marque est rejouée par un petit simulateur écrit à part de l'app, d'après
# les photos des feuilles : il enchaîne les primes, tient la liste des « ? » à placer et compte les points ; l'app et
# lui doivent dire la même feuille et le même total à chaque pas. Les totaux clés sont aussi recalculés à la main.
# Vraiment Très Futé ! à quatre : cercles puis croix jaunes, colonne d'argent, sommes bleues qui ne remontent pas,
# paires vertes (jusqu'à un total négatif), seuils roses, pistes, « ? » à placer ou à retirer, annulation, reprise après
# rechargement, manches, fin, détail, correction ; puis seul sur petit écran.
# Clever Cubed à trois : primes entre les rangs jaunes, cases teintées du turquoise, bleu des deux côtés du 7, brun qui
# ne revient pas en arrière, rose à la moitié ou à l'étoile, jokers, mêmes vérifications ; puis à quatre sur petit écran.
# Avec un nom en argument, un seul : vraiment, cubed.
# Avant de lancer : servir l'app sur http://localhost:8765/ ; les captures vont dans /home/claude/verif/captures/.
import copy, math, os, sys
from playwright.sync_api import sync_playwright

# Les aides de parcours sont celles du lot B : on lit son fichier sans lancer ses parcours.
ICI = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(ICI, 'lot-b.py'), encoding='utf-8').read().rsplit('\ndef king(p):', 1)[0], 'lot-b.py', 'exec'), globals())

# --- Le simulateur : ce que les deux feuilles ont en commun ---

class Feuille:
    """Une feuille rejouée à part de l'app. Les classes filles donnent les zones, les primes et les points."""
    ZONES, PISTES, P_MANCHE = [], {}, {}
    def __init__(self): self.attente, self.jouees = [], {nom: 0 for nom in self.PISTES}
    def primes(self, manche):
        p = dict(self.primes_zones())
        for n, g in self.P_MANCHE.items():
            if manche >= n: p[f'manche:{n}'] = g
        gagnees = list(p.values())
        for nom, (genre, ronds, fin) in self.PISTES.items():
            if gagnees.count(genre) >= ronds: p[f'piste:{nom}'] = fin
        return p
    def suite(self, avant, manche):
        """Les primes nouvelles depuis « avant » : les « ? » attendent d'être placés."""
        nouvelles = [g for k, g in self.primes(manche).items() if k not in avant]
        self.attente += [g for g in nouvelles if g[0] == '?']
        return nouvelles
    def marquer(self, manche, zone, v=None):
        avant = self.primes(manche)
        self.inscrire(zone, v)
        if f'?{zone}' in self.attente: self.attente.remove(f'?{zone}')
        elif '?noir' in self.attente: self.attente.remove('?noir')
        return self.suite(avant, manche)
    def manche_suivante(self, manche): return self.suite(self.primes(manche), manche + 1)
    def compte(self, manche, genre): return list(self.primes(manche).values()).count(genre)
    def gagnes(self, manche, nom): return min(self.PISTES[nom][1], self.compte(manche, self.PISTES[nom][0]))
    def decompte(self, manche):
        d = self.points()
        d['renard'] = self.compte(manche, 'renard') * max(0, min(d[z] for z in self.ZONES))
        return d
    def total(self, manche): return sum(self.decompte(manche).values())

def feuille_lue(page, id_joueur):
    return page.evaluate("(id) => import('./js/contexte.js').then((m) => m.app.depot.parties()[0].detail.feuilles[id])", id_joueur)
def rangee(page, zone): return page.locator(f'.tf-rangee[data-zone="{zone}"]')
def ouvrir_rangee(page, zone):
    if rangee(page, zone).get_attribute('aria-pressed') != 'true': rangee(page, zone).click()
def rangee_visible(page, zone):
    """La rangée choisie est entière dans la partie de la feuille qui se voit, au-dessus du bandeau."""
    ok = page.evaluate("""(z) => { const r = document.querySelector(`.tf-rangee[data-zone="${z}"]`).getBoundingClientRect(), c = document.querySelector('.tf-corps').getBoundingClientRect(); return r.top >= c.top - 1 && r.bottom <= c.bottom + 1; }""", zone)
    assert ok, f'la rangée {zone} est cachée'
def piste(page, nom): return page.locator(f'.fu-piste[data-piste="{nom}"]')
def ronds(page, nom): return (piste(page, nom).locator('.tf-rond.gagne').count(), piste(page, nom).locator('.tf-rond.utilise').count())
def en_attente(page): return [t.strip() for t in page.locator('.tf-en-attente').all_inner_texts()]

def accord(page, sim, manche, id_joueur, position):
    """L'app et le simulateur disent la même feuille, la même liste de primes à placer et le même total."""
    page.wait_for_timeout(120)
    lue = feuille_lue(page, id_joueur)
    assert sim.pareil(lue), (lue, vars(sim))
    assert lue['primes'] == sim.attente, (lue['primes'], sim.attente)
    assert totaux(page, '.lc-total')[position] == sim.total(manche), (totaux(page, '.lc-total'), sim.decompte(manche))

def textes_tiennent(page, nom):
    """Aucun texte ne sort de sa case, de son bouton ou de l'écran."""
    souci = page.evaluate("""() => {
      const s = [];
      if (document.documentElement.scrollWidth > innerWidth) s.push('débordement horizontal');
      const corps = document.querySelector('.tf-corps');
      if (corps.scrollWidth > corps.clientWidth + 1) s.push('la feuille défile en largeur : ' + corps.scrollWidth + ' pour ' + corps.clientWidth);
      const dans = (e, cadre, marge) => { const a = e.getBoundingClientRect(), b = cadre.getBoundingClientRect(); return a.left >= b.left - marge && a.right <= b.right + marge && a.top >= b.top - marge && a.bottom <= b.bottom + marge; };
      for (const e of document.querySelectorAll('.lc-onglet, .tf-bande, .tf-manche, .fu-piste, .tf-zone-tete, .tf-case, .vf-nombre, .tf-petite, .tf-total, .tf-score, .tf-colonne, .tf-aide, .tf-dessus > span, .tf-quoi, .fu-somme, .cc-mode, .cc-cote, .tf-en-attente, .tf-invite, .cc-aide-bleue')) {
        if (!e.offsetParent) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) s.push('déborde : ' + e.className + ' ' + e.textContent.slice(0, 30));
      }
      const bande = document.querySelector('.tf-bande'), renards = document.querySelector('.tf-renards');
      if (!dans(renards, bande, 1)) s.push('le compteur de renards sort de la bande des manches');
      return s;
    }""")
    assert not souci, f'{nom} : {souci}'

# --- Vraiment Très Futé ! ---

VF_RANGS = ['jaune', 'bleu', 'vert', 'rose']
VF_P_ARGENT = ['plus', '?jaune', 'renard', '?bleu', '?vert', '?rose']
VF_JAUNE = [(0, 1, 3), (0, 3, 6), (1, 0, 1), (1, 2, 2), (2, 1, 4), (2, 3, 3), (3, 0, 2), (3, 2, 5), (4, 1, 5), (4, 3, 4)]   # rang, colonne, nombre
VF_P_JR = ['?bleu', 'retour', '?jaune', '?vert', '?rose']
VF_P_JC = ['relance', 'plus', '?argent', 'renard']
VF_P_BLEU = {2: 'retour', 3: '?jaune', 5: 'plus', 6: 'relance', 7: '?rose', 9: 'renard', 10: 'retour', 12: '?vert'}
VF_FOIS = [2, 2, 2, 1, 3, 3, 3, 2, 3, 1, 4, 1]
VF_P_VERT = {2: 'relance', 4: '?bleu', 5: 'retour', 7: 'renard', 8: '?argent', 9: 'plus', 11: '?rose', 12: '?jaune'}
VF_SEUILS = [0, 0, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6]
VF_P_ROSE = {3: 'relance', 4: 'retour', 5: 'plus', 6: '?vert', 7: '?jaune', 8: 'renard', 9: '?argent', 10: 'relance', 11: '?bleu', 12: '?jaune'}

class FeuilleVF(Feuille):
    ZONES = ['argent', 'jaune', 'bleu', 'vert', 'rose']
    PISTES = {'relances': ('relance', 6, 'renard'), 'retours': ('retour', 6, '?rose'), 'plus': ('plus', 6, '?argent')}
    P_MANCHE = {1: 'relance', 2: 'plus', 3: 'retour', 4: '?noir'}
    def __init__(self):
        super().__init__()
        self.argent, self.jaune, self.bleu, self.vert, self.rose = set(), [0] * 10, [], [], []
    def primes_zones(self):
        p = {}
        for c in range(6):
            if all((rang, c + 1) in self.argent for rang in VF_RANGS): p[f'a{c}'] = VF_P_ARGENT[c]
        for r in range(5):
            if all(self.jaune[i] for i, (rang, _, _) in enumerate(VF_JAUNE) if rang == r): p[f'jr{r}'] = VF_P_JR[r]
        for k in range(4):
            if all(self.jaune[i] for i, (_, col, _) in enumerate(VF_JAUNE) if col == k): p[f'jc{k}'] = VF_P_JC[k]
        for n, g in VF_P_BLEU.items():
            if len(self.bleu) >= n: p[f'b{n}'] = g
        for n, g in VF_P_VERT.items():
            if len(self.vert) >= n: p[f'v{n}'] = g
        for n, g in VF_P_ROSE.items():
            if len(self.rose) >= n and self.rose[n - 1] >= VF_SEUILS[n - 1]: p[f'r{n}'] = g
        return p
    def inscrire(self, zone, v):
        if zone == 'argent': self.argent.add(v)
        elif zone == 'jaune': self.jaune[v] += 1
        else: getattr(self, zone).append(v)
    def ecrits_verts(self): return [v * VF_FOIS[i] for i, v in enumerate(self.vert)]
    def points(self):
        e = self.ecrits_verts()
        return {
            'argent': sum([0, 2, 4, 7, 11, 16, 22][sum(1 for (rang, _) in self.argent if rang == r)] for r in VF_RANGS),
            'jaune': [0, 3, 10, 21, 36, 55, 75, 96, 118, 141, 165][self.jaune.count(2)],
            'bleu': [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78][len(self.bleu)],
            'vert': sum(e[2 * k] - e[2 * k + 1] for k in range(len(e) // 2)),
            'rose': sum(self.rose),
        }
    def pareil(self, lue):
        return (sorted(lue['argent']) == sorted(6 * VF_RANGS.index(rang) + n - 1 for (rang, n) in self.argent)
                and (lue['jaune'], lue['bleu'], lue['vert'], lue['rose']) == (self.jaune, self.bleu, self.vert, self.rose))

def case_argent(page, rang, n): return page.locator(f'.vf-case[data-rang="{rang}"]').nth(n - 1)
def nombre_jaune(page, i): return page.locator('.vf-nombre').nth(i)

def marquer_vf(page, sim, manche, zone, v):
    if zone == 'argent': case_argent(page, *v).click()
    elif zone == 'jaune': nombre_jaune(page, v).click()
    else:
        ouvrir_rangee(page, zone)
        page.get_by_role('button', name=f'Somme de {v}' if zone == 'bleu' else f'Dé de {v}', exact=True).click()
    return sim.marquer(manche, zone, v)

def vraiment(p):
    nav, ctx, page = lancer(p)
    noms = TOUS[:4]
    joueurs(page, noms)
    nouvelle_partie(page, ('très futé', 'vraiment-tres-fute'), noms, '.jeu-vf')   # la recherche « très futé » rend les deux feuilles
    police(page, 'Grandstander'); insets(page); titre_tient(page)
    # La feuille, comme sur les photos
    assert page.locator('.tf-manche').count() == 4 and page.locator('.tf-manche.en-jeu .tf-chiffre').inner_text() == '1'
    assert [t.strip() for t in page.locator('.vf-case').all_inner_texts()] == ['1', '2', '3', '4', '5', '6'] * 4
    assert [t.strip() for t in page.locator('.vf-nombre').all_inner_texts()] == [str(n) for (_, _, n) in VF_JAUNE]
    assert page.locator('.tf-petite').count() == 36 and page.locator('.fu-piste').count() == 3 and page.locator('.fu-piste .tf-rond').count() == 18
    assert [t.strip().split()[-1] for t in page.locator('.tf-rangee[data-zone="vert"] .tf-petite').all_inner_texts()] == [f'×{m}' for m in VF_FOIS]
    assert [t.strip().split()[-1] if t.strip() else '' for t in page.locator('.tf-rangee[data-zone="rose"] .tf-petite').all_inner_texts()] == ['', ''] + [f'≥{s}' for s in VF_SEUILS[2:]]
    assert page.locator('.tf-prime[data-genre="renard"]').count() == 7   # cinq sur la feuille, un au bout des relances, un au compteur
    tient(page, 390, 844, ['.lc-onglets', '.tf-bande', '.tf-pistes', '.tf-duo', '.tf-rangees', '.tf-saisie', '.barre-action']); sans_defilement(page, '.tf-corps')
    textes_tiennent(page, 'feuille vierge')
    assert min(hauteurs(page, '.vf-case')) >= 26 and min(hauteurs(page, '.vf-nombre')) >= 24, (min(hauteurs(page, '.vf-case')), min(hauteurs(page, '.vf-nombre')))
    rappel(page, 'Chaque renard vaut')
    cap(page, 'vf1-vide')

    onglet(page, 'Yanis')
    y, manche = FeuilleVF(), 1
    # Jaune : le 1 et le 2 de la première colonne, entourés : une relance ; puis le 2 du même rang que le 1 : un retour
    marquer_vf(page, y, manche, 'jaune', 2); assert marquer_vf(page, y, manche, 'jaune', 6) == ['relance']; message(page, 'Prime : une relance')
    assert nombre_jaune(page, 2).get_attribute('data-etat') == '1' and page.locator('.tf-score').all_inner_texts() == ['0', '0']
    calme(page); assert marquer_vf(page, y, manche, 'jaune', 3) == ['retour']; message(page, 'Prime : un retour')
    accord(page, y, manche, 'p4', 3)
    # Un second toucher barre le 1 : une croix, 3 points, et rien de plus
    calme(page); assert marquer_vf(page, y, manche, 'jaune', 2) == []
    assert nombre_jaune(page, 2).get_attribute('data-etat') == '2' and page.locator('.tf-score').all_inner_texts() == ['0', '3']
    assert 'Croix suivantes : 10 · 21 · 36' in page.locator('.tf-zone[data-zone="jaune"] .tf-aide').inner_text()
    # Un troisième toucher efface le nombre ; « Annuler » le rend
    nombre_jaune(page, 2).click(); message(page, 'Nombre effacé'); page.wait_for_timeout(120)
    assert feuille_lue(page, 'p4')['jaune'][2] == 0
    annuler(page); accord(page, y, manche, 'p4', 3)
    # Argent : la colonne des 3 dans les quatre couleurs : un renard
    calme(page)
    for rang in VF_RANGS[:3]: assert marquer_vf(page, y, manche, 'argent', (rang, 3)) == []
    assert marquer_vf(page, y, manche, 'argent', ('rose', 3)) == ['renard']; message(page, 'Prime : un renard')
    assert page.locator('.vf-case.cochee').count() == 4 and page.locator('.tf-score').all_inner_texts() == ['8', '3']
    accord(page, y, manche, 'p4', 3)
    # Bleu : 9, 9 (case 2 : un retour), 9 (case 3 : un « ? » jaune, qui attend dans le bandeau)
    calme(page)
    assert [marquer_vf(page, y, manche, 'bleu', 9) for _ in range(3)] == [[], ['retour'], ['?jaune']]
    assert y.attente == ['?jaune'] and len(en_attente(page)) == 1 and 'jaune' in en_attente(page)[0]
    accord(page, y, manche, 'p4', 3)
    calme(page); cap(page, 'vf2-prime-a-placer')
    # Une somme plus grande que la précédente est éteinte, et refusée
    ouvrir_rangee(page, 'bleu')
    assert page.locator('.fu-somme').count() == 11 and page.locator('.fu-somme.refusee').count() == 3
    page.get_by_role('button', name='Somme de 11', exact=True).click(); message(page, 'une somme ne dépasse jamais la précédente')
    tient(page, 390, 844, ['.tf-saisie', '.barre-action']); textes_tiennent(page, 'bandeau bleu')
    cap(page, 'vf3-bleu')
    rangee(page, 'bleu').click()
    # Le « ? » jaune se place en barrant le 2 du bas : deux croix, 10 points
    calme(page); marquer_vf(page, y, manche, 'jaune', 6)
    assert y.attente == [] and page.locator('.tf-en-attente').count() == 0; accord(page, y, manche, 'p4', 3)
    # Vert : 6 puis 1 : 12 - 2 = 10 ; la case 2 donne une relance
    marquer_vf(page, y, manche, 'vert', 6); assert marquer_vf(page, y, manche, 'vert', 1) == ['relance']
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="vert"] .tf-dessus span').all_inner_texts()] == ['10', '·', '·', '·', '·', '·']
    # Rose : 5, 3, 1 (la case demande 2 : prime perdue), 6 (la case demande 3 : un retour)
    calme(page)
    assert [marquer_vf(page, y, manche, 'rose', v) for v in (5, 3, 1, 6)] == [[], [], [], ['retour']]
    assert page.locator('.tf-rangee[data-zone="rose"] .tf-prime.perdue').count() == 1 and page.locator('.tf-rangee[data-zone="rose"] .tf-prime.gagnee').count() == 1
    # À la main : argent 4 × 2 = 8, jaune deux croix = 10, bleu trois cases = 6, vert 10, rose 5 + 3 + 1 + 6 = 15, un renard de 6 : 55
    d = y.decompte(manche)
    assert (d['argent'], d['jaune'], d['bleu'], d['vert'], d['rose'], d['renard']) == (8, 10, 6, 10, 15, 6) and y.total(manche) == 55, d
    accord(page, y, manche, 'p4', 3)
    assert page.locator('.tf-renards').inner_text().split() == ['1', '×', '6'] and page.locator('.tf-score').all_inner_texts() == ['8', '10']
    assert page.locator('.tf-total').all_inner_texts() == ['6', '10', '15']
    # Pistes : trois relances (manche 1, colonne jaune, vert 2), trois retours (rang jaune, bleu 2, rose 4), aucun dé en plus
    assert (y.gagnes(manche, 'relances'), y.gagnes(manche, 'retours'), y.gagnes(manche, 'plus')) == (3, 3, 0)
    assert ronds(page, 'relances') == (3, 0) and ronds(page, 'retours') == (3, 0) and ronds(page, 'plus') == (0, 0)
    piste(page, 'relances').click(); piste(page, 'relances').click(); piste(page, 'retours').click()
    assert ronds(page, 'relances') == (1, 2) and ronds(page, 'retours') == (2, 1)
    calme(page); piste(page, 'plus').click(); message(page, 'Pas de dé en plus à jouer')
    # Effacer la dernière case rose, puis « Annuler » ; décocher une case d'argent par un second toucher
    ouvrir_rangee(page, 'rose'); page.get_by_role('button', name='Effacer la dernière case rose').click(); page.wait_for_timeout(120)
    assert feuille_lue(page, 'p4')['rose'] == [5, 3, 1]
    annuler(page); accord(page, y, manche, 'p4', 3)
    case_argent(page, 'bleu', 3).click(); assert totaux(page, '.lc-total')[3] == 55 - 2 - 6   # la croix, et le renard perdu
    annuler(page); accord(page, y, manche, 'p4', 3)
    calme(page); cap(page, 'vf4-yanis')
    reprendre(page, ('très futé', 'vraiment-tres-fute'), '.jeu-vf'); insets(page)
    onglet(page, 'Yanis'); accord(page, y, manche, 'p4', 3)
    assert ronds(page, 'relances') == (1, 2) and ronds(page, 'retours') == (2, 1)

    # Les autres joueurs. Camille : deux sommes et trois dés roses. Hugo : une paire verte qui coûte 10 points.
    c, hu, i = FeuilleVF(), FeuilleVF(), FeuilleVF()
    onglet(page, 'Camille')
    for s in (12, 12): marquer_vf(page, c, manche, 'bleu', s)
    for v in (6, 6, 6): marquer_vf(page, c, manche, 'rose', v)
    accord(page, c, manche, 'p1', 0); assert c.total(manche) == 3 + 18
    onglet(page, 'Hugo')
    marquer_vf(page, hu, manche, 'vert', 1); marquer_vf(page, hu, manche, 'vert', 6)
    accord(page, hu, manche, 'p2', 1); assert hu.total(manche) == -10
    assert page.locator('.lc-onglet').nth(1).locator('.lc-total').inner_text() == '−10' and page.locator('.tf-rangee[data-zone="vert"] .tf-total').inner_text() == '−10'
    textes_tiennent(page, 'total négatif')
    onglet(page, 'Inès')
    for rang in ('jaune', 'bleu'): marquer_vf(page, i, manche, 'argent', (rang, 1))
    accord(page, i, manche, 'p3', 2)
    # Manches : chacun reçoit la prime de la manche ; à la manche 4, un « ? » noir à placer où l'on veut
    for attendue, texte in ((2, 'chacun reçoit un dé en plus'), (3, 'chacun reçoit un retour'), (4, 'chacun reçoit une marque au choix')):
        calme(page); page.get_by_role('button', name='Manche suivante').click(); message(page, f'Manche {attendue} : {texte}')
        for f in (y, c, hu, i): f.manche_suivante(manche)
        manche = attendue
    assert page.locator('.tf-manche.en-jeu .tf-chiffre').inner_text() == '4' and page.get_by_role('button', name='Terminer la partie').count() == 1
    assert i.attente == ['?noir'] and 'au choix' in en_attente(page)[0]
    # Inès le place en argent (la colonne des 1 n'est pas finie) ; Hugo le retire d'un toucher ; Yanis l'écrit en bleu
    marquer_vf(page, i, manche, 'argent', ('vert', 1)); assert i.attente == []; accord(page, i, manche, 'p3', 2)
    onglet(page, 'Hugo'); calme(page); page.locator('.tf-en-attente').click(); message(page, 'Prime retirée'); hu.attente.remove('?noir'); accord(page, hu, manche, 'p2', 1)
    onglet(page, 'Yanis'); marquer_vf(page, y, manche, 'bleu', 4); assert y.attente == []; accord(page, y, manche, 'p4', 3)
    assert ronds(page, 'plus') == (1, 0) and ronds(page, 'retours') == (3, 1)
    attendus = [f.total(manche) for f in (c, hu, i, y)]
    assert totaux(page, '.lc-total') == attendus, (totaux(page, '.lc-total'), attendus)
    tient(page, 390, 844, ['.tf-duo', '.tf-rangees', '.tf-saisie', '.barre-action']); sans_defilement(page, '.tf-corps'); textes_tiennent(page, 'manche 4')
    calme(page); cap(page, 'vf5-manche-4')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['module'] == 'vraiment-tres-fute' and fin['scores'] == dict(zip(['p1', 'p2', 'p3', 'p4'], attendus)) and fin['vainqueurs'] == ['p4'] and fin['detail']['manche'] == 4, (fin, attendus)
    cap(page, 'vf6-fin')
    fin_puis_detail(page, '.detail-tf')
    texte = page.locator('.detail-tf').inner_text()
    assert '1 renard' in texte and 'Vert : 12, 2' in texte and 'Bleu : 9, 9, 9, 4' in texte and '−10' in texte, texte
    cap(page, 'vf7-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-vf')
    onglet(page, 'Hugo'); marquer_vf(page, hu, manche, 'rose', 4)
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p2'] == hu.total(manche)
    ctx.close(); nav.close()

    # Petit écran, seul : six manches ; la feuille défile, le bandeau et les boutons restent à l'écran
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:1])
    nouvelle_partie(page, ('très futé', 'vraiment-tres-fute'), TOUS[:1], '.jeu-vf')
    titre_tient(page)
    assert page.locator('.tf-manche').count() == 6 and page.locator('.lc-onglet').count() == 1
    s = FeuilleVF()
    marquer_vf(page, s, 1, 'bleu', 12); marquer_vf(page, s, 1, 'vert', 6); marquer_vf(page, s, 1, 'jaune', 0); marquer_vf(page, s, 1, 'argent', ('rose', 6))
    accord(page, s, 1, 'p1', 0)
    tient(page, 320, 568, ['.lc-onglets', '.tf-saisie', '.barre-action']); textes_tiennent(page, 'petit écran')
    calme(page); cap(page, 'vf8-solo-petit')
    ouvrir_rangee(page, 'bleu'); tient(page, 320, 568, ['.tf-saisie', '.barre-action']); rangee_visible(page, 'bleu'); textes_tiennent(page, 'petit écran, bandeau bleu'); cap(page, 'vf9-solo-petit-bleu')
    rangee(page, 'bleu').click(); ouvrir_rangee(page, 'rose'); tient(page, 320, 568, ['.tf-saisie', '.barre-action']); rangee_visible(page, 'rose'); textes_tiennent(page, 'petit écran, bandeau rose')
    # Arrêt avant la dernière manche, par le bouton du menu
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'confettis')
    assert scores_fin(page)['scores'] == {'p1': s.total(1)}
    ctx.close(); nav.close()

# --- Clever Cubed ---

CC_P_HAUT = ['relance', 'joker', '?rose', 'plus', '?turquoise', 'renard']
CC_P_BAS = ['joker', '?turquoise', '?bleu', '?brun', '?jaune', 'plus']
CC_TEINTES = [6, 5, 3, 2, 1]
CC_P_TR = ['renard', 'plus', '?brun', '?turquoise']
CC_P_TC = ['?brun', '?rose', '?jaune', 'joker', '?bleu', 'relance']
CC_ETOILES = [3, 6, 9, 13, 17, 22]
CC_P_BLEU = {'gauche': {2: 'joker', 3: '?jaune', 5: '?rose', 6: 'plus'}, 'droite': {2: 'relance', 3: '?brun', 5: '?turquoise', 6: 'renard'}}
CC_BRUNES = [1, 5, 3, 4, 2, 6, 4, 5, 2, 1, 6, 3]
CC_P_BRUN = {1: 'joker', 2: '?rose', 4: 'relance', 5: '?turquoise', 7: 'plus', 8: '?bleu', 10: '?jaune', 11: 'renard'}
CC_ET_ROSE = [0, 1, 2, 2, 1, 2, 2, 1, 3, 2, 2, 3]
CC_P_ROSE = {2: 'relance', 3: '?bleu', 4: 'plus', 5: 'joker', 6: '?jaune', 7: '?brun', 8: 'relance', 9: 'renard', 10: '?bleu', 11: '?turquoise', 12: '?noir'}

class FeuilleCC(Feuille):
    ZONES = ['jaune', 'turquoise', 'bleu', 'brun', 'rose']
    PISTES = {'relances': ('relance', 7, 'renard'), 'jokers': ('joker', 7, '?rose'), 'plus': ('plus', 7, '?brun')}
    P_MANCHE = {1: 'relance', 2: 'plus', 3: 'joker', 4: '?noir'}
    def __init__(self):
        super().__init__()
        self.jaune, self.turquoise, self.gauche, self.droite, self.brun, self.rose = set(), set(), [], [], [], []   # cases (rang, nombre) comptées à partir de 1
    def primes_zones(self):
        p = {}
        for c in range(1, 7):
            if (1, c) in self.jaune and (2, c) in self.jaune: p[f'jh{c}'] = CC_P_HAUT[c - 1]
        for c in range(1, 7):
            if (2, c) in self.jaune and (3, c) in self.jaune: p[f'jb{c}'] = CC_P_BAS[c - 1]
        for r in range(1, 5):
            if all((r, c) in self.turquoise for c in range(1, CC_TEINTES[r - 1] + 1)): p[f'tr{r}'] = CC_P_TR[r - 1]
        for c in range(1, 7):
            if all((r, c) in self.turquoise for r in range(1, 6) if c <= CC_TEINTES[r - 1]): p[f'tc{c}'] = CC_P_TC[c - 1]
        for cote in ('gauche', 'droite'):
            for n, g in CC_P_BLEU[cote].items():
                if len(getattr(self, cote)) >= n: p[f'b{cote}{n}'] = g
        for n, g in CC_P_BRUN.items():
            if n in self.brun and n + 1 in self.brun: p[f'n{n}'] = g
        for n, g in CC_P_ROSE.items():
            if len(self.rose) >= n and self.rose[n - 1][1] == 'prime': p[f'r{n}'] = g
        return p
    def inscrire(self, zone, v):
        if zone in ('jaune', 'turquoise'): getattr(self, zone).add(v)
        elif zone == 'bleu': getattr(self, v[0]).append(v[1])
        elif zone == 'brun': self.brun.append(v)
        else: self.rose.append((v[0], 'prime' if not self.rose else v[1]))
    def ecrits_roses(self): return [math.ceil(de / 2) if mode == 'prime' else de * CC_ET_ROSE[i] for i, (de, mode) in enumerate(self.rose)]
    def points(self):
        nombres = self.gauche + self.droite
        return {
            'jaune': sum([0, 2, 6, 12, 20, 30, 42][sum(1 for (r, _) in self.jaune if r == rang)] for rang in (1, 2, 3)),
            'turquoise': sum([0, 1, 3, 6, 10, 15, 21][sum(1 for (r, _) in self.turquoise if r == rang)] for rang in (1, 2, 3, 4, 5)),
            'bleu': sum(CC_ETOILES[len(cote) - 1] for cote in (self.gauche, self.droite) if cote) + 4 * sum(1 for v in nombres if v <= 4 or v >= 10),
            'brun': [0, 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90][len(self.brun)],
            'rose': sum(self.ecrits_roses()),
        }
    def pareil(self, lue):
        cases = lambda croix: sorted(6 * (r - 1) + n - 1 for (r, n) in croix)
        return (sorted(lue['jaune']) == cases(self.jaune) and sorted(lue['turquoise']) == cases(self.turquoise) and lue['bleu'] == {'gauche': self.gauche, 'droite': self.droite}
                and lue['brun'] == [n - 1 for n in self.brun] and [(e['de'], e['mode']) for e in lue['rose']] == self.rose)

def case_cc(page, zone, rang, n): return page.locator(f'.tf-zone[data-zone="{zone}"] .cc-case').nth(6 * (rang - 1) + n - 1)
def case_brune(page, n): return page.locator('.cc-brune').nth(n - 1)
COTES = {'gauche': 'À gauche', 'droite': 'À droite'}

def marquer_cc(page, sim, manche, zone, v):
    if zone in ('jaune', 'turquoise'): case_cc(page, zone, *v).click()
    elif zone == 'brun': case_brune(page, v).click()
    elif zone == 'bleu':
        ouvrir_rangee(page, 'bleu')
        page.get_by_role('button', name=f'{COTES[v[0]]} : {v[1]}', exact=True).click()
    else:
        ouvrir_rangee(page, 'rose')
        if sim.rose:
            voulu = page.locator('.cc-mode').nth(0 if v[1] == 'prime' else 1)
            if voulu.get_attribute('aria-pressed') != 'true': voulu.click()
        else: assert page.locator('.cc-mode').count() == 1, 'la première case rose n’offre que la moitié'
        page.get_by_role('button', name=f'Dé de {v[0]}', exact=True).click()
    return sim.marquer(manche, zone, v)

def cubed(p):
    nav, ctx, page = lancer(p)
    noms = TOUS[:3]
    joueurs(page, noms)
    nouvelle_partie(page, 'clever cubed', noms, '.jeu-cc')
    police(page, 'Grandstander'); insets(page); titre_tient(page)
    # La feuille, comme sur le dessin et la capture de l'éditeur
    assert page.locator('.tf-manche').count() == 5 and page.locator('.fu-piste .tf-rond').count() == 21
    assert [t.strip() for t in piste(page, 'jokers').locator('.tf-rond').all_inner_texts()] == ['3', '4', '5', '6', '?', '?', '?']
    assert page.locator('.tf-zone[data-zone="jaune"] .cc-case').count() == 18 and page.locator('.cc-case.grise').count() == 6
    assert page.locator('.tf-zone[data-zone="turquoise"] .cc-case').count() == 30 and page.locator('.cc-case.teintee').count() == 17
    assert [t.strip() for t in page.locator('.cc-brune').all_inner_texts()] == [str(n) for n in CC_BRUNES]
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="bleu"] .tf-dessus span').all_inner_texts()] == ['22', '17', '13', '9', '6', '3', '', '3', '6', '9', '13', '17', '22']
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="rose"] .tf-dessus span').all_inner_texts()] == [''] + [f'×{e}' for e in CC_ET_ROSE[1:]]
    assert page.locator('.tf-prime[data-genre="renard"]').count() == 7   # cinq sur la feuille, un au bout des relances, un au compteur
    tient(page, 390, 844, ['.lc-onglets', '.tf-bande', '.tf-pistes', '.tf-zone[data-zone="jaune"]', '.tf-saisie', '.barre-action'])
    textes_tiennent(page, 'feuille vierge')
    assert min(hauteurs(page, '.cc-case')) >= 28, min(hauteurs(page, '.cc-case'))
    rappel(page, 'Chaque renard vaut')
    cap(page, 'cc1-vide')

    onglet(page, 'Inès')
    n, manche = FeuilleCC(), 1
    # Jaune : les 6 des rangs I et III, puis celui du milieu : il ferme les deux primes de sa colonne
    assert marquer_cc(page, n, manche, 'jaune', (1, 6)) == [] and marquer_cc(page, n, manche, 'jaune', (3, 6)) == []
    assert marquer_cc(page, n, manche, 'jaune', (2, 6)) == ['renard', 'plus']; message(page, 'Primes : un renard, un dé en plus')
    assert [t.strip() for t in page.locator('.cc-jaune .tf-colonne').all_inner_texts()] == ['2', '2', '2']
    accord(page, n, manche, 'p3', 2)
    # Turquoise : le premier rang entier : 21 points, un renard (le rang) et une relance (la colonne des 6)
    calme(page)
    for k in range(1, 6): assert marquer_cc(page, n, manche, 'turquoise', (1, k)) == []
    assert marquer_cc(page, n, manche, 'turquoise', (1, 6)) == ['renard', 'relance']; message(page, 'Primes : un renard, une relance')
    assert [t.strip() for t in page.locator('.cc-turquoise .tf-colonne').all_inner_texts()] == ['21', '0', '0', '0', '0']
    accord(page, n, manche, 'p3', 2)
    cap(page, 'cc2-grilles')
    # Bleu : à gauche 6 puis 5 (un joker), puis un 7 (un « ? » jaune) ; le bandeau n'offre que la suite et le 7
    calme(page); ouvrir_rangee(page, 'bleu')
    assert [t.strip() for t in page.locator('.cc-cote').nth(0).locator('.fu-somme').all_inner_texts()] == ['6', '7'] and [t.strip() for t in page.locator('.cc-cote').nth(1).locator('.fu-somme').all_inner_texts()] == ['8', '7']
    tient(page, 390, 844, ['.tf-saisie', '.barre-action']); rangee_visible(page, 'bleu'); textes_tiennent(page, 'bandeau bleu')
    assert marquer_cc(page, n, manche, 'bleu', ('gauche', 6)) == [] and marquer_cc(page, n, manche, 'bleu', ('gauche', 5)) == ['joker']
    assert [t.strip() for t in page.locator('.cc-cote').nth(0).locator('.fu-somme').all_inner_texts()] == ['4', '7']
    calme(page); assert marquer_cc(page, n, manche, 'bleu', ('gauche', 7)) == ['?jaune']
    cap(page, 'cc3-bleu')
    # Le « ? » jaune se place sur le 1 du rang I ; puis à droite 8, 9 (une relance), 10 (un « ? » brun)
    marquer_cc(page, n, manche, 'jaune', (1, 1)); assert n.attente == []
    assert [marquer_cc(page, n, manche, 'bleu', ('droite', v)) for v in (8, 9, 10)] == [[], ['relance'], ['?brun']]
    accord(page, n, manche, 'p3', 2)
    rangee(page, 'bleu').click()
    assert en_attente(page) and 'brun' in en_attente(page)[0]
    # Brun : la case 1 (elle honore le « ? »), la case 2 : un joker ; on saute la case 3 pour la 4
    calme(page); marquer_cc(page, n, manche, 'brun', 1); assert n.attente == []
    assert marquer_cc(page, n, manche, 'brun', 2) == ['joker']; message(page, 'Prime : un joker')
    assert marquer_cc(page, n, manche, 'brun', 4) == []
    assert page.locator('.cc-brune.sautee').count() == 1 and page.locator('.cc-entre-brunes .tf-prime.perdue').count() == 1   # le « ? » rose entre les cases 2 et 3
    calme(page); case_brune(page, 3).click(); message(page, 'toujours à droite de sa dernière croix')
    calme(page); case_brune(page, 1).click(); message(page, 'Seule la dernière croix brune se retire')
    # La dernière croix se retire d'un toucher, et se remet
    case_brune(page, 4).click(); page.wait_for_timeout(120); assert feuille_lue(page, 'p3')['brun'] == [0, 1]
    annuler(page); accord(page, n, manche, 'p3', 2)
    # Rose : première case, la moitié de 5 : 3 ; puis 4 fois l'étoile ×1 ; puis la moitié de 6 et sa prime, un « ? » bleu
    calme(page)
    assert marquer_cc(page, n, manche, 'rose', (5, 'prime')) == [] and marquer_cc(page, n, manche, 'rose', (4, 'points')) == []
    ouvrir_rangee(page, 'rose'); page.locator('.cc-mode').nth(0).click()
    tient(page, 390, 844, ['.tf-saisie', '.barre-action']); rangee_visible(page, 'rose'); textes_tiennent(page, 'bandeau rose')
    cap(page, 'cc4-rose')
    assert marquer_cc(page, n, manche, 'rose', (6, 'prime')) == ['?bleu']
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="rose"] .tf-petite').all_inner_texts()][:4] == ['3', '4', '3', '½']
    assert page.locator('.tf-rangee[data-zone="rose"] .tf-prime.perdue').count() == 1 and page.locator('.tf-rangee[data-zone="rose"] .tf-prime.gagnee').count() == 1
    # Le « ? » bleu : un 11 à droite
    marquer_cc(page, n, manche, 'bleu', ('droite', 11)); assert n.attente == []
    rangee(page, 'bleu').click()
    # À la main : jaune 6 + 2 + 2 = 10, turquoise 21, bleu 9 + 13 + 4 + 4 = 30, brun trois croix = 9, rose 3 + 4 + 3 = 10,
    # deux renards de 9 : 98
    d = n.decompte(manche)
    assert (d['jaune'], d['turquoise'], d['bleu'], d['brun'], d['rose'], d['renard']) == (10, 21, 30, 9, 10, 18) and n.total(manche) == 98, d
    accord(page, n, manche, 'p3', 2)
    assert page.locator('.tf-renards').inner_text().split() == ['2', '×', '9']
    assert [t.strip() for t in page.locator('.tf-rangee[data-zone="bleu"] .tf-petite').all_inner_texts()] == ['', '', '', '7', '5', '6', '7', '8', '9', '10', '11', '', '']
    assert page.locator('.cc-plus4').count() == 2
    # Pistes : trois relances (manche 1, colonne turquoise, bleu), deux jokers (bleu, brun), un dé en plus (jaune)
    assert (n.gagnes(manche, 'relances'), n.gagnes(manche, 'jokers'), n.gagnes(manche, 'plus')) == (3, 2, 1)
    page.locator('.tf-corps').evaluate('(e) => e.scrollTo(0, 0)')
    assert ronds(page, 'relances') == (3, 0) and ronds(page, 'jokers') == (2, 0) and ronds(page, 'plus') == (1, 0)
    piste(page, 'jokers').click(); piste(page, 'plus').click()
    assert ronds(page, 'jokers') == (1, 1) and ronds(page, 'plus') == (0, 1)
    calme(page); piste(page, 'plus').click(); message(page, 'Pas de dé en plus à jouer')
    calme(page); cap(page, 'cc5-ines-haut')
    page.locator('.tf-corps').evaluate('(e) => e.scrollTo(0, e.scrollHeight)'); cap(page, 'cc6-ines-bas')
    reprendre(page, 'clever cubed', '.jeu-cc'); insets(page)
    onglet(page, 'Inès'); accord(page, n, manche, 'p3', 2)
    assert ronds(page, 'jokers') == (1, 1)

    # Les autres joueurs. Camille : deux rangs turquoise entamés et une prime de colonne. Hugo : du brun et du rose à l'étoile.
    c, hu = FeuilleCC(), FeuilleCC()
    onglet(page, 'Camille')
    assert marquer_cc(page, c, manche, 'turquoise', (1, 4)) == [] and marquer_cc(page, c, manche, 'turquoise', (2, 4)) == ['joker']
    marquer_cc(page, c, manche, 'jaune', (2, 3)); accord(page, c, manche, 'p1', 0); assert c.total(manche) == 2 + 1 + 1
    onglet(page, 'Hugo')
    for k in (2, 5, 6): marquer_cc(page, hu, manche, 'brun', k)
    marquer_cc(page, hu, manche, 'rose', (2, 'prime')); marquer_cc(page, hu, manche, 'rose', (6, 'points'))
    accord(page, hu, manche, 'p2', 1); assert hu.total(manche) == 9 + 1 + 6 and hu.attente == ['?turquoise']
    # Manches : la prime de la manche à chacun ; à la manche 4, un « ? » noir
    for attendue, texte in ((2, 'chacun reçoit un dé en plus'), (3, 'chacun reçoit un joker'), (4, 'chacun reçoit une marque au choix'), (5, None)):
        calme(page); page.get_by_role('button', name='Manche suivante').click(); message(page, f'Manche {attendue} : {texte}' if texte else f'Manche {attendue}.')
        for f in (n, c, hu): f.manche_suivante(manche)
        manche = attendue
    assert page.locator('.tf-manche.en-jeu .tf-chiffre').inner_text() == '5' and page.get_by_role('button', name='Terminer la partie').count() == 1
    # Hugo a deux primes à placer : le « ? » turquoise d'abord (une croix turquoise l'honore), puis le noir en brun
    assert hu.attente == ['?turquoise', '?noir'] and len(en_attente(page)) == 2
    marquer_cc(page, hu, manche, 'turquoise', (5, 5)); assert hu.attente == ['?noir']
    marquer_cc(page, hu, manche, 'brun', 7); assert hu.attente == []; accord(page, hu, manche, 'p2', 1)
    onglet(page, 'Camille'); calme(page); page.locator('.tf-en-attente').click(); message(page, 'Prime retirée'); c.attente.remove('?noir'); accord(page, c, manche, 'p1', 0)
    onglet(page, 'Inès'); marquer_cc(page, n, manche, 'rose', (6, 'prime')); accord(page, n, manche, 'p3', 2)   # case 4 : 3, et un dé en plus
    attendus = [f.total(manche) for f in (c, hu, n)]
    assert totaux(page, '.lc-total') == attendus, (totaux(page, '.lc-total'), attendus)
    textes_tiennent(page, 'manche 5')
    page.get_by_role('button', name='Terminer la partie').click()
    fete_puis_fin(page, 'confettis')
    fin = scores_fin(page)
    assert fin['module'] == 'clever-cubed' and fin['scores'] == dict(zip(['p1', 'p2', 'p3'], attendus)) and fin['vainqueurs'] == ['p3'] and fin['detail']['manche'] == 5, (fin, attendus)
    fin_puis_detail(page, '.detail-tf')
    texte = page.locator('.detail-tf').inner_text()
    assert '2 renards' in texte and 'Bleu : 7, 5, 6, (7), 8, 9, 10, 11' in texte and 'Rose : 3, 4, 3, 3' in texte, texte
    cap(page, 'cc7-detail')
    page.get_by_role('button', name='Retour').click(); page.wait_for_selector('.ecran-fin')
    page.get_by_role('button', name='Corriger').click(); page.wait_for_selector('.jeu-cc')
    onglet(page, 'Camille'); marquer_cc(page, c, manche, 'bleu', ('droite', 7))
    page.get_by_role('button', name='Enregistrer la correction').click(); message(page, 'Correction enregistrée')
    page.wait_for_selector('.ecran-fin'); assert scores_fin(page)['scores']['p1'] == c.total(manche)
    ctx.close(); nav.close()

    # Petit écran, à quatre : la feuille défile, le bandeau et les boutons restent à l'écran ; chaque texte tient
    nav, ctx, page = lancer(p, 320, 568)
    joueurs(page, TOUS[:4])
    nouvelle_partie(page, 'clever cubed', TOUS[:4], '.jeu-cc')
    titre_tient(page)
    assert page.locator('.tf-manche').count() == 4 and page.locator('.lc-onglet').count() == 4
    s = FeuilleCC()
    marquer_cc(page, s, 1, 'jaune', (1, 1)); marquer_cc(page, s, 1, 'turquoise', (3, 3)); marquer_cc(page, s, 1, 'brun', 1); marquer_cc(page, s, 1, 'bleu', ('droite', 8))
    accord(page, s, 1, 'p1', 0)
    tient(page, 320, 568, ['.lc-onglets', '.tf-saisie', '.barre-action']); rangee_visible(page, 'bleu'); textes_tiennent(page, 'petit écran, bandeau bleu')
    cap(page, 'cc8-petit-bleu')
    rangee(page, 'bleu').click(); page.locator('.tf-corps').evaluate('(e) => e.scrollTo(0, 0)'); textes_tiennent(page, 'petit écran'); calme(page); cap(page, 'cc9-petit')
    marquer_cc(page, s, 1, 'rose', (3, 'prime')); ouvrir_rangee(page, 'rose')
    tient(page, 320, 568, ['.tf-saisie', '.barre-action']); rangee_visible(page, 'rose'); textes_tiennent(page, 'petit écran, bandeau rose'); cap(page, 'cc10-petit-rose')
    page.get_by_role('button', name='Menu du jeu').click(); page.get_by_role('button', name='Terminer la partie maintenant').click()
    fete_puis_fin(page, 'confettis')
    assert scores_fin(page)['scores'] == {'p1': s.total(1), 'p2': 0, 'p3': 0, 'p4': 0}
    ctx.close(); nav.close()

def principal():
    voulus = sys.argv[1:] or ['vraiment', 'cubed']
    with sync_playwright() as p:
        for nom in voulus:
            {'vraiment': vraiment, 'cubed': cubed}[nom](p)
            print(f'{nom} : parcours joué')
    assert not erreurs, erreurs
    print('Vraiment Très Futé ! et Clever Cubed : tout est passé, console sans erreur.')

principal()
