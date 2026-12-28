// Étape 12, famille 3 (feuilles à cocher) : Next Station : London.
// Le plan (53 stations, 13 quartiers, la Tamise, cinq sites touristiques, quatre stations de départ) et la zone de score
// sont relus sur le dessin de la règle de l'éditeur (Blue Orange, règle française), le 28 décembre 2026 : la page 6
// montre une feuille entière, celle de John, avec son décompte complet (20, 16, 29 et 22 points pour ses lignes,
// 7 passages par des sites, 9 correspondances, 119 points). Elle sert ici de test du plan entier.
// Les stations s'écrivent « D3 » : colonne de A à J (de gauche à droite), rang de 1 à 10 (de haut en bas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  nextStationLondon as nsl, PLAN_LONDRES, CRAYONS, DEPARTS, SITES, ECHELLE_TOURISME, POINTS_CORRESPONDANCES, OBJECTIFS_LONDRES,
  stationDe, nomDe,
} from '../js/jeux/next-station-london.js';
import { moduleDuJeu, rappelDuJeu, refusTablee, optionsDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const st = (noms) => noms.map(stationDe).sort((a, b) => a - b);

// Trace une suite de sections écrites « D3-A3 », dans l'ordre donné.
function tracerTout(detail, id, couleur, sections) {
  let d = detail;
  for (const s of sections) {
    const [de, vers] = s.split('-').map(stationDe);
    const suite = nsl.tracer(d, id, couleur, de, vers);
    assert.ok(suite, `${id}, ${couleur} : ${s} (${nsl.motif(d, id, couleur, de, vers)})`);
    d = suite;
  }
  return d;
}
// La feuille de John (règle, page 6), ligne par ligne, dans l'ordre de ses manches.
const JOHN = {
  vert: ['D3-A3', 'A3-A4', 'A4-B5', 'B5-C6', 'C6-D7', 'B5-B9', 'B9-A10', 'D3-F1', 'F1-G2'],
  rose: ['H4-G3', 'G3-G2', 'G2-H1', 'H4-G4', 'G4-F4', 'F4-F5', 'F5-E6'],
  bleu: ['F8-F5', 'F5-G4', 'G4-J7', 'J7-J8', 'J8-I9', 'I9-J10', 'F8-G9', 'G9-F10', 'F10-E10', 'E10-D10'],
  violet: ['C6-E4', 'E4-D3', 'E4-F4', 'F4-E5', 'C6-C8', 'C8-D7', 'D7-D8', 'D8-F10', 'F10-F8'],
};
function feuilleDeJohn(detail = nsl.depart(), id = 'p1') {
  let d = detail;
  for (const [couleur, sections] of Object.entries(JOHN)) d = tracerTout(d, id, couleur, sections);
  return d;
}

test('Next Station : London : le plan compte 53 stations, treize de chaque symbole et la station centrale', () => {
  assert.equal(PLAN_LONDRES.length, 10);
  assert.ok(PLAN_LONDRES.every((rang) => rang.length === 10));
  const tout = PLAN_LONDRES.join('');
  for (const symbole of 'PTCO') assert.equal(tout.split(symbole).length - 1, 13, symbole);
  assert.equal(tout.split('?').length - 1, 1);
  assert.equal(nsl.stations.length, 53);
  assert.equal(stationDe('A1'), 0);
  assert.equal(stationDe('J1'), 9);
  assert.equal(stationDe('A10'), 90);
  assert.equal(nomDe(stationDe('D3')), 'D3');
  assert.equal(nsl.forme(stationDe('F4')), 'joker');
  assert.equal(nsl.forme(stationDe('A1')), 'pentagone');
  assert.equal(nsl.forme(stationDe('B1')), 'triangle');
  assert.equal(nsl.forme(stationDe('C1')), 'carre');
  assert.equal(nsl.forme(stationDe('F1')), 'cercle');
  assert.equal(nsl.forme(stationDe('D1')), null, 'pas de station en D1');
});

test('Next Station : London : treize quartiers, quatre coins d’une station et neuf stations au centre', () => {
  const compte = new Map();
  for (const s of nsl.stations) compte.set(nsl.quartier(s), (compte.get(nsl.quartier(s)) ?? 0) + 1);
  assert.equal(compte.size, 13);
  // Les neuf quartiers principaux, de gauche à droite et de haut en bas, puis les quatre coins.
  assert.deepEqual(Array.from({ length: 13 }, (_, q) => compte.get(q)), [4, 6, 4, 6, 9, 6, 4, 6, 4, 1, 1, 1, 1]);
  assert.deepEqual(['A1', 'J1', 'A10', 'J10'].map((n) => nsl.quartier(stationDe(n))), [9, 10, 11, 12]);
  assert.deepEqual(nsl.stations.filter((s) => nsl.quartier(s) === 4), st(['E4', 'F4', 'G4', 'E5', 'F5', 'E6', 'D7', 'E7', 'G7']));
  assert.equal(nsl.quartier(stationDe('B1')), 0);
  assert.equal(nsl.quartier(stationDe('D3')), 1);
  assert.equal(nsl.quartier(stationDe('J8')), 8);
});

test('Next Station : London : cinq sites touristiques, une station de départ par crayon, de quatre symboles différents', () => {
  assert.deepEqual([...SITES].sort((a, b) => a - b), st(['G2', 'A4', 'F4', 'J7', 'E10']));
  assert.equal(nsl.site(stationDe('F4')), true);
  assert.equal(nsl.site(stationDe('E4')), false);
  assert.deepEqual(CRAYONS.map((c) => c.id).sort(), ['bleu', 'rose', 'vert', 'violet']);
  assert.deepEqual(DEPARTS, { vert: stationDe('D3'), rose: stationDe('H4'), violet: stationDe('C6'), bleu: stationDe('F8') });
  assert.deepEqual(Object.fromEntries(Object.entries(DEPARTS).map(([c, s]) => [c, nsl.forme(s)])), { vert: 'triangle', rose: 'cercle', violet: 'carre', bleu: 'pentagone' });
});

test('Next Station : London : une station est reliée à la plus proche dans chacune des huit directions', () => {
  assert.deepEqual(nsl.voisines(stationDe('B9')), st(['B5', 'B10', 'G9', 'A8', 'C8', 'A10']));
  assert.deepEqual(nsl.voisines(stationDe('A1')), st(['B1', 'A3', 'B2']));
  assert.equal(nsl.liee(stationDe('D3'), stationDe('D7')), true, 'quatre cases plus bas, rien entre les deux');
  assert.equal(nsl.liee(stationDe('D3'), stationDe('D8')), false, 'D7 est sur le chemin');
  assert.equal(nsl.liee(stationDe('G4'), stationDe('J7')), true, 'diagonale de trois cases');
  assert.equal(nsl.liee(stationDe('B2'), stationDe('E5')), true);
  assert.equal(nsl.liee(stationDe('A1'), stationDe('C2')), false, 'ni droite ni diagonale');
  assert.equal(nsl.liee(stationDe('D3'), stationDe('D3')), false);
  for (const [a, b] of nsl.liaisons) {
    assert.ok(a < b);
    const [dc, dr] = [(b % 10) - (a % 10), Math.floor(b / 10) - Math.floor(a / 10)];
    assert.ok(dc === 0 || dr === 0 || Math.abs(dc) === Math.abs(dr), `${nomDe(a)}-${nomDe(b)} : droite ou diagonale`);
    const pas = Math.max(Math.abs(dc), Math.abs(dr));
    for (let k = 1; k < pas; k += 1) assert.equal(nsl.forme(a + k * (10 * Math.sign(dr) + Math.sign(dc))), null, `${nomDe(a)}-${nomDe(b)} : rien entre les deux`);
    assert.ok(nsl.voisines(a).includes(b) && nsl.voisines(b).includes(a));
  }
});

test('Next Station : London : vingt-quatre liaisons passent sous la Tamise', () => {
  const sous = nsl.liaisons.filter(([a, b]) => nsl.tamise(a, b)).map(([a, b]) => `${nomDe(a)}-${nomDe(b)}`).sort();
  const attendu = ['B2-B5', 'A4-B5', 'C4-B5', 'C4-C5', 'A3-C5', 'C5-E5', 'A4-A6', 'C6-E4', 'C6-E6', 'H4-H6', 'F4-H6', 'I5-H6', 'E6-H6', 'D3-D7', 'D7-E6',
    'E6-E7', 'E7-H4', 'G4-G7', 'E5-G7', 'F5-H7', 'J4-J7', 'G4-J7', 'F5-F8', 'I5-I8']
    .map((s) => s.split('-').map(stationDe).sort((a, b) => a - b).map(nomDe).join('-')).sort();
  assert.deepEqual(sous, attendu);
  assert.equal(nsl.tamise(stationDe('B5'), stationDe('A4')), true, 'dans les deux sens');
  assert.equal(nsl.tamise(stationDe('C5'), stationDe('E7')), false, 'longe la Tamise sans la traverser');
  assert.equal(nsl.tamise(stationDe('C4'), stationDe('E6')), false);
});

test('Next Station : London : une ligne part de sa station de départ et se prolonge d’une station à la fois', () => {
  const d0 = nsl.depart();
  const s = stationDe;
  assert.equal(nsl.ligne(d0, 'p1', 'vert'), null);
  assert.equal(nsl.motif(d0, 'p1', 'vert', s('A3'), s('A4')), 'depart', 'la première section part de la station de départ');
  assert.equal(nsl.tracer(d0, 'p1', 'vert', s('A3'), s('A4')), null);
  assert.equal(nsl.motif(d0, 'p1', 'vert', s('D3'), s('C1')), 'liaison', 'ni droite ni diagonale');
  assert.equal(nsl.motif(d0, 'p1', 'vert', s('D3'), s('D8')), 'liaison', 'D7 est sur le chemin');
  assert.equal(nsl.motif(d0, 'p1', 'orange', s('D3'), s('A3')), 'crayon');
  assert.deepEqual(nsl.possibles(d0, 'p1', 'vert', s('D3')), st(['A3', 'G3', 'D2', 'D7', 'B1', 'F1', 'C4', 'E4']));
  const d1 = nsl.tracer(d0, 'p1', 'vert', s('D3'), s('A3'));
  assert.deepEqual(nsl.ligne(d1, 'p1', 'vert'), { couleur: 'vert', sections: [[s('D3'), s('A3')]], double: null });
  assert.deepEqual(nsl.stationsDe(d1, 'p1', 'vert'), st(['A3', 'D3']));
  assert.equal(nsl.motif(d1, 'p1', 'vert', s('B5'), s('C6')), 'origine', 'on repart d’une station de sa ligne');
  assert.equal(nsl.motif(d1, 'p1', 'vert', s('A3'), s('D3')), 'retour', 'on ne repasse pas par une station de sa ligne');
  assert.equal(nsl.motif(d1, 'p1', 'vert', s('A3'), s('A4')), null);
  assert.equal(nsl.ligne(d1, 'p2', 'vert'), null, 'chacun sa feuille');
  assert.deepEqual(nsl.feuille(d1, 'p1').lignes.map((l) => l.couleur), ['vert']);
});

test('Next Station : London : une liaison ne sert qu’une fois, et deux sections ne se croisent pas', () => {
  const s = stationDe;
  let d = tracerTout(nsl.depart(), 'p1', 'vert', ['D3-E4', 'E4-F4']);
  // Violet arrive en E4 : la liaison E4-F4 est prise par le vert.
  d = tracerTout(d, 'p1', 'violet', ['C6-E4']);
  assert.equal(nsl.motif(d, 'p1', 'violet', s('E4'), s('F4')), 'prise');
  assert.equal(nsl.motif(d, 'p1', 'violet', s('E4'), s('D3')), 'prise', 'dans un sens comme dans l’autre');
  // La diagonale C4-E6 croise C6-E4, déjà tracée en violet.
  assert.equal(nsl.liee(s('C4'), s('E6')), true);
  const e = tracerTout(d, 'p1', 'bleu', ['F8-F5', 'F5-E6']);
  assert.equal(nsl.motif(e, 'p1', 'bleu', s('E6'), s('C4')), 'croise');
  assert.equal(nsl.tracer(e, 'p1', 'bleu', s('E6'), s('C4')), null);
  assert.ok(!nsl.possibles(e, 'p1', 'bleu', s('E6')).includes(s('C4')));
  // Une station partagée n'est pas un croisement : c'est une correspondance.
  assert.equal(nsl.motif(e, 'p1', 'bleu', s('E6'), s('C6')), null);
  // La feuille d'un autre joueur ne gêne pas.
  assert.equal(nsl.motif(e, 'p2', 'vert', s('D3'), s('E4')), null);
});

test('Next Station : London : la gomme retire la dernière section de la ligne', () => {
  const s = stationDe;
  let d = tracerTout(nsl.depart(), 'p1', 'rose', ['H4-G4', 'G4-F4']);
  d = nsl.effacer(d, 'p1', 'rose');
  assert.deepEqual(nsl.ligne(d, 'p1', 'rose').sections, [[s('H4'), s('G4')]]);
  d = nsl.effacer(d, 'p1', 'rose');
  assert.equal(nsl.ligne(d, 'p1', 'rose'), null, 'une ligne sans section disparaît de la feuille');
  assert.equal(nsl.effacer(d, 'p1', 'rose'), null);
});

test('Next Station : London : la feuille de John, ligne par ligne (règle, page 6)', () => {
  const d = feuilleDeJohn();
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'vert'), { couleur: 'vert', quartiers: 6, stations: 3, traversees: 1, tamise: 2, sites: 2, total: 20 });
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'rose'), { couleur: 'rose', quartiers: 4, stations: 4, traversees: 0, tamise: 0, sites: 2, total: 16 });
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'bleu'), { couleur: 'bleu', quartiers: 5, stations: 5, traversees: 2, tamise: 4, sites: 2, total: 29 });
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'violet'), { couleur: 'violet', quartiers: 5, stations: 4, traversees: 1, tamise: 2, sites: 1, total: 22 });
  assert.equal(nsl.decompteLigne(d, 'p1', 'orange'), null);
});

