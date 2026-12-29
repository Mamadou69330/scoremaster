// Étape 12, famille 3 (feuilles à cocher) : Les Châteaux de Bourgogne : Le Jeu de Dés.
// Le duché A (37 cases), le barème des régions, les primes de couleur et les colonnes du temps sont relus sur le dessin
// de la règle (alea / Ravensburger, règle anglaise, pages 2 et 3) et sur une feuille A entière numérisée, le 29 décembre
// 2026. Le texte de la règle donne les contrôles : 3 fleuves de 2 cases, 2 mines de 2, 4 villes (4, 3, 1 et 1), 4 monastères
// (trois de 2, un de 1), 4 châteaux, 4 pâturages (trois de 2, un de 1) ; une région de 3 cases vaut 8, 6 puis 4 points ;
// un pâturage de 2 cases fini en phase II vaut 3 + 3 = 6 points ; le jaune rapporte 4 points au premier, 2 au deuxième.
// Les cases se numérotent de 0 à 36, de gauche à droite et de haut en bas (rangs de 4, 5, 6, 7, 6, 5 et 4 cases).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  chateauxDeBourgogneDes as cb, DUCHES, TERRAINS, POINTS_REGION, PRIMES_COULEUR, CASES_TEMPS, CASES_TEMPS_SOLO, POINTS_VENTE,
} from '../js/jeux/chateaux-de-bourgogne-des.js';
import { moduleDuJeu, rappelDuJeu, refusTablee, optionsDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const ids = (n) => table(n).map((p) => p.id);

// Remplit une suite de cases [case, nombre], dans l'ordre donné.
function jouer(detail, id, coups) {
  let d = detail;
  for (const [i, v] of coups) {
    const suite = cb.remplir(d, id, i, v);
    assert.ok(suite, `${id} : case ${i}, nombre ${v} (${cb.motif(d, id, i, v)})`);
    d = suite;
  }
  return d;
}
// Lance le dé Sablier plusieurs fois : 1 pour un sablier, 2 pour le double.
function lancer(detail, lancers, solo = false) {
  let d = detail;
  for (const n of lancers) {
    const suite = cb.lancer(d, n, solo);
    assert.ok(suite, `lancer ${n}`);
    d = suite;
  }
  return d;
}
const debut = (n = 1, chateau = 10) => ids(n).reduce((d, id) => cb.choisirDepart(d, id, chateau), cb.depart());
const tailles = (terrain) => cb.regions('A').filter((r) => r.terrain === terrain).map((r) => r.cases.length).sort((a, b) => b - a);

test('Châteaux de Bourgogne (dés) : le duché A compte 37 cases en sept rangs', () => {
  assert.deepEqual(DUCHES.A.rangs.map((r) => r.length), [4, 5, 6, 7, 6, 5, 4]);
  assert.equal(cb.cases('A').length, 37);
  const nb = (terrain) => cb.cases('A').filter((c) => c.terrain === terrain).length;
  assert.deepEqual(Object.fromEntries(TERRAINS.map((t) => [t.id, nb(t.id)])), { violet: 7, gris: 4, bleu: 6, orange: 9, vert: 4, jaune: 7 });
  assert.equal(cb.cases('A')[0].terrain, 'bleu');
  assert.equal(cb.cases('A')[18].terrain, 'violet');
  assert.equal(cb.cases('A')[36].terrain, 'jaune');
});

test('Châteaux de Bourgogne (dés) : les régions du duché A sont celles de la règle', () => {
  assert.deepEqual(tailles('bleu'), [2, 2, 2]);
  assert.deepEqual(tailles('gris'), [2, 2]);
  assert.deepEqual(tailles('orange'), [4, 3, 1, 1]);
  assert.deepEqual(tailles('violet'), [2, 2, 2, 1]);
  assert.deepEqual(tailles('vert'), [1, 1, 1, 1]);
  assert.deepEqual(tailles('jaune'), [2, 2, 2, 1]);
  assert.equal(cb.regions('A').length, 21);
  const region = (i) => cb.regions('A').find((r) => r.cases.includes(i)).cases;
  assert.deepEqual(region(4), [4, 5, 9, 15]);
  assert.deepEqual(region(20), [19, 20, 21]);
  assert.deepEqual(region(25), [25, 30]);
  assert.deepEqual(region(33), [29, 33]);
  assert.deepEqual(region(18), [18, 24]);
  assert.deepEqual(region(22), [22, 28]);
});

test('Châteaux de Bourgogne (dés) : une case touche ses voisines, six au centre, trois dans un coin', () => {
  assert.deepEqual(cb.voisines('A', 18), [11, 12, 17, 19, 24, 25]);
  assert.deepEqual(cb.voisines('A', 0), [1, 4, 5]);
  assert.deepEqual(cb.voisines('A', 10), [4, 5, 9, 11, 16, 17]);
  assert.deepEqual(cb.voisines('A', 36), [31, 32, 35]);
  assert.deepEqual(cb.voisines('A', 15), [9, 16, 22]);
  for (const c of cb.cases('A')) for (const v of cb.voisines('A', c.i)) assert.ok(cb.voisines('A', v).includes(c.i), `${c.i} et ${v}`);
});

test('Châteaux de Bourgogne (dés) : chaque château du duché A porte son bonus', () => {
  const chateaux = cb.cases('A').filter((c) => c.terrain === 'vert');
  assert.deepEqual(chateaux.map((c) => [c.i, c.bonus]), [[10, 'marchandise'], [13, 'argent'], [23, 'ouvrier'], [26, 'moine']]);
  assert.ok(cb.cases('A').filter((c) => c.terrain !== 'vert').every((c) => c.bonus === null));
});

test('Châteaux de Bourgogne (dés) : barème des régions et primes de couleur de la feuille', () => {
  assert.deepEqual(POINTS_REGION, { 1: [1, 1, 1], 2: [4, 3, 2], 3: [8, 6, 4], 4: [13, 10, 7] });
  assert.deepEqual(PRIMES_COULEUR, { violet: [4, 2], gris: [3, 1], bleu: [4, 2], orange: [6, 3], vert: [3, 1], jaune: [4, 2] });
  assert.equal(CASES_TEMPS, 10);
  assert.equal(CASES_TEMPS_SOLO, 8);
  assert.equal(POINTS_VENTE, 2);
});

test('Châteaux de Bourgogne (dés) : on choisit d’abord son château de départ, qui donne son bonus et 1 point', () => {
  let d = cb.depart();
  assert.equal(d.duche, 'A');
  assert.equal(cb.motif(d, 'p1', 16, 5), 'depart');
  assert.deepEqual(cb.valeurs(d, 'p1', 16), []);
  assert.equal(cb.remplir(d, 'p1', 16, 5), null);
  assert.equal(cb.total(d, 'p1', ['p1']), 0);
  assert.equal(cb.choisirDepart(d, 'p1', 16), null, 'une case qui n’est pas un château');
  d = cb.choisirDepart(d, 'p1', 10);
  assert.equal(cb.feuille(d, 'p1').depart, 10);
  assert.equal(cb.total(d, 'p1', ['p1']), 1);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 1);
  assert.equal(cb.bonus(d, 'p1').moine.restants, 0);
  // Tant qu'aucune case n'est remplie, on peut changer d'avis.
  d = cb.choisirDepart(d, 'p1', 26);
  assert.equal(cb.feuille(d, 'p1').depart, 26);
  assert.equal(cb.bonus(d, 'p1').moine.restants, 1);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 0);
  d = jouer(d, 'p1', [[25, 5]]);
  assert.equal(cb.choisirDepart(d, 'p1', 10), null, 'une case est déjà remplie');
});

