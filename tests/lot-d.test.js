// Lot D de l'étape 7, plateau et construction : 7 Wonders, Kingdomino, Les Aventuriers du Rail (trois boîtes), Citadelles, Dominion.
// Les cas viennent des règles vérifiées (voir le journal de bord) et des maquettes acceptées par Yanis le 11 décembre 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { septMerveilles, LIGNES_7W, scienceAuMieux } from '../js/jeux/7-wonders.js';
import { kingdomino, TERRAINS_KD, domainesDe, peindreCase } from '../js/jeux/kingdomino.js';
import { aventuriers, aventuriersEurope, aventuriersScandinavie } from '../js/jeux/aventuriers-du-rail.js';
import { citadelles, TYPES_QUARTIERS } from '../js/jeux/citadelles.js';
import { dominion, CARTES_DOMINION } from '../js/jeux/dominion.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });

// --- 7 Wonders ---

test('7 Wonders : la science compte le carré de chaque symbole, plus 7 points par série de trois', () => {
  assert.equal(scienceAuMieux({}).points, 0);
  assert.equal(scienceAuMieux({ compas: 4 }).points, 16);
  assert.equal(scienceAuMieux({ compas: 1, tablettes: 1, rouages: 1 }).points, 10);
  assert.equal(scienceAuMieux({ compas: 2, tablettes: 2, rouages: 2 }).points, 26);
  assert.equal(scienceAuMieux({ compas: 6 }).points, 36);
});

test('7 Wonders : un symbole au choix est placé là où il rapporte le plus (maquette : 31)', () => {
  const s = scienceAuMieux({ compas: 2, tablettes: 3, rouages: 1, choix: 1 });
  assert.equal(s.points, 31);
  assert.deepEqual(s.places, { compas: 0, tablettes: 0, rouages: 1 });
  assert.deepEqual(s.series, 2);
  // deux symboles au choix : 3, 2, 1 devient 4, 2, 2 (16 + 4 + 4 + 14 = 38)
  const deux = scienceAuMieux({ compas: 3, tablettes: 2, rouages: 1, choix: 2 });
  assert.equal(deux.points, 38);
  assert.deepEqual(deux.places, { compas: 1, tablettes: 0, rouages: 1 });
  // sans autre carte verte, un symbole au choix vaut 1 point
  assert.equal(scienceAuMieux({ choix: 1 }).points, 1);
});

test('7 Wonders : le trésor vaut 1 point par 3 pièces, moins 1 par dette de Cities', () => {
  assert.equal(septMerveilles.tresor({ pieces: 14 }), 4);
  assert.equal(septMerveilles.tresor({ pieces: 14, dettes: 1 }), 3);
  assert.equal(septMerveilles.tresor({ pieces: 2 }), 0);
  assert.equal(septMerveilles.tresor({ pieces: 0, dettes: 3 }), -3);
});

// La maquette : Camille 88 avec les trois extensions.
const feuilleCamille = () => ({ militaire: 6, pieces: 14, dettes: 1, merveille: 10, civil: 13, commerce: 4, compas: 2, tablettes: 3, rouages: 1, choix: 1, guildes: 7, leaders: 5, cities: 3, armada: 6 });

test('7 Wonders : sept lignes, plus une par extension active ; total de la maquette', () => {
  assert.deepEqual(LIGNES_7W.map((l) => l.id), ['militaire', 'tresor', 'merveille', 'civil', 'commerce', 'science', 'guildes', 'leaders', 'cities', 'armada']);
  const tout = septMerveilles.depart({ leaders: 'oui', cities: 'oui', armada: 'oui' });
  assert.deepEqual(septMerveilles.lignes(tout).map((l) => l.id), LIGNES_7W.map((l) => l.id));
  const base = septMerveilles.depart();
  assert.deepEqual(septMerveilles.lignes(base).map((l) => l.id), ['militaire', 'tresor', 'merveille', 'civil', 'commerce', 'science', 'guildes']);
  tout.feuilles.p1 = feuilleCamille();
  assert.equal(septMerveilles.total(tout, 'p1'), 88);
  assert.deepEqual(septMerveilles.points(tout, 'p1'), { militaire: 6, tresor: 3, merveille: 10, civil: 13, commerce: 4, science: 31, guildes: 7, leaders: 5, cities: 3, armada: 6 });
  // sans les extensions, leurs lignes ne comptent pas, ni les dettes
  base.feuilles.p1 = feuilleCamille();
  assert.equal(septMerveilles.total(base, 'p1'), 6 + 4 + 10 + 13 + 4 + 31 + 7);
  // le militaire peut être négatif
  base.feuilles.p2 = { militaire: -4, civil: 10 };
  assert.equal(septMerveilles.total(base, 'p2'), 6);
});

