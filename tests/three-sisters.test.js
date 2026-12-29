// Étape 12, famille 3 : Three Sisters, la feuille entière (jardin, vivaces, rucher, verger, remise, réserves).
// Feuille relue le 29 décembre 2026 sur les dessins de la règle de l'éditeur (Motor City Gameworks / 25th Century Games,
// PDF anglais, regardé à 500 % avec le navigateur de Claude) : le jardin entier page 5, la zone 1 page 7, la tulipe page 8,
// le rucher et le verger page 9, la remise page 10, les marchandises et le compost page 5, les manches page 6.
// Les règles viennent du texte de la même règle. Ses exemples chiffrés servent de tests : l'arrosage de Lilly (page 7),
// les marchandises d'Emma (page 11), le total de LJ (page 6, dont la règle ne donne que les cinq sous-totaux).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { threeSisters as ts, PIEDS, COURGES, VIVACES, RUCHER, FRUITS, OUTILS, MANCHES, MARCHE, MARCHANDISES_MAX, COMPOST_MAX, piedsDe, courgesDe, palierDuMarche } from '../js/jeux/three-sisters.js';
import { moduleDuJeu, rappelDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const avec = (feuille, id = 'p1') => ({ manche: 1, feuilles: { [id]: feuille } });
const f = (d, id = 'p1') => ts.feuille(d, id);
const tries = (liste) => [...liste].sort();
// Joue une suite de coups sur la feuille de p1 ; chaque coup doit être accepté.
function suite(d, ...coups) {
  for (const [nom, ...args] of coups) {
    const apres = ts[nom](d, 'p1', ...args);
    assert.ok(apres, `coup refusé : ${nom} ${args.join(' ')}`);
    d = apres;
  }
  return d;
}
const fois = (n, coup) => Array.from({ length: n }, () => coup);
// Un tableau de 24 ou de 12 niveaux, vide sauf aux rangs donnés.
const niveaux = (taille, valeurs) => Array.from({ length: taille }, (_, i) => valeurs[i] ?? 0);

test('Three Sisters, la feuille : vingt-quatre pieds de maïs et de haricots, de trois à cinq par zone', () => {
  assert.equal(PIEDS.length, 24);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((z) => piedsDe(z).length), [3, 5, 4, 3, 5, 4]);
  assert.deepEqual(piedsDe(1), [0, 1, 2]);
  assert.deepEqual(piedsDe(2), [3, 4, 5, 6, 7]);
  assert.deepEqual(piedsDe(6), [20, 21, 22, 23]);
});

test('Three Sisters, la feuille : la ronde des douze courges et les vivaces qui les relient', () => {
  assert.equal(COURGES.length, 12);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((z) => COURGES.filter((c) => c.zone === z).length), [3, 1, 2, 3, 1, 2]);
  assert.deepEqual(COURGES.map((c) => c.cases), [1, 4, 2, 3, 4, 3, 1, 2, 4, 3, 4, 3]);
  assert.equal(COURGES.reduce((s, c) => s + c.cases, 0), 34);
  // Marchandises à la récolte : 1 pour une courge d'une ou de deux cases, 2 pour trois cases, 3 pour quatre.
  assert.deepEqual(COURGES.map((c) => c.marchandises), [1, 3, 1, 2, 3, 2, 1, 1, 3, 2, 3, 2]);
  // Chaque vivace relie deux paires de courges voisines.
  const liens = COURGES.map((c) => c.lien);
  for (const v of VIVACES) assert.equal(liens.filter((l) => l === v.id).length, 2, v.id);
  // La zone 1, lue en grand page 7 : de bas en haut à gauche 4 cases, crocus, 3 cases, hortensia, puis 1 case en haut.
  assert.deepEqual(courgesDe(1), [10, 11, 0]);
  assert.deepEqual(courgesDe(1).map((i) => COURGES[i].cases), [4, 3, 1]);
  assert.deepEqual([COURGES[10].lien, COURGES[11].lien, COURGES[0].lien], ['crocus', 'hortensia', 'iris']);
  assert.deepEqual(courgesDe(4), [4, 5, 6]);
  assert.deepEqual(courgesDe(2), [1]);
});

