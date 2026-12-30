// Étape 12, famille 3 : Vraiment Très Futé ! (Doppelt so clever), la feuille entière.
// Feuille lue le 30 décembre 2026 sur les photos de theboardgamefamily.com (une feuille vierge et trois feuilles en
// cours, 700 points de large, agrandies quatre fois) et recoupée sur celles d'opinionatedgamers.com (une feuille de fin
// de partie). Règle : livret anglais (Stronghold Games) et son résumé sur rulespal.com. Les feuilles photographiées
// servent de tests : leurs croix, leurs nombres et leurs primes rayées y sont rejoués.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  vraimentTresFute as vf, feuilleDe, primesGagnees, RANGS_ARGENT, PRIMES_COLONNES_ARGENT, BAREME_ARGENT, GRILLE_JAUNE, PRIMES_RANGS_JAUNE,
  PRIMES_COLONNES_JAUNE, BAREME_JAUNE, BAREME_BLEU, PRIMES_BLEUES, FOIS_VERT, PRIMES_VERTES, SEUILS_ROSES, PRIMES_ROSES, PRIMES_MANCHES, PISTES,
} from '../js/jeux/vraiment-tres-fute.js';
import { moduleDuJeu, rappelDuJeu, optionsDuJeu } from '../js/jeux/index.js';
import { COULEURS_FUTE } from '../js/jeux/themes.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
// Joue une suite de marques ; une marque refusée fait échouer le test. Rend le détail et toutes les primes annoncées.
function jouer(d, id, ...coups) {
  const primes = [];
  for (const coup of coups) {
    const suite = vf.marquer(d, id, coup);
    assert.ok(suite, `marque refusée : ${JSON.stringify(coup)}`);
    d = suite.detail;
    primes.push(...suite.primes);
  }
  return { detail: d, primes };
}
const A = (rang, n) => ({ zone: 'argent', i: 6 * RANGS_ARGENT.indexOf(rang) + n - 1 });
const J = (i) => ({ zone: 'jaune', i });
const B = (somme) => ({ zone: 'bleu', somme });
const V = (de) => ({ zone: 'vert', de });
const R = (de) => ({ zone: 'rose', de });
const fois = (n, coup) => Array.from({ length: n }, () => coup);

