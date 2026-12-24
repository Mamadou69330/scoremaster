"""Atelier des vignettes de tuiles : les briques de dessin (fonds et sujets).

Chaque scene est decrite par une ligne de texte dans scenes.py :
    "fond:couleurs | sujet:couleurs@x,y,taille,rotation | ..."
Un sujet « debout » se dessine au-dessus de son pied (0,0) ; un sujet « flottant » autour de son centre.
Couleurs : un nom de PALETTE, « F » ou « A » (dominante et couleur vive du jeu), ou #RRGGBB ;
suivi de + ou - pour eclaircir ou foncer. Une taille negative retourne le sujet (miroir).
"""
import hashlib, math, random, re

PALETTE = dict(
    ivoire='F6E7C8', blanc='FFFFFF', creme='EBDCB0', sable='E9C98A', or_='F2C14E', jaune='FFD23F', orange='F28C28',
    rouge='D4502F', vif='E03A2A', bordeaux='8A2B1C', rose='F3A9BC', fuchsia='C2386B', violet='7445B0', prune='4B257A',
    bleu='3F8EC2', ciel='8FC8EC', azur='BFE3F5', marine='1E2A44', nuit='12163A', turquoise='3EC1D3', sarcelle='2D5B72',
    vert='5C9C48', pre='8CC46A', herbe='6DAE4C', sapin='2F6B2A', olive='7A8A3A', menthe='8FD6B4', brun='5A4630', bois='8A5A30',
    terre='C4623A', gris='9AA3AD', acier='5F6B78', pierre='B9B3A6', noir='1A1A1A', encre='0A0E18', mars='B5482A', glace='D8EEF7')
PALETTE['or'] = PALETTE.pop('or_')
K, W = '#1E2A44', '#FFFFFF'

def n(v):
    s = ('%.1f' % round(float(v), 1)).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def teinte(c, k):
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    cible = 255 if k > 0 else 0
    k = abs(k)
    return '#%02X%02X%02X' % tuple(round(v + (cible - v) * k) for v in (r, g, b))

def couleur(jeton, jeu):
    m = re.fullmatch(r'(#[0-9A-Fa-f]{6}|[A-Za-z]+)([+-]*)', jeton)
    if not m: raise ValueError('couleur illisible : ' + jeton)
    nom, signes = m.groups()
    if nom == 'F': c = jeu['F']
    elif nom == 'A': c = jeu['A']
    elif nom.startswith('#'): c = nom.upper()
    elif nom in PALETTE: c = '#' + PALETTE[nom]
    else: raise ValueError('couleur inconnue : ' + nom)
    for s in signes: c = teinte(c, 0.2 if s == '+' else -0.2)
    return c

# --- formes ---
def _op(o): return '' if o is None else ' opacity="%s"' % n(o)
def R(x, y, w, h, f, rx=0, o=None):
    return '<rect x="%s" y="%s" width="%s" height="%s"%s fill="%s"%s/>' % (n(x), n(y), n(w), n(h), ' rx="%s"' % n(rx) if rx else '', f, _op(o))
def C(x, y, r, f, o=None): return '<circle cx="%s" cy="%s" r="%s" fill="%s"%s/>' % (n(x), n(y), n(r), f, _op(o))
def E(x, y, rx, ry, f, o=None): return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"%s/>' % (n(x), n(y), n(rx), n(ry), f, _op(o))
def P(d, f, o=None): return '<path d="%s" fill="%s"%s/>' % (d, f, _op(o))
def S(d, c, w=2.2, o=None):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"%s/>' % (d, c, n(w), _op(o))
def Pg(pts, f): return '<polygon points="%s" fill="%s"/>' % (' '.join('%s,%s' % (n(x), n(y)) for x, y in pts), f)
def G(inner, x=0, y=0, s=1, rot=0, miroir=False):
    t = []
    if x or y: t.append('translate(%s %s)' % (n(x), n(y)))
    if rot: t.append('rotate(%s)' % n(rot))
    if miroir: t.append('scale(%s %s)' % (n(-s), n(s)))
    elif s != 1: t.append('scale(%s)' % n(s))
    return '<g transform="%s">%s</g>' % (' '.join(t), inner) if t else inner
def etoile_pts(r1, r2, k=5, x=0, y=0, a0=-90):
    return [(x + (r1 if i % 2 == 0 else r2) * math.cos(math.radians(a0 + i * 180 / k)), y + (r1 if i % 2 == 0 else r2) * math.sin(math.radians(a0 + i * 180 / k))) for i in range(2 * k)]

FONDS, SUJETS = {}, {}
def fond(f): FONDS[f.__name__] = f; return f
def debout(f): f.debout = True; SUJETS[f.__name__] = f; return f
def flottant(f): f.debout = False; SUJETS[f.__name__] = f; return f
def plein(c): return R(-30, -10, 124, 80, c)

# --- fonds ---
@fond
def sol(a='ciel', b='pre', c='herbe'):
    return plein(a) + P('M-30 46C-6 34 14 40 32 44C50 48 70 36 94 44V70H-30Z', b) + R(-30, 53, 124, 20, c)
@fond
def uni(a='F'): return plein(a)
@fond
def plat(a='F', b='F-'): return plein(a) + R(-30, 47, 124, 30, b)
@fond
def halo(a='F', b='F+'): return plein(a) + C(32, 30, 23, b)
@fond
def diag(a='F', b='F-'): return plein(a) + P('M-30 70L94 -4V70Z', b)
@fond
def rayons(a='F', b='F+'):
    s = plein(a)
    for i in range(0, 12, 2):
        p = [(32, 32)] + [(32 + 90 * math.cos(math.radians(t)), 32 + 90 * math.sin(math.radians(t))) for t in (i * 30 - 8, i * 30 + 22)]
        s += Pg(p, b)
    return s
@fond
def eau(a='azur', b='bleu', c='bleu-'):
    return plein(a) + P('M-30 43Q-22 40 -14 43T2 43T18 43T34 43T50 43T66 43T82 43T98 43V70H-30Z', b) + P('M-30 54Q-22 51 -14 54T2 54T18 54T34 54T50 54T66 54T82 54T98 54V70H-30Z', c)
@fond
def abysse(a='#0F4A6B', b='#0B3550', c='sable'):
    return plein(a) + P('M-30 -10H10L-6 70H-30Z', b, 0.5) + P('M-30 54Q0 47 32 53T94 50V70H-30Z', c)
@fond
def dunes(a='#F6CE86', b='#E0A040', c='#C27F2A'):
    return plein(a) + P('M-30 48Q0 30 30 44Q52 54 94 36V70H-30Z', b) + P('M-30 57Q16 45 48 54Q70 60 94 50V70H-30Z', c)
@fond
def monts(a='ciel', b='#6F8FA8', c='herbe', d='blanc'):
    return (plein(a) + P('M-30 52L-10 24L4 40L20 16L38 42L50 30L94 56V70H-30Z', b)
            + P('M20 16L14 25L18 23L21 27L24 23L27 26Z M-10 24L-14 30L-10 28L-7 31L-5 30Z', d) + R(-30, 51, 124, 20, c))
@fond
def collines(a='ciel', b='pre', c='herbe'):
    return plein(a) + P('M-30 44Q6 22 40 42Q64 54 94 40V70H-30Z', b) + P('M-30 56Q20 42 50 52Q72 58 94 48V70H-30Z', c)
@fond
def carreaux(a='F', b='F+'):
    s = plein(a)
    for i in range(-2, 7):
        for j in range(-1, 6):
            if (i + j) % 2 == 0: s += R(i * 12 - 4, j * 12, 12, 12, b)
    return s
@fond
def bandes(a='F', b='F+'):
    return plein(a) + ''.join(R(x, -10, 8, 80, b) for x in range(-24, 94, 16))

# --- petits semis (flottants, places au hasard d'apres le nom du jeu) ---
_alea = random.Random(0)
def semer(graine): _alea.seed(int(hashlib.md5(graine.encode()).hexdigest()[:8], 16))
def _places(k, y0=2, y1=40, marge=7):
    pts = []
    essais = 0
    while len(pts) < k and essais < 400:
        essais += 1
        p = (_alea.uniform(1, 63), _alea.uniform(y0, y1))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > marge ** 2 for q in pts): pts.append(p)
    return pts
@flottant
def etoiles(c='ivoire', k=7): return ''.join(C(x - 32, y - 28, _alea.choice((0.7, 0.9, 1.2)), c, 0.8) for x, y in _places(int(k), 3, 50))
@flottant
def bulles(c='blanc', k=6): return ''.join(C(x - 32, y - 28, _alea.choice((1, 1.5, 2.2)), c, 0.45) for x, y in _places(int(k), 4, 46))
@flottant
def flocons(c='blanc', k=9): return ''.join(C(x - 32, y - 28, _alea.choice((0.9, 1.3)), c, 0.9) for x, y in _places(int(k), 2, 48))
@flottant
def confettis(a='A', b='ivoire', c='rose', k=10):
    cs = (a, b, c)
    return ''.join(G(R(-1.4, -0.8, 2.8, 1.6, cs[i % 3]), x - 32, y - 28, 1, _alea.randrange(0, 180, 15)) for i, (x, y) in enumerate(_places(int(k), 2, 50)))
@flottant
def vols(c='marine', k=3): return ''.join(S('M%s %sq2.5 -3 5 0q2.5 -3 5 0' % (n(x - 37), n(y - 28)), c, 1.3) for x, y in _places(int(k), 4, 22, 12))
@flottant
def feuilles(a='orange', b='or', k=6):
    return ''.join(G(P('M0 -3Q3 0 0 3Q-3 0 0 -3Z', (a, b)[i % 2]), x - 32, y - 28, 1, _alea.randrange(0, 180, 20)) for i, (x, y) in enumerate(_places(int(k), 3, 46, 9)))

# --- batiments (debout) ---
@debout
def chateau(a='creme', b='rouge', c='brun'):
    return (P('M-15 0V-18h4v-4h4v4h4v-4h6v4h4v-4h4v4h4v18z', a) + R(-25, -30, 13, 30, a) + R(12, -30, 13, 30, a)
            + P('M-27.5 -30L-18.5 -44L-9.5 -30Z M9.5 -30L18.5 -44L27.5 -30Z', b) + P('M-5 0v-9a5 5 0 0 1 10 0v9z', c)
            + R(-20.5, -23, 4, 7, c, 2) + R(16.5, -23, 4, 7, c, 2))
@debout
def tour(a='creme', b='brun'):
    return R(-7, -28, 14, 28, a) + P('M-9.5 -28v-7h4v3.5h3.5v-3.5h4v3.5h3.5v-3.5h4v7z', a) + P('M-3 0v-7a3 3 0 0 1 6 0v7z', b) + R(-1.5, -22, 3, 6, b, 1.5)
@debout
def donjon(a='creme', b='rouge', c='brun'):
    return R(-6, -26, 12, 26, a) + P('M-8.5 -26L0 -40L8.5 -26Z', b) + P('M-2.5 0v-6a2.5 2.5 0 0 1 5 0v6z', c) + R(-1.5, -20, 3, 5, c, 1.5)
@debout
def maison(a='creme', b='rouge', c='brun'):
    return R(-9, -12, 18, 12, a) + P('M-12 -12L0 -23L12 -12Z', b) + R(-2.5, -7, 5, 7, c) + R(3.5, -9, 3.5, 3.5, c)
@debout
def eglise(a='creme', b='acier', c='brun'):
    return (R(-15, -13, 21, 13, a) + P('M-17 -13L-4.5 -22L8 -13Z', b) + R(4, -27, 11, 27, a) + P('M2.5 -27L9.5 -42L16.5 -27Z', b)
            + P('M7 0v-7a2.5 2.5 0 0 1 5 0v7z', c) + C(9.5, -19, 2.2, c) + R(-11, -9, 3, 5, c, 1.5) + R(-5, -9, 3, 5, c, 1.5))
