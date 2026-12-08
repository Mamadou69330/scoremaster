// Tests du gabarit « Total de fin de partie » (compteur d'essai de l'étape 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { total } from '../js/gabarits/total.js';

const partie = (sens, scores, n = 3) => ({
  sens,
  participants: Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] })),
  detail: { scores },
});

test('au départ, aucun score n’est saisi', () => {
  assert.deepEqual(total.depart(), { scores: {} });
  assert.equal(total.manquants(partie('haut', {})), 3);
});

test('les scores manquants se comptent, zéro étant un score saisi', () => {
  assert.equal(total.manquants(partie('haut', { p1: 0, p2: 12 })), 1);
  assert.equal(total.manquants(partie('haut', { p1: 0, p2: 12, p3: -4 })), 0);
});

test('le résultat classe les participants selon le sens du jeu', () => {
  const r = total.resultat(partie('bas', { p1: 41, p2: 104, p3: 58 }));
  assert.deepEqual(r, { scores: { p1: 41, p2: 104, p3: 58 }, rangs: { p1: 1, p2: 3, p3: 2 }, vainqueurs: ['p1'] });
});

test('un jeu coopératif demande un seul score, attribué à tous', () => {
  assert.equal(total.manquants(partie('commun', {})), 1);
  assert.equal(total.manquants(partie('commun', { commun: 21 })), 0);
  assert.deepEqual(total.resultat(partie('commun', { commun: 21 }, 2)), { scores: { p1: 21, p2: 21 }, rangs: {}, vainqueurs: [] });
});

test('un résultat incomplet est refusé', () => {
  assert.throws(() => total.resultat(partie('haut', { p1: 3 })), (e) => e.code === 'scores-manquants');
});
