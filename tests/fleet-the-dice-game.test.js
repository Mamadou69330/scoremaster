// Étape 12, famille 3 : Fleet : The Dice Game, la feuille entière (flottes, port, quai, réserves).
// Feuille relue le 29 décembre 2026 sur la photo du bloc de la deuxième édition publiée par l'éditeur (Eagle-Gryphon
// Games, image de la fiche « Score Pad (2nd Edition) », agrandie avec le navigateur de Claude) : les colonnes des
// flottes, le port, le quai, le marché, la piste des pièces. Les règles viennent du livret de l'éditeur (PDF anglais,
// pages 4 à 9). Points des bateaux et des licences de niveau 3 lus sur l'adaptation officielle pour iPad (écran
// « Fishing Fleet ») et, pour les crevettes, le cabillaud et le crabe royal, sur la photo du bloc.
// L'exemple chiffré de la règle (le score de Linda, page 6) sert de test du décompte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  fleetDes as fd, ESPECES, COLONNE, PORT, QUAI, MARCHE, BONUS_CRABE, PIECES_MAX, MANCHES, PHASES, CAPACITE, CAPACITE_BARGE,
} from '../js/jeux/fleet-the-dice-game.js';
import { moduleDuJeu, rappelDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const avec = (feuille, plus = {}) => ({ manche: 1, phase: 0, ...plus, feuilles: { p1: feuille, ...(plus.feuilles ?? {}) } });
const f = (d, id = 'p1') => fd.feuille(d, id);
const e = (d, id = 'p1') => fd.etat(d, id);
// Joue une suite de coups sur la feuille de p1 ; chaque coup doit être accepté.
function suite(d, ...coups) {
  for (const [nom, ...args] of coups) {
    const apres = fd[nom](d, 'p1', ...args);
    assert.ok(apres, `coup refusé : ${nom} ${args.join(' ')}`);
    d = apres;
  }
  return d;
}
const fois = (n, coup) => Array.from({ length: n }, () => coup);
const flotte = (espece, cases, choix = [], poissons = [0, 0, 0]) => ({ [espece]: { cases, choix, poissons } });
// Avance la partie jusqu'à une manche et une phase.
function jusque(d, manche, phase, ids = ['p1']) {
  while (fd.manche(d) !== manche || PHASES[fd.phase(d)] !== phase) { d = fd.avancer(d, ids); assert.ok(d, 'la partie est finie avant'); }
  return d;
}

test('la feuille : cinq flottes de douze cases, cinq navires au port, huit bâtiments au quai', () => {
  assert.deepEqual(ESPECES.map((x) => x.id), ['crevette', 'cabillaud', 'homard', 'espadon', 'huitre']);
  assert.deepEqual(COLONNE, ['', 'L', 'B', '', '?', '', 'B', '', '?', '', '', '?']);
  assert.deepEqual(PORT.map((x) => [x.id, x.cases.join('|')]), [['crabe', '||||L||B||B||B'], ['club', '|P|||P|||P'], ['recherche', 'B|B'], ['barge', '||B'], ['inuit', 'B||B']]);
  assert.deepEqual(QUAI.map((x) => [x.id, x.cases]), [['casino', 2], ['banque', 3], ['buffet', 1], ['chantier', 2], ['pub', 4], ['appats', 2], ['fumoir', 2], ['conserverie', 1]]);
  assert.deepEqual(MARCHE.map((p) => [p.seuil, p.pieces]), [[0, 2], [5, 3], [12, 4], [20, 5], [30, 6], [40, 7]]);
  assert.equal(PIECES_MAX, 120);
  assert.equal(MANCHES, 10);
});

test('le bonus de départ : trois cases d’une flotte donnent une licence et un bateau lancé', () => {
  const d = suite(fd.depart(), ...fois(3, ['cocher', 'flottes', 'homard']));
  assert.equal(f(d).flottes.homard.cases, 3);
  assert.deepEqual([e(d).licences.homard, e(d).bateaux.homard, e(d).lances], [1, 1, 1]);
});

test('une case « L ou B » attend un choix ; la colonne finie donne trois licences et trois bateaux', () => {
  let d = suite(fd.depart(), ...fois(4, ['cocher', 'flottes', 'crevette']));
  assert.equal(fd.suivante(d, 'p1', 'flottes', 'crevette'), '?');
  assert.deepEqual(fd.choixPossibles(d, 'p1', 'crevette'), ['L', 'B']);
  assert.equal(fd.motif(d, 'p1', 'flottes', 'crevette'), 'choix');
  assert.equal(fd.cocher(d, 'p1', 'flottes', 'crevette'), null);
  d = suite(d, ['cocher', 'flottes', 'crevette', 'B'], ['cocher', 'flottes', 'crevette'], ['cocher', 'flottes', 'crevette']);
  assert.deepEqual([e(d).licences.crevette, e(d).bateaux.crevette], [1, 3]);
  // Trois bateaux lancés : les deux derniers ronds ne peuvent plus être que des licences, l'app ne demande rien.
  d = suite(d, ['cocher', 'flottes', 'crevette']);
  assert.deepEqual(fd.choixPossibles(d, 'p1', 'crevette'), ['L']);
  d = suite(d, ...fois(4, ['cocher', 'flottes', 'crevette']));
  assert.deepEqual([f(d).flottes.crevette.cases, e(d).licences.crevette, e(d).bateaux.crevette], [12, 3, 3]);
  assert.equal(fd.motif(d, 'p1', 'flottes', 'crevette'), 'pleine');
  assert.equal(fd.cocher(d, 'p1', 'flottes', 'crevette'), null);
});

test('la deuxième licence d’une espèce donne 2 pièces aussitôt', () => {
  const d = suite(fd.depart(), ...fois(4, ['cocher', 'flottes', 'huitre']), ['cocher', 'flottes', 'huitre', 'L']);
  assert.equal(e(d).licences.huitre, 2);
  assert.equal(f(d).pieces, 2);
});

test('licence de cabillaud : chaque bateau lancé, au port aussi, donne 1, 2 ou 3 pièces', () => {
  let d = suite(fd.depart(), ...fois(3, ['cocher', 'flottes', 'cabillaud']));
  assert.equal(f(d).pieces, 1, 'le bateau du bonus de départ');
  d = suite(d, ['cocher', 'port', 'inuit'], ['cocher', 'port', 'recherche']);
  assert.equal(f(d).pieces, 3);
  d = suite(avec({ flottes: flotte('cabillaud', 9, ['L', 'L']) }), ['cocher', 'port', 'inuit']);
  assert.equal(f(d).pieces, 3, 'niveau 3');
});

test('une étoile toutes les trois pièces : une action à jouer, qu’une case cochée raye du carnet', () => {
  let d = suite(fd.depart(), ['pieces', 2]);
  assert.deepEqual(f(d).carnet, []);
  d = suite(d, ['pieces', 3]);
  assert.deepEqual([f(d).pieces, f(d).carnet], [5, ['etoile']]);
  d = suite(d, ['pieces', 4]);
  assert.deepEqual(f(d).carnet, ['etoile', 'etoile', 'etoile'], 'les pièces 6 et 9');
  d = suite(d, ['cocher', 'quai', 'pub']);
  assert.equal(f(d).carnet.length, 2);
  d = suite(d, ['rayer', 0]);
  assert.equal(f(d).carnet.length, 1);
});

test('les pièces : la piste s’arrête à 120 ; une correction ne reprend pas une étoile', () => {
  let d = suite(avec({ pieces: 119 }), ['pieces', 3]);
  assert.deepEqual([f(d).pieces, f(d).carnet], [120, ['etoile']]);
  assert.equal(fd.pieces(d, 'p1', 1), null);
  d = suite(d, ['pieces', -2]);
  assert.deepEqual([f(d).pieces, f(d).carnet], [118, ['etoile']]);
  assert.equal(fd.pieces(fd.depart(), 'p1', -1), null);
});

test('un dé pris comme une pièce : 1 pièce, 2 avec le magasin d’appâts fini', () => {
  assert.equal(f(suite(fd.depart(), ['deEnPiece'])).pieces, 1);
  assert.equal(f(suite(avec({ quai: { appats: 1 } }), ['deEnPiece'])).pieces, 1);
  assert.equal(f(suite(avec({ quai: { appats: 2 } }), ['deEnPiece'])).pieces, 2);
});

test('le marché paie selon les poissons pêchés ; le fumoir fini ajoute 2 pièces', () => {
  const pour = (poissons, quai = {}) => e(avec({ flottes: repartis(poissons), quai })).marche;
  assert.deepEqual([0, 4, 5, 11, 12, 19, 20, 29, 30, 39, 40, 48].map((n) => pour(n)), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
  assert.equal(pour(12, { fumoir: 2 }), 6);
  assert.equal(pour(12, { fumoir: 1 }), 4);
  const d = suite(avec({ flottes: repartis(5) }), ['marche']);
  assert.equal(f(d).pieces, 3);
});
// n poissons répartis sur des bateaux de quatre (crevette, cabillaud, homard, espadon : douze bateaux).
function repartis(n) {
  const flottes = {};
  for (const espece of ['crevette', 'cabillaud', 'homard', 'espadon']) {
    const poissons = [0, 1, 2].map(() => { const k = Math.min(CAPACITE, n); n -= k; return k; });
    Object.assign(flottes, flotte(espece, 12, ['L', 'L', 'B'], poissons));
  }
  return flottes;
}

test('les revenus : 1 pièce, plus la licence de homard selon les bateaux lancés', () => {
  assert.equal(e(fd.depart()).revenu, 1);
  const homard = (cases, choix, autres = {}) => e(avec({ flottes: { ...flotte('homard', cases, choix), ...autres } })).revenu;
  assert.equal(homard(3, []), 1, 'niveau 1, un seul bateau');
  assert.equal(homard(7, ['B']), 2, 'niveau 1, trois bateaux');
  assert.equal(homard(7, ['B'], { ...flotte('crevette', 7, ['B']), ...flotte('cabillaud', 3) }), 2, 'niveau 1, sept bateaux');
  assert.equal(homard(7, ['B'], { ...flotte('crevette', 7, ['B']), ...flotte('cabillaud', 7, ['L']) }), 3, 'niveau 1, huit bateaux');
  assert.equal(homard(7, ['L'], { ...flotte('crevette', 7, ['B']) }), 3, 'niveau 2, cinq bateaux');
  assert.equal(homard(12, ['L', 'L', 'B'], { ...flotte('crevette', 7, ['B']), ...flotte('cabillaud', 7, ['B']) }), 3, 'niveau 3, neuf bateaux');
  assert.equal(homard(12, ['L', 'L', 'B'], { ...flotte('crevette', 7, ['B']), ...flotte('cabillaud', 7, ['B']), ...flotte('huitre', 3) }), 4, 'niveau 3, dix bateaux');
});

test('les revenus : la conserverie ajoute 1 pièce par bateau plein ; la piste des revenus s’arrête à 10', () => {
  const d = avec({ flottes: flotte('crevette', 7, ['B'], [4, 4, 1]), quai: { conserverie: 1 } });
  assert.deepEqual([e(d).pleins, e(d).revenu], [2, 3]);
  assert.equal(e(avec({ flottes: flotte('crevette', 7, ['B'], [4, 4, 1]) })).revenu, 1, 'sans la conserverie');
  const plein = avec({ flottes: repartis(48), quai: { conserverie: 1 } });
  assert.deepEqual([e(plein).pleins, e(plein).revenu], [12, 10]);
});

test('les phases : bateaux, revenus, pêche aux manches paires seulement, ville', () => {
  let d = fd.depart();
  assert.deepEqual([fd.manche(d), PHASES[fd.phase(d)]], [1, 'bateaux']);
  const vues = [];
  for (let k = 0; k < 7; k++) { d = fd.avancer(d, ['p1']); vues.push(`${fd.manche(d)} ${PHASES[fd.phase(d)]}`); }
  assert.deepEqual(vues, ['1 revenus', '1 ville', '2 bateaux', '2 revenus', '2 peche', '2 ville', '3 bateaux']);
});

test('la phase des revenus paie tous les joueurs', () => {
  let d = avec({ flottes: flotte('homard', 7, ['B']) }, { feuilles: { p2: {} } });
  d = fd.avancer(d, ['p1', 'p2']);
  assert.deepEqual([f(d, 'p1').pieces, f(d, 'p2').pieces], [2, 1]);
});

test('la pêche : chaque bateau lancé prend 1 poisson, un bateau plein n’en prend plus', () => {
  let d = avec({ flottes: { ...flotte('crevette', 7, ['B'], [4, 3, 0]), ...flotte('cabillaud', 3) }, port: { inuit: 1, crabe: 7 }, bonus: 'pieces' }, { manche: 2, phase: 1 });
  d = fd.avancer(d, ['p1']);
  assert.equal(PHASES[fd.phase(d)], 'peche');
  assert.deepEqual(f(d).flottes.crevette.poissons, [4, 4, 1]);
  assert.deepEqual(f(d).flottes.cabillaud.poissons, [1, 0, 0]);
  assert.deepEqual([f(d).inuits, f(d).crabes], [[1, 0], [1, 0, 0]]);
  assert.equal(e(d).poissons, 12);
});

test('licence d’huîtres : 2 poissons, ou 1 poisson et 1 pièce ; 6, 8 puis 10 poissons par bateau', () => {
  const huitres = (cases, choix, poissons, plus = {}) => avec({ flottes: flotte('huitre', cases, choix, poissons), ...plus }, { manche: 2, phase: 1 });
  let d = fd.avancer(huitres(3, [], [0, 0, 0]), ['p1']);
  assert.deepEqual([f(d).flottes.huitre.poissons, f(d).pieces], [[2, 0, 0], 0]);
  d = fd.avancer(huitres(7, ['B'], [0, 3, 5], { huitres: 'piece' }), ['p1']);
  assert.deepEqual([f(d).flottes.huitre.poissons, f(d).pieces], [[1, 4, 6], 3]);
  d = fd.avancer(huitres(3, [], [5, 0, 0]), ['p1']);
  assert.deepEqual(f(d).flottes.huitre.poissons, [6, 0, 0], 'une seule place : un seul poisson');
  assert.equal(e(d).pleins, 1);
  assert.deepEqual(f(fd.avancer(huitres(5, ['L'], [6, 0, 0]), ['p1'])).flottes.huitre.poissons, [8, 0, 0]);
  assert.deepEqual(f(fd.avancer(huitres(9, ['L', 'L'], [9, 10, 0]), ['p1'])).flottes.huitre.poissons, [10, 10, 0]);
  d = suite(fd.depart(), ['preferer', 'piece']);
  assert.equal(f(d).huitres, 'piece');
  assert.equal(fd.preferer(d, 'p1', 'piece'), null);
});

test('licence d’espadon : après la pêche, 1 étoile, puis 1 étoile et 1 pièce, puis 2 étoiles', () => {
  const apres = (cases, choix) => f(fd.avancer(avec({ flottes: flotte('espadon', cases, choix) }, { manche: 2, phase: 1 }), ['p1']));
  assert.deepEqual([apres(3, []).carnet, apres(3, []).pieces], [['etoile'], 0]);
  assert.deepEqual([apres(5, ['L']).carnet, apres(5, ['L']).pieces], [['etoile'], 1]);
  assert.deepEqual([apres(9, ['L', 'L']).carnet, apres(9, ['L', 'L']).pieces], [['etoile', 'etoile'], 0]);
});

test('le club du capitaine : chaque rond est une pêche pour soi seul, sans la prime de l’espadon', () => {
  let d = avec({ flottes: { ...flotte('espadon', 3), ...flotte('crevette', 3) }, port: { club: 1 } }, { feuilles: { p2: { flottes: flotte('crevette', 3) } } });
  d = suite(d, ['cocher', 'port', 'club']);
  assert.deepEqual([f(d).flottes.espadon.poissons, f(d).flottes.crevette.poissons, f(d).carnet], [[1, 0, 0], [1, 0, 0], []]);
  assert.deepEqual(f(d, 'p2').flottes.crevette.poissons, [0, 0, 0]);
  d = suite(d, ['cocher', 'port', 'club']);
  assert.equal(e(d).poissons, 2, 'une case carrée ne pêche pas');
});

test('la barge : lancée, elle prend au début de chaque pêche 1 poisson par bateau plein, jusqu’à 10', () => {
  let d = avec({ flottes: flotte('crevette', 7, ['B'], [4, 4, 3]), port: { barge: 3 } }, { manche: 2, phase: 1 });
  d = fd.avancer(d, ['p1']);
  assert.deepEqual([f(d).barge, f(d).flottes.crevette.poissons], [2, [4, 4, 4]], 'le bateau rempli pendant cette pêche ne compte pas encore');
  assert.equal(f(fd.avancer(avec({ flottes: flotte('crevette', 7, ['B'], [4, 4, 4]), port: { barge: 2 } }, { manche: 2, phase: 1 }), ['p1'])).barge, 0, 'pas encore lancée');
  assert.equal(f(fd.avancer(avec({ flottes: repartis(48), port: { barge: 3 }, barge: 5 }, { manche: 2, phase: 1 }), ['p1'])).barge, CAPACITE_BARGE);
  assert.equal(e(avec({ flottes: flotte('crevette', 3), port: { barge: 3, recherche: 2, inuit: 3 } })).lances, 6, 'barge, navires de recherche et canoës sont des bateaux');
});

test('le crabe royal : la licence fait choisir un bonus, un seul joueur par bonus', () => {
  let d = suite(avec({}, { feuilles: { p2: { port: { crabe: 5 }, bonus: 'poissons' } } }), ...fois(4, ['cocher', 'port', 'crabe']));
  assert.equal(fd.suivante(d, 'p1', 'port', 'crabe'), 'L');
  assert.equal(fd.motif(d, 'p1', 'port', 'crabe'), 'bonus');
  assert.deepEqual(fd.bonusLibres(d, 'p1'), ['batiments', 'licences', 'pieces']);
  assert.equal(fd.cocher(d, 'p1', 'port', 'crabe', 'poissons'), null);
  d = suite(d, ['cocher', 'port', 'crabe', 'licences']);
  assert.equal(f(d).bonus, 'licences');
  d = suite(d, ['cocher', 'port', 'crabe'], ['cocher', 'port', 'crabe']);
  assert.deepEqual([e(d).bateaux.crabe, e(d).lances], [1, 1]);
});

test('le buffet de la mer : ses hexagones s’ouvrent une fois sa case cochée', () => {
  assert.equal(fd.hexagone(fd.depart(), 'p1', 'homard'), null);
  let d = suite(fd.depart(), ['pieces', 3], ['cocher', 'quai', 'buffet'], ['hexagone', 'homard']);
  assert.deepEqual(f(d).hexagones, ['homard']);
  assert.equal(fd.hexagone(d, 'p1', 'homard'), null);
  d = suite(avec({ quai: { buffet: 1 }, carnet: ['etoile'] }), ['hexagone', 'huitre']);
  assert.deepEqual(f(d).carnet, ['etoile'], 'une étoile ne remplit pas un hexagone');
});

test('le chantier de récupération : fini, trois étoiles à prendre à la place d’un dé', () => {
  assert.equal(fd.etoileChantier(avec({ quai: { chantier: 1 } }), 'p1'), null);
  let d = suite(avec({ quai: { chantier: 2 } }), ['etoileChantier'], ['etoileChantier'], ['etoileChantier']);
  assert.deepEqual([f(d).chantier, f(d).carnet.length], [3, 3]);
  assert.equal(fd.etoileChantier(d, 'p1'), null);
});

test('le décompte : poissons, bateaux, licences, bâtiments', () => {
  const d = fd.decompte(avec({
    flottes: { ...flotte('crevette', 12, ['L', 'L', 'B'], [4, 2, 0]), ...flotte('cabillaud', 7, ['B'], [1, 0, 0]), ...flotte('huitre', 9, ['L', 'L'], [7, 0, 0]) },
    port: { crabe: 7, recherche: 2, inuit: 3, barge: 3 }, bonus: 'pieces', crabes: [3, 0, 0], inuits: [2, 1], barge: 4,
    quai: { casino: 2, banque: 2, buffet: 1, chantier: 1, pub: 3, appats: 2, fumoir: 2, conserverie: 1 }, hexagones: ['crevette', 'homard', 'huitre'],
  }), 'p1');
  assert.equal(d.poissons, 4 + 2 + 1 + 7 + 3 + 2 + 1 + 4);
  assert.equal(d.bateaux, 3 * 2 + 3 * 1 + 2 * 1 + 1 * 3 + 2 * 1, 'crevettes 2, cabillaud 1, huîtres 1, crabe 3, recherche 1, canoës et barge 0');
  assert.equal(d.licences, 5 + 3 + 5, 'crevettes et huîtres au niveau 3, crabe royal');
  assert.equal(d.batiments, 2 + 4 + 6 + 0 + 0 + 2 + 3 + 1, 'casino, banque (2 cases), buffet (3 hexagones), appâts, fumoir, conserverie');
  assert.equal(d.total, d.poissons + d.bateaux + d.licences + d.batiments + d.bonus);
});

test('le décompte : pub à 10 points s’il est plein, buffet de 1 à 15, banque 2 par case', () => {
  const batiments = (quai, hexagones = []) => fd.decompte(avec({ quai, hexagones }), 'p1').batiments;
  assert.deepEqual([3, 4].map((n) => batiments({ pub: n })), [0, 10]);
  assert.deepEqual([1, 2, 3].map((n) => batiments({ banque: n })), [2, 4, 6]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => batiments({ buffet: 1 }, ESPECES.slice(0, n).map((x) => x.id))), [0, 1, 3, 6, 10, 15]);
  assert.deepEqual([1, 2].map((n) => batiments({ fumoir: n })), [0, 3]);
});

test('le bonus du crabe royal : par bâtiment fini, par 6 poissons, par licence, par 10 pièces ; 10 points au plus', () => {
  const bonus = (id, feuille) => fd.decompte(avec({ port: { crabe: 5 }, bonus: id, ...feuille }), 'p1').bonus;
  assert.equal(bonus('batiments', { quai: { casino: 2, banque: 3, conserverie: 1, pub: 3 } }), 6, 'le pub n’est pas fini');
  assert.equal(bonus('batiments', { quai: { casino: 2, banque: 3, buffet: 1, chantier: 2, pub: 4, appats: 2 } }), 10);
  assert.equal(bonus('poissons', { flottes: repartis(32) }), 5, 'Linda : 1 point par 6 poissons, 32 poissons');
  assert.equal(bonus('poissons', { flottes: repartis(48), barge: 10, port: { crabe: 5, barge: 3, inuit: 3 }, inuits: [4, 4] }), 10);
  assert.equal(bonus('licences', { flottes: { ...flotte('crevette', 9, ['L', 'L']), ...flotte('homard', 3) } }), 5, 'trois de crevettes, une de homard, celle du crabe');
  assert.equal(bonus('pieces', { pieces: 47 }), 4);
  assert.equal(bonus('pieces', { pieces: 120 }), 10);
  assert.equal(fd.decompte(avec({ port: { crabe: 4 }, pieces: 60 }), 'p1').bonus, 0, 'sans la licence, pas de bonus');
});

test('exemple de la règle : Linda, 32 poissons, 11 de bateaux, 15 de licences, 10 de bâtiments, 5 de bonus, 73', () => {
  // Une feuille qui donne ces cinq sous-totaux : huit bateaux pleins (deux de crevettes, deux de cabillaud, deux
  // d'espadon, deux canoës) ; bateaux 4 + 2 + 4 et un navire de recherche ; licences : crabe royal 5, cabillaud 6,
  // espadon 4 ; le pub plein ; bonus « 1 point par 6 poissons ».
  const d = fd.decompte(avec({
    flottes: { ...flotte('crevette', 7, ['L'], [4, 4, 0]), ...flotte('cabillaud', 9, ['L', 'L'], [4, 4, 0]), ...flotte('espadon', 9, ['L', 'L'], [4, 4, 0]) },
    port: { crabe: 5, recherche: 1, inuit: 3 }, bonus: 'poissons', inuits: [4, 4], quai: { pub: 4 },
  }), 'p1');
  assert.deepEqual([d.poissons, d.bateaux, d.licences, d.batiments, d.bonus, d.total], [32, 11, 15, 10, 5, 73]);
});

test('la fin : après la ville de la dixième manche ; à égalité, le plus de poissons', () => {
  let d = fd.depart();
  assert.equal(fd.fin(partie(2, d)), null);
  d = jusque(d, 10, 'ville', ['p1', 'p2']);
  assert.equal(fd.fin(partie(2, d)), 'manches');
  assert.equal(fd.avancer(d, ['p1', 'p2']), null);
  const egalite = { manche: 10, phase: 3, feuilles: { p1: { flottes: flotte('crevette', 3, [], [2, 0, 0]) }, p2: { flottes: flotte('cabillaud', 3, [], [1, 0, 0]), quai: { banque: 1 } } } };
  assert.deepEqual(fd.totaux(partie(2, egalite)), { p1: 4, p2: 4 });
  const r = fd.resultat(partie(2, egalite));
  assert.deepEqual([r.vainqueurs, r.rangs.p2], [['p1'], 2]);
});

test('ce qu’un coup a rapporté : pièces, poissons, étoiles', () => {
  const avant = avec({ flottes: flotte('cabillaud', 2), pieces: 2 });
  assert.deepEqual(fd.effets(avant, suite(avant, ['cocher', 'flottes', 'cabillaud']), 'p1'), { pieces: 1, poissons: 0, etoiles: 1 });
});

test('une feuille abîmée est remise dans ses bornes', () => {
  const x = f(avec({ flottes: { crevette: { cases: 40, choix: ['B', 'B', 'B'], poissons: [9, -2, 'x'] }, homard: { cases: 2, poissons: [3, 3, 3] } }, port: { crabe: 99, club: -1 }, bonus: 'rien', pieces: 500, quai: { pub: 9, buffet: 1 }, hexagones: ['crevette', 'crevette', 'requin'], carnet: ['etoile', 'autre'], huitres: 'x' }));
  assert.deepEqual([x.flottes.crevette.cases, x.flottes.crevette.choix, x.flottes.crevette.poissons], [12, ['B', 'L', 'L'], [4, 0, 0]]);
  assert.deepEqual(x.flottes.homard.poissons, [0, 0, 0], 'aucun bateau lancé');
  assert.deepEqual(f(avec({ flottes: flotte('espadon', 12, ['L', 'L', 'L']) })).flottes.espadon.choix, ['L', 'L', 'B'], 'un choix impossible est redressé');
  assert.deepEqual([x.port.crabe, x.port.club, x.bonus, x.pieces, x.quai.pub, x.hexagones, x.carnet, x.huitres], [11, 0, null, 120, 4, ['crevette'], ['etoile'], 'poissons']);
});

test('le jeu est branché : module, catalogue, rappel', () => {
  assert.equal(moduleDuJeu(catalogue.find((j) => j.id === 'fleet-the-dice-game')), fd);
  const fiche = catalogue.find((j) => j.id === 'fleet-the-dice-game');
  assert.ok(fiche && !fiche.gabarit && !fiche.lignes, 'la fiche provisoire n’est plus au catalogue');
  assert.deepEqual(fd.joueurs, [2, 4]);
  const rappel = rappelDuJeu(fiche);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 5 && rappel.lignes.join(' ').includes('poisson'));
  assert.deepEqual(BONUS_CRABE.map((b) => b.id), ['batiments', 'poissons', 'licences', 'pieces']);
});