@debout
def cathedrale(a='creme', b='acier', c='brun', d='or'):
    return (R(-17, -29, 10, 29, a) + R(7, -29, 10, 29, a) + P('M-18.5 -29L-12 -43L-5.5 -29Z M5.5 -29L12 -43L18.5 -29Z', b)
            + R(-7, -19, 14, 19, a) + P('M-8 -19L0 -29L8 -19Z', b) + C(0, -14, 3.3, d) + P('M-3 0v-6a3 3 0 0 1 6 0v6z', c)
            + R(-13.5, -22, 3, 7, c, 1.5) + R(10.5, -22, 3, 7, c, 1.5))
@debout
def pyramide(a='#E8B960', b='#C28B3A'): return P('M-21 0L0 -27L21 0Z', a) + P('M0 -27L21 0H7Z', b)
@debout
def ziggourat(a='pierre', b='pierre-', c='rouge'):
    s = ''.join(R(-20 + 5 * k, -6 - 6 * k, 40 - 10 * k, 6, a if k % 2 == 0 else teinte(a, 0.12)) for k in range(4))
    return s + R(-2.5, -24, 5, 24, b) + R(-4, -30, 8, 6, c)
@debout
def temple(a='ivoire', b='ivoire-', c='rouge'):
    return (P('M-18 -19L0 -29L18 -19Z', c) + R(-17, -19, 34, 3, a) + ''.join(R(x, -16, 4, 13, a) for x in (-15, -7, 3, 11))
            + R(-13, -16, 26, 13, b, 0, 0.35) + R(-19, -3, 38, 3, a))
@debout
def colonne(a='ivoire', b='ivoire-'):
    return R(-3, -21, 6, 19, a) + R(-0.8, -21, 1.6, 19, b) + R(-5, -24, 10, 3, a, 1) + R(-5, -2, 10, 2, a)
@debout
def arc(a='ivoire', b='ciel'):
    return R(-14, -24, 28, 24, a) + R(-16, -27, 32, 3.5, a) + P('M-5 0V-12A5 5 0 0 1 5 -12V0Z', b)
@debout
def dome(a='creme', b='terre', c='blanc'):
    return (R(-11, -10, 22, 10, a) + P('M-11 -10A11 13 0 0 1 11 -10Z', b) + S('M0 -23V-10M-5.5 -21Q-7 -15 -7 -10M5.5 -21Q7 -15 7 -10', c, 0.9)
            + R(-1.6, -28, 3.2, 5, c) + C(0, -29.5, 1.5, c) + R(-2, -6, 4, 6, b))
@debout
def pagode(a='ivoire', b='rouge', c='marine'):
    s = ''
    for k in range(3):
        y = -9 * k
        s += R(-8 + 2 * k, y - 7, 16 - 4 * k, 7, a) + P('M%s %sQ%s %s %s %sH%sQ%s %s %s %sL%s %sH%sZ' % (
            n(-15 + 2 * k), n(y - 9.5), n(-11 + 2 * k), n(y - 9), n(-9 + 2 * k), n(y - 11.5), n(9 - 2 * k),
            n(11 - 2 * k), n(y - 9), n(15 - 2 * k), n(y - 9.5), n(11.5 - 2 * k), n(y - 6.5), n(-11.5 + 2 * k)), b)
    return s + P('M-5 -29L0 -36L5 -29Z', b) + S('M0 -36V-40', c, 1.2) + R(-2, -5, 4, 5, c)
@debout
def torii(a='vif'):
    return R(-11, -22, 3.6, 22, a) + R(7.4, -22, 3.6, 22, a) + P('M-18 -28Q0 -24 18 -28L16.5 -23.5Q0 -20.5 -16.5 -23.5Z', a) + R(-13, -18, 26, 2.8, a)
@debout
def moulin(a='creme', b='rouge', c='brun'):
    return (P('M-7 0L-5 -20H5L7 0Z', a) + P('M-6 -20L0 -27L6 -20Z', b) + R(-2, -6, 4, 6, c)
            + S('M0 -22L-11 -33M0 -22L11 -33M0 -22L-11 -11M0 -22L11 -11', c, 2.4) + C(0, -22, 1.8, c))
@debout
def phare(a='blanc', b='vif', c='jaune'):
    return (P('M-5.5 0L-3.5 -24H3.5L5.5 0Z', a) + P('M-5 -6H5L4.5 -12H-4.5Z M-4 -18H4L3.5 -24H-3.5Z', b)
            + R(-4, -29, 8, 5, c) + P('M-5.5 -29L0 -34L5.5 -29Z', b))
@debout
def usine(a='terre', b='acier', c='blanc'):
    return (R(9, -28, 6, 28, b) + P('M-17 0V-17L-8.5 -11V-17L0 -11V-17L8.5 -11V0Z', a) + R(8.5, -11, 8.5, 11, a)
            + R(-13, -7, 4, 4, c, 0, 0.8) + R(-5, -7, 4, 4, c, 0, 0.8) + R(3, -7, 4, 4, c, 0, 0.8) + C(13, -33, 3, c, 0.8) + C(17, -38, 4, c, 0.8))
@debout
def ville(a='#3A5A8A', b='#5F86B8', c='jaune'):
    s = R(-19, -19, 9, 19, a) + R(-9, -32, 10, 32, b) + R(2, -24, 8, 24, a) + R(11, -14, 8, 14, b)
    for x, y in ((-17, -15), (-13.5, -15), (-17, -9), (-6.5, -28), (-2.5, -28), (-6.5, -21), (-2.5, -14), (4, -20), (7, -13), (13.5, -10)):
        s += R(x, y, 2, 3, c)
    return s
@debout
def tente(a='ivoire', b='brun'): return P('M-15 0L0 -21L15 0Z', a) + P('M-4.5 0L0 -13L4.5 0Z', b) + S('M0 -21V-25', b, 1.4)
@debout
def hutte(a='#C89A50', b='brun'):
    return P('M-13 0V-8Q-13 -20 0 -22Q13 -20 13 -8V0Z', a) + P('M-4 0v-8a4 4 0 0 1 8 0v8z', b) + S('M-11 -11H11M-12 -6H-5M5 -6H12', b, 0.9)
@debout
def grange(a='vif-', b='ivoire', c='brun'):
    return P('M-13 0V-12L-8 -20H8L13 -12V0Z', a) + R(-5, -10, 10, 10, b) + S('M-5 -10L5 0M5 -10L-5 0', a, 1.2) + R(-2, -17, 4, 3.5, c)
@debout
def igloo(a='blanc', b='glace-', c='marine'):
    return P('M-14 0A14 13 0 0 1 14 0Z', a) + S('M-12.5 -6H12.5M-9 -11H9M-4 -6V0M5 -11V-6M-2 -13V-11', b, 0.9) + P('M-4 0v-4.5a4 4 0 0 1 8 0v4.5z', c)
@debout
def mine(a='brun', b='bois', c='noir'):
    return P('M-11 0V-10A11 11 0 0 1 11 -10V0Z', c) + S('M-11.5 0V-13M11.5 0V-13M-13.5 -14H13.5', b, 2.6) + S('M-4 0L-2.5 -7M4 0L2.5 -7', a, 1.2)
@debout
def barrage(a='pierre', b='bleu', c='blanc'):
    return (P('M-22 0L-17 -22H17L22 0Z', a) + R(-18, -24.5, 36, 3, teinte(a, -0.2)) + ''.join(R(x, -18, 5, 18, b) for x in (-11, -2.5, 6))
            + ''.join(R(x + 1.6, -18, 1.4, 18, c, 0, 0.6) for x in (-11, -2.5, 6)))
@debout
def etal(a='vif', b='ivoire', c='bois'):
    s = P('M-14 -17H14L16.5 -11H-16.5Z', a) + ''.join(P('M%s -17h4.6l0.9 6h-5.5z' % n(x), b) for x in (-9.4, 0, 9.4))
    return s + S('M-13 -11V0M13 -11V0', c, 1.6) + R(-14, -7, 28, 7, c) + C(-7, -9, 2.4, '#F28C28') + C(-1, -9, 2.4, '#5C9C48') + C(5.5, -9, 2.4, '#F2C14E')
@debout
def guillotine(a='bois', b='gris+', c='brun'):
    return R(-9, -31, 3, 31, a) + R(6, -31, 3, 31, a) + R(-11, -33, 22, 3.4, a) + P('M-6 -26H6V-21L-6 -16Z', b) + R(-13, -3, 26, 3, c) + R(-6, -8, 12, 2.5, a)
@debout
def obelisque(a='#E8B960', b='#C28B3A'): return P('M-3.5 0L-2.3 -25L0 -30L2.3 -25L3.5 0Z', a) + P('M0 -30L2.3 -25L3.5 0H0Z', b)
@debout
def cloture(a='bois'): return S('M-17 -3.5H17M-17 -7.5H17M-13 0V-10M-4.5 0V-10M4.5 0V-10M13 0V-10', a, 1.5)
@debout
def serre(a='azur', b='acier', c='vert'):
    return (P('M-13 0A13 13 0 0 1 13 0Z', a, 0.85) + R(-7, -6, 5, 6, b) + R(0, -9, 4, 9, b) + C(7, -4, 3, c) + R(6.4, -2, 1.2, 2, b)
            + S('M-13 0A13 13 0 0 1 13 0M0 -13V-17', b, 1.1) + C(0, -18, 1.3, b) + R(-15, 0, 30, 1.8, b))
@debout
def rails(a='marine', b='bois'):
    return ''.join(R(x, -1, 2.2, 3.4, b) for x in range(-30, 32, 6)) + S('M-34 0H34', a, 1.6)
@debout
def poteaux(a='blanc'): return S('M-9 0V-24M9 0V-24M-9 -11H9', a, 2)
@debout
def panneau(a='bois', b='ivoire'): return R(-1.2, -16, 2.4, 16, a) + R(-8, -19, 16, 9, b, 1.5) + S('M-5 -16H5M-5 -13H2', a, 0.9)

# --- nature ---
@debout
def arbre(a='#4E9A4A', b='brun'): return R(-1.6, -8, 3.2, 8, b) + C(0, -15.5, 8, a) + C(-5.5, -11, 5, a) + C(5.5, -11, 5, a)
@debout
def sapin(a='sapin', b='brun'): return R(-1.5, -4, 3, 4, b) + P('M-9 -4L0 -15L9 -4Z M-7.5 -10.5L0 -21L7.5 -10.5Z M-5.5 -17L0 -27L5.5 -17Z', a)
@debout
def palmier(a='#3E9A4A', b='bois'):
    return (S('M0 0Q-3 -12 2 -22', b, 2.8) + P('M2 -22Q-8 -29 -15 -20Q-6 -24 2 -22Z M2 -22Q12 -29 19 -20Q10 -24 2 -22Z '
            'M2 -22Q-4 -33 -13 -31Q-4 -28 2 -22Z M2 -22Q8 -33 17 -31Q8 -28 2 -22Z M2 -22Q1 -32 5 -36Q5 -28 2 -22Z', a))
@debout
def cactus(a='#4E9A4A'): return S('M0 0V-22M0 -9H-7V-15M0 -13H7V-19', a, 4.6)
@debout
def bambou(a='#6DAE4C', b='#3E7A2E'):
    s = ''.join(R(-2, -8 * k - 7.4, 4, 6.8, a, 1.2) for k in range(4))
    return s + P('M2 -18Q9 -24 13 -20Q8 -18 2 -18Z M-2 -26Q-9 -32 -13 -28Q-8 -26 -2 -26Z', b)
@debout
def montagne(a='#7A8FA6', b='blanc'): return P('M-24 0L-5 -29L5 -13L11 -21L25 0Z', a) + P('M-5 -29L-10.5 -20.5L-6 -23L-3 -19L0 -21Z', b)
@debout
def volcan(a='#6B4A3A', b='orange'):
    return P('M-21 0L-6 -24H6L21 0Z', a) + P('M-6 -24H6L3.5 -17L0 -20.5L-3.5 -16Z', b) + C(-2, -29, 2.5, b) + C(3.5, -33, 2, b) + C(-4, -36, 1.4, b)
