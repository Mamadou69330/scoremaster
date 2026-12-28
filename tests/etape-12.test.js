// Étape 12 : écrans sur mesure des jeux de l'extension, par familles.
// Famille 1 : boîtes branchées sur un écran existant. Ici, cinq boîtes sur l'écran des Aventuriers du Rail
// (Märklin, Autour du Monde, Londres, New York, Allemagne). Les exemples chiffrés viennent des règles lues à l'étape 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOITES_AVENTURIERS, aventuriers, aventuriersMarklin, aventuriersMonde, aventuriersLondres, aventuriersNewYork, aventuriersAllemagne } from '../js/jeux/aventuriers-du-rail.js';
import { kingdomino, kingdominoOrigins, BOITES_KINGDOMINO, TERRAINS_ORIGINS, TOTEMS, TRIBU, domainesDe, peindreCase, tribuDe } from '../js/jeux/kingdomino.js';
import { sushiGo, sushiRoll } from '../js/jeux/sushi-go.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const NOUVELLES = [aventuriersMarklin, aventuriersMonde, aventuriersLondres, aventuriersNewYork, aventuriersAllemagne];

test('Aventuriers du Rail : huit boîtes sur le même écran, chacune avec sa fiche au catalogue', () => {
  assert.equal(BOITES_AVENTURIERS.length, 8);
  assert.deepEqual(NOUVELLES.map((b) => b.id), ['les-aventuriers-du-rail-marklin', 'les-aventuriers-du-rail-autour-du-monde',
    'les-aventuriers-du-rail-londres', 'les-aventuriers-du-rail-new-york', 'les-aventuriers-du-rail-allemagne']);
  assert.deepEqual(NOUVELLES.map((b) => b.joueurs), [[2, 5], [2, 5], [2, 4], [2, 4], [2, 5]]);
  for (const b of NOUVELLES) {
    const jeu = fiche(b.id);
    assert.equal(moduleDuJeu(jeu), b, b.id);
    assert.equal(jeu.gabarit, undefined, `${b.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${b.id} : la fiche ne garde pas de lignes`);
    assert.equal(jeu.source, undefined, `${b.id} : le rappel est porté par le module`);
    assert.ok(jeu.theme?.fond, `${b.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 4, b.id);
    for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, `${b.id} : pas de tiret long`);
  }
  assert.equal(refusTablee(fiche('les-aventuriers-du-rail-londres'), table(5)), 'Les Aventuriers du Rail : Londres se joue de 2 à 4 joueurs.');
});

test('Aventuriers du Rail : barèmes des trajets des cinq boîtes', () => {
  assert.deepEqual(aventuriersMarklin.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18 });
  assert.deepEqual(aventuriersAllemagne.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18 });
  assert.deepEqual(aventuriersMonde.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 7: 18, 8: 21 });
  assert.deepEqual(aventuriersLondres.bareme, { 1: 1, 2: 2, 3: 4, 4: 7 });
  assert.deepEqual(aventuriersNewYork.bareme, { 1: 1, 2: 2, 3: 4, 4: 7 });
  assert.deepEqual([aventuriersLondres.pieces, aventuriersNewYork.pieces, aventuriersMonde.pieces, aventuriersMarklin.pieces],
    [['bus', 'bus'], ['taxi', 'taxis'], ['pièce', 'pièces'], ['wagon', 'wagons']]);
  // Les trois premières boîtes ne changent pas : ni bonus nouveaux, ni clé de plus dans le décompte.
  assert.deepEqual(aventuriers.extras, []);
  const d = aventuriers.depart();
  d.feuilles.p1 = { piste: 87, reussis: [12, 9, 20], rates: [8], chemin: true };
  assert.deepEqual(aventuriers.decompte(partie(2, d), 'p1'), { piste: 87, reussis: 41, rates: 8, chemin: 10, gares: 0, globe: 0, total: 130 });
});

test('Märklin : Globe-trotter de 10 points, pas de chemin le plus long, pas de recompte (la piste porte aussi les marchandises)', () => {
  const d = aventuriersMarklin.depart();
  d.feuilles.p1 = { piste: 96, reussis: [10, 8], rates: [5], chemin: true };
  d.feuilles.p2 = { piste: 80, reussis: [21], rates: [] };
  const p = partie(2, d);
  assert.deepEqual(aventuriersMarklin.decompte(p, 'p1'), { piste: 96, reussis: 18, rates: 5, chemin: 0, gares: 0, globe: 10, total: 119 });
  assert.equal(aventuriersMarklin.total(p, 'p2'), 101);
  assert.equal(aventuriersMarklin.recompte, false);
  assert.equal(aventuriers.recompte, true);
});

test('Autour du Monde : ports à 20, 30 et 40 points, 4 points de moins par port non construit (exemple : 184)', () => {
  const d = aventuriersMonde.depart();
  d.feuilles.p1 = { piste: 90, reussis: [40, 20], rates: [12], extras: { port1: 1, port2: 1, 'port-non': 1 } };
  d.feuilles.p2 = { piste: 70, extras: { port3: 2 } };
  const p = partie(2, d);
  const dec = aventuriersMonde.decompte(p, 'p1');
  assert.equal(dec.extras, 20 + 30 - 4);
  assert.equal(dec.total, 184);
  assert.deepEqual(aventuriersMonde.pointsExtras(p, 'p1'), { port1: 20, port2: 30, port3: 0, 'port-non': -4 });
  assert.equal(aventuriersMonde.total(p, 'p2'), 150);
  assert.equal(aventuriersMonde.recompte, false);
  // Trois ports par joueur, toutes lignes confondues.
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port3', 1), null);
  assert.equal(aventuriersMonde.refusExtra(d, 'p1', 'port3', 1), 'Trois ports par joueur.');
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port-non', -1), 0);
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port3', 1), 1);
  assert.equal(aventuriersMonde.changerExtra(d, 'p1', 'port-non', -1), null); // jamais sous zéro
});

test('Londres : quartiers reliés saisis en points (exemple : 43)', () => {
  const d = aventuriersLondres.depart();
  d.feuilles.p1 = { piste: 28, reussis: [9, 4], rates: [4], extras: { quartiers: 6 } };
  d.feuilles.p2 = { piste: 30 };
  const p = partie(2, d);
  assert.equal(aventuriersLondres.total(p, 'p1'), 43);
  assert.equal(aventuriersLondres.decompte(p, 'p1').globe, 0);
  assert.equal(aventuriersLondres.recompte, true);
});

test('New York : pas de piste, les trajets se comptent par longueur ; 1 point par attraction (exemple : 32)', () => {
  assert.equal(aventuriersNewYork.sansPiste, true);
  assert.equal(aventuriersNewYork.pointsRoutes({ 1: 1, 2: 3, 3: 1, 4: 1 }), 1 + 6 + 4 + 7);
  const d = aventuriersNewYork.depart();
  d.feuilles.p1 = { routes: { 1: 1, 2: 3, 3: 1, 4: 1 }, piste: 18, reussis: [7, 5], rates: [3], extras: { attractions: 5 } };
  d.feuilles.p2 = {};
  const p = partie(2, d);
  assert.equal(aventuriersNewYork.total(p, 'p1'), 32);
  assert.equal(aventuriersNewYork.blocage(p), 'Il manque les trajets d’un joueur.');
  assert.throws(() => aventuriersNewYork.resultat(p));
});

test('Allemagne : Globe-trotter à 15, voyageurs à 20 et 10 par couleur, égalités servies en entier', () => {
  const d = aventuriersAllemagne.depart();
  d.feuilles.p1 = { piste: 60, reussis: [11, 10], rates: [7], extras: { rouges: 5, verts: 4, bleus: 4 } };
  d.feuilles.p2 = { piste: 60, reussis: [8, 6], rates: [], extras: { rouges: 3, verts: 4, bleus: 2 } };
  d.feuilles.p3 = { piste: 60, reussis: [30], rates: [], extras: { rouges: 1, verts: 2, bleus: 2 } };
  const p = partie(3, d);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).rouges), [20, 10, 0]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).verts), [20, 20, 0]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).bleus), [20, 10, 10]);
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.pointsExtras(p, id).jaunes), [0, 0, 0]); // personne n'en a
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => aventuriersAllemagne.decompte(p, id).globe), [15, 15, 0]);
  assert.equal(aventuriersAllemagne.total(p, 'p1'), 60 + 21 - 7 + 15 + 60);
  assert.equal(aventuriersAllemagne.extras.length, 6);
});

test('Allemagne : à égalité de points, le plus de billets réussis, puis le plus de voyageurs', () => {
  const d = aventuriersAllemagne.depart();
  d.feuilles.p1 = { piste: 50, reussis: [10], rates: [], extras: { noirs: 1 } };
  d.feuilles.p2 = { piste: 50, reussis: [10], rates: [], extras: { blancs: 1, jaunes: 2 } };
  const r = aventuriersAllemagne.resultat(partie(2, d));
  assert.equal(r.scores.p1, 50 + 10 + 15 + 20);
  assert.equal(r.scores.p2, 50 + 10 + 15 + 40);
  const e = aventuriersAllemagne.depart();
  e.feuilles.p1 = { piste: 70, reussis: [10], rates: [], extras: { noirs: 1 } };
  e.feuilles.p2 = { piste: 50, reussis: [10], rates: [], extras: { blancs: 1, jaunes: 2 } };
  const s = aventuriersAllemagne.resultat(partie(2, e));
  assert.equal(s.scores.p1, s.scores.p2);
  assert.deepEqual(s.vainqueurs, ['p2']); // même nombre de billets : trois voyageurs contre un
});

// --- Kingdomino Origins, sur l'écran de Kingdomino (séance 57) ---
// Règle lue : https://rulespal.com/kingdomino-origins/rulebook. Cinq terrains et le volcan, des feux à la place des
// couronnes, une hutte à la place du château ; trois modes (Découverte, Totem, Tribu).

// Territoire d'essai : 21 points de régions (3 + 3 + 6 + 4 + 3 + 2), 7 feux, plus grande région de 4 cases, complet, hutte au centre.
const TERRITOIRE = ['P0', 'P1', 'V0', 'L0', 'L0', 'P0', 'J2', 'J0', 'L1', 'D0', 'Q0', 'J0', 'C', 'D0', 'D0', 'Q1', 'Q0', 'V0', 'D1', 'P0', 'L0', 'L0', 'J0', 'J1', 'P0'];
// Le même en mode Tribu : ressources en bois (r) et hommes des cavernes posés sur les cases.
const TRIBU_ESSAI = ['Pr', 'Ph', 'Pr', 'L2', 'Lr', 'Pr', 'J2', 'Jr', 'Lf', 'D0', 'Qr', 'Js', 'C', 'Dx', 'Dy', 'Q1', 'Qr', 'V0', 'D1', 'Pm', 'L0', 'La', 'Jr', 'J1', 'Pz'];

test('Kingdomino Origins : une boîte de plus sur l’écran de Kingdomino, avec sa fiche au catalogue', () => {
  assert.deepEqual(BOITES_KINGDOMINO.map((b) => b.id), ['kingdomino', 'kingdomino-origins']);
  const jeu = fiche('kingdomino-origins');
  assert.equal(moduleDuJeu(jeu), kingdominoOrigins);
  assert.equal(jeu.gabarit, undefined);
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined);
  assert.ok(jeu.theme?.fond);
  assert.deepEqual(kingdominoOrigins.joueurs, [2, 4]);
  assert.equal(rappelDuJeu(jeu).verifie, true);
  assert.ok(rappelDuJeu(jeu).lignes.length >= 4);
  for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/);
  assert.equal(refusTablee(jeu, table(5)), 'Kingdomino Origins se joue de 2 à 4 joueurs.');
  assert.deepEqual(optionsDuJeu(jeu).map((o) => o.id), ['mode', 'milieu', 'harmonie', 'duel']);
  assert.deepEqual(optionsDuJeu(jeu)[0].choix.map((c) => c.valeur), ['decouverte', 'totem', 'tribu']);
});

test('Kingdomino Origins : une région vaut ses cases multipliées par ses feux, les volcans ne comptent pas', () => {
  assert.deepEqual(TERRAINS_ORIGINS.map((t) => t.code), ['P', 'L', 'J', 'Q', 'D', 'V']);
  const regions = domainesDe(TERRITOIRE, 5, TERRAINS_ORIGINS);
  assert.equal(regions.length, 8);
  assert.equal(regions.some((r) => r.terrain === 'V'), false);
  assert.equal(regions.reduce((s, r) => s + r.points, 0), 21);
  const d = kingdominoOrigins.depart({ milieu: 'oui', harmonie: 'oui' });
  assert.equal(d.mode, 'decouverte');
  d.royaumes.p1 = TERRITOIRE;
  assert.deepEqual(kingdominoOrigins.decompte(d, 'p1'), { domaines: 21, ressources: 0, totems: 0, tribu: 0, harmonie: 5, milieu: 10, total: 36, plusGrand: 4, couronnes: 7 });
  // Kingdomino ne change pas : ni clé de plus dans son décompte, ni volcan.
  const k = kingdomino.depart();
  k.royaumes.p1 = ['B1', 'B0', 'C', 'F0'];
  assert.deepEqual(Object.keys(kingdomino.decompte(k, 'p1')), ['domaines', 'harmonie', 'milieu', 'total', 'plusGrand', 'couronnes']);
});

test('Kingdomino Origins, mode Totem : 1 point par ressource restante, totems à 3, 4, 5 et 6 tenus par un seul joueur', () => {
  assert.deepEqual(TOTEMS.map((t) => [t.id, t.points]), [['mammouth', 3], ['poisson', 4], ['champignon', 5], ['silex', 6]]);
  const d = kingdominoOrigins.depart({ mode: 'totem' });
  d.royaumes.p1 = TERRITOIRE;
  d.royaumes.p2 = TERRITOIRE;
  assert.equal(kingdominoOrigins.changerRessources(d, 'p1', 4), 4);
  assert.equal(kingdominoOrigins.changerRessources(d, 'p2', -1), 0);
  assert.equal(kingdominoOrigins.donnerTotem(d, 'silex', 'p1'), 'p1');
  assert.equal(kingdominoOrigins.donnerTotem(d, 'mammouth', 'p1'), 'p1');
  assert.deepEqual(kingdominoOrigins.decompte(d, 'p1'), { domaines: 21, ressources: 4, totems: 9, tribu: 0, harmonie: 0, milieu: 0, total: 34, plusGrand: 4, couronnes: 7 });
  // Le totem change de mains ; le retoucher chez son porteur le rend.
  assert.equal(kingdominoOrigins.donnerTotem(d, 'silex', 'p2'), 'p2');
  assert.equal(kingdominoOrigins.decompte(d, 'p1').totems, 3);
  assert.equal(kingdominoOrigins.decompte(d, 'p2').totems, 6);
  assert.equal(kingdominoOrigins.donnerTotem(d, 'silex', 'p2'), null);
  assert.equal(kingdominoOrigins.decompte(d, 'p2').totems, 0);
  // Les ressources restent entre 0 et le nombre de cases.
  assert.equal(kingdominoOrigins.changerRessources(d, 'p1', 40), 25);
  // En mode Découverte, ni ressources ni totems.
  d.mode = 'decouverte';
  assert.equal(kingdominoOrigins.total(d, 'p1'), 21);
});

test('Kingdomino Origins, mode Tribu : chaque homme des cavernes compte ce qui l’entoure, les guerriers par groupes', () => {
  assert.deepEqual(TRIBU.map((t) => t.code), ['h', 'e', 'c', 's', 'a', 'f', 'm', 'x', 'y', 'z']);
  const t = tribuDe(TRIBU_ESSAI, 5);
  const points = Object.fromEntries(t.membres.map((m) => [m.sorte, m.points]));
  // chasseur : 3 mammouths ; dame du feu : 2 feux ; sculpteur : 2 silex ; chamane : 3 hommes des cavernes ; peintre : 2 ressources
  assert.deepEqual(points, { h: 9, f: 2, s: 10, m: 6, a: 4 });
  // deux guerriers côte à côte (forces 1 et 2) : 2 × 3 ; un guerrier seul de force 3 : 3
  assert.deepEqual(t.guerriers.map((g) => [g.nombre, g.force, g.points]), [[2, 3, 6], [1, 3, 3]]);
  assert.equal(t.total, 40);
  const d = kingdominoOrigins.depart({ mode: 'tribu' });
  d.royaumes.p1 = TRIBU_ESSAI;
  d.ressources = { p1: 5 };
  d.totems = { silex: 'p1' };
  // ni les ressources restantes ni les totems ne comptent en mode Tribu
  assert.deepEqual(kingdominoOrigins.decompte(d, 'p1'), { domaines: 21, ressources: 0, totems: 0, tribu: 40, harmonie: 0, milieu: 0, total: 61, plusGrand: 4, couronnes: 7 });
  // un pêcheur compte les poissons, une cueilleuse les champignons ; deux guerriers qui ne se touchent que par un coin restent seuls
  const petit = tribuDe(['Lr', 'Le', 'Jr', 'Px', 'Jc', 'D0', 'D0', 'Py', 'C'], 3);
  assert.deepEqual(Object.fromEntries(petit.membres.map((m) => [m.sorte, m.points])), { e: 3, c: 4 });
  assert.deepEqual(petit.guerriers.map((g) => g.points), [1, 2]);
});

test('Kingdomino Origins : outils Feu, Ressource et Tribu', () => {
  const O = TERRAINS_ORIGINS;
  const un = (c, pinceau) => peindreCase([c], 0, pinceau, O)[0];
  assert.deepEqual(['P0', 'P1', 'P2', 'P3'].map((c) => un(c, { outil: 'couronne' })), ['P1', 'P2', 'P3', 'P0']);
  assert.equal(un('V0', { outil: 'couronne' }), 'V0'); // pas de feu sur un volcan
  assert.equal(un('Pr', { outil: 'couronne' }), 'P1'); // le feu chasse la ressource
  assert.equal(un('Ph', { outil: 'couronne' }), 'P1'); // et l'homme des cavernes
  assert.deepEqual(['P0', 'Pr', 'P2', 'D0', 'V0', 'C', null].map((c) => un(c, { outil: 'ressource' })), ['Pr', 'P0', 'Pr', 'D0', 'V0', 'C', null]);
  assert.deepEqual(['J0', 'Jh', 'Js', 'Jr', 'C', null].map((c) => un(c, { outil: 'tribu', sorte: 'h' })), ['Jh', 'J0', 'Jh', 'Jh', 'C', null]);
  assert.equal(un('Ph', { outil: 'terrain', terrain: 'P' }), 'Ph'); // repeindre le même terrain garde ce qui est posé
  assert.equal(un('Ph', { outil: 'terrain', terrain: 'L' }), 'L0');
  assert.equal(un('P2', { outil: 'terrain', terrain: 'V' }), 'V0');
  // Kingdomino n'a ni ressource ni tribu.
  assert.equal(peindreCase(['B0'], 0, { outil: 'ressource' })[0], 'B0');
  assert.equal(peindreCase(['B0'], 0, { outil: 'tribu', sorte: 'h' })[0], 'B0');
});

test('Kingdomino Origins : Néolithique à deux (7 × 7), blocages, égalité départagée par la plus grande région puis les feux', () => {
  assert.equal(kingdominoOrigins.depart({ duel: 'oui', mode: 'tribu' }).taille, 7);
  assert.deepEqual(kingdominoOrigins.optionsDe({ mode: 'totem', harmonie: true, milieu: false, taille: 7 }), { mode: 'totem', milieu: 'non', harmonie: 'oui', duel: 'oui' });
  assert.equal(kingdominoOrigins.blocage(partie(3, kingdominoOrigins.depart({ duel: 'oui' }))), 'Le Néolithique se joue à 2 joueurs.');
  const d = kingdominoOrigins.depart();
  assert.equal(kingdominoOrigins.blocage(partie(2, d)), 'Il manque le territoire de 2 joueurs.');
  d.royaumes.p1 = ['P1', 'P0', 'C', 'L0'];
  d.royaumes.p2 = ['P1', 'P0', 'L0', 'L0'];
  assert.equal(kingdominoOrigins.blocage(partie(2, d)), 'Il manque la hutte d’un territoire.');
  d.royaumes.p2 = ['P2', 'C', 'J0', 'J0'];
  assert.equal(kingdominoOrigins.blocage(partie(2, d)), null);
  // 2 points chacun, plus grande région de 2 cases chacun : p2 a un feu de plus
  assert.deepEqual(kingdominoOrigins.resultat(partie(2, d)).rangs, { p1: 2, p2: 1 });
});

// --- Sushi Roll, sur l'écran de Sushi Go! (séance 57) ---
// Règle lue : https://rulespal.com/sushi-roll/rulebook. Des dés à la place des cartes, trois manches ; puddings et
// jetons (menus, baguettes) comptés à la fin.
const partieRoll = (n, donnes) => ({ participants: table(n), detail: { ...sushiRoll.depart(), donnes } });

test('Sushi Roll : une boîte de plus sur l’écran de Sushi Go!, avec sa fiche au catalogue', () => {
  const jeu = fiche('sushi-roll');
  assert.equal(moduleDuJeu(jeu), sushiRoll);
  assert.equal(jeu.gabarit, undefined);
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined);
  assert.ok(jeu.theme?.fond);
  assert.deepEqual(sushiRoll.joueurs, [2, 5]);
  assert.equal(sushiRoll.nbManches, 3);
  assert.equal(rappelDuJeu(jeu).verifie, true);
  assert.ok(rappelDuJeu(jeu).lignes.length >= 4);
  for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/);
  assert.equal(refusTablee(jeu, table(6)), 'Sushi Roll se joue de 2 à 5 joueurs.');
  assert.deepEqual(optionsDuJeu(jeu), []);
  assert.equal(sushiRoll.libelleFinal, 'Puddings et jetons, comptés à la fin');
  assert.deepEqual(sushiRoll.cases(sushiRoll.depart()).map((c) => c.cle),
    ['omelette', 'saumon', 'calamar', 'omelette3', 'saumon3', 'calamar3', 'maki', 'ravioli', 'tempura', 'sashimi', 'pudding', 'jetons']);
  // Sushi Go! ne change pas.
  assert.deepEqual(sushiGo.cases(sushiGo.depart()).map((c) => c.cle), ['omelette', 'saumon', 'calamar', 'omelette3', 'saumon3', 'calamar3', 'maki', 'tempura', 'sashimi', 'gyoza', 'flan']);
});

test('Sushi Roll : makis à 6 et 3, en entier pour chaque ex æquo (exemple de la règle)', () => {
  const manche = { cartes: { p1: { maki: 4 }, p2: { maki: 4 }, p3: { maki: 3 }, p4: { maki: 3 } } };
  assert.deepEqual(sushiRoll.marque(manche, partieRoll(4, [])).points, { p1: 6, p2: 6, p3: 3, p4: 3 });
  const seul = { cartes: { p1: { maki: 5 }, p2: { maki: 2 }, p3: { maki: 1 }, p4: { omelette: 1 } } };
  assert.deepEqual(sushiRoll.marque(seul, partieRoll(4, [])).points, { p1: 6, p2: 3, p3: 0, p4: 1 });
});

test('Sushi Roll : raviolis 2, 4, 8, tempuras 1, 5, 10, sashimis 0, 6, 13, puis une nouvelle série (exemple : 17)', () => {
  const total = (des) => sushiRoll.comptes({ cartes: { p1: des, p2: {} } }, partieRoll(2, [])).p1.total;
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((k) => total({ ravioli: k })), [2, 4, 8, 10, 12, 16]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((k) => total({ tempura: k })), [1, 5, 10, 11, 15, 20]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((k) => total({ sashimi: k })), [0, 6, 13, 13, 19, 26]);
  assert.equal(total({ tempura: 4, sashimi: 2 }), 17);
  // nigiris : omelette 1, saumon 2, calamar 3, le triple sur un wasabi
  assert.equal(total({ omelette: 1, saumon: 1, calamar: 1, saumon3: 1 }), 12);
  const c = sushiRoll.comptes({ cartes: { p1: { tempura: 4, sashimi: 2, ravioli: 1 }, p2: {} } }, partieRoll(2, [])).p1;
  assert.deepEqual(c.parts.map(([libelle, v]) => [libelle, v]), [['raviolis', 2], ['tempura', 11], ['sashimis', 6]]);
});

test('Sushi Roll : puddings à la fin (6 au plus, 6 de moins au moins, en entier aux ex æquo, pas de malus à deux), jetons à 1 point les deux', () => {
  const fin = (puddings) => Object.values(sushiRoll.final(partieRoll(puddings.length, [{ cartes: Object.fromEntries(puddings.map((v, i) => [`p${i + 1}`, { tempura: 1, pudding: v }])) }])));
  assert.deepEqual(fin([3, 1, 0]), [6, 0, -6]);
  assert.deepEqual(fin([3, 3, 0, 0]), [6, 6, -6, -6]);
  assert.deepEqual(fin([2, 2, 2]), [0, 0, 0]);
  assert.deepEqual(fin([2, 0]), [6, 0]);
  // Les puddings s'ajoutent de manche en manche ; les jetons sont ceux de la dernière manche jouée.
  const manche = (p1, p2, p3) => ({ cartes: { p1: { tempura: 2, ...p1 }, p2: { ravioli: 1, ...p2 }, p3: { sashimi: 2, ...p3 } } });
  const p = partieRoll(3, [manche({ pudding: 1, jetons: 4 }, {}, { pudding: 2 }), manche({ pudding: 2 }, { pudding: 1 }, {}), manche({ jetons: 5 }, { jetons: 2 }, { jetons: 1 })]);
  assert.deepEqual(sushiRoll.desserts(p), { p1: { pudding: 3, jetons: 5 }, p2: { pudding: 1, jetons: 2 }, p3: { pudding: 2, jetons: 1 } });
  assert.deepEqual(sushiRoll.final(p), { p1: 6 + 2, p2: -6 + 1, p3: 0 });
  assert.equal(sushiRoll.finie(p), true);
  assert.deepEqual(sushiRoll.resultat(p).scores, { p1: 15 + 8, p2: 6 - 5, p3: 18 });
  // Égalité finale : le plus de puddings.
  const egalite = partieRoll(3, [{ cartes: { p1: { tempura: 2, omelette: 1, pudding: 1 }, p2: { tempura: 3, saumon: 1, pudding: 0 }, p3: { calamar: 1, saumon3: 1, calamar3: 1, pudding: 1 } } }]);
  assert.deepEqual(sushiRoll.resultat(egalite).scores, { p1: 12, p2: 6, p3: 24 });
  const deux = partieRoll(2, [{ cartes: { p1: { tempura: 2, omelette: 1, pudding: 0 }, p2: { tempura: 2, omelette: 1, pudding: 0 } } }]);
  assert.equal(sushiRoll.resultat(deux).vainqueurs.length, 2);
  deux.detail.donnes[0].cartes.p2.pudding = 2;
  assert.deepEqual(sushiRoll.resultat(deux).scores, { p1: 6, p2: 12 });
});

test('Sushi Roll : on compte des dés', () => {
  const nomDe = (id) => ({ p1: 'Camille', p2: 'Hugo' })[id];
  assert.match(sushiRoll.manque({ cartes: { p1: { tempura: 2 }, p2: {} } }, partieRoll(2, []), nomDe), /dés de Hugo/);
  assert.equal(sushiRoll.manque({ cartes: { p1: { tempura: 2 }, p2: { pudding: 1 } } }, partieRoll(2, []), nomDe), null);
  assert.equal(sushiRoll.des, true);
  assert.equal(sushiGo.des, false);
});
