// Lot B de l'étape 7, dés et feuilles : Yam's, Qwixx, Très Futé !, King of Tokyo et King of New York.
// Les cas viennent des règles vérifiées (voir le journal de bord), de la feuille de Très Futé photographiée par Yanis
// et des maquettes qu'il a acceptées le 12 décembre 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { kingOfTokyo, kingOfNewYork, BOITES_KING, VIE_MAX } from '../js/jeux/king-of-tokyo.js';
import { yams, CASES_YAMS } from '../js/jeux/yams.js';
import { qwixx, RANGS_QWIXX, BAREME_QWIXX } from '../js/jeux/qwixx.js';
import { tresFute, nbManches, primesGagnees, feuilleDe, violetPermis, GRILLE_JAUNE, GRILLE_BLEUE, PRIMES_RANGS_JAUNE, PRIMES_RANGS_BLEU,
  PRIMES_VERTES, PRIMES_ORANGE, PRIMES_VIOLETTES } from '../js/jeux/tres-fute.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });

// --- King of Tokyo et King of New York ---

test('King of Tokyo : un monstre commence à 10 de vie et 0 point ; les compteurs restent dans leurs bornes', () => {
  let d = kingOfTokyo.depart();
  assert.deepEqual(kingOfTokyo.monstre(d, 'p1'), { points: 0, vie: 10 });
  assert.equal(kingOfTokyo.changer(d, 'p1', 'points', -1), null);
  assert.equal(kingOfTokyo.changer(d, 'p1', 'vie', 1), null, 'pas plus de 10 de vie sans carte');
  d = kingOfTokyo.changer(d, 'p1', 'vie', 1, { auDela: true });
  assert.equal(kingOfTokyo.monstre(d, 'p1').vie, 11);
  d = kingOfTokyo.changer(d, 'p1', 'vie', 1, { auDela: true });
  assert.equal(kingOfTokyo.changer(d, 'p1', 'vie', 1, { auDela: true }), null, `pas plus de ${VIE_MAX}`);
  d = kingOfTokyo.changer(d, 'p1', 'vie', -1);
  assert.equal(kingOfTokyo.monstre(d, 'p1').vie, 11);
  for (let i = 0; i < 25; i += 1) d = kingOfTokyo.changer(d, 'p1', 'points', 1) ?? d;
  assert.equal(kingOfTokyo.monstre(d, 'p1').points, 20);
  assert.deepEqual(kingOfTokyo.monstre(d, 'p2'), { points: 0, vie: 10 }, 'les autres monstres ne bougent pas');
});

test('King of Tokyo : gagne le monstre en vie à 20 points, ou le dernier debout', () => {
  // la maquette : Camille 14 et 6, Hugo 8 et K.-O., Inès 17 et 3, Yanis 11 et 9
  const maquette = { monstres: { p1: { points: 14, vie: 6 }, p2: { points: 8, vie: 0 }, p3: { points: 17, vie: 3 }, p4: { points: 11, vie: 9 } } };
  const p = partie(4, maquette);
  assert.deepEqual(kingOfTokyo.enLice(p), ['p1', 'p3', 'p4']);
  assert.equal(kingOfTokyo.finie(p), false);
  // arrêtée avant la fin : le monstre en vie qui a le plus de points gagne ; l'éliminé est dernier
  let r = kingOfTokyo.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p3']);
  assert.deepEqual(r.scores, { p1: 14, p2: 8, p3: 17, p4: 11 });
  assert.deepEqual(r.rangs, { p3: 1, p1: 2, p4: 3, p2: 4 });
  // 20 points et en vie
  const vingt = partie(4, { monstres: { ...maquette.monstres, p3: { points: 20, vie: 3 } } });
  assert.equal(kingOfTokyo.finie(vingt), true);
  assert.deepEqual(kingOfTokyo.resultat(vingt).vainqueurs, ['p3']);
  // dernier debout, même avec moins de points qu'un éliminé
  const dernier = partie(3, { monstres: { p1: { points: 18, vie: 0 }, p2: { points: 3, vie: 2 }, p3: { points: 9, vie: 0 } } });
  assert.equal(kingOfTokyo.finie(dernier), true);
  r = kingOfTokyo.resultat(dernier);
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p1: 2, p3: 3 });
  // un monstre à 20 points mais éliminé ne gagne pas
  const mort = partie(2, { monstres: { p1: { points: 20, vie: 0 }, p2: { points: 5, vie: 1 } } });
  assert.deepEqual(kingOfTokyo.resultat(mort).vainqueurs, ['p2']);
});

