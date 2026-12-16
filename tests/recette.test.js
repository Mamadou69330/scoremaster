// Étape 10 de l'extension : l'écran calculé. Une ligne du bloc de score peut porter une recette (`calcul`) :
// on saisit ce qu'on compte sur la table, l'app applique le barème de la règle. Logique pure : js/gabarits/recette.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pointsLigne, pointsParLigne, controleCalcul, indiceCalcul } from '../js/gabarits/recette.js';
import { sommeLignes, controleFiche } from '../js/gabarits/regle.js';
import { categories } from '../js/gabarits/categories.js';

const IDS = ['p1', 'p2', 'p3'];

test('sans recette, la valeur saisie est le nombre de points, comme avant', () => {
  assert.equal(pointsLigne({ id: 'a', nom: 'A' }, { a: { p1: 12 } }, 'p1', IDS), 12);
  assert.equal(pointsLigne({ id: 'a', nom: 'A', moins: true }, { a: { p1: 4 } }, 'p1', IDS), -4);
  assert.equal(pointsLigne({ id: 'a', nom: 'A' }, {}, 'p1', IDS), undefined);
});

test('fois : nombre compté multiplié par sa valeur', () => {
  const l = { id: 'sbires', nom: 'Sbires', calcul: { type: 'fois', valeur: 5 } };
  assert.equal(pointsLigne(l, { sbires: { p1: 7 } }, 'p1', IDS), 35);
  assert.equal(pointsLigne(l, { sbires: { p1: 0 } }, 'p1', IDS), 0);
});

test('par : un point par paquet complet (1 point par 3 pièces)', () => {
  const l = { id: 'pieces', nom: 'Pièces', calcul: { type: 'par', taille: 3 } };
  assert.equal(pointsLigne(l, { pieces: { p1: 14 } }, 'p1', IDS), 4);
  const l2 = { id: 'x', nom: 'X', calcul: { type: 'par', taille: 2, valeur: 3 } };
  assert.equal(pointsLigne(l2, { x: { p1: 5 } }, 'p1', IDS), 6);
});

test('barème : points lus dans la table selon le nombre, au-delà le dernier ou un pas', () => {
  const l = { id: 'set', nom: 'Série', calcul: { type: 'bareme', points: [0, 1, 3, 6, 10, 15] } };
  assert.equal(pointsLigne(l, { set: { p1: 3 } }, 'p1', IDS), 6);
  assert.equal(pointsLigne(l, { set: { p1: 9 } }, 'p1', IDS), 15);
  const pas = { id: 'set', nom: 'Série', calcul: { type: 'bareme', points: [0, 1, 3, 6], audela: 4 } };
  assert.equal(pointsLigne(pas, { set: { p1: 5 } }, 'p1', IDS), 14);
});

test('case : 1 vaut la prime, 0 rien', () => {
  const l = { id: 'pret', nom: 'Prêt non remboursé', moins: true, calcul: { type: 'fois', valeur: 15 } };
  assert.equal(pointsLigne(l, { pret: { p1: 2 } }, 'p1', IDS), -30);
  const c = { id: 'route', nom: 'Plus longue route', calcul: { type: 'case', valeur: 10 } };
  assert.equal(pointsLigne(c, { route: { p1: 1 } }, 'p1', IDS), 10);
  assert.equal(pointsLigne(c, { route: { p1: 0 } }, 'p1', IDS), 0);
});

test('plafond et plancher bornent les points de la ligne', () => {
  const l = { id: 'x', nom: 'X', calcul: { type: 'fois', valeur: 2, max: 10 } };
  assert.equal(pointsLigne(l, { x: { p1: 8 } }, 'p1', IDS), 10);
  const m = { id: 'y', nom: 'Y', calcul: { type: 'fois', valeur: -1, min: -5 } };
  assert.equal(pointsLigne(m, { y: { p1: 9 } }, 'p1', IDS), -5);
});

test('majorité : primes par rang, nul pour qui n’a rien', () => {
  const l = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3] } };
  const v = { maj: { p1: 4, p2: 2, p3: 0 } };
  assert.deepEqual(IDS.map((id) => pointsLigne(l, v, id, IDS)), [6, 3, 0]);
});