test('Châteaux de Bourgogne (dés) : une case se remplit à côté d’une case déjà marquée', () => {
  const d = debut();
  assert.equal(cb.motif(d, 'p1', 16, 5), null);
  assert.equal(cb.motif(d, 'p1', 0, 5), 'voisin');
  assert.equal(cb.motif(d, 'p1', 10, 5), 'prise', 'le château de départ est déjà marqué');
  const d2 = jouer(d, 'p1', [[5, 3]]);
  assert.equal(cb.motif(d2, 'p1', 0, 5), null);
  assert.equal(cb.motif(d2, 'p1', 5, 4), 'prise');
  assert.equal(cb.motif(d2, 'p1', 99, 4), 'case');
  assert.equal(cb.remplir(d2, 'p1', 2, 3), null);
});

test('Châteaux de Bourgogne (dés) : monastères 1 ou 2, mines 3 ou 4, fleuves 5 ou 6', () => {
  let d = debut();
  assert.deepEqual(cb.valeurs(d, 'p1', 16), [5, 6]);
  assert.equal(cb.motif(d, 'p1', 16, 4), 'valeur');
  d = jouer(d, 'p1', [[17, 6], [24, 2], [5, 1], [0, 5], [1, 6]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 18), [1, 2]);
  assert.equal(cb.motif(d, 'p1', 18, 3), 'valeur');
  assert.deepEqual(cb.valeurs(d, 'p1', 2), [3, 4]);
  assert.equal(cb.motif(d, 'p1', 2, 5), 'valeur');
  assert.equal(cb.motif(d, 'p1', 2, 7), 'valeur');
  assert.equal(cb.motif(d, 'p1', 2, 3.5), 'valeur');
});