test('King of Tokyo : si tous les monstres sont éliminés, la partie ne se termine pas', () => {
  const p = partie(2, { monstres: { p1: { vie: 0 }, p2: { vie: 0 } } });
  assert.match(kingOfTokyo.blocage(p), /personne ne gagne/);
  assert.throws(() => kingOfTokyo.resultat(p));
});

test('King of New York : le même décompte, sous son propre nom', () => {
  assert.equal(kingOfNewYork.id, 'king-of-new-york');
  assert.deepEqual(BOITES_KING.map((b) => b.id), ['king-of-tokyo', 'king-of-new-york']);
  const p = partie(2, { monstres: { p1: { points: 20, vie: 4 } } });
  assert.deepEqual(kingOfNewYork.resultat(p).vainqueurs, ['p1']);
});

// --- Yam's ---

test('Yam’s : chaque case propose ses scores possibles', () => {
  const choix = (id) => CASES_YAMS.find((c) => c.id === id).choix;
  assert.deepEqual(choix('as'), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(choix('six'), [0, 6, 12, 18, 24, 30]);
  assert.deepEqual(choix('full'), [0, 25]);
  assert.deepEqual(choix('petite'), [0, 30]);
  assert.deepEqual(choix('grande'), [0, 40]);
  assert.deepEqual(choix('yam'), [0, 50]);
  assert.equal(choix('brelan').length, 27); // barré, puis 5 à 30
  assert.deepEqual([choix('brelan')[0], choix('brelan')[1], choix('brelan').at(-1)], [0, 5, 30]);
  assert.deepEqual([choix('chance')[0], choix('chance').at(-1)], [5, 30], 'la chance ne se barre pas');
  assert.deepEqual([choix('plus')[0], choix('moins').at(-1)], [5, 30]);
});

test('Yam’s : la maquette (haut 33, bas 96, total 129) et le bonus à 63', () => {
  const feuille = { as: 3, deux: 6, trois: 9, cinq: 15, brelan: 22, carre: 0, full: 25, petite: 30, chance: 19 };
  let d = { ...yams.depart(), feuilles: { p1: feuille } };
  assert.equal(yams.haut(d, 'p1'), 33);
  assert.equal(yams.bonus(d, 'p1'), 0);
  assert.equal(yams.bas(d, 'p1'), 96);
  assert.equal(yams.total(d, 'p1'), 129);
  assert.equal(yams.remplies(d, 'p1'), 9);
  assert.equal(yams.nbTours(d), 13);
  // 33 + 12 + 18 = 63 : le bonus tombe à 63 tout juste
  d = yams.ecrire(d, 'p1', 'quatre', 12);
  d = yams.ecrire(d, 'p1', 'six', 18);
  assert.equal(yams.haut(d, 'p1'), 63);
  assert.equal(yams.bonus(d, 'p1'), 35);
  assert.equal(yams.total(d, 'p1'), 63 + 35 + 96);
  // à 62, pas de bonus
  d = yams.ecrire(d, 'p1', 'as', 2);
  assert.equal(yams.bonus(d, 'p1'), 0);
});

test('Yam’s : un score impossible est refusé ; une case se vide', () => {
  const d = yams.depart();
  assert.equal(yams.ecrire(d, 'p1', 'six', 7), null);
  assert.equal(yams.ecrire(d, 'p1', 'full', 20), null);
  assert.equal(yams.ecrire(d, 'p1', 'chance', 0), null);
  assert.equal(yams.ecrire(d, 'p1', 'plus', 20), null, 'pas de Plus sans la variante');
  const e = yams.ecrire(d, 'p1', 'yam', 50);
  assert.equal(yams.valeur(e, 'p1', 'yam'), 50);
  assert.equal(yams.valeur(yams.ecrire(e, 'p1', 'yam', null), 'p1', 'yam'), null);
  assert.deepEqual(d, yams.depart(), 'le détail de départ n’est pas modifié');
});

test('Yam’s avec Plus et Moins : 15 cases ; les deux lignes comptent si le Plus dépasse le Moins', () => {
  let d = yams.depart({ plusMoins: 'oui' });
  assert.equal(yams.nbTours(d), 15);
  assert.deepEqual(yams.optionsDe(d), { plusMoins: 'oui' });
  assert.deepEqual(yams.optionsDe(yams.depart()), { plusMoins: 'non' });
  // la maquette : 129 points et un Moins de 11, qui compte en attendant le Plus
  d = { ...d, feuilles: { p1: { as: 3, deux: 6, trois: 9, cinq: 15, brelan: 22, carre: 0, full: 25, petite: 30, chance: 19, moins: 11 } } };
  assert.equal(yams.total(d, 'p1'), 140);
  assert.equal(yams.total(yams.ecrire(d, 'p1', 'plus', 12), 'p1'), 129 + 23);
  const egal = yams.ecrire(d, 'p1', 'plus', 11);
  assert.equal(yams.total(egal, 'p1'), 129, 'un Plus égal au Moins annule les deux');
  assert.equal(yams.plusMoinsAnnules(egal, 'p1'), true);
  assert.equal(yams.total(yams.ecrire(d, 'p1', 'plus', 7), 'p1'), 129);
});

test('Yam’s : la partie se termine feuilles pleines ; égalité partagée', () => {
  const pleine = (as) => Object.fromEntries(CASES_YAMS.filter((c) => c.partie !== 'milieu').map((c) => [c.id, c.id === 'as' ? as : c.choix[1]]));
  const p = partie(3, { ...yams.depart(), feuilles: { p1: pleine(1), p2: pleine(1), p3: { as: 1 } } });
  assert.match(yams.blocage(p), /12 cases/);
  assert.throws(() => yams.resultat(p));
  assert.deepEqual(yams.incomplets(p), ['p3']);
  // arrêtée avant la fin : les cases vides valent zéro
  const r = yams.resultat(p, { incomplet: true });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
  const finie = partie(2, { ...yams.depart(), feuilles: { p1: pleine(1), p2: pleine(2) } });
  assert.equal(yams.blocage(finie), null);
  assert.deepEqual(yams.resultat(finie).vainqueurs, ['p2']);
});

// --- Qwixx ---

const cocherTout = (d, id, rang, nombres) => nombres.reduce((detail, n) => { const suite = qwixx.cocher(detail, id, rang, n); assert.ok(suite, `${rang} ${n}`); return suite; }, d);

test('Qwixx : quatre rangs de onze nombres, le barème de la feuille', () => {
  assert.deepEqual(RANGS_QWIXX.map((r) => [r.id, r.nombres[0], r.nombres.at(-1), r.nombres.length]), [['rouge', 2, 12, 11], ['jaune', 2, 12, 11], ['vert', 12, 2, 11], ['bleu', 12, 2, 11]]);
  assert.deepEqual(BAREME_QWIXX, [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78]);
});

test('Qwixx : la maquette (15 + 6 + 36 + 3 - 5 = 55)', () => {
  let d = qwixx.depart();
  d = cocherTout(d, 'p1', 'rouge', [2, 3, 5, 6, 8]);
  d = cocherTout(d, 'p1', 'jaune', [4, 5, 9]);
  d = cocherTout(d, 'p1', 'vert', [12, 11, 10, 8, 7, 5, 2]);
  d = cocherTout(d, 'p1', 'bleu', [11, 9]);
  d = qwixx.manquer(d, 'p1', 1);
  assert.deepEqual(qwixx.decompte(d, 'p1'), { rouge: 15, jaune: 6, vert: 36, bleu: 3, manques: 5, total: 55 });
  assert.equal(qwixx.croix(d, 'p1', 'vert'), 8, 'le cadenas compte pour une croix');
  assert.deepEqual(qwixx.fermes(d), ['vert']);
  assert.equal(qwixx.etat(d, 'p1', 'rouge', 4), 'passee');
  assert.equal(qwixx.etat(d, 'p1', 'rouge', 8), 'cochee');
  assert.equal(qwixx.etat(d, 'p1', 'rouge', 9), 'libre');
  assert.equal(qwixx.etat(d, 'p1', 'bleu', 12), 'passee');
});

test('Qwixx : on coche de gauche à droite ; le dernier nombre demande cinq croix', () => {
  let d = cocherTout(qwixx.depart(), 'p1', 'rouge', [5, 7]);
  assert.equal(qwixx.cocher(d, 'p1', 'rouge', 6), null, 'un nombre passé ne se coche plus');
  assert.equal(qwixx.cocher(d, 'p1', 'rouge', 7), null, 'déjà coché');
  assert.equal(qwixx.etat(d, 'p1', 'rouge', 12), 'trop-tot');
  assert.equal(qwixx.cocher(d, 'p1', 'rouge', 12), null);
  d = cocherTout(d, 'p1', 'rouge', [8, 9, 10]);
  assert.equal(qwixx.etat(d, 'p1', 'rouge', 12), 'libre');
  d = qwixx.cocher(d, 'p1', 'rouge', 12);
  assert.equal(qwixx.aLeCadenas(d, 'p1', 'rouge'), true);
  assert.equal(qwixx.points(d, 'p1', 'rouge'), BAREME_QWIXX[7]);
  // vert et bleu descendent : le dernier nombre est le 2
  assert.equal(qwixx.etat(qwixx.depart(), 'p1', 'vert', 2), 'trop-tot');
});

test('Qwixx : un rang fermé l’est pour tout le monde, sauf pour cocher le dernier nombre sur le même lancer', () => {
  let d = cocherTout(qwixx.depart(), 'p2', 'bleu', [12, 10, 9, 7, 5]);
  d = cocherTout(d, 'p1', 'bleu', [12, 11, 10, 9, 8, 2]);
  assert.deepEqual(qwixx.fermes(d), ['bleu']);
  assert.equal(qwixx.etat(d, 'p2', 'bleu', 4), 'ferme');
  assert.equal(qwixx.cocher(d, 'p2', 'bleu', 4), null);
  assert.equal(qwixx.etat(d, 'p3', 'bleu', 12), 'ferme');
  assert.equal(qwixx.etat(d, 'p3', 'bleu', 2), 'trop-tot');
  // p2 a cinq croix : il peut encore cocher le 2 et prendre lui aussi le cadenas
  const deux = qwixx.cocher(d, 'p2', 'bleu', 2);
  assert.ok(deux);
  assert.equal(qwixx.croix(deux, 'p2', 'bleu'), 7);
  // un rang ouvert reste libre
  assert.equal(qwixx.etat(d, 'p2', 'rouge', 2), 'libre');
});

test('Qwixx : seule la dernière croix d’un rang se retire ; retirer le dernier nombre rouvre le rang', () => {
  let d = cocherTout(qwixx.depart(), 'p1', 'jaune', [2, 3, 4, 5, 6, 12]);
  assert.equal(qwixx.decocher(d, 'p1', 'jaune', 4), null);
  assert.equal(qwixx.decocher(d, 'p1', 'rouge', 2), null);
  d = qwixx.decocher(d, 'p1', 'jaune', 12);
  assert.deepEqual(qwixx.fermes(d), []);
  assert.equal(qwixx.croix(d, 'p1', 'jaune'), 5);
  d = qwixx.decocher(d, 'p1', 'jaune', 6);
  assert.deepEqual(qwixx.coches(d, 'p1', 'jaune'), [2, 3, 4, 5]);
});

test('Qwixx : la partie finit à deux rangs fermés ou au quatrième coup manqué', () => {
  let d = cocherTout(qwixx.depart(), 'p1', 'rouge', [2, 3, 4, 5, 6, 12]);
  assert.equal(qwixx.fin(partie(2, d)), null);
  d = cocherTout(d, 'p2', 'vert', [12, 11, 10, 9, 8, 2]);
  assert.equal(qwixx.fin(partie(2, d)), 'rangs');
  let m = qwixx.manquer(qwixx.depart(), 'p2', 3);
  assert.equal(qwixx.fin(partie(2, m)), null);
  m = qwixx.manquer(m, 'p2', 4);
  assert.equal(qwixx.fin(partie(2, m)), 'manques');
  assert.equal(qwixx.manques(qwixx.manquer(m, 'p2', 9), 'p2'), 4);
  assert.equal(qwixx.total(m, 'p2'), -20);
  const r = qwixx.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: 28, p2: 28 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
});

// --- Très Futé ! ---

test('Très Futé : la feuille photographiée par Yanis', () => {
  assert.deepEqual(GRILLE_JAUNE, [3, 6, 5, null, 2, 1, null, 5, 1, null, 2, 4, null, 3, 4, 6]);
  assert.deepEqual(GRILLE_BLEUE, [null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(PRIMES_RANGS_JAUNE, ['xB', 'o4', 'xG', 'renard']);
  assert.deepEqual(PRIMES_RANGS_BLEU, ['o5', 'xJ', 'renard']);
  // cinq renards en tout
  const toutes = [...PRIMES_RANGS_JAUNE, ...PRIMES_RANGS_BLEU, ...Object.values(PRIMES_VERTES), ...Object.values(PRIMES_ORANGE), ...Object.values(PRIMES_VIOLETTES)];
  assert.equal(toutes.filter((p) => p === 'renard').length, 5);
  assert.deepEqual([nbManches(1), nbManches(2), nbManches(3), nbManches(4)], [6, 6, 5, 4]);
});

test('Très Futé : la maquette (jaune 10, bleu 7, vert 28, orange 23, violet 11, un renard de 7 : 86)', () => {
  const d = { manche: 3, feuilles: { p1: { jaune: [0, 1, 2, 4, 8], bleu: [5, 6, 7, 8], vert: 7, orange: [4, 3, 6, 5], violet: [2, 4, 5], relances: 2, plus: 1 } } };
  assert.deepEqual(tresFute.decompte(d, 'p1'), { jaune: 10, bleu: 7, vert: 28, orange: 23, violet: 11, renards: 1, renard: 7, total: 86 });
  // relances : manches 1 et 3, orange 3, violet 3 ; dés en plus : manche 2, vert 4
  assert.deepEqual(tresFute.piste(d, 'p1', 'relances'), { gagnes: 4, utilises: 2, restants: 2 });
  assert.deepEqual(tresFute.piste(d, 'p1', 'plus'), { gagnes: 2, utilises: 1, restants: 1 });
});

test('Très Futé : une zone à zéro annule les renards ; l’orange double et triple', () => {
  const d = { manche: 1, feuilles: { p1: { vert: 7 } } };
  assert.deepEqual(tresFute.decompte(d, 'p1'), { jaune: 0, bleu: 0, vert: 28, orange: 0, violet: 0, renards: 1, renard: 0, total: 28 });
  const orange = { manche: 1, feuilles: { p1: { orange: [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5] } } };
  // 1 + 2 + 3 + 4×2 + 5 + 6 + 1×2 + 2 + 3×2 + 4 + 5×3 = 54
  assert.equal(tresFute.decompte(orange, 'p1').orange, 54);
});

test('Très Futé : le violet monte, sauf après un 6', () => {
  const f = (violet) => feuilleDe({ feuilles: { p1: { violet } } }, 'p1');
  assert.equal(violetPermis(f([]), 1), true);
  assert.equal(violetPermis(f([3]), 3), false);
  assert.equal(violetPermis(f([3]), 2), false);
  assert.equal(violetPermis(f([3]), 4), true);
  assert.equal(violetPermis(f([3, 6]), 1), true);
  assert.equal(violetPermis(f([3]), 7), false);
  assert.equal(tresFute.marquer({ manche: 1, feuilles: { p1: { violet: [5] } } }, 'p1', { zone: 'violet', de: 4 }), null);
});

test('Très Futé : une ligne jaune complète inscrit seule sa prime ; les primes s’enchaînent', () => {
  // rang 2 du jaune (2, 1, X, 5) : un 4 orange
  let d = tresFute.depart();
  for (const i of [4, 5]) d = tresFute.marquer(d, 'p1', { zone: 'jaune', i }).detail;
  let coup = tresFute.marquer(d, 'p1', { zone: 'jaune', i: 7 });
  assert.deepEqual(coup.primes, ['o4']);
  assert.deepEqual(feuilleDe(coup.detail, 'p1').orange, [4]);
  // colonne du bleu (3, 7, 11) : un 6 violet ; avec deux violets déjà inscrits, ce 6 est la case 3 : une relance
  d = { manche: 1, feuilles: { p1: { bleu: [3, 7], violet: [1, 2] } } };
  coup = tresFute.marquer(d, 'p1', { zone: 'bleu', somme: 11 });
  assert.deepEqual(coup.primes, ['v6', 'relance']);
  assert.deepEqual(feuilleDe(coup.detail, 'p1').violet, [1, 2, 6]);
  assert.equal(tresFute.piste(coup.detail, 'p1', 'relances').gagnes, 2); // manche 1 et violet 3
  // rang 3 du jaune : une croix verte, inscrite seule
  d = { manche: 1, feuilles: { p1: { jaune: [8, 10], vert: 3 } } };
  coup = tresFute.marquer(d, 'p1', { zone: 'jaune', i: 11 });
  assert.deepEqual(coup.primes, ['xG', 'plus']); // la croix verte atteint la case 4 : un dé en plus
  assert.equal(feuilleDe(coup.detail, 'p1').vert, 4);
});

test('Très Futé : une croix jaune ou bleue gagnée attend d’être placée', () => {
  // rang 1 du jaune (3, 6, 5, X) : une croix bleue
  let d = { manche: 1, feuilles: { p1: { jaune: [0, 1] } } };
  let coup = tresFute.marquer(d, 'p1', { zone: 'jaune', i: 2 });
  assert.deepEqual(coup.primes, ['xB']);
  assert.deepEqual(feuilleDe(coup.detail, 'p1').primes, ['xB']);
  // une croix verte ne l'honore pas ; une croix bleue, si
  d = tresFute.marquer(coup.detail, 'p1', { zone: 'vert' }).detail;
  assert.deepEqual(feuilleDe(d, 'p1').primes, ['xB']);
  d = tresFute.marquer(d, 'p1', { zone: 'bleu', somme: 9 }).detail;
  assert.deepEqual(feuilleDe(d, 'p1').primes, []);
  // une prime peut aussi s'abandonner
  const oubli = tresFute.oublierPrime(coup.detail, 'p1', 0);
  assert.deepEqual(feuilleDe(oubli, 'p1').primes, []);
  assert.equal(tresFute.oublierPrime(oubli, 'p1', 0), null);
});

test('Très Futé : une case déjà cochée, une case imprimée ou une rangée pleine se refusent', () => {
  const d = { manche: 1, feuilles: { p1: { jaune: [0], bleu: [7], vert: 11, orange: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } } };
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'jaune', i: 0 }), null);
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'jaune', i: 3 }), null, 'case imprimée');
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'bleu', somme: 7 }), null);
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'bleu', somme: 13 }), null);
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'vert' }), null);
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'orange', de: 3 }), null);
  assert.equal(tresFute.marquer(d, 'p1', { zone: 'orange', de: 0 }), null);
});

