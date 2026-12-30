// Étape 12, famille 3 : Fliptown, le plateau entier (piste, Badlands, mine, ville, cimetière, poker, shérif, réserves).
// Plateau relu le 30 décembre 2026 sur les photos du plateau de la boîte (édition brésilienne, photos de la critique de
// cardsrealm.com : plateau entier, piste, Badlands, cimetière, mine, ville, poker) et recoupé sur les photos de
// l'édition anglaise (opinionatedgamers.com : armurerie, tableau des mains, cimetière, shérif, avis de recherche,
// batées et marteaux). La règle vient du livret de l'éditeur (Write Stuff Games, PDF anglais « Not Final », 13 pages) et
// de son résumé sur rulespal.com. Les exemples chiffrés du livret servent de tests : l'arrêt au 3 de la piste, la
// diligence du 9 ratée, la première salle de la mine, le bandana du magasin, les trois tombes, la main à deux paires,
// la batée et les trois marteaux, le shérif à 8 avis de recherche.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fliptown as ft, PISTE, CIBLES, MINE, VILLE, CIMETIERE, MAINS, PEINES, HOTEL, TERRES, MANCHES, CARTES_PAR_MANCHE, mainDe } from '../js/jeux/fliptown.js';
import { moduleDuJeu, rappelDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const avec = (feuille, plus = {}) => ({ manche: 1, phase: 0, carteSherif: null, ...plus, feuilles: { p1: feuille, ...(plus.feuilles ?? {}) } });
const f = (d, id = 'p1') => ft.feuille(d, id);
const e = (d, id = 'p1') => ft.etat(d, id);
// Les quatre réserves d'une feuille : dollars, or, étoiles, avis de recherche.
const sac = (d, id = 'p1') => { const x = f(d, id); return [x.dollars, x.or, x.etoiles, x.avis]; };
// Joue une suite de coups sur la feuille de p1 ; chaque coup doit être accepté.
function suite(d, ...coups) {
  for (const [nom, ...args] of coups) {
    const apres = ft[nom](d, 'p1', ...args);
    assert.ok(apres, `coup refusé : ${nom} ${JSON.stringify(args)}`);
    d = apres;
  }
  return d;
}
const carte = (texte) => ({ v: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(texte.slice(0, -1)) + 1, c: { c: 'carreau', t: 'trefle', k: 'coeur', p: 'pique' }[texte.slice(-1)] });
const main = (...textes) => textes.map(carte);

test('le départ : 4 dollars, 2 pépites, rien d’autre ; la tombe du centre est déjà entourée', () => {
  const x = f(ft.depart());
  assert.deepEqual(sac(ft.depart()), [4, 2, 0, 0]);
  assert.deepEqual([x.batees, x.marteaux, x.piste, x.cibles, x.mine, x.ville, x.objets, x.banque, x.hotel, x.terres, x.horsLaLoi, x.tombes, x.carnet], [0, 0, [], {}, [], [], [], [], 0, [], [], [], []]);
  assert.deepEqual([x.poker, x.mains, x.sherif], [[[], [], []], [null, null, null], [null, null, null]]);
  assert.deepEqual([ft.manche(ft.depart()), ft.phase(ft.depart()), MANCHES, CARTES_PAR_MANCHE], [1, 0, 3, 5]);
  assert.equal(e(ft.depart()).tombes, 1, 'la tombe du centre compte parmi les tombes entourées');
});

// --- La piste ---

test('la piste : treize arrêts de l’as au roi, avec ce que chacun rapporte', () => {
  assert.deepEqual(PISTE.map((s) => s.carte), ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
  assert.deepEqual(PISTE.map(({ carte: _, ...r }) => r), [
    { etoiles: 2 }, { choix: ['batee', 'marteau'] }, { etoiles: 1, bonus: 'cimetiere' }, { etoiles: 3, avis: 1 }, { dollars: 12 }, { bonus: 'badlands' },
    { etoiles: 4, avis: 1 }, { or: 8 }, { bonus: 'ville' }, { etoiles: 5, avis: 2 }, { gracie: 6 }, { bonus: 'mine' }, { etoiles: 6, avis: 3 }]);
});

test('piste : s’arrêter au 3 barre l’as et le 2, donne 1 étoile et une action au cimetière (exemple du livret)', () => {
  assert.deepEqual([e(ft.depart()).position, e(ft.depart()).sautes], [-1, []]);
  const d = suite(ft.depart(), ['arret', 2]);
  assert.deepEqual([f(d).piste, e(d).position, e(d).sautes, f(d).etoiles, f(d).carnet], [[2], 2, [0, 1], 1, ['cimetiere']]);
  assert.equal(ft.arret(d, 'p1', 1, 'batee'), null, 'on ne revient pas en arrière');
  assert.deepEqual([ft.motifArret(d, 'p1', 1, 'batee'), ft.motifArret(d, 'p1', 2), ft.motifArret(d, 'p1', 13), ft.motifArret(d, 'p1', 3)], ['derriere', 'derriere', 'arret', null]);
});

test('piste : étoiles et avis de recherche, dollars, pépites, avis barrés', () => {
  assert.deepEqual(sac(suite(ft.depart(), ['arret', 3])), [4, 2, 3, 1]);
  assert.deepEqual(sac(suite(ft.depart(), ['arret', 0], ['arret', 4], ['arret', 7])), [16, 10, 2, 0]);
  assert.deepEqual(sac(suite(avec({ avis: 3 }), ['arret', 10])), [4, 2, 0, 0], 'le valet barre 6 avis, pas plus qu’on en a');
  assert.deepEqual(sac(suite(avec({ avis: 9 }), ['arret', 10])), [4, 2, 0, 3]);
  const bout = suite(ft.depart(), ['arret', 12]);
  assert.deepEqual([sac(bout), e(bout).sautes.length, ft.motifArret(bout, 'p1', 12)], [[4, 2, 6, 3], 12, 'derriere']);
});

test('piste : l’arrêt du 2 fait choisir une batée ou un marteau', () => {
  assert.equal(ft.motifArret(ft.depart(), 'p1', 1), 'choix');
  assert.equal(ft.arret(ft.depart(), 'p1', 1), null);
  assert.deepEqual([f(suite(ft.depart(), ['arret', 1, 'batee'])).batees, f(suite(ft.depart(), ['arret', 1, 'marteau'])).marteaux], [1, 1]);
});

test('piste : les arrêts du 6, du 9 et de la dame donnent une action ailleurs', () => {
  assert.deepEqual(f(suite(ft.depart(), ['arret', 5], ['arret', 8], ['arret', 11])).carnet, ['badlands', 'ville', 'mine']);
});

// --- Les Badlands ---

test('les Badlands : quatre rangs de trois cibles, du 2 au roi', () => {
  assert.deepEqual(CIBLES.map((r) => [r.id, r.avis, r.etoiles, r.bonus, r.cartes, r.dollars]), [
    ['poulet', 1, 2, 'cimetiere', ['2', '3', '4'], [1, 2, 3]],
    ['betail', 2, 4, 'mine', ['5', '6', '7'], [1, 3, 5]],
    ['diligence', 3, 6, 'ville', ['8', '9', '10'], [2, 4, 7]],
    ['train', 4, 8, 'piste', ['J', 'Q', 'K'], [3, 6, 10]]]);
});

test('braquage raté de la diligence du 9 : 3 avis, la moitié des étoiles, pas un dollar (exemple du livret)', () => {
  const rate = suite(ft.depart(), ['braquer', '9', false]);
  assert.deepEqual([sac(rate), f(rate).cibles], [[4, 2, 3, 3], { 9: 'rate' }]);
  assert.deepEqual(sac(suite(ft.depart(), ['braquer', '9', true])), [8, 2, 6, 3], 'réussi : tout');
  assert.equal(ft.braquer(rate, 'p1', '9', true), null, 'une cible ne se braque qu’une fois');
  assert.deepEqual([ft.motifBraquage(rate, 'p1', '9'), ft.motifBraquage(rate, 'p1', 'A'), ft.motifBraquage(rate, 'p1', '8')], ['faite', 'cible', null]);
});

test('braquage : le bandana retire 1 avis de recherche à chaque braquage', () => {
  assert.deepEqual(sac(suite(avec({ objets: ['bandana'] }), ['braquer', 'K', true])), [14, 2, 8, 3]);
  assert.deepEqual(sac(suite(avec({ objets: ['bandana'] }), ['braquer', '2', false])), [4, 2, 1, 0]);
  assert.equal(e(avec({ objets: ['bandana'] })).moinsAvis, 1);
});

test('braquage : les trois cibles d’un rang entourées donnent son action, réussies ou non', () => {
  const d = suite(ft.depart(), ['braquer', '2', true], ['braquer', '3', false]);
  assert.deepEqual(f(d).carnet, []);
  const tout = suite(d, ['braquer', '4', false]);
  assert.deepEqual([f(tout).carnet, sac(tout)], [['cimetiere'], [5, 2, 4, 3]]);
  assert.deepEqual(f(suite(ft.depart(), ['braquer', 'J', false], ['braquer', 'Q', false], ['braquer', 'K', false])).carnet, ['piste']);
});

test('ce que les objets ajoutent à la carte : pistolet + 2, carabine + 4, cheval de piste + 6, pioche 2', () => {
  assert.deepEqual(e(ft.depart()).plus, { piste: 0, braquage: 0, mine: 0 });
  assert.deepEqual(e(avec({ objets: ['pistolet', 'cheval-piste', 'pioche'] })).plus, { piste: 6, braquage: 2, mine: 2 });
  assert.equal(e(avec({ objets: ['pistolet', 'carabine'] })).plus.braquage, 4, 'la carabine remplace le pistolet');
});

// --- La mine ---

test('la mine : quatorze salles sur quatre niveaux, chaque passage avec ses cartes', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => MINE.filter((s) => s.niveau === n).map((s) => s.id)), [['m11', 'm12'], ['m21', 'm22', 'm23'], ['m31', 'm32', 'm33', 'm34'], ['m41', 'm42', 'm43', 'm44', 'm45']]);
  const acces = Object.fromEntries(MINE.map((s) => [s.id, s.acces.map(([parent, de, a]) => `${parent ?? 'entree'} ${de}-${a}`)]));
  assert.deepEqual(acces, {
    m11: ['entree A-7'], m12: ['entree 8-K'],
    m21: ['m11 A-4'], m22: ['m11 5-7', 'm12 8-10'], m23: ['m12 J-K'],
    m31: ['m21 A-3'], m32: ['m21 4-5', 'm22 6-7'], m33: ['m22 8-9', 'm23 10-J'], m34: ['m23 Q-K'],
    m41: ['m31 A-2'], m42: ['m31 3-4', 'm32 5-6'], m43: ['m32 7-8', 'm33 9-10'], m44: ['m33 10-J', 'm34 J-Q'], m45: ['m34 Q-K'],
  });
  assert.deepEqual(MINE.filter((s) => s.niveau === 4).map((s) => [s.avis, s.compte]), [[1, 'tombes'], [2, 'batiments'], [3, 'salles'], [2, 'arrets'], [1, 'braquages']]);
});