test('Châteaux de Bourgogne (dés) : dans une ville tous les nombres diffèrent, dans un pâturage ils sont tous les mêmes', () => {
  let d = debut();
  assert.deepEqual(cb.valeurs(d, 'p1', 5), [1, 2, 3, 4, 5, 6]);
  d = jouer(d, 'p1', [[5, 3], [4, 6]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 9), [1, 2, 4, 5]);
  assert.equal(cb.motif(d, 'p1', 9, 3), 'valeur');
  assert.deepEqual(cb.valeurs(d, 'p1', 11), [1, 2, 3, 4, 5, 6]);
  d = jouer(d, 'p1', [[11, 4]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 12), [4]);
  assert.equal(cb.motif(d, 'p1', 12, 3), 'valeur');
  // Deux villes différentes peuvent porter le même nombre.
  d = jouer(d, 'p1', [[12, 4], [13, 4]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 8), [1, 2, 3, 4, 5, 6]);
});

test('Châteaux de Bourgogne (dés) : un château prend un nombre déjà inscrit dans une case voisine', () => {
  let d = debut();
  d = jouer(d, 'p1', [[11, 4], [12, 4]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 13), [4]);
  assert.equal(cb.motif(d, 'p1', 13, 5), 'valeur');
  d = jouer(d, 'p1', [[18, 1], [19, 6]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 13), [4, 6]);
  d = jouer(d, 'p1', [[13, 6]]);
  assert.equal(cb.bonus(d, 'p1').argent.restants, 1, 'le château gris donne un argent');
  // Un château ne porte pas de nombre : il n'en prête pas à un autre château.
  d = jouer(d, 'p1', [[24, 2]]);
  assert.deepEqual(cb.valeurs(d, 'p1', 23), [2]);
});