test('Next Station : London : la feuille de John, 87 + 14 + 18 = 119 points', () => {
  const d = feuilleDeJohn();
  const c = nsl.decompte(d, 'p1');
  assert.deepEqual(c.lignes.map((l) => [l.couleur, l.total]), [['vert', 20], ['rose', 16], ['bleu', 29], ['violet', 22]]);
  assert.equal(c.somme, 87);
  assert.equal(c.sites, 7, 'G2 et F4 comptent chacun pour deux lignes');
  assert.equal(c.tourisme, 14);
  assert.deepEqual(c.correspondances, { 2: 9, 3: 0, 4: 0 });
  assert.equal(c.echanges, 18);
  assert.equal(c.bonus, 0);
  assert.equal(c.total, 119);
  assert.deepEqual(nsl.correspondancesDe(d, 'p1'), new Map(st(['G2', 'D3', 'F4', 'G4', 'F5', 'C6', 'D7', 'F8', 'F10']).map((x) => [x, 2])));
  assert.equal(nsl.total(d, 'p1'), 119);
  assert.deepEqual(nsl.totaux(partie(2, d)), { p1: 119, p2: 0 });
});

test('Next Station : London : l’échelle touristique donne le premier symbole non coché, 25 au plus', () => {
  assert.deepEqual(ECHELLE_TOURISME, [0, 1, 2, 4, 6, 8, 11, 14, 17, 21, 25]);
  assert.equal(nsl.tourisme(0), 0);
  assert.equal(nsl.tourisme(7), 14);
  assert.equal(nsl.tourisme(10), 25);
  assert.equal(nsl.tourisme(13), 25, 'pas de symbole au-delà du dixième');
});

