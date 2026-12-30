// Étape 12, famille 3 : Clever Cubed (Clever hoch drei), la feuille entière.
// Feuille lue le 30 décembre 2026 sur deux images publiées par opinionatedgamers.com : le dessin de la feuille par
// l'éditeur (vue de biais, agrandie quatre fois) et une capture de la version en ligne de Schmidt Spiele (la feuille à
// plat, 1938 points de large) ; les deux concordent case par case. Règle : livret anglais et rulespal.com, dont les
// exemples chiffrés servent de tests, avec la feuille de la capture (troisième manche).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  cleverCubed as cc, feuilleDe, primesGagnees, BAREME_JAUNE, GRISES_JAUNES, PRIMES_JAUNES_HAUT, PRIMES_JAUNES_BAS, BAREME_TURQUOISE, TEINTES_TURQUOISE,
  PRIMES_RANGS_TURQUOISE, PRIMES_COLONNES_TURQUOISE, ETOILES_BLEUES, PRIMES_BLEUES, CASES_BRUNES, PRIMES_BRUNES, BAREME_BRUN, ETOILES_ROSES, PRIMES_ROSES,
  PRIMES_MANCHES, PISTES, JOKERS,
} from '../js/jeux/clever-cubed.js';
import { moduleDuJeu, rappelDuJeu, optionsDuJeu } from '../js/jeux/index.js';
import { COULEURS_FUTE } from '../js/jeux/themes.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
function jouer(d, id, ...coups) {
  const primes = [];
  for (const coup of coups) {
    const suite = cc.marquer(d, id, coup);
    assert.ok(suite, `marque refusée : ${JSON.stringify(coup)}`);
    d = suite.detail;
    primes.push(...suite.primes);
  }
  return { detail: d, primes };
}
// Rangs comptés à partir de 1, comme sur la feuille : J(2, 4) est le 4 du rang II.
const J = (rang, n) => ({ zone: 'jaune', i: 6 * (rang - 1) + n - 1 });
const T = (rang, n) => ({ zone: 'turquoise', i: 6 * (rang - 1) + n - 1 });
const G = (valeur) => ({ zone: 'bleu', cote: 'gauche', valeur });
const D = (valeur) => ({ zone: 'bleu', cote: 'droite', valeur });
const N = (n) => ({ zone: 'brun', i: n - 1 });                     // la n-ième case brune
const R = (de, mode = 'points') => ({ zone: 'rose', de, mode });

test('les valeurs imprimées sur la feuille', () => {
  assert.deepEqual(BAREME_JAUNE, [0, 2, 6, 12, 20, 30, 42]);
  assert.deepEqual(GRISES_JAUNES, [4, 5, 8, 9, 12, 13], 'cases grises : 5 et 6 du rang I, 3 et 4 du rang II, 1 et 2 du rang III');
  assert.deepEqual(PRIMES_JAUNES_HAUT, ['relance', 'joker', '?rose', 'plus', '?turquoise', 'renard']);
  assert.deepEqual(PRIMES_JAUNES_BAS, ['joker', '?turquoise', '?bleu', '?brun', '?jaune', 'plus']);
  assert.deepEqual(BAREME_TURQUOISE, [0, 1, 3, 6, 10, 15, 21]);
  assert.deepEqual(TEINTES_TURQUOISE, [6, 5, 3, 2, 1], 'cases teintées de chaque rang, à partir de la gauche');
  assert.deepEqual(PRIMES_RANGS_TURQUOISE, ['renard', 'plus', '?brun', '?turquoise']);
  assert.deepEqual(PRIMES_COLONNES_TURQUOISE, ['?brun', '?rose', '?jaune', 'joker', '?bleu', 'relance']);
  assert.deepEqual(ETOILES_BLEUES, [3, 6, 9, 13, 17, 22]);
  assert.deepEqual(PRIMES_BLEUES, { gauche: { 2: 'joker', 3: '?jaune', 5: '?rose', 6: 'plus' }, droite: { 2: 'relance', 3: '?brun', 5: '?turquoise', 6: 'renard' } });
  assert.deepEqual(CASES_BRUNES, [1, 5, 3, 4, 2, 6, 4, 5, 2, 1, 6, 3]);
  assert.deepEqual(PRIMES_BRUNES, { 1: 'joker', 2: '?rose', 4: 'relance', 5: '?turquoise', 7: 'plus', 8: '?bleu', 10: '?jaune', 11: 'renard' });
  assert.deepEqual(BAREME_BRUN, [0, 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90]);
  assert.deepEqual(ETOILES_ROSES, [0, 1, 2, 2, 1, 2, 2, 1, 3, 2, 2, 3]);
  assert.deepEqual(PRIMES_ROSES, { 2: 'relance', 3: '?bleu', 4: 'plus', 5: 'joker', 6: '?jaune', 7: '?brun', 8: 'relance', 9: 'renard', 10: '?bleu', 11: '?turquoise', 12: '?noir' });
  assert.deepEqual(PRIMES_MANCHES, { 1: 'relance', 2: 'plus', 3: 'joker', 4: '?noir' });
  assert.deepEqual(PISTES, { relances: { genre: 'relance', ronds: 7, fin: 'renard' }, jokers: { genre: 'joker', ronds: 7, fin: '?rose' }, plus: { genre: 'plus', ronds: 7, fin: '?brun' } });
  assert.deepEqual(JOKERS, [3, 4, 5, 6, null, null, null]);
});