@debout
def fuji(a='#5F7FA8', b='blanc'): return P('M-26 0L-6 -23H6L26 0Z', a) + P('M-6 -23H6L10.5 -17.5L5 -19.5L0 -16L-5 -19.5L-10.5 -17.5Z', b)
@debout
def ile(a='sable', b='#3E9A4A', c='bois'): return E(0, 0, 19, 4.5, a) + palmier(b, c)
@debout
def champignon(a='vif', b='ivoire'):
    return R(-3, -9, 6, 9, b, 2) + P('M-12 -9A12 11 0 0 1 12 -9Z', a) + C(-5, -13, 1.8, b) + C(3, -16, 2.2, b) + C(7, -11.5, 1.3, b)
@debout
def fleur(a='rose', b='jaune', c='#3E7A2E'):
    s = S('M0 0V-13', c, 1.8) + P('M0 -5Q6 -9 8 -5Q4 -3 0 -5Z', c)
    return s + ''.join(C(5.2 * math.cos(math.radians(t)), -18 + 5.2 * math.sin(math.radians(t)), 3.6, a) for t in range(-90, 270, 72)) + C(0, -18, 3, b)
@debout
def epi(a='or', b='#B8862B'):
    s = S('M0 0V-22', b, 1.5)
    for k in range(4):
        y = -8 - 4.6 * k
        s += P('M0 %sQ-6.5 %s -5 %sQ0 %s 0 %sZ M0 %sQ6.5 %s 5 %sQ0 %s 0 %sZ' % ((n(y), n(y - 1.5), n(y - 6.5), n(y - 5), n(y)) * 2), a)
    return s + E(0, -29, 2, 3.6, a)
@debout
def feu(a='orange', b='jaune', c='brun'):
    return S('M-8 -1L8 -4M-8 -4L8 -1', c, 2.6) + G(flamme(a, b), 0, -13, 0.85)
@debout
def rocher(a='pierre', b='pierre-'): return P('M-11 0L-8 -9L-1 -13L8 -8L12 0Z', a) + P('M-1 -13L8 -8L12 0H3Z', b)
@debout
def iceberg(a='blanc', b='glace-'): return P('M-15 0L-9 -14L-3 -8L4 -21L15 0Z', a) + P('M4 -21L15 0H6Z', b)
@flottant
def soleil(a='jaune', k=10):
    k = int(k)
    r = ''.join('M%s %sL%s %s' % (n(10.5 * math.cos(t)), n(10.5 * math.sin(t)), n(14.5 * math.cos(t)), n(14.5 * math.sin(t))) for t in (i * 2 * math.pi / k for i in range(k)))
    return C(0, 0, 8, a) + S(r, a, 2)
@flottant
def disque(a='jaune', r=9): return C(0, 0, r, a)
@flottant
def lune(a='ivoire'): return P('M6 -8A10 10 0 1 0 6 8A9 9 0 0 1 6 -8Z', a)
@flottant
def nuage(a='blanc'): return C(-6, 1.5, 4.5, a, 0.9) + C(0, -1.5, 6.5, a, 0.9) + C(7, 1.5, 4.5, a, 0.9)
@flottant
def planete(a='orange', b='ivoire', c='orange-'):
    anneau = '<ellipse cx="0" cy="0" rx="16" ry="4.5" fill="none" stroke="%s" stroke-width="2" transform="rotate(-18)"/>' % b
    return anneau + C(0, 0, 10, a) + P('M-9.7 -2.5Q0 2 9.7 -2.5L9.9 1Q0 6 -9.9 1Z', c) + S('M-15.2 4.9A16 4.5 -18 0 0 15.2 -4.9', b, 2)
@flottant
def globe(a='bleu', b='vert'): return C(0, 0, 10, a) + P('M-7 -6Q-2 -9 1 -5Q-1 -1 -5 -1Q-9 -3 -7 -6Z M2 2Q7 0 9 4Q6 9 2 8Q0 5 2 2Z', b)
@flottant
def etoile(a='jaune'): return Pg(etoile_pts(10, 4.2), a)
@flottant
def comete(a='jaune', b='orange'): return P('M-2 2L-20 14L2 -2Z', b, 0.8) + Pg(etoile_pts(7, 3, 5, 3, -3), a)
@flottant
def galaxie(a='turquoise', b='ivoire'): return S('M0 0Q5 -5 0 -9Q-9 -11 -11 -2Q-11 9 0 11Q13 11 15 0', a, 2.4) + C(0, 0, 2.6, b)
@flottant
def flamme(a='orange', b='jaune'):
    return P('M0 -14Q9 -4 7 4Q6 12 0 12Q-6 12 -7 4Q-8 -1 -3 -5Q-2 -1 0 0Q2 -6 0 -14Z', a) + P('M0 0Q4 4 3 8Q2 12 0 12Q-3 12 -3 8Q-3 5 0 0Z', b)
@flottant
def eclair(a='jaune'): return P('M2 -14L-7 2H-1L-3 14L7 -3H1Z', a)
@flottant
def cristal(a='turquoise', b='turquoise-'): return P('M0 -14L7 -4L4 12H-4L-7 -4Z', a) + P('M0 -14L7 -4L4 12H0Z', b)
@flottant
def feuille(a='#5C9C48', b='#3E7A2E'): return P('M0 -12Q11 -4 0 12Q-11 -4 0 -12Z', a) + S('M0 -8V10M0 0L4 -4M0 4L-4 0', b, 0.9)
@flottant
def trefle(a='#4EA84A', b='#2F7A2E'):
    return S('M0 2Q1 9 5 13', b, 1.6) + ''.join(G(P('M0 0C-6 -3 -7 -9 -3.5 -10.5C-1 -11.5 0 -9 0 -7C0 -9 1 -11.5 3.5 -10.5C7 -9 6 -3 0 0Z', a), 0, 0, 1, r) for r in (0, 90, 180, 270))
@flottant
def raisin(a='#7A3B8A', b='#5C9C48'):
    s = ''.join(C(x, y, 3.1, a) for x, y in ((-5.5, -3), (0, -3), (5.5, -3), (-2.8, 2), (2.8, 2), (0, 7)))
    return s + P('M0 -7Q7 -13 11 -8Q6 -5 0 -7Z', b) + S('M0 -6V-12', '#5A4630', 1.4)
@flottant
def feuartifice(a='#FF7A93', b='jaune', k=10):
    k = int(k); traits = {a: '', b: ''}; points = ''
    for i in range(k):
        t = 2 * math.pi * i / k - math.pi / 2; c = a if i % 2 == 0 else b
        traits[c] += 'M%s %sL%s %s' % (n(4.5 * math.cos(t)), n(4.5 * math.sin(t)), n(11 * math.cos(t)), n(11 * math.sin(t)))
        points += C(14.5 * math.cos(t), 14.5 * math.sin(t), 1.3, c)
    return ''.join(S(d, c, 2) for c, d in traits.items() if d) + points

# --- vehicules ---
@debout
def train(a='marine', b='or', c='sable'):
    return (R(-19, -27, 30, 17, a, 3) + R(7, -37, 15, 27, a, 2.5) + R(11, -32.5, 7.5, 8, c, 1.2) + P('M-14 -27v-8h8v8z', a) + R(-16, -38.5, 12, 4, a, 1.5)
            + P('M-19 -10l-7 7h7z', a) + C(-11, -7, 6, b) + C(4, -7, 6, b) + C(17.5, -5.5, 4.5, b) + C(-11, -7, 1.8, c) + C(4, -7, 1.8, c)
            + C(-8, -44.5, 3, W, 0.8) + C(0, -47.5, 4, W, 0.8))
@debout
def wagon(a='rouge', b='marine', c='sable'):
    return R(-12, -17, 24, 12, a, 2) + R(-8.5, -14, 5, 5, c, 1) + R(-1.5, -14, 5, 5, c, 1) + R(5.5, -14, 3, 5, c, 1) + C(-7, -4, 3.6, b) + C(7, -4, 3.6, b)
@debout
def voilier(a='bois', b='blanc', c='brun'):
    return P('M-14 -6H14L9 0H-10Z', a) + S('M0 -6V-30', c, 1.5) + P('M1.5 -28L13 -9H1.5Z', b) + P('M-1.5 -24L-10 -9H-1.5Z', b)
@debout
def galion(a='bois', b='ivoire', c='vif'):
    return (P('M-19 -11Q-16 -2 -10 0H10Q16 -2 20 -13L12 -9H-12Z', a) + S('M-5 -9V-30M8 -9V-34', '#5A4630', 1.4)
            + P('M-10.5 -27H0.5Q2.5 -20 0.5 -13H-10.5Q-8.5 -20 -10.5 -27Z', b) + P('M3 -31H13.5Q15.5 -22 13.5 -13H3Q5 -22 3 -31Z', b) + P('M8 -37.5h6.5l-2 2l2 2h-6.5z', c))
@debout
def drakkar(a='bois', b='ivoire', c='vif'):
    return (P('M-20 -13Q-18 -8 -14 -6H14Q18 -8 20 -13Q22 -2 12 0H-12Q-22 -2 -20 -13Z', a) + S('M-20 -13Q-23 -17 -19 -19M20 -13Q23 -17 19 -19', a, 2)
            + S('M0 -6V-30', '#5A4630', 1.5) + R(-10, -27, 20, 15, b) + R(-6, -27, 4, 15, c) + R(2, -27, 4, 15, c)
            + ''.join(C(x, -4.5, 2.3, c if i % 2 else b) for i, x in enumerate((-9, -3, 3, 9))))
@debout
def barque(a='bois', b='brun'): return P('M-12 -5H12L8 0H-8Z', a) + S('M-3 -5L-9 -12M3 -5L10 -10', b, 1.3)
@debout
def bateaupapier(a='blanc', b='azur-'): return P('M-15 -5H15L9 3H-9Z', a) + P('M-8 -5L0 -18L8 -5Z', a) + P('M0 -18L8 -5H0Z M0 -5H15L9 3H0Z', b)
@flottant
def sousmarin(a='jaune', b='marine', c='azur'):
    return (S('M2 -9V-14H6', b, 1.6) + R(-3, -11, 8, 7, a, 2.5) + E(0, 0, 15, 6.5, a) + P('M-14 0L-20 -5V5Z', a)
            + C(-6, 0, 2.3, c) + C(0, 0, 2.3, c) + C(6, 0, 2.3, c))
@debout
def voiture(a='vif', b='marine', c='azur'):
    return (P('M-16 -4Q-16 -9 -11 -9L-7 -15.5H5L10 -9H13Q16 -9 16 -4V-2H-16Z', a) + P('M-5.5 -13.5H-0.8V-9.5H-8.2Z M1.2 -13.5H4.2L7.2 -9.5H1.2Z', c)
            + C(-9, -2.4, 3.8, b) + C(9, -2.4, 3.8, b) + C(-9, -2.4, 1.3, '#9AA3AD') + C(9, -2.4, 1.3, '#9AA3AD'))
@debout
def bolide(a='vif', b='noir', c='blanc'):
    return (P('M-18 -3L-10 -8H1L5 -11.5H9L8 -8L17 -5.5V-2.5H-18Z', a) + R(-19.5, -12, 2.6, 8, a) + R(-21, -13, 6, 2.2, b) + R(-4, -7, 7, 2, c)
            + C(-11, -3, 4.2, b) + C(11, -3, 4.2, b) + C(-11, -3, 1.4, '#9AA3AD') + C(11, -3, 1.4, '#9AA3AD'))
@flottant
def avion(a='vif', b='or', c='marine'):  # hydravion vu de cote, helice a droite, flotteur dessous
    return S('M-4 5L-5 10M5 5L6 10', c, 1.4) + P('M-13 10H11Q14 10 15 8.5Q14 13 10 13H-9Q-12 13 -13 10Z', b) + P('M-20 -8H-15L-10 -2H9Q16 -1 16 2Q15 6 8 6H-6Q-15 4 -20 -8Z', a) + P('M1 -2Q2 -7 7 -7Q11 -6 12 -1.6Z', c) + R(-8, -10.5, 21, 3, b, 1.5) + S('M-4 -8V-2M9 -8V-5', c, 1.2) + S('M18 -6V10', c, 1.6) + C(17, 2, 1.8, b)

