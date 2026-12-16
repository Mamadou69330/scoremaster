# Extension du catalogue : outils du tri

Outils de Claude pour l'ajout des jeux de la liste de Yanis (724 lignes). Ils ne font pas partie de l'app.

- `registre.json` : le premier tri du 16 décembre 2026, une entrée par ligne de la liste (`n` = `rang_liste`, titre, année, état, famille, lot, note). Le registre qui fait foi est le document du projet Claude `claude/scoremaster-extension-registre.md`.
- `registre.py <liste.csv> <donnees/catalogue.json> <sortie.json>` : refait le tri (doublons, fusions, écarts proposés, jeux à trancher, lots de 70 dans l'ordre du fichier).
- `registre_md.py <registre.json> <sortie.md>` : écrit le registre lisible.
- `doublons.py <liste.csv> <donnees/catalogue.json>` : cherche les titres déjà au catalogue et les familles de rééditions.
- `gonfler.py <dossier d'une copie de l'app>` : duplique 650 fiches à gabarit dans une copie, pour essayer l'app avec 950 jeux. Ne jamais le lancer sur le dépôt.
- `mesure.py <adresse>` : mesure le premier affichage, le défilement et la recherche (Playwright, processeur ralenti quatre fois).

La liste de Yanis (fichier CSV, UTF-8 avec BOM) reste dans le projet Claude : elle n'est pas dans ce dépôt.
