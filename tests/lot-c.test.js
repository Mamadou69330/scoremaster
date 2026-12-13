// Lot C de l'étape 7, les petits jeux de cartes : Non Merci !, Coloretto, SCOUT, Phase 10, Les Cités Perdues.
// Les cas viennent des règles vérifiées (voir le journal de bord) et des maquettes acceptées par Yanis le 11 décembre 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nonMerci, CARTES_NM } from '../js/jeux/non-merci.js';
import { coloretto, COULEURS_COLORETTO, BAREMES_COLORETTO } from '../js/jeux/coloretto.js';
import { scout } from '../js/jeux/scout.js';
import { phase10, PHASES_10, CARTES_PHASE10 } from '../js/jeux/phase-10.js';
import { citesPerdues, EXPEDITIONS } from '../js/jeux/les-cites-perdues.js';
import { moduleDuJeu, moduleDe, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const ids = (n) => table(n).map((p) => p.id);

// --- Non Merci ! ---

// La maquette : Camille 60, Hugo 56, Inès 39, Yanis 49 ; 21 cartes placées sur 24, 44 jetons.
const maquetteNM = () => ({
  cartes: { p1: [12, 13, 14, 27, 30, 31], p2: [5, 6, 20, 21, 22, 35], p3: [8, 16, 17, 33], p4: [10, 23, 24, 25, 29] },
  jetons: { p1: 9, p2: 4, p3: 18, p4: 13 },
});

test('Non Merci ! : 33 cartes de 3 à 35, 24 en jeu, jetons selon la tablée', () => {
  assert.deepEqual(CARTES_NM, { min: 3, max: 35, enJeu: 24 });
  assert.deepEqual([3, 4, 5, 6, 7].map((n) => nonMerci.jetonsDepart(n)), [11, 11, 11, 9, 7]);
  assert.deepEqual(nonMerci.joueurs, [3, 7]);
});

test('Non Merci ! : une suite ne compte que pour sa plus petite carte', () => {
  assert.deepEqual(nonMerci.suites([25, 10, 24, 29, 23]), [[10], [23, 24, 25], [29]]);
  assert.equal(nonMerci.points([10, 23, 24, 25, 29]), 62);
  assert.equal(nonMerci.points([33, 34]), 33, 'une suite commence à deux cartes');
  assert.equal(nonMerci.points([3, 5, 7]), 15, 'des cartes isolées comptent toutes');
  assert.equal(nonMerci.points([]), 0);
});

test('Non Merci ! : total = cartes, moins un point par jeton ; le plus petit total gagne', () => {
  const p = partie(4, maquetteNM());
  assert.deepEqual(nonMerci.totaux(p), { p1: 60, p2: 56, p3: 39, p4: 49 });
  assert.equal(nonMerci.placees(p), 21);
  assert.match(nonMerci.blocage(p), /manque 3 cartes/);
  p.detail.cartes.p4.push(3, 7, 34);
  assert.equal(nonMerci.blocage(p), null);
  const r = nonMerci.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p3']);
  assert.deepEqual(r.rangs, { p3: 1, p2: 2, p1: 3, p4: 4 });
  assert.equal(r.scores.p4, 49 + 3 + 7 + 34);
});

test('Non Merci ! : une carte n’est qu’à un joueur ; la toucher de nouveau la rend', () => {
  const d = maquetteNM();
  nonMerci.donner(d, 'p1', 10);
  assert.ok(d.cartes.p1.includes(10) && !d.cartes.p4.includes(10), 'la carte change de main');
  assert.equal(nonMerci.proprietaires(d)[10], 'p1');
  nonMerci.donner(d, 'p1', 10);
  assert.equal(nonMerci.proprietaires(d)[10], undefined, 'un second toucher la libère');
  nonMerci.donner(d, 'p2', 99);
  assert.ok(!d.cartes.p2.includes(99), 'une carte hors du jeu est ignorée');
});

test('Non Merci ! : blocages (cartes, jetons à saisir, total des jetons)', () => {
  const p = partie(4, maquetteNM());
  p.detail.cartes.p4.push(3, 7, 34);
  delete p.detail.jetons.p2;
  assert.match(nonMerci.blocage(p), /jetons d’un joueur/);
  p.detail.jetons.p2 = 5;
  assert.match(nonMerci.blocage(p), /45 comptés pour 44/);
  p.detail.jetons.p2 = 4;
  p.detail.cartes.p1.push(4);
  assert.match(nonMerci.blocage(p), /25 cartes placées/);
  assert.throws(() => nonMerci.resultat(p));
  assert.match(nonMerci.blocage(partie(3, nonMerci.depart())), /manque 24 cartes/);
});

test('Non Merci ! : égalité = victoire partagée', () => {
  const d = { cartes: { p1: [3, 4, 5, 6, 7, 8, 9, 10], p2: [20, 21, 22, 23, 24, 25, 26, 27], p3: [12, 14, 16, 18, 30, 31, 32, 33] }, jetons: { p1: 0, p2: 17, p3: 16 } };
  const r = nonMerci.resultat(partie(3, d));
  assert.deepEqual(r.scores, { p1: 3, p2: 3, p3: 74 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
});

// --- Coloretto ---

test('Coloretto : deux barèmes, 6 cartes et plus comptent comme 6', () => {
  assert.deepEqual(BAREMES_COLORETTO.classique, [0, 1, 3, 6, 10, 15, 21]);
  assert.deepEqual(BAREMES_COLORETTO.gris, [0, 1, 4, 8, 7, 6, 5]);
  assert.equal(COULEURS_COLORETTO.length, 7);
  assert.equal(coloretto.points(8, 'classique'), 21);
  assert.equal(coloretto.points(9, 'gris'), 5);
  assert.equal(coloretto.points(0, 'classique'), 0);
});

test('Coloretto : trois meilleures couleurs en plus, les autres en moins, jokers placés au mieux (maquette)', () => {
  const main = { orange: 5, bleu: 1, marron: 0, jaune: 3, gris: 2, vert: 4, rose: 1, jokers: 2, plus2: 2 };
  const d = coloretto.decompte(main, 'classique');
  assert.equal(d.total, 41);
  assert.equal(d.plus, 42);
  assert.equal(d.moins, 5);
  assert.equal(d.plus2, 4);
  assert.deepEqual(d.jokers, ['orange', 'vert']);
  assert.deepEqual(d.positives.sort(), ['jaune', 'orange', 'vert']);
  assert.deepEqual(d.couleurs.orange, { cartes: 5, jokers: 1, points: 21, positif: true });
  assert.deepEqual(d.couleurs.gris, { cartes: 2, jokers: 0, points: 3, positif: false });
  assert.deepEqual(d.couleurs.marron, { cartes: 0, jokers: 0, points: 0, positif: false });
});

test('Coloretto : sans joker, sans carte, avec moins de trois couleurs', () => {
  assert.equal(coloretto.decompte({ orange: 6, bleu: 6, vert: 6 }, 'classique').total, 63);
  assert.equal(coloretto.decompte({}, 'classique').total, 0);
  assert.equal(coloretto.decompte({ plus2: 3 }, 'classique').total, 6);
  assert.equal(coloretto.decompte({ orange: 2, bleu: 2, vert: 2, rose: 2 }, 'classique').total, 6, '3 + 3 + 3 - 3');
  // un joker seul devient une carte d'une couleur au choix
  assert.equal(coloretto.decompte({ jokers: 1 }, 'classique').total, 1);
});

test('Coloretto, face grise : le sommet est à 3 cartes, les jokers vont là où ils rapportent', () => {
  // 3 cartes valent 8 ; une 4e en ferait 7 : le joker va sur la couleur à 2 cartes (4 -> 8)
  const d = coloretto.decompte({ orange: 3, bleu: 2, vert: 1, jokers: 1 }, 'gris');
  assert.deepEqual(d.jokers, ['bleu']);
  assert.equal(d.total, 8 + 8 + 1);
  assert.equal(coloretto.decompte({ orange: 6, bleu: 3, vert: 3, rose: 3, gris: 1 }, 'gris').total, 8 + 8 + 8 - 5 - 1);
});

test('Coloretto : le barème se choisit au lancement et se retrouve pour rejouer', () => {
  assert.deepEqual(optionsDuJeu({ id: 'coloretto' }).map((o) => [o.id, o.defaut, o.choix.map((c) => c.valeur)]), [['bareme', 'classique', ['classique', 'gris']]]);
  assert.equal(coloretto.depart().bareme, 'classique');
  assert.equal(coloretto.depart({ bareme: 'gris' }).bareme, 'gris');
  assert.equal(coloretto.depart({ bareme: 'autre' }).bareme, 'classique');
  assert.deepEqual(optionsDe({ module: 'coloretto', detail: { bareme: 'gris', cartes: {} } }), { bareme: 'gris' });
});

test('Coloretto : totaux, blocages et résultat', () => {
  const d = coloretto.depart();
  d.cartes.p1 = { orange: 5, bleu: 1, jaune: 3, gris: 2, vert: 4, rose: 1, jokers: 2, plus2: 2 };
  const p = partie(3, d);
  assert.match(coloretto.blocage(p), /cartes de 2 joueurs/);
  d.cartes.p2 = { orange: 5, marron: 4, rose: 2 };
  d.cartes.p3 = { bleu: 6 };
  assert.match(coloretto.blocage(p), /Orange : 10 cartes/);
  d.cartes.p2.orange = 4;
  assert.equal(coloretto.blocage(p), null);
  d.cartes.p3.jokers = 2;
  assert.match(coloretto.blocage(p), /4 jokers/);
  d.cartes.p3.jokers = 1;
  d.cartes.p3.plus2 = 9;
  assert.match(coloretto.blocage(p), /11 cartes « \+2 »/);
  d.cartes.p3.plus2 = 0;
  assert.deepEqual(coloretto.totaux(p), { p1: 41, p2: 10 + 10 + 3, p3: 21 + 1 }, 'le joker de p3 devient une carte d’une autre couleur : 1 point');
  const r = coloretto.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 2, p3: 3 });
  assert.equal(coloretto.saisi(d, 'p3'), true);
  assert.equal(coloretto.saisi(coloretto.depart(), 'p1'), false);
});

// --- SCOUT ---

test('SCOUT : une manche par joueur ; +1 par carte gagnée et par jeton, -1 par carte en main, sauf pour qui a clos', () => {
  assert.deepEqual(scout.joueurs, [2, 5]);
  assert.deepEqual([2, 3, 4, 5].map((n) => scout.nbManches(partie(n, scout.depart()))), [2, 3, 4, 5]);
  assert.deepEqual([2, 3, 4, 5].map((n) => scout.cartesEnJeu(n)), [22, 36, 44, 45]);
  // maquette, manche 2 : Camille a clos
  const manche = { gagnees: { p1: 6, p2: 4, p3: 2, p4: 5 }, jetons: { p1: 2, p2: 1, p3: 3, p4: 0 }, main: { p1: 0, p2: 3, p3: 5 }, clos: 'p1' };
  const c = scout.manche(manche, ids(4));
  assert.deepEqual(c.points, { p1: 8, p2: 2, p3: 0 });
  assert.equal(c.complet, false);
  manche.main.p4 = 2;
  assert.deepEqual(scout.manche(manche, ids(4)).points, { p1: 8, p2: 2, p3: 0, p4: 3 });
  // celui que personne n'a pu battre garde des cartes : elles ne comptent pas
  assert.equal(scout.manche({ gagnees: { p1: 3 }, jetons: { p1: 1 }, main: { p1: 4 }, clos: 'p1' }, ['p1']).points.p1, 4);
  assert.equal(scout.manche({ gagnees: { p1: 3 }, jetons: { p1: 1 }, main: { p1: 4 }, clos: null }, ['p1']).points.p1, 0);
});

test('SCOUT : blocages d’une manche', () => {
  const m = scout.nouvelleManche();
  assert.match(scout.blocageManche(m, ids(3), 0), /manque 9 nombres/);
  Object.assign(m, { gagnees: { p1: 5, p2: 4, p3: 2 }, jetons: { p1: 1, p2: 0, p3: 2 }, main: { p1: 0, p2: 6, p3: 3 } });
  assert.match(scout.blocageManche(m, ids(3), 0), /qui a clos/);
  m.clos = 'p1';
  assert.equal(scout.blocageManche(m, ids(3), 0), null);
  m.gagnees.p2 = 30;
  assert.match(scout.blocageManche(m, ids(3), 1), /Manche 2 : 46 cartes comptées, 36 en jeu/);
  // à deux : trois jetons chacun, ceux qu'on n'a pas dépensés valent un point
  const duo = { gagnees: { p1: 7, p2: 3 }, jetons: { p1: 4, p2: 1 }, main: { p1: 0, p2: 5 }, clos: 'p1' };
  assert.match(scout.blocageManche(duo, ids(2), 0), /3 jetons au plus/);
  duo.jetons.p1 = 2;
  assert.equal(scout.blocageManche(duo, ids(2), 0), null);
  assert.deepEqual(scout.manche(duo, ids(2)).points, { p1: 9, p2: -1 });
});

test('SCOUT : totaux, fin après la dernière manche, égalité partagée', () => {
  const m = (g, j, c, clos) => ({ gagnees: { p1: g[0], p2: g[1], p3: g[2] }, jetons: { p1: j[0], p2: j[1], p3: j[2] }, main: { p1: c[0], p2: c[1], p3: c[2] }, clos });
  const p = partie(3, { manches: [m([5, 3, 2], [1, 2, 0], [0, 4, 6], 'p1'), m([2, 6, 4], [0, 1, 2], [5, 0, 3], 'p2'), scout.nouvelleManche()] });
  assert.deepEqual(scout.totaux(p), { p1: 6 - 3, p2: 1 + 7, p3: -4 + 3 });
  assert.equal(scout.jouees(p).length, 2);
  assert.equal(scout.finie(p), false);
  assert.equal(scout.blocage(p), null);
  p.detail.manches[2] = m([4, 4, 3], [5, 0, 0], [0, 4, 2], 'p1');
  assert.equal(scout.finie(p), true);
  const r = scout.resultat(p);
  assert.deepEqual(r.scores, { p1: 12, p2: 8, p3: 0 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  p.detail.manches[2].jetons.p1 = 1;
  assert.deepEqual(scout.resultat(p).vainqueurs, ['p1', 'p2']);
  assert.match(scout.blocage(partie(3, scout.depart())), /Aucune manche/);
});

// --- Phase 10 ---

test('Phase 10 : les dix phases et le barème des cartes restées en main', () => {
  assert.equal(PHASES_10.length, 10);
  assert.equal(PHASES_10[0], '2 séries de 3');
  assert.equal(PHASES_10[7], '7 cartes de la même couleur');
  assert.equal(PHASES_10[9], '1 série de 5 + 1 série de 3');
  assert.deepEqual(CARTES_PHASE10.map((c) => [c.id, c.points]), [['petites', 5], ['grandes', 10], ['passer', 15], ['joker', 25]]);
  assert.equal(phase10.pointsMain({ petites: 2, joker: 1 }), 35);
  assert.equal(phase10.pointsMain({ petites: 1, grandes: 2, passer: 1, joker: 1 }), 65);
  assert.equal(phase10.pointsMain({}), 0);
  assert.equal(phase10.nbCartes({ petites: 2, joker: 1 }), 3);
  assert.deepEqual(phase10.joueurs, [2, 6]);
});

const mancheP10 = (reussies, mains) => ({
  reussies: Object.fromEntries(reussies.map((id) => [id, true])),
  mains: Object.fromEntries(Object.entries(mains).map(([id, points]) => [id, { petites: points / 5 }])),
});

test('Phase 10 : qui réussit sa phase passe à la suivante, les autres la refont', () => {
  const p = partie(3, { manches: [mancheP10(['p1', 'p2'], { p2: 15, p3: 40 }), mancheP10(['p1'], { p2: 10, p3: 25 }), mancheP10(['p2', 'p3'], { p1: 30, p2: 5 }), phase10.nouvelleManche()] });
  assert.deepEqual(phase10.phases(p, 0), { p1: 1, p2: 1, p3: 1 });
  assert.deepEqual(phase10.phases(p, 1), { p1: 2, p2: 2, p3: 1 });
  assert.deepEqual(phase10.phases(p, 3), { p1: 3, p2: 3, p3: 2 });
  assert.deepEqual(phase10.phases(p), { p1: 3, p2: 3, p3: 2 }, 'par défaut : la manche en cours');
  assert.deepEqual(phase10.totaux(p), { p1: 30, p2: 30, p3: 65 });
  assert.equal(phase10.jouees(p).length, 3);
  assert.equal(phase10.finie(p), false);
});

test('Phase 10 : blocages d’une manche (un seul joueur vide sa main, et sa phase est réussie)', () => {
  const i = ids(3);
  assert.match(phase10.blocageManche(mancheP10([], { p1: 5, p2: 10, p3: 15 }), i, 0), /personne n’a la main vide/);
  assert.match(phase10.blocageManche(mancheP10(['p1'], { p3: 15 }), i, 1), /Manche 2 : il manque les cartes d’un joueur/);
  assert.match(phase10.blocageManche(mancheP10([], { p2: 10, p3: 15 }), i, 0), /a forcément réussi sa phase/);
  assert.equal(phase10.blocageManche(mancheP10(['p1'], { p2: 10, p3: 15 }), i, 0), null);
  assert.equal(phase10.videDe(mancheP10(['p1'], { p2: 10, p3: 15 }), i), 'p1');
  assert.equal(phase10.videDe(mancheP10([], { p3: 15 }), i), null);
});

test('Phase 10 : la partie finit quand un joueur réussit la phase 10 ; à plusieurs, le moins de points gagne', () => {
  const manches = [];
  // neuf manches où p1 et p2 réussissent tout, p3 une fois sur deux
  for (let m = 0; m < 9; m += 1) manches.push(mancheP10(m % 2 ? ['p1', 'p2'] : ['p1', 'p2', 'p3'], m % 2 ? { p2: 10, p3: 30 } : { p1: 5, p3: 20 }));
  const p = partie(3, { manches: [...manches, phase10.nouvelleManche()] });
  assert.deepEqual(phase10.phases(p), { p1: 10, p2: 10, p3: 6 });
  assert.equal(phase10.finie(p), false);
  p.detail.manches[9] = mancheP10(['p1', 'p2'], { p2: 5, p3: 50 });
  assert.equal(phase10.finie(p), true);
  assert.deepEqual(phase10.totaux(p), { p1: 25, p2: 45, p3: 270 });
  let r = phase10.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 2, p3: 3 });
  assert.deepEqual(r.scores, { p1: 25, p2: 45, p3: 270 });
  // même total : victoire partagée (choix accepté par Yanis, plutôt que de rejouer la phase)
  p.detail.manches[9] = mancheP10(['p1', 'p2'], { p1: 15, p3: 50 });
  r = phase10.resultat(p);
  assert.deepEqual(r.scores, { p1: 40, p2: 40, p3: 270 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
});

test('Phase 10 : terminée avant la phase 10, la partie classe par phases réussies, puis par points', () => {
  const p = partie(3, { manches: [mancheP10(['p1', 'p2'], { p2: 15, p3: 40 }), mancheP10(['p3'], { p1: 60, p2: 5 }), phase10.nouvelleManche()] });
  assert.equal(phase10.blocage(p), null);
  const r = phase10.resultat(p);
  assert.deepEqual(r.scores, { p1: 60, p2: 20, p3: 40 });
  assert.deepEqual(r.rangs, { p2: 1, p3: 2, p1: 3 }, 'une phase chacun : le moins de points passe devant');
  assert.match(phase10.blocage(partie(3, phase10.depart())), /Aucune manche/);
});

// --- Les Cités Perdues ---

test('Les Cités Perdues : score d’une expédition', () => {
  const e = (paris, cartes) => citesPerdues.expedition({ paris, cartes }).points;
  assert.equal(e(0, []), 0, 'une expédition sans carte ne coûte rien');
  assert.equal(e(1, [4, 6, 7, 9, 10]), 32);
  assert.equal(e(0, [3, 5, 8]), -4);
  assert.equal(e(1, [3, 5, 6, 7, 8, 9, 10]), 76, '8 cartes avec le pari : bonus de 20, non multiplié');
  assert.equal(e(0, [6, 8, 10]), 4);
  assert.equal(e(3, [2, 3, 4, 5, 6]), 20, '(20 - 20) x 4, plus le bonus');
  assert.equal(e(3, []), -80, 'des paris sans carte : le pire score');
  assert.equal(e(3, [2, 3, 4, 5, 6, 7, 8, 9, 10]), 156, 'le meilleur score');
  assert.equal(e(0, [2, 3, 4, 5, 6, 7, 8]), 35 - 20, '7 cartes : pas de bonus');
  assert.deepEqual(citesPerdues.expedition({ paris: 1, cartes: [3, 5, 6, 7, 8, 9, 10] }), { points: 76, bonus: 20, commencee: true, nb: 8 });
});

test('Les Cités Perdues : 5 ou 6 expéditions au choix, trois manches, deux joueurs', () => {
  assert.equal(EXPEDITIONS.length, 6);
  assert.deepEqual(optionsDuJeu({ id: 'les-cites-perdues' }).map((o) => [o.id, o.defaut, o.choix.map((c) => c.valeur)]), [['expeditions', 5, [5, 6]]]);
  assert.deepEqual(citesPerdues.couleurs(citesPerdues.depart()).map((c) => c.id), ['jaune', 'bleu', 'blanc', 'vert', 'rouge']);
  assert.equal(citesPerdues.couleurs(citesPerdues.depart({ expeditions: 6 })).at(-1).id, 'pourpre');
  assert.equal(citesPerdues.depart({ expeditions: 9 }).expeditions, 5);
  assert.deepEqual(optionsDe({ module: 'les-cites-perdues', detail: { expeditions: 6, manches: [] } }), { expeditions: 6 });
  assert.equal(citesPerdues.nbManches, 3);
  assert.deepEqual(citesPerdues.joueurs, [2, 2]);
});

// La maquette : Camille marque 108 à la manche 2.
const mancheCamille = () => ({ jaune: { paris: 1, cartes: [4, 6, 7, 9, 10] }, bleu: { paris: 0, cartes: [3, 5, 8] }, vert: { paris: 1, cartes: [3, 5, 6, 7, 8, 9, 10] }, rouge: { paris: 0, cartes: [6, 8, 10] } });

test('Les Cités Perdues : points d’une manche, totaux, blocages', () => {
  const d = citesPerdues.depart();
  d.manches = [{ p1: mancheCamille() }];
  const p = partie(2, d);
  assert.equal(citesPerdues.manche(d.manches[0], ids(2), citesPerdues.couleurs(d)).points.p1, 108);
  assert.match(citesPerdues.blocageManche(d.manches[0], ids(2), 0, d), /expéditions d’un joueur/);
  d.manches[0].p2 = { jaune: { paris: 0, cartes: [7, 8] } };
  assert.match(citesPerdues.blocageManche(d.manches[0], ids(2), 0, d), /7 jaune est chez les deux joueurs/);
  d.manches[0].p2 = { jaune: { paris: 3, cartes: [2, 3, 5, 8] } };
  assert.match(citesPerdues.blocageManche(d.manches[0], ids(2), 0, d), /4 paris sur l’expédition jaune/);
  d.manches[0].p2 = { jaune: { paris: 2, cartes: [2, 3, 5, 8] }, blanc: { paris: 0, cartes: [9, 10] } };
  assert.equal(citesPerdues.blocageManche(d.manches[0], ids(2), 0, d), null);
  assert.deepEqual(citesPerdues.totaux(p), { p1: 108, p2: (18 - 20) * 3 - 1 });
  assert.equal(citesPerdues.finie(p), false);
  // la 6e expédition ne compte que si la partie se joue à 6
  d.manches[0].p2.pourpre = { paris: 0, cartes: [10] };
  assert.equal(citesPerdues.totaux(p).p2, -7);
  d.expeditions = 6;
  assert.equal(citesPerdues.totaux(p).p2, -17);
});

test('Les Cités Perdues : fin après trois manches, le plus grand total gagne, égalité partagée', () => {
  const simple = (a, b) => ({ p1: { jaune: { paris: 0, cartes: a } }, p2: { bleu: { paris: 0, cartes: b } } });
  const d = { expeditions: 5, manches: [simple([10, 9, 8], [10, 9, 7]), simple([10, 9], [10, 9, 8]), {}] };
  const p = partie(2, d);
  assert.equal(citesPerdues.jouees(p).length, 2);
  assert.equal(citesPerdues.blocage(p), null);
  assert.equal(citesPerdues.finie(p), false);
  d.manches[2] = simple([10, 8, 7], [10, 8, 6]);
  assert.equal(citesPerdues.finie(p), true);
  const r = citesPerdues.resultat(p);
  assert.deepEqual(r.scores, { p1: 7 - 1 + 5, p2: 6 + 7 + 4 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  d.manches[2] = simple([10, 9, 8, 7], [10, 8]);
  assert.deepEqual(citesPerdues.resultat(p).vainqueurs, ['p1']);
  d.manches[2] = simple([10, 9, 8], [10, 8, 3]);
  assert.deepEqual(citesPerdues.resultat(p).scores, { p1: 13, p2: 14 });
  assert.match(citesPerdues.blocage(partie(2, citesPerdues.depart())), /Aucune manche/);
});

// --- Branchement ---

test('les cinq jeux du lot C ont leur module, leurs bornes de joueurs et leur rappel rédigé', () => {
  const attendus = { 'non-merci': [3, 7], coloretto: [2, 5], scout: [2, 5], 'phase-10': [2, 6], 'les-cites-perdues': [2, 2] };
  for (const [id, bornes] of Object.entries(attendus)) {
    const module = moduleDuJeu({ id });
    assert.equal(module.id, id);
    assert.deepEqual(module.joueurs, bornes);
    assert.equal(moduleDe({ module: id }).id, id);
    const rappel = rappelDuJeu({ id, nom: id });
    assert.equal(rappel.verifie, true);
    assert.ok(rappel.lignes.length >= 3, id);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `pas de tiret long dans le rappel de ${id}`);
    assert.ok(departDuJeu({ id }, bornes[0]).detail);
  }
  assert.match(refusTablee({ id: 'non-merci', nom: 'Non Merci !' }, table(2)), /de 3 à 7 joueurs/);
  assert.match(refusTablee({ id: 'les-cites-perdues', nom: 'Les Cités Perdues' }, table(3)), /à 2 joueurs/);
  assert.equal(refusTablee({ id: 'phase-10', nom: 'Phase 10' }, table(6)), null);
});

test('lot C : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { THEMES, COULEURS_CARTES_COLORETTO, COULEURS_PHASE10, COULEURS_EXPEDITIONS } = await import('../js/jeux/themes.js');
  for (const id of ['non-merci', 'coloretto', 'scout', 'phase-10', 'les-cites-perdues']) assert.equal(THEMES[id].jeu, id);
  for (const [nom, [fond, encre]] of Object.entries(COULEURS_CARTES_COLORETTO)) assert.ok(contraste(encre, fond) >= 4.5, `Coloretto ${nom}`);
  for (const fond of COULEURS_PHASE10.cartes) assert.ok(contraste(COULEURS_PHASE10.encre, fond) >= 4.5, `Phase 10 ${fond}`);
  for (const [nom, [fond, encre]] of Object.entries(COULEURS_EXPEDITIONS)) assert.ok(contraste(encre, fond) >= 4.5, `Cités Perdues ${nom}`);
  const paires = [
    ['#FFFFFF', '#C9252D', 'Non Merci ! : nombre sur le jeton'],
    [THEMES['non-merci'].fond, THEMES['non-merci'].texte, 'Non Merci ! : carte libre'],
    [THEMES['non-merci'].texte, '#8A5560', 'Non Merci ! : carte d’une suite qui ne compte pas'],
    [THEMES.scout.texte, THEMES.scout.fond, 'SCOUT : texte sur l’orange'],
    [THEMES.scout.texte, '#FFD166', 'SCOUT : nombre sur le jeton'],
    ['#0B6B6A', THEMES.scout.surface, 'SCOUT : points gagnés'],
    ['#A3231A', THEMES.scout.surface, 'SCOUT : points perdus'],
    ['#46527A', '#FFFFFF', 'Phase 10 : points d’une carte'],
    ['#A3231A', THEMES['les-cites-perdues'].fond, 'Cités Perdues : score négatif'],
    [THEMES['les-cites-perdues'].accent, THEMES['les-cites-perdues'].fond, 'Cités Perdues : bonus'],
  ];
  for (const [a, b, quoi] of paires) assert.ok(contraste(a, b) >= 4.5, `${quoi} : ${contraste(a, b).toFixed(2)}`);
});
