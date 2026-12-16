import csv, sys, json, re, unicodedata, collections
p, cat, sortie = sys.argv[1], sys.argv[2], sys.argv[3]
rows = list(csv.DictReader(open(p, encoding='utf-8-sig')))
fiches = {f['id']: f for f in (json.loads(l.rstrip(',\n')) for l in open(cat, encoding='utf-8') if l.strip().startswith('{'))}
R = {int(r['rang_liste']): r for r in rows}

DOUBLON = {7: 'viticulture', 110: 'mission-planete-rouge'}
REED_CAT = {2:'eclipse', 4:'great-western-trail', 11:'agricola', 15:'through-the-ages', 19:'dominion', 21:'twilight-imperium',
  26:'dominion', 30:'7-wonders', 44:'camel-up', 49:'century-la-route-des-epices', 62:'kemet', 80:'dixit', 329:'dixit',
  138:'libertalia', 143:'san-juan', 144:'king-of-tokyo', 183:'la-granja', 362:'railroad-ink', 372:'saint-petersbourg',
  410:'castles-of-mad-king-ludwig', 431:'kingsburg', 503:'le-sherif-de-nottingham', 647:'carcassonne',
  340:'smash-up', 491:'smash-up', 554:'smash-up', 568:'smash-up', 681:'smash-up', 495:'ascension', 542:'ascension',
  544:'6-qui-prend', 14:'concordia', 153:'evolution', 218:'azul', 688:'catan'}
REED_INT = {141:38, 165:41, 241:22, 66:5, 155:45, 189:61, 222:136, 476:154, 474:396, 430:418, 438:427, 667:632, 515:458,
  569:358, 429:52, 645:275, 389:94, 466:562, 601:413, 682:692, 185:598, 224:598, 294:598, 169:37}
ECARTE = {1:'trois victoires immédiates, aucun point', 203:'objectif (magiciens et potions), aucun point', 707:'objectif (pierres précieuses), aucun point',
  87:'coopératif narratif, pas de score', 300:'victoire par influence et conditions, pas de total', 239:'victoire par régime, pas de total',
  172:'objectifs de scénario', 135:'contrôle politique, pas de points', 111:'marqueurs de victoire à poser, pas de points',
  158:'conditions de victoire par faction', 633:'conditions de victoire par faction', 194:'conditions de victoire, pas de points',
  272:'victoire militaire ou piste du destin', 319:'conditions de victoire, pas de points', 577:'volonté stratégique, pas de points',
  574:'contrôle de cités, pas de total', 565:'objectifs, pas de points', 622:'coopératif ou course à un objectif', 546:'cartes d’objectif, pas de total',
  277:'jetons de contrôle à poser, pas de points', 563:'jetons de mise, pas de points', 36:'jeu de figurines, issue par destruction ou scénario',
  193:'jeu de figurines, issue par destruction ou scénario', 609:'cadran d’honneur fourni, pas de total', 84:'campagne par quêtes gagnées',
  265:'vagues et vies par équipe, pas de points', 604:'siège asymétrique, pas de points'}
TRANCHER = {3:'campagne ; décompte de Clank!', 6:'campagne ; décompte par partie', 96:'campagne, points en fin de campagne', 226:'points de destin et d’histoire, but secret',
  637:'objectifs secrets ; points seulement si la pioche s’épuise', 191:'objectifs secrets ; points seulement si la pioche s’épuise', 671:'capital comparé à un rival',
  101:'points de vie du QG', 40:'médailles jusqu’au seuil du scénario', 159:'bannières jusqu’au seuil du scénario', 29:'points d’objectif par scénario',
  43:'un seul marqueur de PV', 327:'wargame long, PV par scénario', 238:'seuils de victoire, production', 285:'PV de fin avec conditions', 592:'un seul marqueur de PV',
  648:'PV et mort subite', 567:'PV par scénario', 406:'PV par scénario', 52:'PV par scénario', 458:'PV par scénario', 154:'piste de PV, victoire à 25', 464:'piste de PV',
  72:'grands électeurs comptés à la fin', 129:'jeu de figurines : points de flotte détruite', 530:'jeu de figurines : points d’objectif', 598:'touchdowns',
  521:'premier à 5 points', 655:'premier à 5 points', 712:'pions comptés sur le plateau', 715:'graines comptées dans les greniers', 558:'trésors comptés à la fin',
  202:'points de chemin comparés', 523:'renommée par scénario', 691:'premier à 80 points de ressources', 533:'premier à 7 étoiles, visibles sur les cartes',
  468:'premier à 7 ou 12 points, visibles sur les cartes', 215:'points de conquête ou victoire spéciale', 442:'points prévus, souvent ignorés',
  187:'le premier à résoudre gagne', 529:'premier à 7 points d’agenda', 433:'points par manche, rarement tenus', 246:'paru en 2026, règle inconnue', 692:'premier à 15 points, visibles sur le plateau'}