test('Châteaux de Bourgogne (dés) : le dé Sablier coche les colonnes du temps, dix cases par phase', () => {
  let d = debut();
  assert.deepEqual(cb.temps(d), { taille: 10, colonnes: [0, 0, 0], phase: 0, manche: 0, fini: false });
  d = lancer(d, [1, 2, 2]);
  assert.deepEqual(cb.temps(d).colonnes, [5, 0, 0]);
  assert.equal(cb.temps(d).manche, 3);
  d = lancer(d, [2, 2, 1]);
  assert.deepEqual(cb.temps(d).colonnes, [10, 0, 0]);
  assert.equal(cb.temps(d).phase, 1);
  // Une seule case libre et un double : on ne coche que cette case, la colonne suivante ne commence pas.
  d = lancer(d, [2, 2, 2, 2, 1, 2]);
  assert.deepEqual(cb.temps(d).colonnes, [10, 10, 0]);
  assert.equal(cb.temps(d).phase, 2);
  assert.equal(cb.temps(d).fini, false);
  d = lancer(d, [2, 2, 2, 2, 2]);
  assert.deepEqual(cb.temps(d).colonnes, [10, 10, 10]);
  assert.equal(cb.temps(d).fini, true);
  assert.equal(cb.temps(d).phase, 2);
  assert.equal(cb.lancer(d, 1), null, 'la partie est finie');
  assert.equal(cb.fin(partie(2, d)), 'temps');
  assert.equal(cb.fin(partie(2, debut(2))), null);
});

test('Châteaux de Bourgogne (dés) : le dernier lancer du dé Sablier se retire, avec sa vente', () => {
  let d = jouer(lancer(debut(2), [1]), 'p1', [[16, 5], [17, 6]]);
  d = lancer(d, [2]);
  assert.equal(cb.total(d, 'p1', ids(2)), 9);
  d = cb.retirerLancer(d);
  assert.deepEqual(cb.temps(d).colonnes, [1, 0, 0]);
  assert.equal(cb.total(d, 'p1', ids(2)), 5, 'la vente du double est défaite');
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 2);
  // Une case remplie pendant la manche retirée compte dans la manche en cours.
  d = jouer(lancer(d, [1]), 'p1', [[5, 1]]);
  d = cb.retirerLancer(d);
  assert.equal(cb.feuille(d, 'p1').coups.length, 3);
  assert.equal(cb.phaseDe(d, 2), 0);
  d = cb.retirerLancer(d);
  assert.equal(cb.temps(d).manche, 0);
  assert.equal(cb.retirerLancer(d), null);
});

test('Châteaux de Bourgogne (dés) : en solo, huit manches par phase, quel que soit le dé', () => {
  let d = lancer(debut(), [2, 1, 2, 1, 1, 1, 1], true);
  assert.deepEqual(cb.temps(d, true), { taille: 8, colonnes: [7, 0, 0], phase: 0, manche: 7, fini: false });
  d = lancer(d, [2], true);
  assert.deepEqual(cb.temps(d, true).colonnes, [8, 0, 0]);
  assert.equal(cb.temps(d, true).phase, 1);
  d = lancer(d, Array(16).fill(1), true);
  assert.equal(cb.temps(d, true).fini, true);
  assert.equal(cb.fin(partie(1, d)), 'temps');
  assert.equal(cb.fin(partie(2, d)), null, 'à plusieurs, il reste des cases');
});

test('Châteaux de Bourgogne (dés) : une région finie rapporte selon sa taille et la phase', () => {
  // Une ville de 3 cases : 8 points en phase I, 6 en phase II, 4 en phase III (exemple de la règle).
  const ville = [[11, 2], [12, 2], [19, 1], [20, 2], [21, 3]];
  const avant = (lancers) => jouer(lancer(debut(2), lancers), 'p1', ville);
  const points = (d) => cb.decompte(d, 'p1', ids(2)).regions.find((r) => r.cases.includes(19)).points;
  assert.equal(points(avant([1])), 8);
  assert.equal(points(avant([2, 2, 2, 2, 2, 1])), 6);
  assert.equal(points(avant([...Array(10).fill(2), 1])), 4);
  // La phase est celle de la dernière case : la ville commencée en phase I et finie en phase II vaut 6.
  let d = jouer(lancer(debut(2), [1]), 'p1', ville.slice(0, 4));
  // Le double qui coche la dernière case de la colonne I se joue encore en phase I : la phase II commence au lancer suivant.
  d = lancer(d, [2, 2, 2, 2, 2]);
  assert.equal(cb.temps(d).phase, 1);
  assert.equal(cb.phaseDe(d, cb.temps(d).manche), 0);
  d = jouer(lancer(d, [1]), 'p1', ville.slice(4));
  assert.equal(points(d), 6);
  assert.deepEqual(cb.decompte(d, 'p1', ids(2)).phases, [11, 6, 0], 'départ 1, pâturage 8 et marchandise du départ vendue 2 en phase I, ville en phase II');
});