test('7 Wonders : options au lancement, bornes de joueurs, blocage, égalité départagée par les pièces', () => {
  assert.deepEqual(optionsDuJeu({ id: '7-wonders' }).map((o) => o.id), ['leaders', 'cities', 'armada']);
  assert.deepEqual(septMerveilles.optionsDe({ leaders: true, cities: false, armada: true }), { leaders: 'oui', cities: 'non', armada: 'oui' });
  assert.equal(refusTablee({ id: '7-wonders', nom: '7 Wonders' }, table(9)), '7 Wonders se joue de 2 à 8 joueurs.');
  const d = septMerveilles.depart();
  d.feuilles = { p1: { civil: 20, pieces: 5 }, p2: { civil: 19, pieces: 9 } };
  assert.equal(septMerveilles.blocage(partie(3, d)), 'Il manque le carnet d’un joueur.');
  d.feuilles.p3 = { civil: 10 };
  assert.equal(septMerveilles.blocage(partie(3, d)), null);
  // p1 : 20 + 1 = 21 ; p2 : 19 + 3 = 22
  assert.deepEqual(septMerveilles.resultat(partie(3, d)).vainqueurs, ['p2']);
  d.feuilles.p1 = { civil: 21, pieces: 5 }; // 22 partout : p2 a le plus de pièces
  assert.deepEqual(septMerveilles.resultat(partie(3, d)).rangs, { p1: 2, p2: 1, p3: 3 });
  d.feuilles.p1 = { civil: 19, pieces: 9 }; // même total, mêmes pièces : victoire partagée
  assert.deepEqual(septMerveilles.resultat(partie(3, d)).vainqueurs, ['p1', 'p2']);
});

// --- Kingdomino ---

// Le royaume de la maquette : 27 points de domaines, Harmonie et Empire du milieu acquis (42).
const ROYAUME = ['B0', 'B0', 'F0', 'F0', 'L0', 'B1', 'P0', 'F1', 'L0', 'L2', 'P0', 'P0', 'C', 'M0', 'N2', 'F0', 'P1', 'M1', 'M0', 'N0', 'F0', 'F0', 'L0', 'L1', 'N0'];

test('Kingdomino : six terrains ; un domaine vaut ses cases multipliées par ses couronnes', () => {
  assert.deepEqual(TERRAINS_KD.map((t) => t.code), ['B', 'F', 'L', 'P', 'M', 'N']);
  const domaines = domainesDe(ROYAUME, 5);
  assert.equal(domaines.length, 8);
  assert.equal(domaines.reduce((s, d) => s + d.points, 0), 27);
  assert.deepEqual(domaines.filter((d) => d.terrain === 'P'), [{ terrain: 'P', cases: 4, couronnes: 1, points: 4 }]);
  // un domaine sans couronne ne vaut rien ; deux domaines du même terrain qui ne se touchent que par un coin restent séparés
  assert.deepEqual(domainesDe(['F0', 'B2', 'B0', 'F3'], 2).map((d) => d.points).sort(), [0, 0, 2, 3]);
});

test('Kingdomino : Harmonie si le royaume est complet, Empire du milieu si le château est au centre', () => {
  const d = kingdomino.depart({ harmonie: 'oui', milieu: 'oui' });
  d.royaumes.p1 = [...ROYAUME];
  assert.deepEqual(kingdomino.decompte(d, 'p1'), { domaines: 27, harmonie: 5, milieu: 10, total: 42, plusGrand: 4, couronnes: 9 });
  // une case vide : plus d'Harmonie ; le château reste au centre
  d.royaumes.p2 = ROYAUME.map((c, i) => (i === 0 ? null : c));
  assert.equal(kingdomino.decompte(d, 'p2').harmonie, 0);
  assert.equal(kingdomino.decompte(d, 'p2').milieu, 10);
  // château dans un coin : pas d'Empire du milieu
  d.royaumes.p3 = ROYAUME.map((c, i) => (i === 12 ? 'B0' : i === 0 ? 'C' : c));
  assert.equal(kingdomino.decompte(d, 'p3').milieu, 0);
  assert.equal(kingdomino.decompte(d, 'p3').harmonie, 5);
  // petit royaume dessiné dans un coin de la grille : le château est au milieu si rien n'est à plus de deux cases de lui
  const coin = Array(25).fill(null); coin[0] = 'C'; coin[1] = 'B1'; coin[2] = 'B0'; coin[5] = 'F0';
  d.royaumes.p4 = coin;
  assert.equal(kingdomino.decompte(d, 'p4').milieu, 10);
  coin[3] = 'B0';
  assert.equal(kingdomino.decompte(d, 'p4').milieu, 0);
  // sans les règles additionnelles, pas de bonus
  const simple = kingdomino.depart();
  simple.royaumes.p1 = [...ROYAUME];
  assert.equal(kingdomino.total(simple, 'p1'), 27);
});