test('les valeurs imprimées sur la feuille', () => {
  assert.deepEqual(RANGS_ARGENT, ['jaune', 'bleu', 'vert', 'rose']);
  assert.deepEqual(PRIMES_COLONNES_ARGENT, ['plus', '?jaune', 'renard', '?bleu', '?vert', '?rose']);
  assert.deepEqual(BAREME_ARGENT, [0, 2, 4, 7, 11, 16, 22]);
  // Dix nombres sur cinq rangs décalés : 3 et 6, 1 et 2, 4 et 3, 2 et 5, 5 et 4.
  assert.deepEqual(GRILLE_JAUNE.map((c) => [c.rang, c.colonne, c.valeur]), [[0, 1, 3], [0, 3, 6], [1, 0, 1], [1, 2, 2], [2, 1, 4], [2, 3, 3], [3, 0, 2], [3, 2, 5], [4, 1, 5], [4, 3, 4]]);
  assert.deepEqual(GRILLE_JAUNE.map((c) => c.valeur).sort(), [1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  assert.deepEqual(PRIMES_RANGS_JAUNE, ['?bleu', 'retour', '?jaune', '?vert', '?rose']);
  assert.deepEqual(PRIMES_COLONNES_JAUNE, ['relance', 'plus', '?argent', 'renard']);
  assert.deepEqual(BAREME_JAUNE, [0, 3, 10, 21, 36, 55, 75, 96, 118, 141, 165]);
  assert.deepEqual(BAREME_BLEU, [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78]);
  assert.deepEqual(PRIMES_BLEUES, { 2: 'retour', 3: '?jaune', 5: 'plus', 6: 'relance', 7: '?rose', 9: 'renard', 10: 'retour', 12: '?vert' });
  assert.deepEqual(FOIS_VERT, [2, 2, 2, 1, 3, 3, 3, 2, 3, 1, 4, 1]);
  assert.deepEqual(PRIMES_VERTES, { 2: 'relance', 4: '?bleu', 5: 'retour', 7: 'renard', 8: '?argent', 9: 'plus', 11: '?rose', 12: '?jaune' });
  assert.deepEqual(SEUILS_ROSES, [0, 0, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6]);
  assert.deepEqual(PRIMES_ROSES, { 3: 'relance', 4: 'retour', 5: 'plus', 6: '?vert', 7: '?jaune', 8: 'renard', 9: '?argent', 10: 'relance', 11: '?bleu', 12: '?jaune' });
  assert.deepEqual(PRIMES_MANCHES, { 1: 'relance', 2: 'plus', 3: 'retour', 4: '?noir' });
  assert.deepEqual(PISTES, { relances: { genre: 'relance', ronds: 6, fin: 'renard' }, retours: { genre: 'retour', ronds: 6, fin: '?rose' }, plus: { genre: 'plus', ronds: 6, fin: '?argent' } });
});

test('recoupement : la feuille offre juste six relances, six retours et six dés en plus (les six ronds de chaque piste), et six renards', () => {
  const partout = [...PRIMES_COLONNES_ARGENT, ...PRIMES_RANGS_JAUNE, ...PRIMES_COLONNES_JAUNE, ...Object.values(PRIMES_BLEUES), ...Object.values(PRIMES_VERTES),
    ...Object.values(PRIMES_ROSES), ...Object.values(PRIMES_MANCHES), ...Object.values(PISTES).map((p) => p.fin)];
  const nb = (genre) => partout.filter((g) => g === genre).length;
  assert.deepEqual([nb('relance'), nb('retour'), nb('plus'), nb('renard')], [6, 6, 6, 6]);
});

test('une feuille en cours photographiée (theboardgamefamily.com) : argent 20, jaune 0, bleu 21, vert 17, rose 9, soit 67', () => {
  const { detail } = jouer(vf.depart(), 'p1',
    A('jaune', 1), A('jaune', 3), A('bleu', 3), A('vert', 1), A('vert', 2), A('vert', 6), A('rose', 1), A('rose', 5), A('rose', 6),
    J(1), J(4), J(5), J(6), J(7),                       // 6, 4, 3, 2 et 5 entourés, aucun barré
    B(10), B(10), B(7), B(7), B(6), B(6),
    V(6), V(1), V(4), V(1),                             // 12 - 2 et 8 - 1
    R(3), R(1), R(5));
  assert.deepEqual(vf.decompte(detail, 'p1'), { argent: 20, jaune: 0, bleu: 21, vert: 17, rose: 9, renards: 0, renard: 0, total: 67 });
  const gagnees = primesGagnees(feuilleDe(detail, 'p1'), 1);
  // Les primes rayées sur la photo : les rangs jaunes 4 - 3 et 2 - 5, les cases bleues 2, 3, 5 et 6, la case rose 3.
  assert.equal(gagnees['jaune:rang:2'], '?jaune');
  assert.equal(gagnees['jaune:rang:3'], '?vert');
  assert.deepEqual([2, 3, 5, 6].map((n) => gagnees[`bleu:${n}`]), ['retour', '?jaune', 'plus', 'relance']);
  assert.equal(gagnees['rose:3'], 'relance');
  assert.equal(gagnees['argent:colonne:2'], undefined, 'la colonne des 3 n’est pas complète : pas de renard');
});

test('une feuille de fin de partie photographiée (opinionatedgamers.com) : 34, 55, 28, 44, 46 et trois renards de 28, soit 291', () => {
  const { detail } = jouer({ manche: 6, feuilles: {} }, 'p1',
    A('jaune', 1), A('jaune', 4), A('bleu', 1), A('bleu', 4), ...[1, 2, 3, 4, 5, 6].map((n) => A('vert', n)), A('rose', 1), A('rose', 4),
    J(0), J(0), J(1), J(1), J(4), J(4), J(5), J(5), J(8), J(8), J(9),   // 3, 6, 4, 3 et 5 barrés, le 4 du bas seulement entouré
    ...fois(4, B(11)), B(8), B(6), B(6),
    V(5), V(1), V(5), V(1), V(6), V(1), V(6), V(3), V(1),              // 10 - 2, 10 - 1, 18 - 3, 18 - 6, puis 3 seul
    R(2), R(2), R(3), R(6), R(6), R(6), R(6), R(4), R(5), R(6));
  assert.deepEqual(vf.decompte(detail, 'p1'), { argent: 34, jaune: 55, bleu: 28, vert: 44, rose: 46, renards: 3, renard: 84, total: 291 });
  // La piste des dés en plus est pleine sur la photo, celle des retours porte quatre ronds.
  assert.equal(vf.piste(detail, 'p1', 'plus').gagnes, 6);
  assert.equal(vf.piste(detail, 'p1', 'retours').gagnes, 4);
  assert.equal(primesGagnees(feuilleDe(detail, 'p1'), 6)['piste:plus'], '?argent');
});

test('argent : chaque rang compte ses croix (quatre croix : 11), une colonne complète donne sa prime', () => {
  let { detail, primes } = jouer(vf.depart(), 'p1', A('vert', 1), A('vert', 2), A('vert', 3), A('vert', 4));
  assert.equal(vf.decompte(detail, 'p1').argent, 11);
  assert.deepEqual(primes, []);
  ({ detail, primes } = jouer(detail, 'p1', A('jaune', 3), A('bleu', 3), A('rose', 3)));
  assert.deepEqual(primes, ['renard']);
  assert.equal(vf.decompte(detail, 'p1').argent, 11 + 2 + 2 + 2);
  assert.equal(vf.marquer(detail, 'p1', A('rose', 3)), null, 'case déjà cochée');
  assert.equal(vf.marquer(detail, 'p1', { zone: 'argent', i: 24 }), null);
});

test('jaune : on entoure, puis on barre ; les primes viennent des cercles, les points des croix', () => {
  let { detail, primes } = jouer(vf.depart(), 'p1', J(2));
  assert.deepEqual(feuilleDe(detail, 'p1').jaune, [0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(vf.decompte(detail, 'p1').jaune, 0);
  ({ detail, primes } = jouer(detail, 'p1', J(6)));           // 1 et 2 de la première colonne entourés
  assert.deepEqual(primes, ['relance']);
  ({ detail, primes } = jouer(detail, 'p1', J(3)));           // rang 1 - 2 entouré
  assert.deepEqual(primes, ['retour']);
  ({ detail, primes } = jouer(detail, 'p1', J(2), J(6), J(3)));
  assert.deepEqual(primes, [], 'barrer ne redonne pas la prime');
  assert.deepEqual(feuilleDe(detail, 'p1').jaune, [0, 0, 2, 2, 0, 0, 2, 0, 0, 0]);
  assert.equal(vf.decompte(detail, 'p1').jaune, 21);
  assert.equal(vf.marquer(detail, 'p1', J(2)), null, 'un nombre barré ne se marque plus');
  // Les dix croix : 165.
  ({ detail } = jouer(detail, 'p1', ...[0, 1, 4, 5, 7, 8, 9].flatMap((i) => [J(i), J(i)])));
  assert.equal(vf.decompte(detail, 'p1').jaune, 165);
});

test('bleu : chaque somme est inférieure ou égale à la précédente ; douze cases, 78 points', () => {
  let { detail } = jouer(vf.depart(), 'p1', B(9), B(9), B(4));
  assert.equal(vf.marquer(detail, 'p1', B(5)), null, 'une somme ne remonte pas');
  assert.equal(vf.marquer(detail, 'p1', B(1)), null);
  assert.equal(vf.marquer(vf.depart(), 'p1', B(13)), null);
  assert.equal(vf.decompte(detail, 'p1').bleu, 6);
  ({ detail } = jouer(detail, 'p1', B(4), B(3)));
  assert.equal(vf.decompte(detail, 'p1').bleu, 15, 'l’exemple de la règle : cinq cases, 15 points');
  ({ detail } = jouer(detail, 'p1', ...fois(7, B(2))));
  assert.equal(vf.decompte(detail, 'p1').bleu, 78);
  assert.equal(vf.marquer(detail, 'p1', B(2)), null, 'rangée pleine');
});

test('vert : le dé multiplié par la case, le second retranché du premier ; une paire inachevée ne compte pas', () => {
  let { detail } = jouer(vf.depart(), 'p1', V(5), V(1));
  assert.equal(vf.decompte(detail, 'p1').vert, 8, 'l’exemple de la règle : 5 × 2 = 10, 1 × 2 = 2, 10 - 2 = 8');
  ({ detail } = jouer(detail, 'p1', V(6)));
  assert.equal(vf.decompte(detail, 'p1').vert, 8, 'le 12 attend sa seconde case');
  assert.deepEqual(vf.ecrits(detail, 'p1', 'vert'), [10, 2, 12]);
  ({ detail } = jouer(detail, 'p1', V(6)));
  assert.equal(vf.decompte(detail, 'p1').vert, 8 + 12 - 6);
});

test('vert : une paire peut coûter des points ; un renard ne vaut jamais moins que rien', () => {
  const { detail } = jouer(vf.depart(), 'p1', V(1), V(6), ...fois(5, V(1)),          // 2 - 12, 2 - 1, 3 - 3, puis 3 seul : -9, et le renard de la case 7
    A('jaune', 1), J(0), J(0), B(5), R(4));
  const d = vf.decompte(detail, 'p1');
  assert.equal(d.vert, -9);
  assert.deepEqual([d.renards, d.renard], [1, 0]);
  assert.equal(d.total, 2 + 3 + 1 - 9 + 4);
});

test('rose : la somme des dés ; la prime d’une case ne vient que si le dé atteint son seuil', () => {
  let { detail, primes } = jouer(vf.depart(), 'p1', R(5), R(3), R(1), R(4));
  assert.equal(vf.decompte(detail, 'p1').rose, 13, 'l’exemple de la règle : 5 + 3 + 1 + 4 = 13');
  assert.deepEqual(primes, ['retour'], 'case 3 : 1 n’atteint pas 2 ; case 4 : 4 atteint 3');
  ({ detail, primes } = jouer(detail, 'p1', R(3), R(5), R(6), R(1)));
  assert.deepEqual(primes, ['?vert', '?jaune'], 'case 5 : 3 sous 4 ; case 6 : 5 ; case 7 : 6 ; case 8 : 1 sous 2, pas de renard');
  assert.equal(vf.decompte(detail, 'p1').renards, 0);
});

test('une prime « ? » attend d’être placée : une marque dans sa zone l’honore, le « ? » noir va partout', () => {
  let { detail } = jouer(vf.depart(), 'p1', J(0), J(1));                    // rang 3 - 6 entouré : un ? bleu
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?bleu']);
  ({ detail } = jouer(detail, 'p1', R(2)));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?bleu'], 'une marque rose ne l’honore pas');
  ({ detail } = jouer(detail, 'p1', B(12)));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, []);
  // Manche 4 : chacun reçoit un ? noir.
  let p = partie(2, { ...detail, manche: 3 });
  const suite = vf.mancheSuivante(p);
  assert.equal(suite.prime, '?noir');
  assert.deepEqual(feuilleDe(suite.detail, 'p1').primes, ['?noir']);
  assert.deepEqual(feuilleDe(suite.detail, 'p2').primes, ['?noir']);
  ({ detail } = jouer(suite.detail, 'p2', A('rose', 6)));
  assert.deepEqual(feuilleDe(detail, 'p2').primes, []);
  // Une prime dont on ne veut pas se retire de la liste.
  const oubli = vf.oublierPrime(detail, 'p1', 0);
  assert.deepEqual(feuilleDe(oubli, 'p1').primes, []);
  assert.equal(vf.oublierPrime(oubli, 'p1', 0), null);
});

test('les primes s’enchaînent d’une zone à l’autre et s’annoncent ensemble', () => {
  // Bleu case 2 : un retour ; bleu case 3 : un ? jaune (en attente).
  const { detail, primes } = jouer(vf.depart(), 'p1', B(8), B(8), B(8));
  assert.deepEqual(primes, ['retour', '?jaune']);
  assert.deepEqual(vf.piste(detail, 'p1', 'retours'), { gagnes: 1, utilises: 0, restants: 1 });
  assert.deepEqual(vf.piste(detail, 'p1', 'relances'), { gagnes: 1, utilises: 0, restants: 1 }, 'la relance de la manche 1');
});

test('pistes : on joue ce qu’on a gagné, pas plus ; le sixième rond d’une piste donne sa prime', () => {
  let d = vf.depart();
  assert.equal(vf.utiliser(d, 'p1', 'retours'), null, 'aucun retour gagné');
  d = vf.utiliser(d, 'p1', 'relances');
  assert.deepEqual(vf.piste(d, 'p1', 'relances'), { gagnes: 1, utilises: 1, restants: 0 });
  assert.equal(vf.utiliser(d, 'p1', 'relances'), null);
  d = vf.utiliser(d, 'p1', 'relances', -1);
  assert.deepEqual(vf.piste(d, 'p1', 'relances'), { gagnes: 1, utilises: 0, restants: 1 });
  // Six relances : manche 1, première colonne jaune, bleu 6, vert 2, rose 3 et rose 10. La sixième donne un renard.
  const avant = jouer(d, 'p1', J(2), J(6), ...fois(6, B(7)), V(1), V(1), ...fois(9, R(6)));
  assert.equal(vf.piste(avant.detail, 'p1', 'relances').gagnes, 5);
  const renards = vf.decompte(avant.detail, 'p1').renards;
  const apres = jouer(avant.detail, 'p1', R(4));
  assert.equal(vf.piste(apres.detail, 'p1', 'relances').gagnes, 6);
  assert.deepEqual(apres.primes, ['relance', 'renard']);
  assert.equal(vf.decompte(apres.detail, 'p1').renards, renards + 1);
});

test('manches : quatre à quatre joueurs, cinq à trois, six à un ou deux ; la prime de la manche va à chacun', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => vf.nbManches(partie(n, vf.depart()))), [6, 6, 5, 4]);
  let p = partie(4, vf.depart());
  assert.equal(vf.piste(p.detail, 'p3', 'plus').gagnes, 0);
  let suite = vf.mancheSuivante(p);
  assert.equal(suite.prime, 'plus');
  assert.equal(vf.manche(suite.detail), 2);
  assert.equal(vf.piste(suite.detail, 'p3', 'plus').gagnes, 1);
  suite = vf.mancheSuivante(partie(4, suite.detail));
  assert.equal(suite.prime, 'retour');
  suite = vf.mancheSuivante(partie(4, suite.detail));
  assert.equal(vf.derniereManche(partie(4, suite.detail)), true);
  assert.equal(vf.mancheSuivante(partie(4, suite.detail)), null);
});