@flottant
def dirigeable(a='ivoire', b='rouge', c='brun'):
    return P('M12 -4L21 -11V3Z', b) + E(0, -4, 16, 8, a) + S('M-15 -4H15', b, 1.6) + R(-5, 5, 10, 4, c, 1.5) + S('M-3 3V5M3 3V5', c, 0.9)
@flottant
def montgolfiere(a='vif', b='jaune', c='bois'):
    return (S('M-4 6L-2.6 11M4 6L2.6 11', c, 0.8) + P('M0 -16C10 -16 13 -7 10 -1L4 7H-4L-10 -1C-13 -7 -10 -16 0 -16Z', a)
            + P('M0 -16C4 -16 5 -7 4 -1L1.6 7H-1.6L-4 -1C-5 -7 -4 -16 0 -16Z', b) + R(-3, 11, 6, 4.5, c, 1))
@flottant
def fusee(a='ivoire', b='vif', c='turquoise'):
    return (P('M-3.5 6H3.5L0 16Z', '#F28C28') + P('M-6 1L-11 10H-6Z M6 1L11 10H6Z', b) + P('M0 -17Q7 -8 6 7H-6Q-7 -8 0 -17Z', a)
            + P('M0 -17Q4.6 -11.5 5.6 -7H-5.6Q-4.6 -11.5 0 -17Z', b) + C(0, -1, 2.7, c))
@flottant
def soucoupe(a='gris', b='turquoise', c='jaune'):
    return P('M-6.5 -2A6.5 7 0 0 1 6.5 -2Z', b) + E(0, 0, 15, 4.6, a) + ''.join(C(x, 0.6, 1.3, c) for x in (-9, -3, 3, 9))
@flottant
def vaisseau(a='gris+', b='vif', c='turquoise'):
    return P('M-17 0L-23 -3V3Z', '#F28C28') + P('M-15 7L15 0L-15 -7L-10 0Z', a) + P('M-15 7L-4 2.5L-10 0Z M-15 -7L-4 -2.5L-10 0Z', b) + E(3, 0, 3.6, 1.8, c)
@flottant
def satellite(a='gris+', b='bleu', c='or'):
    return R(-16.5, -3.5, 11, 7, b) + R(5.5, -3.5, 11, 7, b) + S('M-11 -3.5V3.5M11 -3.5V3.5', a, 0.7) + R(-4.5, -5, 9, 10, a, 1.5) + S('M0 -5V-9', c, 1.2) + C(0, -10, 1.6, c)
@debout
def robot(a='gris', b='marine', c='jaune'):
    return (S('M0 -24V-28', b, 1.2) + C(0, -29, 1.5, c) + R(-7, -24, 14, 10, a, 2.5) + C(-3, -19, 1.9, c) + C(3, -19, 1.9, c)
            + R(-9, -13, 18, 10, a, 2) + R(-4, -10.5, 8, 4, b, 1) + S('M-11 -11V-5M11 -11V-5', a, 2.4) + R(-6.5, -3, 4.5, 3, b) + R(2, -3, 4.5, 3, b))
@debout
def antenne(a='gris+', b='acier', c='vif'):
    return P('M-6 0L0 -12L6 0Z', b) + P('M-12 -19A11.5 11.5 0 0 0 10 -8Z', a) + S('M-1.5 -13L5 -20', b, 1.2) + C(5.5, -20.5, 1.7, c)
@debout
def telescope(a='ivoire', b='bois', c='or'):
    return S('M0 -12L-7 0M0 -12L7 0M0 -12V0', b, 1.5) + G(R(-10, -3, 20, 6, a, 1.5) + R(8, -4, 4, 8, c, 1), 0, -14, 1, -28)
@debout
def chameau(a='#C89A50'):
    return (S('M-6 -9V0M-2 -9V0M4 -9V0M8 -9V0', a, 2.1) + E(1, -12, 10, 4.6, a) + C(-3, -16.5, 4.2, a) + C(5, -16.5, 4.2, a)
            + S('M10 -13Q14 -17 13 -24', a, 3) + E(15.4, -25, 3.6, 2.3, a) + C(16.5, -25.5, 0.7, K) + S('M-9 -12Q-12 -10 -11 -6', a, 1.2))

# --- animaux ---
@flottant
def vache(a='ivoire', b='jaune', c='rose', d='prune'):
    return (P('M-11 -7C-22 -7 -26 -16 -23 -24C-20 -15 -15 -13 -8 -12Z M11 -7C22 -7 26 -16 23 -24C20 -15 15 -13 8 -12Z', b)
            + P('M-13 -4C-17 -7 -20 -6 -22 -3C-19 0 -15 0 -12 -1Z M13 -4C17 -7 20 -6 22 -3C19 0 15 0 12 -1Z', a)
            + P('M-12 -6C-12 -13 12 -13 12 -6L10 13C10 24 -10 24 -10 13Z', a) + E(0, 15, 10, 7, c)
            + C(-5, 1, 2.2, d) + C(5, 1, 2.2, d) + C(-3.5, 15, 1.8, d) + C(3.5, 15, 1.8, d))
@flottant
def chat(a='orange', b='ivoire', c='marine'):
    return (P('M-12 0L-11 -14L-3 -8Z M12 0L11 -14L3 -8Z', a) + E(0, 2, 12.5, 10.5, a) + E(0, 6, 5.5, 4, b)
            + C(-5, 0, 1.9, c) + C(5, 0, 1.9, c) + P('M-1.6 3.6H1.6L0 5.6Z', c) + S('M-7 6H-15M-7 8L-14 10M7 6H15M7 8L14 10', b, 0.7))
@flottant
def renard(a='orange', b='ivoire', c='marine'):
    return (P('M-15 -6L-10 -17L-3 -8H3L10 -17L15 -6L0 14Z', a) + P('M-15 -6L0 14L-4 2Z M15 -6L0 14L4 2Z', b)
            + C(0, 12.5, 2.1, c) + C(-5.5, -2, 1.7, c) + C(5.5, -2, 1.7, c))
@flottant
def ours(a='bois', b='sable', c='marine', d='bois'):
    return (C(-9, -9, 4.6, d) + C(9, -9, 4.6, d) + C(0, 1, 12, a) + E(-4.5, -1.5, 3, 3.4, d) + E(4.5, -1.5, 3, 3.4, d) + E(0, 6, 6, 4.6, b)
            + C(-4.5, -1.5, 1.5, c) + C(4.5, -1.5, 1.5, c) + E(0, 4.5, 2.2, 1.5, c))
@flottant
def lapin(a='ivoire', b='rose', c='marine'):
    return (E(-4.5, -11, 3, 8.5, a) + E(4.5, -11, 3, 8.5, a) + E(-4.5, -10.5, 1.3, 6, b) + E(4.5, -10.5, 1.3, 6, b) + E(0, 5, 9.5, 8.5, a)
            + C(-3.6, 3, 1.5, c) + C(3.6, 3, 1.5, c) + P('M-1.4 6.5H1.4L0 8.3Z', b))
@debout
def chevre(a='ivoire', b='#8A6A44', c='marine'):
    return (S('M-7 -7V0M-3.5 -7V0M5 -7V0M8.5 -7V0', a, 2.1) + P('M-8.5 -14Q-2 -16 9 -14.5L11.5 -17.5L11 -8Q2 -4.5 -8.5 -6.5Z', a)
            + P('M-7 -13L-10.5 -21L-14 -21.5L-18.5 -16.5L-16.5 -14.5L-12.5 -15.5L-9.5 -7.5Z', a) + S('M-11 -21Q-10 -27 -4 -27M-12.8 -21.5Q-12.5 -26 -8 -28', b, 1.6)
            + P('M-15.5 -15L-13 -15.4L-14 -10.5Z', b) + C(-13.6, -18.4, 0.9, c))
@debout
def lama(a='ivoire', b='vif', c='marine'):
    return (S('M-8 -8V0M-4.5 -8V0M5 -8V0M8.5 -8V0', a, 2.6) + P('M-10 -17Q0 -20 10 -17Q13 -14 11 -7Q0 -4 -10 -7Z', a)
            + P('M-10.5 -8Q-13 -22 -11.5 -30L-5.5 -30Q-6 -22 -3 -14Z', a) + P('M-5 -34Q-5 -28 -10 -27.5H-15.5Q-18 -28 -17.5 -31Q-14 -33 -12.5 -34Z', a)
            + P('M-11 -33L-10.5 -39L-8 -34Z M-7.5 -34L-6 -39L-4.5 -33Z', a) + P('M-3 -18.6Q2 -19.4 7 -18.4L7.5 -9H-2.5Z', b)
            + S('M-2.6 -11.5H7.3M-2.8 -15.5H7.1', a, 1) + C(-12, -31.2, 0.9, c))
@debout
def mouton(a='blanc', b='marine'):
    return (S('M-5 -4V0M5 -4V0', b, 1.8) + C(-6, -9, 5, a) + C(0, -11.5, 5.5, a) + C(6, -9, 5, a) + C(-3, -5.5, 4.5, a) + C(4, -5.5, 4.5, a)
            + E(-10, -10, 4, 3.4, b) + C(-11.2, -10.6, 0.7, W))
@flottant
def oiseau(a='sarcelle', b='#DD6A3F', c='blanc'):
    return G(P('M12 38C12 26 25 19 36 23C39 17 48 16 51 23L59 25.5L51 28.5C51 40 40 48 27 46L15 53L20 44C15 43 12 41 12 38Z', a)
             + P('M22 33C28 26 40 28 43 35C37 42 27 42 22 33Z', b) + C(46.5, 23.5, 1.7, c), -34, -34)
@flottant
def chouette(a='bois', b='sable', c='jaune'):
    return (P('M-9 -8L-10 -15L-4 -11Z M9 -8L10 -15L4 -11Z', a) + E(0, 2, 10.5, 12.5, a) + E(0, 6.5, 6, 7, b) + C(-4.2, -3, 4.2, W) + C(4.2, -3, 4.2, W)
            + C(-4.2, -3, 1.9, K) + C(4.2, -3, 1.9, K) + P('M-1.6 0.2H1.6L0 3.4Z', c))
@debout
def pingouin(a='marine', b='blanc', c='orange'):
    return (E(-3.5, -0.6, 3.2, 1.3, c) + E(3.5, -0.6, 3.2, 1.3, c) + E(0, -11, 8.5, 11.5, a) + E(0, -8.5, 5.6, 8.5, b)
            + C(-3, -16, 1.3, a) + C(3, -16, 1.3, a) + P('M-2 -14H2L0 -11Z', c) + S('M-8 -13Q-12 -8 -10 -3M8 -13Q12 -8 10 -3', a, 2.2))
@flottant
def poisson(a='orange', b='ivoire', c='marine'):
    return P('M8 0L18 -7V7Z', a) + E(0, 0, 11.5, 6.8, a) + P('M-2 -6.5Q3 -12 7 -5Z', a) + P('M-3 -6.6Q1 0 -3 6.6Q-1 0 -3 -6.6Z', b) + C(-6.5, -1.2, 1.5, c)
@debout
def aileron(a='acier'): return P('M-9 0Q-3 -14 6 -17Q4 -7 9 0Z', a)
@flottant
def baleine(a='#3A6FA0', b='azur', c='blanc'):
    return (P('M-17 0Q-17 -11 -3 -11Q9 -11 13 -3L19 -10V3Q8 9 -6 8Q-17 7 -17 0Z', a) + P('M-16 2Q-6 9 6 6Q-6 6 -16 2Z', b)
            + C(-10, -3, 1.3, c) + S('M-4 -13V-16M-4 -16Q-7 -20 -9 -17M-4 -16Q-1 -20 1 -17', b, 1.3))
@flottant
def pieuvre(a='fuchsia', b='blanc', c='marine'):
    return (S('M-6 1Q-13 4 -14 13M-2.5 3Q-6 9 -5 16M2.5 3Q6 9 5 16M6 1Q13 4 14 13', a, 3) + E(0, -6, 9.5, 10, a)
            + C(-3.5, -5, 2.4, b) + C(3.5, -5, 2.4, b) + C(-3.5, -4.6, 1.1, c) + C(3.5, -4.6, 1.1, c))