test('Kingdomino : pinceaux (terrain, couronne, château unique, gomme)', () => {
  let r = Array(25).fill(null);
  r = peindreCase(r, 3, { outil: 'terrain', terrain: 'L' });
  assert.equal(r[3], 'L0');
  r = peindreCase(r, 3, { outil: 'couronne' });
  r = peindreCase(r, 3, { outil: 'couronne' });
  assert.equal(r[3], 'L2');
  r = peindreCase(r, 3, { outil: 'terrain', terrain: 'L' }); // même terrain : les couronnes restent
  assert.equal(r[3], 'L2');
  r = peindreCase(r, 3, { outil: 'terrain', terrain: 'N' }); // autre terrain : les couronnes repartent de zéro
  assert.equal(r[3], 'N0');
  for (let i = 0; i < 4; i += 1) r = peindreCase(r, 3, { outil: 'couronne' }); // 1, 2, 3, puis retour à 0
  assert.equal(r[3], 'N0');
  r = peindreCase(r, 7, { outil: 'couronne' }); // une case vide ne reçoit pas de couronne
  assert.equal(r[7], null);
  r = peindreCase(r, 12, { outil: 'chateau' });
  r = peindreCase(r, 0, { outil: 'chateau' }); // un seul château : il se déplace
  assert.equal(r[12], null);
  assert.equal(r[0], 'C');
  r = peindreCase(r, 3, { outil: 'gomme' });
  assert.equal(r[3], null);
});

test('Kingdomino : Grand Duel à deux (7 × 7), blocages, égalité départagée par le plus grand domaine puis les couronnes', () => {
  assert.deepEqual(optionsDuJeu({ id: 'kingdomino' }).map((o) => o.id), ['harmonie', 'milieu', 'duel']);
  assert.equal(kingdomino.depart({ duel: 'oui' }).taille, 7);
  assert.equal(kingdomino.depart().taille, 5);
  assert.deepEqual(kingdomino.optionsDe({ harmonie: true, milieu: false, taille: 7 }), { harmonie: 'oui', milieu: 'non', duel: 'oui' });
  const duel = kingdomino.depart({ duel: 'oui' });
  assert.equal(kingdomino.blocage(partie(3, duel)), 'Le Grand Duel se joue à 2 joueurs.');
  const d = kingdomino.depart();
  assert.equal(kingdomino.blocage(partie(2, d)), 'Il manque le royaume de 2 joueurs.');
  d.royaumes.p1 = ['C', 'B1', 'B0', ...Array(22).fill(null)];   // 2 points, plus grand domaine 2
  d.royaumes.p2 = ['B0', 'F2', ...Array(23).fill(null)];        // pas de château
  assert.equal(kingdomino.blocage(partie(2, d)), 'Il manque le château d’un royaume.');
  d.royaumes.p2 = ['C', 'F2', ...Array(23).fill(null)];         // 2 points, plus grand domaine 1
  assert.equal(kingdomino.blocage(partie(2, d)), null);
  assert.deepEqual(kingdomino.resultat(partie(2, d)).rangs, { p1: 1, p2: 2 });
  d.royaumes.p2 = ['C', 'F1', 'F0', ...Array(22).fill(null)];   // même total, même domaine, mêmes couronnes
  assert.deepEqual(kingdomino.resultat(partie(2, d)).vainqueurs, ['p1', 'p2']);
});

// --- Les Aventuriers du Rail ---