test('Châteaux de Bourgogne (dés) : un pâturage compte double (exemple de la règle : 3 + 3 en phase II)', () => {
  let d = jouer(lancer(debut(2), [1]), 'p1', [[11, 3]]);
  assert.equal(cb.total(d, 'p1', ids(2)), 1, 'un pâturage commencé ne rapporte rien');
  d = jouer(lancer(d, [2, 2, 2, 2, 2, 1]), 'p1', [[12, 3]]);
  const r = cb.decompte(d, 'p1', ids(2)).regions.find((x) => x.cases.includes(11));
  assert.deepEqual({ terrain: r.terrain, taille: r.taille, phase: r.phase, points: r.points }, { terrain: 'jaune', taille: 2, phase: 1, points: 6 });
  assert.equal(cb.total(d, 'p1', ids(2)), 9, 'départ 1, pâturage 6, marchandise du château de départ vendue 2');
});

test('Châteaux de Bourgogne (dés) : monastère, mine, fleuve et ville donnent moine, argent, marchandise et ouvrier', () => {
  let d = jouer(lancer(debut(), [1]), 'p1', [[16, 5], [17, 6]]);
  assert.equal(cb.bonus(d, 'p1').marchandise.gagnes, 2, 'le château de départ et le fleuve');
  d = jouer(d, 'p1', [[24, 1], [18, 2]]);
  assert.equal(cb.bonus(d, 'p1').moine.gagnes, 1);
  d = jouer(d, 'p1', [[23, 1]]);
  assert.equal(cb.bonus(d, 'p1').ouvrier.gagnes, 1, 'le château orange donne un ouvrier');
  d = jouer(d, 'p1', [[29, 3], [33, 4]]);
  assert.equal(cb.bonus(d, 'p1').argent.gagnes, 1);
  d = jouer(d, 'p1', [[34, 5]]);
  assert.equal(cb.bonus(d, 'p1').ouvrier.gagnes, 2, 'une ville d’une case');
  // 1 (départ) + fleuve 4 + monastère 4 + château 1 + mine 4 + ville 1.
  assert.equal(cb.total(d, 'p1', ['p1']), 15);
});

test('Châteaux de Bourgogne (dés) : au double sablier, chacun vend ses marchandises : 2 points et un argent chacune', () => {
  let d = lancer(debut(2), [1]);
  d = jouer(d, 'p1', [[16, 5], [17, 6]]);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 2);
  d = lancer(d, [2]);
  const b = cb.bonus(d, 'p1');
  assert.deepEqual([b.marchandise.gagnes, b.marchandise.vendues, b.marchandise.restants, b.argent.gagnes], [2, 2, 0, 2]);
  assert.equal(cb.bonus(d, 'p2').marchandise.vendues, 1, 'p2 vend celle de son château de départ');
  const dec = cb.decompte(d, 'p1', ids(2));
  assert.deepEqual(dec.ventes, [{ phase: 0, nb: 2, points: 4 }]);
  assert.equal(dec.total, 1 + 4 + 4);
  // Une marchandise gagnée pendant la manche du double attend le double suivant.
  d = jouer(d, 'p1', [[5, 2], [0, 5], [1, 6]]);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 1);
  d = lancer(d, [1]);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 1);
  d = lancer(d, [2]);
  assert.equal(cb.bonus(d, 'p1').marchandise.restants, 0);
  assert.equal(cb.decompte(d, 'p1', ids(2)).sommeVentes, 6);
});