test('Très Futé : retirer une marque ; utiliser et rendre une relance', () => {
  let d = { manche: 1, feuilles: { p1: { jaune: [0, 5], bleu: [4], vert: 2, orange: [3, 5], violet: [2] } } };
  d = tresFute.retirer(d, 'p1', { zone: 'jaune', i: 5 });
  d = tresFute.retirer(d, 'p1', { zone: 'bleu', somme: 4 });
  d = tresFute.retirer(d, 'p1', { zone: 'vert' });
  d = tresFute.retirer(d, 'p1', { zone: 'orange' });
  d = tresFute.retirer(d, 'p1', { zone: 'violet' });
  const f = feuilleDe(d, 'p1');
  assert.deepEqual([f.jaune, f.bleu, f.vert, f.orange, f.violet], [[0], [], 1, [3], []]);
  assert.equal(tresFute.retirer(d, 'p1', { zone: 'violet' }), null);
  assert.equal(tresFute.retirer(d, 'p1', { zone: 'jaune', i: 9 }), null);
  // une relance gagnée à la manche 1
  assert.equal(tresFute.utiliser(d, 'p1', 'plus'), null, 'pas de dé en plus avant la manche 2');
  d = tresFute.utiliser(d, 'p1', 'relances');
  assert.deepEqual(tresFute.piste(d, 'p1', 'relances'), { gagnes: 1, utilises: 1, restants: 0 });
  assert.equal(tresFute.utiliser(d, 'p1', 'relances'), null);
  d = tresFute.utiliser(d, 'p1', 'relances', -1);
  assert.equal(tresFute.piste(d, 'p1', 'relances').restants, 1);
});

