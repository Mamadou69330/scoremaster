// Étape 12, famille 6 : le socle des manches à barème (js/jeux/bareme.js), essayé sur un jeu-jouet, et ce que le
// socle des donnes (js/jeux/donnes.js) a appris pour lui : le plus petit total qui gagne, un nombre de manches
// qui dépend de la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jeuDeDonnes } from '../js/jeux/donnes.js';
import { jeuABareme } from '../js/jeux/bareme.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const NOMS = { p1: 'Camille', p2: 'Hugo', p3: 'Inès' };
const nom = (id) => NOMS[id] ?? id;
const somme = (liste) => (liste ?? []).reduce((n, v) => n + v, 0);

// Un jeu-jouet : un chef de table (10 points), des cartes 1 à 3 (deux de chaque au plus, trois en tout), un bonus
// à puces qui ne se montre que si l'on a des cartes, un gage à cocher (-1) et des mises au pas à pas.
const jouet = jeuABareme({
  id: 'jouet', nom: 'Jouet', joueurs: [2, 4], mot: 'manche', nbManches: 2,
  table: (partie) => [{ cle: 'chef', type: 'jetons', titre: 'Qui mène ?', choix: partie.participants.map((p) => ({ valeur: p.id })), manque: 'Indique qui mène.' }],
  champs: () => [
    { cle: 'cartes', type: 'cartes', rangs: [{ cartes: [1, 2, 3].map((valeur) => ({ valeur })) }], fois: 2, total: 3, rien: 'Aucune carte', manque: (qui) => `Touche les cartes de ${qui}.` },
    { cle: 'bonus', type: 'puces', min: 0, max: 5, si: (main) => (main.cartes ?? []).length > 0, manque: (qui) => `Indique le bonus de ${qui}.` },
    { cle: 'gage', type: 'coche' },
    { cle: 'mises', type: 'pas', min: 0, max: 9 },
  ],
  main: (main, { id, donne }) => ({
    points: somme(main.cartes) + (main.bonus ?? 0) - (main.gage ? 1 : 0) + (main.mises ?? 0) + (donne.table.chef === id ? 10 : 0),
    lignes: [`Cartes ${somme(main.cartes)}`],
  }),
  controle: (donne) => (Object.values(donne.mains).every((m) => (m.cartes ?? []).length === 0) ? 'Il faut au moins une carte sur la table.' : null),
  court: (donne, partie, qui) => `${qui(donne.table.chef)} mène`,
});
const partieDe = (module, n, donnes) => ({ participants: table(n), detail: { ...module.depart(), donnes } });

test('Barème : une manche neuve est vide, et le reste dès qu’on y écrit', () => {
  const p = partieDe(jouet, 2, []);
  const d = jouet.nouvelleDonne();
  assert.deepEqual(d, { table: {}, mains: {} });
  assert.equal(jouet.vide(d), true);
  jouet.poser(p, d, null, 'chef', 'p1');
  assert.equal(jouet.vide(d), false);
  const e = jouet.nouvelleDonne();
  jouet.poser(p, e, 'p2', 'mises', 0);
  assert.equal(jouet.vide(e), false, 'un zéro saisi compte comme une saisie');
});

test('Barème : ce qui manque se dit dans l’ordre, la table d’abord, puis chaque joueur, puis le contrôle du jeu', () => {
  const p = partieDe(jouet, 2, []);
  const d = jouet.nouvelleDonne();
  assert.equal(jouet.manque(d, p, nom), 'Indique qui mène.');
  jouet.poser(p, d, null, 'chef', 'p2');
  assert.equal(jouet.manque(d, p, nom), 'Touche les cartes de Camille.');
  jouet.poser(p, d, 'p1', 'cartes', []);
  assert.equal(jouet.complete(d, p, 'p1'), true, 'sans carte, le bonus ne se demande pas');
  assert.equal(jouet.manque(d, p, nom), 'Touche les cartes de Hugo.');
  jouet.poser(p, d, 'p2', 'cartes', []);
  assert.equal(jouet.manque(d, p, nom), 'Il faut au moins une carte sur la table.');
  jouet.poser(p, d, 'p2', 'cartes', [3]);
  assert.equal(jouet.complete(d, p, 'p2'), false);
  assert.equal(jouet.manque(d, p, nom), 'Indique le bonus de Hugo.');
  jouet.poser(p, d, 'p2', 'bonus', 0);
  assert.equal(jouet.manque(d, p, nom), null);
});