// Les six cases bleues, depuis le château de départ 10.
const BLEU = [[16, 5], [17, 6], [5, 1], [0, 5], [1, 6], [24, 1], [25, 5], [30, 6]];

test('Châteaux de Bourgogne (dés) : le premier à finir une couleur prend la grande prime, le suivant la petite', () => {
  let d = lancer(debut(3), [1]);
  d = jouer(d, 'p1', BLEU);
  assert.deepEqual(cb.decompte(d, 'p1', ids(3)).couleurs, [{ terrain: 'bleu', rang: 1, points: 4, phase: 0 }]);
  assert.deepEqual(cb.primes(d, ids(3)).bleu, { p1: 1 });
  d = jouer(lancer(d, [1]), 'p2', BLEU);
  assert.deepEqual(cb.decompte(d, 'p2', ids(3)).couleurs, [{ terrain: 'bleu', rang: 2, points: 2, phase: 0 }]);
  d = jouer(lancer(d, [1]), 'p3', BLEU);
  assert.deepEqual(cb.decompte(d, 'p3', ids(3)).couleurs, []);
  assert.deepEqual(cb.primes(d, ids(3)).bleu, { p1: 1, p2: 2 });
  assert.equal(cb.decompte(d, 'p1', ids(3)).sommeCouleurs, 4);
});

test('Châteaux de Bourgogne (dés) : plusieurs joueurs qui finissent une couleur à la même manche prennent tous la prime', () => {
  let d = lancer(debut(3), [1]);
  d = jouer(d, 'p1', BLEU.slice(0, 7));
  d = jouer(d, 'p2', BLEU.slice(0, 7));
  d = jouer(d, 'p3', BLEU.slice(0, 7));
  d = lancer(d, [1]);
  d = jouer(jouer(d, 'p1', BLEU.slice(7)), 'p2', BLEU.slice(7));
  assert.deepEqual(cb.primes(d, ids(3)).bleu, { p1: 1, p2: 1 });
  d = jouer(lancer(d, [1]), 'p3', BLEU.slice(7));
  assert.deepEqual(cb.primes(d, ids(3)).bleu, { p1: 1, p2: 1, p3: 2 });
  assert.equal(cb.decompte(d, 'p3', ids(3)).sommeCouleurs, 2);
});

test('Châteaux de Bourgogne (dés) : les quatre châteaux marqués, château de départ compris, font la couleur verte', () => {
  let d = lancer(debut(), [1]);
  d = jouer(d, 'p1', [[11, 4], [12, 4], [13, 4], [17, 5], [24, 1], [23, 1], [25, 5]]);
  assert.deepEqual(cb.primes(d, ['p1']).vert, {});
  d = jouer(d, 'p1', [[26, 5]]);
  assert.deepEqual(cb.primes(d, ['p1']).vert, { p1: 1 });
  assert.deepEqual(cb.decompte(d, 'p1', ['p1']).couleurs, [{ terrain: 'vert', rang: 1, points: 3, phase: 0 }]);
});

test('Châteaux de Bourgogne (dés) : en solo, la grande prime en phases I et II, la petite en phase III', () => {
  const solo = (lancers) => cb.decompte(jouer(lancer(debut(), lancers, true), 'p1', BLEU), 'p1', ['p1']).couleurs;
  assert.deepEqual(solo([1]), [{ terrain: 'bleu', rang: 1, points: 4, phase: 0 }]);
  assert.deepEqual(solo(Array(9).fill(1)), [{ terrain: 'bleu', rang: 1, points: 4, phase: 1 }]);
  assert.deepEqual(solo(Array(17).fill(1)), [{ terrain: 'bleu', rang: 2, points: 2, phase: 2 }]);
});

