// Lot F de l'étape 7, les trois derniers écrans : Rummikub, Mille Bornes, Sushi Go! et Sushi Go Party!.
// Les cas viennent des règles vérifiées (voir le journal de bord), des réponses de Yanis du 12 décembre 2026
// et des maquettes du lot F (leurs exemples chiffrés sont rejoués ici).
import test from 'node:test';
import assert from 'node:assert/strict';
import { rummikub, sommeDe } from '../js/jeux/rummikub.js';
import { milleBornes } from '../js/jeux/mille-bornes.js';
import { sushiGo, sushiGoParty, casesDuMenu, menuRefuse, MENUS, MENU_CLASSIQUE, TUILES } from '../js/jeux/sushi-go.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDe, blocage } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partieDe = (module, n, donnes, reglage = {}) => ({ participants: table(n), detail: { ...module.depart(reglage), donnes } });
const NOMS = { p1: 'Camille', p2: 'Hugo', p3: 'Inès', p4: 'Yanis' };
const nom = (id) => NOMS[id] ?? id;

// --- Rummikub ---

test('Rummikub : l’exemple de la maquette (Yanis pose tout, 37, 16 et 8 points restent chez les autres)', () => {
  const manche = { gagnant: 'p4', tuiles: { p1: [11, 9, 13, 4], p2: [10, 6], p3: [8] } };
  const p = partieDe(rummikub, 4, [manche]);
  assert.equal(rummikub.manque(manche, p), null);
  const m = rummikub.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: -37, p2: -16, p3: -8, p4: 61 });
  assert.equal(m.titre, 'Yanis gagne la manche : +61');
  assert.equal(m.lignes[0], 'Camille −37, Hugo −16, Inès −8');
  assert.equal(m.court, 'Yanis pose tout');
  assert.deepEqual(rummikub.totaux(p), { p1: -37, p2: -16, p3: -8, p4: 61 });
});

test('Rummikub : un joker vaut 30 ; les tuiles du gagnant ne comptent pas', () => {
  assert.equal(sommeDe([13, 'J', 1]), 44);
  const manche = { gagnant: 'p1', tuiles: { p1: [5, 5], p2: ['J'], p3: [1] } };
  assert.deepEqual(rummikub.marque(manche, partieDe(rummikub, 3, [])).points, { p1: 31, p2: -30, p3: -1 });
});

test('Rummikub : pioche vide, le plus petit total gagne et les autres marquent leur écart', () => {
  const p = partieDe(rummikub, 3, []);
  const manche = { gagnant: 'personne', tuiles: { p1: [5], p2: [12], p3: [13, 7] } };
  const m = rummikub.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 22, p2: -7, p3: -15 });
  assert.equal(m.court, 'Pioche vide, Camille');
  const egalite = { gagnant: 'personne', tuiles: { p1: [5], p2: [2, 3], p3: [13, 7] } };
  assert.deepEqual(rummikub.marque(egalite, p).points, { p1: 7, p2: 7, p3: -15 }, 'deux gagnants se partagent la somme');
});

test('Rummikub : ce qui manque à une manche, les tuiles du jeu', () => {
  const p = partieDe(rummikub, 3, []);
  assert.equal(rummikub.vide(rummikub.nouvelleDonne()), true);
  assert.match(rummikub.manque({ gagnant: null, tuiles: { p1: [3] } }, p), /Personne/);
  assert.match(rummikub.manque({ gagnant: 'p1', tuiles: { p2: [3] } }, p, nom), /chez Inès/);
  assert.match(rummikub.manque({ gagnant: 'personne', tuiles: { p1: [3], p2: [4] } }, p, nom), /chez Inès/);
  assert.match(rummikub.manque({ gagnant: 'p1', tuiles: { p2: ['J', 'J'], p3: ['J'] } }, p), /jokers/);
  assert.match(rummikub.manque({ gagnant: 'p1', tuiles: { p2: [7, 7, 7, 7, 7], p3: [7, 7, 7, 7] } }, p), /tuiles 7/);
  assert.match(rummikub.manque({ gagnant: 'p1', tuiles: { p2: [14], p3: [1] } }, p), /1 à 13/);
  const pleine = { gagnant: 'p1', tuiles: { p2: [7, 7, 7, 7], p3: [7, 7, 7, 7, 'J', 'J'] } };
  assert.equal(rummikub.manque(pleine, p), null);
  assert.equal(rummikub.place(pleine, 7), false);
  assert.equal(rummikub.place(pleine, 'J'), false);
  assert.equal(rummikub.place(pleine, 8), true);
});