test('mine : la première salle de gauche donne un marteau et une pépite, et ouvre les deux salles du dessous (exemple du livret)', () => {
  const d = suite(ft.depart(), ['descendre', 'm11']);
  assert.deepEqual([f(d).mine, f(d).marteaux, f(d).or], [['m11'], 1, 3]);
  const s = e(d).salles;
  assert.deepEqual([s.m11, s.m12, s.m21, s.m22, s.m23, s.m31], ['faite', 'ouverte', 'ouverte', 'ouverte', 'fermee', 'fermee']);
  assert.equal(ft.descendre(d, 'p1', 'm23'), null, 'pas de passage depuis une salle qu’on n’a pas');
  assert.deepEqual([ft.motifSalle(d, 'p1', 'm23'), ft.motifSalle(d, 'p1', 'm11'), ft.motifSalle(d, 'p1', 'm99'), ft.motifSalle(d, 'p1', 'm22')], ['fermee', 'faite', 'salle', null]);
});

test('mine : batée, actions du deuxième niveau, étoiles et avis du troisième, avis du quatrième', () => {
  const droite = suite(ft.depart(), ['descendre', 'm12'], ['descendre', 'm23'], ['descendre', 'm34'], ['descendre', 'm45']);
  assert.deepEqual([f(droite).batees, sac(droite), f(droite).carnet], [1, [4, 4, 4, 2], ['ville']]);
  const gauche = suite(ft.depart(), ['descendre', 'm11'], ['descendre', 'm21'], ['descendre', 'm31'], ['descendre', 'm41']);
  assert.deepEqual([sac(gauche), f(gauche).carnet], [[4, 10, 1, 2], ['badlands']]);
  const milieu = suite(ft.depart(), ['descendre', 'm11'], ['descendre', 'm22'], ['descendre', 'm32'], ['descendre', 'm33'], ['descendre', 'm43'], ['descendre', 'm42'], ['descendre', 'm44']);
  assert.deepEqual([sac(milieu), f(milieu).carnet], [[4, 10, 5, 9], ['piste']]);
});

