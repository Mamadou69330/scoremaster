// Étape 12 : écrans sur mesure des jeux de l'extension, par familles.
// Famille 1 : boîtes branchées sur un écran existant. Ici, cinq boîtes sur l'écran des Aventuriers du Rail
// (Märklin, Autour du Monde, Londres, New York, Allemagne). Les exemples chiffrés viennent des règles lues à l'étape 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOITES_AVENTURIERS, aventuriers, aventuriersMarklin, aventuriersMonde, aventuriersLondres, aventuriersNewYork, aventuriersAllemagne } from '../js/jeux/aventuriers-du-rail.js';
import { moduleDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const NOUVELLES = [aventuriersMarklin, aventuriersMonde, aventuriersLondres, aventuriersNewYork, aventuriersAllemagne];

test('Aventuriers du Rail : huit boîtes sur le même écran, chacune avec sa fiche au catalogue', () => {
  assert.equal(BOITES_AVENTURIERS.length, 8);
  assert.deepEqual(NOUVELLES.map((b) => b.id), ['les-aventuriers-du-rail-marklin', 'les-aventuriers-du-rail-autour-du-monde',
    'les-aventuriers-du-rail-londres', 'les-aventuriers-du-rail-new-york', 'les-aventuriers-du-rail-allemagne']);
  assert.deepEqual(NOUVELLES.map((b) => b.joueurs), [[2, 5], [2, 5], [2, 4], [2, 4], [2, 5]]);
  for (const b of NOUVELLES) {
    const jeu = fiche(b.id);
    assert.equal(moduleDuJeu(jeu), b, b.id);
    assert.equal(jeu.gabarit, undefined, `${b.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${b.id} : la fiche ne garde pas de lignes`);
    assert.equal(jeu.source, undefined, `${b.id} : le rappel est porté par le module`);
    assert.ok(jeu.theme?.fond, `${b.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 4, b.id);
    for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, `${b.id} : pas de tiret long`);
  }
  assert.equal(refusTablee(fiche('les-aventuriers-du-rail-londres'), table(5)), 'Les Aventuriers du Rail : Londres se joue de 2 à 4 joueurs.');
});

test('Aventuriers du Rail : barèmes des trajets des cinq boîtes', () => {
  assert.deepEqual(aventuriersMarklin.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18 });
  assert.deepEqual(aventuriersAllemagne.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18 });
  assert.deepEqual(aventuriersMonde.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18, 8: 21 });
  assert.deepEqual(aventuriersLondres.bareme, { 1: 1, 2: 2, 3: 4, 4: 7 });
  assert.deepEqual(aventuriersNewYork.bareme, { 1: 1, 2: 2, 3: 4, 4: 7 });
  assert.deepEqual([aventuriersLondres.pieces, aventuriersNewYork.pieces, aventuriersMonde.pieces, aventuriersMarklin.pieces],
    [['bus', 'bus'], ['taxi', 'taxis'], ['pièce', 'pièces'], ['wagon', 'wagons']]);
  // Les trois premières boîtes ne changent pas : ni bonus nouveaux, ni clé de plus dans le décompte.
  assert.deepEqual(aventuriers.extras, []);
  const d = aventuriers.depart();
  d.feuilles.p1 = { piste: 87, reussis: [12, 9, 20], rates: [8], chemin: true };
  assert.deepEqual(aventuriers.decompte(partie(2, d), 'p1'), { piste: 87, reussis: 41, rates: 8, chemin: 10, gares: 0, globe: 0, total: 130 });
});

test('Märklin : Globe-trotter de 10 points, pas de chemin le plus long, pas de recompte (la piste porte aussi les marchandises)', () => {
  const d = aventuriersMarklin.depart();
  d.feuilles.p1 = { piste: 96, reussis: [10, 8], rates: [5], chemin: true };
  d.feuilles.p2 = { piste: 80, reussis: [21], rates: [] };
  const p = partie(2, d);
  assert.deepEqual(aventuriersMarklin.decompte(p, 'p1'), { piste: 96, reussis: 18, rates: 5, chemin: 0, gares: 0, globe: 10, total: 119 });
  assert.equal(aventuriersMarklin.total(p, 'p2'), 101);
  assert.equal(aventuriersMarklin.recompte, false);
  assert.equal(aventuriers.recompte, true);
});

test('Autour du Monde : ports à 20, 30 et 40 points, 4 points de moins par port non construit (exemple : 184)', () => {
  const d = aventuriersMonde.depart();
  d.feuilles.p1 = { piste: 90, reussis: [40, 20], rates: [12], extras: { port1: 1, port2: 1, 'port-non': 1 } };
  d.feuilles.p2 = { piste: 70, extras: { port3: 2 } };
  const p = partie(2, d);
  const dec = aventuriersMonde.decompte(p, 'p1');
  assert.equal(dec.extras, 20 + 30 - 4);
  assert.equal(dec.total, 184);
  assert.deepEqual(aventuriersMonde.pointsExtras(p, 'p1'), { port1: 20, port2: 30, port3: 0, 'port-non': -4 });
  assert.equal(aventuriersMonde.total(p, 'p2'), 150);
  assert.equal(aventuriersMonde.recompte, false);
  // Trois ports par joueur, toutes lignes confondues.
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port3', 1), null);
  assert.equal(aventuriersMonde.refusExtra(d, 'p1', 'port3', 1), 'Trois ports par joueur.');
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port-non', -1), 0);
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port3', 1), 1);
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port-non', -1), null); // jamais sous zéro
});

test('Londres : quartiers reliés saisis en points (exemple : 43)', () => {
  const d = aventuriersLondres.depart();
  d.feuilles.p1 = { piste: 28, reussis: [9, 4], rates: [4], extras: { quartiers: 6 } };
  d.feuilles.p2 = { piste: 30 };
  const p = partie(2, d);
  assert.equal(aventuriersLondres.total(p, 'p1'), 43);
  assert.equal(aventuriersLondres.decompte(p, 'p1').globe, 0);
  assert.equal(aventuriersLondres.recompte, true);
});

test('New York : pas de piste, les trajets se comptent par longueur ; 1 point par attraction (exemple : 32)', () => {
  assert.equal(aventuriersNewYork.sansPiste, true);
  assert.equal(aventuriersNewYork.pointsRoutes({ 1: 1, 2: 3, 3: 1, 4: 1 }), 1 + 6 + 4 + 7);
  const d = aventuriersNewYork.depart();
  d.feuilles.p1 = { routes: { 1: 1, 2: 3, 3: 1, 4: 1 }, piste: 18, reussis: [7, 5], rates: [3], extras: { attractions: 5 } };
  d.feuilles.p2 = {};
  const p = partie(2, d);
  assert.equal(aventuriersNewYork.total(p, 'p1'), 32);
  assert.equal(aventuriersNewYork.blocage(p), 'Il manque les trajets d’un joueur.');
  assert.throws(() => aventuriersNewYork.resultat(p));
});

test('Allemagne : Globe-trotter à 15, voyageurs à 20 et 10 par couleur, égalités servies en entier', () => {
  const d = aventuriersAllemagne.depart();
  d.feuilles.p1 = { piste: 60, reussis: [11, 10], rates: [7], extras: { rouges: 5, verts: 4, bleus: 4 } };
  d.feuilles.p2 = { piste: 60, reussis: [8, 6], rates: [], extras: { rouges: 3, verts: 4, bleus: 2 } };
  d.feuilles.p3 = { piste: 60, reussis: [30], rates: [], extras: { rouges: 1, verts: 2, bleus: 2 } };
  const p = partie(3, d);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).rouges), [20, 10, 0]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).verts), [20, 20, 0]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).bleus), [20, 10, 10]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).jaunes), [0, 0, 0]); // personne n'en a
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.decompte(p, id).globe), [15, 15, 0]);
  assert.equal(aventuriersAllemagne.total(p, 'p1'), 60 + 21 - 7 + 15 + 60);
  assert.equal(aventuriersAllemagne.extras.length, 6);
});

test('Allemagne : à égalité de points, le plus de billets réussis, puis le plus de voyageurs', () => {
  const d = aventuriersAllemagne.depart();
  d.feuilles.p1 = { piste: 50, reussis: [10], rates: [], extras: { noirs: 1 } };
  d.feuilles.p2 = { piste: 50, reussis: [10], rates: [], extras: { blancs: 1, jaunes: 2 } };
  const r = aventuriersAllemagne.resultat(partie(2, d));
  assert.equal(r.scores.p1, 50 + 10 + 15 + 20);
  assert.equal(r.scores.p2, 50 + 10 + 15 + 40);
  const e = aventuriersAllemagne.depart();
  e.feuilles.p1 = { piste: 70, reussis: [10], rates: [], extras: { noirs: 1 } };
  e.feuilles.p2 = { piste: 50, reussis: [10], rates: [], extras: { blancs: 1, jaunes: 2 } };
  const s = aventuriersAllemagne.resultat(partie(2, e));
  assert.equal(s.scores.p1, s.scores.p2);
  assert.deepEqual(s.vainqueurs, ['p2']); // même nombre de billets : trois voyageurs contre un
});