@debout
def tortue(a='#5C9C48', b='#8CC46A', c='marine'):
    return R(-9, -2, 4, 2.5, b, 1) + R(5, -2, 4, 2.5, b, 1) + C(13.5, -5, 3.6, b) + P('M-12 -2A12 10 0 0 1 12 -2Z', a) + S('M-6 -2L-3 -9H3L6 -2', b, 0.9) + C(14.5, -5.6, 0.8, c)
@flottant
def dragon(a='#4EA84A', b='jaune', c='marine'):
    return (P('M-9 -8L-14 -17L-3 -11Z M-2 -10L-1 -18L5 -10Z', b) + P('M-13 9Q-16 -7 -4 -11Q9 -13 17 -4L19 2Q12 7 5 5L3 11Z', a)
            + P('M5 5Q11 6 17 3L16 6Q10 8 5 7Z', b) + C(6, -4, 2.3, b) + C(6.5, -4, 1, c) + C(15.5, -1.5, 0.9, c)
            + P('M-12 2L-16 4L-12 6Z M-13 -3L-17 -2L-13 0Z', b))
@debout
def dino(a='#4EA84A', b='jaune', c='marine'):
    return (R(-7, -8, 4, 8, a, 1) + R(3, -8, 4, 8, a, 1) + S('M-9 -11Q-17 -11 -20 -4', a, 3.6) + E(0, -11, 11, 6.5, a)
            + S('M8 -13Q14 -19 13 -27', a, 4.2) + E(15.5, -28.5, 4.2, 2.7, a) + C(16.5, -29.2, 0.8, c) + ''.join(C(x, -15.5, 1.3, b) for x in (-5, -1, 3)))
@flottant
def cavalier(a='ivoire'): return P('M-8 12H9V8Q10 -3 4 -9L6 -14L0 -12Q-9 -9 -11 1L-6 3L-2 -1Q0 4 -8 8Z', a) + C(-1, -5.5, 1.1, K)
@flottant
def elephant(a='gris', b='gris-', c='ivoire'):
    return (E(-11.5, -1, 6, 8.5, b) + E(11.5, -1, 6, 8.5, b) + C(0, -1, 10, a) + S('M0 3Q0 14 6 14', a, 5) + P('M-5 6Q-7 11 -4 13Z M5 5Q8 8 9 6Z', c)
            + C(-4.2, -2.5, 1.3, K) + C(4.2, -2.5, 1.3, K))
@debout
def ver(a='#D9A05A', b='#5A2E1A'):
    return S('M-10 0Q-13 -22 3 -24Q13 -24 13 -16', a, 9.5) + S('M-11.5 -8L-6.5 -9.5M-9.5 -15.5L-5 -13.5', b, 0.9) + C(13, -15, 3.4, b) + S('M11 -12.5L10 -10.5M13 -12L13 -10M15 -12.5L16 -10.5', a, 0.9)
@flottant
def papillon(a='orange', b='jaune', c='marine'):
    return E(-6.5, -4, 6, 7, a) + E(6.5, -4, 6, 7, a) + E(-5, 6, 4.2, 5, b) + E(5, 6, 4.2, 5, b) + S('M0 -8V10M0 -8L-3 -13M0 -8L3 -13', c, 1.3)
@flottant
def monstre(a='#7AC74F', b='ivoire', c='marine'):
    return (P('M-8 -9L-11 -16L-4 -11Z M8 -9L11 -16L4 -11Z', b) + P('M-12 12Q-15 -11 0 -11Q15 -11 12 12Z', a) + C(0, -2, 5, W) + C(0.6, -1.6, 2.2, c)
            + P('M-6 6H6L4.5 9L3 6L1.5 9L0 6L-1.5 9L-3 6L-4.5 9Z', b))
@flottant
def crane(a='ivoire', b='marine'):
    return C(0, -2, 10.5, a) + R(-6, 5, 12, 6.5, a, 2) + C(-4.2, -2, 3.1, b) + C(4.2, -2, 3.1, b) + P('M0 2L-1.6 5.2H1.6Z', b) + S('M-3 8V11.5M0 8V11.5M3 8V11.5', b, 0.8)
@flottant
def fantome(a='blanc', b='marine'): return P('M-9 11V-4A9 9 0 0 1 9 -4V11L6 8L3 11L0 8L-3 11L-6 8Z', a) + C(-3.2, -4, 1.7, b) + C(3.2, -4, 1.7, b)
@flottant
def vol(a='marine'): return S('M-9 1Q-4.5 -5 0 1Q4.5 -5 9 1', a, 1.8)

# --- objets ---
_PIPS = {
    0: lambda c: P('M0 -5.5L4.4 0L0 5.5L-4.4 0Z', c),
    1: lambda c: P('M0 5C-8 -1 -5 -7 0 -3C5 -7 8 -1 0 5Z', c),
    2: lambda c: P('M0 -6C8 0 5 6 0 2C-5 6 -8 0 0 -6Z M-2 6H2L0 1Z', c),
    3: lambda c: C(0, -3, 2.7, c) + C(-3, 1.2, 2.7, c) + C(3, 1.2, 2.7, c) + P('M-1.6 6H1.6L0 0Z', c),
    4: lambda c: C(0, 0, 4, c),
    5: lambda c: Pg(etoile_pts(5.2, 2.2), c),
    6: lambda c: '',
}
@flottant
def carte(a='ivoire', b='vif', forme=0): return R(-8, -12, 16, 24, a, 2.6) + _PIPS[int(forme)](b)
@flottant
def eventail(a='ivoire', b='vif', c='marine', f1=1, f2=2, f3=0):
    return (G(G(carte(a, c, f1), 0, -14), 0, 14, 1, -24) + G(G(carte(teinte(a, -0.08), b, f2), 0, -14), 0, 14, 1, 0) + G(G(carte(a, c, f3), 0, -14), 0, 14, 1, 24))
@flottant
def dos(a='vif', b='ivoire'): return R(-8, -12, 16, 24, b, 2.6) + R(-6, -10, 12, 20, a, 1.4) + P('M0 -6L4 0L0 6L-4 0Z', b)
_POINTS_DE = {1: [(0, 0)], 2: [(-4, -4), (4, 4)], 3: [(-4.5, -4.5), (0, 0), (4.5, 4.5)], 4: [(-4, -4), (4, -4), (-4, 4), (4, 4)],
              5: [(-4.5, -4.5), (4.5, -4.5), (0, 0), (-4.5, 4.5), (4.5, 4.5)], 6: [(-4, -5), (4, -5), (-4, 0), (4, 0), (-4, 5), (4, 5)]}
@flottant
def de(a='ivoire', b='marine', k=5): return R(-9.5, -9.5, 19, 19, a, 4) + ''.join(C(x, y, 1.8, b) for x, y in _POINTS_DE[int(k)])
@flottant
def jeton(a='or', b='or-'): return C(0, 0, 8.5, b) + C(0, 0, 6.3, a)
@debout
def pile(a='or', b='or-', k=4):
    s = ''
    for i in range(int(k)): s += E(0, -1.8 - 3.4 * i, 8, 3, b) + E(0, -3.4 - 3.4 * i, 8, 3, a)
    return s
@flottant
def gemme(a='turquoise', b='turquoise-', c='blanc'): return P('M-9 -3L-4.5 -9H4.5L9 -3L0 10Z', a) + P('M-9 -3H9L0 10Z', b) + P('M-4.5 -9L-2 -3H2L4.5 -9Z', c, 0.55)
@flottant
def engrenage(a='gris', b='marine', k=8):
    k = int(k); pts = []
    for i in range(k):
        t = 360 / k * i
        for dt, r in ((-0.28, 8.2), (-0.2, 11.5), (0.2, 11.5), (0.28, 8.2)):
            ang = math.radians(t + dt * 360 / k)
            pts.append((r * math.cos(ang), r * math.sin(ang)))
    return Pg(pts, a) + C(0, 0, 3.6, b)
@flottant
def pioche(a='gris+', b='bois'): return S('M-8 11L5 -6', b, 2.4) + P('M-5 -10Q7 -15 15 -3Q7 -8 0 -4Z', a)
@flottant
def hache(a='gris+', b='bois'): return S('M-6 13L4 -9', b, 2.4) + P('M1 -13Q12 -14 13 -3Q9 3 4 -2Z', a)
@flottant
def epee(a='gris+', b='or', c='bois'):
    return P('M-1.9 -15L0 -20L1.9 -15V5H-1.9Z', a) + R(-6.5, 5, 13, 2.6, b, 1.2) + R(-1.3, 7.6, 2.6, 6, c) + C(0, 15, 2.1, b)
@flottant
def epees(a='gris+', b='or', c='bois'): return G(epee(a, b, c), 0, 0, 1, -38) + G(epee(a, b, c), 0, 0, 1, 38)
@flottant
def bouclier(a='vif', b='ivoire'): return P('M-10 -11H10V1Q10 9 0 14Q-10 9 -10 1Z', a) + P('M-2.2 -11H2.2V13Q0 14 0 14Q0 14 -2.2 13Z', b) + R(-10, -4, 20, 4.4, b)
@flottant
def heaume(a='gris+', b='marine', c='vif'):
    return P('M0 -11Q8 -20 13 -10Q6 -13 0 -9Z', c) + P('M-9 10V-3A9 10 0 0 1 9 -3V10Z', a) + R(-6, -3, 12, 2.4, b, 1) + R(-1.1, -3, 2.2, 10, b)
@flottant
def casque(a='gris+', b='ivoire', c='or'):
    return P('M-9 -1Q-17 -3 -16 -13Q-13 -7 -8 -6Z M9 -1Q17 -3 16 -13Q13 -7 8 -6Z', b) + P('M-10 6A10 12 0 0 1 10 6Z', a) + R(-11, 4, 22, 3.4, c, 1) + R(-1.5, -6, 3, 14, c)
@flottant
def couronne(a='or', b='vif', c='or-'):
    return (P('M-13 8L-15 -8L-7 0L0 -11L7 0L15 -8L13 8Z', a) + R(-13, 6, 26, 3.4, c, 1) + C(-15, -9, 1.9, a) + C(0, -12.5, 1.9, a) + C(15, -9, 1.9, a)
            + C(0, 2, 2.1, b) + C(-7, 3.5, 1.4, b) + C(7, 3.5, 1.4, b))
@flottant
def cle(a='or'): return S('M-5 0a5 5 0 1 0 -10 0a5 5 0 1 0 10 0M-5 0H13M9 0V5M13 0V4', a, 2.6)
@debout
def coffre(a='bois', b='or', c='brun'):
    return R(-11, -10, 22, 10, a) + P('M-11 -10A11 8 0 0 1 11 -10Z', c) + R(-11, -11.2, 22, 2.4, b) + R(-2.2, -12.5, 4.4, 5.5, b, 1) + R(-7.5, -18, 1.8, 18, b, 0, 0.7) + R(5.7, -18, 1.8, 18, b, 0, 0.7)
@debout
def tonneau(a='bois', b='brun'): return P('M-8 -18Q-12.5 -9 -8 0H8Q12.5 -9 8 -18Z', a) + S('M-9.8 -13H9.8M-9.8 -5H9.8', b, 1.4)
@debout
def caisse(a='bois', b='brun'): return R(-8, -14, 16, 14, a, 1) + S('M-8 -14L8 0M8 -14L-8 0', b, 1.3) + S('M-8 -14H8V0H-8Z', b, 1.3)
@flottant
def fiole(a='azur', b='#7AC74F', c='bois'):
    return (P('M-3 -14H3V-6L9 6Q10 11 6 11H-6Q-10 11 -9 6L-3 -6Z', a, 0.9) + P('M-6 0H6L9 6Q10 11 6 11H-6Q-10 11 -9 6Z', b) + R(-3.6, -17, 7.2, 3.6, c, 1)
            + C(-2, 5, 1.2, W, 0.7) + C(2.5, 7.5, 0.9, W, 0.7))
@debout
def chaudron(a='#3A3A44', b='#7AC74F', c='blanc'):
    return (R(-9, -2, 3, 2.4, a) + R(6, -2, 3, 2.4, a) + P('M-12 -15Q-14 -1 0 -1Q14 -1 12 -15Z', a) + R(-13.5, -17.5, 27, 3.4, a, 1.6) + E(0, -16.5, 10.5, 1.7, b)
            + C(-4, -21, 2, b) + C(3, -24, 2.6, b) + C(7, -20.5, 1.3, b))