// --- La ville ---

test('la ville : treize bâtiments, un par carte, avec le cadeau de la première visite', () => {
  assert.deepEqual(VILLE.map((b) => [b.carte, b.id, b.prime]), [
    ['A', 'croque-mort', { bonus: 'mine' }], ['2', 'banque', { etoiles: 1 }], ['3', 'cachette', { etoiles: 1 }], ['4', 'ecuries', { bonus: 'cimetiere' }],
    ['5', 'magasin', { bonus: 'piste' }], ['6', 'eglise', { etoiles: 1 }], ['7', 'hotel', { bonus: 'badlands' }], ['8', 'terres', { bonus: 'cimetiere' }],
    ['9', 'armurerie', { bonus: 'piste' }], ['10', 'cautions', { etoiles: 1 }], ['J', 'sherif', { bonus: 'mine' }], ['Q', 'saloon', { etoiles: 1 }], ['K', 'club', { bonus: 'badlands' }]]);
  assert.equal(ft.motifVisite(ft.depart(), 'p1', 'eglise-neuve'), 'batiment');
});

test('croque-mort : un ami à la première visite, la pelle à la deuxième, plus rien ensuite', () => {
  const une = suite(ft.depart(), ['visiter', 'croque-mort']);
  assert.deepEqual([f(une).ville, f(une).carnet, e(une).ami, e(une).pelle], [['A'], ['mine'], true, false]);
  const deux = suite(une, ['visiter', 'croque-mort']);
  assert.deepEqual([f(deux).objets, e(deux).pelle, f(deux).carnet], [['pelle'], true, ['mine']]);
  assert.deepEqual([ft.visiter(deux, 'p1', 'croque-mort'), ft.motifVisite(deux, 'p1', 'croque-mort')], [null, 'rien']);
});

test('banque : 4 dollars pour miser sur le rouge ou le noir, une couleur par visite ; elle paie 1, 2 ou 3 étoiles selon la manche', () => {
  const d = suite(ft.depart(), ['visiter', 'banque', 'rouge']);
  assert.deepEqual([sac(d), f(d).banque], [[0, 2, 1, 0], ['rouge']]);
  assert.deepEqual([ft.motifVisite(d, 'p1', 'banque', 'rouge'), ft.motifVisite(d, 'p1', 'banque', 'noir'), ft.motifVisite(d, 'p1', 'banque'), ft.motifVisite(d, 'p1', 'banque', 'vert')], ['deja', 'dollars', 'rien', 'choix']);
  assert.deepEqual(sac(suite(ft.depart(), ['visiter', 'banque'])), [4, 2, 1, 0], 'une visite sans mise : seulement l’étoile');
  assert.deepEqual(f(suite(avec({ dollars: 8 }), ['visiter', 'banque', 'noir'], ['visiter', 'banque', 'rouge'])).banque, ['rouge', 'noir'], 'une seconde visite mise aussi sur l’autre couleur');
  assert.equal(f(suite(d, ['banquePaie'])).etoiles, 2);
  assert.equal(f(suite({ ...d, manche: 3 }, ['banquePaie'])).etoiles, 4);
  assert.equal(ft.banquePaie(ft.depart(), 'p1'), null, 'pas de mise, pas de gain');
});

test('cachette : jusqu’à 4 avis barrés par visite', () => {
  const d = suite(avec({ avis: 6 }), ['visiter', 'cachette']);
  assert.deepEqual(sac(d), [4, 2, 1, 2]);
  const encore = suite(d, ['visiter', 'cachette']);
  assert.deepEqual([sac(encore), ft.motifVisite(encore, 'p1', 'cachette')], [[4, 2, 1, 0], 'rien']);
});

test('écuries : un cheval par visite, chacun une fois', () => {
  const d = suite(ft.depart(), ['visiter', 'ecuries', 'travail']);
  assert.deepEqual([sac(d), f(d).marteaux, f(d).objets, f(d).carnet], [[1, 2, 1, 0], 1, ['cheval-travail'], ['cimetiere']]);
  assert.deepEqual([ft.motifVisite(d, 'p1', 'ecuries', 'piste'), ft.motifVisite(d, 'p1', 'ecuries', 'travail'), ft.motifVisite(d, 'p1', 'ecuries', 'ane')], ['dollars', 'deja', 'choix']);
  const deux = suite(avec({ dollars: 10 }), ['visiter', 'ecuries', 'piste'], ['visiter', 'ecuries', 'travail']);
  assert.deepEqual([sac(deux), f(deux).objets, f(deux).carnet, e(deux).plus.piste], [[3, 2, 1, 0], ['cheval-travail', 'cheval-piste'], ['cimetiere'], 6]);
});

test('magasin général : le bandana à 1 dollar donne aussi l’action de piste de la première visite (exemple du livret)', () => {
  const d = suite(ft.depart(), ['visiter', 'magasin', 'bandana']);
  assert.deepEqual([sac(d), f(d).objets, f(d).carnet], [[3, 2, 0, 0], ['bandana'], ['piste']]);
  const tout = suite(avec({ dollars: 6 }), ['visiter', 'magasin', 'batee'], ['visiter', 'magasin', 'pioche'], ['visiter', 'magasin', 'bandana']);
  assert.deepEqual([sac(tout), f(tout).batees, f(tout).objets, e(tout).plus.mine], [[0, 2, 2, 0], 1, ['batee', 'pioche', 'bandana'], 2]);
  assert.equal(ft.motifVisite(tout, 'p1', 'magasin', 'batee'), 'deja');
});