test('Châteaux de Bourgogne (dés) : sans case à remplir, on prend un ouvrier, quatre fois au plus sur le duché A', () => {
  let d = lancer(debut(), [1]);
  for (let k = 1; k <= 4; k += 1) {
    d = cb.ouvrier(d, 'p1');
    assert.equal(cb.bonus(d, 'p1').ouvrier.gagnes, k);
  }
  assert.equal(cb.ouvrier(d, 'p1'), null, 'les quatre autres cercles sont ceux des villes');
  assert.equal(cb.ouvrier(cb.depart(), 'p1'), null, 'pas avant le château de départ');
});

test('Châteaux de Bourgogne (dés) : un bonus utilisé se barre, on n’en barre pas plus qu’on en a', () => {
  let d = cb.choisirDepart(cb.depart(), 'p1', 26);
  assert.equal(cb.utiliser(d, 'p1', 'argent'), null);
  assert.equal(cb.utiliser(d, 'p1', 'marchandise'), null, 'une marchandise se vend, elle ne s’utilise pas');
  d = cb.utiliser(d, 'p1', 'moine');
  assert.deepEqual(cb.bonus(d, 'p1').moine, { gagnes: 1, utilises: 1, restants: 0 });
  assert.equal(cb.utiliser(d, 'p1', 'moine'), null);
  d = cb.utiliser(cb.ouvrier(d, 'p1'), 'p1', 'ouvrier');
  assert.deepEqual(cb.bonus(d, 'p1').ouvrier, { gagnes: 1, utilises: 1, restants: 0 });
});

test('Châteaux de Bourgogne (dés) : la gomme retire le dernier coup, puis le château de départ', () => {
  let d = jouer(lancer(debut(), [1]), 'p1', [[16, 5], [17, 6]]);
  d = cb.ouvrier(d, 'p1');
  d = cb.effacer(d, 'p1');
  assert.equal(cb.bonus(d, 'p1').ouvrier.gagnes, 0);
  d = cb.effacer(d, 'p1');
  assert.deepEqual(cb.feuille(d, 'p1').coups, [[16, 5, 1]]);
  assert.equal(cb.total(d, 'p1', ['p1']), 1);
  d = cb.effacer(d, 'p1');
  assert.equal(cb.feuille(d, 'p1').depart, 10);
  d = cb.effacer(d, 'p1');
  assert.equal(cb.feuille(d, 'p1').depart, null);
  assert.equal(cb.effacer(d, 'p1'), null);
});

test('Châteaux de Bourgogne (dés) : les sous-totaux des trois phases font le total', () => {
  let d = lancer(debut(2), [1]);
  d = jouer(d, 'p1', [[16, 5], [17, 6]]);
  d = lancer(d, [2, 2, 2, 2, 2, 1]);
  d = jouer(d, 'p1', [[11, 3], [12, 3]]);
  d = lancer(d, [2, 2, 2, 2, 2, 1]);
  d = jouer(d, 'p1', [[13, 3]]);
  const dec = cb.decompte(d, 'p1', ids(2));
  // Phase I : départ 1, fleuve 4, vente de 2 marchandises 4. Phase II : pâturage 3 × 2. Phase III : château 1.
  assert.deepEqual(dec.phases, [9, 6, 1]);
  assert.deepEqual([dec.depart, dec.sommeRegions, dec.sommeVentes, dec.sommeCouleurs, dec.total], [1, 11, 4, 0, 16]);
  assert.deepEqual(cb.totaux(partie(2, d)), { p1: 16, p2: 3 });
});