NOTES = {139:'écran des Aventuriers du Rail à étendre', 280:'écran des Aventuriers du Rail à étendre', 457:'écran des Aventuriers du Rail à étendre',
  513:'écran des Aventuriers du Rail à étendre', 628:'écran des Aventuriers du Rail à étendre', 440:'écran de Kingdomino à étendre',
  125:'feuille de la famille Très Futé !', 310:'feuille de la famille Très Futé !', 644:'feuille de la famille Qwixx', 575:'famille Sushi Go!',
  412:'marqueur à bascule (écran de Twilight Struggle)', 428:'marqueur à bascule (écran de Twilight Struggle)', 124:'marqueur à bascule (écran de Twilight Struggle)',
  12:'variante de Wingspan', 290:'variante de Forêt Mixte', 9:'variante de Great Western Trail', 31:'variante de Great Western Trail',
  192:'variante de Small World', 446:'variante de Small World', 99:'variante de Imperial (ligne 89)', 646:'variante de Carcassonne', 206:'variante d’Azul',
  160:'variante de Splendor', 683:'variante d’Agricola', 57:'par équipes, manches', 234:'par équipes, manches', 614:'par équipes, manches (même jeu que la ligne 234 ?)',
  171:'famille Thunderstone', 368:'famille Thunderstone', 260:'variante de Dominant Species', 689:'jeu d’enfants, total simple'}

def famille(r):
    c, m = r['categories'], r['mecaniques']
    if 'Paper-and-Pencil' in m: return 'feuille'
    if 'Wargame' in c: return 'guerre'
    if 'Party Game' in c: return 'ambiance'
    if 'Card Game' in c: return 'cartes'
    if 'Abstract Strategy' in c: return 'abstrait'
    return 'plateau'
def titre(r):
    fr = r['nom_fr'].strip()
    return f"{fr} ({r['nom']})" if fr else r['nom']
def palier(r):
    if r['signaux_france'].strip(): return 1
    if r['editeurs_francais'].strip() or r['nom_fr'].strip(): return 2
    return 3

lignes = []
for n, r in sorted(R.items()):
    note = NOTES.get(n, '')
    if n in DOUBLON: st, note = 'doublon', f"déjà au catalogue : {fiches[DOUBLON[n]]['nom']}"
    elif n in REED_CAT: st, note = 'fusion', f"réédition ou série de : {fiches[REED_CAT[n]]['nom']} (au catalogue)"
    elif n in ECARTE: st, note = 'écart proposé', ECARTE[n]
    elif n in REED_INT: st, note = 'fusion', f"même jeu que la ligne {REED_INT[n]} ({R[REED_INT[n]]['nom']})"
    elif n in TRANCHER: st, note = 'à trancher', TRANCHER[n]
    else: st = 'à faire'
    lignes.append(dict(n=n, titre=titre(r), an=int(float(r['annee'])), st=st, fam=famille(r), pal=palier(r), note=note,
                       poss=int(float(r['possesseurs_bgg'] or 0)), partiel=(r['compte_points']!='oui'), vict=r['victoire']))
# lots : lot 0 = à trancher + écarts proposés (règle lue en premier) ; puis par palier France et possesseurs
afaire = [l for l in lignes if l['st'] == 'à faire']
afaire.sort(key=lambda l: l['n'])  # ordre du fichier, choisi par Yanis le 16 décembre
TAILLE = 70
for i, l in enumerate(afaire): l['lot'] = 1 + i // TAILLE
for l in lignes:
    if l['st'] in ('à trancher', 'écart proposé'): l['lot'] = 0
    elif l['st'] in ('fusion', 'doublon'): l['lot'] = '-'
cs = collections.Counter(l['st'] for l in lignes)
print(cs, 'lots:', max(l['lot'] for l in afaire))
print('familles (à faire):', collections.Counter(l['fam'] for l in afaire))
print('paliers (à faire):', collections.Counter(l['pal'] for l in afaire))
print('partiel parmi à faire:', sum(l['partiel'] for l in afaire), '; Points+objectif parmi à faire:', sum(l['vict']!='Points' for l in afaire))
print('taille lots:', collections.Counter(l['lot'] for l in afaire))
for k in (1,2):
    print('lot', k, ':', ', '.join(l['titre'] for l in afaire if l['lot']==k)[:1500])
json.dump(lignes, open(sortie, 'w', encoding='utf-8'), ensure_ascii=False)