test('Rummikub : pas de fin fixée, le plus haut total gagne', () => {
  const p = partieDe(rummikub, 2, [{ gagnant: 'p1', tuiles: { p2: [9] } }, { gagnant: 'p2', tuiles: { p1: [4] } }, rummikub.nouvelleDonne()]);
  assert.equal(rummikub.jouees(p).length, 2);
  assert.equal(rummikub.finie(p), false);
  const r = rummikub.resultat(p);
  assert.deepEqual(r.scores, { p1: 5, p2: -5 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.match(blocage({ module: 'rummikub', participants: table(2), detail: rummikub.depart() }), /Aucune manche/);
});

// --- Mille Bornes ---

const camp = (bornes, suite = {}) => ({ bornes, bottes: {}, primes: {}, ...suite });

test('Mille Bornes : l’exemple de la maquette (1000 bornes, un coup-fourré, une botte, voyage terminé)', () => {
  const manche = { camps: {
    p1: camp(475), p2: camp(800, { bottes: { citerne: 'posee' } }),
    p3: camp(1000, { bottes: { as: 'coup', increvable: 'posee' }, primes: { voyage: true } }),
  } };
  const p = partieDe(milleBornes, 3, [manche]);
  assert.equal(milleBornes.manque(manche, p), null);
  const m = milleBornes.marque(manche, p, nom);
  assert.deepEqual(m.points, { p1: 475, p2: 900, p3: 1900 });
  assert.deepEqual(m.comptes.p3.parts, [[1000, 'de bornes'], [500, 'de bottes'], [400, 'de voyage terminé']]);
  assert.equal(m.court, 'Voyage terminé par Inès');
  assert.equal(milleBornes.porteur(manche, 'citerne'), 'p2');
  assert.equal(milleBornes.porteur(manche, 'prioritaire'), null);
});

test('Mille Bornes : toutes les primes du barème classique', () => {
  const p = partieDe(milleBornes, 2, []);
  const total = (c) => milleBornes.marque({ camps: { p1: c, p2: camp(0) } }, p).points.p1;
  assert.equal(total(camp(1000, { primes: { voyage: true, allonge: true, sans200: true, capot: true, couronnement: true } })), 1000 + 400 + 200 + 300 + 500 + 300);
  assert.equal(total(camp(0, { bottes: { as: 'posee', increvable: 'posee', citerne: 'posee', prioritaire: 'posee' } })), 400 + 300, 'les quatre bottes : 300 de plus');
  assert.equal(total(camp(0, { bottes: { as: 'coup', increvable: 'coup', citerne: 'coup', prioritaire: 'coup' } })), 1600 + 300);
  assert.equal(total(camp(700, { primes: { voyage: true } })), 1100, 'voyage court de 700 bornes');
  assert.equal(total(camp(650, { primes: { allonge: true } })), 850, 'l’allonge va aussi aux adversaires de celui qui l’a demandée');
  assert.equal(total(camp(200, { bottes: { as: 'non' } })), 200);
});

test('Mille Bornes : ce qu’une manche refuse', () => {
  const p = partieDe(milleBornes, 2, []);
  const refus = (c1, c2 = camp(0)) => milleBornes.manque({ camps: { p1: c1, p2: c2 } }, p, nom);
  assert.equal(milleBornes.vide(milleBornes.nouvelleDonne()), true);
  assert.equal(milleBornes.vide({ camps: { p1: camp(0), p2: camp(0) } }), true);
  assert.equal(refus(camp(475)), null, 'une manche sans voyage terminé est permise : la pioche s’est épuisée');
  assert.match(milleBornes.manque({ camps: {} }, p), /au moins un camp/, 'une manche où personne n’a rien ne se valide pas');
  assert.match(refus(camp(0)), /au moins un camp/);
  assert.match(refus(camp(1025)), /0 à 1000/);
  assert.match(refus(camp(30)), /25 en 25/);
  assert.match(refus(camp(900, { primes: { voyage: true } })), /1000 bornes/);
  assert.match(refus(camp(1000, { primes: { capot: true } })), /Voyage terminé/);
  assert.match(refus(camp(1000, { primes: { voyage: true } }), camp(1000, { primes: { voyage: true } })), /Un seul camp/);
  assert.match(refus(camp(100, { bottes: { as: 'posee' } }), camp(0, { bottes: { as: 'coup' } })), /As du volant/);
  assert.match(refus(camp(1000, { primes: { voyage: true, capot: true } }), camp(25)), /Capot : Hugo a posé des bornes/);
  assert.equal(refus(camp(1000, { primes: { voyage: true, capot: true } }), camp(0, { bottes: { citerne: 'posee' } })), null, 'un capot laisse ses bottes à l’adversaire');
});

test('Mille Bornes : partie en 5000 points, de 2 à 4 camps', () => {
  const grosse = { camps: { p1: camp(1000, { bottes: { as: 'coup', increvable: 'coup', citerne: 'coup', prioritaire: 'coup' }, primes: { voyage: true, sans200: true, capot: true } }), p2: camp(0) } };
  const p = partieDe(milleBornes, 2, [grosse]);
  assert.equal(milleBornes.totaux(p).p1, 1000 + 1900 + 400 + 300 + 500);
  assert.equal(milleBornes.finie(p), false);
  const fin = partieDe(milleBornes, 2, [grosse, grosse]);
  assert.equal(milleBornes.finie(fin), true);
  assert.deepEqual(milleBornes.resultat(fin).vainqueurs, ['p1']);
  const jeu = { id: 'mille-bornes', nom: 'Mille Bornes' };
  assert.equal(refusTablee(jeu, table(2)), null);
  assert.equal(refusTablee(jeu, table(4)), null);
  assert.match(refusTablee(jeu, table(5)), /Par équipes/);
  assert.equal(refusTablee(jeu, [{ joueurs: ['a', 'b'] }, { joueurs: ['c', 'd'] }, { joueurs: ['e', 'f'] }]), null, 'six joueurs en trois camps');
  assert.ok(refusTablee(jeu, table(1)));
});

test('Mille Bornes : le capot se compte par adversaire resté sans borne', () => {
  const p = partieDe(milleBornes, 3, []);
  const arrive = camp(1000, { primes: { voyage: true, capot: true } });
  const points = (c2, c3) => milleBornes.marque({ camps: { p1: arrive, p2: c2, p3: c3 } }, p).points.p1;
  assert.equal(points(camp(0), camp(200)), 1000 + 400 + 500, 'un seul adversaire sans borne');
  assert.equal(points(camp(0), camp(0)), 1000 + 400 + 1000, 'deux adversaires sans borne : deux capots');
  assert.equal(milleBornes.manque({ camps: { p1: arrive, p2: camp(0), p3: camp(200) } }, p), null);
  assert.match(milleBornes.manque({ camps: { p1: arrive, p2: camp(25), p3: camp(200) } }, p, nom), /Capot : Hugo a posé des bornes/);
  assert.deepEqual(milleBornes.compte({ camps: { p1: arrive } }, 'p1', ['p1', 'p2', 'p3']).parts.at(-1), [1000, 'de capot, deux adversaires']);
});

// --- Sushi Go! ---

const sushi = (n, donnes) => partieDe(sushiGo, n, donnes);

test('Sushi Go! : l’exemple de la maquette (27 points pour Yanis à la manche 2)', () => {
  const manche = { cartes: {
    p1: { maki: 3, tempura: 1, gyoza: 1 }, p2: { maki: 2, sashimi: 3 }, p3: { maki: 4, saumon: 2 },
    p4: { maki: 5, tempura: 2, sashimi: 2, gyoza: 3, omelette: 1, calamar: 1, saumon3: 1, flan: 2 },
  } };
  const p = sushi(4, [manche]);
  assert.equal(sushiGo.manque(manche, p), null);
  const c = sushiGo.comptes(manche, p);
  assert.equal(c.p4.total, 27);
  assert.deepEqual(c.p4.parts.map(([libelle, v]) => [libelle, v]), [['sushis', 10], ['makis', 6], ['tempura', 5], ['sashimis', 0], ['gyoza', 6]]);
  assert.equal(c.p3.total, 3 + 4, 'deuxième aux makis : 3 points');
  assert.equal(c.p2.total, 10);
  assert.equal(c.p1.total, 1);
});

test('Sushi Go! : aux makis, les ex æquo se partagent les points', () => {
  const makis = (...icones) => {
    const manche = { cartes: Object.fromEntries(icones.map((v, i) => [`p${i + 1}`, { maki: v }])) };
    return Object.values(sushiGo.marque(manche, sushi(icones.length, [])).points);
  };
  assert.deepEqual(makis(5, 3, 1), [6, 3, 0]);
  assert.deepEqual(makis(5, 5, 3), [3, 3, 0], 'égalité en tête : 3 chacun, pas de deuxième place');
  assert.deepEqual(makis(5, 3, 3), [6, 1, 1], 'égalité à la deuxième place : 3 points partagés, le reste est perdu');
  assert.deepEqual(makis(4, 4, 4, 1), [2, 2, 2, 0]);
  assert.deepEqual(makis(3, 0, 0), [6, 0, 0], 'sans maki, pas de deuxième place');
});

test('Sushi Go! : barèmes des cartes', () => {
  const total = (cartes) => sushiGo.comptes({ cartes: { p1: cartes, p2: {} } }, sushi(2, [])).p1.total;
  assert.deepEqual([1, 2, 3, 4].map((n) => total({ tempura: n })), [0, 5, 5, 10]);
  assert.deepEqual([2, 3, 6].map((n) => total({ sashimi: n })), [0, 10, 20]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => total({ gyoza: n })), [1, 3, 6, 10, 15, 15]);
  assert.equal(total({ omelette: 1, saumon: 1, calamar: 1 }), 6);
  assert.equal(total({ omelette3: 1, saumon3: 1, calamar3: 1 }), 18);
});

test('Sushi Go! : les flans se comptent à la fin, le plus 6 et le moins -6, partagés', () => {
  const flans = (...parJoueur) => {
    const p = sushi(parJoueur.length, [{ cartes: Object.fromEntries(parJoueur.map((v, i) => [`p${i + 1}`, { tempura: 2, flan: v }])) }]);
    return Object.values(sushiGo.final(p));
  };
  assert.deepEqual(flans(3, 1, 0), [6, 0, -6]);
  assert.deepEqual(flans(2, 2, 0, 0), [3, 3, -3, -3]);
  assert.deepEqual(flans(1, 1, 1), [0, 0, 0], 'tout le monde à égalité : personne ne marque');
  assert.deepEqual(flans(2, 0), [6, 0], 'à deux joueurs, pas de malus');
  assert.deepEqual(flans(4, 1, 1, 1), [6, -2, -2, -2]);
});

test('Sushi Go! : trois manches, desserts ajoutés à la fin, départage aux flans', () => {
  const manche = (flanP1) => ({ cartes: { p1: { tempura: 2, flan: flanP1 }, p2: { gyoza: 2 }, p3: { sashimi: 3 } } });
  const deux = sushi(3, [manche(1), manche(0), sushiGo.nouvelleDonne()]);
  assert.equal(sushiGo.finie(deux), false);
  const trois = sushi(3, [manche(1), manche(0), manche(1)]);
  assert.equal(sushiGo.finie(trois), true);
  assert.deepEqual(sushiGo.totaux(trois), { p1: 15, p2: 9, p3: 30 });
  const r = sushiGo.resultat(trois);
  assert.deepEqual(r.scores, { p1: 21, p2: 6, p3: 27 }, 'p1 a le plus de flans : +6 ; p2 et p3 n’en ont pas : -3 chacun');
  assert.deepEqual(r.vainqueurs, ['p3']);
  const egalite = sushi(2, [{ cartes: { p1: { tempura: 2, omelette: 1 }, p2: { gyoza: 3, flan: 0 } } }]);
  assert.deepEqual(sushiGo.resultat(egalite).scores, { p1: 6, p2: 6 });
  assert.equal(sushiGo.resultat(egalite).vainqueurs.length, 2);
  const departage = sushi(3, [{ cartes: { p1: { gyoza: 5, flan: 2 }, p2: { sashimi: 3, calamar3: 1, saumon: 1, flan: 3 }, p3: { tempura: 2, flan: 2 } } }]);
  assert.deepEqual(sushiGo.resultat(departage).scores, { p1: 12, p2: 27, p3: 2 });
  assert.match(sushiGo.manque({ cartes: { p1: { tempura: 2 }, p2: {} } }, sushi(2, []), nom), /cartes de Hugo/);
  assert.match(sushiGo.manque({ cartes: { p1: { tempura: 13 }, p2: { gyoza: 1 } } }, sushi(2, []), nom), /12 au plus/);
  assert.deepEqual(sushiGo.depart().menu, MENU_CLASSIQUE);
  assert.equal(sushiGo.libelleFinal, 'Flans, comptés à la fin');
  assert.equal(sushiGoParty.libelleFinal, 'Desserts, comptés à la fin');
  assert.deepEqual(sushiGo.cases(sushiGo.depart()).map((c) => c.cle), ['omelette', 'saumon', 'calamar', 'omelette3', 'saumon3', 'calamar3', 'maki', 'tempura', 'sashimi', 'gyoza', 'flan']);
});

// --- Sushi Go Party! ---

const party = (n, donnes, menu) => ({ participants: table(n), detail: { menu, menuFixe: true, donnes } });

test('Sushi Go Party! : l’exemple de la maquette (30 points pour Yanis)', () => {
  const menu = ['california', 'onigiri', 'edamame', 'anguille', 'the', 'soja', 'fruits'];
  const manche = { cartes: {
    p1: { saumon: 1, edamame: 1, couleurs: 3 }, p2: { calamar: 1, edamame: 2, couleurs: 4 }, p3: { omelette: 2, couleurs: 2 },
    p4: { saumon: 2, calamar: 1, california: 5, rond: 1, triangle: 1, rectangle: 1, edamame: 2, anguille: 1, the: 1, serie: 4, soja: 1, couleurs: 5, pasteque: 2, orange: 3 },
  } };
  const p = party(4, [manche], menu);
  assert.equal(sushiGoParty.manque(manche, p), null);
  const c = sushiGoParty.comptes(manche, p);
  assert.equal(c.p4.total, 30);
  assert.deepEqual(c.p4.parts.map(([libelle, v]) => [libelle, v]), [['sushis', 7], ['california', 5], ['anguille', -3], ['onigiri', 9], ['edamame', 4], ['thé', 4], ['sauce soja', 4]]);
  assert.equal(c.p1.total, 2 + 2, 'un edamame, deux adversaires en ont');
  assert.deepEqual(sushiGoParty.final(p), { p1: -6, p2: -6, p3: -6, p4: 1 - 2 + 3 }, 'fruits : aucun -2, deux 1, trois 3');
});

test('Sushi Go Party! : les ex æquo marquent tous les points entiers', () => {
  const makis = (...icones) => {
    const manche = { cartes: Object.fromEntries(icones.map((v, i) => [`p${i + 1}`, { maki: v }])) };
    return Object.values(sushiGoParty.marque(manche, party(icones.length, [], ['maki', 'tempura', 'sashimi', 'gyoza', 'baguettes', 'wasabi', 'flan'])).points);
  };
  assert.deepEqual(makis(5, 5, 3), [6, 6, 3], 'deux premiers à 6, le suivant est deuxième');
  assert.deepEqual(makis(5, 3, 3, 0), [6, 3, 3, 0]);
  assert.deepEqual(makis(6, 5, 4, 3, 2, 1), [6, 4, 2, 0, 0, 0], 'à six joueurs : 6, 4 et 2');
  const temakis = (...parJoueur) => {
    const manche = { cartes: Object.fromEntries(parJoueur.map((v, i) => [`p${i + 1}`, { temaki: v, tempura: 2 }])) };
    return Object.values(sushiGoParty.marque(manche, party(parJoueur.length, [], ['temaki', 'tempura', 'gyoza', 'tofu', 'wasabi', 'menu', 'glace'])).points).map((v) => v - 5);
  };
  assert.deepEqual(temakis(3, 1, 0), [4, 0, -4]);
  assert.deepEqual(temakis(2, 2, 0, 0), [4, 4, -4, -4]);
  assert.deepEqual(temakis(2, 0), [4, 0], 'à deux, pas de malus');
  assert.deepEqual(temakis(0, 0), [0, 0], 'personne n’en a : personne ne marque');
  assert.deepEqual(temakis(1, 1, 1), [0, 0, 0]);
  const flans = party(3, [{ cartes: { p1: { flan: 2 }, p2: { flan: 2 }, p3: { flan: 0 } } }], ['temaki', 'anguille', 'tofu', 'miso', 'cuillere', 'soja', 'flan']);
  assert.deepEqual(sushiGoParty.final(flans), { p1: 6, p2: 6, p3: -6 });
});

test('Sushi Go Party! : barèmes des hors-d’œuvre, des suppléments et des desserts', () => {
  const menu = ['temaki', 'anguille', 'tofu', 'onigiri', 'emporter', 'the', 'glace'];
  const total = (cartes, autres = {}) => sushiGoParty.comptes({ cartes: { p1: cartes, p2: autres, p3: autres } }, party(3, [], menu)).p1.total;
  assert.deepEqual([1, 2, 3].map((n) => total({ anguille: n })), [-3, 7, 7]);
  assert.deepEqual([1, 2, 3].map((n) => total({ tofu: n })), [2, 6, 0]);
  assert.equal(total({ rond: 2, triangle: 2, carre: 1 }), 9 + 4, 'un lot de trois formes, puis un lot de deux');
  assert.equal(total({ rond: 1, triangle: 1, carre: 1, rectangle: 1 }), 16);
  assert.equal(total({ rond: 2 }), 2);
  assert.equal(total({ emporter: 3 }), 6);
  assert.equal(total({ the: 2, serie: 5 }), 10);
  const p = party(3, [{ cartes: { p1: { glace: 4 }, p2: { glace: 3 }, p3: { glace: 9 } } }], menu);
  assert.deepEqual(sushiGoParty.final(p), { p1: 12, p2: 0, p3: 24 });
  const miso = sushiGoParty.comptes({ cartes: { p1: { miso: 2 }, p2: {} } }, party(2, [], ['california', 'onigiri', 'tofu', 'miso', 'menu', 'commande', 'fruits']));
  assert.equal(miso.p1.total, 6);
  const edamame = (n) => sushiGoParty.comptes({ cartes: Object.fromEntries(table(n).map((j) => [j.id, { edamame: 1 }])) }, party(n, [], MENUS[4].tuiles)).p1.total;
  assert.deepEqual([3, 5, 8].map(edamame), [2, 4, 4], '4 points au plus par carte');
  const soja = sushiGoParty.comptes({ cartes: { p1: { soja: 2, couleurs: 4 }, p2: { soja: 1, couleurs: 4 }, p3: { soja: 1, couleurs: 2 } } }, party(3, [], MENUS[5].tuiles));
  assert.deepEqual([soja.p1.total, soja.p2.total, soja.p3.total], [8, 4, 0]);
});

test('Sushi Go Party! : le menu (huit menus de la règle, tuiles interdites selon la tablée)', () => {
  assert.equal(MENUS.length, 8);
  for (const menu of MENUS) {
    assert.equal(menu.tuiles.length, 7, menu.nom);
    assert.ok(menu.tuiles.every((t) => TUILES[t]), menu.nom);
    assert.equal(menuRefuse(menu.tuiles, 4), null, menu.nom);
  }
  assert.match(menuRefuse(['maki', 'tempura', 'sashimi', 'wasabi', 'the', 'glace'], 4), /Hors-d’œuvre/);
  assert.match(menuRefuse(['maki', 'temaki', 'tempura', 'sashimi', 'miso', 'wasabi', 'the', 'glace'], 4), /Maki/);
  assert.match(menuRefuse(MENUS[3].tuiles, 2), /Cuillère/);
  assert.match(menuRefuse(MENUS[4].tuiles, 2), /Edamame/);
  assert.match(menuRefuse(MENUS[2].tuiles, 7), /Menu/);
  assert.equal(menuRefuse(MENUS[7].tuiles, 2), null);
  assert.deepEqual(casesDuMenu(MENUS[3].tuiles).map((c) => c.cle), ['omelette', 'saumon', 'calamar', 'temaki', 'sashimi', 'tofu', 'rond', 'triangle', 'carre', 'rectangle', 'emporter', 'pasteque', 'ananas', 'orange']);
  assert.deepEqual(casesDuMenu([...MENUS[3].tuiles].reverse()), casesDuMenu(MENUS[3].tuiles), 'l’ordre des cases ne dépend pas de l’ordre où le menu a été composé');
  assert.deepEqual(sushiGoParty.menu({ menu: ['fruits', 'the', 'soja', 'edamame', 'onigiri', 'anguille', 'california'] }), ['california', 'anguille', 'onigiri', 'edamame', 'soja', 'the', 'fruits']);
  assert.ok(casesDuMenu(MENUS[5].tuiles).some((c) => c.cle === 'couleurs'));
});

test('Sushi Go Party! : menu à confirmer, repris de la dernière partie ; saisies à compléter', () => {
  const jeu = { id: 'sushi-go-party', nom: 'Sushi Go Party!' };
  const neuf = departDuJeu(jeu, 4).detail;
  assert.deepEqual([neuf.menu, neuf.menuFixe], [[], false]);
  const repris = departDuJeu(jeu, 4, optionsDe({ module: 'sushi-go-party', detail: { menu: MENUS[3].tuiles, menuFixe: true, donnes: [] } })).detail;
  assert.deepEqual([[...repris.menu].sort(), repris.menuFixe], [[...MENUS[3].tuiles].sort(), false], 'le menu est proposé, pas imposé');
  const p = { participants: table(2), detail: { ...neuf, donnes: [] } };
  assert.match(sushiGoParty.manque({ cartes: { p1: { saumon: 1 }, p2: { saumon: 1 } } }, p), /menu/);
  const menu = ['california', 'onigiri', 'tofu', 'miso', 'the', 'soja', 'fruits'];
  assert.match(sushiGoParty.manque({ cartes: { p1: { the: 2, serie: 1 }, p2: { saumon: 1 } } }, party(2, [], menu), nom), /Thé/);
  assert.match(sushiGoParty.manque({ cartes: { p1: { soja: 1, couleurs: 3 }, p2: { saumon: 1 } } }, party(2, [], menu)), /couleurs de chaque joueur/);
  assert.equal(sushiGoParty.manque({ cartes: { p1: { soja: 1, couleurs: 3 }, p2: { saumon: 1, couleurs: 1 } } }, party(2, [], menu)), null);
  assert.deepEqual(sushiGoParty.departage(party(2, [{ cartes: { p1: { pasteque: 2, orange: 1 }, p2: {} } }], menu)), { p1: 3, p2: 0 });
});

test('Sushi Go Party! : une carte hors du menu ne compte pas (menu changé après une saisie)', () => {
  const menu = ['temaki', 'gyoza', 'tofu', 'miso', 'the', 'soja', 'glace'];
  const manche = { cartes: { p1: { tempura: 2, maki: 5, flan: 3, gyoza: 2, omelette3: 1 }, p2: { gyoza: 1, sashimi: 3 } } };
  const p = party(2, [manche], menu);
  const c = sushiGoParty.comptes(manche, p);
  assert.deepEqual([c.p1.total, c.p2.total], [3, 1]);
  assert.deepEqual(sushiGoParty.final(p), { p1: 0, p2: 0 });
  assert.deepEqual(sushiGoParty.departage(p), { p1: 0, p2: 0 });
  assert.match(sushiGoParty.manque({ cartes: { p1: { tempura: 2 }, p2: { gyoza: 1 } } }, p, nom), /cartes de Camille/);
});

test('« de » devant un prénom : élision devant une voyelle, pas devant un H ni un Y suivi d’une voyelle', async () => {
  const { de } = await import('../js/jeux/donnes.js');
  assert.deepEqual(['Inès', 'Hugo', 'Yanis', 'Yves', 'Élise', 'Youssef', 'Camille'].map(de), ['d’Inès', 'de Hugo', 'de Yanis', 'd’Yves', 'd’Élise', 'de Youssef', 'de Camille']);
});

// --- Branchement ---

test('lot F : les quatre fiches ont leur module, leurs bornes et leur rappel', () => {
  for (const [id, nomJeu, mini, maxi] of [['rummikub', 'Rummikub', 2, 4], ['mille-bornes', 'Mille Bornes', 2, 4], ['sushi-go', 'Sushi Go!', 2, 5], ['sushi-go-party', 'Sushi Go Party!', 2, 8]]) {
    const jeu = { id, nom: nomJeu };
    assert.equal(moduleDuJeu(jeu).id, id);
    assert.equal(refusTablee(jeu, table(mini)), null, id);
    assert.equal(refusTablee(jeu, table(maxi)), null, id);
    assert.ok(refusTablee(jeu, table(maxi + 1)), id);
    const rappel = rappelDuJeu(jeu);
    assert.equal(rappel.verifie, true);
    assert.ok(rappel.lignes.length >= 4, id);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `${id} : tiret long dans le rappel`);
  }
});

