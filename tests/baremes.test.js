// Étape 12, famille 6 : les jeux décrits pour le socle des manches à barème (js/jeux/baremes.js). Les cas viennent
// des règles relues sur rulespal.com le 30 décembre 2026 (leurs exemples chiffrés sont rejoués ici) et des fiches
// provisoires de l'étape 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAREMES, lama, gangOfFour, stickEm, tumblinDice, crescendo, nokosuDice, haggis, whenIDream, blueprints, tussieMussie, penaliteGang, cartesStickEm, FLEURS, compterFleurs } from '../js/jeux/baremes.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partieDe = (module, n, donnes, reglage = {}) => ({ participants: table(n), detail: { ...module.depart(reglage), donnes } });
const NOMS = { p1: 'Camille', p2: 'Hugo', p3: 'Inès', p4: 'Yanis', p5: 'Léa', p6: 'Tom' };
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

// --- Nokosu Dice ---
// Règle relue sur rulespal.com le 30 décembre 2026 : 1 point par pli ; prime à qui fait autant de plis que son dernier dé
// (ou aucun s'il a annoncé zéro), selon le nombre de paris tenus ; 10 de plus pour un zéro tenu.

const nokosu = (paris, plis) => mains(Object.fromEntries(paris.map((pari, i) => [`p${i + 1}`, { pari, plis: plis[i] }])));