@flottant
def livre(a='bordeaux', b='or', c='ivoire'):
    return R(-10, -12, 20, 24, a, 2) + R(-10, -12, 4, 24, teinte(a, -0.25), 1) + R(-3, 9.6, 12, 1.4, c) + P('M2 -6L7 -1L2 4L-3 -1Z', b)
@flottant
def parchemin(a='sable+', b='vif', c='bois'):
    return (R(-12, -11, 24, 22, a) + R(-14, -14, 28, 4, teinte(a, -0.15), 2) + R(-14, 10, 28, 4, teinte(a, -0.15), 2)
            + S('M-8 5Q-3 -6 1 1T7 -4', c, 1.1) + S('M5 -8l4 4m0 -4l-4 4', b, 1.5))
@flottant
def lanterne(a='vif', b='or'):
    return (S('M0 -12V-18M0 12V17', b, 1.2) + E(0, 0, 8.5, 10.5, a) + S('M-3.5 -9.5Q-6 0 -3.5 9.5M3.5 -9.5Q6 0 3.5 9.5', b, 0.7)
            + R(-4.2, -12.5, 8.4, 2.6, b, 1) + R(-4.2, 9.9, 8.4, 2.6, b, 1))
@flottant
def sablier(a='azur', b='or', c='bois'):
    return P('M-6.5 -11H6.5L1 0L6.5 11H-6.5L-1 0Z', a, 0.9) + P('M-4 -6H4L0 0.5Z M-5.2 11L0 4.5L5.2 11Z', b) + R(-8.5, -14, 17, 3.2, c, 1) + R(-8.5, 10.8, 17, 3.2, c, 1)
@flottant
def bulle(a='blanc'): return P('M-13 -9Q-13 -13 -9 -13H9Q13 -13 13 -9V2Q13 6 9 6H-1L-7 12V6H-9Q-13 6 -13 2Z', a)
@flottant
def crayon(a='jaune', b='marine', c='rose'):
    return G(R(-2.4, -11, 4.8, 18, a) + P('M-2.4 7H2.4L0 13Z', '#E9C98A') + P('M-0.9 10.8H0.9L0 13Z', b) + R(-2.4, -14, 4.8, 3.4, c, 1), 0, 0, 1, 35)
@flottant
def pinceau(a='bois', b='vif'): return G(R(-1.5, -14, 3, 18, a, 1) + R(-2.2, 3, 4.4, 3, '#9AA3AD') + P('M-2.4 6H2.4Q3 11 0 14Q-3 11 -2.4 6Z', b), 0, 0, 1, 35)
@flottant
def palette(a='bois+'):
    return (P('M0 -10C10 -10 14 -3 13 2C12 9 5 11 -3 10C-11 9 -14 3 -13 -2C-12 -8 -6 -10 0 -10Z', a) + C(-7, 3, 2.2, '#3A2A1E', 0.5)
            + C(-6, -4, 2.2, '#E03A2A') + C(0, -6, 2.2, '#F2C14E') + C(6, -3.5, 2.2, '#3F8EC2') + C(7, 3.5, 2.2, '#5C9C48'))
@flottant
def cadre(a='or', b='azur', c='vif', d='marine'):
    return R(-12, -10, 24, 20, a, 1) + R(-9.5, -7.5, 19, 15, b) + C(-3.5, -1, 4, c) + P('M-9.5 7.5L1 -3L9.5 5V7.5Z', d)
@flottant
def vitrail(a='vif', b='or', c='bleu', d='#5C9C48', e='marine'):
    return (P('M-10 15V-5A10 10 0 0 1 10 -5V15Z', e) + P('M-8 -5A8 8 0 0 1 -0.7 -13V-5Z', a) + P('M0.7 -13A8 8 0 0 1 8 -5H0.7Z', b)
            + R(-8, -3.6, 7.3, 8, c) + R(0.7, -3.6, 7.3, 8, d) + R(-8, 5.8, 7.3, 7.6, b) + R(0.7, 5.8, 7.3, 7.6, a))
@flottant
def mosaique(a='bleu', b='or', c='vif', d='ivoire', e='turquoise', k=3):
    k = int(k); cs = (a, b, c, d, e); t = 7.4; s = ''
    for i in range(k):
        for j in range(k):
            s += R((i - k / 2) * t + 0.5, (j - k / 2) * t + 0.5, t - 1, t - 1, cs[(i * 2 + j * 3) % 5], 1.3)
    return s
@flottant
def azulejo(a='blanc', b='bleu', c='or'):
    return (R(-10, -10, 20, 20, a, 2) + P('M0 -8L8 0L0 8L-8 0Z', b) + C(0, 0, 3, c) + ''.join(C(x, y, 1.5, b) for x in (-7.5, 7.5) for y in (-7.5, 7.5)))
