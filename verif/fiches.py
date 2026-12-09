# Outil de production des fiches (étape 6) : fusionne des champs dans donnees/catalogue.json, sans toucher au reste.
# Usage : python3 verif/fiches.py lot.json   — lot.json = { "id-du-jeu": { "gabarit": …, "theme": {…}, … }, … }
# Une valeur null retire le champ. Le catalogue reste écrit un jeu par ligne. Lancer « npm test » ensuite :
# tests/fiches.test.js contrôle chaque fiche (champs, thème lisible, police, motif et scène connus).
# Ne fait pas partie de l'app.
import json, sys
from pathlib import Path

CATALOGUE = Path(__file__).resolve().parent.parent / 'donnees' / 'catalogue.json'

def fusionner(lot):
    jeux = json.loads(CATALOGUE.read_text(encoding='utf-8'))
    par_id = {j['id']: j for j in jeux}
    inconnus = [i for i in lot if i not in par_id]
    if inconnus:
        sys.exit(f'Jeux absents du catalogue : {", ".join(inconnus)}')
    for ident, champs in lot.items():
        for cle, valeur in champs.items():
            if valeur is None: par_id[ident].pop(cle, None)
            else: par_id[ident][cle] = valeur
    lignes = [json.dumps(j, ensure_ascii=False, separators=(',', ':')) for j in jeux]
    CATALOGUE.write_text('[\n' + ',\n'.join(lignes) + '\n]\n', encoding='utf-8')
    faites = sum(1 for j in jeux if j.get('source'))
    themes = sum(1 for j in jeux if j.get('theme'))
    print(f'{len(lot)} fiche(s) fusionnée(s). Catalogue : {len(jeux)} jeux, {faites} règles vérifiées (source), {themes} thèmes.')

if __name__ == '__main__':
    fusionner(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