test('majorité à égalité : partage arrondi au plancher (par défaut), ou prime pleine', () => {
  const partage = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3, 1] } };
  const v = { maj: { p1: 4, p2: 4, p3: 1 } };
  // p1 et p2 se partagent 6 + 3 = 9 : 4 chacun ; p3 prend le troisième rang : 1.
  assert.deepEqual(IDS.map((id) => pointsLigne(partage, v, id, IDS)), [4, 4, 1]);
  const plein = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3, 1], egalite: 'plein' } };
  // Chacun des deux premiers prend 6 ; le suivant est troisième : 1.
  assert.deepEqual(IDS.map((id) => pointsLigne(plein, v, id, IDS)), [6, 6, 1]);
  const seul = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3], egalite: 'aucun' } };
  // À égalité, personne ne prend la prime disputée ; le rang suivant reste attribué.
  assert.deepEqual(IDS.map((id) => pointsLigne(seul, v, id, IDS)), [0, 0, 0]);
  assert.deepEqual(IDS.map((id) => pointsLigne(seul, { maj: { p1: 4, p2: 2, p3: 2 } }, id, IDS)), [6, 0, 0]);
});

test('majorité au plus petit nombre (la minorité est pénalisée)', () => {
  const l = { id: 'min', nom: 'Le moins', moins: true, calcul: { type: 'majorite', points: [6], ordre: 'bas' } };
  assert.deepEqual(IDS.map((id) => pointsLigne(l, { min: { p1: 4, p2: 1, p3: 3 } }, id, IDS)), [0, -6, 0]);
});

test('pointsParLigne et sommeLignes tiennent compte des recettes et de toute la tablée', () => {
  const lignes = [
    { id: 'sbires', nom: 'Sbires', calcul: { type: 'fois', valeur: 5 } },
    { id: 'batiments', nom: 'Bâtiments (coût)' },
    { id: 'argent', nom: 'Argent' },
    { id: 'prets', nom: 'Prêts non remboursés', moins: true, calcul: { type: 'fois', valeur: 15 } },
  ];
  // Exemple bâti sur la règle de Disque-Monde : Ankh-Morpork (décompte quand la pioche est épuisée).
  const v = { sbires: { p1: 6, p2: 4 }, batiments: { p1: 24, p2: 30 }, argent: { p1: 7, p2: 12 }, prets: { p2: 1 } };
  assert.equal(sommeLignes(lignes, v, 'p1', ['p1', 'p2']), 61);
  assert.equal(sommeLignes(lignes, v, 'p2', ['p1', 'p2']), 47);
  assert.deepEqual(pointsParLigne(lignes, v, ['p1', 'p2']).sbires, { p1: 30, p2: 20 });
  const partie = { participants: [{ id: 'p1' }, { id: 'p2' }], sens: 'haut', detail: { regle: { lignes }, cases: v } };
  assert.deepEqual(categories.totaux(partie), { p1: 61, p2: 47 });
  assert.deepEqual(categories.resultat(partie).vainqueurs, ['p1']);
});

test('contrôle des recettes du catalogue', () => {
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 5 }), []);
  assert.deepEqual(controleCalcul({ type: 'magie' }), ['recette inconnue : magie']);
  assert.deepEqual(controleCalcul({ type: 'par' }), ['recette « par » sans taille']);
  assert.deepEqual(controleCalcul({ type: 'bareme', points: [] }), ['recette « bareme » sans points']);
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [3], egalite: 'hasard' }), ['égalité inconnue : hasard']);
  const jeu = { id: 'x', sens: 'haut', gabarit: 'categories', lignes: [{ id: 'a', nom: 'A', calcul: { type: 'fois' } }] };
  assert.deepEqual(controleFiche(jeu), ['ligne a : recette « fois » sans valeur']);
});

test('indice affiché à côté du nom de la ligne', () => {
  assert.equal(indiceCalcul({ type: 'fois', valeur: 5 }), '×5');
  assert.equal(indiceCalcul({ type: 'par', taille: 3 }), '1 pt par 3');
  assert.equal(indiceCalcul({ type: 'par', taille: 2, valeur: 3 }), '3 pts par 2');
  assert.equal(indiceCalcul({ type: 'bareme', points: [0, 1, 3] }), 'barème');
  assert.equal(indiceCalcul({ type: 'majorite', points: [6, 3] }), 'majorité');
  assert.equal(indiceCalcul({ type: 'case', valeur: 10 }), '1 = oui');
  assert.equal(indiceCalcul(undefined), '');
});