test('église : 1 dollar par avis barré, 8 dons au plus par visite', () => {
  const d = suite(avec({ avis: 5 }), ['visiter', 'eglise', 3]);
  assert.deepEqual(sac(d), [1, 2, 1, 2]);
  assert.deepEqual([ft.motifVisite(d, 'p1', 'eglise', 2), ft.motifVisite(d, 'p1', 'eglise', 1), ft.motifVisite(avec({ avis: 12, dollars: 20 }), 'p1', 'eglise', 9), ft.motifVisite(avec({ avis: 2, dollars: 20 }), 'p1', 'eglise', 3)], ['dollars', null, 'trop', 'avis']);
  assert.deepEqual(sac(suite(avec({ avis: 12, dollars: 20 }), ['visiter', 'eglise', 8])), [12, 2, 1, 4]);
});

test('hôtel : 2 dollars la nuit, quatre nuits au plus, seule la dernière étoile d’argent compte', () => {
  assert.deepEqual([HOTEL.prix, HOTEL.etoiles], [2, [2, 7, 14, 23]]);
  const d = suite(avec({ dollars: 9 }), ['visiter', 'hotel', 'nuit'], ['visiter', 'hotel', 'nuit'], ['visiter', 'hotel', 'nuit'], ['visiter', 'hotel', 'nuit']);
  assert.deepEqual([sac(d), f(d).hotel, f(d).carnet, ft.decompte(d, 'p1').hotel, ft.motifVisite(d, 'p1', 'hotel', 'nuit')], [[1, 2, 0, 0], 4, ['badlands'], 23, 'plein']);
  assert.deepEqual([1, 2, 3].map((n) => ft.decompte(avec({ hotel: n }), 'p1').hotel), [2, 7, 14]);
  assert.equal(ft.motifVisite(avec({ dollars: 1 }), 'p1', 'hotel', 'nuit'), 'dollars');
});

test('bureau foncier : une forme par visite sur la grille de neuf cases, des étoiles par case, 7 de plus pour tout', () => {
  assert.deepEqual([TERRES.valeurs, TERRES.prix, TERRES.prime], [[3, 1, 1, 1, 2, 1, 1, 1, 3], { deux: 4, ligne: 6, coude: 8 }, 7]);
  assert.deepEqual([[0, 1], [3, 0], [0, 1, 2], [1, 4, 7], [4, 5, 8], [0, 1, 3], [0, 2], [0, 4], [0, 1, 2, 5], [2, 3], [0, 1, 5], [4]].map((cases) => ft.formeDe(cases)),
    ['deux', 'deux', 'ligne', 'ligne', 'coude', 'coude', null, null, null, null, null, null]);
  const d = suite(ft.depart(), ['visiter', 'terres', [0, 1]]);
  assert.deepEqual([sac(d), f(d).terres, f(d).carnet], [[0, 2, 4, 0], [0, 1], ['cimetiere']]);
  assert.deepEqual(sac(suite(avec({ dollars: 8 }), ['visiter', 'terres', [8, 5, 4]])), [0, 2, 6, 0]);
  const riche = avec({ dollars: 30, terres: [0, 1, 2], ville: ['8'], etoiles: 5 });
  assert.deepEqual([ft.motifVisite(riche, 'p1', 'terres', [2, 5]), ft.motifVisite(riche, 'p1', 'terres', [3, 5]), ft.motifVisite(avec({ dollars: 5 }), 'p1', 'terres', [3, 4, 5])], ['prises', 'forme', 'dollars']);
  const tout = suite(riche, ['visiter', 'terres', [3, 4, 5]], ['visiter', 'terres', [6, 7, 8]]);
  assert.deepEqual([sac(tout), f(tout).terres.length], [[18, 2, 5 + 4 + 5 + 7, 0], 9]);
});

test('armurerie : le pistolet, puis la carabine', () => {
  assert.equal(ft.motifVisite(avec({ dollars: 9 }), 'p1', 'armurerie', 'carabine'), 'pistolet');
  const d = suite(avec({ dollars: 9 }), ['visiter', 'armurerie', 'pistolet'], ['visiter', 'armurerie', 'carabine']);
  assert.deepEqual([sac(d), f(d).objets, f(d).carnet, e(d).plus.braquage, ft.motifVisite(d, 'p1', 'armurerie', 'carabine')], [[2, 2, 0, 0], ['pistolet', 'carabine'], ['piste'], 4, 'deja']);
});

test('cautions : un hors-la-loi par visite ; chaque fois qu’il sort, 4 dollars, 2 pépites ou 2 avis barrés', () => {
  assert.equal(ft.prime(ft.depart(), 'p1', 'dollars'), null, 'personne à traquer');
  const d = suite(ft.depart(), ['visiter', 'cautions', 'Q']);
  assert.deepEqual([f(d).horsLaLoi, f(d).etoiles, ft.motifVisite(d, 'p1', 'cautions', 'Q'), ft.motifVisite(d, 'p1', 'cautions', '9')], [['Q'], 1, 'deja', 'choix']);
  assert.deepEqual(f(suite(d, ['visiter', 'cautions', 'J'])).horsLaLoi, ['J', 'Q']);
  assert.deepEqual([sac(suite(d, ['prime', 'dollars'])), sac(suite(d, ['prime', 'or'])), sac(suite({ ...d, feuilles: { p1: { ...d.feuilles.p1, avis: 3 } } }, ['prime', 'gracie']))], [[8, 2, 1, 0], [4, 4, 1, 0], [4, 2, 1, 1]]);
});

test('bureau du shérif : 1 étoile, ou 2 avis barrés', () => {
  const d = suite(avec({ avis: 3 }), ['visiter', 'sherif', 'etoile']);
  assert.deepEqual([sac(d), f(d).carnet], [[4, 2, 1, 3], ['mine']]);
  assert.deepEqual(sac(suite(d, ['visiter', 'sherif', 'gracie'])), [4, 2, 1, 1]);
  assert.equal(ft.motifVisite(d, 'p1', 'sherif'), 'choix');
});