test('Three Sisters, la feuille : vivaces, rucher, verger, remise, réserves', () => {
  assert.deepEqual(VIVACES.map((v) => v.id), ['tulipe', 'hortensia', 'iris', 'jacinthe', 'crocus', 'jonquille']);
  for (const v of VIVACES) assert.equal(v.cases.length, 6, v.id);
  assert.deepEqual(VIVACES.map((v) => v.points), ['fruits', 7, 12, 10, 6, 4]);
  assert.deepEqual(Object.fromEntries(RUCHER.map((s) => [s.id, s.cases.length])), { ruche: 5, cire: 4, miel: 4, essaim: 4 });
  assert.deepEqual(RUCHER.find((s) => s.id === 'cire').cases.map((c) => (c.rond ? c.p : null)), [2, 2, null, 5]);
  assert.deepEqual(RUCHER.find((s) => s.id === 'miel').cases.map((c) => (c.rond ? c.p : null)), [5, 5, null, 8]);
  assert.deepEqual(FRUITS.map((x) => [x.id, x.cases.length, x.cases.filter((c) => c.rond).length]), [['pommes', 8, 6], ['peches', 8, 4], ['mures', 7, 7], ['framboises', 9, 9]]);
  assert.deepEqual(FRUITS[0].cases.map((c) => (c.rond ? 1 : 0)), [0, 1, 0, 1, 1, 1, 1, 1]);
  assert.deepEqual(FRUITS[1].cases.map((c) => (c.rond ? 1 : 0)), [0, 1, 0, 1, 0, 1, 0, 1]);
  assert.deepEqual(FRUITS[3].cases.map((c) => c.p ?? 0), [0, 0, 1, 0, 0, 2, 0, 0, 3]);
  assert.equal(OUTILS.length, 15);
  assert.deepEqual(OUTILS.map((o) => o.cases), [1, 2, 2, 3, 2, 2, 3, 3, 1, 3, 2, 1, 6, 3, 4]);
  assert.deepEqual(OUTILS.map((o) => o.points), [1, 3, 1, 'fruits', 2, 'haricots', 2, 2, 1, 6, 3, 1, 18, 'courges', 2]);
  assert.equal(new Set(OUTILS.map((o) => o.id)).size, 15);
  assert.equal(MARCHANDISES_MAX, 120);
  assert.equal(COMPOST_MAX, 40);
  assert.deepEqual(MANCHES, ['remise', 'pluie', 'marche', 'pluie', 'marche', 'remise', 'marche', 'pluie']);
  assert.deepEqual(MARCHE.map((p) => p.seuil), [0, 4, 20, 35, 50, 70]);
  assert.deepEqual([0, 3, 4, 19, 20, 49, 50, 70, 120].map((m) => palierDuMarche(m).seuil), [0, 0, 4, 4, 20, 35, 50, 70, 70]);
});

test('Three Sisters : une feuille neuve a un compost, aucune marchandise, aucun point', () => {
  const d = ts.depart();
  assert.equal(d.manche, 1);
  const feuille = f(d);
  assert.equal(feuille.mais.length, 24);
  assert.equal(feuille.haricots.length, 24);
  assert.equal(feuille.courges.length, 12);
  assert.equal(feuille.marchandises, 0);
  assert.equal(feuille.compost, 1);
  assert.equal(ts.compostDisponible(d, 'p1'), 1);
  assert.deepEqual(feuille.carnet, []);
  assert.equal(ts.total(d, 'p1'), 0);
});

test('Three Sisters, planter : la case du bas, une seule fois ; le haricot attend que son maïs ait deux cases', () => {
  let d = ts.depart();
  assert.equal(ts.motifPlant(d, 'p1', 'haricot', 3), 'mais');
  assert.equal(ts.planter(d, 'p1', 'haricot', 3), null);
  d = suite(d, ['planter', 'mais', 3]);
  assert.equal(f(d).mais[3], 1);
  assert.equal(ts.motifPlant(d, 'p1', 'mais', 3), 'plante');
  assert.equal(ts.planter(d, 'p1', 'mais', 3), null);
  assert.equal(ts.planter(d, 'p1', 'haricot', 3), null, 'un maïs d’une case ne porte pas encore de haricot');
  d = suite(d, ['arroser', 2]);
  assert.equal(f(d).mais[3], 2);
  d = suite(d, ['planter', 'haricot', 3]);
  assert.equal(f(d).haricots[3], 1);
  assert.equal(ts.planter(d, 'p1', 'mais', 24), null, 'pas de vingt-cinquième pied');
  assert.equal(ts.planter(d, 'p1', 'navet', 0), null);
});

test('Three Sisters, arroser : tous les plants de la zone montent d’une case, les autres ne bougent pas', () => {
  let d = suite(ts.depart(), ['planter', 'mais', 0], ['planter', 'courge', 11], ['planter', 'mais', 3]);
  d = suite(d, ['arroser', 1]);
  const feuille = f(d);
  assert.deepEqual([feuille.mais[0], feuille.mais[1], feuille.mais[3], feuille.courges[11], feuille.courges[10]], [2, 0, 1, 2, 0]);
  assert.equal(ts.arroser(d, 'p1', 3), null, 'rien de planté en zone 3');
  assert.equal(ts.arroser(d, 'p1', 7), null);
  // Un plant récolté ne pousse plus.
  d = suite(d, ['arroser', 1], ['arroser', 1]);
  assert.equal(f(d).mais[0], 4);
  assert.equal(f(d).courges[11], 3);
  assert.equal(ts.arroser(d, 'p1', 1), null, 'tout est récolté en zone 1');
});

test('Three Sisters, exemple de la règle : Lilly arrose sa zone 1 et récolte deux courges voisines', () => {
  // Avant : courge de 3 cases à 2, courge de 4 cases à 3, deuxième maïs à 3 avec son haricot à 1, troisième maïs à 3 sans haricot.
  const avant = avec({ courges: niveaux(12, { 10: 3, 11: 2 }), mais: niveaux(24, { 1: 3, 2: 3 }), haricots: niveaux(24, { 1: 1 }) });
  const d = ts.arroser(avant, 'p1', 1);
  const feuille = f(d);
  assert.deepEqual([feuille.courges[10], feuille.courges[11], feuille.courges[0]], [4, 3, 0]);
  assert.deepEqual([feuille.mais[0], feuille.mais[1], feuille.mais[2], feuille.haricots[1], feuille.haricots[2]], [0, 4, 4, 2, 0]);
  assert.equal(feuille.marchandises, 5, '3 marchandises pour la courge de quatre cases, 2 pour celle de trois');
  assert.deepEqual(tries(feuille.carnet), ['bonus', 'crocus'], 'le crocus entre les deux courges, et l’étoile de la cinquième marchandise');
  const dc = ts.decompte(d, 'p1');
  assert.equal(dc.jardin, 7, 'deux maïs à 3 points et un haricot');
  assert.deepEqual(ts.effets(avant, d, 'p1'), { marchandises: 5, compost: 0, etoiles: 1, actions: ['crocus'] });
});

