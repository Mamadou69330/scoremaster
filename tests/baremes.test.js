// Étape 12, famille 6 : les jeux décrits pour le socle des manches à barème (js/jeux/baremes.js). Les cas viennent
// des règles relues sur rulespal.com le 30 décembre 2026 (leurs exemples chiffrés sont rejoués ici) et des fiches
// provisoires de l'étape 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAREMES, lama, gangOfFour, stickEm, tumblinDice, crescendo, penaliteGang, cartesStickEm } from '../js/jeux/baremes.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partieDe = (module, n, donnes, reglage = {}) => ({ participants: table(n), detail: { ...module.depart(reglage), donnes } });
const NOMS = { p1: 'Camille', p2: 'Hugo', p3: 'Inès', p4: 'Yanis' };
const nom = (id) => NOMS[id] ?? id;
const mains = (m, tablee = {}) => ({ table: tablee, mains: m });

// --- L.A.M.A. ---

test('L.A.M.A. : chaque valeur ne compte qu’une fois, les lamas font 10, qui pose tout ne marque rien', () => {
  const manche = mains({ p1: { reste: [4, 6, 'L'] }, p2: { reste: [] }, p3: { reste: [1, 'L'] } });
  const p = partieDe(lama, 3, [manche]);
  assert.equal(lama.manque(manche, p, nom), null);
  const m = lama.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 20, p2: 0, p3: 11 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['4 + 6 + lamas 10']);
  assert.equal(m.court, 'Hugo pose tout');
  // Deux 4 font 4 : même si la main en portait deux, la valeur ne compte qu'une fois.
  assert.equal(lama.marque(mains({ p1: { reste: [4, 4] }, p2: { reste: [2] } }), partieDe(lama, 2, []), nom).points.p1, 4);
});

test('L.A.M.A. : qui pose tout peut rendre un jeton, blanc ou noir, s’il a de quoi', () => {
  const m1 = mains({ p1: { reste: [6, 'L'] }, p2: { reste: [3] }, p3: { reste: [] } });
  const m2 = mains({ p1: { reste: [], rendu: 10 }, p2: { reste: [1] }, p3: { reste: [2] } });
  const p = partieDe(lama, 3, [m1, m2]);
  assert.equal(lama.manque(m2, p, nom), null);
  assert.deepEqual(lama.marque(m2, p, nom).points, { p1: -10, p2: 1, p3: 2 });
  assert.equal(lama.marque(m2, p, nom).court, 'Camille pose tout et rend 10');
  assert.deepEqual(lama.totaux(p), { p1: 6, p2: 4, p3: 2 });
  // Hugo n'a que 3 points : pas de jeton noir pour lui, mais un blanc oui.
  const noir = mains({ p1: { reste: [1] }, p2: { reste: [], rendu: 10 }, p3: { reste: [2] } });
  assert.match(lama.manque(noir, partieDe(lama, 3, [m1, noir]), nom), /Hugo n’a que 3 points/);
  const blanc = mains({ p1: { reste: [1] }, p2: { reste: [], rendu: 1 }, p3: { reste: [2] } });
  assert.equal(lama.manque(blanc, partieDe(lama, 3, [m1, blanc]), nom), null);
  // Le jeton rendu ne se propose qu'à celui qui a tout posé.
  assert.deepEqual(lama.champsDe(p, m2, 'p1').map((c) => c.cle), ['reste', 'rendu']);
  assert.deepEqual(lama.champsDe(p, m2, 'p2').map((c) => c.cle), ['reste']);
});

test('L.A.M.A. : un seul joueur pose tout ; la manche peut aussi finir quand tous ont quitté', () => {
  const p = partieDe(lama, 3, []);
  assert.match(lama.manque(mains({ p1: { reste: [] }, p2: { reste: [] }, p3: { reste: [1] } }), p, nom), /Un seul joueur/);
  const quittee = mains({ p1: { reste: [1] }, p2: { reste: [2] }, p3: { reste: [3] } });
  assert.equal(lama.manque(quittee, p, nom), null);
  assert.equal(lama.marque(quittee, p, nom).court, 'Tout le monde a quitté la manche');
  assert.match(lama.manque(mains({ p1: { reste: [1] }, p2: { reste: [2] } }), p, nom), /Inès/);
});