test('Barème : un champ qui ne se montre plus s’efface avec ce qu’il portait', () => {
  const p = partieDe(jouet, 2, []);
  const d = jouet.nouvelleDonne();
  jouet.poser(p, d, 'p1', 'cartes', [2]);
  jouet.poser(p, d, 'p1', 'bonus', 4);
  assert.deepEqual(jouet.champsDe(p, d, 'p1').map((c) => c.cle), ['cartes', 'bonus', 'gage', 'mises']);
  jouet.poser(p, d, 'p1', 'cartes', []);
  assert.deepEqual(d.mains.p1, { cartes: [] });
  assert.deepEqual(jouet.champsDe(p, d, 'p1').map((c) => c.cle), ['cartes', 'gage', 'mises']);
  jouet.poser(p, d, 'p1', 'gage', true);
  jouet.poser(p, d, 'p1', 'gage', false);
  assert.deepEqual(d.mains.p1, { cartes: [] }, 'une coche retirée ne laisse rien');
});

test('Barème : les cartes se touchent une à une, dans les limites du champ', () => {
  const p = partieDe(jouet, 2, []);
  const d = jouet.nouvelleDonne();
  const champ = jouet.champsDe(p, d, 'p1')[0];
  assert.equal(jouet.toucher(p, d, 'p1', champ, 2), null);
  assert.equal(jouet.toucher(p, d, 'p1', champ, 2), null);
  assert.deepEqual(d.mains.p1.cartes, [2, 2]);
  assert.match(jouet.toucher(p, d, 'p1', champ, 2), /Pas plus de 2/);
  assert.equal(jouet.toucher(p, d, 'p1', champ, 1), null);
  assert.match(jouet.toucher(p, d, 'p1', champ, 3), /Pas plus de 3/);
  assert.deepEqual(d.mains.p1.cartes, [2, 2, 1]);
  jouet.retirer(p, d, 'p1', champ);
  assert.deepEqual(d.mains.p1.cartes, [2, 2]);
  jouet.retirer(p, d, 'p1', champ); jouet.retirer(p, d, 'p1', champ);
  assert.equal('cartes' in d.mains.p1, false, 'la dernière carte retirée, le champ redevient « à saisir »');
  // Un champ où chaque carte ne se prend qu'une fois : le toucher la pose, puis la reprend.
  const unique = { ...champ, fois: 1, total: null };
  jouet.toucher(p, d, 'p2', unique, 3); jouet.toucher(p, d, 'p2', unique, 1);
  assert.deepEqual(d.mains.p2.cartes, [3, 1]);
  jouet.toucher(p, d, 'p2', unique, 3);
  assert.deepEqual(d.mains.p2.cartes, [1]);
});