test('recoupement : la feuille offre juste sept relances, sept jokers et sept dés en plus (les sept ronds de chaque piste), et six renards', () => {
  const partout = [...PRIMES_JAUNES_HAUT, ...PRIMES_JAUNES_BAS, ...PRIMES_RANGS_TURQUOISE, ...PRIMES_COLONNES_TURQUOISE, ...Object.values(PRIMES_BLEUES.gauche),
    ...Object.values(PRIMES_BLEUES.droite), ...Object.values(PRIMES_BRUNES), ...Object.values(PRIMES_ROSES), ...Object.values(PRIMES_MANCHES), ...Object.values(PISTES).map((p) => p.fin)];
  const nb = (genre) => partout.filter((g) => g === genre).length;
  assert.deepEqual([nb('relance'), nb('joker'), nb('plus'), nb('renard')], [7, 7, 7, 6]);
  // Les cases teintées du turquoise : 17 en tout, 5, 4, 3, 2, 2 et 1 par colonne.
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((c) => TEINTES_TURQUOISE.filter((n) => c < n).length), [5, 4, 3, 2, 2, 1]);
});

test('la feuille de la capture de l’éditeur, troisième manche : jaune 6, bleu 6, brun 5, rose 5, soit 22', () => {
  const { detail } = jouer({ manche: 3, feuilles: {} }, 'p1', J(1, 1), J(2, 4), J(3, 1), G(6), D(8), N(1), N(3), R(5), R(4, 'prime'));
  assert.deepEqual(cc.decompte(detail, 'p1'), { jaune: 6, turquoise: 0, bleu: 6, brun: 5, rose: 5, renards: 0, renard: 0, total: 22 });
  assert.deepEqual(cc.ecrits(detail, 'p1', 'rose'), [3, 2]);
  // Sur la capture : deux relances gagnées (manche 1 et case rose 2), un joker (manche 3), un dé en plus (manche 2).
  assert.deepEqual(['relances', 'jokers', 'plus'].map((nom) => cc.piste(detail, 'p1', nom).gagnes), [2, 1, 1]);
});

test('jaune : chaque rang compte ses croix ; l’exemple de la règle (trois croix, deux et deux) : 12 + 6 + 6 = 24', () => {
  const { detail, primes } = jouer(cc.depart(), 'p1', J(1, 2), J(1, 4), J(1, 6), J(2, 1), J(2, 5), J(3, 3), J(3, 4));
  assert.equal(cc.decompte(detail, 'p1').jaune, 24);
  assert.deepEqual(primes, [], 'aucune case n’a sa voisine du dessus ou du dessous');
  assert.equal(cc.marquer(detail, 'p1', J(1, 2)), null, 'case déjà cochée');
  assert.equal(cc.marquer(detail, 'p1', { zone: 'jaune', i: 18 }), null);
});

