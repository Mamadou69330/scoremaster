// Étape 13 : le titre d'un jeu dans son en-tête. Trop long pour une ligne, il passe sur deux lignes plus petites ;
// s'il touche le motif dessiné à droite, le motif s'efface à son approche. Calcul seul ; la mesure est dans
// js/ecrans/entete.js, contrôlée sur les 860 jeux par verif/revue.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOTIF, MARGE, motifCache } from '../js/socle/entete.js';

test('un titre court laisse le motif entier', () => {
  assert.equal(motifCache(200, 390), 0);
  assert.equal(motifCache(390 - MOTIF - MARGE, 390), 0, 'juste à la marge');
});

test('un titre qui avance sur le motif en cache la partie qu’il touche, et une marge', () => {
  assert.equal(motifCache(390 - MOTIF + 20, 390), 20 + MARGE);
  assert.equal(motifCache(390 - MOTIF + 20.4, 390), 21 + MARGE, 'arrondi au point au-dessus');
});

test('le motif ne se cache jamais au-delà de sa largeur', () => {
  assert.equal(motifCache(600, 390), MOTIF);
});