test('L.A.M.A. : la partie s’arrête à 40 points, le plus petit total gagne, égalité partagée', () => {
  const lourde = mains({ p1: { reste: [1, 2, 3, 4, 5, 6, 'L'] }, p2: { reste: [5] }, p3: { reste: [5] } });
  assert.equal(lama.finie(partieDe(lama, 3, [lourde])), false, '31 points');
  const p = partieDe(lama, 3, [lourde, mains({ p1: { reste: [4, 5] }, p2: { reste: [] }, p3: { reste: [1] } })]);
  assert.equal(lama.seuil(p.detail), 40);
  assert.equal(lama.finie(p), true);
  assert.deepEqual(lama.resultat(p).scores, { p1: 40, p2: 5, p3: 6 });
  assert.deepEqual(lama.resultat(p).vainqueurs, ['p2']);
  const egal = partieDe(lama, 3, [lourde]);
  assert.deepEqual(lama.resultat(egal).vainqueurs, ['p2', 'p3']);
});

// --- Gang of Four ---

test('Gang of Four : le barème des cartes restées en main', () => {
  assert.deepEqual([0, 1, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(penaliteGang), [0, 1, 5, 7, 16, 18, 20, 33, 36, 39, 56, 60, 80]);
  const manche = mains({ p1: { cartes: 5 }, p2: { cartes: 0 }, p3: { cartes: 12 }, p4: { cartes: 16 } });
  const p = partieDe(gangOfFour, 4, [manche]);
  assert.equal(gangOfFour.manque(manche, p, nom), null);
  const m = gangOfFour.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 5, p2: 0, p3: 36, p4: 80 });
  assert.equal(m.court, 'Hugo pose tout');
  assert.deepEqual(m.parJoueur.p3.lignes, ['12 cartes × 3 = 36']);
  assert.deepEqual(m.parJoueur.p1.lignes, ['5 cartes × 1 = 5']);
  assert.deepEqual(m.parJoueur.p2.lignes, ['A posé toutes ses cartes']);
  // Les puces portent le barème : « 9 » vaut 18.
  const puces = gangOfFour.champsDe(p, manche, 'p1')[0];
  assert.equal(puces.note(9), '18');
  assert.equal(puces.max, 16);
});

test('Gang of Four : un joueur, et un seul, pose toutes ses cartes ; la dernière carte non annoncée coûte 1 point', () => {
  const p = partieDe(gangOfFour, 3, []);
  assert.match(gangOfFour.manque(mains({ p1: { cartes: 5 }, p2: { cartes: 2 }, p3: { cartes: 1 } }), p, nom), /touche 0/);
  assert.match(gangOfFour.manque(mains({ p1: { cartes: 0 }, p2: { cartes: 0 }, p3: { cartes: 1 } }), p, nom), /Un seul joueur/);
  assert.match(gangOfFour.manque(mains({ p1: { cartes: 0 }, p2: { cartes: 3 } }), p, nom), /Inès/);
  const oubli = mains({ p1: { cartes: 0 }, p2: { cartes: 1, oubli: true }, p3: { cartes: 9 } });
  assert.deepEqual(gangOfFour.marque(oubli, p, nom).points, { p1: 0, p2: 2, p3: 18 });
  assert.match(gangOfFour.marque(oubli, p, nom).parJoueur.p2.lignes.join(' '), /non annoncée/);
  // La coche ne se propose pas à qui n'a plus de carte.
  assert.deepEqual(gangOfFour.champsDe(p, oubli, 'p1').map((c) => c.cle), ['cartes']);
  assert.deepEqual(gangOfFour.champsDe(p, oubli, 'p2').map((c) => c.cle), ['cartes', 'oubli']);
});