test('Aventuriers du Rail : trois boîtes, leurs barèmes de routes et leurs bornes de joueurs', () => {
  assert.deepEqual(aventuriers.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 });
  assert.deepEqual(aventuriersEurope.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 });
  assert.deepEqual(aventuriersScandinavie.bareme, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15, 9: 27 });
  assert.deepEqual([aventuriers.joueurs, aventuriersEurope.joueurs, aventuriersScandinavie.joueurs], [[2, 5], [2, 5], [2, 3]]);
  assert.deepEqual([aventuriers.id, aventuriersEurope.id, aventuriersScandinavie.id], ['les-aventuriers-du-rail', 'les-aventuriers-du-rail-europe', 'les-aventuriers-du-rail-scandinavie']);
  assert.equal(aventuriers.pointsRoutes({ 1: 2, 3: 1, 6: 2 }), 2 + 4 + 30);
  assert.equal(aventuriersEurope.pointsRoutes({ 8: 1, 6: 1, 5: 4 }), 36); // pas de route de 5 en Europe : ignorée
});

test('Aventuriers du Rail : piste, billets réussis et ratés, chemin le plus long (maquette : 130)', () => {
  const d = aventuriers.depart();
  d.feuilles.p1 = { piste: 87, reussis: [12, 9, 20], rates: [8], chemin: true };
  assert.deepEqual(aventuriers.decompte(partie(2, d), 'p1'), { piste: 87, reussis: 41, rates: 8, chemin: 10, gares: 0, globe: 0, total: 130 });
  d.feuilles.p2 = { piste: 60, reussis: [], rates: [21, 4] };
  assert.equal(aventuriers.total(partie(2, d), 'p2'), 35);
  // le chemin le plus long peut aller à plusieurs joueurs
  d.feuilles.p2.chemin = true;
  assert.equal(aventuriers.total(partie(2, d), 'p2'), 45);
});

test('Aventuriers du Rail : Europe compte 4 points par gare gardée ; trois gares au départ', () => {
  const d = aventuriersEurope.depart();
  d.feuilles.p1 = { piste: 70, reussis: [8], rates: [] };
  assert.equal(aventuriersEurope.decompte(partie(2, d), 'p1').gares, 12); // rien de saisi : les trois gares sont gardées
  d.feuilles.p1.gares = 1;
  assert.deepEqual(aventuriersEurope.decompte(partie(2, d), 'p1'), { piste: 70, reussis: 8, rates: 0, chemin: 0, gares: 4, globe: 0, total: 82 });
  // les autres boîtes n'ont pas de gares
  const base = aventuriers.depart();
  base.feuilles.p1 = { piste: 70, gares: 3 };
  assert.equal(aventuriers.total(partie(2, base), 'p1'), 70);
});

test('Aventuriers du Rail : en Scandinavie, pas de chemin le plus long ; Globe-trotter au plus grand nombre de billets réussis', () => {
  const d = aventuriersScandinavie.depart();
  d.feuilles.p1 = { piste: 80, reussis: [10, 5, 7], rates: [], chemin: true };
  d.feuilles.p2 = { piste: 90, reussis: [24, 12], rates: [6] };
  d.feuilles.p3 = { piste: 50, reussis: [3, 4, 5], rates: [] };
  const p = partie(3, d);
  assert.deepEqual(aventuriersScandinavie.decompte(p, 'p1'), { piste: 80, reussis: 22, rates: 0, chemin: 0, gares: 0, globe: 10, total: 112 });
  assert.equal(aventuriersScandinavie.decompte(p, 'p2').globe, 0);
  assert.equal(aventuriersScandinavie.decompte(p, 'p3').globe, 10); // à égalité de billets, tous les joueurs concernés
  // personne n'a réussi de billet : pas de Globe-trotter
  const vide = aventuriersScandinavie.depart();
  vide.feuilles = { p1: { piste: 10 }, p2: { piste: 12 } };
  assert.equal(aventuriersScandinavie.decompte(partie(2, vide), 'p1').globe, 0);
});