test('saloon et club des prospecteurs : des étoiles contre 2 dollars ou 1 pépite, 8 au plus par visite', () => {
  assert.deepEqual(sac(suite(avec({ dollars: 7 }), ['visiter', 'saloon', 3])), [1, 2, 4, 0]);
  assert.deepEqual([ft.motifVisite(avec({ dollars: 7 }), 'p1', 'saloon', 4), ft.motifVisite(avec({ dollars: 40 }), 'p1', 'saloon', 9)], ['dollars', 'trop']);
  const d = suite(ft.depart(), ['visiter', 'club', 2]);
  assert.deepEqual([sac(d), f(d).carnet], [[4, 0, 2, 0], ['badlands']]);
  assert.deepEqual([ft.motifVisite(d, 'p1', 'club', 1), ft.motifVisite(avec({ or: 20 }), 'p1', 'club', 9), ft.motifVisite(d, 'p1', 'club', 0)], ['or', 'trop', 'rien']);
});

// --- Le cimetière ---

test('le cimetière : douze récompenses, une entre chaque paire de tombes voisines', () => {
  const cle = (r) => r.entre.join('-');
  assert.deepEqual(Object.fromEntries(CIMETIERE.map(({ entre: _, ...r }, k) => [cle(CIMETIERE[k]), r])), {
    '0-1': { bonus: 'badlands' }, '1-2': { etoiles: 2 }, '0-3': { or: 4 }, '1-4': { marteau: 1 }, '2-5': { bonus: 'piste' }, '3-4': { dollars: 4 },
    '4-5': { or: 2 }, '3-6': { bonus: 'mine' }, '4-7': { batee: 1 }, '5-8': { dollars: 8 }, '6-7': { etoiles: 2 }, '7-8': { bonus: 'ville' },
  });
});

test('cimetière : la tombe du bas, puis celle du coin, puis celle de droite qui ouvre deux récompenses (exemple du livret)', () => {
  const bas = suite(ft.depart(), ['fouiller', 7]);
  assert.deepEqual([sac(bas), f(bas).batees, f(bas).tombes], [[4, 2, 0, 1], 1, [7]]);
  const coin = suite(bas, ['fouiller', 8]);
  assert.deepEqual([sac(coin), f(coin).carnet], [[4, 2, 0, 2], ['ville']]);
  const droite = suite(coin, ['fouiller', 5]);
  assert.deepEqual([sac(droite), e(droite).tombes], [[12, 4, 0, 3], 4]);
  assert.deepEqual([ft.motifTombe(droite, 'p1', 4), ft.motifTombe(droite, 'p1', 5), ft.motifTombe(droite, 'p1', 9), ft.motifTombe(droite, 'p1', 2)], ['faite', 'faite', 'tombe', null]);
  assert.equal(ft.fouiller(droite, 'p1', 4), null);
});

test('cimetière : l’ami croque-mort évite l’avis de recherche, sa pelle donne 1 étoile par tombe', () => {
  assert.deepEqual(sac(suite(avec({ ville: ['A'] }), ['fouiller', 0])), [4, 2, 0, 0]);
  assert.deepEqual(sac(suite(avec({ ville: ['A'], objets: ['pelle'] }), ['fouiller', 0], ['fouiller', 1])), [4, 2, 2, 0]);
  assert.equal(f(suite(avec({ ville: ['A'], objets: ['pelle'] }), ['fouiller', 0], ['fouiller', 1])).marteaux, 1);
});

test('cimetière : les huit tombes entourées ont donné les douze récompenses', () => {
  const d = suite(ft.depart(), ...[0, 1, 2, 3, 5, 6, 7, 8].map((k) => ['fouiller', k]));
  assert.deepEqual([sac(d), f(d).batees, f(d).marteaux, [...f(d).carnet].sort(), e(d).tombes], [[16, 8, 4, 8], 1, 1, ['badlands', 'mine', 'piste', 'ville'], 9]);
});

// --- Le poker ---

test('les mains de poker : les neuf du tableau, de la plus forte à la plus faible', () => {
  assert.deepEqual(MAINS.map((m) => [m.id, m.dollars, m.etoiles]), [['quinte-royale', 10, 9], ['quinte-flush', 9, 8], ['carre', 8, 7], ['full', 7, 6], ['couleur', 6, 5],
    ['quinte', 5, 4], ['brelan', 4, 3], ['deux-paires', 3, 2], ['paire', 2, 1]]);
  const lues = [main('Ap', 'Kp', 'Qp', 'Jp', '10p'), main('8k', '7k', '6k', '5k', '4k'), main('Qt', 'Qc', 'Qk', 'Qp', '5c'), main('Ap', 'Ak', 'At', '5p', '5k'), main('Qk', '8k', '6k', '5k', '2k'),
    main('10p', '9k', '8c', '7t', '6p'), main('Qp', 'Qk', 'Qc', '7t', '2p'), main('Ak', 'Ap', 'Qt', 'Qk', '8p'), main('Kp', 'Kk', '10t', '7c', '4p')];
  assert.deepEqual(lues.map(mainDe), MAINS.map((m) => m.id));
});

test('poker : l’as vaut haut ou bas dans une quinte ; moins qu’une paire ne rapporte rien', () => {
  assert.deepEqual([mainDe(main('Ac', '2p', '3k', '4t', '5c')), mainDe(main('10c', 'Jp', 'Qk', 'Kt', 'Ac')), mainDe(main('Qc', 'Kp', 'Ak', '2t', '3c'))], ['quinte', 'quinte', null]);
  assert.equal(mainDe(main('Ac', '2c', '3c', '4c', '5c')), 'quinte-flush');
  assert.equal(mainDe(main('Qc', '8c', 'Qp', '4k', '8t')), 'deux-paires', 'la main de l’exemple du livret');
  assert.deepEqual([mainDe(main('Qc', '8c', 'Qp')), mainDe(main('Qc', '8c', '7c')), mainDe([])], ['paire', null, null], 'une main incomplète ne fait ni quinte ni couleur');
});

