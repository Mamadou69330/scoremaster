// Tests des écrans sur mesure de l'étape 5 : Skyjo et Château Combo. Cas tirés des règles vérifiées
// (journal de bord, « Règles de décompte vérifiées ») et des variantes jouées par Yanis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { skyjo, SEUIL } from '../js/jeux/skyjo.js';
import { chateauCombo } from '../js/jeux/chateau-combo.js';
import { moduleDuJeu, moduleDe, blocage } from '../js/jeux/index.js';

const tablee = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const ids = (n) => tablee(n).map((p) => p.id);
const manche = (scores, clos) => ({ scores: Object.fromEntries(scores.map((v, i) => [`p${i + 1}`, v]).filter(([, v]) => v !== null)), clos });
const partieSkyjo = (manches, n = 4) => ({ sens: 'bas', module: 'skyjo', participants: tablee(n), detail: { manches } });

// ——— Skyjo ———

test('Skyjo : au départ, une manche vide, de 2 à 8 joueurs, fin à 100', () => {
  assert.deepEqual(skyjo.depart(), { manches: [{ scores: {}, clos: null }] });
  assert.deepEqual(skyjo.joueurs, [2, 8]);
  assert.equal(SEUIL, 100);
});

test('Skyjo : celui qui clôt avec le plus petit score, strictement, n’est pas doublé', () => {
  const m = skyjo.manche(manche([7, 21, 11, 4], 'p4'), ids(4));
  assert.deepEqual(m.points, { p1: 7, p2: 21, p3: 11, p4: 4 });
  assert.equal(m.double, false);
});

test('Skyjo : celui qui clôt sans avoir le plus petit score est doublé', () => {
  const m = skyjo.manche(manche([9, 18, -2, 12], 'p2'), ids(4));
  assert.deepEqual(m.points, { p1: 9, p2: 36, p3: -2, p4: 12 });
  assert.equal(m.double, true);
});

test('Skyjo : à égalité pour le plus petit score, celui qui clôt est doublé', () => {
  const m = skyjo.manche(manche([5, 5, 14], 'p1'), ids(3));
  assert.equal(m.points.p1, 10);
  assert.equal(m.double, true);
});

test('Skyjo : un score nul ou négatif de celui qui clôt n’est jamais doublé', () => {
  assert.equal(skyjo.manche(manche([0, -3, 8], 'p1'), ids(3)).points.p1, 0);
  assert.equal(skyjo.manche(manche([-1, -3, 8], 'p1'), ids(3)).points.p1, -1);
  assert.equal(skyjo.manche(manche([0, 0, 8], 'p1'), ids(3)).double, false);
});

test('Skyjo : tant qu’un score manque, rien n’est doublé', () => {
  const m = skyjo.manche(manche([9, 18, null, 12], 'p2'), ids(4));
  assert.equal(m.complet, false);
  assert.deepEqual(m.points, { p1: 9, p2: 18, p4: 12 });
});

test('Skyjo : les totaux cumulent les manches, doublements compris, et peuvent être négatifs', () => {
  const p = partieSkyjo([manche([12, 21, 15, 7], 'p3'), manche([-5, -1, 17, 22], 'p2'), manche([-9, 3, null, null], null)]);
  assert.deepEqual(skyjo.totaux(p), { p1: -2, p2: 23, p3: 47, p4: 29 });
});

test('Skyjo : ce qui manque à la manche en cours', () => {
  assert.deepEqual(skyjo.etatManche(manche([9, null, null, 12], null), ids(4)), { scores: 2, clos: true });
  assert.deepEqual(skyjo.etatManche(manche([9, 1, 2, 12], null), ids(4)), { scores: 0, clos: true });
  assert.deepEqual(skyjo.etatManche(manche([9, 1, 2, 12], 'p1'), ids(4)), { scores: 0, clos: false });
});