test('Barème : la marque d’une manche, joueur par joueur, et les totaux', () => {
  const m1 = { table: { chef: 'p2' }, mains: { p1: { cartes: [3, 3], bonus: 2, gage: true }, p2: { cartes: [], mises: 4 }, p3: { cartes: [1], bonus: 0 } } };
  const p = partieDe(jouet, 3, [m1]);
  const m = jouet.marque(m1, p, nom);
  assert.deepEqual(m.points, { p1: 7, p2: 14, p3: 1 });
  assert.equal(m.court, 'Hugo mène');
  assert.equal(m.parJoueur.p1.titre, 'Camille : 7 points');
  assert.deepEqual(m.parJoueur.p1.lignes, ['Cartes 6']);
  assert.equal(m.parJoueur.p3.titre, 'Inès : 1 point');
  assert.deepEqual(jouet.totaux(p), { p1: 7, p2: 14, p3: 1 });
  // L'aperçu d'un joueur se lit dès que sa main est complète, même si la manche ne l'est pas encore.
  const d = { table: { chef: 'p1' }, mains: { p1: { cartes: [2], bonus: 1 } } };
  assert.equal(jouet.apercu(d, partieDe(jouet, 3, [d]), 'p1', nom).points, 13);
  assert.equal(jouet.apercu(d, partieDe(jouet, 3, [d]), 'p2', nom), null);
});

test('Barème : la partie finit au nombre de manches, et le plus haut total gagne', () => {
  const m = (a, b) => ({ table: { chef: 'p1' }, mains: { p1: { cartes: [a], bonus: 0 }, p2: { cartes: [b], bonus: 0 } } });
  assert.equal(jouet.finie(partieDe(jouet, 2, [m(1, 2)])), false);
  const p = partieDe(jouet, 2, [m(1, 2), m(1, 3)]);
  assert.equal(jouet.finie(p), true);
  assert.deepEqual(jouet.resultat(p).scores, { p1: 22, p2: 5 });
  assert.deepEqual(jouet.resultat(p).vainqueurs, ['p1']);
});

test('Barème : un champ peut dépendre de la partie (le nombre de joueurs) et de ce que les autres ont saisi', () => {
  const large = jeuABareme({
    id: 'large', nom: 'Large', joueurs: [2, 4], nbManches: 1,
    champs: (partie) => [{ cle: 'n', type: 'puces', min: 0, max: partie.participants.length * 2, manque: (qui) => `Nombre de ${qui} ?` }],
    main: (main) => ({ points: main.n, lignes: [] }),
  });
  assert.equal(large.champsDe(partieDe(large, 3, []), large.nouvelleDonne(), 'p1')[0].max, 6);
  const d = { table: {}, mains: { p1: { n: 9 }, p2: { n: 1 } } };
  assert.match(large.manque(d, partieDe(large, 2, [d]), nom), /Nombre de Camille/, 'une valeur hors des bornes ne compte pas');
});

// Un autre jeu-jouet, où les joueurs dépendent les uns des autres : la plus haute mise prend 5 points de plus, et
// chacun peut montrer des atouts (1 point chacun), sans y être tenu.
const duel = jeuABareme({
  id: 'duel', nom: 'Duel', joueurs: [2, 3], nbManches: 1,
  champs: () => [
    { cle: 'mise', type: 'puces', min: 0, max: 9, manque: (qui) => `Indique la mise de ${qui}.` },
    { cle: 'atouts', type: 'cartes', facultatif: true, rangs: [{ cartes: ['a', 'b'].map((valeur) => ({ valeur })) }] },
  ],
  compter(donne, partie) {
    const ids = partie.participants.map((x) => x.id);
    const max = Math.max(...ids.map((id) => donne.mains[id].mise));
    return {
      points: Object.fromEntries(ids.map((id) => [id, donne.mains[id].mise + (donne.mains[id].mise === max ? 5 : 0) + (donne.mains[id].atouts ?? []).length])),
      lignes: Object.fromEntries(ids.map((id) => [id, [donne.mains[id].mise === max ? 'Plus haute mise : 5' : 'Mise battue']])),
    };
  },
  controle: (donne) => (new Set(Object.values(donne.mains).map((m) => m.mise)).size === 1 ? 'Deux mises égales : l’un des deux cède.' : null),
});

