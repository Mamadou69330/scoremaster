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