test('les couleurs de la feuille se lisent, et la feuille de style porte les mêmes', async () => {
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const { COULEURS_FLEET: C } = await import('../js/jeux/themes.js');
  assert.ok(contraste(C.encre, C.papier) >= 7, 'l’encre sur le papier');
  assert.ok(contraste(C.encre, C.case) >= 7, 'la croix sur la case');
  for (const [nom, teinte] of [['pièces', C.pieces], ['points', C.points], ['gris', C.gris]]) {
    assert.ok(contraste(teinte, C.case) >= 4.5, `${nom} dans une case`);
    assert.ok(contraste(teinte, C.papier) >= 4.5, `${nom} sur le papier`);
  }
  assert.ok(contraste('#FFFFFF', C.encre) >= 7, 'le blanc sur l’encre');
  assert.deepEqual(Object.keys(C.especes), ESPECES.map((x) => x.id));
  for (const [id, teinte] of Object.entries(C.especes)) assert.ok(contraste('#FFFFFF', teinte) >= 4.5, `${id} : le blanc sur sa couleur`);
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  const regle = css.split('\n').find((l) => l.startsWith('.jeu-fleet-des {'));
  for (const [variable, valeur] of [['papier', C.papier], ['encre', C.encre], ['case', C.case], ['m', C.pieces], ['c', C.pieces], ['p', C.points], ['gris', C.gris]]) {
    assert.ok(regle.includes(`--sis-${variable}: ${valeur};`), `--sis-${variable}`);
  }
  for (const [id, teinte] of Object.entries(C.especes)) assert.ok(css.includes(`.jeu-fleet-des [data-espece="${id}"] { --e: ${teinte}; }`), id);
});

test('le module ne prend pas le nom « options », réservé aux options de lancement d’une partie', async () => {
  const { optionsDuJeu } = await import('../js/jeux/index.js');
  assert.deepEqual(optionsDuJeu(catalogue.find((j) => j.id === 'fleet-the-dice-game')), []);
});