test('poker : cinq cartes par manche, jamais deux fois la même, la dernière se reprend', () => {
  let d = suite(ft.depart(), ['poser', 12, 'carreau'], ['poser', 8, 'carreau']);
  assert.deepEqual([f(d).poker[0], e(d).cartes, e(d).main], [[{ v: 12, c: 'carreau' }, { v: 8, c: 'carreau' }], 2, null]);
  assert.deepEqual([ft.motifCarte(d, 'p1', 12, 'carreau'), ft.motifCarte(d, 'p1', 14, 'carreau'), ft.motifCarte(d, 'p1', 3, 'etoile'), ft.motifCarte(d, 'p1', 12, 'pique')], ['double', 'carte', 'carte', null]);
  d = suite(d, ['poser', 12, 'pique'], ['poser', 4, 'coeur'], ['poser', 8, 'trefle']);
  assert.deepEqual([e(d).cartes, e(d).main, ft.motifCarte(d, 'p1', 2, 'coeur')], [5, 'deux-paires', 'pleine']);
  assert.equal(e(suite(d, ['reprendre'])).cartes, 4);
  assert.equal(ft.reprendre(ft.depart(), 'p1'), null);
  assert.deepEqual(f(suite({ ...d, manche: 2 }, ['poser', 12, 'carreau'])).poker[1], [{ v: 12, c: 'carreau' }], 'à la manche 2, la carte va dans la deuxième colonne');
});

// --- La fin d'une manche : poker, batées et marteaux, shérif ---

test('fin des tours : la main est payée, puis 1 pépite par batée et 2 dollars par marteau (exemples du livret)', () => {
  const d = avec({ poker: [main('Qc', '8c', 'Qp', '4k', '8t'), [], []], batees: 1, marteaux: 3 });
  assert.equal(ft.prochaine(d, ['p1']), 'sherif');
  const apres = ft.avancer(d, ['p1']);
  assert.deepEqual([ft.manche(apres), ft.phase(apres), sac(apres), f(apres).mains], [1, 1, [4 + 3 + 6, 2 + 1, 2, 0], ['deux-paires', null, null]]);
  assert.deepEqual(f(ft.avancer(ft.depart(), ['p1'])).mains, ['rien', null, null]);
});

test('shérif : 8 avis, carte 6, pas de quoi payer 10 dollars : 4 étoiles perdues (exemple du livret)', () => {
  assert.deepEqual(PEINES, [{ dollars: 10, etoiles: 4 }, { dollars: 14, etoiles: 6 }, { dollars: 18, etoiles: 8 }]);
  let d = ft.avancer(avec({ avis: 8, dollars: 6, etoiles: 9, or: 3 }), ['p1']);
  assert.deepEqual(ft.verdict(d, 'p1'), { regle: null, avis: 8, peutSoudoyer: false, carte: null, arrete: null, peine: PEINES[0], peutPayer: false });
  assert.equal(ft.juger(d, 'p1', 'etoiles'), null, 'pas de jugement sans la carte du shérif');
  d = ft.reveler(d, 6);
  assert.deepEqual([d.carteSherif, ft.verdict(d, 'p1').arrete, ft.juger(d, 'p1', 'dollars'), ft.juger(d, 'p1')], [6, true, null, null]);
  d = suite(d, ['juger', 'etoiles']);
  assert.deepEqual([sac(d), f(d).sherif, ft.verdict(d, 'p1').regle], [[6, 3, 5, 8], ['etoiles', null, null], 'etoiles']);
  assert.equal(ft.juger(d, 'p1', 'etoiles'), null, 'une seule fois par manche');
});

test('shérif : le payer coûte 1 pépite par avis, sans en barrer aucun', () => {
  const d = ft.avancer(avec({ avis: 3, or: 5 }), ['p1']);
  assert.equal(ft.verdict(d, 'p1').peutSoudoyer, true);
  const paye = suite(d, ['soudoyer']);
  assert.deepEqual([sac(paye), f(paye).sherif[0]], [[4, 2, 0, 3], 'pot-de-vin']);
  assert.equal(ft.soudoyer(ft.avancer(avec({ avis: 3, or: 2 }), ['p1']), 'p1'), null);
  assert.equal(ft.soudoyer(avec({ avis: 3, or: 5 }), 'p1'), null, 'pas avant la fin des tours');
});

test('shérif : une carte au moins égale aux avis laisse libre ; payer en dollars si on les a', () => {
  const d = ft.reveler(ft.avancer(avec({ avis: 6, dollars: 12, etoiles: 5 }), ['p1']), 6);
  assert.deepEqual([ft.verdict(d, 'p1').arrete, f(suite(d, ['juger'])).sherif[0], sac(suite(d, ['juger']))], [false, 'libre', [12, 2, 5, 6]]);
  const pris = ft.reveler(ft.avancer(avec({ avis: 6, dollars: 12, etoiles: 5 }), ['p1']), 5);
  assert.deepEqual([ft.verdict(pris, 'p1').peutPayer, sac(suite(pris, ['juger', 'dollars'])), sac(suite(pris, ['juger', 'etoiles']))], [true, [2, 2, 5, 6], [12, 2, 1, 6]]);
  assert.deepEqual([ft.reveler(pris, 0), ft.reveler(pris, 14), ft.reveler(avec({}), 5)], [null, null, null]);
});

test('shérif : à 14 avis ou plus on perd des étoiles, autant qu’on en a', () => {
  const d = ft.reveler(ft.avancer(avec({ avis: 14, dollars: 50, etoiles: 3, or: 0 }), ['p1']), 13);
  assert.deepEqual([ft.verdict(d, 'p1').peutPayer, ft.juger(d, 'p1', 'dollars')], [false, null]);
  assert.deepEqual(sac(suite(d, ['juger', 'etoiles'])), [50, 0, 0, 14]);
  const manche3 = ft.reveler(ft.avancer(avec({ avis: 9, dollars: 20, etoiles: 20 }, { manche: 3 }), ['p1']), 2);
  assert.deepEqual([sac(suite(manche3, ['juger', 'dollars'])), sac(suite(manche3, ['juger', 'etoiles']))], [[2, 2, 20, 9], [20, 2, 12, 9]]);
});

