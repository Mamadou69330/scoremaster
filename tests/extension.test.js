// Extension du catalogue (étapes 10 et 11) : les recettes des fiches, avec les exemples tirés des règles lues.
// Les fiches viennent de atelier/extension/fiches.py, versées au catalogue par integrer.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pointsLigne } from '../js/gabarits/recette.js';
import { controleFiche } from '../js/gabarits/regle.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const ligne = (id, l) => fiche(id).lignes.find((x) => x.id === l) ?? assert.fail(`${id} : ligne absente ${l}`);
const pts = (id, l, valeurs, qui = 'a') => pointsLigne(ligne(id, l), { [l]: valeurs }, qui, Object.keys(valeurs));

test('extension : toute fiche à recette passe le contrôle des fiches', () => {
  const calculees = catalogue.filter((j) => (j.lignes ?? []).some((l) => l.calcul));
  assert.ok(calculees.length >= 10);
  for (const j of calculees) assert.deepEqual(controleFiche(j), [], j.id);
});

test('Age of Innovation : zones à 18, 12, 6 et sciences à 8, 4, 2, égalités partagées, rien au niveau 0', () => {
  assert.equal(pts('age-of-innovation', 'zone', { a: 10, b: 10, c: 5 }), 15);
  assert.equal(pts('age-of-innovation', 'zone', { a: 10, b: 10, c: 5 }, 'c'), 6);
  assert.equal(pts('age-of-innovation', 'banque', { a: 0, b: 3, c: 1 }, 'a'), 0);
  assert.equal(pts('age-of-innovation', 'banque', { a: 0, b: 3, c: 1 }, 'c'), 4);
  assert.equal(pts('age-of-innovation', 'pieces', { a: 23 }), 4);
});

test('Praga Caput Regni : murailles à 4 pour 3, 10 pour 4 ou 5, 18 pour 6 et plus', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 9].map((n) => pts('praga-caput-regni', 'murailles', { a: n })), [0, 4, 10, 10, 18, 18]);
});

test('Great Western Trail : Nouvelle-Zélande et Argentine, argent par 5, ouvriers à 4, primes fixes', () => {
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'livres', { a: 27 }), 5);
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'ouvriers', { a: 3 }), 12);
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'main', { a: 1 }), 3);
  assert.equal(pts('great-western-trail-argentine', 'fermiers', { a: 4 }), 8);
  assert.equal(pts('great-western-trail-argentine', 'rates', { a: 5 }), -5);
});

test('pénalités et primes : Galactic Cruise, Andromeda’s Edge, Wonderland’s War, Clank! Legacy', () => {
  assert.equal(pts('galactic-cruise', 'jamais', { a: 2 }), -10);
  assert.equal(pts('galactic-cruise', 'fournitures', { a: 8 }), 2);
  assert.equal(pts('andromeda-s-edge', 'dev3', { a: 2 }), 20);
  assert.equal(pts('andromeda-s-edge', 'endommages', { a: 3 }), -6);
  assert.equal(pts('wonderland-s-war', 'quetes', { a: 2 }), 6);
  assert.equal(pts('clank-legacy', 'chope', { a: 1 }), 20);
});

// Séance 30 : écart au plus bas, facteur et produit, demi-points.
const somme = (id, valeurs, qui) => {
  const ids = [...new Set(Object.values(valeurs).flatMap((v) => Object.keys(v)))];
  return fiche(id).lignes.reduce((s, l) => s + (pointsLigne(l, valeurs, qui, ids) ?? 0), 0);
};

test('Glen More II : avance sur le joueur qui a le moins, 1, 2, 3, 5, 8 ; 3 de moins par tuile en trop', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 7].map((n) => pts('glen-more-ii', 'whisky', { a: n, b: 0 })), [1, 2, 3, 5, 8, 8]);
  assert.equal(pts('glen-more-ii', 'whisky', { a: 1, b: 4 }, 'a'), 0);
  assert.equal(pts('glen-more-ii', 'tuiles', { a: 15, b: 12, c: 13 }), -9);
});

