import csv, sys, json, re, unicodedata, collections
p, cat = sys.argv[1], sys.argv[2]
rows = list(csv.DictReader(open(p, encoding='utf-8-sig')))
fiches = [json.loads(l.rstrip(',\n')) for l in open(cat, encoding='utf-8') if l.strip().startswith('{')]
ART = {'le','la','les','l','un','une','des','the','a','an','der','die','das','el','los','las','il','i'}
def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r"[^a-z0-9]+", ' ', s).strip()
    return ' '.join(w for w in s.split() if w not in ART)
def base(s):
    # titre avant le premier ':' ou '(' ou ' - '
    return norm(re.split(r"[:(]| - | " + chr(0x2013) + " ", s)[0])
cat_exact = {}
cat_base = collections.defaultdict(list)
for f in fiches:
    for t in (f.get('nom'), f.get('en')):
        if t:
            cat_exact[norm(t)] = f
            cat_base[base(t)].append(f)
exacts, variantes = [], []
for r in rows:
    noms = [r['nom']] + ([r['nom_fr']] if r['nom_fr'].strip() else [])
    hit = next((cat_exact[norm(n)] for n in noms if norm(n) in cat_exact), None)
    if hit:
        exacts.append((r, hit)); continue
    hb = None
    for n in noms:
        b = base(n)
        if b in cat_base and len(b) >= 4:
            hb = cat_base[b][0]; break
    if hb:
        variantes.append((r, hb))
print('== Titres identiques a une fiche du catalogue :', len(exacts))
for r, f in exacts:
    print(f"  {r['rang_liste']:>3} {r['nom']} ({int(float(r['annee']))}) | {r['nom_fr']} == {f['nom']} / {f.get('en')} ({f.get('annee')})")
print('== Meme titre de base qu une fiche (edition, suite, variante) :', len(variantes))
for r, f in variantes:
    print(f"  {r['rang_liste']:>3} {r['nom']} ({int(float(r['annee']))}) ~ {f['nom']} / {f.get('en')} ({f.get('annee')})")
# familles internes
fam = collections.defaultdict(list)
for r in rows:
    fam[base(r['nom'])].append(r)
multi = {k: v for k, v in fam.items() if len(v) > 1}
print('== Familles internes (meme titre de base, plusieurs lignes) :', len(multi), 'familles,', sum(len(v) for v in multi.values()), 'lignes')
for k, v in sorted(multi.items(), key=lambda kv: -len(kv[1])):
    print('  ', k, ':', ' | '.join(f"{x['nom']} ({int(float(x['annee']))})" for x in v))