test('Next Station : London : une correspondance vaut 2, 5 ou 9 points pour 2, 3 ou 4 lignes', () => {
  assert.deepEqual(POINTS_CORRESPONDANCES, { 2: 2, 3: 5, 4: 9 });
  let d = tracerTout(nsl.depart(), 'p1', 'rose', ['H4-G4', 'G4-F4']);
  d = tracerTout(d, 'p1', 'violet', ['C6-E4', 'E4-F4']);
  assert.deepEqual(nsl.decompte(d, 'p1').correspondances, { 2: 1, 3: 0, 4: 0 });
  d = tracerTout(d, 'p1', 'vert', ['D3-F1', 'F1-F4']);
  assert.deepEqual(nsl.decompte(d, 'p1').correspondances, { 2: 0, 3: 1, 4: 0 });
  assert.equal(nsl.decompte(d, 'p1').echanges, 5);
  d = tracerTout(d, 'p1', 'bleu', ['F8-F5', 'F5-F4']);
  assert.deepEqual(nsl.decompte(d, 'p1').correspondances, { 2: 0, 3: 0, 4: 1 });
  assert.equal(nsl.decompte(d, 'p1').echanges, 9);
  // F4 est un site touristique : quatre lignes y passent, quatre symboles cochés.
  assert.equal(nsl.decompte(d, 'p1').sites, 4);
  assert.equal(nsl.decompte(d, 'p1').tourisme, 6);
});