test('Nokosu Dice à quatre : 1 point par pli, 30, 20 ou 10 points selon le nombre de paris tenus, rien si tous le tiennent', () => {
  const p = partieDe(nokosuDice, 4, []);
  const deux = nokosu([5, 4, 1, 0], [5, 4, 3, 2]);
  assert.equal(nokosuDice.manque(deux, p, nom), null);
  const m = nokosuDice.marque(deux, p, nom);
  assert.deepEqual(m.points, { p1: 25, p2: 24, p3: 3, p4: 2 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['5 plis : 5', 'Pari de 5 tenu, comme un autre joueur : 20']);
  assert.deepEqual(m.parJoueur.p3.lignes, ['3 plis : 3', 'Pari de 1 manqué']);
  assert.deepEqual(m.parJoueur.p4.lignes, ['2 plis : 2', 'Zéro annoncé, manqué']);
  assert.equal(m.court, 'Paris tenus : Camille et Hugo');
  assert.deepEqual(nokosuDice.marque(nokosu([6, 1, 1, 1], [6, 5, 3, 0]), p, nom).points, { p1: 36, p2: 5, p3: 3, p4: 0 }, 'seul à tenir : 30');
  assert.deepEqual(nokosuDice.marque(nokosu([6, 5, 3, 1], [6, 5, 3, 0]), p, nom).points, { p1: 16, p2: 15, p3: 13, p4: 0 }, 'trois paris tenus : 10');
  const tous = nokosuDice.marque(nokosu([6, 4, 3, 1], [6, 4, 3, 1]), p, nom);
  assert.deepEqual(tous.points, { p1: 6, p2: 4, p3: 3, p4: 1 }, 'quatre paris tenus : rien');
  assert.deepEqual(tous.parJoueur.p1.lignes, ['6 plis : 6', 'Pari de 6 tenu, comme tous : pas de prime']);
  assert.equal(nokosuDice.marque(nokosu([1, 1, 1, 1], [5, 4, 3, 2]), p, nom).court, 'Aucun pari tenu');
});

test('Nokosu Dice : un zéro annoncé et tenu rapporte 10 points de plus ; aucun pli sans l’avoir annoncé ne rapporte rien', () => {
  const p = partieDe(nokosuDice, 4, []);
  const m = nokosuDice.marque(nokosu([0, 6, 2, 1], [0, 6, 5, 3]), p, nom);
  assert.deepEqual(m.points, { p1: 30, p2: 26, p3: 5, p4: 3 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['Aucun pli', 'Zéro tenu, comme un autre joueur : 20', 'Prime du zéro : 10']);
  assert.deepEqual(nokosuDice.marque(nokosu([0, 1, 1, 1], [0, 7, 4, 3]), p, nom).points, { p1: 40, p2: 7, p3: 4, p4: 3 }, 'seul : 30 + 10');
  assert.equal(nokosuDice.marque(nokosu([3, 1, 2, 2], [0, 7, 4, 3]), p, nom).points.p1, 0);
});

test('Nokosu Dice à trois : douze plis, 20 points pour un seul pari tenu, 10 à deux, rien à trois', () => {
  const p = partieDe(nokosuDice, 3, []);
  assert.deepEqual(nokosuDice.champsDe(p, nokosuDice.nouvelleDonne(), 'p1').map((c) => [c.cle, c.min, c.max]), [['pari', 0, 6], ['plis', 0, 12]]);
  assert.equal(nokosuDice.champsDe(partieDe(nokosuDice, 4, []), nokosuDice.nouvelleDonne(), 'p1')[1].max, 14);
  assert.deepEqual(nokosuDice.marque(nokosu([6, 1, 1], [6, 4, 2]), p, nom).points, { p1: 26, p2: 4, p3: 2 });
  assert.deepEqual(nokosuDice.marque(nokosu([6, 4, 1], [6, 4, 2]), p, nom).points, { p1: 16, p2: 14, p3: 2 });
  assert.deepEqual(nokosuDice.marque(nokosu([6, 4, 2], [6, 4, 2]), p, nom).points, { p1: 6, p2: 4, p3: 2 });
  assert.deepEqual(nokosuDice.marque(nokosu([0, 6, 1], [0, 6, 6]), p, nom).points, { p1: 20, p2: 16, p3: 6 }, 'zéro tenu à trois : 10 + 10');
});

test('Nokosu Dice : le total des plis est contrôlé, la partie dure quatre manches, l’égalité se partage', () => {
  const p4 = partieDe(nokosuDice, 4, []);
  assert.match(nokosuDice.manque(nokosu([5, 4, 1, 0], [5, 4, 3, 1]), p4, nom), /14 plis à quatre joueurs : 13 sont comptés/);
  assert.match(nokosuDice.manque(nokosu([6, 4, 2], [6, 4, 3]), partieDe(nokosuDice, 3, []), nom), /12 plis à trois joueurs : 13 sont comptés/);
  assert.match(nokosuDice.manque(mains({ p1: { pari: 5, plis: 5 }, p2: { plis: 4 }, p3: { pari: 1, plis: 3 }, p4: { pari: 0, plis: 2 } }), p4, nom), /pari de Hugo/);
  const manche = nokosu([6, 4, 2], [6, 4, 2]);
  assert.equal(nokosuDice.finie(partieDe(nokosuDice, 3, [manche, manche, manche])), false);
  const fin = partieDe(nokosuDice, 3, [manche, manche, manche, nokosu([2, 4, 6], [2, 4, 6])]);
  assert.equal(nokosuDice.finie(fin), true);
  assert.deepEqual(nokosuDice.resultat(fin).scores, { p1: 20, p2: 16, p3: 12 });
  const egal = partieDe(nokosuDice, 3, [manche, manche, nokosu([4, 6, 2], [4, 6, 2]), nokosu([4, 6, 2], [4, 6, 2])]);
  assert.deepEqual(nokosuDice.resultat(egal).vainqueurs, ['p1', 'p2']);
});

// --- Haggis ---
// Règle relue sur rulespal.com le 30 décembre 2026. Points des cartes prises : 3, 5, 7 et 9 valent 1, valet 2, dame 3,
// roi 5 (36 points à deux, 50 à trois) ; 5 points par carte restée chez l'adversaire à qui sort ; paris de 5, 15 ou 30.

test('Haggis à deux : l’exemple de la règle, pari tenu par celui qui sort, pari manqué versé à l’adversaire', () => {
  const manche = mains({ p1: { pari: 30, adverse: 2, cartes: 30 }, p2: { pari: 15, cartes: 6 } }, { premier: 'p1' });
  const p = partieDe(haggis, 2, [manche]);
  assert.deepEqual(haggis.tableDe(p).map((c) => c.cle), ['premier']);
  assert.deepEqual(haggis.champsDe(p, manche, 'p1').map((c) => c.cle), ['pari', 'adverse', 'cartes']);
  assert.deepEqual(haggis.champsDe(p, manche, 'p2').map((c) => c.cle), ['pari', 'cartes']);
  assert.equal(haggis.manque(manche, p, nom), null);
  const m = haggis.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 85, p2: 6 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['Cartes prises : 30', '2 cartes restées à Hugo × 5 = 10', 'Pari de 30 tenu : 30', 'Pari manqué de Hugo : 15']);
  assert.deepEqual(m.parJoueur.p2.lignes, ['Cartes prises : 6', 'Pari de 15 manqué']);
  assert.equal(m.court, 'Camille sort');
  // Sans pari : les cartes et les cartes restées.
  const simple = mains({ p1: { cartes: 20 }, p2: { adverse: 5, cartes: 16 } }, { premier: 'p2' });
  assert.deepEqual(haggis.marque(simple, p, nom).points, { p1: 20, p2: 41 });
});

test('Haggis à trois : l’exemple de la règle, un pari manqué va au premier sorti et à qui n’avait pas parié', () => {
  const manche = mains({ p1: { pari: 30, adverse: 6, cartes: 22 }, p2: { pari: 15, cartes: 10 }, p3: { dernier: 3, cartes: 18 } }, { premier: 'p1', deuxieme: 'p3' });
  const p = partieDe(haggis, 3, [manche]);
  assert.deepEqual(haggis.tableDe(p).map((c) => c.cle), ['premier', 'deuxieme']);
  assert.deepEqual(haggis.champsDe(p, manche, 'p1').map((c) => c.cle), ['pari', 'adverse', 'cartes']);
  assert.deepEqual(haggis.champsDe(p, manche, 'p3').map((c) => c.cle), ['pari', 'dernier', 'cartes']);
  assert.deepEqual(haggis.champsDe(p, manche, 'p2').map((c) => c.cle), ['pari', 'cartes']);
  assert.equal(haggis.manque(manche, p, nom), null);
  const m = haggis.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 22 + 30 + 30 + 15, p2: 10, p3: 18 + 15 + 15 });
  assert.deepEqual(m.parJoueur.p3.lignes, ['Cartes prises : 18', '3 cartes restées au dernier × 5 = 15', 'Pari manqué de Hugo : 15']);
  assert.equal(m.court, 'Camille sort, puis Inès');
  // Deux paris manqués : le premier sorti prend les deux ; un parieur ne touche rien du pari de l'autre.
  const rates = mains({ p1: { adverse: 4, cartes: 30 }, p2: { pari: 15, dernier: 1, cartes: 12 }, p3: { pari: 5, cartes: 8 } }, { premier: 'p1', deuxieme: 'p2' });
  assert.deepEqual(haggis.marque(rates, p, nom).points, { p1: 30 + 20 + 15 + 5, p2: 12 + 5, p3: 8 });
});