test('manches : qui a 0 ou 1 avis est libre d’office ; la manche suivante attend que chacun soit réglé', () => {
  const d = ft.avancer({ ...ft.depart(), feuilles: { p1: {}, p2: { avis: 1 }, p3: { avis: 4 } } }, ['p1', 'p2', 'p3']);
  assert.deepEqual([f(d, 'p1').sherif[0], f(d, 'p2').sherif[0], f(d, 'p3').sherif[0]], ['libre', 'libre', null]);
  assert.deepEqual([ft.prochaine(d, ['p1', 'p2', 'p3']), ft.avancer(d, ['p1', 'p2', 'p3']), ft.aRegler(d, ['p1', 'p2', 'p3'])], ['attente', null, ['p3']]);
  const regle = ft.juger(ft.reveler(d, 9), 'p3');
  assert.equal(ft.prochaine(regle, ['p1', 'p2', 'p3']), 'manche');
  const suivante = ft.avancer(regle, ['p1', 'p2', 'p3']);
  assert.deepEqual([ft.manche(suivante), ft.phase(suivante), suivante.carteSherif, ft.fin(partie(3, suivante))], [2, 0, null, null]);
});

test('la partie finit après le shérif de la troisième manche', () => {
  let d = ft.depart();
  for (let k = 0; k < 5; k++) { assert.equal(ft.fin(partie(1, d)), null); d = ft.avancer(d, ['p1']); assert.ok(d); }
  assert.deepEqual([ft.manche(d), ft.phase(d), ft.fin(partie(1, d)), ft.prochaine(d, ['p1']), ft.avancer(d, ['p1'])], [3, 1, 'manches', null, null]);
  assert.deepEqual(f(d).mains, ['rien', 'rien', 'rien']);
});

test('les cartes de poker qui manquent avant la fin des tours', () => {
  const d = { ...ft.depart(), feuilles: { p1: { poker: [main('Qc', '8c', 'Qp', '4k', '8t'), [], []] }, p2: { poker: [main('Qc', '8c'), [], []] } } };
  assert.deepEqual(ft.cartesManquantes(d, ['p1', 'p2']), [{ id: 'p2', cartes: 2 }]);
});

// --- Le carnet, les réserves ---

test('une action notée au carnet se raye quand on agit dans sa région, ou à la main', () => {
  const d = avec({ carnet: ['ville', 'mine', 'ville', 'piste', 'badlands', 'cimetiere'] });
  assert.deepEqual(f(suite(d, ['visiter', 'banque'])).carnet, ['mine', 'ville', 'piste', 'badlands', 'cimetiere']);
  assert.deepEqual(f(suite(d, ['descendre', 'm12'])).carnet, ['ville', 'ville', 'piste', 'badlands', 'cimetiere']);
  assert.deepEqual(f(suite(d, ['arret', 0])).carnet, ['ville', 'mine', 'ville', 'badlands', 'cimetiere']);
  assert.deepEqual(f(suite(d, ['braquer', '2', true])).carnet, ['ville', 'mine', 'ville', 'piste', 'cimetiere']);
  assert.deepEqual(f(suite(d, ['fouiller', 0])).carnet, ['ville', 'mine', 'ville', 'piste', 'badlands']);
  assert.deepEqual(f(suite(d, ['rayer', 1])).carnet, ['ville', 'ville', 'piste', 'badlands', 'cimetiere']);
  assert.equal(ft.rayer(d, 'p1', 6), null);
});

test('les réserves se corrigent à la main, sans passer sous zéro', () => {
  const d = suite(ft.depart(), ['ajuster', 'or', -2], ['ajuster', 'etoiles', 7], ['ajuster', 'avis', 2], ['ajuster', 'dollars', -1], ['ajuster', 'batees', 1], ['ajuster', 'marteaux', 2]);
  assert.deepEqual([sac(d), f(d).batees, f(d).marteaux], [[3, 0, 7, 2], 1, 2]);
  assert.deepEqual([ft.ajuster(d, 'p1', 'or', -1), ft.ajuster(d, 'p1', 'points', 1), ft.ajuster(d, 'p1', 'or', 0), ft.ajuster(avec({ batees: 4 }), 'p1', 'batees', 1)], [null, null, null, null]);
});

test('ce qu’un coup a rapporté', () => {
  const avant = avec({ avis: 2 });
  assert.deepEqual(ft.effets(avant, suite(avant, ['arret', 3]), 'p1'), { dollars: 0, or: 0, etoiles: 3, avis: 1, batees: 0, marteaux: 0, bonus: [] });
  assert.deepEqual(ft.effets(avant, suite(avant, ['fouiller', 7]), 'p1'), { dollars: 0, or: 0, etoiles: 0, avis: 1, batees: 1, marteaux: 0, bonus: [] });
  assert.deepEqual(ft.effets(avant, suite(avant, ['arret', 5]), 'p1').bonus, ['badlands']);
  assert.deepEqual(ft.effets(avec({ carnet: ['badlands'] }), suite(avec({ carnet: ['badlands'] }), ['arret', 5]), 'p1').bonus, ['badlands']);
});

// --- Le décompte ---

test('décompte : 1 point par étoile, par 4 dollars, par 2 pépites, les étoiles d’argent de la mine et de l’hôtel', () => {
  const d = ft.decompte(avec({ etoiles: 30, dollars: 11, or: 5, hotel: 2, avis: 5 }), 'p1');
  assert.deepEqual([d.etoiles, d.dollars, d.or, d.mine, d.hotel, d.total, d.avis], [30, 2, 2, 0, 7, 41, 5]);
  assert.equal(ft.total(ft.depart(), 'p1'), 2, 'au départ : 4 dollars et 2 pépites');
});

test('étoiles d’argent de la mine : 1 par tombe, bâtiment, salle, arrêt ou braquage entouré', () => {
  const tout = avec({ mine: MINE.map((s) => s.id), tombes: [0, 1], ville: ['A', '2', '3', '9'], piste: [2, 5, 9], cibles: { 2: 'rate', 9: 'reussi' }, dollars: 0, or: 0 });
  const d = ft.decompte(tout, 'p1');
  assert.deepEqual([d.salles, d.mine, d.total], [{ m41: 3, m42: 4, m43: 14, m44: 3, m45: 2 }, 26, 26]);
  assert.deepEqual(ft.decompte(avec({ mine: ['m11', 'm21', 'm31', 'm41'], dollars: 0, or: 0 }), 'p1').salles, { m41: 1, m42: 0, m43: 0, m44: 0, m45: 0 }, 'la tombe du centre compte');
});