test('Next Station : London : une station seule ne fait pas une ligne, une ligne d’une section compte', () => {
  const d0 = nsl.depart();
  assert.deepEqual(nsl.decompte(d0, 'p1'), { lignes: [], somme: 0, sites: 0, tourisme: 0, correspondances: { 2: 0, 3: 0, 4: 0 }, echanges: 0, objectifs: [], bonus: 0, total: 0 });
  const d = tracerTout(d0, 'p1', 'bleu', ['F8-F5']);
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'bleu'), { couleur: 'bleu', quartiers: 2, stations: 1, traversees: 1, tamise: 2, sites: 0, total: 4 });
});

test('Next Station : London : le pouvoir « station double » compte une station pour deux dans son quartier', () => {
  const s = stationDe;
  const sans = tracerTout(nsl.depart(), 'p1', 'rose', ['H4-G4', 'G4-F4', 'F4-F5']);
  assert.equal(nsl.decompteLigne(sans, 'p1', 'rose').total, 6, '2 quartiers × 3 stations');
  assert.equal(nsl.doubler(sans, 'p1', 'rose', s('F5')), null, 'sans les pouvoirs de crayon');
  let d = tracerTout(nsl.depart({ pouvoirs: 'oui' }), 'p1', 'rose', ['H4-G4', 'G4-F4', 'F4-F5']);
  assert.equal(nsl.doubler(d, 'p1', 'rose', s('A1')), null, 'la station doit être sur la ligne');
  d = nsl.doubler(d, 'p1', 'rose', s('F5'));
  assert.equal(nsl.ligne(d, 'p1', 'rose').double, s('F5'));
  assert.deepEqual(nsl.decompteLigne(d, 'p1', 'rose'), { couleur: 'rose', quartiers: 2, stations: 4, traversees: 0, tamise: 0, sites: 1, total: 8 });
  // Dans un quartier qui n'a pas le plus de stations, la station double ne change rien si elle ne dépasse pas.
  const autre = nsl.doubler(d, 'p1', 'rose', s('H4'));
  assert.equal(nsl.ligne(autre, 'p1', 'rose').double, s('H4'), 'une seule station double par ligne');
  assert.equal(nsl.decompteLigne(autre, 'p1', 'rose').total, 6);
  assert.equal(nsl.ligne(nsl.doubler(autre, 'p1', 'rose', s('H4')), 'p1', 'rose').double, null, 'on la retire en la désignant de nouveau');
  // La gomme retire la station double avec sa section.
  const gomme = nsl.effacer(d, 'p1', 'rose');
  assert.equal(nsl.ligne(gomme, 'p1', 'rose').double, null);
});