test('Haggis : les points des cartes sont contrôlés (36 à deux, 50 à trois), le deuxième sorti n’est pas le premier', () => {
  const p2 = partieDe(haggis, 2, []);
  assert.match(haggis.manque(mains({ p1: { adverse: 2, cartes: 30 }, p2: { cartes: 7 } }, { premier: 'p1' }), p2, nom), /36 points à deux joueurs : 37 sont comptés/);
  assert.match(haggis.manque(mains({ p1: { cartes: 30 }, p2: { cartes: 6 } }, { premier: 'p1' }), p2, nom), /cartes restaient à l’adversaire de Camille/);
  assert.match(haggis.manque(mains({ p1: { adverse: 2, cartes: 30 }, p2: { cartes: 6 } }), p2, nom), /qui est sorti/);
  const p3 = partieDe(haggis, 3, []);
  const meme = mains({ p1: { adverse: 6, cartes: 22 }, p2: { cartes: 10 }, p3: { cartes: 18 } }, { premier: 'p1', deuxieme: 'p1' });
  assert.match(haggis.manque(meme, p3, nom), /deuxième sorti/);
  const faux = mains({ p1: { adverse: 6, cartes: 22 }, p2: { cartes: 10 }, p3: { dernier: 3, cartes: 17 } }, { premier: 'p1', deuxieme: 'p3' });
  assert.match(haggis.manque(faux, p3, nom), /50 points à trois joueurs : 49 sont comptés/);
});

test('Haggis : partie en 250 points, ou 350 ; à égalité en tête, on joue une manche de plus', () => {
  assert.equal(haggis.seuil(haggis.depart()), 250);
  assert.equal(haggis.seuil(haggis.depart({ seuil: 350 })), 350);
  assert.deepEqual(optionsDuJeu({ id: 'haggis' }).map((o) => o.id), ['seuil']);
  const grosse = (qui) => mains({ p1: { pari: qui === 'p1' ? 30 : 0, adverse: qui === 'p1' ? 14 : undefined, cartes: qui === 'p1' ? 36 : 0 }, p2: { pari: qui === 'p2' ? 30 : 0, adverse: qui === 'p2' ? 14 : undefined, cartes: qui === 'p2' ? 36 : 0 } }, { premier: qui });
  const une = partieDe(haggis, 2, [grosse('p1')]);
  assert.deepEqual(haggis.totaux(une), { p1: 136, p2: 0 });
  assert.equal(haggis.finie(une), false);
  const deux = partieDe(haggis, 2, [grosse('p1'), grosse('p1')]);
  assert.equal(haggis.finie(deux), true, '272 points');
  assert.deepEqual(haggis.resultat(deux).vainqueurs, ['p1']);
  assert.equal(haggis.finie(partieDe(haggis, 2, [grosse('p1'), grosse('p1')], { seuil: 350 })), false);
  const egal = partieDe(haggis, 2, [grosse('p1'), grosse('p1'), grosse('p2'), grosse('p2')]);
  assert.equal(haggis.finie(egal), false, '272 partout : la partie continue');
});

// --- When I Dream ---
// Règle relue sur rulespal.com le 30 décembre 2026 : une manche par joueur ; fées 1 point par carte jaune, croque-mitaines
// 1 par carte bleue, rêveur 1 par carte jaune et 2 de plus s'il cite tous les mots ; marchands de sable selon l'écart.

const reve = (roles, jaunes, bleues, recit = false, penalites = {}) => mains(
  Object.fromEntries(Object.entries(roles).map(([id, role]) => [id, { role, ...(penalites[id] ? { penalites: penalites[id] } : {}) }])),
  { jaunes, bleues, ...(recit ? { recit: true } : {}) });

test('When I Dream : l’exemple de la règle, trois cartes jaunes et deux bleues', () => {
  const manche = reve({ p1: 'fee', p2: 'fee', p3: 'reveur', p4: 'croque', p5: 'croque', p6: 'marchand' }, 3, 2, true);
  const p = partieDe(whenIDream, 6, [manche]);
  assert.deepEqual(whenIDream.tableDe(p).map((c) => [c.cle, c.type]), [['jaunes', 'pas'], ['bleues', 'pas'], ['recit', 'coche']]);
  assert.deepEqual(whenIDream.champsDe(p, manche, 'p1').map((c) => [c.cle, c.type]), [['role', 'jetons'], ['penalites', 'pas']]);
  assert.equal(whenIDream.manque(manche, p, nom), null);
  const m = whenIDream.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 3, p2: 3, p3: 5, p4: 2, p5: 2, p6: 3 });
  assert.deepEqual(m.parJoueur.p3.lignes, ['Rêveur : 3 cartes jaunes', 'Tous les mots cités : 2']);
  assert.deepEqual(m.parJoueur.p1.lignes, ['Fée : 3 cartes jaunes']);
  assert.deepEqual(m.parJoueur.p4.lignes, ['Croque-mitaine : 2 cartes bleues']);
  assert.deepEqual(m.parJoueur.p6.lignes, ['Marchand de sable : une carte d’écart, le plus grand côté, 3']);
  assert.equal(m.court, 'Inès rêve : 3 jaunes, 2 bleues');
});

