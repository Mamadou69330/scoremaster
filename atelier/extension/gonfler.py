import json, sys
d = sys.argv[1]
src = open(d + '/donnees/catalogue.json', encoding='utf-8').read()
fiches = [json.loads(l.rstrip(',\n')) for l in src.splitlines() if l.strip().startswith('{')]
vig = json.load(open(d + '/donnees/vignettes.json', encoding='utf-8'))
print('forme vignettes:', type(vig).__name__, len(vig))
gen = [f for f in fiches if f.get('gabarit')]
extra, n = [], 0
while len(extra) < 650:
    f = dict(gen[n % len(gen)]); n += 1
    f['id'] = f['id'] + '-x' + str(n); f['nom'] = f['nom'] + ' ' + str(n)
    vig[f['id']] = vig[gen[(n-1) % len(gen)]['id']]
    extra.append(f)
tout = fiches + extra
open(d + '/donnees/catalogue.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in tout) + '\n]\n')
json.dump(vig, open(d + '/donnees/vignettes.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(tout), 'fiches')