test('Barème : quand les joueurs dépendent les uns des autres, l’aperçu attend une manche complète et qui tient debout', () => {
  const d = { table: {}, mains: { p1: { mise: 4 } } };
  const p = partieDe(duel, 2, [d]);
  assert.equal(duel.apercu(d, p, 'p1', nom), null, 'il manque la mise de Hugo');
  duel.poser(p, d, 'p2', 'mise', 4);
  assert.match(duel.manque(d, p, nom), /Deux mises égales/);
  assert.equal(duel.apercu(d, p, 'p1', nom), null, 'la manche ne tient pas debout');
  duel.poser(p, d, 'p2', 'mise', 7);
  assert.deepEqual(duel.apercu(d, p, 'p1', nom), { points: 4, lignes: ['Mise battue'] });
  assert.deepEqual(duel.apercu(d, p, 'p2', nom), { points: 12, lignes: ['Plus haute mise : 5'] });
  assert.deepEqual(duel.marque(d, p, nom).points, { p1: 4, p2: 12 });
});

test('Barème : des cartes facultatives ne sont jamais exigées, et se touchent comme les autres', () => {
  const d = { table: {}, mains: { p1: { mise: 1 }, p2: { mise: 2 } } };
  const p = partieDe(duel, 2, [d]);
  const atouts = duel.champsDe(p, d, 'p1')[1];
  assert.equal(duel.manque(d, p, nom), null, 'aucun atout touché : rien ne manque');
  assert.equal(duel.complete(d, p, 'p1'), true);
  assert.equal(duel.toucher(p, d, 'p1', atouts, 'a'), null);
  assert.equal(duel.toucher(p, d, 'p1', atouts, 'b'), null);
  assert.deepEqual(d.mains.p1.atouts, ['a', 'b']);
  assert.deepEqual(duel.marque(d, p, nom).points, { p1: 3, p2: 7 });
  duel.toucher(p, d, 'p1', atouts, 'a');
  duel.toucher(p, d, 'p1', atouts, 'b');
  assert.equal('atouts' in d.mains.p1, false, 'le dernier atout repris, le champ s’efface');
  assert.equal(duel.manque(d, p, nom), null);
});

// --- Ce que le socle des donnes a appris ---

const simple = (plus) => jeuDeDonnes({
  id: 'simple', nom: 'Simple', joueurs: [2, 4], mot: 'manche',
  nouvelleDonne: () => ({ points: {} }),
  vide: (d) => !Object.keys(d.points ?? {}).length,
  manque: (d, partie) => (partie.participants.every((x) => typeof d.points?.[x.id] === 'number') ? null : 'Il manque un score.'),
  marque: (d) => ({ points: d.points, titre: '', lignes: [], court: '' }),
  ...plus,
});

test('Donnes : « sens: bas » classe le plus petit total devant', () => {
  const bas = simple({ sens: 'bas', seuil: () => 40 });
  const p = { participants: table(3), detail: { donnes: [{ points: { p1: 41, p2: 12, p3: 12 } }] } };
  assert.equal(bas.finie(p), true);
  const r = bas.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p2', 'p3']);
  assert.deepEqual(r.rangs, { p2: 1, p3: 1, p1: 3 });
  const haut = simple({ seuil: () => 40 });
  assert.deepEqual(haut.resultat(p).vainqueurs, ['p1'], 'sans « sens », le plus haut total gagne comme avant');
});

test('Donnes : le nombre de manches peut dépendre de la partie', () => {
  const selon = simple({ nbManches: (partie) => partie.participants.length });
  const d = { points: { p1: 1, p2: 2 } };
  assert.equal(selon.manches({ participants: table(2), detail: { donnes: [d] } }), 2);
  assert.equal(selon.finie({ participants: table(2), detail: { donnes: [d] } }), false);
  assert.equal(selon.finie({ participants: table(2), detail: { donnes: [d, d] } }), true);
  const fixe = simple({ nbManches: 3 });
  assert.equal(fixe.manches({ participants: table(2), detail: { donnes: [d] } }), 3);
  assert.equal(simple({}).manches({ participants: table(2), detail: { donnes: [d] } }), null, 'sans nombre de manches : null');
});