test('When I Dream : le marchand de sable selon l’écart entre les deux côtés', () => {
  const p = partieDe(whenIDream, 4, []);
  const marchand = (jaunes, bleues) => whenIDream.marque(reve({ p1: 'reveur', p2: 'fee', p3: 'croque', p4: 'marchand' }, jaunes, bleues), p, nom);
  assert.equal(marchand(3, 3).points.p4, 5, 'égalité : les cartes jaunes, plus 2');
  assert.deepEqual(marchand(3, 3).parJoueur.p4.lignes, ['Marchand de sable : égalité des deux côtés, 3 + 2']);
  assert.equal(marchand(4, 3).points.p4, 4);
  assert.equal(marchand(2, 3).points.p4, 3);
  assert.equal(marchand(5, 2).points.p4, 2, 'deux cartes d’écart ou plus : le plus petit côté');
  assert.deepEqual(marchand(5, 2).parJoueur.p4.lignes, ['Marchand de sable : 3 cartes d’écart, le plus petit côté, 2']);
  assert.equal(marchand(1, 4).points.p4, 1);
  assert.equal(marchand(4, 0).points.p1, 4, 'sans le récit, le rêveur ne marque que les cartes jaunes');
});

test('When I Dream : un rêveur par manche, chacun une seule fois, et pas plus de rôles que le jeu n’en compte', () => {
  const p = partieDe(whenIDream, 4, []);
  assert.match(whenIDream.manque(reve({ p1: 'fee', p2: 'croque', p3: 'marchand', p4: 'marchand' }, 3, 2), p, nom), /Personne ne rêve/);
  assert.match(whenIDream.manque(reve({ p1: 'reveur', p2: 'reveur', p3: 'marchand', p4: 'marchand' }, 3, 2), p, nom), /Un seul rêveur/);
  assert.match(whenIDream.manque(reve({ p1: 'reveur', p2: 'fee', p3: 'fee', p4: 'marchand' }, 3, 2), p, nom), /une seule fée à 4 joueurs/);
  assert.match(whenIDream.manque(reve({ p1: 'reveur', p2: 'croque', p3: 'croque', p4: 'marchand' }, 3, 2), p, nom), /un seul croque-mitaine à 4 joueurs/);
  assert.equal(whenIDream.manque(reve({ p1: 'reveur', p2: 'marchand', p3: 'croque', p4: 'marchand' }, 3, 2), p, nom), null, 'deux marchands de sable à quatre');
  assert.match(whenIDream.manque(reve({ p1: 'reveur', p2: 'fee', p3: 'croque', p4: 'marchand' }, 0, 0), p, nom), /Compte les cartes/);
  assert.match(whenIDream.manque(mains({ p1: { role: 'reveur' }, p2: { role: 'fee' }, p3: { role: 'croque' } }, { jaunes: 3, bleues: 2 }), p, nom), /rôle de Yanis/);
  // À huit : quatre fées, trois croque-mitaines, un marchand de sable.
  const huit = partieDe(whenIDream, 8, []);
  assert.match(whenIDream.manque(reve({ p1: 'reveur', p2: 'marchand', p3: 'marchand', p4: 'fee', p5: 'fee', p6: 'fee', p7: 'croque', p8: 'croque' }, 3, 2), huit, nom), /un seul marchand de sable à 8 joueurs/);
  // Chacun rêve une fois : Camille ne peut pas rêver deux manches.
  const m1 = reve({ p1: 'reveur', p2: 'fee', p3: 'croque', p4: 'marchand' }, 3, 2);
  const m2 = reve({ p1: 'reveur', p2: 'marchand', p3: 'fee', p4: 'croque' }, 1, 1);
  assert.match(whenIDream.manque(m2, partieDe(whenIDream, 4, [m1, m2]), nom), /Camille a déjà rêvé à la manche 1/);
  assert.equal(whenIDream.manque(m1, partieDe(whenIDream, 4, [m1, m2]), nom), null, 'la première manche reste juste');
});

test('When I Dream : autant de manches que de joueurs, pénalités ôtées à la fin, égalité au moins de pénalités', () => {
  const tour = (reveur, penalites = {}) => {
    const autres = ['fee', 'croque', 'marchand'];
    return reve(Object.fromEntries(['p1', 'p2', 'p3', 'p4'].map((id) => [id, id === reveur ? 'reveur' : autres.shift()])), 3, 3, false, penalites);
  };
  assert.equal(whenIDream.manches(partieDe(whenIDream, 4, [])), 4);
  assert.equal(whenIDream.manches(partieDe(whenIDream, 7, [])), 7);
  const trois = partieDe(whenIDream, 4, [tour('p1'), tour('p2'), tour('p3')]);
  assert.equal(whenIDream.finie(trois), false);
  const p = partieDe(whenIDream, 4, [tour('p1', { p2: 2 }), tour('p2'), tour('p3', { p1: 1 }), tour('p4')]);
  assert.equal(whenIDream.finie(p), true);
  const totaux = whenIDream.totaux(p);
  const r = whenIDream.resultat(p);
  assert.equal(r.scores.p2, totaux.p2 - 2, 'deux cartes de pénalité : deux points de moins à la fin');
  assert.equal(r.scores.p1, totaux.p1 - 1);
  assert.equal(r.scores.p3, totaux.p3);
  // Même total : celui qui a le moins de pénalités passe devant.
  const a = reve({ p1: 'reveur', p2: 'fee', p3: 'croque', p4: 'marchand' }, 4, 3, false, { p2: 1 });
  const fin = partieDe(whenIDream, 4, [a]);
  assert.deepEqual(whenIDream.marque(a, fin, nom).points, { p1: 4, p2: 4, p3: 3, p4: 4 });
  assert.deepEqual(whenIDream.scores(fin), { p1: 4, p2: 3, p3: 3, p4: 4 });
  assert.equal(whenIDream.departage(fin).p3 > whenIDream.departage(fin).p2, true);
});

