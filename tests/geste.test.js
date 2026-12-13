// Geste « retour » de l'iPhone (étape 8) : glisser du bord gauche vers la droite revient à l'écran précédent.
// La logique est pure (js/socle/geste.js) ; le branchement sur l'écran est joué dans verif/finitions.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gesteRetour, BORD, SEUIL } from '../js/socle/geste.js';

test('geste retour : il part du bord gauche, avance, et se valide passé le seuil', () => {
  const g = gesteRetour();
  assert.deepEqual(g.debut(BORD - 2, 300), { suivi: true, avance: 0, pret: false });
  assert.deepEqual(g.bouge(BORD - 2 + SEUIL / 2, 304), { suivi: true, avance: 0.5, pret: false });
  assert.deepEqual(g.bouge(BORD + SEUIL + 30, 310), { suivi: true, avance: 1, pret: true });
  assert.equal(g.fin(), true);
  assert.equal(g.fin(), false, 'un geste ne se valide qu’une fois');
});

test('geste retour : un toucher parti ailleurs que du bord n’est pas suivi', () => {
  const g = gesteRetour();
  assert.equal(g.debut(BORD + 1, 300).suivi, false);
  assert.equal(g.bouge(300, 300).pret, false);
  assert.equal(g.fin(), false);
});

test('geste retour : il s’abandonne si le doigt part en hauteur, ou s’il revient en arrière', () => {
  const g = gesteRetour();
  g.debut(4, 300);
  assert.equal(g.bouge(10, 340).suivi, false, 'défilement vertical : ce n’est pas un retour');
  assert.equal(g.bouge(200, 340).pret, false, 'un geste abandonné ne reprend pas');
  assert.equal(g.fin(), false);
  g.debut(4, 300); g.bouge(150, 305);
  assert.equal(g.bouge(40, 305).pret, false, 'revenu avant le seuil');
  assert.equal(g.fin(), false);
  g.debut(4, 300); g.bouge(150, 420);
  assert.equal(g.fin(), false, 'trop d’écart vertical');
  g.debut(4, 300); g.bouge(150, 300); g.annule();
  assert.equal(g.fin(), false);
});