test('Aventuriers du Rail : blocage, égalité départagée par les billets réussis, puis les gares, puis le chemin', () => {
  const d = aventuriersEurope.depart();
  d.feuilles.p1 = { piste: 100, reussis: [10], rates: [], gares: 3 };
  assert.equal(aventuriersEurope.blocage(partie(2, d)), 'Il manque le score de piste d’un joueur.');
  d.feuilles.p2 = { piste: 95, reussis: [5, 10], rates: [], gares: 3 };
  assert.equal(aventuriersEurope.blocage(partie(2, d)), null);
  assert.deepEqual(aventuriersEurope.resultat(partie(2, d)).rangs, { p1: 2, p2: 1 }); // 122 partout : p2 a réussi plus de billets
  d.feuilles.p2 = { piste: 104, reussis: [10], rates: [], gares: 2 };
  assert.deepEqual(aventuriersEurope.resultat(partie(2, d)).rangs, { p1: 1, p2: 2 }); // mêmes billets : p1 a gardé plus de gares
  d.feuilles.p2 = { piste: 100, reussis: [10], rates: [], gares: 3 };
  assert.deepEqual(aventuriersEurope.resultat(partie(2, d)).vainqueurs, ['p1', 'p2']);
});

// --- Citadelles ---

// La cité de la maquette : 25 pièces, cinq couleurs, première cité complète, 2 points de merveilles (34).
const citeCamille = () => ({ quartiers: [['noble', 3], ['noble', 5], ['religieux', 2], ['marchand', 2], ['marchand', 4], ['militaire', 3], ['merveille', 6]], premiere: true, merveilles: 2 });

test('Citadelles : coût des quartiers, +3 pour les cinq types, +4 à la première cité complète, +2 aux autres', () => {
  assert.deepEqual(TYPES_QUARTIERS.map((t) => t.id), ['noble', 'religieux', 'marchand', 'militaire', 'merveille']);
  const d = citadelles.depart({ taille: '7' });
  d.cites.p1 = citeCamille();
  assert.deepEqual(citadelles.decompte(d, 'p1'), { couts: 25, couleurs: 3, complete: 4, merveilles: 2, total: 34, nb: 7 });
  d.cites.p2 = { quartiers: [['noble', 3], ['noble', 4], ['religieux', 1], ['religieux', 5], ['marchand', 2], ['marchand', 3], ['militaire', 1]] };
  assert.deepEqual(citadelles.decompte(d, 'p2'), { couts: 19, couleurs: 0, complete: 2, merveilles: 0, total: 21, nb: 7 });
  d.cites.p3 = { quartiers: [['noble', 3], ['merveille', 6]] };
  assert.equal(citadelles.total(d, 'p3'), 9);
});

test('Citadelles : cité de 7 ou de 8 quartiers au choix ; une seule première cité, et seulement si elle est complète', () => {
  assert.deepEqual(optionsDuJeu({ id: 'citadelles' }).map((o) => o.id), ['taille']);
  assert.equal(citadelles.depart().taille, 7);
  assert.equal(citadelles.depart({ taille: '8' }).taille, 8);
  assert.deepEqual(citadelles.optionsDe({ taille: 8 }), { taille: '8' });
  const d = citadelles.depart({ taille: '8' });
  d.cites.p1 = citeCamille(); // 7 quartiers : incomplète à 8
  assert.equal(citadelles.decompte(d, 'p1').complete, 0);
  d.cites.p1.quartiers.push(['religieux', 1]);
  assert.equal(citadelles.decompte(d, 'p1').complete, 4);
  d.cites.p2 = { quartiers: Array.from({ length: 8 }, () => ['noble', 1]) };
  citadelles.designerPremiere(d, 'p2');
  assert.equal(d.cites.p1.premiere, false);
  assert.equal(citadelles.decompte(d, 'p2').complete, 4);
  assert.equal(citadelles.decompte(d, 'p1').complete, 2);
});

test('Citadelles : blocages et résultat', () => {
  const d = citadelles.depart();
  assert.equal(citadelles.blocage(partie(2, d)), 'Aucun quartier n’est saisi.');
  d.cites.p1 = citeCamille(); d.cites.p1.premiere = false;
  d.cites.p2 = { quartiers: [['noble', 3]] };
  assert.equal(citadelles.blocage(partie(2, d)), 'Indique qui a complété sa cité en premier.');
  citadelles.designerPremiere(d, 'p1');
  assert.equal(citadelles.blocage(partie(2, d)), null);
  assert.deepEqual(citadelles.sansQuartier(partie(3, d)), ['p3']);
  assert.deepEqual(citadelles.resultat(partie(2, d)).scores, { p1: 34, p2: 3 });
  assert.deepEqual(refusTablee({ id: 'citadelles', nom: 'Citadelles' }, table(9)), 'Citadelles se joue de 2 à 8 joueurs.');
});

// --- Dominion ---