test('retirer : une croix d’argent, un pas en arrière en jaune, la dernière case d’une rangée', () => {
  let { detail } = jouer(vf.depart(), 'p1', A('bleu', 2), J(4), J(4), B(7), V(3), R(2));
  detail = vf.retirer(detail, 'p1', A('bleu', 2));
  assert.deepEqual(feuilleDe(detail, 'p1').argent, []);
  detail = vf.retirer(detail, 'p1', J(4));
  assert.equal(feuilleDe(detail, 'p1').jaune[4], 1, 'la croix redevient un cercle');
  detail = vf.retirer(detail, 'p1', J(4));
  assert.equal(feuilleDe(detail, 'p1').jaune[4], 0);
  assert.equal(vf.retirer(detail, 'p1', J(4)), null);
  for (const zone of ['bleu', 'vert', 'rose']) {
    detail = vf.retirer(detail, 'p1', { zone });
    assert.deepEqual(feuilleDe(detail, 'p1')[zone], []);
    assert.equal(vf.retirer(detail, 'p1', { zone }), null);
  }
});

test('égalité : le meilleur score sur une seule zone départage, sinon la victoire est partagée', () => {
  const d1 = jouer(vf.depart(), 'p1', ...fois(4, B(6))).detail;                    // bleu 10
  const d2 = jouer(d1, 'p2', R(5), R(5));                                           // rose 10
  let r = vf.resultat(partie(2, d2.detail));
  assert.deepEqual(r.scores, { p1: 10, p2: 10 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  const d3 = jouer(d1, 'p2', R(6), A('jaune', 1), A('bleu', 1));                    // rose 6, argent 4 : 10 aussi, meilleure zone 6
  r = vf.resultat(partie(2, d3.detail));
  assert.deepEqual(r.scores, { p1: 10, p2: 10 });
  assert.deepEqual(r.vainqueurs, ['p1']);
});

test('le module ne change jamais le détail reçu, et lit une feuille abîmée sans casser', () => {
  const d = Object.freeze({ manche: 2, feuilles: Object.freeze({ p1: Object.freeze({ argent: Object.freeze([0]), bleu: Object.freeze([9]) }) }) });
  assert.ok(vf.marquer(d, 'p1', B(9)));
  assert.ok(vf.retirer(d, 'p1', { zone: 'bleu' }));
  assert.deepEqual(d.feuilles.p1.bleu, [9]);
  const abime = { manche: 'x', feuilles: { p1: { argent: [3, 3, 99, 'a'], jaune: [5, 1], bleu: [7, 9, 20], vert: 'non', rose: [0, 7, 3], relances: -2, primes: ['?noir', 'truc'] } } };
  const f = feuilleDe(abime, 'p1');
  assert.deepEqual(f.argent, [3]);
  assert.deepEqual(f.jaune, [0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(f.bleu, [7]);
  assert.deepEqual(f.vert, []);
  assert.deepEqual(f.rose, [3]);
  assert.deepEqual([f.relances, f.retours, f.plus], [0, 0, 0]);
  assert.deepEqual(f.primes, ['?noir']);
  assert.equal(vf.manche(abime), 1);
  assert.equal(typeof vf.total(abime, 'p1'), 'number');
});

test('branchement : module, joueurs, rappel, catalogue', () => {
  const fiche = catalogue.find((j) => j.id === 'vraiment-tres-fute');
  assert.equal(moduleDuJeu(fiche), vf);
  assert.deepEqual(vf.joueurs, [1, 4]);
  assert.ok(fiche.theme && !fiche.gabarit && !fiche.lignes && !fiche.rappel && !fiche.joueurs, 'la fiche provisoire n’est plus au catalogue');
  assert.equal(rappelDuJeu(fiche).verifie, true);
  assert.ok(rappelDuJeu(fiche).lignes.length >= 5);
  assert.deepEqual(optionsDuJeu(fiche), []);
});

test('les couleurs des zones se lisent, et la feuille de style porte les mêmes', () => {
  const lum = (hex) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * v + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const C = COULEURS_FUTE['vraiment-tres-fute'];
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(C.zones), ['argent', 'jaune', 'bleu', 'vert', 'rose']);
  for (const [zone, { vif, fond, clair }] of Object.entries(C.zones)) {
    assert.ok(contraste(C.encre, vif) >= 4.5, `${zone} : l’encre sur la couleur vive`);
    assert.ok(contraste(clair, fond) >= 7, `${zone} : le texte clair sur le fond de la zone`);
    assert.ok(contraste(vif, fond) >= 3, `${zone} : le liseré sur son fond`);
    assert.ok(css.includes(`.jeu-vf [data-zone="${zone}"] { --z: ${vif}; --z-fond: ${fond}; --z-clair: ${clair}; }`), `${zone} : mêmes couleurs dans css/jeux.css`);
  }
});