test('Next Station : London : deux objectifs communs au plus, 10 points chacun', () => {
  assert.deepEqual(OBJECTIFS_LONDRES.map((o) => o.id), ['correspondances', 'quartiers', 'sites', 'centre', 'tamise']);
  const sans = feuilleDeJohn();
  assert.equal(nsl.objectif(sans, 'sites'), null, 'sans les objectifs communs');
  let d = feuilleDeJohn(nsl.depart({ objectifs: 'oui' }));
  assert.deepEqual(d.objectifs, []);
  assert.equal(nsl.objectif(d, 'metro'), null);
  d = nsl.objectif(d, 'correspondances');
  d = nsl.objectif(d, 'sites');
  assert.deepEqual(d.objectifs, ['correspondances', 'sites']);
  assert.equal(nsl.objectif(d, 'tamise'), null, 'deux cartes seulement');
  let c = nsl.decompte(d, 'p1');
  assert.deepEqual(c.objectifs, [{ id: 'correspondances', fait: true }, { id: 'sites', fait: true }]);
  assert.equal(c.bonus, 20);
  assert.equal(c.total, 139);
  // On retire une carte en la désignant de nouveau ; John n'atteint aucun des trois autres objectifs.
  d = nsl.objectif(nsl.objectif(d, 'correspondances'), 'sites');
  for (const id of ['quartiers', 'centre', 'tamise']) assert.deepEqual(nsl.decompte(nsl.objectif(d, id), 'p1').objectifs, [{ id, fait: false }], id);
  assert.deepEqual(nsl.atteints(d, 'p1'), { correspondances: true, quartiers: false, sites: true, centre: false, tamise: false });
  // Six traversées de la Tamise.
  let t = tracerTout(nsl.depart({ objectifs: 'oui' }), 'p1', 'bleu', ['F8-F5', 'F5-H7', 'H7-H6', 'H6-I5', 'I5-I8']);
  t = tracerTout(t, 'p1', 'rose', ['H4-H6']);
  assert.equal(nsl.atteints(t, 'p1').tamise, false, 'cinq traversées');
  t = tracerTout(t, 'p1', 'rose', ['H6-F4']);
  assert.equal(nsl.atteints(t, 'p1').tamise, true);
});