test('Skyjo : la partie s’arrête dès qu’un joueur atteint 100 points', () => {
  assert.equal(skyjo.seuilAtteint(partieSkyjo([manche([40, 50, 20, 10], 'p4'), manche([30, 49, 2, 5], 'p3')])), false);
  assert.equal(skyjo.seuilAtteint(partieSkyjo([manche([40, 50, 20, 10], 'p4'), manche([30, 50, 2, 5], 'p3')])), true);
  // pas avant que la manche soit complète, celui qui a clos compris
  assert.equal(skyjo.seuilAtteint(partieSkyjo([manche([99, 50, 20, 10], 'p4'), manche([30, null, 2, 5], 'p3')])), false);
  assert.equal(skyjo.seuilAtteint(partieSkyjo([manche([99, 50, 20, 10], 'p4'), manche([30, 1, 2, 5], null)])), false);
});

test('Skyjo : le plus petit total gagne ; la manche vide de fin est ignorée', () => {
  const p = partieSkyjo([manche([60, 50, 20, 10], 'p4'), manche([45, 30, 2, 5], 'p3'), { scores: {}, clos: null }]);
  const r = skyjo.resultat(p);
  assert.deepEqual(r.scores, { p1: 105, p2: 80, p3: 22, p4: 15 });
  assert.deepEqual(r.rangs, { p4: 1, p3: 2, p2: 3, p1: 4 });
  assert.deepEqual(r.vainqueurs, ['p4']);
});

test('Skyjo : égalité au plus petit total, victoire partagée', () => {
  const r = skyjo.resultat(partieSkyjo([manche([10, 10, 100], 'p1')], 3));
  assert.deepEqual(r.scores, { p1: 20, p2: 10, p3: 100 });
  const r2 = skyjo.resultat(partieSkyjo([manche([4, 4, 100], 'p3')], 3));
  assert.deepEqual(r2.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r2.rangs, { p1: 1, p2: 1, p3: 3 });
});

test('Skyjo : pas de résultat tant qu’une manche est incomplète ou qu’aucune n’est jouée', () => {
  assert.throws(() => skyjo.resultat(partieSkyjo([manche([60, 50, null, 10], 'p4')])), { code: 'scores-manquants' });
  assert.throws(() => skyjo.resultat(partieSkyjo([manche([60, 50, 1, 10], null)])), { code: 'scores-manquants' });
  assert.throws(() => skyjo.resultat(partieSkyjo([{ scores: {}, clos: null }])), { code: 'scores-manquants' });
  assert.match(skyjo.blocage(partieSkyjo([manche([60, 50, null, 10], 'p4')])), /manche 1/);
  assert.equal(skyjo.blocage(partieSkyjo([manche([60, 50, 3, 10], 'p4'), { scores: {}, clos: null }])), null);
});

// ——— Château Combo ———

const partieCC = (grilles, cles, or = {}) => ({
  sens: 'haut', module: 'chateau-combo', participants: tablee(grilles.length),
  detail: { grilles: Object.fromEntries(grilles.map((g, i) => [`p${i + 1}`, g])), cles: Object.fromEntries(cles.map((c, i) => [`p${i + 1}`, c]).filter(([, c]) => c !== null)), or },
});
const G = (total) => [total - 8, 1, 1, 1, 1, 1, 1, 1, 1]; // neuf cartes qui font « total »

test('Château Combo : au départ rien n’est saisi, de 2 à 5 joueurs', () => {
  assert.deepEqual(chateauCombo.depart(), { grilles: {}, cles: {}, or: {} });
  assert.deepEqual(chateauCombo.joueurs, [2, 5]);
  const p = { sens: 'haut', participants: tablee(3), detail: chateauCombo.depart() };
  assert.equal(chateauCombo.manquants(p), 30); // 9 cartes et les clés, pour trois joueurs
  assert.deepEqual(chateauCombo.cases(p.detail, 'p1'), Array(9).fill(null));
});

test('Château Combo : total = points des neuf cartes + 1 point par clé restante', () => {
  const p = partieCC([[6, 4, 8, 3, 10, 5, 7, 4, 2], [5, 9, 4, 7, 6, 8, 3, 5, 4]], [2, 1]);
  assert.equal(chateauCombo.total(p.detail, 'p1'), 51);
  assert.equal(chateauCombo.total(p.detail, 'p2'), 52);
  assert.equal(chateauCombo.manquants(p), 0);
  const r = chateauCombo.resultat(p);
  assert.deepEqual(r.scores, { p1: 51, p2: 52 });
  assert.deepEqual(r.vainqueurs, ['p2']);
});