test('jaune : une prime vient quand la case du dessus et celle du dessous sont cochées', () => {
  let { detail, primes } = jouer(cc.depart(), 'p1', J(1, 6), J(3, 6));
  assert.deepEqual(primes, []);
  ({ detail, primes } = jouer(detail, 'p1', J(2, 6)));
  assert.deepEqual(primes, ['renard', 'plus'], 'le 6 du milieu ferme les deux primes de sa colonne');
  ({ detail, primes } = jouer(detail, 'p1', J(2, 3), J(3, 3)));
  assert.deepEqual(primes, ['?bleu']);
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?bleu']);
});

test('turquoise : chaque rang compte ses croix (cinq croix au premier rang : 15) ; les primes viennent des cases teintées', () => {
  let { detail, primes } = jouer(cc.depart(), 'p1', T(1, 1), T(1, 2), T(1, 3), T(1, 4), T(1, 5));
  assert.equal(cc.decompte(detail, 'p1').turquoise, 15);
  assert.deepEqual(primes, []);
  ({ detail, primes } = jouer(detail, 'p1', T(1, 6)));
  assert.deepEqual(primes, ['renard', 'relance'], 'le rang 1 est plein, et la colonne des 6 n’a qu’une case teintée');
  // Rang 4 : deux cases teintées (1 et 2) ; rang 5 : pas de prime.
  ({ detail, primes } = jouer(detail, 'p1', T(4, 1), T(4, 2), T(5, 1), T(5, 2), T(5, 3), T(5, 4), T(5, 5), T(5, 6)));
  assert.deepEqual(primes, ['?turquoise']);
  // Colonne des 4 : ses deux cases teintées sont aux rangs 1 et 2.
  ({ detail, primes } = jouer(detail, 'p1', T(2, 4)));
  assert.deepEqual(primes, ['joker']);
  assert.equal(cc.decompte(detail, 'p1').turquoise, 21 + 1 + 0 + 3 + 21);
});

test('bleu : à gauche on descend de 1, à droite on monte de 1, et un 7 relance la suite', () => {
  let { detail } = jouer(cc.depart(), 'p1', G(6), G(5));
  assert.equal(cc.marquer(detail, 'p1', G(6)), null);
  assert.equal(cc.marquer(detail, 'p1', G(3)), null);
  ({ detail } = jouer(detail, 'p1', G(7), G(6)));
  assert.deepEqual(feuilleDe(detail, 'p1').bleu, { gauche: [6, 5, 7, 6], droite: [] });
  assert.equal(cc.marquer(detail, 'p1', D(9)), null, 'à droite, la suite part de 8');
  ({ detail } = jouer(detail, 'p1', D(7), D(8), D(9), D(10), D(11), D(12)));
  assert.equal(cc.marquer(detail, 'p1', D(7)), null, 'six cases par côté');
  assert.equal(cc.marquer(cc.depart(), 'p1', { zone: 'bleu', cote: 'milieu', valeur: 7 }), null);
});

test('bleu : les étoiles des deux cases les plus éloignées, plus 4 par nombre de 4 ou moins et de 10 ou plus', () => {
  // L’exemple de la règle : 9 à gauche, 13 à droite, 10 et 11 inscrits : 30.
  let { detail } = jouer(cc.depart(), 'p1', G(6), G(5), G(7), D(8), D(9), D(10), D(11));
  assert.equal(cc.decompte(detail, 'p1').bleu, 30);
  ({ detail } = jouer(cc.depart(), 'p1', G(6), G(5), G(4), G(3), G(2), G(7), D(8), D(9), D(10), D(11), D(12), D(7)));
  assert.equal(cc.decompte(detail, 'p1').bleu, 22 + 22 + 4 * 6);
  assert.equal(cc.decompte(jouer(cc.depart(), 'p1', D(8)).detail, 'p1').bleu, 3);
});