test('Next Station : London : la partie peut finir quand chacun a tracé ses quatre lignes', () => {
  let d = feuilleDeJohn();
  assert.equal(nsl.fin(partie(1, d)), 'lignes');
  assert.equal(nsl.fin(partie(2, d)), null, 'le second joueur n’a rien tracé');
  d = tracerTout(d, 'p2', 'vert', ['D3-A3']);
  d = tracerTout(d, 'p2', 'rose', ['H4-G4']);
  d = tracerTout(d, 'p2', 'bleu', ['F8-F5']);
  assert.equal(nsl.fin(partie(2, d)), null);
  d = tracerTout(d, 'p2', 'violet', ['C6-C8']);
  assert.equal(nsl.fin(partie(2, d)), 'lignes');
  assert.equal(nsl.blocage(partie(2, d)), null);
});

test('Next Station : London : le plus haut total gagne ; à égalité, la meilleure ligne', () => {
  // p1 : une ligne à 4 points. p2 : deux lignes à 2 points. Même total, p1 a la meilleure ligne.
  let d = tracerTout(nsl.depart(), 'p1', 'bleu', ['F8-F5']);
  d = tracerTout(d, 'p2', 'vert', ['D3-A3']);
  d = tracerTout(d, 'p2', 'rose', ['H4-G4']);
  assert.deepEqual(nsl.totaux(partie(2, d)), { p1: 4, p2: 4 });
  const r = nsl.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: 4, p2: 4 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 2 });
  // Même meilleure ligne : victoire partagée.
  let e = tracerTout(nsl.depart(), 'p1', 'bleu', ['F8-F5']);
  e = tracerTout(e, 'p2', 'bleu', ['F8-F5']);
  assert.deepEqual(nsl.resultat(partie(2, e)).vainqueurs, ['p1', 'p2']);
});