// Le deck de la maquette : 53 points avec L'Intrigue et Prospérité.
const deckCamille = () => ({ domaine: 3, duche: 2, province: 4, malediction: 1, jardins: 1, deck: 37, duc: 1, harem: 0, nobles: 1, moulin: 0, colonie: 1, jetons: 4 });

test('Dominion : cartes de base ; les Jardins valent 1 point par tranche complète de 10 cartes du deck', () => {
  assert.deepEqual(CARTES_DOMINION.filter((c) => !c.boite).map((c) => c.id), ['domaine', 'duche', 'province', 'malediction', 'jardins', 'deck']);
  const d = dominion.depart();
  d.decks.p1 = { domaine: 3, duche: 2, province: 4, malediction: 1, jardins: 2, deck: 37 };
  assert.deepEqual(dominion.points(d, 'p1'), { domaine: 3, duche: 6, province: 24, malediction: -1, jardins: 6 });
  assert.equal(dominion.total(d, 'p1'), 38);
  d.decks.p1.deck = 40;
  assert.equal(dominion.points(d, 'p1').jardins, 8);
  d.decks.p1.deck = 9;
  assert.equal(dominion.points(d, 'p1').jardins, 0);
});

test('Dominion : L’Intrigue (Duc, Harem, Nobles, Moulin, Grand Hall) et Prospérité (Colonie, jetons) s’activent au lancement', () => {
  assert.deepEqual(optionsDuJeu({ id: 'dominion' }).map((o) => o.id), ['intrigue', 'prosperite']);
  const tout = dominion.depart({ intrigue: 'oui', prosperite: 'oui' });
  assert.deepEqual(dominion.cartes(tout).map((c) => c.id), ['domaine', 'duche', 'province', 'malediction', 'jardins', 'deck', 'duc', 'harem', 'nobles', 'moulin', 'grandhall', 'colonie', 'jetons']);
  tout.decks.p1 = deckCamille();
  assert.equal(dominion.total(tout, 'p1'), 53);
  assert.equal(dominion.points(tout, 'p1').duc, 2); // un Duc vaut 1 point par Duché
  // sans les extensions, leurs cartes ne comptent pas
  const base = dominion.depart();
  base.decks.p1 = deckCamille();
  assert.deepEqual(dominion.cartes(base).map((c) => c.id), ['domaine', 'duche', 'province', 'malediction', 'jardins', 'deck']);
  assert.equal(dominion.total(base, 'p1'), 3 + 6 + 24 - 1 + 3);
  assert.deepEqual(dominion.optionsDe({ intrigue: true, prosperite: false }), { intrigue: 'oui', prosperite: 'non' });
});

test('Dominion : blocages (deck à saisir pour les Jardins, piles de cartes limitées)', () => {
  const d = dominion.depart();
  d.decks.p1 = { domaine: 3, province: 4 };
  assert.equal(dominion.blocage(partie(2, d)), 'Il manque le deck d’un joueur.');
  d.decks.p2 = { domaine: 3, province: 5 };
  assert.equal(dominion.blocage(partie(2, d)), '9 Provinces saisies : à 2 joueurs, la pile n’en compte que 8.');
  d.decks.p2.province = 4;
  d.decks.p2.jardins = 1;
  assert.equal(dominion.blocage(partie(2, d)), 'Jardins : il manque le nombre de cartes d’un deck.');
  d.decks.p2.deck = 5;
  assert.equal(dominion.blocage(partie(2, d)), 'Un deck compte moins de cartes que ses cartes à points.');
  d.decks.p2.deck = 31;
  d.decks.p2.malediction = 11;
  assert.equal(dominion.blocage(partie(2, d)), '11 Malédictions saisies : à 2 joueurs, la pile n’en compte que 10.');
  d.decks.p2.malediction = 2;
  assert.equal(dominion.blocage(partie(2, d)), null);
  // à 5 joueurs, 15 Provinces ; à 6, 18
  assert.deepEqual([2, 3, 4, 5, 6].map((n) => dominion.pile('province', n)), [8, 12, 12, 15, 18]);
  assert.deepEqual([2, 3, 4].map((n) => dominion.pile('malediction', n)), [10, 20, 30]);
});