test('le plus grand total gagne ; égalité : le moins d’avis, puis le plus d’or, puis de dollars, sinon victoire partagée', () => {
  const fin = (feuilles) => ft.resultat(partie(Object.keys(feuilles).length, { manche: 3, phase: 1, carteSherif: null, feuilles }));
  const r = fin({ p1: { etoiles: 10, dollars: 0, or: 0 }, p2: { etoiles: 12, dollars: 0, or: 0, avis: 9 } });
  assert.deepEqual([r.scores, r.vainqueurs, r.rangs], [{ p1: 10, p2: 12 }, ['p2'], { p1: 2, p2: 1 }]);
  assert.deepEqual(fin({ p1: { etoiles: 10, dollars: 0, or: 0, avis: 4 }, p2: { etoiles: 10, dollars: 0, or: 0, avis: 3 } }).vainqueurs, ['p2']);
  assert.deepEqual(fin({ p1: { etoiles: 10, dollars: 4, or: 1 }, p2: { etoiles: 11, dollars: 3, or: 0 } }).vainqueurs, ['p1'], 'plus d’or');
  assert.deepEqual(fin({ p1: { etoiles: 10, dollars: 4, or: 1 }, p2: { etoiles: 10, dollars: 5, or: 1 } }).vainqueurs, ['p2'], 'plus de dollars');
  assert.deepEqual(fin({ p1: { etoiles: 10 }, p2: { etoiles: 10 } }).vainqueurs, ['p1', 'p2']);
});

test('le titre de fin de partie : un mot pour le score, un mot pour les avis de recherche', () => {
  assert.deepEqual([[49, 0], [50, 3], [59, 4], [60, 6], [70, 7], [79, 9], [80, 10], [95, 13], [80, 14]].map(([total, avis]) => ft.titre(total, avis)),
    ['Tenderfooted Deputy', 'Rusty Deputy', 'Rusty Homesteader', 'Pioneerin’ Homesteader', 'Sharpshootin’ Buckaroo', 'Sharpshootin’ Buckaroo', 'Legendary Desperado', 'Legendary Desperado', 'Legendary Outlaw']);
});

// --- Solidité, branchement, couleurs ---

test('une feuille abîmée est remise dans ses bornes', () => {
  const x = f(avec({ dollars: -4, or: 'x', etoiles: 2.5, avis: 99999, batees: 9, marteaux: -1, piste: [5, 5, 2, 40, 'x'], cibles: { 9: 'rate', A: 'reussi', 3: 'peut-etre' }, mine: ['m23', 'm11', 'm11', 'm21', 'zz'],
    ville: ['K', 'A', 'A', 'Z'], objets: ['carabine', 'licorne', 'pelle'], banque: ['vert', 'noir', 'noir'], hotel: 9, terres: [8, 8, 0, 12], horsLaLoi: ['K', 'J', '9', 'K'], tombes: [4, 7, 7, 0, 11],
    poker: [main('Qc', 'Qc', '8c', '4k', '8t', '2p', '3p'), 'x'], mains: ['paire', 'licorne'], sherif: ['libre', 'x'], carnet: ['ville', 'lune'] }));
  assert.deepEqual([x.dollars, x.or, x.etoiles, x.avis, x.batees, x.marteaux], [0, 2, 0, 999, 4, 0]);
  assert.deepEqual([x.piste, x.cibles, x.mine, x.ville, x.objets], [[2, 5], { 9: 'rate' }, ['m11', 'm21'], ['A', 'K'], ['pelle', 'carabine']]);
  assert.deepEqual([x.banque, x.hotel, x.terres, x.horsLaLoi, x.tombes, x.carnet], [['noir'], 4, [0, 8], ['J', 'K'], [0, 7], ['ville']]);
  assert.deepEqual([x.poker, x.mains, x.sherif], [[main('Qc', '8c', '4k', '8t', '2p'), [], []], ['paire', null, null], ['libre', null, null]]);
  assert.deepEqual([ft.manche({ manche: 7 }), ft.phase({ phase: 'x' }), ft.feuille(null, 'p1').dollars], [3, 0, 4]);
});

test('le jeu est branché : module, catalogue, rappel', () => {
  const fiche = catalogue.find((j) => j.id === 'fliptown');
  assert.equal(moduleDuJeu(fiche), ft);
  assert.ok(fiche && !fiche.gabarit && !fiche.lignes, 'la fiche provisoire n’est plus au catalogue');
  assert.deepEqual(ft.joueurs, [1, 4]);
  const rappel = rappelDuJeu(fiche);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 5 && rappel.lignes.join(' ').includes('shérif'));
});

test('les couleurs du plateau se lisent, et la feuille de style porte les mêmes', async () => {
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const { COULEURS_FLIPTOWN: C } = await import('../js/jeux/themes.js');
  assert.ok(contraste(C.encre, C.papier) >= 7, 'l’encre sur le papier');
  assert.ok(contraste(C.encre, C.case) >= 7, 'la croix sur la case');
  for (const [nom, teinte] of [['dollars', C.dollars], ['étoiles', C.points], ['gris', C.gris], ['rouge', C.rouge], ['noir', C.noir]]) {
    assert.ok(contraste(teinte, C.case) >= 4.5, `${nom} dans une case`);
    assert.ok(contraste(teinte, C.papier) >= 4.5, `${nom} sur le papier`);
  }
  assert.ok(contraste('#FFFFFF', C.encre) >= 7, 'le blanc sur l’encre');
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  const regle = css.split('\n').find((l) => l.startsWith('.jeu-fliptown {'));
  assert.ok(regle, 'la règle .jeu-fliptown');
  for (const [variable, valeur] of [['sis-papier', C.papier], ['sis-encre', C.encre], ['sis-case', C.case], ['sis-m', C.dollars], ['sis-c', C.dollars], ['sis-p', C.points], ['sis-gris', C.gris], ['ft-rouge', C.rouge], ['ft-noir', C.noir]]) {
    assert.ok(regle.includes(`--${variable}: ${valeur};`), `--${variable}`);
  }
});

test('le module ne prend pas le nom « options », réservé aux options de lancement d’une partie', async () => {
  const { optionsDuJeu } = await import('../js/jeux/index.js');
  assert.deepEqual(optionsDuJeu(catalogue.find((j) => j.id === 'fliptown')), []);
});