test('Next Station : London : une feuille abîmée se lit sans erreur', () => {
  const d = { feuilles: { p1: { lignes: [{ couleur: 'vert', sections: [[stationDe('D3'), stationDe('A3')], [3, 999], 'x', [stationDe('A1'), stationDe('C2')]], double: 77 }, { couleur: 'orange', sections: [] }, null, { couleur: 'vert', sections: [] }] } }, objectifs: ['sites', 'sites', 'x', 'centre', 'tamise'] };
  assert.deepEqual(nsl.feuille(d, 'p1'), { lignes: [{ couleur: 'vert', sections: [[stationDe('D3'), stationDe('A3')]], double: null }] });
  assert.deepEqual(nsl.decompte(d, 'p1').objectifs.map((o) => o.id), ['sites', 'centre']);
  assert.deepEqual(nsl.feuille({}, 'p1'), { lignes: [] });
  assert.equal(nsl.total(undefined, 'p1'), 0);
});

test('Next Station : London : la fiche du catalogue passe à l’écran fait à la main', () => {
  const jeu = fiche('next-station-london');
  assert.equal(moduleDuJeu(jeu), nsl);
  assert.equal(jeu.gabarit, undefined);
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined);
  assert.ok(jeu.theme?.fond);
  assert.deepEqual(nsl.joueurs, [1, 4]);
  assert.equal(refusTablee(jeu, table(1)), null);
  assert.equal(refusTablee(jeu, table(5)), 'Next Station : London se joue de 1 à 4 joueurs.');
  assert.deepEqual(optionsDuJeu(jeu).map((o) => o.id), ['objectifs', 'pouvoirs']);
  assert.deepEqual(nsl.optionsDe(nsl.depart()), { objectifs: 'non', pouvoirs: 'non' });
  assert.deepEqual(nsl.optionsDe(nsl.depart({ objectifs: 'oui', pouvoirs: 'oui' })), { objectifs: 'oui', pouvoirs: 'oui' });
  const rappel = rappelDuJeu(jeu);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 4);
  for (const l of rappel.lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, 'pas de tiret long');
});

test('Next Station : London : les quatre crayons restent lisibles sur le plan', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_PLAN_LONDRES } = await import('../js/jeux/themes.js');
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  for (const c of CRAYONS) {
    const teinte = COULEURS_PLAN_LONDRES.crayons[c.id];
    assert.ok(contraste(teinte, COULEURS_PLAN_LONDRES.papier) >= 3, `${c.nom} : le trait sur le plan`);
    assert.ok(contraste('#FFFFFF', teinte) >= 3, `${c.nom} : le symbole blanc sur la station de départ`);
    assert.ok(css.includes(teinte), `${c.nom} : même couleur dans css/jeux.css`);
  }
  assert.ok(contraste(COULEURS_PLAN_LONDRES.encre, COULEURS_PLAN_LONDRES.papier) >= 7, 'les stations');
  assert.ok(contraste(COULEURS_PLAN_LONDRES.encre, COULEURS_PLAN_LONDRES.score) >= 7, 'la zone de score');
});