test('Gang of Four : la partie s’arrête à 100 points, le plus petit total gagne', () => {
  const m = (a, b, c) => mains({ p1: { cartes: a }, p2: { cartes: b }, p3: { cartes: c } });
  const p = partieDe(gangOfFour, 3, [m(16, 0, 4), m(9, 3, 0)]);
  assert.equal(gangOfFour.finie(p), false);
  assert.deepEqual(gangOfFour.totaux(p), { p1: 98, p2: 3, p3: 4 });
  const fin = partieDe(gangOfFour, 3, [m(16, 0, 4), m(9, 3, 0), m(2, 0, 1)]);
  assert.equal(gangOfFour.finie(fin), true);
  assert.deepEqual(gangOfFour.resultat(fin).vainqueurs, ['p2']);
  assert.deepEqual(gangOfFour.joueurs, [3, 4]);
});

// --- Stick 'Em ---

test('Stick ’Em : l’exemple de la règle (4 rouge annoncé, un 2 et un 5 rouges pris, 14 autres cartes : 3 points)', () => {
  const manche = mains({ p1: { maudites: [4, 2, 5], autres: 14 }, p2: { maudites: [0], autres: 13 }, p3: { maudites: [8, 1], autres: 12 } });
  const p = partieDe(stickEm, 3, [manche]);
  assert.equal(stickEm.manque(manche, p, nom), null);
  const m = stickEm.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 3, p2: 13, p3: 3 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['14 cartes des autres couleurs', 'Couleur maudite : 4 + 2 + 5 = −11']);
  assert.equal(m.court, 'Meilleure manche : Hugo');
});

test('Stick ’Em : les valeurs du jeu et le nombre de cartes dépendent de la tablée', () => {
  const maxDe = (n) => Math.max(...stickEm.cartesDe(stickEm.champsDe(partieDe(stickEm, n, []), stickEm.nouvelleDonne(), 'p1')[0]).map((c) => c.valeur));
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(maxDe), [8, 11, 14, 14, 17, 18]);
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(cartesStickEm), [45, 60, 75, 90, 105, 112]);
  assert.deepEqual(stickEm.joueurs, [3, 8]);
});

test('Stick ’Em : toutes les cartes du jeu sont prises par quelqu’un, la carte du début comprise', () => {
  const p = partieDe(stickEm, 3, []);
  const court = mains({ p1: { maudites: [4, 2, 5], autres: 14 }, p2: { maudites: [0], autres: 13 }, p3: { maudites: [8, 1], autres: 10 } });
  assert.match(stickEm.manque(court, p, nom), /45 cartes.*43/);
  assert.match(stickEm.manque(mains({ p1: { maudites: [4], autres: 14 }, p2: { maudites: [0] } }), p, nom), /Hugo/);
  assert.match(stickEm.manque(mains({ p1: { autres: 14 } }), p, nom), /couleur maudite de Camille/, 'la carte du début est toujours là');
});

test('Stick ’Em : cinq manches, le plus haut total gagne, même négatif', () => {
  const m = mains({ p1: { maudites: [8, 7, 6], autres: 12 }, p2: { maudites: [5, 4], autres: 13 }, p3: { maudites: [8, 3, 2, 1], autres: 11 } });
  const quatre = partieDe(stickEm, 3, [m, m, m, m]);
  assert.equal(stickEm.finie(quatre), false);
  const p = partieDe(stickEm, 3, [m, m, m, m, m]);
  assert.equal(stickEm.finie(p), true);
  assert.deepEqual(stickEm.resultat(p).scores, { p1: -45, p2: 20, p3: -15 });
  assert.deepEqual(stickEm.resultat(p).vainqueurs, ['p2']);
});

// --- Tumblin' Dice ---

