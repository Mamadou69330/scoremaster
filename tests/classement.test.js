// Tests du classement de fin de partie et du pavé numérique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { classer, formePodium, rangEcrit, scoreEcrit, rangAffiche } from '../js/socle/classement.js';
import { appuyer, valeur } from '../js/socle/pave.js';

const P = (...ids) => ids.map((id) => ({ id }));

test('au score le plus haut, le plus grand total est premier', () => {
  const r = classer(P('a', 'b', 'c'), { a: 10, b: 30, c: 20 }, 'haut');
  assert.deepEqual(r.rangs, { a: 3, b: 1, c: 2 });
  assert.deepEqual(r.vainqueurs, ['b']);
  assert.deepEqual(r.ordre, ['b', 'c', 'a']);
});

test('au score le plus bas, le plus petit total est premier', () => {
  const r = classer(P('a', 'b', 'c'), { a: 41, b: 104, c: 58 }, 'bas');
  assert.deepEqual(r.rangs, { a: 1, b: 3, c: 2 });
  assert.deepEqual(r.vainqueurs, ['a']);
});

test('une égalité en tête donne une victoire partagée, et le suivant est troisième', () => {
  const r = classer(P('a', 'b', 'c'), { a: 50, b: 50, c: 20 }, 'haut');
  assert.deepEqual(r.rangs, { a: 1, b: 1, c: 3 });
  assert.deepEqual(r.vainqueurs, ['a', 'b']);
});

test('à égalité, l’ordre de table départage l’affichage', () => {
  const r = classer(P('c', 'a', 'b'), { a: 5, b: 5, c: 5 }, 'haut');
  assert.deepEqual(r.ordre, ['c', 'a', 'b']);
});

test('les scores négatifs se classent normalement', () => {
  const r = classer(P('a', 'b'), { a: -3, b: 0 }, 'bas');
  assert.deepEqual(r.vainqueurs, ['a']);
});

test('un score commun ne désigne ni rang ni vainqueur', () => {
  const r = classer(P('a', 'b'), { a: 23, b: 23 }, 'commun');
  assert.deepEqual(r.rangs, {});
  assert.deepEqual(r.vainqueurs, []);
  assert.deepEqual(r.ordre, ['a', 'b']);
});

test('le podium demande trois participants et trois premières places distinctes', () => {
  assert.equal(formePodium({ rangs: { a: 1, b: 2, c: 3, d: 4 }, vainqueurs: ['a'], ordre: ['a', 'b', 'c', 'd'] }), 'podium');
  assert.equal(formePodium({ rangs: { a: 1, b: 2 }, vainqueurs: ['a'], ordre: ['a', 'b'] }), 'classement');
  assert.equal(formePodium({ rangs: { a: 1, b: 1, c: 3 }, vainqueurs: ['a', 'b'], ordre: ['a', 'b', 'c'] }), 'classement');
  assert.equal(formePodium({ rangs: { a: 1, b: 2, c: 2 }, vainqueurs: ['a'], ordre: ['a', 'b', 'c'] }), 'classement');
  assert.equal(formePodium({ rangs: { a: 1, b: 2, c: 3, d: 3 }, vainqueurs: ['a'], ordre: ['a', 'b', 'c', 'd'] }), 'classement');
  assert.equal(formePodium({ rangs: {}, vainqueurs: [], ordre: ['a', 'b', 'c'] }), 'commun');
});

test('le rang s’écrit sans genre', () => {
  assert.equal(rangEcrit(1), '1er');
  assert.equal(rangEcrit(2), '2e');
  assert.equal(rangEcrit(11), '11e');
});

// --- Pavé numérique ---

test('les chiffres se suivent, sans zéro de tête', () => {
  assert.equal(appuyer('', '4'), '4');
  assert.equal(appuyer('4', '1'), '41');
  assert.equal(appuyer('0', '7'), '7');
  assert.equal(appuyer('', '0'), '0');
});

test('la touche moins change le signe, même avant le premier chiffre', () => {
  assert.equal(appuyer('12', '-'), '-12');
  assert.equal(appuyer('-12', '-'), '12');
  assert.equal(appuyer('', '-'), '-');
  assert.equal(appuyer('-', '5'), '-5');
});

test('effacer retire le dernier chiffre, puis le signe', () => {
  assert.equal(appuyer('-12', 'effacer'), '-1');
  assert.equal(appuyer('-1', 'effacer'), '-');
  assert.equal(appuyer('-', 'effacer'), '');
  assert.equal(appuyer('', 'effacer'), '');
});

test('le pavé s’arrête à cinq chiffres', () => {
  assert.equal(appuyer('12345', '6'), '12345');
  assert.equal(appuyer('-12345', '6'), '-12345');
});

test('la valeur d’une saisie vide ou réduite au signe est absente', () => {
  assert.equal(valeur(''), null);
  assert.equal(valeur('-'), null);
  assert.equal(valeur('-0'), 0);
  assert.equal(valeur('104'), 104);
  assert.equal(valeur('-7'), -7);
});

test('score écrit : virgule décimale pour les demi-points (Clash of Cultures, Sidereal Confluence)', () => {
  assert.equal(scoreEcrit(42), '42');
  assert.equal(scoreEcrit(37.5), '37,5');
  assert.equal(scoreEcrit(-3), '-3');
});

test('pavé : cinq chiffres par défaut, davantage quand la saisie le demande (un total dépensé de QE)', () => {
  assert.equal(appuyer('12345', '6'), '12345', 'cinq chiffres au plus par défaut');
  assert.equal(appuyer('12345', '6', 15), '123456');
  assert.equal(appuyer('999999999999999', '9', 15), '999999999999999', 'quinze chiffres au plus');
  assert.equal(appuyer('-12345', '6', 15), '-123456');
});

test('classement : le rang ne s’écrit pas quand tout le monde perd à égalité', () => {
  assert.equal(rangAffiche({ rangs: { a: 1, b: 2 }, vainqueurs: ['a'] }, 'b'), '2e');
  assert.equal(rangAffiche({ rangs: { a: 1, b: 1 }, vainqueurs: ['a', 'b'] }, 'a'), '1er', 'une égalité entre vainqueurs garde son rang');
  assert.equal(rangAffiche({ rangs: { a: 1, b: 1, c: 1 }, vainqueurs: [] }, 'a'), '', 'une défaite de tous : pas de « 1er »');
  assert.equal(rangAffiche({ rangs: { a: 1, b: 2 }, vainqueurs: [] }, 'b'), '2e', 'battus par le jeu, mais classés entre eux');
  assert.equal(rangAffiche({ rangs: {}, vainqueurs: [] }, 'a'), '');
  assert.equal(rangAffiche(undefined, 'a'), '');
});