test('Le Bien & le Malt : exemple de la règle, case 9 × valeur 4 = 36, puis les tonneaux', () => {
  assert.equal(somme('le-bien-et-le-malt', { valeur: { a: 4 }, production: { a: 9 }, grands: { a: 2 }, petits: { a: 1 } }, 'a'), 46);
});

test('Navegador : chaque colonne multipliée par sa valeur, 1 point par 200 cruzados', () => {
  const v = { ouvriers: { a: 3 }, cruzados: { a: 450 }, 'v-colonies': { a: 4 }, colonies: { a: 3 }, 'v-eglises': { a: 5 }, eglises: { a: 2 } };
  assert.equal(somme('navegador', v, 'a'), 3 + 2 + 12 + 10);
});

test('Expeditions : jetons de gloire à 5, 6, 8 ou 10 selon les quêtes résolues, corruption à 2', () => {
  const v = (q) => ({ pieces: { a: 40 }, quetes: { a: q }, gloire: { a: 3 }, corruption: { a: 2 } });
  assert.deepEqual([0, 1, 2, 3, 5].map((q) => somme('expeditions', v(q), 'a')), [51, 54, 60, 66, 66]);
});

test('Pirates de Maracaibo : trésors à 2, 3, 4 ou 5 selon les marqueurs de l’île', () => {
  assert.deepEqual([0, 2, 3, 6, 7, 9].map((m) => somme('pirates-de-maracaibo', { marqueurs: { a: m }, tresors: { a: 2 } }, 'a')), [4, 4, 6, 8, 10, 10]);
});

test('demi-points : Clash of Cultures et Sidereal Confluence', () => {
  assert.equal(somme('clash-of-cultures', { pieces: { a: 12 }, avancees: { a: 15 }, objectifs: { a: 2 } }, 'a'), 23.5);
  assert.equal(somme('sidereal-confluence', { points: { a: 30 }, octogones: { a: 1 }, grands: { a: 5 }, petits: { a: 7 } }, 'a'), 32.5);
});

test('barèmes : Bitoku (types de Bitoku), La Guilde (vases), Voyageurs du Tigre du Sud (guildes sans égalité)', () => {
  assert.deepEqual([1, 3, 5, 7, 9].map((n) => pts('bitoku', 'types', { a: n })), [1, 4, 11, 22, 22]);
  assert.deepEqual([1, 4, 6].map((n) => pts('la-guilde-des-expeditions-marchandes', 'vases', { a: n })), [1, 16, 24]);
  assert.equal(pts('voyageurs-du-tigre-du-sud', 'noire', { a: 5, b: 5, c: 2 }), 0);
  assert.equal(pts('voyageurs-du-tigre-du-sud', 'noire', { a: 6, b: 5 }), 3);
});

test('Marco Polo II : contrats à 8 et 4, égalité en tête au plein ; Le Dilemme du Roi : pouvoir à 2 et 1 partagés', () => {
  assert.equal(pts('marco-polo-ii', 'contrats', { a: 5, b: 5, c: 2 }), 8);
  assert.equal(pts('marco-polo-ii', 'contrats', { a: 5, b: 3, c: 2 }, 'b'), 4);
  assert.equal(pts('le-dilemme-du-roi', 'pouvoir', { a: 4, b: 4, c: 1 }), 1);
});

test('fusions : la recherche trouve les titres des autres éditions', () => {
  for (const [id, titre] of [['kanban-ev', 'Driver'], ['glen-more-ii', 'Glen More'], ['vinhos', 'Vinhos'],
    ['age-of-empires-iii', 'Empires'], ['combat-commander', 'Pacific'], ['nippon-zaibatsu', 'Nippon'], ['clash-of-cultures', 'Clash']]) {
    assert.match([fiche(id).nom, fiche(id).alias ?? ''].join(' '), new RegExp(titre), id);
  }
});