def _hexa(x, y, r, c): return Pg([(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in range(-90, 270, 60)], c)
@flottant
def hexas(a='#E9C25C', b='#5C9C48', c='#C4623A'): return _hexa(0, -11, 13, a) + _hexa(-12.5, 11, 13, b) + _hexa(12.5, 11, 13, c)
@flottant
def hexa(a='#5C9C48', r=13): return _hexa(0, 0, r, a)
_BLOCS = dict(L=((0, 0), (0, 1), (0, 2), (1, 2)), T=((0, 0), (1, 0), (2, 0), (1, 1)), S=((1, 0), (2, 0), (0, 1), (1, 1)), I=((0, 0), (0, 1), (0, 2), (0, 3)),
              O=((0, 0), (1, 0), (0, 1), (1, 1)), P=((0, 0), (1, 0), (0, 1), (1, 1), (0, 2)), U=((0, 0), (2, 0), (0, 1), (1, 1), (2, 1)), X=((1, 0), (0, 1), (1, 1), (2, 1), (1, 2)),
              V=((0, 0), (0, 1), (0, 2), (1, 2), (2, 2)), D=((0, 0), (1, 0)), Z=((0, 0), (1, 0), (1, 1), (2, 1)))
@flottant
def bloc(a='vif', forme=0, t=6):
    cases = list(_BLOCS.values())[int(forme) % len(_BLOCS)]
    w = max(x for x, _ in cases) + 1; h = max(y for _, y in cases) + 1
    return ''.join(R((x - w / 2) * t + 0.4, (y - h / 2) * t + 0.4, t - 0.8, t - 0.8, a, 1) for x, y in cases)
@flottant
def domino(a='ivoire', b='marine', h=3, bas=5):
    return (R(-7, -13.5, 14, 27, a, 2.6) + S('M-4.5 0H4.5', b, 0.9) + G(''.join(C(x * 0.62, y * 0.62, 1.3, b) for x, y in _POINTS_DE[int(h)]), 0, -6.8)
            + G(''.join(C(x * 0.62, y * 0.62, 1.3, b) for x, y in _POINTS_DE[int(bas)]), 0, 6.8))
@flottant
def triomino(a='ivoire', b='marine', k1=5, k2=3, k3=1):
    """Piece triangulaire, un chiffre a chaque pointe."""
    return P('M0 -13L13.5 10H-13.5Z', a) + S(_trace(str(int(k1)), 0, -5.6, 0.8) + _trace(str(int(k2)), -7.6, 6.3, 0.8) + _trace(str(int(k3)), 7.6, 6.3, 0.8), b, 1)
@debout
def pion(a='vif'): return C(0, -17, 4.8, a) + P('M-3 -13H3L6.5 -3H-6.5Z', a) + R(-8.5, -3.4, 17, 3.4, a, 1.6)
@debout
def meeple(a='vif'): return C(0, -20.5, 4.6, a) + P('M-4 -17H4L12.5 -10.5V-7H6L9 0H2.6L0 -5L-2.6 0H-9L-6 -7H-12.5V-10.5Z', a)
@flottant
def damier(a='ivoire', b='marine', k=4, t=6):
    k = int(k); s = R(-k * t / 2 - 1, -k * t / 2 - 1, k * t + 2, k * t + 2, b, 1.5)
    return s + ''.join(R((i - k / 2) * t, (j - k / 2) * t, t, t, a) for i in range(k) for j in range(k) if (i + j) % 2 == 0)
@flottant
def goban(a='#E0B66A', b='brun', c='noir', d='blanc'):
    g = ''.join('M%s -10V10M-10 %sH10' % (n(v), n(v)) for v in (-10, -5, 0, 5, 10))
    return R(-13, -13, 26, 26, a, 1.5) + S(g, b, 0.6) + ''.join(C(x, y, 2.2, c) for x, y in ((-5, -5), (0, 0), (5, -10), (-10, 5))) + ''.join(C(x, y, 2.2, d) for x, y in ((0, -5), (5, 0), (-5, 5), (5, 10)))
@debout
def drapeau(a='vif', b='bois'): return S('M0 0V-26', b, 1.6) + P('M0.8 -26H15L11 -21L15 -16H0.8Z', a)
@debout
def fanion(a='blanc', b='noir', c='bois'):
    s = S('M0 0V-26', c, 1.6) + R(1, -26, 15, 10, a)
    return s + ''.join(R(1 + 3 * i, -26 + 3.33 * j, 3, 3.33, b) for i in range(5) for j in range(3) if (i + j) % 2 == 0)
@debout
def sac(a='#C89A50', b='or', c='bois'):
    return P('M-9 0Q-14 -11 -4 -17H4Q14 -11 9 0Z', a) + P('M-4 -17L-6.5 -23H6.5L4 -17Z', a) + S('M-4.5 -17H4.5', c, 1.6) + C(0, -8, 3.6, b)
@flottant
def ancre(a='gris+'): return S('M0 -8V11M-9 3Q-9 11 0 11Q9 11 9 3M-5 -3H5M3 -11.5a3 3 0 1 0 -6 0a3 3 0 1 0 6 0', a, 2.4)
@debout
def enclume(a='acier'): return P('M-13 -13H10Q15 -13 16 -9.5H5Q3.5 -5 6 -3V0H-8V-3Q-5.5 -5 -6.5 -9.5Q-12 -9.5 -13 -13Z', a)
@debout
def amphore(a='terre', b='marine'):
    return S('M-4 -22Q-10 -20 -7 -13M4 -22Q10 -20 7 -13', a, 1.5) + P('M-3 -27H3V-23Q9 -19 8 -11Q7 -3 2 0H-2Q-7 -3 -8 -11Q-9 -19 -3 -23Z', a) + S('M-7.6 -14H7.6', b, 1.6)
@flottant
def ankh(a='or'): return S('M0 -1V14M-7 3.5H7M0 -1C-7 -7 -5 -14 0 -14C5 -14 7 -7 0 -1Z', a, 3)
@debout
def bol(a='terre', b='or'): return P('M-7.5 -7Q0 -15 7.5 -7Z', b) + P('M-9 -7H9Q9 0 0 0Q-9 0 -9 -7Z', a)
@flottant
def nigiri(a='blanc', b='#F28B5B', c='noir'): return R(-11, -2, 22, 8.5, a, 4.2) + P('M-12 0Q0 -12 12 0Q0 -4 -12 0Z', b) + R(-2.2, -5.5, 4.4, 12, c)
@flottant
def maki(a='blanc', b='#F28B5B', c='#22332E'): return C(0, 0, 9.5, c) + C(0, 0, 7, a) + C(-1.5, -1, 2.6, b) + C(2.2, 1.6, 1.8, '#5C9C48')
@debout
def burger(a='#E0A040', b='#5C9C48', c='brun', d='jaune'):
    return R(-11, -4.5, 22, 4.5, a, 2) + R(-11.5, -8, 23, 3.6, c, 1.6) + P('M-12 -8H12L9 -5.5L6 -8L3 -5.5L0 -8L-3 -5.5L-6 -8L-9 -5.5Z', d) + R(-12, -10.5, 24, 2.6, b, 1.3) + P('M-11.5 -10.5A11.5 9 0 0 1 11.5 -10.5Z', a)
@flottant
def haricot(a='vif', b='ivoire'): return P('M-9 -2Q-9 -10 0 -10Q10 -10 10 -1Q10 8 3 9Q-3 9 -2 4Q-1 0 -5 1Q-9 2 -9 -2Z', a) + E(3.5, -4.5, 3, 1.6, b, 0.6)
@flottant
def carotte(a='orange', b='#5C9C48'): return P('M0 -6Q-5 -14 -1 -15Q0 -11 0 -6Q0 -11 1 -15Q5 -14 0 -6Z M-5 -8Q-1 -11 0 -6Z M5 -8Q1 -11 0 -6Z', b) + P('M-4.5 -6Q0 -9 4.5 -6L0 13Z', a)
@flottant
def tomate(a='vif', b='#5C9C48'): return C(0, 1, 9, a) + Pg(etoile_pts(5, 1.8, 5, 0, -6.5), b)
@flottant
def salade(a='#8CC46A', b='#5C9C48'): return C(-4, 1, 6.5, b) + C(4.5, 1, 6.5, b) + C(0, -3.5, 6.5, b) + C(0, 2, 6, a)
@debout
def cloche(a='or', b='bois'): return C(0, -13, 2, a) + P('M-10 -2.5A10 9.5 0 0 1 10 -2.5Z', a) + R(-12.5, -3, 25, 3, b, 1.5)
@debout
def bouteille(a='#2F5A3A', b='ivoire'): return R(-1.7, -24, 3.4, 10, a, 1) + R(-4, -15, 8, 15, a, 2.4) + R(-4, -9.5, 8, 5.6, b)
@debout
def chope(a='or', b='blanc', c='bois'):
    return S('M7 -12H11V-4H7', c, 2) + R(-7, -15, 14, 15, a, 2) + S('M-2.5 -11V-3M2.5 -11V-3', c, 0.9) + C(-4.5, -15.5, 3.2, b) + C(0, -17, 3.6, b) + C(4.5, -15.5, 3.2, b)
@flottant
def ballon(a='bois', b='blanc'): return G(E(0, 0, 11, 6.5, a) + S('M-4.5 0H4.5M-3 -1.8V1.8M0 -1.8V1.8M3 -1.8V1.8', b, 0.9), 0, 0, 1, -25)
@flottant
def puce(a='#22332E', b='turquoise', c='or'):
    p = ''.join('M%s -13V-9M%s 9V13M-13 %sH-9M9 %sH13' % (n(v), n(v), n(v), n(v)) for v in (-5, 0, 5))
    return S(p, c, 1.4) + R(-9.5, -9.5, 19, 19, a, 2) + R(-4.5, -4.5, 9, 9, b, 1)
@flottant
def billes(a='vif', b='jaune', c='bleu', d='#5C9C48'):
    s = ''
    for (x, y), col in zip(((-6.5, -5.5), (6, -6.5), (-7, 6.5), (5.5, 6), (0, 0)), (a, b, c, d, a)):
        s += C(x, y, 5.6, col) + C(x - 1.8, y - 1.8, 1.4, W, 0.7)
    return s
@flottant
def cadran(a='ivoire', b='vif', c='orange', d='jaune', e='marine'):
    return (P('M-15 6A15 15 0 0 1 15 6Z', a) + P('M0 6L-4.6 -8.3A15 15 0 0 1 4.6 -8.3Z', b) + P('M0 6L-8.8 -6.1A15 15 0 0 1 -4.6 -8.3Z M0 6L4.6 -8.3A15 15 0 0 1 8.8 -6.1Z', c)
            + S('M0 6L6 -9', e, 1.6) + C(0, 6, 2.6, e))
@flottant
def ampoule(a='jaune', b='gris'): return C(0, -3, 8.5, a) + R(-3.5, 4, 7, 5.5, b, 1.2) + S('M-2.5 -1L0 3L2.5 -1', '#F28C28', 1)
@flottant
def tuilemj(a='ivoire', b='#2F7A4A', c='vif', k=0):
    s = R(-7.5, -10, 15, 20, a, 2.4) + R(-7.5, 7, 15, 3, b, 1.4)
    if int(k) == 0: return s + C(0, -4.5, 3, c) + C(-3, 2, 2, b) + C(3, 2, 2, b)
    if int(k) == 1: return s + R(-4.5, -7, 2, 6, b, 1) + R(-1, -7, 2, 6, b, 1) + R(2.5, -7, 2, 6, b, 1) + R(-1, 0, 2, 6, c, 1)
    return s + R(-3.5, -6.5, 7, 10, c, 1)
@flottant
def chapeau(a='prune', b='or'): return P('M-8.5 7L2 -16L8.5 7Q0 4 -8.5 7Z', a) + P('M-14 8Q0 3 14 8Q0 14 -14 8Z', a) + P('M-6.3 2.2Q0 -0.5 7.2 2.2L8 5.5Q0 2.5 -7.6 5.5Z', b)
@flottant
def stetson(a='bois', b='brun'): return P('M-17 4Q-8 11 0 7Q8 11 17 4Q9 14 0 11Q-9 14 -17 4Z', a) + P('M-8 7Q-10 -9 -3 -9Q0 -6 3 -9Q10 -9 8 7Q0 4 -8 7Z', a) + P('M-8.4 3Q0 0 8.4 3L8 6.6Q0 3.6 -8 6.6Z', b)
@flottant
def hautdeforme(a='noir', b='vif'): return R(-7, -12, 14, 17, a, 1) + R(-12, 4, 24, 3.4, a, 1.6) + R(-7, 0, 14, 3.2, b)
@debout
def tombe(a='pierre', b='acier'): return P('M-7 0V-12A7 7 0 0 1 7 -12V0Z', a) + S('M0 -15V-6M-3 -12H3', b, 1.5)
@flottant
def billet(a='#5C9C48', b='ivoire'): return R(-12, -6.5, 24, 13, a, 1.5) + R(-10, -4.5, 20, 9, b, 1, 0.35) + C(0, 0, 3.4, b)
@flottant
def boussole(a='ivoire', b='vif', c='marine'):
    return C(0, 0, 11.5, c) + C(0, 0, 9.5, a) + P('M0 -8L2.4 0H-2.4Z', b) + P('M0 8L2.4 0H-2.4Z', c) + C(0, 0, 1.2, a)
@flottant
def ticket(a='ivoire', b='vif'): return R(-11, -6, 22, 12, a, 1.5) + R(-11, -6, 6, 12, b, 1.5) + S('M-2 -2.5H8M-2 1H5', b, 1)
@flottant
def cible(a='blanc', b='vif'): return C(0, 0, 11, b) + C(0, 0, 8, a) + C(0, 0, 5, b) + C(0, 0, 2, a)
@flottant
def oeil(a='ivoire', b='turquoise', c='marine'): return P('M-13 0Q0 -11 13 0Q0 11 -13 0Z', a) + C(0, 0, 4.6, b) + C(0, 0, 2, c)
@flottant
def main(a='ivoire'): return P('M-6 12V1L-9 -3Q-9.5 -6 -6.5 -5L-4 -2V-11Q-2.5 -13 -1 -11V-13Q0.5 -15 2 -13V-11Q3.5 -13 5 -11V-8Q6.5 -10 8 -8V4Q8 9 5 12Z', a)
@flottant
def plume(a='ivoire', b='marine'): return G(P('M0 -14Q7 -6 3 6L0 9L-3 6Q-7 -6 0 -14Z', a) + S('M0 -9V15', b, 1), 0, 0, 1, 30)
@debout
def bougie(a='ivoire', b='orange', c='or'): return R(-2.6, -13, 5.2, 13, a, 1) + P('M0 -21Q3 -17 0 -14Q-3 -17 0 -21Z', b) + R(-5, -1.5, 10, 2.4, c, 1)
@flottant
def masque(a='ivoire', b='or', c='marine'):
    return P('M-13 -6Q0 -11 13 -6Q14 4 7 6Q3 6 0 2Q-3 6 -7 6Q-14 4 -13 -6Z', a) + E(-6, -1, 3.6, 2.4, c) + E(6, -1, 3.6, 2.4, c) + P('M11 -7Q15 -15 20 -15Q17 -9 13 -5Z', b)
@flottant
def lingot(a='or', b='or-'): return P('M-10 5L-7 -5H7L10 5Z', a) + P('M-10 5L-7 -5H-3L-5 5Z', b)
@flottant
def atome(a='turquoise', b='ivoire'):
    o = '<ellipse cx="0" cy="0" rx="14" ry="5" fill="none" stroke="%s" stroke-width="1.3" transform="rotate(%s)"/>'
    return ''.join(o % (a, r) for r in (0, 60, 120)) + C(0, 0, 3, b)
@flottant
def roue(a='bois', b='brun'):
    r = ''.join('M0 0L%s %s' % (n(9 * math.cos(math.radians(t))), n(9 * math.sin(math.radians(t)))) for t in range(0, 360, 45))
    return S('M9 0a9 9 0 1 0 -18 0a9 9 0 1 0 18 0', a, 2.6) + S(r, a, 1.3) + C(0, 0, 2.2, b)
@flottant
def note(a='marine'): return S('M-4 8V-9L7 -12V5', a, 1.8) + E(-7, 8, 3.6, 2.7, a) + E(4, 5, 3.6, 2.7, a)
@flottant
def rosace(a='or', b='ivoire', k=6):
    k = int(k); w = math.pi / k; s = ''
    for i in range(k):
        t = 2 * math.pi * i / k - math.pi / 2
        s += Pg([(0, 0), (7.5 * math.cos(t - w), 7.5 * math.sin(t - w)), (13.5 * math.cos(t), 13.5 * math.sin(t)), (7.5 * math.cos(t + w), 7.5 * math.sin(t + w))], a if i % 2 == 0 else b)
    return s
@debout
def borne(a='blanc', b='vif'): return P('M-6 0V-10A6 6 0 0 1 6 -10V0Z', a) + P('M-6 -10A6 6 0 0 1 6 -10Z', b)
@flottant
def feuillet(a='blanc', b='azur-'): return R(-11, -14, 22, 28, a, 1.5) + S('M-7 -8H7M-7 -3H7M-7 2H7M-7 7H2', b, 1.1)
@flottant
def tuile(a='ivoire', b='vif', forme=4):
    if int(forme) == 7: return R(-9, -9, 18, 18, a, 2.5) + C(5, 5, 1.3, b)
    return R(-9, -9, 18, 18, a, 2.5) + _PIPS[int(forme)](b)
# Lettres et chiffres au trait (cadre de 4 x 6 autour du centre), pour les jeux de lettres et de tuiles numerotees.
_GLYPHES = {
    'A': 'M-2 3L0 -3L2 3M-1.2 1H1.2', 'B': 'M-2 -3V3H0.6Q2 3 2 1.5Q2 0 0.6 0H-2M0.6 0Q1.8 0 1.8 -1.5Q1.8 -3 0.6 -3H-2',
    'C': 'M2 -2Q1 -3 0 -3Q-2 -3 -2 0Q-2 3 0 3Q1 3 2 2', 'D': 'M-2 -3V3H-0.5Q2 3 2 0Q2 -3 -0.5 -3H-2', 'E': 'M2 -3H-2V3H2M-2 0H1',
    'F': 'M2 -3H-2V3M-2 0H1', 'G': 'M2 -2Q1 -3 0 -3Q-2 -3 -2 0Q-2 3 0 3Q2 3 2 0.5H0.3', 'H': 'M-2 -3V3M2 -3V3M-2 0H2',
    'I': 'M0 -3V3M-1.2 -3H1.2M-1.2 3H1.2', 'J': 'M1.5 -3V1.5Q1.5 3 0 3Q-1.5 3 -1.5 1.5', 'K': 'M-2 -3V3M2 -3L-2 0.5M-0.5 -0.6L2 3',
    'L': 'M-2 -3V3H2', 'M': 'M-2 3V-3L0 0.5L2 -3V3', 'N': 'M-2 3V-3L2 3V-3', 'O': 'M0 -3Q-2 -3 -2 0Q-2 3 0 3Q2 3 2 0Q2 -3 0 -3Z',
    'P': 'M-2 3V-3H0.5Q2 -3 2 -1.2Q2 0.5 0.5 0.5H-2', 'Q': 'M0 -3Q-2 -3 -2 0Q-2 3 0 3Q2 3 2 0Q2 -3 0 -3ZM0.6 1.4L2.2 3.2',
    'R': 'M-2 3V-3H0.5Q2 -3 2 -1.2Q2 0.5 0.5 0.5H-2M0.2 0.5L2 3', 'S': 'M2 -2.2Q1.2 -3 0 -3Q-2 -3 -2 -1.5Q-2 0 0 0Q2 0 2 1.5Q2 3 0 3Q-1.2 3 -2 2.2',
    'T': 'M-2 -3H2M0 -3V3', 'U': 'M-2 -3V1Q-2 3 0 3Q2 3 2 1V-3', 'V': 'M-2 -3L0 3L2 -3', 'W': 'M-2.4 -3L-1.2 3L0 -1L1.2 3L2.4 -3',
    'X': 'M-2 -3L2 3M2 -3L-2 3', 'Y': 'M-2 -3L0 0L2 -3M0 0V3', 'Z': 'M-2 -3H2L-2 3H2',
    '0': 'M0 -3Q-1.8 -3 -1.8 0Q-1.8 3 0 3Q1.8 3 1.8 0Q1.8 -3 0 -3Z', '1': 'M-1 -1.8L0.3 -3V3', '2': 'M-1.8 -1.8Q-1.8 -3 0 -3Q1.8 -3 1.8 -1.4Q1.8 -0.2 -1.8 3H1.9',
    '3': 'M-1.7 -2.4Q-0.8 -3 0 -3Q1.7 -3 1.7 -1.6Q1.7 -0.2 0 -0.1Q1.9 0 1.9 1.5Q1.9 3 0 3Q-1 3 -1.8 2.3', '4': 'M1 3V-3L-2 1.2H2',
    '5': 'M1.7 -3H-1.5V-0.5Q-0.6 -0.9 0.2 -0.9Q1.9 -0.9 1.9 1Q1.9 3 0 3Q-1 3 -1.8 2.3',
    '6': 'M1.5 -2.6Q0.8 -3 0.1 -3Q-1.8 -3 -1.8 0.6Q-1.8 3 0 3Q1.8 3 1.8 1.1Q1.8 -0.6 0 -0.6Q-1.3 -0.6 -1.8 0.6', '7': 'M-1.8 -3H1.8L-0.6 3',
    '8': 'M0 -0.2Q-1.6 -0.2 -1.6 -1.6Q-1.6 -3 0 -3Q1.6 -3 1.6 -1.6Q1.6 -0.2 0 -0.2Q-1.9 -0.2 -1.9 1.4Q-1.9 3 0 3Q1.9 3 1.9 1.4Q1.9 -0.2 0 -0.2Z',
    '9': 'M1.8 -0.6Q1.3 0.6 0 0.6Q-1.8 0.6 -1.8 -1.1Q-1.8 -3 0 -3Q1.8 -3 1.8 -0.6Q1.8 3 -0.1 3Q-0.8 3 -1.5 2.6', '-': 'M-1.5 0H1.5',
}
_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
def _trace(ch, x=0, y=0, s=1):
    """Le trace d'une lettre ou d'un chiffre, deplace en (x, y) et agrandi s fois : des coordonnees deja calculees, sans groupe autour."""
    d, px, py = '', 0, 0
    for cmd, reste in re.findall(r'([MLHVQZ])([^MLHVQZ]*)', _GLYPHES[ch]):
        v = [float(t) for t in reste.split()]
        if cmd == 'Z': d += 'Z'; continue
        if cmd == 'H': pts = [(v[0], py)]; cmd = 'L'
        elif cmd == 'V': pts = [(px, v[0])]; cmd = 'L'
        else: pts = list(zip(v[0::2], v[1::2]))
        px, py = pts[-1]
        d += cmd + ' '.join('%s %s' % (n(x + s * qx), n(y + s * qy)) for qx, qy in pts)
    return d
def _signe(ch, c, x=0, y=0, s=1, w=1.1):
    """Une lettre ou un chiffre, centre en (x, y), agrandi s fois, trait de largeur w."""
    return S(_trace(ch, x, y, s), c, w)
def _nombre(v, c, x=0, y=0, s=1, w=1.1):
    t = str(int(v))
    return S(''.join(_trace(ch, x + (i - (len(t) - 1) / 2) * 4.6 * s, y, s) for i, ch in enumerate(t)), c, w)
@flottant
def tuilelettre(a='#E9C98A', b='marine', k=0, v=1):
    """Tuile de jeu de lettres : la k-ieme lettre de l'alphabet (0 = A) et sa valeur dans le coin."""
    return R(-9, -9, 18, 18, a, 2.5) + _signe(_ALPHABET[int(k)], b, -0.9, -0.9, 1.85, 1.8) + _nombre(v, b, 5.4, 5.3, 0.6, 0.8)
@flottant
def grillelettres(a='ivoire', b='marine', c='creme'):
    """Seize des a lettres, quatre par quatre."""
    s, d = '', ''
    for j, mot in enumerate(('JEUX', 'MOTS', 'LIRE', 'DAME')):
        for i, ch in enumerate(mot):
            x, y = (i - 1.5) * 8, (j - 1.5) * 8
            s += R(x - 3.5, y - 3.5, 7, 7, c if (i + j) % 2 else a, 1.7)
            d += _trace(ch, x, y, 0.78)
    return s + S(d, b, 0.95)
@flottant
def alveoles(a='#8A9AA6', b='#4E8A4A', c='#4A9AC8', d='#6FB0A0', e='#E9C25C', f='#3F7A42'):
    """Dix tuiles hexagonales qui pavent toute la vignette (a poser en 0,0) : trois, quatre, trois."""
    rangs = (((10, 8, a), (34.25, 8, b), (58.5, 8, c)), ((-2.1, 29, d), (22.1, 29, f), (46.4, 29, d), (70.6, 29, a)), ((10, 50, e), (34.25, 50, c), (58.5, 50, b)))
    return ''.join(_hexa(x, y, 13.3, col) for rang in rangs for x, y, col in rang)
@flottant
def tuilechiffre(a='ivoire', b='vif', k=7):
    """Tuile haute a chiffre de couleur, avec son creux rond."""
    return R(-8, -12, 16, 24, a, 2.6) + _nombre(k, b, 0, -4.2, 1.7 if int(k) < 10 else 1.25, 1.9) + C(0, 6.4, 2.7, teinte(a, -0.14))
@flottant
def nombre(a='marine', k=7):
    """Un nombre seul (la taille se regle a la pose)."""
    return _nombre(k, a, 0, 0, 1, 1.15)
@flottant
def lettre(a='marine', k=0):
    """La k-ieme lettre de l'alphabet (0 = A), seule."""
    return _signe(_ALPHABET[int(k)], a, 0, 0, 1, 1.15)
@flottant
def cartechiffre(a='vif', b='ivoire', k=7, ovale=1):
    """Carte a grand nombre. Avec ovale : carte de couleur a, ovale b, nombre de couleur a. Sans : carte a, nombre b."""
    t = 1.75 if len(str(int(k))) == 1 else 1.2
    if int(ovale): return R(-8, -12, 16, 24, a, 2.6) + G(E(0, 0, 5.8, 8.6, b), 0, 0, 1, 18) + _nombre(k, a, 0, 0, t, 1.9)
    return R(-8, -12, 16, 24, a, 2.6) + _nombre(k, b, 0, 0, t, 1.9)
def _valeur(v, c, x, y, s, w):
    v = int(v)
    if v <= 0: return ''
    figures = {11: 'V', 12: 'D', 13: 'R', 14: 'A'}
    return _signe(figures[v], c, x, y, s, w) if v in figures else _nombre(v, c, x, y, s if v < 10 else s * 0.8, w)
@flottant
def cartejeu(a='ivoire', b='vif', forme=1, v=14):
    """Carte a jouer : sa valeur (2 a 10, 11 valet, 12 dame, 13 roi, 14 as) au-dessus de son enseigne."""
    return R(-8, -12, 16, 24, a, 2.6) + _valeur(v, b, 0, -5.2, 1.3, 1.6) + G(_PIPS[int(forme)](b), 0, 5.6, 0.72)
@flottant
def eventailvaleurs(a='ivoire', b='vif', c='marine', f1=1, f2=2, f3=0, v1=11, v2=9, v3=14):
    """Trois cartes a jouer en eventail, avec leur valeur."""
    def coin(fond, c2, forme, v):  # la valeur et l'enseigne dans le coin, seul endroit visible d'une carte recouverte
        return R(-8, -12, 16, 24, fond, 2.6) + _valeur(v, c2, -4.2, -7.4, 0.95, 1.35) + G(_PIPS[int(forme)](c2), -4.2, -1.3, 0.4) + G(_PIPS[int(forme)](c2), 1.8, 4.6, 0.85)
    return (G(G(coin(a, c, f1, v1), 0, -14), 0, 14, 1, -24) + G(G(coin(teinte(a, -0.08), b, f2, v2), 0, -14), 0, 14, 1, 0) + G(G(coin(a, c, f3, v3), 0, -14), 0, 14, 1, 24))
@flottant
def tuilever(a='ivoire', b='vif', k=24, c='#E8A020'):
    """Tuile haute : un nombre en haut, un ver en bas."""
    return R(-7, -13.5, 14, 27, a, 2.6) + S('M-4.5 0H4.5', b, 0.9) + _nombre(k, b, 0, -6.6, 1.05, 1.4) + S('M-3.6 7.6Q-1.8 4 0 7.6Q1.8 11.2 3.6 7.6', c, 2.2)
@flottant
def plaque(a='blanc', b='marine', k=12):
    """Petite plaque a numero."""
    return R(-5.5, -4, 11, 8, a, 1.6) + _nombre(k, b, 0, 0, 0.85, 1.1)
@flottant
def cerf(a='bois', b='sable', c='marine'):
    return (S('M-4 -7Q-9 -10 -8 -17M-7.6 -12L-12 -14M4 -7Q9 -10 8 -17M7.6 -12L12 -14', b, 1.7) + P('M-6 -6L-12.5 -8L-7 -1.5Z M6 -6L12.5 -8L7 -1.5Z', a)
            + P('M-6.5 -7Q0 -10.5 6.5 -7L3.6 8Q0 11.5 -3.6 8Z', a) + C(-2.9, -2, 1.3, c) + C(2.9, -2, 1.3, c) + E(0, 7.6, 2.2, 1.5, c))
@flottant
def rangees(a='vif', b='jaune', c='#5C9C48', d='bleu'):
    return ''.join(R(-18.4 + 6.2 * i, -13 + 6.8 * j, 5.2, 5.2, col, 1) for j, col in enumerate((a, b, c, d)) for i in range(6))
@flottant
def devoie(a='ivoire', b='marine', k=0):
    if int(k) == 0: v = S('M-9.5 -2.5H9.5M-9.5 2.5H9.5', b, 1.1) + S('M-6 -4.5V4.5M-2 -4.5V4.5M2 -4.5V4.5M6 -4.5V4.5', b, 0.8)
    else: v = S('M-9.5 -2.5Q2.5 -2.5 2.5 9.5M-9.5 2.5Q-2.5 2.5 -2.5 9.5', b, 1.1) + S('M-6 -4.5V4.5M-0.5 -3.5L-3.5 3.5M3.8 1L-3 4.5', b, 0.8)
    return R(-9.5, -9.5, 19, 19, a, 4) + v
@flottant
def croix(a='vif'): return S('M-7 -7L7 7M7 -7L-7 7', a, 4)
@flottant
def lion(a='#F2B33D', b='#B5651D', c='marine'):
    s = C(0, 0, 12, b) + ''.join(C(12 * math.cos(math.radians(t)), 12 * math.sin(math.radians(t)), 4, b) for t in range(0, 360, 40))
    return s + C(0, 1, 9, a) + E(0, 5.5, 4, 3, '#F6E7C8') + C(-3.6, -1, 1.4, c) + C(3.6, -1, 1.4, c) + P('M-1.6 3.6H1.6L0 5.6Z', c)