test('Très Futé : chaque manche apporte sa prime à tous les joueurs', () => {
  let p = partie(4, tresFute.depart());
  assert.equal(tresFute.nbManches(p), 4);
  assert.equal(tresFute.piste(p.detail, 'p3', 'relances').gagnes, 1);
  let suite = tresFute.mancheSuivante(p);
  assert.equal(suite.prime, 'plus');
  assert.equal(tresFute.piste(suite.detail, 'p3', 'plus').gagnes, 1);
  p = { ...p, detail: suite.detail };
  suite = tresFute.mancheSuivante(p);
  assert.equal(suite.prime, 'relance');
  p = { ...p, detail: suite.detail };
  // manche 4 : une croix ou un 6 au choix, à placer par chacun
  suite = tresFute.mancheSuivante(p);
  assert.equal(suite.prime, 'x6');
  for (const id of ['p1', 'p2', 'p3', 'p4']) assert.deepEqual(feuilleDe(suite.detail, id).primes, ['x6']);
  p = { ...p, detail: suite.detail };
  assert.equal(tresFute.derniereManche(p), true);
  assert.equal(tresFute.mancheSuivante(p), null);
  // un 6 orange honore « croix ou 6 » ; un 3 orange, non
  const trois = tresFute.marquer(p.detail, 'p1', { zone: 'orange', de: 3 }).detail;
  assert.deepEqual(feuilleDe(trois, 'p1').primes, ['x6']);
  const six = tresFute.marquer(p.detail, 'p1', { zone: 'orange', de: 6 }).detail;
  assert.deepEqual(feuilleDe(six, 'p1').primes, []);
  // à trois joueurs : cinq manches, la cinquième sans prime
  assert.equal(tresFute.nbManches(partie(3, tresFute.depart())), 5);
  assert.equal(tresFute.mancheSuivante(partie(3, { manche: 4, feuilles: {} })).prime, null);
});