test('Tumblin’ Dice : un dé vaut son chiffre fois le niveau où il s’arrête (un 4 au niveau 3 : 12)', () => {
  const manche = mains({ p1: { des: ['3:4'] }, p2: { des: ['4:6', '-1:5', '1:3'] }, p3: { des: [] } });
  const p = partieDe(tumblinDice, 3, [manche]);
  assert.equal(tumblinDice.manque(manche, p, nom), null);
  const m = tumblinDice.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 12, p2: 22, p3: 0 });
  assert.deepEqual(m.parJoueur.p2.lignes, ['6 × 4 = 24', '5 × −1 = −5', '3 × 1 = 3']);
  assert.deepEqual(m.parJoueur.p3.lignes, ['Aucun dé sur le plateau']);
  assert.match(tumblinDice.manque(mains({ p1: { des: ['3:4'] }, p2: { des: [] } }), p, nom), /Inès/);
});

test('Tumblin’ Dice : quatre dés par joueur, six à deux joueurs', () => {
  const champ = (n) => tumblinDice.champsDe(partieDe(tumblinDice, n, []), tumblinDice.nouvelleDonne(), 'p1')[0];
  assert.equal(champ(3).total, 4);
  assert.equal(champ(2).total, 6);
  assert.deepEqual(champ(3).rangs.map((r) => r.titre), ['× 4', '× 3', '× 2', '× 1', '− 1']);
  assert.equal(champ(3).rangs.every((r) => r.cartes.length === 6), true);
  const p = partieDe(tumblinDice, 3, []);
  const d = tumblinDice.nouvelleDonne();
  for (const v of ['4:6', '4:6', '4:6', '4:6']) assert.equal(tumblinDice.toucher(p, d, 'p1', champ(3), v), null);
  assert.match(tumblinDice.toucher(p, d, 'p1', champ(3), '1:1'), /quatre dés/);
});

test('Tumblin’ Dice : quatre manches, puis une de plus tant que la tête est à égalité', () => {
  const m = (a, b) => mains({ p1: { des: a }, p2: { des: b } });
  const trois = [m(['4:6'], ['4:5']), m(['1:1'], ['1:2']), m([], [])];
  const p = partieDe(tumblinDice, 2, trois);
  assert.equal(tumblinDice.manches(p), 4);
  assert.equal(tumblinDice.finie(p), false);
  const gagnee = partieDe(tumblinDice, 2, [...trois, m(['1:3'], ['1:1'])]);
  assert.equal(tumblinDice.manches(gagnee), 4);
  assert.equal(tumblinDice.finie(gagnee), true);
  assert.deepEqual(tumblinDice.resultat(gagnee).vainqueurs, ['p1']);
  const egale = partieDe(tumblinDice, 2, [...trois, m([], ['1:3'])]);
  assert.equal(tumblinDice.manches(egale), 5, 'égalité à 25 : une manche de plus');
  assert.equal(tumblinDice.sousTitre(egale, 4), 'Prolongation : égalité en tête');
  assert.equal(tumblinDice.sousTitre(egale, 3), null);
  assert.equal(tumblinDice.finie(egale), false);
  const prolongee = partieDe(tumblinDice, 2, [...trois, m([], ['1:3']), m(['1:1'], ['2:1'])]);
  assert.equal(tumblinDice.manches(prolongee), 5);
  assert.equal(tumblinDice.finie(prolongee), true);
  assert.deepEqual(tumblinDice.resultat(prolongee).vainqueurs, ['p2']);
});