test('Three Sisters : une courge d’une seule case est récoltée dès qu’on la plante', () => {
  const d = suite(ts.depart(), ['planter', 'courge', 0]);
  assert.equal(f(d).courges[0], 1);
  assert.equal(f(d).marchandises, 1);
  assert.equal(ts.decompte(d, 'p1').courges, 1);
});

test('Three Sisters, liens : la vivace entre deux courges voisines, une seule fois, d’une zone à l’autre et autour de la ronde', () => {
  // La courge du haut de la zone 1 et celle de la zone 2 : l'iris.
  let d = suite(avec({ courges: niveaux(12, { 1: 3 }) }), ['planter', 'courge', 0]);
  assert.deepEqual(f(d).carnet, []);
  d = suite(d, ['arroser', 2]);
  assert.deepEqual(f(d).carnet, ['iris']);
  // La ronde se referme : la douzième courge touche la première par l'hortensia.
  d = suite(avec({ courges: niveaux(12, { 0: 1, 11: 2 }) }), ['arroser', 1]);
  assert.deepEqual(f(d).carnet, ['hortensia']);
  // Deux courges récoltées par le même arrosage : un seul lien.
  d = suite(avec({ courges: niveaux(12, { 4: 3, 5: 2 }) }), ['arroser', 4]);
  assert.deepEqual(f(d).carnet.filter((a) => a !== 'bonus'), ['jonquille']);
  // Une courge entre deux courges récoltées : deux liens.
  d = suite(avec({ courges: niveaux(12, { 4: 4, 5: 2, 6: 1 }) }), ['arroser', 4]);
  assert.deepEqual(tries(f(d).carnet), ['crocus', 'jonquille']);
});

test('Three Sisters, pluie : les six zones sont arrosées, et le baril de pluie offre un arrosage de plus', () => {
  let d = suite(ts.depart(), ['planter', 'mais', 0], ['planter', 'mais', 8], ['planter', 'mais', 23]);
  d = suite(d, ['pluie']);
  assert.deepEqual([f(d).mais[0], f(d).mais[8], f(d).mais[23], f(d).mais[1]], [2, 2, 2, 0]);
  assert.deepEqual(f(d).carnet, []);
  assert.equal(ts.pluie(ts.depart(), 'p1'), null, 'rien à arroser');
  d = suite(avec({ outils: { baril: 2 } }), ['pluie']);
  assert.deepEqual(f(d).carnet, ['arroser']);
});