test('brun : toujours à droite de la dernière croix ; une case sautée est perdue, et ses primes avec elle', () => {
  let { detail, primes } = jouer(cc.depart(), 'p1', N(1), N(2));
  assert.deepEqual(primes, ['joker']);
  ({ detail, primes } = jouer(detail, 'p1', N(4)));
  assert.deepEqual(primes, [], 'la troisième case est sautée : ni son « ? » rose, ni rien entre 3 et 4');
  assert.equal(cc.marquer(detail, 'p1', N(3)), null, 'on ne revient pas en arrière');
  ({ detail, primes } = jouer(detail, 'p1', N(5)));
  assert.deepEqual(primes, ['relance']);
  assert.equal(cc.decompte(detail, 'p1').brun, 14, 'quatre croix');
  ({ detail } = jouer(cc.depart(), 'p1', ...Array.from({ length: 12 }, (_, i) => N(i + 1))));
  assert.equal(cc.decompte(detail, 'p1').brun, 90);
});

test('rose : la moitié du dé (arrondie au-dessus) et la prime, ou le dé multiplié par l’étoile ; la première case est toujours la moitié', () => {
  let { detail, primes } = jouer(cc.depart(), 'p1', R(5, 'points'));
  assert.deepEqual(cc.ecrits(detail, 'p1', 'rose'), [3], 'première case : la moitié, quoi qu’on demande');
  assert.deepEqual(primes, []);
  ({ detail, primes } = jouer(detail, 'p1', R(3, 'prime'), R(6, 'points'), R(1, 'prime'), R(6, 'prime')));
  assert.deepEqual(cc.ecrits(detail, 'p1', 'rose'), [3, 2, 12, 1, 3]);
  assert.deepEqual(primes, ['relance', 'plus', 'joker']);
  assert.equal(cc.decompte(detail, 'p1').rose, 21);
  // Case 9 : trois fois le dé, ou un renard.
  const neuf = jouer(detail, 'p1', R(1), R(1), R(1));
  assert.equal(cc.decompte(jouer(neuf.detail, 'p1', R(6, 'points')).detail, 'p1').rose, 21 + 2 + 2 + 1 + 18);
  const renard = jouer(neuf.detail, 'p1', R(6, 'prime'));
  assert.deepEqual(renard.primes, ['renard']);
  assert.equal(cc.marquer(detail, 'p1', { zone: 'rose', de: 3, mode: 'autre' }), null);
  assert.equal(cc.marquer(detail, 'p1', R(7)), null);
});

test('une feuille possible pour le décompte final de la règle : 24, 34, 30, 14, 44 et trois renards de 14, soit 188', () => {
  const { detail } = jouer({ manche: 4, feuilles: {} }, 'p1',
    J(1, 2), J(1, 4), J(1, 6), J(2, 1), J(2, 5), J(3, 3), J(3, 4),                           // 24, sans prime
    T(1, 1), T(1, 2), T(1, 3), T(1, 4), T(1, 5), T(1, 6),                                     // 21 et un renard
    T(2, 2), T(2, 3), T(2, 5), T(2, 6), T(3, 5), T(3, 6),                                     // 10 + 3 = 13
    G(6), G(5), G(7), D(8), D(9), D(10), D(11),                                               // 30
    N(2), N(4), N(11), N(12),                                                                 // quatre croix : 14, et le renard entre les deux dernières
    R(6), R(5), R(3), R(6), R(3), R(4), R(1), R(1), R(4, 'prime'), R(1, 'prime'), R(1, 'prime'));   // 3 + 5 + 6 + 12 + 3 + 8 + 2 + 1 + 2 + 1 + 1 = 44, et le renard de la case 9
  // Les renards de la règle : trois renards sur une zone la plus faible à 14, soit 42.
  assert.deepEqual(cc.decompte(detail, 'p1'), { jaune: 24, turquoise: 34, bleu: 30, brun: 14, rose: 44, renards: 3, renard: 42, total: 188 });
});