test('Dominion : à égalité en tête, le joueur qui a joué le moins de tours gagne ; sinon victoire partagée', () => {
  const d = dominion.depart();
  d.decks = { p1: { province: 4 }, p2: { province: 4 }, p3: { province: 1 } };
  const p = partie(3, d);
  assert.deepEqual(dominion.aDepartager(p), ['p1', 'p2']);
  assert.equal(dominion.blocage(p), 'Égalité en tête : indique qui a joué le moins de tours.');
  d.departage = 'p2';
  assert.equal(dominion.blocage(p), null);
  assert.deepEqual(dominion.resultat(p).rangs, { p1: 2, p2: 1, p3: 3 });
  d.departage = 'egal';
  assert.deepEqual(dominion.resultat(p).vainqueurs, ['p1', 'p2']);
  // une réponse qui ne désigne plus un joueur à égalité ne vaut plus
  d.decks.p1.province = 5;
  d.departage = 'p2';
  assert.deepEqual(dominion.aDepartager(p), []);
  assert.deepEqual(dominion.resultat(p).vainqueurs, ['p1']);
});

// --- Le lot ---

test('les sept fiches du lot D ont leur module, leurs bornes de joueurs et leur rappel rédigé', () => {
  const attendus = { '7-wonders': [2, 8], kingdomino: [2, 4], 'les-aventuriers-du-rail': [2, 5], 'les-aventuriers-du-rail-europe': [2, 5], 'les-aventuriers-du-rail-scandinavie': [2, 3], citadelles: [2, 8], dominion: [2, 6] };
  for (const [id, bornes] of Object.entries(attendus)) {
    const module = moduleDuJeu({ id });
    assert.equal(module.id, id);
    assert.deepEqual(module.joueurs, bornes, id);
    const rappel = rappelDuJeu({ id });
    assert.equal(rappel.verifie, true, id);
    assert.ok(rappel.lignes.length >= 3, id);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `${id} : tiret long dans le rappel`);
    const { module: m, detail } = departDuJeu({ id }, 2);
    assert.equal(m.id, id);
    assert.deepEqual(m.optionsDe ? Object.keys(m.optionsDe(detail)) : [], optionsDuJeu({ id }).map((o) => o.id), id);
    assert.deepEqual(optionsDe({ module: id, detail }), m.optionsDe ? m.optionsDe(detail) : {});
  }
});

test('lot D : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_7W, TERRAINS_KINGDOMINO, PAPIER_AVENTURIERS, COULEURS_QUARTIERS, TYPES_CARTES_DOMINION, THEMES } = await import('../js/jeux/themes.js');
  // 7 Wonders : le pictogramme blanc de chaque ligne se détache de sa pastille, et la pastille du fond des cartouches
  for (const [ligne, couleur] of Object.entries(COULEURS_7W)) {
    assert.ok(contraste('#FFFFFF', couleur) >= 3, `7 Wonders, ${ligne}`);
  }
  assert.deepEqual(Object.keys(COULEURS_7W), LIGNES_7W.map((l) => l.id));
  // Kingdomino : chaque terrain se détache du plateau, et le château de son encre
  for (const t of TERRAINS_KD) assert.ok(contraste(TERRAINS_KINGDOMINO[t.code], THEMES.kingdomino.surface) >= 1.5, `Kingdomino, ${t.nom}`);
  assert.ok(contraste(TERRAINS_KINGDOMINO.chateau[1], TERRAINS_KINGDOMINO.chateau[0]) >= 7);
  // Aventuriers du Rail : encres sur le papier du billet
  const { papier, talon, encre, second, reussi, rate } = PAPIER_AVENTURIERS;
  for (const e of [encre, second, reussi, rate]) { assert.ok(contraste(e, papier) >= 4.5, e); assert.ok(contraste(e, talon) >= 4.5, e); }
  assert.ok(contraste('#FFFFFF', reussi) >= 4.5);
  // Citadelles : le coût (encre sombre) se lit dans sa pièce d'or ; les cinq types se détachent du fond
  assert.ok(contraste(COULEURS_QUARTIERS.encre, COULEURS_QUARTIERS.piece) >= 7);
  for (const t of TYPES_QUARTIERS) assert.ok(contraste(COULEURS_QUARTIERS[t.id], THEMES.citadelles.fond) >= 3, `Citadelles, ${t.nom}`);
  // Dominion : les liserés des types de cartes se détachent des tuiles
  for (const [type, couleur] of Object.entries(TYPES_CARTES_DOMINION)) assert.ok(contraste(couleur, THEMES.dominion.surface) >= 3, `Dominion, ${type}`);
});