test('Three Sisters, vivaces : chaque case donne ce que la règle annonce, la septième est refusée', () => {
  const jouer = (id) => {
    const etats = [avec({})];
    for (let i = 0; i < 6; i++) etats.push(suite(etats.at(-1), ['avancer', 'vivaces', id]));
    assert.equal(ts.avancer(etats.at(-1), 'p1', 'vivaces', id), null);
    assert.equal(ts.motifPiste(etats.at(-1), 'p1', 'vivaces', id), 'pleine');
    return etats.slice(1).map((d, i) => ts.effets(etats[i], d, 'p1'));
  };
  assert.deepEqual(jouer('jacinthe').map((e) => e.marchandises), [2, 2, 0, 2, 0, 0]);
  assert.deepEqual(jouer('crocus').map((e) => e.compost), [2, 1, 1, 2, 0, 0]);
  assert.deepEqual(jouer('iris').map((e) => e.compost), [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(jouer('tulipe').map((e) => e.actions), [['fruit'], [], [], [], [], []]);
  assert.deepEqual(jouer('hortensia').map((e) => e.actions), [['pomme'], [], ['mure'], ['framboise'], ['peche'], []]);
  assert.deepEqual(jouer('jonquille').map((e) => e.actions), [['remise'], [], ['remise'], ['remise'], ['remise'], []]);
  assert.equal(ts.avancer(ts.depart(), 'p1', 'vivaces', 'rose'), null);
  assert.equal(ts.avancer(ts.depart(), 'p1', 'potager', 'tulipe'), null);
});

test('Three Sisters, remise : la fourche donne un compost à chaque hortensia, le lève-cadres une action Rucher à chaque crocus', () => {
  let d = suite(avec({ outils: { fourche: 1 } }), ['avancer', 'vivaces', 'hortensia'], ['avancer', 'vivaces', 'hortensia']);
  assert.equal(f(d).compost, 3);
  d = suite(avec({ outils: { 'leve-cadres': 3 } }), ['avancer', 'vivaces', 'crocus']);
  assert.equal(f(d).compost, 3);
  assert.deepEqual(f(d).carnet, ['rucher']);
  // Sans l'outil fini, rien.
  d = suite(avec({ outils: { 'leve-cadres': 2 } }), ['avancer', 'vivaces', 'crocus'], ['avancer', 'vivaces', 'hortensia']);
  assert.deepEqual(f(d).carnet, ['pomme']);
  assert.equal(f(d).compost, 3);
});

test('Three Sisters, rucher : la ruche d’abord, puis la cire, le miel et l’essaim', () => {
  let d = ts.depart();
  for (const s of ['cire', 'miel', 'essaim']) {
    assert.equal(ts.motifPiste(d, 'p1', 'rucher', s), 'ruche');
    assert.equal(ts.avancer(d, 'p1', 'rucher', s), null);
  }
  const etapes = [d];
  for (let i = 0; i < 5; i++) etapes.push(suite(etapes.at(-1), ['avancer', 'rucher', 'ruche']));
  assert.deepEqual(etapes.slice(1).map((e, i) => ts.effets(etapes[i], e, 'p1').actions), [[], ['fruit'], [], ['fruit', 'fruit'], []]);
  d = etapes.at(-1);
  assert.equal(ts.avancer(d, 'p1', 'rucher', 'ruche'), null);
  // La cire : 2 marchandises, puis 4, une case carrée, puis 4.
  const cire = [avec({ rucher: { ruche: 5 } })];
  for (let i = 0; i < 4; i++) cire.push(suite(cire.at(-1), ['avancer', 'rucher', 'cire']));
  assert.deepEqual(cire.slice(1).map((e, i) => ts.effets(cire[i], e, 'p1').marchandises), [2, 4, 0, 4]);
  assert.deepEqual(cire.map((e) => ts.decompte(e, 'p1').rucher), [0, 2, 4, 4, 9]);
  const miel = [avec({ rucher: { ruche: 5 } })];
  for (let i = 0; i < 4; i++) miel.push(suite(miel.at(-1), ['avancer', 'rucher', 'miel']));
  assert.deepEqual(miel.map((e) => ts.decompte(e, 'p1').rucher), [0, 5, 10, 10, 18]);
  // L'essaim : 3 points, planter où l'on veut, trois actions Fruit, deux actions de jardin.
  const essaim = [avec({ rucher: { ruche: 5 } })];
  for (let i = 0; i < 4; i++) essaim.push(suite(essaim.at(-1), ['avancer', 'rucher', 'essaim']));
  assert.deepEqual(essaim.slice(1).map((e, i) => ts.effets(essaim[i], e, 'p1').actions), [[], ['planter'], ['fruit', 'fruit', 'fruit'], ['jardin', 'jardin']]);
  assert.deepEqual(essaim.map((e) => ts.decompte(e, 'p1').rucher), [0, 3, 3, 3, 3]);
});

test('Three Sisters, verger : pommes, pêches, mûres et framboises', () => {
  // Pommes : carré, rond, carré, puis cinq ronds ; 3 points par pomme.
  const pommes = [ts.depart()];
  for (let i = 0; i < 8; i++) pommes.push(suite(pommes.at(-1), ['avancer', 'fruits', 'pommes']));
  assert.deepEqual(pommes.map((e) => ts.decompte(e, 'p1').fruits), [0, 0, 3, 3, 6, 9, 12, 15, 18]);
  assert.equal(ts.avancer(pommes.at(-1), 'p1', 'fruits', 'pommes'), null);
  // Pêches : un arrosage où l'on veut à chaque pêche, aucun point.
  const peches = [ts.depart()];
  for (let i = 0; i < 8; i++) peches.push(suite(peches.at(-1), ['avancer', 'fruits', 'peches']));
  assert.deepEqual(peches.slice(1).map((e, i) => ts.effets(peches[i], e, 'p1').actions), [[], ['arroser'], [], ['arroser'], [], ['arroser'], [], ['arroser']]);
  assert.equal(ts.decompte(peches.at(-1), 'p1').fruits, 0);
  // Mûres : 2 points chacune. Framboises : 3 marchandises chacune, 1, 2 et 3 points à la troisième, la sixième et la neuvième.
  const mures = suite(ts.depart(), ...fois(7, ['avancer', 'fruits', 'mures']));
  assert.equal(ts.decompte(mures, 'p1').fruits, 14);
  const framboises = [ts.depart()];
  for (let i = 0; i < 9; i++) framboises.push(suite(framboises.at(-1), ['avancer', 'fruits', 'framboises']));
  assert.deepEqual(framboises.map((e) => ts.decompte(e, 'p1').fruits), [0, 0, 0, 1, 1, 1, 3, 3, 3, 6]);
  assert.equal(f(framboises.at(-1)).marchandises, 27);
});

test('Three Sisters, verger : les primes de la tulipe, du garde-manger et des bocaux', () => {
  const peche = (feuille) => { const avant = avec({ fruits: { peches: 1 }, ...feuille }); return ts.effets(avant, suite(avant, ['avancer', 'fruits', 'peches']), 'p1').marchandises; };
  assert.equal(peche({}), 0);
  assert.equal(peche({ vivaces: { tulipe: 1 } }), 0);
  assert.equal(peche({ vivaces: { tulipe: 2 } }), 2);
  assert.equal(peche({ vivaces: { tulipe: 3 } }), 2);
  assert.equal(peche({ vivaces: { tulipe: 4 } }), 3, 'la prime du haut remplace celle du bas');
  assert.equal(peche({ vivaces: { tulipe: 6 } }), 3);
  assert.equal(peche({ vivaces: { tulipe: 4 }, outils: { 'garde-manger': 2 } }), 4, 'la règle : jusqu’à 4 marchandises par pêche');
  // La case carrée d'avant la pêche ne donne rien.
  const carre = avec({ vivaces: { tulipe: 4 }, outils: { 'garde-manger': 2 } });
  assert.equal(ts.effets(carre, suite(carre, ['avancer', 'fruits', 'peches']), 'p1').marchandises, 0);
  // Le garde-manger : 1 marchandise par pomme ; les bocaux : 1 par mûre.
  const pomme = avec({ fruits: { pommes: 1 }, outils: { 'garde-manger': 2, bocaux: 1 } });
  assert.equal(ts.effets(pomme, suite(pomme, ['avancer', 'fruits', 'pommes']), 'p1').marchandises, 1);
  const mure = avec({ outils: { 'garde-manger': 2, bocaux: 1 } });
  assert.equal(ts.effets(mure, suite(mure, ['avancer', 'fruits', 'mures']), 'p1').marchandises, 1);
  assert.equal(ts.effets(ts.depart(), suite(ts.depart(), ['avancer', 'fruits', 'mures']), 'p1').marchandises, 0);
});

test('Three Sisters, remise : la brouette finie donne une marchandise à chaque action Remise suivante', () => {
  let d = suite(ts.depart(), ['avancer', 'outils', 'brouette'], ['avancer', 'outils', 'brouette']);
  assert.equal(f(d).marchandises, 0, 'l’action qui finit la brouette n’en profite pas');
  d = suite(d, ['avancer', 'outils', 'tracteur'], ['avancer', 'outils', 'pelle']);
  assert.equal(f(d).marchandises, 2);
  assert.equal(ts.avancer(d, 'p1', 'outils', 'brouette'), null, 'outil fini');
  assert.equal(ts.avancer(d, 'p1', 'outils', 'tondeuse'), null);
});

test('Three Sisters, marchandises : une étoile toutes les cinq cases, l’exemple d’Emma, le plafond', () => {
  // Emma a 2 marchandises ; une framboise (3) lui fait atteindre une étoile, puis la cire (4) n'en atteint pas d'autre.
  let d = avec({ marchandises: 2, rucher: { ruche: 5, cire: 1 } });
  d = suite(d, ['avancer', 'fruits', 'framboises']);
  assert.equal(f(d).marchandises, 5);
  assert.deepEqual(f(d).carnet, ['bonus']);
  d = suite(d, ['avancer', 'rucher', 'cire']);
  assert.equal(f(d).marchandises, 9);
  assert.deepEqual(f(d).carnet, [], 'l’étoile est dépensée au rucher, et la cire n’en donne pas d’autre');
  // Onze marchandises d'un coup depuis 4 : les étoiles de 5, 10 et 15.
  d = suite(avec({ marchandises: 4 }), ['marchandises', 11]);
  assert.deepEqual(f(d).carnet, ['bonus', 'bonus', 'bonus']);
  d = suite(avec({ marchandises: 118 }), ['marchandises', 4]);
  assert.equal(f(d).marchandises, 120);
  assert.deepEqual(f(d).carnet, ['bonus']);
  assert.equal(ts.marchandises(d, 'p1', 1), null, 'la piste est pleine');
  assert.equal(ts.marchandises(ts.depart(), 'p1', 0), null);
  // Une correction : retirer une marchandise ne reprend pas d'étoile.
  d = suite(avec({ marchandises: 5 }), ['marchandises', -1]);
  assert.equal(f(d).marchandises, 4);
  assert.equal(ts.marchandises(ts.depart(), 'p1', -1), null);
});

test('Three Sisters, compost : on en gagne, on en dépense, la pelle en change trois contre une action bonus', () => {
  let d = suite(ts.depart(), ['compost', 2]);
  assert.equal(f(d).compost, 3);
  assert.equal(ts.compostDisponible(d, 'p1'), 3);
  d = suite(d, ['depenser', 2]);
  assert.equal(ts.compostDisponible(d, 'p1'), 1);
  assert.equal(f(d).compost, 3, 'les cases cochées restent cochées');
  assert.equal(ts.depenser(d, 'p1', 2), null);
  assert.equal(ts.pelle(d, 'p1'), null, 'la pelle n’est pas finie');
  d = suite(avec({ compost: 5, depense: 1, outils: { pelle: 2 } }), ['pelle']);
  assert.equal(ts.compostDisponible(d, 'p1'), 1);
  assert.deepEqual(f(d).carnet, ['bonus']);
  assert.equal(ts.pelle(d, 'p1'), null, 'plus assez de compost');
  d = suite(avec({ compost: 39 }), ['compost', 3]);
  assert.equal(f(d).compost, 40);
  assert.equal(ts.compost(d, 'p1', 1), null);
  // Une correction : rendre un compost dépensé.
  d = suite(avec({ compost: 4, depense: 2 }), ['depenser', -1]);
  assert.equal(ts.compostDisponible(d, 'p1'), 3);
  assert.equal(ts.depenser(ts.depart(), 'p1', -1), null);
});

test('Three Sisters, plateau : le marché paie selon les marchandises, les provisions donnent 1 compost et 4 marchandises', () => {
  let d = suite(ts.depart(), ['marche']);
  assert.equal(f(d).compost, 2);
  assert.deepEqual(f(d).carnet, []);
  d = suite(avec({ marchandises: 4 }), ['marche']);
  assert.equal(f(d).compost, 2);
  assert.deepEqual(f(d).carnet, ['vivace']);
  d = suite(avec({ marchandises: 20 }), ['marche']);
  assert.equal(f(d).compost, 1);
  assert.deepEqual(f(d).carnet, ['vivace', 'fruit']);
  d = suite(avec({ marchandises: 49 }), ['marche']);
  assert.equal(f(d).compost, 2);
  assert.deepEqual(f(d).carnet, ['vivace', 'vivace']);
  d = suite(avec({ marchandises: 50 }), ['marche']);
  assert.deepEqual(f(d).carnet, ['vivace', 'vivace', 'fruit']);
  // Les étiquettes finies : une action Vivace de plus à chaque marché.
  d = suite(avec({ marchandises: 70, outils: { etiquettes: 3 } }), ['marche']);
  assert.deepEqual(f(d).carnet, ['vivace', 'vivace', 'bonus', 'vivace']);
  // Une action Vivace se dépense sur la vivace qu'on veut, après l'action propre à cette vivace.
  d = suite(avec({ carnet: ['vivace', 'iris'] }), ['avancer', 'vivaces', 'iris']);
  assert.deepEqual(f(d).carnet, ['vivace']);
  d = suite(d, ['avancer', 'vivaces', 'jacinthe']);
  assert.deepEqual(f(d).carnet, []);
  // Les provisions du plateau.
  d = suite(avec({ marchandises: 2 }), ['provisions']);
  assert.equal(f(d).compost, 2);
  assert.equal(f(d).marchandises, 6);
  assert.deepEqual(f(d).carnet, ['bonus']);
  d = suite(avec({ marchandises: 119, compost: 40 }), ['provisions']);
  assert.equal(f(d).marchandises, 120);
  assert.equal(ts.provisions(d, 'p1'), null);
});

test('Three Sisters, carnet : une action notée s’efface quand on la joue, la plus précise d’abord', () => {
  // Une pomme : l'action Pomme avant l'action Fruit, avant l'étoile.
  let d = avec({ carnet: ['bonus', 'fruit', 'pomme', 'crocus'] });
  d = suite(d, ['avancer', 'fruits', 'pommes']);
  assert.deepEqual(f(d).carnet, ['bonus', 'fruit', 'crocus']);
  d = suite(d, ['avancer', 'fruits', 'mures']);
  assert.deepEqual(f(d).carnet, ['bonus', 'crocus']);
  d = suite(d, ['avancer', 'fruits', 'mures']);
  assert.deepEqual(f(d).carnet, ['crocus']);
  d = suite(d, ['avancer', 'vivaces', 'jonquille']);
  assert.deepEqual(f(d).carnet, ['crocus', 'remise'], 'la jonquille ne dépense pas le crocus, et donne une action Remise');
  d = suite(d, ['avancer', 'outils', 'tracteur'], ['avancer', 'vivaces', 'crocus']);
  assert.deepEqual(f(d).carnet, []);
  // L'arrosage dépense l'arrosage offert, puis l'action de jardin ; jamais l'étoile, qui ne vaut pas au jardin.
  d = avec({ carnet: ['bonus', 'jardin', 'arroser'], mais: niveaux(24, { 0: 1 }) });
  d = suite(d, ['arroser', 1]);
  assert.deepEqual(f(d).carnet, ['bonus', 'jardin']);
  d = suite(d, ['arroser', 1]);
  assert.deepEqual(f(d).carnet, ['bonus']);
  d = suite(d, ['arroser', 1]);
  assert.deepEqual(f(d).carnet, ['bonus']);
  // On peut aussi rayer une action à la main.
  d = suite(avec({ carnet: ['fruit', 'bonus', 'remise'] }), ['rayer', 1]);
  assert.deepEqual(f(d).carnet, ['fruit', 'remise']);
  assert.equal(ts.rayer(d, 'p1', 5), null);
});

test('Three Sisters, carnet : planter deux plants dans la même zone ne dépense qu’une action', () => {
  let d = avec({ carnet: ['jardin', 'jardin', 'planter'] });
  d = suite(d, ['planter', 'mais', 3]);
  assert.deepEqual(f(d).carnet, ['jardin', 'jardin'], 'l’action Planter d’abord');
  d = suite(d, ['planter', 'mais', 4]);
  assert.deepEqual(f(d).carnet, ['jardin', 'jardin'], 'le deuxième plant fait partie de la même action');
  d = suite(d, ['planter', 'mais', 5]);
  assert.deepEqual(f(d).carnet, ['jardin'], 'un troisième plant ouvre une nouvelle action');
  d = suite(d, ['planter', 'mais', 0]);
  assert.deepEqual(f(d).carnet, [], 'une autre zone : une nouvelle action');
  // Avec le semoir, trois plants par action.
  d = suite(avec({ carnet: ['jardin', 'jardin'], outils: { semoir: 4 } }), ['planter', 'mais', 3], ['planter', 'mais', 4], ['planter', 'mais', 5]);
  assert.deepEqual(f(d).carnet, ['jardin']);
  // Un autre coup entre deux plants referme l'action.
  d = suite(avec({ carnet: ['jardin', 'jardin'] }), ['planter', 'mais', 3], ['compost', 1], ['planter', 'mais', 4]);
  assert.deepEqual(f(d).carnet, []);
});

test('Three Sisters, décompte : le jardin et les vivaces', () => {
  let d = avec({ mais: niveaux(24, { 0: 4, 5: 4, 9: 3 }), haricots: niveaux(24, { 0: 2, 5: 1 }), courges: niveaux(12, { 1: 4 }) });
  let dc = ts.decompte(d, 'p1');
  assert.deepEqual([dc.mais, dc.haricots, dc.courges, dc.jardin], [2, 1, 1, 7]);
  d = avec({ vivaces: { hortensia: 6, iris: 6, jacinthe: 6, crocus: 6, jonquille: 6, tulipe: 5 } });
  assert.equal(ts.decompte(d, 'p1').vivaces, 39);
  d = avec({ vivaces: { hortensia: 5 } });
  assert.equal(ts.decompte(d, 'p1').vivaces, 0, 'une vivace inachevée ne vaut rien');
  // La tulipe : 1 point par fruit récolté, pêches comprises, 15 au plus.
  d = avec({ vivaces: { tulipe: 6 }, fruits: { pommes: 2, peches: 8, mures: 3 } });
  dc = ts.decompte(d, 'p1');
  assert.equal(dc.recoltes, 8);
  assert.equal(dc.vivaces, 8);
  d = avec({ vivaces: { tulipe: 6 }, fruits: { pommes: 8, peches: 8, mures: 7, framboises: 9 } });
  assert.equal(ts.decompte(d, 'p1').recoltes, 26);
  assert.equal(ts.decompte(d, 'p1').vivaces, 15);
});

test('Three Sisters, décompte : la remise', () => {
  const tous = Object.fromEntries(OUTILS.map((o) => [o.id, o.cases]));
  assert.equal(ts.decompte(avec({ outils: tous }), 'p1').remise, 1 + 3 + 1 + 0 + 2 + 0 + 2 + 2 + 1 + 6 + 3 + 1 + 18 + 0 + 2);
  const presque = Object.fromEntries(OUTILS.map((o) => [o.id, o.cases - 1]));
  assert.equal(ts.decompte(avec({ outils: presque }), 'p1').remise, 0);
  // La coupe de fruits : 1, 4, 7 ou 10 points pour une à quatre sortes de fruits récoltées.
  const coupe = (fruits) => ts.decompte(avec({ outils: { coupe: 3 }, fruits }), 'p1').remise;
  assert.deepEqual([coupe({}), coupe({ pommes: 1 }), coupe({ pommes: 2 }), coupe({ pommes: 2, mures: 1 }), coupe({ pommes: 2, mures: 1, peches: 2 }), coupe({ pommes: 2, mures: 1, peches: 2, framboises: 4 })], [0, 0, 1, 4, 7, 10]);
  // La cocotte : 1 point par deux haricots récoltés.
  const cocotte = (n) => ts.decompte(avec({ outils: { cocotte: 2 }, haricots: niveaux(24, Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 2]))) }), 'p1').remise;
  assert.deepEqual([0, 1, 2, 5, 24].map(cocotte), [0, 0, 1, 2, 12]);
  // Le kit à citrouilles : la plus longue suite de courges récoltées, autour de la ronde.
  const pleines = (rangs) => niveaux(12, Object.fromEntries(rangs.map((i) => [i, COURGES[i].cases])));
  const kit = (rangs) => ts.decompte(avec({ outils: { kit: 3 }, courges: pleines(rangs) }), 'p1');
  assert.equal(kit([]).remise, 0);
  assert.equal(kit([3]).remise, 1);
  assert.equal(kit([2, 3, 4, 8]).remise, 3);
  assert.equal(kit([10, 11, 0, 1, 5]).remise, 4, 'la suite passe de la douzième courge à la première');
  assert.equal(kit([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).remise, 12);
  assert.equal(kit([10, 11, 0, 1, 5]).chaine, 4);
  assert.equal(ts.decompte(avec({ courges: pleines([2, 3, 4]) }), 'p1').remise, 0, 'sans le kit, les courges ne valent rien');
});