test('lot F : les textes de la marque n’emploient pas de tiret long', () => {
  const marques = [
    rummikub.marque({ gagnant: 'personne', tuiles: { p1: [5], p2: [12] } }, partieDe(rummikub, 2, []), nom),
    milleBornes.marque({ camps: { p1: camp(1000, { bottes: { as: 'coup' }, primes: { voyage: true, sans200: true } }), p2: camp(0) } }, partieDe(milleBornes, 2, []), nom),
    sushiGo.marque({ cartes: { p1: { maki: 2, tempura: 1 }, p2: { gyoza: 1 } } }, sushi(2, []), nom),
  ];
  for (const m of marques) for (const t of [m.titre, m.court, ...m.lignes]) { assert.equal(typeof t, 'string'); assert.ok(t.length > 0); assert.ok(!/[\u2014\u2013]/.test(t), t); }
  assert.equal(marques[1].lignes[0], 'Camille : 1000 de bornes + 400 de bottes + 400 de voyage terminé + 300 sans les 200');
});

test('lot F : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { THEMES, COULEURS_MILLE_BORNES, COULEURS_RUMMIKUB, COULEURS_SUSHI } = await import('../js/jeux/themes.js');
  for (const id of ['mille-bornes', 'rummikub', 'sushi-go', 'sushi-go-party']) {
    const t = THEMES[id];
    assert.ok(t, id);
    assert.ok(contraste(t.texte, t.fond) >= 7, `${id} : texte`);
    assert.ok(contraste(t.second, t.fond) >= 4.5, `${id} : second`);
    assert.ok(contraste(t.second, t.surface) >= 4.5, `${id} : second sur surface`);
    assert.ok(contraste(t.surPlein, t.plein) >= 4.5, `${id} : bouton plein`);
    assert.ok(contraste(t.or, t.surface) >= 4.5, `${id} : accent sur surface`);
  }
  for (const c of COULEURS_MILLE_BORNES.chiffres) assert.ok(contraste(c, COULEURS_MILLE_BORNES.carte) >= 4.5, `Mille Bornes : ${c}`);
  for (const c of COULEURS_RUMMIKUB.chiffres) assert.ok(contraste(c, COULEURS_RUMMIKUB.tuile) >= 4.5, `Rummikub : ${c}`);
  assert.ok(contraste(COULEURS_RUMMIKUB.encreBois, COULEURS_RUMMIKUB.bois) >= 4.5);
  assert.equal(Object.keys(COULEURS_SUSHI.familles).length, 5);
});