test('Châteaux de Bourgogne (dés) : le plus haut total gagne ; à égalité, le plus de bonus restants', () => {
  let d = lancer(debut(2), [1]);
  d = jouer(d, 'p1', [[16, 5], [17, 6]]);
  d = jouer(d, 'p2', [[16, 5], [17, 6]]);
  d = cb.ouvrier(d, 'p2');
  let r = cb.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: 5, p2: 5 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  d = cb.ouvrier(d, 'p1');
  r = cb.resultat(partie(2, d));
  assert.deepEqual(r.vainqueurs.sort(), ['p1', 'p2']);
  d = jouer(d, 'p1', [[5, 2]]);
  d = jouer(d, 'p1', [[4, 1], [9, 3]]);
  r = cb.resultat(partie(2, d));
  assert.deepEqual(r.vainqueurs.sort(), ['p1', 'p2'], 'rien de plus tant que la ville n’est pas finie');
  d = jouer(d, 'p1', [[15, 4]]);
  r = cb.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: 18, p2: 5 });
  assert.deepEqual(r.vainqueurs, ['p1']);
});

test('Châteaux de Bourgogne (dés) : une feuille abîmée se lit sans erreur', () => {
  const d = { duche: 'Z', tours: [1, 'x', 2, 7], feuilles: { p1: { depart: 16, coups: [[16, 5, 1], 'x', [99, 1, 1], [16, 6, 1], [0, 5, 1]], utilises: { moine: -3, argent: 'x' } }, p2: null } };
  assert.deepEqual(cb.feuille(d, 'p1'), { depart: null, coups: [], utilises: { moine: 0, argent: 0, ouvrier: 0 } });
  assert.equal(cb.total(d, 'p1', ['p1', 'p2']), 0);
  assert.deepEqual(cb.temps(d).colonnes, [3, 0, 0]);
  assert.deepEqual(cb.feuille({}, 'p1'), { depart: null, coups: [], utilises: { moine: 0, argent: 0, ouvrier: 0 } });
  assert.equal(cb.total(undefined, 'p1', ['p1']), 0);
  assert.deepEqual(cb.totaux(partie(2, undefined)), { p1: 0, p2: 0 });
});

test('Châteaux de Bourgogne (dés) : la fiche du catalogue passe à l’écran fait à la main', () => {
  const jeu = fiche('les-chateaux-de-bourgogne-le-jeu-de-des');
  assert.equal(moduleDuJeu(jeu), cb);
  assert.equal(jeu.gabarit, undefined);
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined);
  assert.ok(jeu.theme?.fond);
  assert.deepEqual(cb.joueurs, [1, 5]);
  assert.equal(refusTablee(jeu, table(1)), null);
  assert.equal(refusTablee(jeu, table(6)), 'Les Châteaux de Bourgogne : Le Jeu de Dés se joue de 1 à 5 joueurs.');
  assert.deepEqual(optionsDuJeu(jeu), []);
  const rappel = rappelDuJeu(jeu);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 4);
  for (const l of rappel.lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, 'pas de tiret long');
});

test('Châteaux de Bourgogne (dés) : les six terrains restent lisibles sur la feuille', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_DUCHE } = await import('../js/jeux/themes.js');
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  for (const t of TERRAINS) {
    const teinte = COULEURS_DUCHE.terrains[t.id];
    assert.ok(contraste(teinte, COULEURS_DUCHE.fond) >= 1.6, `${t.nom} : la case sur le fond du duché`);
    assert.ok(css.includes(teinte), `${t.nom} : même couleur dans css/jeux.css`);
  }
  // Le compte d'un bonus et l'avancement d'une couleur s'écrivent à l'encre sur la couleur du terrain.
  for (const t of TERRAINS) assert.ok(contraste(COULEURS_DUCHE.encre, COULEURS_DUCHE.terrains[t.id]) >= 3, `${t.nom} : l'encre sur la couleur`);
  assert.ok(contraste(COULEURS_DUCHE.encre, COULEURS_DUCHE.blanc) >= 7, 'le nombre dans sa case blanche');
  assert.ok(contraste(COULEURS_DUCHE.encre, COULEURS_DUCHE.parchemin) >= 7, 'les textes des zones de score');
  for (const c of [COULEURS_DUCHE.fond, COULEURS_DUCHE.parchemin, COULEURS_DUCHE.encre]) assert.ok(css.includes(c), `${c} dans css/jeux.css`);
});