test('Three Sisters, exemple de la règle : LJ marque 30, 11, 0, 15 et 21, soit 77 points', () => {
  // La règle ne donne que les cinq sous-totaux : la feuille ci-dessous en est une lecture possible.
  const d = avec({
    mais: niveaux(24, Object.fromEntries([0, 1, 2, 3, 4, 5, 8, 9].map((i) => [i, 4]))),
    haricots: niveaux(24, Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, 2]))),
    vivaces: { hortensia: 6, jonquille: 6, crocus: 4 },
    rucher: { ruche: 3 },
    fruits: { pommes: 5, mures: 3, peches: 1 },
    outils: { tracteur: 6, 'garde-manger': 2, semoir: 3 },
  });
  const dc = ts.decompte(d, 'p1');
  assert.deepEqual([dc.jardin, dc.vivaces, dc.rucher, dc.fruits, dc.remise, dc.total], [30, 11, 0, 15, 21, 77]);
  assert.equal(ts.total(d, 'p1'), 77);
});

test('Three Sisters, résultat : le plus de points, puis le plus de points au jardin, sinon victoire partagée', () => {
  const jardin12 = { mais: niveaux(24, { 0: 4, 1: 4, 2: 4, 3: 4 }) };
  const hybride = { mais: niveaux(24, { 0: 4, 1: 4 }), fruits: { pommes: 4 } };
  const verger = { fruits: { pommes: 6 } };
  let r = ts.resultat(partie(3, { manche: 8, feuilles: { p1: verger, p2: jardin12, p3: hybride } }));
  assert.deepEqual(r.scores, { p1: 12, p2: 12, p3: 12 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p3: 2, p1: 3 });
  r = ts.resultat(partie(2, { manche: 8, feuilles: { p1: jardin12, p2: jardin12 } }));
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  r = ts.resultat(partie(2, { manche: 8, feuilles: { p1: verger } }));
  assert.deepEqual(r.scores, { p1: 12, p2: 0 });
  assert.deepEqual(ts.totaux(partie(2, { feuilles: { p2: hybride } })), { p1: 0, p2: 12 });
});