test('Château Combo : le total en direct compte ce qui est déjà saisi', () => {
  const p = partieCC([[6, 4, 8, null, null, null, null, null, null], G(40)], [null, 0]);
  assert.equal(chateauCombo.total(p.detail, 'p1'), 18);
  assert.equal(chateauCombo.manquants(p), 7);
  assert.throws(() => chateauCombo.resultat(p), { code: 'scores-manquants' });
  assert.match(chateauCombo.blocage(p), /7/);
});

test('Château Combo : zéro clé se saisit, et une carte peut valoir zéro', () => {
  const p = partieCC([[0, 0, 0, 0, 0, 0, 0, 0, 0], G(12)], [0, 0]);
  assert.equal(chateauCombo.manquants(p), 0);
  assert.deepEqual(chateauCombo.resultat(p).scores, { p1: 0, p2: 12 });
});

test('Château Combo : sans égalité en tête, l’or n’est pas demandé', () => {
  const p = partieCC([G(50), G(44), G(44)], [0, 0, 0]);
  assert.deepEqual(chateauCombo.aDepartager(p), []);
  assert.deepEqual(chateauCombo.resultat(p).rangs, { p1: 1, p2: 2, p3: 2 });
});

test('Château Combo : égalité en tête, l’or restant départage', () => {
  const p = partieCC([G(50), G(48), G(49)], [0, 2, 1]);
  assert.deepEqual(chateauCombo.aDepartager(p), ['p1', 'p2', 'p3']);
  assert.throws(() => chateauCombo.resultat(p), { code: 'or-manquant' });
  assert.match(chateauCombo.blocage(p), /or/i);
  p.detail.or = { p1: 3, p2: 5, p3: 0 };
  const r = chateauCombo.resultat(p);
  assert.deepEqual(r.scores, { p1: 50, p2: 50, p3: 50 });
  assert.deepEqual(r.rangs, { p2: 1, p1: 2, p3: 3 });
  assert.deepEqual(r.vainqueurs, ['p2']);
});

test('Château Combo : égalité qui persiste après l’or, victoire partagée', () => {
  const p = partieCC([G(50), G(50), G(50), G(31)], [0, 0, 0, 0], { p1: 4, p2: 4, p3: 1 });
  const r = chateauCombo.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3, p4: 4 });
});

test('Château Combo : un or saisi puis devenu inutile après correction est ignoré', () => {
  const p = partieCC([G(51), G(50)], [0, 0], { p1: 0, p2: 9 });
  assert.deepEqual(chateauCombo.aDepartager(p), []);
  assert.deepEqual(chateauCombo.resultat(p).vainqueurs, ['p1']);
});

// ——— Aiguillage ———

test('chaque jeu a son module ; les autres gardent le compteur d’essai', () => {
  assert.equal(moduleDuJeu({ id: 'skyjo' }).id, 'skyjo');
  assert.equal(moduleDuJeu({ id: 'chateau-combo' }).id, 'chateau-combo');
  assert.equal(moduleDuJeu({ id: 'azul' }).id, 'total');
});

test('une partie de Skyjo enregistrée avec le compteur d’essai reste lue par lui', () => {
  const ancienne = { jeu: 'skyjo', module: 'total', sens: 'bas', participants: tablee(2), detail: { scores: { p1: 41, p2: 58 } } };
  assert.equal(moduleDe(ancienne).id, 'total');
  assert.equal(blocage(ancienne), null);
  assert.deepEqual(moduleDe(ancienne).resultat(ancienne).vainqueurs, ['p1']);
  assert.match(blocage({ ...ancienne, detail: { scores: { p1: 41 } } }), /1 score/);
  assert.equal(moduleDe({ module: 'inconnu' }).id, 'total');
});