// --- Blueprints ---
// Règle relue sur rulespal.com le 30 décembre 2026 ; valeur des cartes recoupée sur deux critiques : or 3, argent 2,
// bronze 1, chaque prix 2. À deux, l'argent seul ; à trois, l'or et l'argent.

const plans = (m, rangs = {}) => mains(Object.fromEntries(Object.entries(m).map(([id, v]) => [id, { batiment: Array.isArray(v) ? v[0] : v, ...(Array.isArray(v) ? { prix: v.slice(1) } : {}), ...(rangs[id] ? { rang: rangs[id] } : {}) }])));

test('Blueprints à quatre : l’or, l’argent et le bronze aux trois meilleurs bâtiments, 2 points par prix', () => {
  const manche = plans({ p1: [23, 'gratte-ciel'], p2: 19, p3: 30, p4: [12, 'integrite', 'materiaux'] });
  const p = partieDe(blueprints, 4, [manche]);
  assert.deepEqual(blueprints.champsDe(p, manche, 'p1').map((c) => c.cle), ['batiment', 'prix']);
  assert.equal(blueprints.manque(manche, p, nom), null);
  const m = blueprints.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 4, p2: 1, p3: 3, p4: 4 });
  assert.deepEqual(m.parJoueur.p3.lignes, ['Bâtiment à 30 points, le meilleur : médaille d’or, 3']);
  assert.deepEqual(m.parJoueur.p1.lignes, ['Bâtiment à 23 points, le deuxième : médaille d’argent, 2', 'Prix du gratte-ciel : 2']);
  assert.deepEqual(m.parJoueur.p2.lignes, ['Bâtiment à 19 points, le troisième : médaille de bronze, 1']);
  assert.deepEqual(m.parJoueur.p4.lignes, ['Bâtiment à 12 points : pas de médaille', 'Deux prix (intégrité, matériaux) : 4']);
  assert.equal(m.court, 'Or : Inès');
});

test('Blueprints à deux et à trois : l’argent seul à deux, l’or et l’argent à trois', () => {
  const deux = blueprints.marque(plans({ p1: 14, p2: 21 }), partieDe(blueprints, 2, []), nom);
  assert.deepEqual(deux.points, { p1: 0, p2: 2 });
  assert.deepEqual(deux.parJoueur.p2.lignes, ['Bâtiment à 21 points, le meilleur : médaille d’argent, 2']);
  assert.equal(deux.court, 'Argent : Hugo');
  assert.deepEqual(blueprints.marque(plans({ p1: 14, p2: 21, p3: [9, 'geometre'] }), partieDe(blueprints, 3, []), nom).points, { p1: 2, p2: 3, p3: 2 });
});

test('Blueprints : à égalité de bâtiments, l’app demande qui passe devant ; un prix ne va qu’à un joueur', () => {
  const p = partieDe(blueprints, 3, []);
  const egal = plans({ p1: 23, p2: 23, p3: 10 });
  assert.deepEqual(blueprints.champsDe(p, egal, 'p1').map((c) => c.cle), ['batiment', 'rang', 'prix']);
  assert.deepEqual(blueprints.champsDe(p, egal, 'p3').map((c) => c.cle), ['batiment', 'prix']);
  assert.match(blueprints.manque(egal, p, nom), /Camille/);
  // L'exemple de la règle : A et B à 23 points, B l'emporte aux matériaux demandés.
  const tranche = plans({ p1: 23, p2: 23, p3: 10 }, { p1: 2, p2: 1 });
  assert.equal(blueprints.manque(tranche, p, nom), null);
  assert.deepEqual(blueprints.marque(tranche, p, nom).points, { p1: 2, p2: 3, p3: 0 });
  assert.match(blueprints.manque(plans({ p1: 23, p2: 23, p3: 10 }, { p1: 1, p2: 1 }), p, nom), /Camille et Hugo ont 23 points/);
  assert.match(blueprints.manque(plans({ p1: [23, 'gratte-ciel'], p2: [20, 'gratte-ciel'], p3: 10 }), p, nom), /prix du gratte-ciel/);
});

test('Blueprints : trois manches ; égalité finale aux prix, puis aux médailles d’or, d’argent, de bronze', () => {
  const m1 = plans({ p1: 30, p2: [20, 'gratte-ciel'], p3: 10 });
  assert.equal(blueprints.finie(partieDe(blueprints, 3, [m1, m1])), false);
  const p = partieDe(blueprints, 3, [m1, plans({ p1: 10, p2: 30, p3: 20 }), plans({ p1: [20, 'integrite', 'geometre'], p2: 10, p3: 30 })]);
  assert.equal(blueprints.finie(p), true);
  assert.deepEqual(blueprints.resultat(p).scores, { p1: 9, p2: 7, p3: 5 });
  // Camille et Inès à 5 points : Camille a un prix, Inès aucun.
  const serre = partieDe(blueprints, 3, [plans({ p1: [10, 'gratte-ciel'], p2: 30, p3: 20 }), plans({ p1: 10, p2: 20, p3: 30 }), plans({ p1: 30, p2: 10, p3: 10 }, { p2: 1, p3: 2 })]);
  assert.deepEqual(blueprints.resultat(serre).scores, { p1: 5, p2: 7, p3: 5 });
  const d = blueprints.departage(serre);
  assert.equal(d.p1 > d.p3, true, 'un prix passe devant');
  const sansPrix = partieDe(blueprints, 3, [plans({ p1: 30, p2: 20, p3: 10 }), plans({ p1: 10, p2: 20, p3: 30 }), plans({ p1: 10, p2: 30, p3: 20 })]);
  assert.deepEqual(blueprints.resultat(sansPrix).scores, { p1: 3, p2: 7, p3: 5 });
  const or = blueprints.departage(partieDe(blueprints, 4, [plans({ p1: 40, p2: 30, p3: 20, p4: 10 }), plans({ p1: 10, p2: 30, p3: 40, p4: 20 })]));
  assert.equal(or.p1 > or.p2, true, 'sans prix, une médaille d’or passe devant deux médailles d’argent');
});