test('Three Sisters, manches : huit manches, chacune avec son événement', () => {
  let d = ts.depart();
  assert.equal(ts.evenement(d), 'remise');
  assert.equal(ts.fin(partie(2, d)), null);
  const vus = [];
  for (let i = 0; i < 7; i++) { d = ts.mancheSuivante(d); assert.ok(d); vus.push(ts.evenement(d)); }
  assert.deepEqual(vus, ['pluie', 'marche', 'pluie', 'marche', 'remise', 'marche', 'pluie']);
  assert.equal(d.manche, 8);
  assert.equal(ts.fin(partie(2, d)), 'manches');
  assert.equal(ts.mancheSuivante(d), null, 'pas de neuvième manche');
  assert.equal(ts.manchePrecedente(ts.depart()), null);
  assert.equal(ts.manchePrecedente(d).manche, 7);
});

test('Three Sisters : une feuille abîmée est remise d’aplomb, et les coups ne touchent que leur joueur', () => {
  const d = { manche: 99, feuilles: { p1: { mais: 'x', haricots: [9, -3, 1.5], courges: [7, 2, 5], vivaces: { tulipe: 12, rose: 3 }, rucher: { cire: 3 }, fruits: { pommes: -1, mures: 99 }, outils: { tracteur: 50, marteau: 2 }, marchandises: 500, compost: -2, depense: 9, carnet: ['zzz', 'fruit', 7], semis: 'oui' } } };
  const feuille = f(d);
  assert.deepEqual(feuille.mais, niveaux(24, {}));
  assert.deepEqual(feuille.haricots.slice(0, 3), [2, 0, 0]);
  assert.deepEqual(feuille.courges.slice(0, 3), [1, 2, 2]);
  assert.deepEqual(feuille.vivaces, { tulipe: 6, hortensia: 0, iris: 0, jacinthe: 0, crocus: 0, jonquille: 0 });
  assert.deepEqual(feuille.rucher, { ruche: 0, cire: 3, miel: 0, essaim: 0 });
  assert.deepEqual(feuille.fruits, { pommes: 0, peches: 0, mures: 7, framboises: 0 });
  assert.equal(feuille.outils.tracteur, 6);
  assert.equal(feuille.outils.marteau, undefined);
  assert.equal(feuille.marchandises, 120);
  assert.equal(feuille.compost, 1);
  assert.equal(feuille.depense, 1);
  assert.deepEqual(feuille.carnet, ['fruit']);
  assert.equal(ts.evenement(d), 'pluie', 'manche ramenée à 8');
  assert.equal(ts.evenement({}), 'remise');
  assert.equal(ts.total(undefined, 'p1'), 0);
  const deux = suite({ manche: 3, feuilles: { p2: { marchandises: 7 } } }, ['avancer', 'fruits', 'mures']);
  assert.equal(deux.manche, 3);
  assert.equal(f(deux, 'p2').marchandises, 7);
  assert.equal(f(deux, 'p1').fruits.mures, 1);
});