test('une prime « ? » attend d’être placée ; la manche 4 donne un « ? » noir à chacun', () => {
  let { detail } = jouer({ manche: 3, feuilles: {} }, 'p1', N(2), N(3));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?rose']);
  ({ detail } = jouer(detail, 'p1', T(3, 3)));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?rose']);
  const suite = cc.mancheSuivante(partie(3, detail));
  assert.equal(suite.prime, '?noir');
  assert.deepEqual(feuilleDe(suite.detail, 'p1').primes, ['?rose', '?noir']);
  assert.deepEqual(feuilleDe(suite.detail, 'p3').primes, ['?noir']);
  ({ detail } = jouer(suite.detail, 'p1', R(6)));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, ['?noir'], 'le nombre rose honore le « ? » rose d’abord');
  ({ detail } = jouer(detail, 'p1', D(8)));
  assert.deepEqual(feuilleDe(detail, 'p1').primes, []);
});

test('pistes : sept ronds ; le septième joker donne un « ? » rose ; on joue ce qu’on a gagné', () => {
  // Sept jokers : manche 3, jaune (2 du haut, 1 du bas), colonne turquoise des 4, bleu gauche 2, brun 1 - 2, rose 5.
  const avant = jouer({ manche: 3, feuilles: {} }, 'p1', J(1, 2), J(2, 2), J(2, 1), J(3, 1), T(1, 4), T(2, 4), G(6), G(5), N(1), N(2), R(1), R(1), R(1), R(1));
  assert.equal(cc.piste(avant.detail, 'p1', 'jokers').gagnes, 6);
  const apres = jouer(avant.detail, 'p1', R(2, 'prime'));
  assert.deepEqual(apres.primes, ['joker', '?rose']);
  assert.deepEqual(cc.piste(apres.detail, 'p1', 'jokers'), { gagnes: 7, utilises: 0, restants: 7 });
  let d = apres.detail;
  for (let i = 0; i < 7; i += 1) d = cc.utiliser(d, 'p1', 'jokers');
  assert.equal(cc.utiliser(d, 'p1', 'jokers'), null);
  assert.equal(cc.utiliser(cc.depart(), 'p1', 'plus'), null, 'aucun dé en plus à la manche 1');
  assert.equal(cc.utiliser(cc.depart(), 'p1', 'retours'), null, 'pas de piste de ce nom');
});

test('retirer : une croix jaune ou turquoise, le dernier nombre bleu d’un côté, la dernière croix brune, le dernier nombre rose', () => {
  let { detail } = jouer(cc.depart(), 'p1', J(2, 2), T(4, 4), G(6), D(8), D(9), N(3), N(7), R(4), R(4));
  detail = cc.retirer(detail, 'p1', J(2, 2));
  detail = cc.retirer(detail, 'p1', T(4, 4));
  detail = cc.retirer(detail, 'p1', { zone: 'bleu', cote: 'droite' });
  assert.equal(cc.retirer(detail, 'p1', N(3)), null, 'seule la dernière croix brune se retire');
  detail = cc.retirer(detail, 'p1', N(7));
  detail = cc.retirer(detail, 'p1', { zone: 'rose' });
  const f = feuilleDe(detail, 'p1');
  assert.deepEqual([f.jaune, f.turquoise, f.bleu, f.brun, f.rose], [[], [], { gauche: [6], droite: [8] }, [2], [{ de: 4, mode: 'prime' }]]);
  assert.equal(cc.retirer(detail, 'p1', J(2, 2)), null);
  assert.equal(cc.retirer(cc.depart(), 'p1', { zone: 'bleu', cote: 'gauche' }), null);
  assert.equal(cc.retirer(cc.depart(), 'p1', { zone: 'rose' }), null);
});