// --- Tussie Mussie ---
// Règle relue sur rulespal.com le 31 décembre 2026 : dix-huit fleurs, leurs cœurs et leurs effets, recoupés sur la
// liste de gamewithfamily.com (camélia : un cœur, sans effet) et sur un exemple de whatsericplaying.com (phlox, souci
// et rose rouge : 8 points). Les autres cas appliquent le texte de chaque carte.

const fleurs = (ordre, souvenirs = []) => ({ fleurs: ordre, ...(souvenirs.length ? { souvenirs } : {}) });
const pointsDesFleurs = (ordre, souvenirs = []) => compterFleurs(ordre, souvenirs).cartes.map((c) => c.points);

test('Tussie Mussie : dix-huit fleurs, cinq couleurs, dix cœurs', () => {
  assert.equal(FLEURS.length, 18);
  assert.equal(new Set(FLEURS.map((f) => f.id)).size, 18);
  assert.deepEqual(['rouge', 'rose', 'violet', 'blanc', 'jaune'].map((c) => FLEURS.filter((f) => f.couleur === c).length), [4, 4, 4, 3, 3]);
  assert.equal(FLEURS.reduce((n, f) => n + f.coeurs, 0), 10);
  assert.deepEqual(FLEURS.filter((f) => f.coeurs === 2).map((f) => f.id), ['phlox', 'souci']);
  assert.deepEqual(FLEURS.filter((f) => f.coeurs === 1).map((f) => f.id).sort(), ['camelia', 'chevrefeuille', 'gueule-de-loup', 'myosotis', 'orchidee', 'pivoine']);
});

test('Tussie Mussie : 1 point par cœur, au bouquet comme en souvenir ; la rose rouge en ajoute 1 par cœur', () => {
  assert.deepEqual(pointsDesFleurs(['camelia', 'phlox', 'pied-d-alouette', 'gueule-de-loup'], ['phlox', 'gueule-de-loup']), [1, 2, 0, 1]);
  // L'exemple d'une critique : phlox, souci et rose rouge font 8 points (2 cœurs, 2 cœurs, 1 point par cœur).
  assert.equal(compterFleurs(['phlox', 'souci', 'rose-rouge']).points, 8);
  assert.deepEqual(pointsDesFleurs(['rose-rouge', 'phlox', 'camelia', 'orchidee']), [4, 2, 1, 1]);
});

test('Tussie Mussie : tulipe rouge, rose rose et violette comptent les fleurs de leur couleur, l’œillet les couleurs', () => {
  assert.deepEqual(pointsDesFleurs(['tulipe-rouge', 'camelia', 'rose-rouge', 'violette']), [3, 1, 1, 1]);
  assert.deepEqual(pointsDesFleurs(['rose-rose', 'phlox', 'pivoine', 'pied-d-alouette']), [4, 2, 1, 0]);
  assert.deepEqual(pointsDesFleurs(['violette', 'hyacinthe', 'myosotis', 'camelia']), [3, 0, 2, 1]);
  assert.deepEqual(pointsDesFleurs(['oeillet', 'camelia', 'phlox', 'violette']), [4, 1, 2, 1]);
  assert.deepEqual(pointsDesFleurs(['oeillet', 'chevrefeuille', 'souci'], ['oeillet', 'souci']), [1, 1, 2], 'trois fleurs jaunes : une seule couleur');
});

test('Tussie Mussie : l’orchidée prend la couleur qui rapporte le plus, et reste blanche si cela ne change rien', () => {
  const rouge = compterFleurs(['tulipe-rouge', 'camelia', 'orchidee', 'phlox']);
  assert.equal(rouge.points, 7);
  assert.equal(rouge.orchidee, 'rouge');
  assert.deepEqual(rouge.cartes.map((c) => c.points), [3, 1, 1, 2]);
  // Œillet, gardénia (blanc), orchidée, camélia : en rose, l'orchidée fait une quatrième couleur.
  const rose = compterFleurs(['oeillet', 'gardenia', 'orchidee', 'camelia']);
  assert.equal(rose.points, 6);
  assert.equal(rose.orchidee, 'rose');
  assert.equal(compterFleurs(['rose-rouge', 'phlox', 'camelia', 'orchidee']).orchidee, null, 'aucune couleur ne rapporte plus : elle reste blanche');
  assert.equal(compterFleurs(['oeillet', 'orchidee', 'camelia', 'phlox']).orchidee, null, 'blanche, elle fait déjà une quatrième couleur');
});