test('Three Sisters : branché sur le socle, avec son rappel ; la fiche du catalogue ne garde que son identité et son thème', () => {
  assert.equal(moduleDuJeu({ id: 'three-sisters' }), ts);
  assert.deepEqual(ts.joueurs, [2, 4]);
  const fiche = catalogue.find((j) => j.id === 'three-sisters');
  assert.ok(fiche?.theme);
  assert.equal(fiche.gabarit, undefined);
  assert.equal(fiche.lignes, undefined);
  assert.equal(fiche.rappel, undefined);
  const rappel = rappelDuJeu(fiche);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 4);
  assert.ok(rappel.lignes.join(' ').includes('jardin'));
});

test('Three Sisters : les couleurs de la feuille restent lisibles, et la feuille de style porte les mêmes', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_THREE_SISTERS: C } = await import('../js/jeux/themes.js');
  assert.ok(contraste(C.encre, C.papier) >= 7, 'l’encre sur le papier');
  assert.ok(contraste(C.encre, C.case) >= 7, 'la croix sur la case');
  assert.ok(contraste(C.encre, C.terre) >= 7, 'les libellés sur la terre');
  assert.ok(contraste(C.encre, C.courges) >= 7, 'les libellés sur le carré des courges');
  for (const [nom, teinte] of [['marchandises', C.marchandises], ['compost', C.compost], ['points', C.points]]) {
    assert.ok(contraste(teinte, C.case) >= 4.5, `${nom} dans une case`);
    assert.ok(contraste(teinte, C.terre) >= 4.5, `${nom} sur la terre`);
    assert.ok(contraste(teinte, C.courges) >= 4.5, `${nom} sur le carré des courges`);
  }
  assert.ok(contraste('#FFFFFF', C.encre) >= 7, 'le blanc sur l’encre');
  assert.ok(contraste('#FFFFFF', C.points) >= 4.5, 'la pastille d’une zone');
  assert.ok(contraste(C.gris, C.papier) >= 4.5, 'le texte secondaire sur le papier');
  assert.ok(contraste(C.gris, C.terre) >= 4.5, 'le nom d’un plant sur la terre');
  assert.ok(contraste(C.gris, C.courges) >= 4.5, 'le nom d’une courge');
  assert.deepEqual(Object.keys(C.vivaces), VIVACES.map((v) => v.id));
  for (const [id, teinte] of Object.entries(C.vivaces)) assert.ok(contraste(C.encre, teinte) >= 7, `${id} : le nom sur sa teinte`);
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  const regle = css.split('\n').find((l) => l.startsWith('.jeu-three-sisters {'));
  for (const [variable, valeur] of [['papier', C.papier], ['encre', C.encre], ['case', C.case], ['terre', C.terre], ['courges', C.courges], ['m', C.marchandises], ['c', C.compost], ['p', C.points], ['gris', C.gris]]) {
    assert.ok(regle.includes(`--sis-${variable}: ${valeur};`), `--sis-${variable}`);
  }
  for (const [id, teinte] of Object.entries(C.vivaces)) assert.ok(css.includes(`.sis-lien[data-vivace="${id}"] { --l: ${teinte}; }`), id);
});