test('Tumblin’ Dice : l’autre façon de jouer, jusqu’à 301 points', () => {
  assert.deepEqual(optionsDuJeu({ id: 'tumblin-dice' }).map((o) => o.id), ['fin']);
  assert.deepEqual(tumblinDice.depart({ fin: 'points' }).fin, 'points');
  assert.deepEqual(tumblinDice.depart().fin, 'manches');
  assert.deepEqual(optionsDe({ module: 'tumblin-dice', detail: { fin: 'points' } }), { fin: 'points' });
  const m = mains({ p1: { des: ['4:6', '4:6', '4:6', '4:6'] }, p2: { des: ['4:6', '4:6', '4:6', '3:6'] } });
  const p = partieDe(tumblinDice, 2, [m, m, m], { fin: 'points' });
  assert.equal(tumblinDice.manches(p), null);
  assert.equal(tumblinDice.sousTitre(p, 4), null, 'pas de prolongation dans une partie en 301 points');
  assert.equal(tumblinDice.seuil(p.detail), 301);
  assert.equal(tumblinDice.finie(p), false, '288 points');
  const fin = partieDe(tumblinDice, 2, [m, m, m, m], { fin: 'points' });
  assert.equal(tumblinDice.finie(fin), true);
  assert.deepEqual(tumblinDice.resultat(fin).vainqueurs, ['p1'], 'plusieurs joueurs à 301 dans la même manche : le plus de points');
  assert.equal(tumblinDice.seuil(partieDe(tumblinDice, 2, []).detail), null);
});

// --- Crescendo ---

test('Crescendo : l’annonceur marque 6 si tout est juste, sinon 3 de moins et 1 de moins par carte mal placée', () => {
  const juste = mains({ p1: { fautes: 0, defausse: 2 }, p2: { fautes: 0 }, p3: { fautes: 2, passe: true, defausse: 1 } }, { annonce: 'p1' });
  const p = partieDe(crescendo, 3, [juste]);
  assert.equal(crescendo.manque(juste, p, nom), null);
  const m = crescendo.marque(juste, p, nom);
  assert.deepEqual(m.points, { p1: 8, p2: 3, p3: 0 });
  assert.equal(m.court, 'Camille annonce et réussit');
  assert.deepEqual(m.parJoueur.p1.lignes, ['Annonce réussie : 6', 'Défausse : 2']);
  assert.deepEqual(m.parJoueur.p3.lignes, ['2 cartes mal placées : −2', 'A passé à son dernier tour : 1', 'Défausse : 1']);
  const ratee = mains({ p1: { fautes: 2 }, p2: { fautes: 0, passe: true }, p3: { fautes: 1 } }, { annonce: 'p1' });
  const r = crescendo.marque(ratee, p, nom);
  assert.deepEqual(r.points, { p1: -5, p2: 4, p3: -1 });
  assert.equal(r.court, 'Camille annonce et se trompe');
  assert.deepEqual(r.parJoueur.p1.lignes, ['Annonce ratée : −3', '2 cartes mal placées : −2']);
});

test('Crescendo : l’exemple de la règle (sans annonce, trois cartes mal placées, une carte défaussée : -2)', () => {
  const manche = mains({ p1: { fautes: 0 }, p2: { fautes: 3, defausse: 1 } }, { annonce: 'p1' });
  assert.equal(crescendo.marque(manche, partieDe(crescendo, 2, [manche]), nom).points.p2, -2);
});

test('Crescendo : il faut dire qui a annoncé ; passer ne rapporte rien à l’annonceur ; sept cartes à cinq et six', () => {
  const p = partieDe(crescendo, 3, []);
  assert.match(crescendo.manque(mains({ p1: { fautes: 0 } }), p, nom), /qui a annoncé/);
  assert.match(crescendo.manque(mains({ p1: { fautes: 0 } }, { annonce: 'p2' }), p, nom), /Hugo/);
  const d = mains({ p1: { fautes: 0, passe: true } }, { annonce: 'p2' });
  crescendo.poser(p, d, null, 'annonce', 'p1');
  assert.deepEqual(d.mains.p1, { fautes: 0 }, 'la coche « a passé » de l’annonceur s’efface');
  assert.deepEqual(crescendo.champsDe(p, d, 'p1').map((c) => c.cle), ['fautes', 'defausse']);
  assert.deepEqual(crescendo.champsDe(p, d, 'p2').map((c) => c.cle), ['fautes', 'passe', 'defausse']);
  assert.equal(crescendo.apercu(mains({ p1: { fautes: 0 } }), p, 'p1', nom), null, 'sans annonceur connu, pas de calcul');
  const maxDe = (n) => crescendo.champsDe(partieDe(crescendo, n, []), crescendo.nouvelleDonne(), 'p1')[0].max;
  assert.deepEqual([2, 3, 4, 5, 6].map(maxDe), [8, 8, 8, 7, 7]);
  assert.deepEqual(crescendo.tableDe(p)[0].choix.map((c) => c.valeur), ['p1', 'p2', 'p3']);
});