test('Très Futé : à égalité, le meilleur score sur une seule zone départage', () => {
  // 28 points chacun : p1 par le vert seul (28), p2 par le bleu (22) et le vert (6)
  const p = partie(3, { manche: 1, feuilles: { p1: { vert: 7 }, p2: { bleu: [2, 3, 4, 5, 6, 7, 8], vert: 3 }, p3: { vert: 7 } } });
  const r = tresFute.resultat(p);
  assert.deepEqual(r.scores, { p1: 28, p2: 28, p3: 28 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p3']);
  assert.deepEqual(r.rangs, { p1: 1, p3: 1, p2: 3 });
});

test('Très Futé : les primes d’une feuille vide à la manche 1', () => {
  assert.deepEqual(primesGagnees(feuilleDe({}, 'p1'), 1), { 'manche:1': 'relance' });
});

// --- Branchement ---

test('lot B : chaque jeu a son module, ses bornes de tablée et un rappel sans tiret long', () => {
  const jeux = [
    ['yam-s-yahtzee', 'Yam’s / Yahtzee', 1, 8], ['qwixx', 'Qwixx', 2, 5], ['tres-fute', 'Très Futé !', 1, 4],
    ['king-of-tokyo', 'King of Tokyo', 2, 6], ['king-of-new-york', 'King of New York', 2, 6],
  ];
  for (const [id, nom, min, max] of jeux) {
    const jeu = { id, nom };
    assert.equal(moduleDuJeu(jeu).id, id);
    assert.equal(refusTablee(jeu, table(min)), null, `${id} à ${min}`);
    assert.equal(refusTablee(jeu, table(max)), null, `${id} à ${max}`);
    assert.ok(refusTablee(jeu, table(max + 1)), `${id} à ${max + 1}`);
    if (min > 1) assert.ok(refusTablee(jeu, table(min - 1)), `${id} à ${min - 1}`);
    const rappel = rappelDuJeu(jeu);
    assert.equal(rappel.verifie, true);
    assert.ok(rappel.lignes.length >= 3);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `${id} : tiret long dans le rappel`);
  }
});

test('lot B : Yam’s propose Plus et Moins au lancement et le garde pour rejouer', () => {
  const jeu = { id: 'yam-s-yahtzee', nom: 'Yam’s / Yahtzee' };
  assert.deepEqual(optionsDuJeu(jeu).map((o) => o.id), ['plusMoins']);
  const { module, detail } = departDuJeu(jeu, 4, { plusMoins: 'oui' });
  assert.equal(module.id, 'yam-s-yahtzee');
  assert.equal(detail.plusMoins, true);
  assert.deepEqual(optionsDe({ module: 'yam-s-yahtzee', detail }), { plusMoins: 'oui' });
  assert.equal(departDuJeu(jeu, 4).detail.plusMoins, false);
});

test('lot B : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { THEMES, COULEURS_QWIXX, COULEURS_TRES_FUTE, COULEURS_KING, COULEURS_YAMS } = await import('../js/jeux/themes.js');
  for (const id of ['yam-s-yahtzee', 'qwixx', 'tres-fute', 'king-of-tokyo', 'king-of-new-york']) {
    const t = THEMES[id];
    assert.ok(t, id);
    assert.ok(contraste(t.texte, t.fond) >= 7, `${id} : texte`);
    assert.ok(contraste(t.second, t.fond) >= 4.5, `${id} : second`);
    assert.ok(contraste(t.second, t.surface) >= 4.5, `${id} : second sur surface`);
    assert.ok(contraste(t.surPlein, t.plein) >= 4.5, `${id} : bouton plein`);
  }
  // Yam's : le chiffre noir sur le dé ivoire
  assert.ok(contraste(COULEURS_YAMS.points, COULEURS_YAMS.ivoire) >= 7);
  // Qwixx : [bandeau, case, chiffre de la case, encre sur le bandeau]
  for (const [rang, [bandeau, pale, chiffre, sur]] of Object.entries(COULEURS_QWIXX)) {
    assert.ok(contraste(chiffre, pale) >= 4.5, `Qwixx, ${rang} : chiffre`);
    assert.ok(contraste(sur, bandeau) >= 4.5, `Qwixx, ${rang} : points`);
    assert.ok(contraste('#16181D', pale) >= 7, `Qwixx, ${rang} : croix`);
  }
  // Très Futé : encre sombre sur chaque couleur de zone, chiffre sombre sur la case
  for (const zone of ['jaune', 'bleu', 'vert', 'orange', 'violet']) {
    assert.ok(contraste(COULEURS_TRES_FUTE.encre, COULEURS_TRES_FUTE[zone][0]) >= 4.5, `Très Futé, ${zone}`);
    assert.ok(contraste(COULEURS_TRES_FUTE[zone][0], COULEURS_TRES_FUTE[zone][1]) >= 3, `Très Futé, ${zone} : cadre`);
  }
  assert.ok(contraste(COULEURS_TRES_FUTE.encre, COULEURS_TRES_FUTE.case) >= 7);
  assert.ok(contraste(COULEURS_TRES_FUTE.fois, COULEURS_TRES_FUTE.case) >= 4.5);
  // King : l'encre sur l'étoile, le blanc sur le cœur (grands chiffres)
  assert.ok(contraste(COULEURS_KING.encre, COULEURS_KING.etoile) >= 7);
  assert.ok(contraste('#FFFFFF', COULEURS_KING.coeur) >= 3);
});
