// Lot A de l'étape 7, les jeux de plis à paris : Skull King, Wizard, Le Renard des Bois, Cat in the Box.
// Les cas viennent des règles vérifiées (voir le journal de bord) et des maquettes acceptées par Yanis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { skullKing, BONUS_SKULL } from '../js/jeux/skull-king.js';
import { wizard } from '../js/jeux/wizard.js';
import { renard, SEPT, PLIS_RENARD } from '../js/jeux/renard-des-bois.js';
import { catInTheBox } from '../js/jeux/cat-in-the-box.js';
import { moduleDuJeu, moduleDe, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const ids = (n) => table(n).map((p) => p.id);

// --- Skull King (barème 2022 seul : décision de Yanis) ---

test('Skull King : 20 points par pli parié et tenu, 10 de moins par pli d’écart', () => {
  assert.equal(skullKing.points({ pari: 2, plis: 2, cartes: 4 }), 40);
  assert.equal(skullKing.points({ pari: 1, plis: 1, cartes: 4 }), 20);
  assert.equal(skullKing.points({ pari: 3, plis: 1, cartes: 5 }), -20);
  assert.equal(skullKing.points({ pari: 1, plis: 4, cartes: 6 }), -30);
});

test('Skull King : un pari de zéro vaut 10 points par carte de la manche, en plus ou en moins', () => {
  assert.equal(skullKing.points({ pari: 0, plis: 0, cartes: 4 }), 40);
  assert.equal(skullKing.points({ pari: 0, plis: 0, cartes: 10 }), 100);
  assert.equal(skullKing.points({ pari: 0, plis: 1, cartes: 7 }), -70);
  assert.equal(skullKing.points({ pari: 0, plis: 3, cartes: 7 }), -70, 'le nombre de plis pris ne change rien');
});

test('Skull King : les bonus ne comptent que si le pari est tenu', () => {
  assert.deepEqual(BONUS_SKULL.map((b) => [b.id, b.points, b.max]), [['c14', 10, 3], ['n14', 20, 1], ['sirene', 20, 2], ['pirate', 30, 6], ['skull', 40, 1]]);
  // maquette : Camille, manche 4, pari 2 tenu, un 14 de couleur et un pirate pris par le Skull King : +80, dont 40 de bonus
  assert.equal(skullKing.points({ pari: 2, plis: 2, cartes: 4, bonus: { c14: 1, pirate: 1 } }), 80);
  assert.equal(skullKing.bonus({ c14: 1, pirate: 1 }), 40);
  assert.equal(skullKing.bonus({ c14: 3, n14: 1, sirene: 2, pirate: 2, skull: 1 }), 30 + 20 + 40 + 60 + 40);
  assert.equal(skullKing.bonus({ pirate: 9, inconnu: 4 }), 180, 'un compteur ne dépasse pas son maximum');
  assert.equal(skullKing.points({ pari: 2, plis: 3, cartes: 4, bonus: { skull: 1 } }), -10);
  assert.equal(skullKing.points({ pari: 0, plis: 0, cartes: 4, bonus: { n14: 1 } }), 40, 'sans pli, pas de bonus');
});

test('Skull King : 10 manches, la manche n se joue à n cartes ; le total des plis doit tomber juste', () => {
  assert.deepEqual(skullKing.joueurs, [2, 8]);
  assert.equal(skullKing.nbManches(partie(4, skullKing.depart())), 10);
  assert.equal(skullKing.cartes(0), 1);
  assert.equal(skullKing.cartes(9), 10);
  const p = partie(3, { manches: [{ paris: { p1: 1, p2: 0, p3: 0 }, plis: { p1: 1, p2: 0, p3: 0 }, bonus: {} }, { paris: { p1: 1, p2: 1 }, plis: {}, bonus: {} }] });
  assert.deepEqual(skullKing.etatManche(p.detail.manches[1], ids(3), 2), { paris: 1, plis: 3, pris: 0, ecart: null });
  assert.match(skullKing.blocage(p), /manche 2/);
  p.detail.manches[1] = { paris: { p1: 1, p2: 1, p3: 0 }, plis: { p1: 1, p2: 0, p3: 0 }, bonus: {} };
  assert.deepEqual(skullKing.etatManche(p.detail.manches[1], ids(3), 2), { paris: 0, plis: 0, pris: 1, ecart: -1 });
  assert.match(skullKing.blocage(p), /1 pli.*2/);
  p.detail.manches[1].plis.p3 = 1;
  assert.equal(skullKing.blocage(p), null);
  assert.deepEqual(skullKing.totaux(p), { p1: 40, p2: 0, p3: -10 }); // p1 : 20 + 20 ; p2 : 10 − 10 ; p3 : 10 − 20
});

test('Skull King : totaux manche par manche, manche en cours comprise dès qu’un joueur a son pari et ses plis', () => {
  const p = partie(2, { manches: [
    { paris: { p1: 0, p2: 1 }, plis: { p1: 0, p2: 1 }, bonus: {} },                    // +10, +20
    { paris: { p1: 2, p2: 0 }, plis: { p1: 1, p2: 1 }, bonus: { p1: { skull: 1 } } },  // −10, −20
    { paris: { p1: 1 }, plis: { p1: 1 }, bonus: { p1: { n14: 1 } } },                  // +40, en cours
  ] });
  assert.deepEqual(skullKing.manche(p.detail.manches[1], ids(2), 2).points, { p1: -10, p2: -20 });
  assert.deepEqual(skullKing.manche(p.detail.manches[2], ids(2), 3), { points: { p1: 40 }, tenus: { p1: true }, complet: false });
  assert.deepEqual(skullKing.totaux(p), { p1: 40, p2: 0 });
  assert.match(skullKing.blocage(p), /manche 3/);
});

test('Skull King : la partie se termine après la dixième manche ; le plus grand total gagne, égalité partagée', () => {
  const manches = Array.from({ length: 10 }, (_, m) => ({ paris: { p1: m + 1, p2: 0, p3: 0 }, plis: { p1: m + 1, p2: 0, p3: 0 }, bonus: {} }));
  const p = partie(3, { manches });
  assert.equal(skullKing.finie(p), true);
  assert.equal(skullKing.finie(partie(3, { manches: manches.slice(0, 9) })), false);
  const r = skullKing.resultat(p);
  assert.deepEqual(r.scores, { p1: 20 * 55, p2: 10 * 55, p3: 10 * 55 });
  assert.deepEqual(r.rangs, { p1: 1, p2: 2, p3: 2 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  // une manche vide en trop (on a validé puis quitté) ne compte pas ; une partie sans manche ne se termine pas
  assert.equal(skullKing.jouees(partie(3, { manches: [...manches.slice(0, 3), { paris: {}, plis: {}, bonus: {} }] })).length, 3);
  assert.match(skullKing.blocage(partie(3, skullKing.depart())), /Aucune manche/);
  assert.throws(() => skullKing.resultat(partie(3, skullKing.depart())), { code: 'scores-manquants' });
});

// --- Wizard (paris libres : décision de Yanis) ---

test('Wizard : 20 points et 10 par pli pour un pari tenu, 10 de moins par pli d’écart', () => {
  assert.equal(wizard.points({ pari: 0, plis: 0 }), 20);
  assert.equal(wizard.points({ pari: 2, plis: 2 }), 40);
  assert.equal(wizard.points({ pari: 1, plis: 3 }), -20);
  assert.equal(wizard.points({ pari: 2, plis: 0 }), -20);
});

test('Wizard : 60 cartes à partager, donc 20 manches à 3, 15 à 4, 12 à 5, 10 à 6', () => {
  assert.deepEqual(wizard.joueurs, [3, 6]);
  assert.deepEqual([3, 4, 5, 6].map((n) => wizard.nbManches(partie(n, wizard.depart()))), [20, 15, 12, 10]);
});

test('Wizard : une feuille de cinq manches à quatre joueurs', () => {
  const lignes = [ // [pari, plis] de chaque joueur ; la feuille de la maquette, à un pli près pour que chaque manche tombe juste
    [[0, 0], [1, 1], [0, 0], [0, 0]], // +20 +30 +20 +20
    [[1, 1], [0, 0], [1, 0], [1, 1]], // +30 +20 −10 +30
    [[1, 2], [1, 1], [0, 0], [1, 0]], // −10 +30 +20 −10
    [[2, 2], [1, 0], [0, 0], [2, 2]], // +40 −10 +20 +40
    [[1, 1], [2, 3], [1, 1], [1, 0]], // +30 −10 +30 −10
  ];
  const manches = lignes.map((l) => ({ paris: Object.fromEntries(l.map((c, i) => [`p${i + 1}`, c[0]])), plis: Object.fromEntries(l.map((c, i) => [`p${i + 1}`, c[1]])) }));
  const p = partie(4, { manches: [...manches, { paris: { p1: 2, p2: 1 }, plis: {} }] });
  assert.deepEqual(wizard.manche(manches[2], ids(4), 3).points, { p1: -10, p2: 30, p3: 20, p4: -10 });
  assert.deepEqual(wizard.totaux(p), { p1: 110, p2: 60, p3: 80, p4: 70 });
  assert.deepEqual(wizard.etatManche(p.detail.manches[5], ids(4), 6), { paris: 2, plis: 4, pris: 0, ecart: null });
  assert.equal(wizard.annonces(p.detail.manches[5], ids(4)), 3, 'paris : 3 pour 6 plis');
  assert.match(wizard.blocage(p), /manche 6/);
  const r = wizard.resultat(partie(4, { manches }));
  assert.deepEqual(r.scores, { p1: 110, p2: 60, p3: 80, p4: 70 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.deepEqual(r.rangs, { p1: 1, p3: 2, p4: 3, p2: 4 });
});

test('Wizard : le total des plis d’une manche est le nombre de cartes ; les paris sont libres', () => {
  const p = partie(3, { manches: [{ paris: { p1: 1, p2: 1, p3: 1 }, plis: { p1: 1, p2: 1, p3: 0 } }] });
  assert.match(wizard.blocage(p), /2 plis.*1/);
  p.detail.manches[0].plis = { p1: 1, p2: 0, p3: 0 };
  assert.equal(wizard.blocage(p), null, 'trois paris de 1 pour un seul pli : permis');
  assert.equal(wizard.finie(p), false);
});

// --- Le Renard des Bois ---

test('Le Renard des Bois : points selon les plis gagnés', () => {
  assert.equal(PLIS_RENARD, 13);
  const attendu = [6, 6, 6, 6, 1, 2, 3, 6, 6, 6, 0, 0, 0, 0];
  assert.deepEqual(attendu.map((_, n) => renard.pointsPlis(n).points), attendu);
  assert.deepEqual([0, 3, 4, 6, 7, 9, 10, 13].map((n) => renard.pointsPlis(n).palier), ['humilite', 'humilite', 'defaite', 'defaite', 'victoire', 'victoire', 'cupidite', 'cupidite']);
});

test('Le Renard des Bois : une manche partage 13 plis, et chaque 7 ramassé vaut un point', () => {
  assert.deepEqual(SEPT, ['cloche', 'cle', 'lune']);
  // maquette, manche 1 : Camille 9 plis et un 7 (+7), Yanis 4 plis et un 7 (+2)
  assert.deepEqual(renard.manche({ plis: 9, sept: { cloche: 'p1', cle: 'p2', lune: null } }, ids(2)), {
    plis: { p1: 9, p2: 4 }, sept: { p1: 1, p2: 1 }, points: { p1: 7, p2: 2 }, complet: true });
  // manche 2 : 5 plis (+2) ; 8 plis et deux 7 (+8)
  assert.deepEqual(renard.manche({ plis: 5, sept: { cloche: 'p2', cle: null, lune: 'p2' } }, ids(2)).points, { p1: 2, p2: 8 });
  assert.equal(renard.manche({ plis: null, sept: {} }, ids(2)).complet, false);
  assert.deepEqual(renard.manche({ plis: null, sept: {} }, ids(2)).points, {});
});

test('Le Renard des Bois : partie en 21 points par défaut, 16 ou 35 au choix', () => {
  assert.deepEqual(renard.joueurs, [2, 2]);
  assert.equal(renard.depart().seuil, 21);
  assert.equal(renard.depart({ seuil: 35 }).seuil, 35);
  assert.equal(renard.depart({ seuil: 12 }).seuil, 21, 'un seuil inconnu est refusé');
  assert.deepEqual(renard.options[0].choix.map((c) => c.valeur), [16, 21, 35]);
  assert.deepEqual(renard.optionsDe({ seuil: 16, manches: [] }), { seuil: 16 });
  const p = partie(2, { seuil: 21, manches: [
    { plis: 9, sept: { cloche: 'p1', cle: 'p2', lune: null } },
    { plis: 5, sept: { cloche: 'p2', cle: null, lune: 'p2' } },
    { plis: 8, sept: { cloche: 'p1', cle: 'p2', lune: null } },
  ] });
  assert.deepEqual(renard.totaux(p), { p1: 16, p2: 13 });
  assert.equal(renard.seuilAtteint(p), false);
  assert.equal(renard.blocage(p), null);
  p.detail.manches.push({ plis: 7, sept: { cloche: null, cle: null, lune: null } });
  assert.deepEqual(renard.totaux(p), { p1: 22, p2: 16 });
  assert.equal(renard.seuilAtteint(p), true);
  assert.deepEqual(renard.resultat(p), { scores: { p1: 22, p2: 16 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] });
  p.detail.manches.push({ plis: null, sept: {} });
  assert.equal(renard.jouees(p).length, 4, 'la manche vide en cours ne compte pas');
  assert.equal(renard.blocage(p), null);
  assert.match(renard.blocage(partie(2, renard.depart())), /Aucune manche/);
});

test('Le Renard des Bois : à égalité, gagne qui a marqué le plus à la dernière manche ; sinon victoire partagée', () => {
  const egal = partie(2, { seuil: 16, manches: [
    { plis: 3, sept: { cloche: 'p1', cle: 'p1', lune: 'p1' } },  // 9 et 0
    { plis: 10, sept: { cloche: 'p2', cle: 'p2', lune: 'p2' } }, // 0 et 9
    { plis: 3, sept: { cloche: 'p2', cle: null, lune: null } },  // 6 et 1
    { plis: 4, sept: { cloche: null, cle: null, lune: null } },  // 1 et 6
  ] });
  assert.deepEqual(renard.totaux(egal), { p1: 16, p2: 16 });
  assert.deepEqual(renard.resultat(egal), { scores: { p1: 16, p2: 16 }, rangs: { p1: 2, p2: 1 }, vainqueurs: ['p2'] });
  const partage = partie(2, { seuil: 21, manches: [
    { plis: 2, sept: {} },                                       // 6 et 0
    { plis: 11, sept: {} },                                      // 0 et 6
    { plis: 3, sept: { cloche: 'p2', cle: 'p2', lune: 'p2' } },  // 6 et 3
    { plis: 10, sept: { cloche: 'p1', cle: 'p1', lune: 'p1' } }, // 3 et 6
    { plis: 7, sept: { cloche: 'p2', cle: 'p2', lune: 'p2' } },  // 6 et 6 (6 plis : 3, plus trois 7)
  ] });
  assert.deepEqual(renard.resultat(partage), { scores: { p1: 21, p2: 21 }, rangs: { p1: 1, p2: 1 }, vainqueurs: ['p1', 'p2'] });
});

// --- Cat in the Box ---

test('Cat in the Box : paris permis selon la tablée, une manche par joueur', () => {
  assert.deepEqual(catInTheBox.joueurs, [2, 5]);
  assert.deepEqual(catInTheBox.parisPermis(2), [], 'à deux, on ne parie pas');
  assert.deepEqual(catInTheBox.parisPermis(3), [1, 3, 4]);
  assert.deepEqual(catInTheBox.parisPermis(4), [1, 2, 3]);
  assert.deepEqual(catInTheBox.parisPermis(5), [1, 2, 3]);
  assert.deepEqual([2, 3, 4, 5].map((n) => catInTheBox.nbManches(partie(n, catInTheBox.depart()))), [2, 3, 4, 5]);
});

test('Cat in the Box : un point par pli, le plus grand groupe en bonus si le pari est tenu, le paradoxe retourne les plis', () => {
  // maquette, manche 2 : Camille tient son pari de 2 avec un groupe de 4 (+6) ; Hugo provoque le paradoxe avec 2 plis (−2) ;
  // Inès manque son pari (+1) ; Yanis tient le sien, groupe pas encore saisi
  const manche = { paris: { p1: 2, p2: 1, p3: 3, p4: 1 }, plis: { p1: 2, p2: 2, p3: 1, p4: 1 }, groupes: { p1: 4 }, paradoxe: 'p2' };
  const calcul = catInTheBox.manche(manche, ids(4));
  assert.deepEqual(calcul.points, { p1: 6, p2: -2, p3: 1, p4: 1 });
  assert.deepEqual(calcul.etats, { p1: 'tenu', p2: 'paradoxe', p3: 'manque', p4: 'tenu' });
  assert.deepEqual(calcul.attendus, ['p4'], 'il manque le groupe de Yanis');
  assert.equal(calcul.complet, false);
  manche.groupes.p4 = 3;
  assert.deepEqual(catInTheBox.manche(manche, ids(4)).points, { p1: 6, p2: -2, p3: 1, p4: 4 });
  assert.equal(catInTheBox.manche(manche, ids(4)).complet, true);
  // le joueur du paradoxe perd son bonus même si son pari est tenu ; un groupe saisi pour rien est ignoré
  const autre = { paris: { p1: 1, p2: 3, p3: 4 }, plis: { p1: 1, p2: 3, p3: 2 }, groupes: { p1: 5, p2: 6, p3: 4 }, paradoxe: 'p2' };
  assert.deepEqual(catInTheBox.manche(autre, ids(3)).points, { p1: 6, p2: -3, p3: 2 });
});

test('Cat in the Box : blocages d’une manche', () => {
  const p = partie(3, { manches: [{ paris: { p1: 1, p2: 3 }, plis: {}, groupes: {}, paradoxe: null }] });
  assert.match(catInTheBox.blocage(p), /pari.*manche 1/);
  p.detail.manches[0].paris.p3 = 2;
  assert.match(catInTheBox.blocage(p), /pari de 2 n’existe pas/);
  p.detail.manches[0].paris.p3 = 4;
  assert.match(catInTheBox.blocage(p), /manque 3 nombres de plis/);
  p.detail.manches[0].plis = { p1: 1, p2: 4, p3: 3 };
  assert.match(catInTheBox.blocage(p), /groupe/);
  p.detail.manches[0].groupes.p1 = 2;
  assert.equal(catInTheBox.blocage(p), null);
  p.detail.manches[0].plis = { p1: 1, p2: 6, p3: 4 };
  p.detail.manches[0].groupes.p3 = 2;
  assert.match(catInTheBox.blocage(p), /11 plis.*9/);
});

test('Cat in the Box à deux : pas de pari, le bonus va à qui gagne 4 plis ou moins', () => {
  const manche = { paris: {}, plis: { p1: 3, p2: 5 }, groupes: { p1: 4, p2: 6 }, paradoxe: null };
  assert.deepEqual(catInTheBox.manche(manche, ids(2)).points, { p1: 7, p2: 5 });
  assert.deepEqual(catInTheBox.manche(manche, ids(2)).etats, { p1: 'tenu', p2: 'manque' });
  assert.equal(catInTheBox.blocage(partie(2, { manches: [manche] })), null);
  assert.match(catInTheBox.blocage(partie(2, { manches: [{ paris: {}, plis: { p1: 4, p2: 4 }, groupes: { p1: 4 }, paradoxe: null }] })), /groupe/);
});

test('Cat in the Box : fin après une manche par joueur ; à égalité, la dernière manche départage', () => {
  const m = (plis, groupes, paris = { p1: 1, p2: 1, p3: 1 }) => ({ paris, plis, groupes, paradoxe: null });
  const p = partie(3, { manches: [m({ p1: 1, p2: 3, p3: 4 }, { p1: 5 }), m({ p1: 3, p2: 1, p3: 4 }, { p2: 3 }), m({ p1: 2, p2: 4, p3: 1 }, { p3: 4 })] });
  assert.equal(catInTheBox.finie(p), true);
  assert.deepEqual(catInTheBox.totaux(p), { p1: 11, p2: 11, p3: 13 });
  assert.deepEqual(catInTheBox.resultat(p), { scores: { p1: 11, p2: 11, p3: 13 }, rangs: { p3: 1, p2: 2, p1: 3 }, vainqueurs: ['p3'] });
  // égalité en tête : p1 et p2 à 14, p2 a marqué le plus à la dernière manche
  p.detail.manches[2] = m({ p1: 2, p2: 4, p3: 1 }, {}, { p1: 3, p2: 1, p3: 4 });
  p.detail.manches[0].groupes.p1 = 8;
  p.detail.manches[1].groupes.p2 = 4;
  assert.deepEqual(catInTheBox.totaux(p), { p1: 14, p2: 12, p3: 9 });
  p.detail.manches[1].groupes.p2 = 6;
  assert.deepEqual(catInTheBox.totaux(p), { p1: 14, p2: 14, p3: 9 });
  assert.deepEqual(catInTheBox.resultat(p), { scores: { p1: 14, p2: 14, p3: 9 }, rangs: { p2: 1, p1: 2, p3: 3 }, vainqueurs: ['p2'] });
  // même score à la dernière manche aussi : victoire partagée
  p.detail.manches[2].plis = { p1: 3, p2: 3, p3: 1 };
  p.detail.manches[2].paris = { p1: 1, p2: 1, p3: 4 };
  p.detail.manches[0].groupes.p1 = 7;
  p.detail.manches[1].groupes.p2 = 7;
  assert.deepEqual(catInTheBox.resultat(p), { scores: { p1: 14, p2: 14, p3: 9 }, rangs: { p1: 1, p2: 1, p3: 3 }, vainqueurs: ['p1', 'p2'] });
  assert.equal(catInTheBox.finie(partie(3, { manches: p.detail.manches.slice(0, 2) })), false);
});

// --- Branchement sur le socle ---

test('les quatre jeux du lot A ont leur module, leurs bornes de joueurs et leur rappel rédigé', () => {
  for (const [id, module] of [['skull-king', skullKing], ['wizard', wizard], ['le-renard-des-bois', renard], ['cat-in-the-box', catInTheBox]]) {
    assert.equal(module.id, id);
    assert.equal(moduleDuJeu({ id }), module);
    assert.equal(moduleDe({ module: id }), module);
    assert.equal(departDuJeu({ id }, 3).module, module);
    const rappel = rappelDuJeu({ id, nom: module.nom });
    assert.equal(rappel.verifie, true);
    assert.ok(rappel.lignes.length >= 3, id);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `${id} : tiret long dans le rappel`);
  }
  assert.match(refusTablee({ id: 'le-renard-des-bois', nom: 'Le Renard des Bois' }, table(3)), /2 joueurs/);
  assert.match(refusTablee({ id: 'wizard', nom: 'Wizard' }, table(2)), /de 3 à 6/);
  assert.equal(refusTablee({ id: 'cat-in-the-box', nom: 'Cat in the Box' }, table(5)), null);
});

test('options de lancement : seul Le Renard des Bois en propose, et le détail de départ les suit', () => {
  assert.deepEqual(optionsDuJeu({ id: 'skyjo' }), []);
  assert.deepEqual(optionsDuJeu({ id: 'azul' }), []);
  const options = optionsDuJeu({ id: 'le-renard-des-bois' });
  assert.equal(options.length, 1);
  assert.equal(options[0].id, 'seuil');
  assert.equal(options[0].defaut, 21);
  assert.equal(departDuJeu({ id: 'le-renard-des-bois' }, 2).detail.seuil, 21);
  assert.equal(departDuJeu({ id: 'le-renard-des-bois' }, 2, { seuil: 16 }).detail.seuil, 16);
  assert.deepEqual(departDuJeu({ id: 'skull-king' }, 4, { seuil: 16 }).detail, skullKing.depart());
});

// --- Lisibilité des couleurs propres aux quatre écrans (hors palette du thème) : calculée, pas jugée à l'œil ---

test('lot A : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { THEMES } = await import('../js/jeux/themes.js');
  const sk = THEMES['skull-king'];
  const cat = THEMES['cat-in-the-box'];
  const paires = [
    ['#1A1407', sk.or, 'Skull King : chiffre sur un doublon'],
    ['#1A1407', sk.texte, 'Skull King : chiffre sur une carte'],
    ['#7FDDB0', sk.surface, 'Skull King : points gagnés sur le rang choisi'],
    ['#FFFFFF', '#C8352B', 'Skull King : compteur d’un bonus'],
    ['#F2B632', '#0B0D12', 'Skull King : 14 noir'],
    [THEMES.wizard.fond, THEMES.wizard.texte, 'Wizard : plis sur une carte'],
    [THEMES.wizard.or, '#241C55', 'Wizard : pari sur la manche en cours'],
    [THEMES.wizard.alerte, '#241C55', 'Wizard : points perdus sur la manche en cours'],
    ['#1C1206', THEMES['le-renard-des-bois'].accent, 'Renard : points de la manche'],
    [THEMES['le-renard-des-bois'].fond, THEMES['le-renard-des-bois'].texte, 'Renard : le 7 sur sa carte'],
    [cat.texte, '#F6D9D2', 'Cat in the Box : rang du paradoxe'],
    [cat.alerte, '#F6D9D2', 'Cat in the Box : « Paradoxe » sur son rang'],
    [cat.second, '#F6D9D2', 'Cat in the Box : texte second sur le rang du paradoxe'],
    ['#FFFFFF', '#C0362E', 'Cat in the Box : puce du paradoxe'],
    [cat.surface, cat.texte, 'Cat in the Box : pari choisi'],
  ];
  for (const [encre, fond, quoi] of paires) assert.ok(contraste(encre, fond) >= 4.5, `${quoi} : ${contraste(encre, fond).toFixed(2)}`);
});