test('manches et égalité : comme toute la famille', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => cc.nbManches(partie(n, cc.depart()))), [6, 6, 5, 4]);
  const d1 = jouer(cc.depart(), 'p1', N(1), N(3), N(6), N(8)).detail;            // brun 14
  const d2 = jouer(d1, 'p2', T(1, 1), T(1, 2), T(1, 3), T(2, 6), T(3, 6), J(1, 1), J(1, 2)).detail;            // turquoise 6 + 1 + 1, jaune 6 : 14 aussi
  let r = cc.resultat(partie(2, d2));
  assert.deepEqual(r.scores, { p1: 14, p2: 14 });
  assert.deepEqual(r.vainqueurs, ['p1'], 'meilleure zone : 14 contre 8');
  const d3 = jouer(d1, 'p2', N(2), N(5), N(7), N(10)).detail;
  r = cc.resultat(partie(2, d3));
  assert.deepEqual(r.vainqueurs, ['p1', 'p2'], 'même total, même meilleure zone : victoire partagée');
});

test('le module ne change jamais le détail reçu, et lit une feuille abîmée sans casser', () => {
  const d = Object.freeze({ manche: 2, feuilles: Object.freeze({ p1: Object.freeze({ jaune: Object.freeze([0]), bleu: Object.freeze({ gauche: Object.freeze([6]), droite: Object.freeze([]) }), rose: Object.freeze([Object.freeze({ de: 2, mode: 'prime' })]) }) }) });
  assert.ok(cc.marquer(d, 'p1', G(5)));
  assert.ok(cc.marquer(d, 'p1', R(3)));
  assert.ok(cc.retirer(d, 'p1', { zone: 'bleu', cote: 'gauche' }));
  assert.deepEqual(d.feuilles.p1.bleu.gauche, [6]);
  const abime = { manche: 9, feuilles: { p1: { jaune: [2, 2, 40], turquoise: 'x', bleu: { gauche: [6, 4, 3], droite: [8, 7, 8, 12] }, brun: [5, 2, 2, 14], rose: [{ de: 9 }, { de: 4, mode: 'points' }, 3], jokers: 99, primes: ['?turquoise', '?argent'] } } };
  const f = feuilleDe(abime, 'p1');
  assert.deepEqual(f.jaune, [2]);
  assert.deepEqual(f.turquoise, []);
  assert.deepEqual(f.bleu, { gauche: [6], droite: [8, 7, 8] });
  assert.deepEqual(f.brun, [2, 5]);
  assert.deepEqual(f.rose, [{ de: 4, mode: 'prime' }]);
  assert.deepEqual([f.relances, f.jokers, f.plus], [0, 7, 0]);
  assert.deepEqual(f.primes, ['?turquoise']);
  assert.equal(cc.manche(abime), 6);
  assert.equal(typeof cc.total(abime, 'p1'), 'number');
});

test('branchement : module, joueurs, rappel, catalogue', () => {
  const fiche = catalogue.find((j) => j.id === 'clever-cubed');
  assert.equal(moduleDuJeu(fiche), cc);
  assert.deepEqual(cc.joueurs, [1, 4]);
  assert.ok(fiche.theme && !fiche.gabarit && !fiche.lignes && !fiche.rappel && !fiche.joueurs, 'la fiche provisoire n’est plus au catalogue');
  assert.equal(rappelDuJeu(fiche).verifie, true);
  assert.ok(rappelDuJeu(fiche).lignes.length >= 5);
  assert.deepEqual(optionsDuJeu(fiche), []);
});

test('les couleurs des zones se lisent, et la feuille de style porte les mêmes', () => {
  const lum = (hex) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * v + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const C = COULEURS_FUTE['clever-cubed'];
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(C.zones), ['jaune', 'turquoise', 'bleu', 'brun', 'rose']);
  for (const [zone, { vif, fond, clair }] of Object.entries(C.zones)) {
    assert.ok(contraste(C.encre, vif) >= 4.5, `${zone} : l’encre sur la couleur vive`);
    assert.ok(contraste(clair, fond) >= 7, `${zone} : le texte clair sur le fond de la zone`);
    assert.ok(contraste(vif, fond) >= 3, `${zone} : le liseré sur son fond`);
    assert.ok(css.includes(`.jeu-cc [data-zone="${zone}"] { --z: ${vif}; --z-fond: ${fond}; --z-clair: ${clair}; }`), `${zone} : mêmes couleurs dans css/jeux.css`);
  }
});