test('Tussie Mussie : amaryllis, gardénia et pivoine regardent le bouquet et les souvenirs', () => {
  assert.deepEqual(pointsDesFleurs(['amaryllis', 'gardenia', 'pivoine', 'phlox'], ['gardenia', 'phlox']), [2, 2, 3, 2]);
  assert.deepEqual(pointsDesFleurs(['amaryllis', 'gardenia', 'pivoine', 'phlox']), [4, 0, 1, 2]);
  assert.deepEqual(pointsDesFleurs(['amaryllis', 'gardenia', 'pivoine', 'phlox'], ['amaryllis']), [3, 1, 1, 2], 'en souvenir, l’amaryllis compte encore les fleurs du bouquet');
  assert.deepEqual(pointsDesFleurs(['pivoine', 'souci', 'phlox'], ['phlox']), [3, 2, 2], 'avec le souci, deux fleurs au bouquet sur trois');
});

test('Tussie Mussie : myosotis et chèvrefeuille regardent leurs voisines, d’où l’ordre', () => {
  assert.deepEqual(pointsDesFleurs(['phlox', 'myosotis', 'souci']), [2, 5, 2]);
  assert.deepEqual(pointsDesFleurs(['myosotis', 'phlox', 'camelia', 'pied-d-alouette']), [3, 2, 1, 0]);
  assert.deepEqual(pointsDesFleurs(['phlox', 'myosotis', 'camelia', 'pied-d-alouette'], ['phlox']), [2, 4, 1, 0], 'un cœur voisin compte aussi en souvenir');
  assert.deepEqual(pointsDesFleurs(['amaryllis', 'chevrefeuille', 'gardenia', 'violette'], ['gardenia']), [3, 2, 1, 1], 'une seule voisine au bouquet');
  assert.deepEqual(pointsDesFleurs(['amaryllis', 'chevrefeuille', 'violette', 'gardenia'], ['chevrefeuille']), [3, 3, 1, 1], 'en souvenir, il compte encore ses voisines du bouquet');
  assert.deepEqual(pointsDesFleurs(['chevrefeuille', 'amaryllis', 'violette', 'gardenia']), [2, 4, 1, 0], 'au bout de la rangée : une seule voisine');
});

test('Tussie Mussie : la marguerite compte les autres fleurs sans cœur, l’hyacinthe vaut 3 sans aucun cœur', () => {
  assert.deepEqual(pointsDesFleurs(['marguerite', 'rose-rose', 'violette', 'phlox']), [2, 2, 1, 2], 'le phlox est rose : deux fleurs roses pour la rose rose');
  assert.deepEqual(pointsDesFleurs(['hyacinthe', 'marguerite', 'rose-rose', 'violette']), [3, 3, 1, 2]);
  assert.deepEqual(pointsDesFleurs(['hyacinthe', 'camelia', 'rose-rose', 'violette']), [0, 1, 1, 2]);
});

test('Tussie Mussie : on touche les fleurs de gauche à droite, quatre, ou trois avec le souci', () => {
  const p = partieDe(tussieMussie, 2, []);
  const d = tussieMussie.nouvelleDonne();
  assert.deepEqual(tussieMussie.champsDe(p, d, 'p1').map((c) => [c.cle, c.type]), [['souvenirs', 'faces'], ['fleurs', 'cartes']]);
  const [faces, cartes] = tussieMussie.champsDe(p, d, 'p1');
  assert.equal(tussieMussie.cartesDe(cartes).length, 18);
  assert.match(tussieMussie.manque(d, p, nom), /fleurs de Camille, de gauche à droite/);
  for (const f of ['phlox', 'myosotis', 'camelia']) assert.equal(tussieMussie.toucher(p, d, 'p1', cartes, f), null);
  assert.equal(tussieMussie.apercu(d, p, 'p1', nom), null, 'trois fleurs sans le souci : pas encore de score');
  assert.match(tussieMussie.manque(d, p, nom), /Camille a 3 fleurs : il en faut 4/);
  assert.equal(tussieMussie.toucher(p, d, 'p1', cartes, 'pied-d-alouette'), null);
  assert.match(tussieMussie.toucher(p, d, 'p1', cartes, 'violette'), /Quatre fleurs au plus/);
  assert.equal(tussieMussie.retourner(p, d, 'p1', faces, 'phlox'), null);
  assert.deepEqual(d.mains.p1, { fleurs: ['phlox', 'myosotis', 'camelia', 'pied-d-alouette'], souvenirs: ['phlox'] });
  assert.equal(tussieMussie.apercu(d, p, 'p1', nom).points, 7);
  for (const f of ['pivoine', 'souci', 'rose-rouge', 'violette']) tussieMussie.toucher(p, d, 'p2', cartes, f);
  assert.match(tussieMussie.manque(d, p, nom), /Souci.*Hugo.*trois/);
  tussieMussie.toucher(p, d, 'p2', cartes, 'violette');
  assert.equal(tussieMussie.manque(d, p, nom), null);
  assert.deepEqual(tussieMussie.marque(d, p, nom).points, { p1: 7, p2: 6 });
});

test('Tussie Mussie : trois fleurs sans le souci ne passent qu’avec le pied-d’alouette, et une fleur n’a qu’un bouquet', () => {
  const p = partieDe(tussieMussie, 2, []);
  const sansSouci = mains({ p1: fleurs(['pied-d-alouette', 'camelia', 'phlox']), p2: fleurs(['violette', 'myosotis', 'oeillet', 'gardenia']) });
  assert.equal(tussieMussie.manque(sansSouci, p, nom), null, 'le souci a défaussé une fleur, puis le pied-d’alouette l’a remplacé');
  const double = mains({ p1: fleurs(['phlox', 'camelia', 'rose-rose', 'orchidee']), p2: fleurs(['violette', 'phlox', 'oeillet', 'gardenia']) });
  assert.match(tussieMussie.manque(double, p, nom), /Phlox.*Camille et chez Hugo/);
});