test('Crescendo : trois manches ; égalité : les points gagnés en annonçant, puis la dernière manche', () => {
  const m = (annonce, a, b) => mains({ p1: a, p2: b }, { annonce });
  // Camille : 6 + 3 + 3 = 12 ; Hugo : 3 + 6 + 3 = 12. Chacun a gagné 6 points en annonçant ; dernière manche : 3 partout.
  const egal = partieDe(crescendo, 2, [m('p1', { fautes: 0 }, { fautes: 0 }), m('p2', { fautes: 0 }, { fautes: 0 }), m('p1', { fautes: 1, defausse: 7 }, { fautes: 0 })]);
  assert.equal(crescendo.finie(egal), true);
  assert.deepEqual(crescendo.resultat(egal).scores, { p1: 12, p2: 12 });
  assert.deepEqual(crescendo.resultat(egal).vainqueurs, ['p2'], 'Hugo a 6 points d’annonce, Camille 6 - 4 = 2');
  // Même total, mêmes points d'annonce : la dernière manche départage.
  const fin = partieDe(crescendo, 3, [
    mains({ p1: { fautes: 0 }, p2: { fautes: 0, passe: true }, p3: { fautes: 0 } }, { annonce: 'p3' }),
    mains({ p1: { fautes: 0, passe: true }, p2: { fautes: 0 }, p3: { fautes: 0 } }, { annonce: 'p3' }),
    mains({ p1: { fautes: 0 }, p2: { fautes: 0 }, p3: { fautes: 0 } }, { annonce: 'p3' }),
  ]);
  assert.deepEqual(crescendo.resultat(fin).scores, { p1: 10, p2: 10, p3: 18 });
  assert.deepEqual(crescendo.resultat(fin).rangs, { p3: 1, p1: 2, p2: 2 }, 'égalité jusqu’au bout : place partagée');
  const deux = partieDe(crescendo, 2, [m('p1', { fautes: 0 }, { fautes: 0 }), m('p1', { fautes: 0 }, { fautes: 0 })]);
  assert.equal(crescendo.finie(deux), false);
});

// --- Branchement ---

test('Barèmes : les cinq jeux sont branchés, avec leurs bornes, leur rappel et leur sens', () => {
  assert.deepEqual(BAREMES.map((j) => j.id), ['lama', 'gang-of-four', 'stick-em', 'tumblin-dice', 'crescendo']);
  for (const j of BAREMES) {
    assert.equal(moduleDuJeu({ id: j.id }), j);
    assert.equal(rappelDuJeu({ id: j.id }).verifie, true);
    assert.ok(j.rappel.length >= 3);
    assert.deepEqual(departDuJeu({ id: j.id }, 3).detail.donnes, [{ table: {}, mains: {} }]);
  }
  assert.deepEqual(BAREMES.map((j) => j.sens ?? 'haut'), ['bas', 'bas', 'haut', 'haut', 'haut']);
  assert.match(refusTablee({ id: 'gang-of-four', nom: 'Gang of Four' }, table(2)), /de 3 à 4 joueurs/);
  assert.equal(refusTablee({ id: 'stick-em', nom: 'Stick ’Em' }, table(8)), null);
  assert.match(refusTablee({ id: 'lama', nom: 'L.A.M.A.' }, table(7)), /de 2 à 6 joueurs/);
});