test('Tussie Mussie : le détail d’un bouquet s’écrit fleur par fleur', () => {
  const manche = mains({
    p1: fleurs(['tulipe-rouge', 'camelia', 'orchidee', 'phlox'], ['phlox']),
    p2: fleurs(['myosotis', 'souci', 'chevrefeuille'], ['souci']),
    p3: fleurs(['hyacinthe', 'marguerite', 'amaryllis', 'gardenia'], ['marguerite', 'gardenia']),
  });
  const p = partieDe(tussieMussie, 3, [manche]);
  assert.equal(tussieMussie.manque(manche, p, nom), null);
  const m = tussieMussie.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 7, p2: 6, p3: 10 });
  assert.deepEqual(m.parJoueur.p1.lignes, ['Tulipe rouge : 3 (fleurs rouges)', 'Camélia : 1', 'Orchidée : 1 (comptée en rouge)', 'Phlox : 2']);
  assert.deepEqual(m.parJoueur.p2.lignes, ['Myosotis : 3 (2 cœurs voisins)', 'Souci : 2', 'Chèvrefeuille : 1']);
  assert.deepEqual(m.parJoueur.p3.lignes, ['Hyacinthe : 3 (aucun cœur)', 'Marguerite : 3 (autres fleurs sans cœur)', 'Amaryllis : 2 (fleurs du bouquet)', 'Gardénia : 2 (souvenirs)']);
  assert.equal(m.court, 'Meilleur bouquet : Inès');
});

test('Tussie Mussie : trois manches, de 2 à 4 joueurs, le plus haut total gagne et l’égalité se partage', () => {
  const m1 = mains({ p1: fleurs(['phlox', 'myosotis', 'souci']), p2: fleurs(['camelia', 'pied-d-alouette', 'violette', 'gardenia']) });
  const m2 = mains({ p1: fleurs(['camelia', 'pied-d-alouette', 'violette', 'gardenia']), p2: fleurs(['phlox', 'myosotis', 'souci']) });
  assert.equal(tussieMussie.finie(partieDe(tussieMussie, 2, [m1, m2])), false);
  const p = partieDe(tussieMussie, 2, [m1, m2, m1]);
  assert.equal(tussieMussie.finie(p), true);
  assert.deepEqual(tussieMussie.resultat(p).scores, { p1: 20, p2: 13 });
  assert.deepEqual(tussieMussie.resultat(p).vainqueurs, ['p1']);
  const egal = partieDe(tussieMussie, 2, [m1, m2, mains({ p1: fleurs(['camelia', 'phlox', 'pied-d-alouette', 'rose-rose']), p2: fleurs(['oeillet', 'violette', 'gardenia', 'myosotis']) })]);
  assert.deepEqual(tussieMussie.resultat(egal).scores, { p1: 17, p2: 17 });
  assert.deepEqual(tussieMussie.resultat(egal).vainqueurs, ['p1', 'p2']);
  assert.match(refusTablee({ id: 'tussie-mussie', nom: 'Tussie Mussie' }, table(5)), /de 2 à 4 joueurs/);
  assert.equal(refusTablee({ id: 'tussie-mussie', nom: 'Tussie Mussie' }, table(2)), null);
});

// --- Branchement ---

// Colosseum, onzième jeu de la liste depuis la séance 74, a ses tests dans tests/colosseum.test.js.
test('Barèmes : les dix jeux sont branchés, avec leurs bornes, leur rappel et leur sens', () => {
  assert.deepEqual(BAREMES.slice(0, 10).map((j) => j.id), ['lama', 'gang-of-four', 'stick-em', 'tumblin-dice', 'crescendo', 'nokosu-dice', 'haggis', 'when-i-dream', 'blueprints', 'tussie-mussie']);
  for (const j of BAREMES) {
    assert.equal(moduleDuJeu({ id: j.id }), j);
    assert.equal(rappelDuJeu({ id: j.id }).verifie, true);
    assert.ok(j.rappel.length >= 3);
    assert.deepEqual(departDuJeu({ id: j.id }, 3).detail.donnes, [{ table: {}, mains: {} }]);
  }
  assert.deepEqual(BAREMES.map((j) => j.sens ?? 'haut'), ['bas', 'bas', 'haut', 'haut', 'haut', 'haut', 'haut', 'haut', 'haut', 'haut', 'haut']);
  assert.match(refusTablee({ id: 'haggis', nom: 'Haggis' }, table(4)), /de 2 à 3 joueurs/);
  assert.match(refusTablee({ id: 'when-i-dream', nom: 'When I Dream' }, table(3)), /de 4 à 10 joueurs/);
  assert.match(refusTablee({ id: 'nokosu-dice', nom: 'Nokosu Dice' }, table(5)), /de 3 à 4 joueurs/);
  assert.equal(refusTablee({ id: 'blueprints', nom: 'Blueprints' }, table(2)), null);
  assert.match(refusTablee({ id: 'gang-of-four', nom: 'Gang of Four' }, table(2)), /de 3 à 4 joueurs/);
  assert.equal(refusTablee({ id: 'stick-em', nom: 'Stick ’Em' }, table(8)), null);
  assert.match(refusTablee({ id: 'lama', nom: 'L.A.M.A.' }, table(7)), /de 2 à 6 joueurs/);
});
