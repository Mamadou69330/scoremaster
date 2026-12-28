// Extension du catalogue (étapes 10 et 11) : les recettes des fiches, avec les exemples tirés des règles lues.
// Les fiches viennent de atelier/extension/fiches.py, versées au catalogue par integrer.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pointsLigne } from '../js/gabarits/recette.js';
import { controleFiche, sommeLignes } from '../js/gabarits/regle.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const ligne = (id, l) => fiche(id).lignes.find((x) => x.id === l) ?? assert.fail(`${id} : ligne absente ${l}`);
const pts = (id, l, valeurs, qui = 'a') => pointsLigne(ligne(id, l), { [l]: valeurs }, qui, Object.keys(valeurs));

test('extension : toute fiche à recette passe le contrôle des fiches', () => {
  const calculees = catalogue.filter((j) => (j.lignes ?? []).some((l) => l.calcul));
  assert.ok(calculees.length >= 10);
  for (const j of calculees) assert.deepEqual(controleFiche(j), [], j.id);
});

test('Age of Innovation : zones à 18, 12, 6 et sciences à 8, 4, 2, égalités partagées, rien au niveau 0', () => {
  assert.equal(pts('age-of-innovation', 'zone', { a: 10, b: 10, c: 5 }), 15);
  assert.equal(pts('age-of-innovation', 'zone', { a: 10, b: 10, c: 5 }, 'c'), 6);
  assert.equal(pts('age-of-innovation', 'banque', { a: 0, b: 3, c: 1 }, 'a'), 0);
  assert.equal(pts('age-of-innovation', 'banque', { a: 0, b: 3, c: 1 }, 'c'), 4);
  assert.equal(pts('age-of-innovation', 'pieces', { a: 23 }), 4);
});

test('Praga Caput Regni : murailles à 4 pour 3, 10 pour 4 ou 5, 18 pour 6 et plus', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 9].map((n) => pts('praga-caput-regni', 'murailles', { a: n })), [0, 4, 10, 10, 18, 18]);
});

test('Great Western Trail : Nouvelle-Zélande et Argentine, argent par 5, ouvriers à 4, primes fixes', () => {
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'livres', { a: 27 }), 5);
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'ouvriers', { a: 3 }), 12);
  assert.equal(pts('great-western-trail-nouvelle-zelande', 'main', { a: 1 }), 3);
  assert.equal(pts('great-western-trail-argentine', 'fermiers', { a: 4 }), 8);
  assert.equal(pts('great-western-trail-argentine', 'rates', { a: 5 }), -5);
});

test('pénalités et primes : Galactic Cruise, Andromeda’s Edge, Wonderland’s War, Clank! Legacy', () => {
  assert.equal(pts('galactic-cruise', 'jamais', { a: 2 }), -10);
  assert.equal(pts('galactic-cruise', 'fournitures', { a: 8 }), 2);
  assert.equal(pts('andromeda-s-edge', 'dev3', { a: 2 }), 20);
  assert.equal(pts('andromeda-s-edge', 'endommages', { a: 3 }), -6);
  assert.equal(pts('wonderland-s-war', 'quetes', { a: 2 }), 6);
  assert.equal(pts('clank-legacy', 'chope', { a: 1 }), 20);
});

// Séance 30 : écart au plus bas, facteur et produit, demi-points.
const somme = (id, valeurs, qui) => {
  const ids = [...new Set(Object.values(valeurs).flatMap((v) => Object.keys(v)))];
  return fiche(id).lignes.reduce((s, l) => s + (pointsLigne(l, valeurs, qui, ids, fiche(id).lignes) ?? 0), 0);
};

test('Glen More II : avance sur le joueur qui a le moins, 1, 2, 3, 5, 8 ; 3 de moins par tuile en trop', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 7].map((n) => pts('glen-more-ii', 'whisky', { a: n, b: 0 })), [1, 2, 3, 5, 8, 8]);
  assert.equal(pts('glen-more-ii', 'whisky', { a: 1, b: 4 }, 'a'), 0);
  assert.equal(pts('glen-more-ii', 'tuiles', { a: 15, b: 12, c: 13 }), -9);
});

test('Le Bien & le Malt : exemple de la règle, case 9 × valeur 4 = 36, puis les tonneaux', () => {
  assert.equal(somme('le-bien-et-le-malt', { valeur: { a: 4 }, production: { a: 9 }, grands: { a: 2 }, petits: { a: 1 } }, 'a'), 46);
});

test('Navegador : chaque colonne multipliée par sa valeur, 1 point par 200 cruzados', () => {
  const v = { ouvriers: { a: 3 }, cruzados: { a: 450 }, 'v-colonies': { a: 4 }, colonies: { a: 3 }, 'v-eglises': { a: 5 }, eglises: { a: 2 } };
  assert.equal(somme('navegador', v, 'a'), 3 + 2 + 12 + 10);
});

test('Expeditions : jetons de gloire à 5, 6, 8 ou 10 selon les quêtes résolues, corruption à 2', () => {
  const v = (q) => ({ pieces: { a: 40 }, quetes: { a: q }, gloire: { a: 3 }, corruption: { a: 2 } });
  assert.deepEqual([0, 1, 2, 3, 5].map((q) => somme('expeditions', v(q), 'a')), [51, 54, 60, 66, 66]);
});

test('Pirates de Maracaibo : trésors à 2, 3, 4 ou 5 selon les marqueurs de l’île', () => {
  assert.deepEqual([0, 2, 3, 6, 7, 9].map((m) => somme('pirates-de-maracaibo', { marqueurs: { a: m }, tresors: { a: 2 } }, 'a')), [4, 4, 6, 8, 10, 10]);
});

test('demi-points : Clash of Cultures et Sidereal Confluence', () => {
  assert.equal(somme('clash-of-cultures', { pieces: { a: 12 }, avancees: { a: 15 }, objectifs: { a: 2 } }, 'a'), 23.5);
  assert.equal(somme('sidereal-confluence', { points: { a: 30 }, octogones: { a: 1 }, grands: { a: 5 }, petits: { a: 7 } }, 'a'), 32.5);
});

test('barèmes : Bitoku (types de Bitoku), La Guilde (vases), Voyageurs du Tigre du Sud (guildes sans égalité)', () => {
  assert.deepEqual([1, 3, 5, 7, 9].map((n) => pts('bitoku', 'types', { a: n })), [1, 4, 11, 22, 22]);
  assert.deepEqual([1, 4, 6].map((n) => pts('la-guilde-des-expeditions-marchandes', 'vases', { a: n })), [1, 16, 24]);
  assert.equal(pts('voyageurs-du-tigre-du-sud', 'noire', { a: 5, b: 5, c: 2 }), 0);
  assert.equal(pts('voyageurs-du-tigre-du-sud', 'noire', { a: 6, b: 5 }), 3);
});

test('Marco Polo II : contrats à 8 et 4, égalité en tête au plein ; Le Dilemme du Roi : pouvoir à 2 et 1 partagés', () => {
  assert.equal(pts('marco-polo-ii', 'contrats', { a: 5, b: 5, c: 2 }), 8);
  assert.equal(pts('marco-polo-ii', 'contrats', { a: 5, b: 3, c: 2 }, 'b'), 4);
  assert.equal(pts('le-dilemme-du-roi', 'pouvoir', { a: 4, b: 4, c: 1 }), 1);
});

test('fusions : la recherche trouve les titres des autres éditions', () => {
  for (const [id, titre] of [['kanban-ev', 'Driver'], ['glen-more-ii', 'Glen More'], ['vinhos', 'Vinhos'],
    ['age-of-empires-iii', 'Empires'], ['combat-commander', 'Pacific'], ['nippon-zaibatsu', 'Nippon'], ['clash-of-cultures', 'Clash']]) {
    assert.match([fiche(id).nom, fiche(id).alias ?? ''].join(' '), new RegExp(titre), id);
  }
});

// Séance 31 : lot 2 (lignes 98 à 186).
test('Akropolis : niveaux des quartiers × étoiles des places, rien sans place', () => {
  assert.equal(somme('akropolis', { 'e-habitations': { a: 3 }, habitations: { a: 7 }, 'e-temples': { a: 0 }, temples: { a: 4 }, pierres: { a: 2 } }, 'a'), 23);
});

test('London : pauvreté comptée au-dessus du joueur qui en a le moins, puis le tableau', () => {
  const pauvrete = (a) => pts('london', 'pauvrete', { a, b: 2 });
  assert.deepEqual([2, 3, 4, 5, 6, 7, 12, 15].map(pauvrete), [0, -1, -1, -2, -3, -5, -15, -24]);
  assert.equal(pts('london', 'argent', { a: 20 }), 6);
  assert.equal(pts('london', 'prets', { a: 2 }), -14);
});

test('Tekhenu : statues 1, 3, 6, 10, 15, 21 ; bonheur par seuils 9, 13, 16, 19, 21', () => {
  assert.deepEqual([1, 2, 6, 8].map((n) => pts('tekhenu', 'statues', { a: n })), [1, 3, 21, 21]);
  assert.deepEqual([8, 9, 12, 13, 16, 19, 21, 24].map((n) => pts('tekhenu', 'bonheur', { a: n })), [0, 3, 3, 6, 9, 12, 15, 15]);
});

test('majorités : Millennium Blades partage les places, Amun-Re et Le Parrain les donnent à chacun', () => {
  assert.equal(pts('millennium-blades', 't3', { a: 30, b: 30, c: 12 }), 36);
  assert.equal(pts('millennium-blades', 't3', { a: 30, b: 30, c: 12 }, 'c'), 24);
  assert.equal(pts('amun-re', 'or', { a: 9, b: 9, c: 4 }), 6);
  assert.equal(pts('amun-re', 'or', { a: 9, b: 9, c: 4 }, 'c'), 2);
  assert.equal(pts('le-parrain-l-empire-corleone', 'bleus', { a: 3, b: 3, c: 1 }, 'b'), 5);
  assert.equal(pts('qe', 'depense', { a: 40, b: 25, c: 25 }, 'b'), 6);
  assert.equal(pts('qe', 'depense', { a: 40, b: 25, c: 25 }, 'a'), 0);
});

test('barèmes du lot 2 : Pipeline, Lancaster, Boonlake, IKI, Dinosaur Island, Luthier, Gùgōng', () => {
  assert.deepEqual([1, 3, 10, 12].map((n) => pts('pipeline', 'penalites', { a: n })), [-20, -90, -650, -650]);
  assert.deepEqual([1, 2, 5, 9].map((n) => pts('lancaster', 'nobles', { a: n })), [0, 1, 10, 36]);
  assert.deepEqual([3, 4, 6, 7, 8].map((n) => pts('boonlake', 'leviers', { a: n })), [0, 8, 12, 21, 24]);
  assert.equal(somme('iki', { pipe: { a: 1 }, tabac: { a: 7 } }, 'a'), 14);
  assert.equal(somme('iki', { pipe: { a: 0 }, tabac: { a: 7 } }, 'a'), 7);
  assert.deepEqual([3, 20, 23].map((n) => pts('dinosaur-island-rawr-n-write', 'morts', { a: n })), [-3, -20, -26]);
  assert.deepEqual([1, 2, 5, 9, 12].map((n) => pts('luthier', 'pupitres', { a: n })), [0, 1, 6, 24, 24]);
  assert.deepEqual([2, 5, 7].map((n) => pts('gugong', 'jade', { a: n })), [3, 15, 19]);
});

test('Newton : objectifs plafonnés à 14 ou 15 ; Mandala : cartes de la coupe × valeur', () => {
  assert.equal(pts('newton', 'pieces', { a: 20 }), 14);
  assert.equal(pts('newton', 'universites', { a: 6 }), 15);
  assert.equal(pts('newton', 'bibliotheque', { a: 7 }), 8);
  assert.equal(somme('mandala', { v1: { a: 2 }, v5: { a: 3 }, v6: { a: 4 } }, 'a'), 41);
});

test('fiches des 300 premiers jeux qui reçoivent une réédition : titres trouvés, lignes et rappel couvrant les deux', () => {
  assert.match(fiche('libertalia').alias, /Galecrest/);
  assert.match(fiche('evolution').alias, /Climat/);
  assert.equal(fiche('imperial').alias, 'Imperial 2030');
  assert.ok(ligne('san-juan', 'banque-port'));
  assert.equal(fiche('san-juan').lignes.at(-1).id, 'palais');
  assert.match(fiche('libertalia').rappel.join(' '), /Galecrest/);
});

// Séance 32, lot 3.
test('Crusaders : 5 et 2 par peuple, pas de deuxième prix à égalité en tête', () => {
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('crusaders', 'slaves', { a: 4, b: 2, c: 2 }, q)), [5, 1, 1]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('crusaders', 'slaves', { a: 4, b: 4, c: 2 }, q)), [3, 3, 0]);
});

test('River of Gold, Elysium, Fleet, Broom Service : barèmes', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map((n) => pts('river-of-gold', 'clients', { a: n })), [0, 2, 5, 9, 14, 20, 27, 27]);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => pts('elysium', 'niveau2', { a: n })), [0, 2, 4, 8, 12]);
  assert.equal(pts('elysium', 'ares', { a: 5, b: 5, c: 1, d: 0 }), 12);
  assert.equal(pts('elysium', 'ares', { a: 5, b: 5, c: 1, d: 0 }, 'd'), 0);
  assert.deepEqual([1, 3, 5].map((n) => pts('fleet-the-dice-game', 'buffet', { a: n })), [1, 6, 15]);
  assert.deepEqual([1, 2, 3].map((n) => pts('broom-service', 'amulettes', { a: n })), [4, 9, 15]);
});

test('Airlines Europe : Air Abacus partagé à l’arrondi supérieur ; Vikings : primes pleines à égalité', () => {
  assert.equal(pts('airlines-europe', 'abacus1', { a: 2, b: 1, c: 1 }, 'b'), 2);
  assert.equal(pts('airlines-europe', 'abacus3', { a: 4, b: 4, c: 1 }), 12);
  assert.equal(pts('vikings', 'maitres', { a: 3, b: 3, c: 1 }), 10);
  assert.equal(pts('vikings', 'maitres', { a: 3, b: 3, c: 1 }, 'c'), 0);
  assert.equal(somme('vikings', { piste: { a: 40 }, or: { a: 12 }, surplus: { a: 3 }, affames: { a: 0 } }, 'a'), 48);
});

test('Azul : Le Jardin de la Reine et Disque-Monde : réserve et emprunts retranchés', () => {
  assert.equal(somme('azul-le-jardin-de-la-reine', { jokers: { a: 2 }, restes: { a: 4 }, couleurs: { a: 21 }, six: { a: 1 } }, 'a'), 25);
  assert.equal(somme('disque-monde-ankh-morpork', { sbires: { a: 6 }, batiments: { a: 34 }, dollars: { a: 9 }, dettes: { a: 1 } }, 'a'), 58);
});

// Séance 33, lot 3 (lignes 213 à 246).
test('Beer & Bread et Triumph & Tragedy : seul le plus bas des totaux compte', () => {
  assert.equal(somme('beer-and-bread', { biere: { a: 31 }, pain: { a: 27 } }, 'a'), 27);
  assert.equal(somme('beer-and-bread', { biere: { a: 22 }, pain: { a: 27 } }, 'a'), 22);
  assert.equal(somme('triumph-and-tragedy', { population: { a: 12 }, ressources: { a: 9 }, industrie: { a: 14 }, atome: { a: 3 }, capitales: { a: 2 }, guerres: { a: 1 } }, 'a'), 13);
});

test('Medici : navires payés selon le nombre de joueurs, enchères retranchées', () => {
  assert.deepEqual(['a', 'b'].map((q) => pts('medici', 'navire1', { a: 24, b: 19 }, q)), [20, 0]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('medici', 'navire2', { a: 24, b: 19, c: 5 }, q)), [30, 15, 0]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => pts('medici', 'navire3', { a: 24, b: 19, c: 19, d: 5 }, q)), [30, 15, 15, 0]);
  assert.deepEqual(['a', 'b', 'c', 'd', 'e', 'f'].map((q) => pts('medici', 'navire1', { a: 24, b: 19, c: 18, d: 15, e: 9, f: 3 }, q)), [30, 20, 15, 10, 5, 0]);
  assert.equal(somme('medici', { depart: { a: 40 }, encheres1: { a: 17 }, navire1: { a: 24, b: 10, c: 5 }, marchandises1: { a: 15 } }, 'a'), 68);
});

test('Archipelago : à égalité chacun prend le plus haut, le rang suivant n’est pas décalé', () => {
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('archipelago', 'objectif1', { a: 4, b: 4, c: 1 }, q)), [3, 3, 2]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('archipelago', 'tendance', { a: 6, b: 3, c: 0 }, q)), [4, 3, 0]);
});

test('Madeira : pirates 16, 8, 4, 2 en moins, 1 de plus au-delà de 20', () => {
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => pts('madeira', 'pirates', { a: 22, b: 12, c: 7, d: 0 }, q)), [-16, -8, -4, 0]);
  assert.equal(somme('madeira', { piste: { a: 80 }, reaux: { a: 11 }, pirates: { a: 22, b: 12 }, surplus: { a: 2 } }, 'a'), 64);
});

test('First Class et Golem : deux nombres multipliés ; exemple de la règle de First Class (3 actions × 4 points)', () => {
  assert.equal(somme('first-class', { piste: { a: 100 }, pieces: { a: 2 }, wagons: { a: 3 }, fwagons: { a: 4 } }, 'a'), 114);
  assert.equal(somme('golem', { golems: { a: 3 }, mgolems: { a: 4 }, livres: { a: 2 }, mlivres: { a: 5 }, objectifs: { a: 3 }, types: { a: 3 }, restes: { a: 9 } }, 'a'), 34);
});

test('Shikoku 1889 : exemple de la règle (6 actions à 110, 3 à 90, 840 yens, compagnie à 150)', () => {
  assert.equal(somme('shikoku-1889', { argent: { a: 840 }, actions: { a: 6 * 110 + 3 * 90 }, privees: { a: 150 } }, 'a'), 1920);
});

test('AquaSphere, Three Sisters, Mountain King, Colosseum : barèmes et valeurs', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('aquasphere', 'lettres', { a: n })), [0, 1, 3, 6, 10, 15, 21]);
  assert.deepEqual([1, 2, 3].map((n) => [pts('three-sisters', 'cire', { a: n }), pts('three-sisters', 'miel', { a: n }), pts('three-sisters', 'framboises', { a: n })]), [[2, 5, 1], [4, 10, 3], [9, 18, 6]]);
  assert.equal(somme('in-the-hall-of-the-mountain-king', { s2: { a: 1 }, s6: { a: 2 }, s10: { a: 2 } }, 'a'), 34);
  // Exemple de la règle de Colosseum : le Circus Maximus auquel il manque deux éléments attire 24 spectateurs.
  assert.equal(somme('colosseum', { programme: { a: 24 }, abonnes: { a: 1 }, anciens: { a: 3 }, vedettes: { a: 2 }, empereur: { a: 1 }, consuls: { a: 1 }, senateurs: { a: 2 } }, 'a'), 70);
});

test('Nexus Ops se joue au seuil de 12 ; Time’s Up! répond au titre Title Recall!', () => {
  assert.equal(fiche('nexus-ops').gabarit, 'seuil');
  assert.equal(fiche('nexus-ops').seuil, 12);
  assert.match(fiche('time-s-up').alias, /Title Recall/);
});

// Séance 34 : fin du lot 3 (lignes 231 à 274).
test('Brian Boru : 1 point au plus riche seul, régions occupées à 1, 1, 3, 5, 7, 10', () => {
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('brian-boru', 'pieces', { a: 6, b: 5, c: 0 }, q)), [1, 0, 0]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('brian-boru', 'pieces', { a: 5, b: 5, c: 2 }, q)), [0, 0, 0]);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8].map((n) => pts('brian-boru', 'occupees', { a: n })), [0, 1, 1, 3, 5, 7, 10]);
  assert.equal(somme('brian-boru', { piste: { a: 31 }, pieces: { a: 4, b: 1 }, ville: { a: 1 }, renommee: { a: 2 }, regions: { a: 9 }, partages: { a: 2 }, occupees: { a: 6 } }, 'a'), 51);
});

test('Egizia : tombes à 2, 5 ou 9 selon la somme, pierres vendues par deux', () => {
  assert.deepEqual([0, 1, 10, 11, 20, 21, 34].map((n) => pts('egizia', 'tombes', { a: n })), [0, 2, 2, 5, 5, 9, 9]);
  assert.equal(pts('egizia', 'pierres', { a: 7 }), 3);
});

test('Yellow & Yangtze : le jaune relève les couleurs les plus faibles, la plus basse fait le score', () => {
  assert.equal(somme('yellow-and-yangtze', { noir: { a: 8 }, rouge: { a: 5 }, bleu: { a: 9 }, vert: { a: 6 }, jaune: { a: 3 } }, 'a'), 7);
  assert.equal(somme('yellow-and-yangtze', { noir: { a: 8 }, rouge: { a: 5 }, bleu: { a: 9 }, vert: { a: 6 }, jaune: { a: 0 } }, 'a'), 5);
});

test('Thebes : congrès à 1, 3, 6, 10, 15, 21, 28 ; savoir à 5 points, 3 à chacun à égalité', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => pts('thebes', 'congres', { a: n })), [1, 3, 6, 10, 15, 21, 28, 28]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('thebes', 'egypte', { a: 4, b: 2, c: 0 }, q)), [5, 0, 0]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('thebes', 'crete', { a: 3, b: 3, c: 1 }, q)), [3, 3, 0]);
});

test('Francis Drake, Merv et Verdant : séries et barèmes', () => {
  assert.equal(somme('francis-drake', { piste: { a: 40 }, quatre: { a: 1 }, deux: { a: 1 }, seules: { a: 2 }, argent: { a: 2 }, or: { a: 1 }, joyaux: { a: 1 } }, 'a'), 93);
  assert.equal(somme('merv', { piste: { a: 60 }, quatre: { a: 1 }, trois: { a: 1 }, deux: { a: 1 }, seules: { a: 2 } }, 'a'), 81);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => pts('verdant', 'objets', { a: n })), [1, 3, 6, 9, 12, 16, 20, 25]);
  assert.equal(pts('verdant', 'verdure', { a: 7 }), 3);
});

test('A Wild Venture et Everdell Farshore : exemples des règles (3 × 6, 7 × 2 ; deux cartes de 2 et 1)', () => {
  assert.equal(somme('a-wild-venture', { petit: { a: 3 }, grand: { a: 6 }, reserves: { a: 8 }, equipements: { a: 7 }, enchantes: { a: 2 } }, 'a'), 40);
  assert.equal(somme('everdell-farshore', { nombre: { a: 2 }, valeurs: { a: 3 } }, 'a'), 6);
  assert.equal(pts('everdell-farshore', 'tresors', { a: 3 }), 6);
});

test('Struggle of Empires : troubles à 7 et 4, pénalité entière à égalité, 7 seulement à deux', () => {
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => pts('struggle-of-empires', 'troubles', { a: 9, b: 6, c: 2, d: 0 }, q)), [-7, -4, 0, 0]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => pts('struggle-of-empires', 'troubles', { a: 9, b: 9, c: 2, d: 1 }, q)), [-7, -7, -4, 0]);
  assert.deepEqual(['a', 'b'].map((q) => pts('struggle-of-empires', 'troubles', { a: 9, b: 6 }, q)), [-7, 0]);
});

test('fortunes : Automobile, L’Auberge Sanglante, The Colonists, Chicago 1875, Roads & Boats', () => {
  assert.equal(somme('automobile', { argent: { a: 3200 }, usines: { a: 1500 }, pieces: { a: 1 }, emprunts: { a: 2 } }, 'a'), 4000);
  assert.equal(somme('l-auberge-sanglante', { piste: { a: 32 }, cheques: { a: 4 }, cadavres: { a: 1 } }, 'a'), 62);
  assert.equal(somme('the-colonists', { batiments: { a: 25 }, ameliorations: { a: 4 }, dollars: { a: 8 }, fermiers: { a: 1 }, citoyens: { a: 1 }, marchands: { a: 1 } }, 'a'), 61);
  // Exemple de la règle de Chicago 1875 : deux actions d'une compagnie à 100 dollars.
  assert.equal(somme('chicago-1875', { argent: { a: 350 }, actions: { a: 200 }, objectifs: { a: 1 } }, 'a'), 750);
  assert.equal(somme('roads-and-boats', { or: { a: 3 }, pieces: { a: 2 }, titres: { a: 1 }, merveille: { a: 17 } }, 'a'), 247);
});

test('Carson City, Creature Caravan, Zoo Vadis, Fliptown, Twilight Inscription : valeurs et plafonds', () => {
  assert.equal(somme('carson-city', { points: { a: 21 }, batiments: { a: 4 }, maisons: { a: 3 }, montagnes: { a: 1 }, dollars: { a: 29 } }, 'a'), 41);
  assert.equal(pts('creature-caravan', 'colonnes', { a: 31 }), 25);
  assert.equal(somme('creature-caravan', { eastrey: { a: 1 }, colonnes: { a: 25 }, camps: { a: 10 }, jetons: { a: 2 } }, 'a'), 38);
  assert.equal(somme('zoo-vadis', { l1: { a: 2 }, l2: { a: 1 }, l3: { a: 2 }, l4: { a: 0 }, l5: { a: 1 } }, 'a'), 15);
  assert.equal(somme('fliptown', { etoiles: { a: 30 }, mine: { a: 6 }, hotel: { a: 4 }, dollars: { a: 11 }, or: { a: 5 } }, 'a'), 44);
  assert.equal(pts('twilight-inscription', 'marchandises', { a: 7 }), 3);
});

test('Between Two Castles : le moins bon de ses deux châteaux ; Critter Kitchen : étoile de la soupe à chacun à égalité', () => {
  assert.equal(somme('between-two-castles-of-mad-king-ludwig', { gauche: { a: 58 }, droite: { a: 63 } }, 'a'), 58);
  assert.equal(somme('between-two-castles-of-mad-king-ludwig', { gauche: { a: 71 }, droite: { a: 63 } }, 'a'), 63);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('critter-kitchen', 'soupe', { a: 9, b: 9, c: 4 }, q)), [1, 1, 0]);
});

test('Cribbage se joue au seuil de 121 ; Imperium : Horizons et la première édition de London sont trouvés', () => {
  assert.equal(fiche('cribbage').gabarit, 'piste');
  assert.equal(fiche('cribbage').seuil, 121);
  assert.match(fiche('imperium-classics').alias, /Horizons/);
  assert.match(fiche('london').rappel.join(' '), /2010/);
});

// --- Lot 4 (séance 35) ---
test('Churchill : réseaux, alignements, conférences à 3 ou 5, Axe à 8, bombe', () => {
  assert.equal(somme('churchill', { alignements: { a: 4 }, reseaux: { a: 2 }, enjeux: { a: 1 }, 'conferences-usa': { a: 3 }, axe: { a: 2 }, trinity: { a: 1 }, ajustement: { a: -5 } }, 'a'), 42);
  assert.equal(pts('churchill', 'conferences-urss', { a: 2 }), 10);
  assert.equal(pts('churchill', 'colonies', { a: 3 }), 6);
  assert.equal(pts('churchill', 'espions', { a: 4 }), 12);
});

test('Black Rose Wars : Rebirth, classements à 4, 2, 1, un point de moins à égalité sans descendre sous 1', () => {
  const r = (v, q) => pts('black-rose-wars-rebirth', 'quetes', v, q);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => r({ a: 5, b: 3, c: 1, d: 0 }, q)), [4, 2, 1, 0]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => r({ a: 5, b: 5, c: 1 }, q)), [3, 3, 1]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => r({ a: 5, b: 2, c: 2 }, q)), [4, 1, 1]);
});

test('Trails of Tucana : paires de villages de 14 à 10, 6 de plus par paire sur Isla Grande', () => {
  assert.deepEqual(['aa', 'bb', 'cc', 'dd', 'ee'].map((l) => pts('trails-of-tucana', l, { a: 1 })), [14, 13, 12, 11, 10]);
  assert.equal(somme('trails-of-tucana', { aa: { a: 1 }, ee: { a: 1 }, grande: { a: 2 } }, 'a'), 20 + 16);
});

test('Evergreen : fertilité × grands arbres, biome par biome (exemple de la règle : 29 points)', () => {
  const v = {};
  [[0, 1], [0, 1], [3, 0], [5, 1], [5, 4], [2, 2]].forEach(([f, g], k) => { v[`f${k + 1}`] = { a: f }; v[`b${k + 1}`] = { a: g }; });
  assert.equal(somme('evergreen', v, 'a'), 29);
});

test('River Valley Glassworks et The Estates : exemples et signes', () => {
  assert.equal(somme('river-valley-glassworks', { rangees: { a: 35 }, colonne1: { a: 10 }, colonne2: { a: 16 }, surplus: { a: 2 } }, 'a'), 55);
  assert.equal(somme('the-estates', { finies: { a: 12 }, inachevees: { a: 7 }, 'maire-plus': { a: 5 }, 'maire-moins': { a: 4 }, coffre: { a: 3 } }, 'a'), 12 - 7 + 10 - 8 + 3);
});

test('Captain Flip : mousses au carré des colonnes, charpentiers, vigies, perroquets', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('captain-flip', 'mousses', { a: n })), [0, 1, 4, 9, 16, 25]);
  assert.equal(somme('captain-flip', { pieces: { a: 13 }, mousses: { a: 3 }, charpentiers: { a: 2 }, vigies: { a: 1 }, perroquets: { a: 2 } }, 'a'), 30);
});

test('Trains, Rails & Sails, Witchstone : barèmes de fin de partie', () => {
  assert.equal(somme('trains', { gares1: { a: 3 }, gares2: { a: 2 }, gares3: { a: 1 } }, 'a'), 22);
  assert.equal(somme('les-aventuriers-du-rail-autour-du-monde', { piste: { a: 90 }, reussis: { a: 60 }, rates: { a: 12 }, port1: { a: 1 }, port2: { a: 1 }, 'port-non': { a: 1 } }, 'a'), 184);
  assert.equal(somme('witchstone', { puces: { a: 3 }, sorts: { a: 1 }, 'non-accomplies': { a: 1 }, mineures: { a: 1 }, majeures: { a: 1 }, parfaites: { a: 1 } }, 'a'), 24);
});

test('Feudum, Saltfjord, The Magnificent, Mexica, Galileo Galilei', () => {
  assert.equal(somme('feudum', { voyage: { a: 9 }, lieux: { a: 4 }, fiefs: { a: 2 }, trios: { a: 1 }, shillings: { a: 8 }, chartes: { a: 7 } }, 'a'), 31);
  assert.equal(somme('saltfjord', { poissons: { a: 11 }, series: { a: 2 }, caisses: { a: 5 } }, 'a'), 14);
  // Chaque carte maître est arrondie pour elle-même : 21 et 15 donnent 10 et 7, pas 18.
  assert.equal(somme('the-magnificent', { carte1: { a: 21 }, carte2: { a: 15 }, pieces: { a: 9 }, zones: { a: 2 } }, 'a'), 26);
  assert.equal(pts('mexica', 'depart', { a: 1 }), 5);
  assert.equal(pts('galileo-galilei', 'convaincus', { a: 2 }), 2);
});

test('Forêt Mixte porte aussi Dartmoor, ligne par ligne de l’exemple de la règle (127 points)', () => {
  assert.match(fiche('foret-mixte').alias, /Dartmoor/);
  assert.equal(somme('foret-mixte', { arbres: { a: 9 }, dessus: { a: 24 }, dessous: { a: 31 }, cotes: { a: 37 }, landes: { a: 16 }, grotte: { a: 10 } }, 'a'), 127);
});

// --- Lot 4 (séance 36) ---
test('Torres : surface × niveau, château par château, et le roi à 15 (exemples de la règle)', () => {
  assert.equal(somme('torres', { n1: { a: 3 }, c1: { a: 5 } }, 'a'), 15);
  assert.equal(somme('torres', { piste: { a: 100 }, n1: { a: 4 }, c1: { a: 4 }, n2: { a: 2 }, c2: { a: 7 }, roi: { a: 1 } }, 'a'), 145);
});

test('Arkwright : actions × valeur de l’action (exemple de la règle : 19 × 22 = 418)', () => {
  assert.equal(somme('arkwright', { cours: { a: 22 }, actions: { a: 19 } }, 'a'), 418);
});

test('Spicy : cartes gagnées, trophée à 10, cartes en main (exemple de la règle : 30 points)', () => {
  assert.equal(somme('spicy', { cartes: { a: 24 }, trophees: { a: 1 }, main: { a: 4 } }, 'a'), 30);
});

test('Carcassonne, le château : marchés à 3 points, 4 avec la tuile Muraille (exemples de la règle)', () => {
  assert.equal(pts('carcassonne-le-chateau', 'marches', { a: 5 }), 15);
  assert.equal(pts('carcassonne-le-chateau', 'marches4', { a: 5 }), 20);
  assert.equal(pts('carcassonne-le-chateau', 'prime', { a: 1 }), 5);
});

test('Sweet Lands : ports de -40 à 10, cité double, tuiles Objectif à 10, 15 et 7', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('sweet-lands', 'ports', { a: n })), [-40, -20, -10, -5, 10]);
  assert.equal(somme('sweet-lands', { cite: { a: 12 }, or: { a: 9 }, diamants: { a: 2 }, jalons: { a: 3 }, premiers: { a: 1 }, deuxiemes: { a: 1 } }, 'a'), 24 + 1 + 2 + 30 + 22);
});

test('Messina 1347 : rats, popularité selon le nombre de joueurs, reste par 3', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => -pts('messina-1347', 'rats', { a: n })).map((x) => x + 0),
    [0, 0, 1, 2, 4, 7, 10, 13, 16, 18, 21, 21]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => pts('messina-1347', 'popularite', { a: 9, b: 6, c: 4 }, q)), [10, 7, 3]);
  assert.deepEqual(['a', 'b'].map((q) => pointsLigne(fiche('messina-1347').lignes.find((l) => l.id === 'popularite'), { popularite: { a: 9, b: 6 } }, q, ['a', 'b'])), [5, 0]);
  assert.equal(pts('messina-1347', 'reste', { a: 14 }), 4);
});

test('Crystal Palace : Buzz à 6, 4 et 2, égalités partagées au plancher ; emprunts et cases vides en moins', () => {
  const b = (v, q) => pts('crystal-palace', 'buzz', v, q);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => b({ a: 30, b: 22, c: 15, d: 4 }, q)), [6, 4, 2, 0]);
  assert.deepEqual(['a', 'b', 'c'].map((q) => b({ a: 30, b: 15, c: 15 }, q)), [6, 3, 3]);
  // Plateau personnel de Bleu dans la règle : objectif 4, un emprunt remboursé, trois cases vides : -7.
  assert.equal(somme('crystal-palace', { objectif: { a: 4 }, rembourses: { a: 1 }, vides: { a: 3 } }, 'a'), -7);
});

test('AuZtralia : fermes, phosphate, et les Anciens comptés à part (tuiles cachées au double)', () => {
  assert.equal(somme('auztralia', { fermes: { a: 3 }, phosphate: { a: 1 }, personnages: { a: 2 } }, 'a'), 11);
  assert.equal(somme('auztralia', { visibles: { a: 2 }, cachees: { a: 3 }, ravagees: { a: 2 } }, 'a'), 10);
});

test('Whistle Mountain et Yamataï : réserves par 2, 4 ou 5, pénalités', () => {
  assert.equal(somme('whistle-mountain', { machines: { a: 2 }, recompenses: { a: 1 }, echafaudages: { a: 5 }, cartes: { a: 3 }, ressources: { a: 9 }, tourbillon: { a: 1 } }, 'a'), 3);
  assert.equal(somme('yamatai', { pieces: { a: 14 }, jetons: { a: 3 }, batiments: { a: 20 }, reserves: { a: 1 }, bateaux: { a: 5 } }, 'a'), 2 + 3 + 20 - 1 - 2);
});

test('Shakespeare, Cuba, Snowdonia, Orloj, Startups : barèmes de fin de partie', () => {
  assert.equal(somme('shakespeare', { piste: { a: 20 }, objectifs: { a: 4 }, jaunes: { a: 3 }, impayes: { a: 2 } }, 'a'), 23);
  assert.equal(somme('cuba', { piste: { a: 60 }, batiments: { a: 6 } }, 'a'), 72);
  assert.equal(pts('snowdonia', 'train', { a: 1 }), 9);
  assert.equal(somme('orloj', { vitraux: { a: 12 }, or: { a: 3 }, rouages: { a: 2 } }, 'a'), 13);
  assert.equal(somme('startups', { uns: { a: 4 }, trois: { a: 5 } }, 'a'), 19);
});

test('Clever Cubed et The Republic of Rome : lignes additionnées', () => {
  assert.equal(somme('clever-cubed', { jaune: { a: 24 }, turquoise: { a: 20 }, bleu: { a: 30 }, brun: { a: 14 }, rose: { a: 25 }, renards: { a: 42 } }, 'a'), 155);
  assert.equal(somme('the-republic-of-rome', { s1: { a: 12 }, s2: { a: 7 }, s6: { a: 3 } }, 'a'), 22);
});

// --- Lot 4 (séance 37) ---
const tablee = (id, l, v) => Object.keys(v).map((q) => pointsLigne(ligne(id, l), { [l]: v }, q, Object.keys(v)));

test('Belfort : quartiers à 5, 3, 1 et ouvriers à 3, 1, un rang de moins à égalité (exemples de la règle)', () => {
  assert.deepEqual(tablee('belfort', 'q1', { bleu: 4, jaune: 2, violet: 2, rouge: 1 }), [5, 1, 1, 0]);
  assert.deepEqual(tablee('belfort', 'q5', { a: 4, b: 3, c: 1 }), [5, 3, 0]);
  assert.deepEqual(tablee('belfort', 'elfes', { rouge: 5, jaune: 4, violet: 3, bleu: 3 }), [3, 1, 0, 0]);
  assert.deepEqual(tablee('belfort', 'nains', { violet: 5, jaune: 5, bleu: 4, rouge: 3 }), [1, 1, 0, 0]);
  assert.deepEqual(tablee('belfort', 'gnomes', { bleu: 3, a: 2, b: 2, c: 2 }), [3, 0, 0, 0]);
});

test('Coal Baron : douze classements de 2 à 13, égalité en tête sans second, rien au second à deux joueurs', () => {
  const premiers = ['c-jaune', 'c-brun', 'c-gris', 'c-noir', 'brouette', 'charrette', 'camion', 'locomotive', 'w-jaune', 'w-brun', 'w-gris', 'w-noir'];
  assert.deepEqual(premiers.map((l) => tablee('coal-baron', l, { a: 3, b: 2, c: 1 })),
    [[2, 1], [3, 1], [4, 2], [5, 2], [6, 3], [7, 3], [8, 4], [9, 4], [10, 5], [11, 5], [12, 6], [13, 6]].map((x) => [...x, 0]));
  assert.deepEqual(tablee('coal-baron', 'w-noir', { a: 3, b: 3, c: 1 }), [13, 13, 0]);
  assert.deepEqual(tablee('coal-baron', 'w-noir', { a: 3, b: 1, c: 1 }), [13, 6, 6]);
  assert.deepEqual(tablee('coal-baron', 'w-noir', { a: 3, b: 1 }), [13, 0]);
  assert.equal(somme('coal-baron', { piste: { a: 40 }, marks: { a: 14 }, charbon: { a: 7 }, commandes: { a: 1 }, galeries: { a: 2 } }, 'a'), 40 + 2 + 2 - 1 - 4);
});

test('Dogs of War : exemple complet de la règle (28 points), une maison à valeur négative comprise', () => {
  assert.equal(somme('dogs-of-war', { jetons: { a: 11 }, pieces: { a: 5 }, cartes: { a: 5 }, v1: { a: -1 }, m1: { a: 2 }, v2: { a: 0 }, m2: { a: 2 },
    v3: { a: 1 }, m3: { a: 7 }, v4: { a: 5 }, m4: { a: 1 } }, 'a'), 28);
});

test('Santiago : marqueurs × taille de chaque zone (exemple de la règle : 70 escudos)', () => {
  const v = { argent: { a: 15 } };
  [[3, 3], [4, 3], [4, 5], [1, 2], [4, 3]].forEach(([t, m], k) => { v[`t${k + 1}`] = { a: t }; v[`z${k + 1}`] = { a: m }; });
  assert.equal(somme('santiago', v, 'a'), 70);
});

test('Rats of Wistar : exemple complet de la règle (86 points)', () => {
  assert.equal(somme('rats-of-wistar', { piste: { a: 22 }, capacites: { a: 14 }, lits: { a: 7 }, salles: { a: 10 }, souris: { a: 4 }, inventions: { a: 14 },
    effets: { a: 12 }, electricite: { a: 1 }, objets: { a: 8 }, jokers: { a: 1 } }, 'a'), 86);
});

test('Century, Un Nouveau Monde : tuiles Bonus de l’exemple de la règle (18 points), colons par 2', () => {
  assert.equal(somme('century-un-nouveau-monde', { icones: { a: 3 }, paires: { a: 4 } }, 'a'), 18);
  assert.equal(somme('century-un-nouveau-monde', { cartes: { a: 80 }, exploration: { a: 2 }, colons: { a: 5 }, cubes: { a: 3 } }, 'a'), 91);
});

test('Evacuation : sourires à 6, 4, 1 (4 au seul premier à deux), partages au plancher, pénalités', () => {
  assert.deepEqual(tablee('evacuation', 'sourires', { a: 9, b: 7, c: 7, d: 0 }), [6, 2, 2, 0]);
  assert.deepEqual(tablee('evacuation', 'sourires', { a: 9, b: 7 }), [4, 0]);
  assert.equal(somme('evacuation', { production: { a: 19 }, objectifs: { a: 8 }, sites: { a: 2 }, population: { a: 1 }, stades: { a: 1 }, penalites: { a: 2 } }, 'a'), 27 - 4 - 1 - 3 - 6);
});

test('Trismegistus : pierre philosophale au carré, maîtrise à 2, 4 et 7', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => pts('trismegistus', 'formules', { a: n })), [0, 0, 1, 4, 9, 16, 25, 36]);
  assert.equal(somme('trismegistus', { m10: { a: 1 }, m11: { a: 1 }, m12: { a: 2 }, or: { a: 3 } }, 'a'), 23);
});

test('Khôra, Luna, Codex Naturalis, Dragon Castle, Finca, Tash-Kalar, K2 : valeurs de fin de partie', () => {
  assert.equal(somme('khora', { piste: { a: 40 }, gloire: { a: 6 }, savoirs: { a: 4 } }, 'a'), 64);
  // Exemple de Luna : quatre temples, deux faveurs, 6 points au Conseil.
  assert.equal(somme('luna', { temples: { a: 4 }, faveurs: { a: 2 }, conseil: { a: 6 } }, 'a'), 24);
  assert.equal(somme('codex-naturalis', { piste: { a: 21 }, deux: { a: 2 }, trois: { a: 2 } }, 'a'), 31);
  // Exemple de Dragon Castle : deux temples, au deuxième et au troisième étage, 5 points.
  assert.equal(somme('dragon-castle', { t2: { a: 1 }, t3: { a: 1 } }, 'a'), 5);
  assert.equal(somme('dragon-castle', { jetons: { a: 30 }, t1: { a: 2 }, rebours: { a: 1 }, carte: { a: 6 } }, 'a'), 40);
  assert.equal(somme('finca', { v2: { a: 3 }, v4: { a: 2 }, v6: { a: 2 }, fincas: { a: 10 } }, 'a'), 36);
  assert.equal(somme('tash-kalar', { quetes: { a: 8 }, legendes: { a: 1 } }, 'a'), 9);
  assert.equal(somme('k2', { un: { a: 10 }, deux: { a: 1 } }, 'a'), 11);
});

test('Detective Club et Tumblin’ Dice se comptent manche par manche ; New Frontiers s’additionne', () => {
  assert.equal(fiche('detective-club').gabarit, 'manches');
  assert.equal(fiche('tumblin-dice').gabarit, 'manches');
  assert.equal(fiche('tumblin-dice').nbManches, 4);
  assert.equal(somme('new-frontiers', { jetons: { a: 18 }, developpements: { a: 14 }, colonies: { a: 9 }, bonus: { a: 8 } }, 'a'), 49);
});

// --- Lot 4, fin (séance 38) ---
test('Railroad Ink Challenge : réseaux au barème (4 et 5 sorties : 28 points), erreurs en moins', () => {
  assert.equal(somme('railroad-ink-challenge', { r1: { a: 4 }, r2: { a: 5 } }, 'a'), 28);
  assert.deepEqual([0, 1, 2, 3, 6, 11, 12].map((n) => pts('railroad-ink-challenge', 'r1', { a: n })), [0, 0, 4, 8, 20, 40, 45]);
  assert.equal(somme('railroad-ink-challenge', { r1: { a: 12 }, route: { a: 7 }, rail: { a: 5 }, centre: { a: 9 }, villages: { a: 6 }, objectifs: { a: 5 }, extension: { a: 15 }, erreurs: { a: 3 } }, 'a'), 89);
  assert.match(fiche('railroad-ink-challenge').alias, /Shining Yellow/);
});

test('A War of Whispers : villes × loyauté (4, 3, 2, 0, -1)', () => {
  assert.equal(somme('a-war-of-whispers', { devoue: { a: 5 }, fidele: { a: 3 }, affilie: { a: 4 }, oppose: { a: 6 } }, 'a'), 20 + 9 + 8 - 6);
});

test('Circadians : First Light, exemple complet de la règle (80 points)', () => {
  assert.equal(somme('circadians-first-light', { negociations: { a: 32 }, contrats: { a: 28 }, base: { a: 11 }, moissonneuse: { a: 6 }, gemmes: { a: 3 } }, 'a'), 80);
});

test('Blue Lagoon : 7 îles 10 points, 8 îles 20, chaîne × 5, ressources, série, statuettes, sur deux phases', () => {
  assert.deepEqual([5, 6, 7, 8].map((n) => pts('blue-lagoon', 'iles1', { a: n })), [0, 0, 10, 20]);
  assert.equal(somme('blue-lagoon', { iles1: { a: 7 }, chaine1: { a: 5 }, maj1: { a: 14 }, paires1: { a: 2 }, serie1: { a: 1 }, statuettes1: { a: 1 } }, 'a'), 10 + 25 + 14 + 10 + 10 + 4);
  assert.equal(somme('blue-lagoon', { iles2: { a: 8 }, chaine2: { a: 6 }, maj2: { a: 16 }, trios2: { a: 1 }, quatre2: { a: 1 }, statuettes2: { a: 2 } }, 'a'), 20 + 30 + 16 + 10 + 20 + 8);
});

test('Las Vegas Royale : billets comptés par valeur, un jeton vaut 10 000 dollars', () => {
  assert.equal(somme('las-vegas-royale', { b30: { a: 2 }, b50: { a: 1 }, b80: { a: 3 }, b100: { a: 1 }, jetons: { a: 2 } }, 'a'), 60 + 50 + 240 + 100 + 20);
});

test('Paris, La Cité de la Lumière : cases × lampadaires, plus grand groupe, cartes postales, 3 de moins par bâtiment gardé', () => {
  assert.equal(somme('paris-la-cite-de-la-lumiere', { l1: { a: 7 }, l2: { a: 5 }, l3: { a: 4 }, groupe: { a: 11 }, gardes: { a: 2 } }, 'a'), 7 + 10 + 12 + 11 - 6);
  assert.equal(somme('paris-la-cite-de-la-lumiere', { peintre: { a: 3 }, moulin: { a: 5 }, fontaine: { a: 2 }, penseur: { a: 4 } }, 'a'), 6 + 5 + 6 + 4);
});

test('Vegas Showdown : population et revenu à 5, 3, 1, égalités partagées au plancher (exemples de la règle), diamants', () => {
  assert.deepEqual(tablee('vegas-showdown', 'population', { a: 9, b: 9, c: 5, d: 2 }), [4, 4, 1, 0]);
  assert.deepEqual(tablee('vegas-showdown', 'population', { a: 9, b: 7, c: 7, d: 2 }), [5, 2, 2, 0]);
  assert.deepEqual(tablee('vegas-showdown', 'revenu', { a: 9, b: 7, c: 5, d: 5 }), [5, 3, 0, 0]);
  assert.deepEqual(tablee('vegas-showdown', 'revenu', { a: 9, b: 9, c: 9 }), [3, 3, 3]);
  assert.equal(somme('vegas-showdown', { piste: { a: 30 }, casino: { a: 1 }, hotel: { a: 0 }, relies: { a: 1 }, argent: { a: 29 }, trois: { a: 2 }, diamants: { a: 3 } }, 'a'), 30 + 5 + 3 + 2 + 2 + 9);
});

test('SpaceCorp : colonies à -1, 1, 4, 8, 13', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('spacecorp', 'colonies', { a: n })), [-1, 1, 4, 8, 13, 13]);
});

test('Yspahan : dernière semaine, bazar à 2 par souk, caravane = cubes × ligne la plus haute', () => {
  assert.equal(somme('yspahan', { piste: { a: 60 }, souks: { a: 14 }, bazar: { a: 2 }, etage: { a: 3 }, cubes: { a: 4 } }, 'a'), 60 + 14 + 4 + 12);
});

test('The Networks, Century : Merveilles Orientales, Leaving Earth : valeurs de fin de partie', () => {
  assert.equal(somme('the-networks', { piste: { a: 90 }, genres: { a: 15 }, rediffusions: { a: 12 }, cartes: { a: 6 }, argent: { a: 11 } }, 'a'), 126);
  assert.equal(somme('century-merveilles-orientales', { ports: { a: 60 }, plateau: { a: 18 }, bonus: { a: 9 }, cubes: { a: 3 } }, 'a'), 90);
  assert.equal(somme('leaving-earth', { missions: { a: 24 }, astronautes: { a: 2 } }, 'a'), 20);
});

test('Reef, Prêt-à-Porter, Rumble Nation, Compagnons et Eminent Domain s’additionnent ; Lovecraft Letter est écarté', () => {
  assert.equal(somme('reef', { jetons: { a: 41 }, main: { a: 7 } }, 'a'), 48);
  assert.equal(somme('pret-a-porter', { argent: { a: 130 }, pv: { a: 45 } }, 'a'), 175);
  assert.equal(somme('rumble-nation', { grands: { a: 26 }, petits: { a: 9 } }, 'a'), 35);
  assert.equal(somme('compagnons', { or: { a: 23 }, symboles: { a: 12 }, argent: { a: 8 }, pieces: { a: 2 } }, 'a'), 45);
  assert.equal(somme('eminent-domain', { influence: { a: 9 }, planetes: { a: 12 }, technologies: { a: 5 } }, 'a'), 26);
  assert.equal(catalogue.some((j) => /lovecraft letter/i.test(j.nom)), false);
});

// Séance 39 (lot 5) : Abomination à Ohanami.
test('Imperial Steam : biens à 10, villes à 10, 30, 60, 100, puis 10 % de moins par investisseur', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('imperial-steam', 'villes', { a: n })), [0, 10, 30, 60, 100]);
  const v = { argent: { a: 200 }, biens: { a: 3 }, cles: { a: 120 }, villes: { a: 3 }, contrats: { a: 90 }, rates: { a: 40 } };
  assert.equal(somme('imperial-steam', v, 'a'), 460);
  assert.equal(somme('imperial-steam', { ...v, investisseurs: { a: 2 } }, 'a'), 368);
  assert.equal(somme('imperial-steam', { ...v, investisseurs: { a: 10 } }, 'a'), 0);
});

test('Abomination et The Pursuit of Happiness : objectifs, humanité, héritage par 5', () => {
  assert.equal(somme('abomination', { piste: { a: 48 }, vivantes: { a: 14 }, objectifs: { a: 2 }, cadrans: { a: 6 }, humanite: { a: -3 }, capitaine: { a: 1 } }, 'a'), 48 + 14 + 20 + 6 - 3 + 5);
  assert.equal(somme('the-pursuit-of-happiness', { bonheur: { a: 31 }, argent: { a: 9 }, savoir: { a: 5 }, creativite: { a: 4 }, influence: { a: 11 }, buts: { a: 3 } }, 'a'), 31 + 1 + 1 + 0 + 2 + 3);
});

test('CO₂ : exemple de la règle compétitive (50 points), prime de technologie à chacun des ex æquo', () => {
  assert.equal(somme('co2-second-chance', { argent: { a: 64 }, cubes: { a: 5, b: 2 }, onu: { a: 3 } }, 'a'), 50);
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('co2-second-chance', 'onu', { a: n })), [0, 6, 10, 15, 21, 21]);
  assert.deepEqual(tablee('co2-second-chance', 'cubes', { a: 4, b: 4, c: 1 }), [3, 3, 0]);
});

test('ZhanGuo : majorités à 10, 15 ou 20 selon le nombre de joueurs, alchimistes × navire, soldats en trop', () => {
  assert.deepEqual(tablee('zhanguo', 'r1', { a: 3, b: 2 }), [10, 0]);
  assert.deepEqual(tablee('zhanguo', 'r1', { a: 3, b: 3, c: 1 }), [7, 7, 0]);
  assert.deepEqual(tablee('zhanguo', 'r5', { a: 3, b: 2, c: 1, d: 0 }), [20, 0, 0, 0]);
  assert.equal(somme('zhanguo', { jeu: { a: 40 }, navire: { a: 4 }, alchimistes: { a: 5 }, mausolee: { a: 2 }, murs: { a: 9 }, soldats: { a: 4 } }, 'a'), 40 + 20 + 20 + 9 + 9);
  assert.deepEqual([0, 1, 2, 3].map((n) => pts('zhanguo', 'soldats', { a: n })), [0, 2, 5, 9]);
});

test('Courtisans : exemple de la règle (11 points)', () => {
  assert.equal(somme('courtisans', { estimes: { a: 11 }, dechus: { a: 3 }, missions: { a: 1 } }, 'a'), 11);
});

test('Kanagawa et Dice Hospital : lignes de fin de partie', () => {
  assert.equal(somme('kanagawa', { cartes: { a: 12 }, suite: { a: 5 }, harmonie: { a: 7 }, diplomes: { a: 14 }, maitre: { a: 1 } }, 'a'), 40);
  assert.equal(somme('dice-hospital', { piste: { a: 80 }, deces: { a: 2 }, sang: { a: 3 } }, 'a'), 79);
});

test('Crown of Emara : le plus petit des deux totaux (exemple de la règle), points de fin donnés au plus faible', () => {
  const v = (c, b, f) => ({ citoyens: { a: c }, batiments: { a: b }, fin: { a: f } });
  assert.deepEqual([v(66, 68, 0), v(69, 60, 0), v(71, 65, 0)].map((x) => somme('crown-of-emara', x, 'a')), [66, 60, 65]);
  assert.equal(somme('crown-of-emara', v(69, 60, 7), 'a'), 67);
  assert.equal(somme('crown-of-emara', v(66, 68, 6), 'a'), 70);
});

test('Stella : quatre manches additionnées', () => {
  const j = fiche('stella-dixit-universe');
  assert.deepEqual([j.gabarit, j.nbManches, j.sens, j.joueurs], ['manches', 4, 'haut', [3, 6]]);
});

test('Raccoon Tycoon et Heroes of Land, Air & Sea : paires, bâtiments, régions', () => {
  assert.equal(somme('raccoon-tycoon', { trains: { a: 13 }, villes: { a: 17 }, paires: { a: 3 }, batiments: { a: 4 }, bonus: { a: 6 } }, 'a'), 13 + 17 + 6 + 4 + 6);
  assert.equal(somme('heroes-of-land-air-and-sea', { jeu: { a: 12 }, unites: { a: 11 }, batiments: { a: 5 }, tours: { a: 6 }, capitale: { a: 4 }, sorts: { a: 2 }, regions: { a: 7 }, bonus: { a: 2 } }, 'a'), 49);
});

test('Brazil : Imperial, bâtiments, produits et espèces au barème', () => {
  assert.deepEqual([0, 1, 2, 3].map((n) => pts('brazil-imperial', 'especes', { a: n })), [0, 1, 3, 5]);
  assert.equal(somme('brazil-imperial', { bat1: { a: 3 }, bat2: { a: 4 }, academies: { a: 1 }, villes: { a: 2 }, prod2: { a: 3 }, prod3: { a: 2 }, caoutchouc: { a: 1 }, especes: { a: 2 } }, 'a'), 3 + 8 + 3 + 10 + 6 + 6 + 4 + 3);
});

test('Ex Libris : œuvres majeures à 15, 9, 4 (exemple de la règle), égalités arrondies au-dessus, variété × 3, thème × 2', () => {
  assert.deepEqual(tablee('ex-libris', 'majeures', { a: 10, b: 9, c: 8, d: 7 }), [15, 9, 4, 0]);
  assert.deepEqual(tablee('ex-libris', 'majeures', { a: 10, b: 8, c: 8, d: 7 }), [15, 7, 7, 0]);
  assert.equal(pts('ex-libris', 'variete', { a: 5 }), 15);
  assert.equal(pts('ex-libris', 'interdits', { a: 13 }), -13);
  assert.equal(pts('ex-libris', 'theme', { a: 14 }), 28);
  assert.equal(pts('ex-libris', 'stabilite', { a: 12 }), 12);
});

test('Bataille pour Rokugan : fleurs, jetons visibles, 5 par territoire', () => {
  assert.equal(somme('bataille-pour-rokugan', { fleurs: { a: 14 }, jetons: { a: 6 }, territoires: { a: 2 }, objectif: { a: 5 }, bonus: { a: 3 } }, 'a'), 38);
});

test('Ohanami : exemple de la règle (157 points), cerisiers de 1 à 120', () => {
  assert.equal(somme('ohanami', { b1: { a: 4 }, b2: { a: 6 }, v2: { a: 7 }, b3: { a: 6 }, v3: { a: 8 }, gris: { a: 4 }, roses: { a: 6 } }, 'a'), 157);
  assert.deepEqual([0, 1, 2, 7, 14, 15, 18].map((n) => pts('ohanami', 'roses', { a: n })), [0, 1, 3, 28, 105, 120, 120]);
});

test('Caverna : Caverne contre Caverne et Challengers! s’additionnent', () => {
  assert.equal(somme('caverna-caverne-contre-caverne', { tuiles: { a: 38 }, or: { a: 9 } }, 'a'), 47);
  assert.equal(somme('challengers', { trophees: { a: 21 }, cartes: { a: 12 }, finale: { a: 4 } }, 'a'), 37);
});

// Séance 40 : lot 5, lignes 374 à 393.
test('Merchants Cove : icônes de faction × aventuriers de la halle, corruption × repaire en moins', () => {
  assert.equal(somme('merchants-cove', { piste: { a: 64 }, h1: { a: 5 }, i1: { a: 2 }, h2: { a: 3 }, i2: { a: 1 }, repaire: { a: 4 }, corruption: { a: 3 } }, 'a'), 64 + 10 + 3 - 12);
});

test('Wallenstein : majorités à 3, 2 et 1, un point de moins à égalité', () => {
  assert.equal(somme('wallenstein', { an1: { a: 14 }, comtes: { a: 9 }, batiments: { a: 7 }, p1: { a: 2 }, p2: { a: 1 }, e1: { a: 1 }, e2: { a: 2 }, c1: { a: 1 } }, 'a'), 14 + 9 + 7 + 6 + 2 + 2 + 2 + 1);
});

test('Clinic : médecins à 5, 4, 3, 2, patients restants à -8, -6, -4, -2, 1 de moins par 3 temps', () => {
  assert.equal(somme('clinic-deluxe-edition', { piste: { a: 80 }, rouges: { a: 1 }, oranges: { a: 2 }, jaunes: { a: 1 }, blancs: { a: 1 }, infirmieres: { a: 3 }, salles: { a: 20 }, batiments: { a: 2 } }, 'a'), 80 + 5 + 8 + 3 + 2 + 3 + 20 + 16);
  assert.equal(somme('clinic-deluxe-edition', { prouges: { a: 1 }, poranges: { a: 1 }, pjaunes: { a: 1 }, pblancs: { a: 1 }, temps: { a: 11 } }, 'a'), -23);
});

test('Unfair : barème des attractions de 1 à 25 icônes, pièces par 2, plans ratés à -10', () => {
  assert.deepEqual([0, 1, 5, 6, 10, 15, 25, 30].map((n) => pts('unfair', 'a1', { a: n })), [0, 5, 20, 25, 55, 115, 310, 310]);
  assert.equal(pts('unfair', 'rates', { a: 2 }), -20);
  assert.equal(pts('unfair', 'pieces', { a: 7 }), 3);
});

test('Parade : le plus bas gagne, la majorité compte ses cartes, deux d’avance à deux joueurs', () => {
  assert.equal(fiche('parade').sens, 'bas');
  const v = { v1: { a: 21, b: 12 }, n1: { a: 4, b: 2 }, v2: { a: 9, b: 5 }, n2: { a: 2, b: 1 } };
  assert.deepEqual(['a', 'b'].map((q) => somme('parade', v, q)), [4 + 9, 12 + 5]);
});

test('Un monde sans fin et Gentes : ressources, or, cubes et sabliers', () => {
  assert.equal(somme('un-monde-sans-fin', { piste: { a: 41 }, materiaux: { a: 3 }, or: { a: 5 } }, 'a'), 46.5);
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('gentes', 'sabliers', { a: n })), [0, -2, -4, -8, -16, -16]);
  assert.equal(somme('gentes', { piste: { a: 70 }, main: { a: 4 }, injouables: { a: 3 }, pieces: { a: 28 }, cubes: { a: 5 } }, 'a'), 70 + 4 - 3 + 2 + 2);
});

test('Panamax : actions au cours du marché, 15 dollars par renflouement', () => {
  assert.equal(somme('panamax', { argent: { a: 60 }, conseillers: { a: 20 }, k1: { a: 9 }, x1: { a: 3 }, k2: { a: 6 }, x2: { a: 1 }, renflouements: { a: 2 } }, 'a'), 60 + 20 + 27 + 6 - 30);
});

test('Coffee Roaster : arômes 1, 3, 6, 10, grains identiques, défauts, tasse incomplète', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('coffee-roaster', 'aromes', { a: n })), [0, 1, 3, 6, 10]);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 9].map((n) => pts('coffee-roaster', 'grains', { a: n })), [0, 1, 2, 3, 4, 5, 5]);
  assert.equal(somme('coffee-roaster', { avant: { a: 31 }, torrefaction: { a: 10 }, aromes: { a: 3 }, grains: { a: 5 }, brules: { a: 2 }, defauts: { a: 1 }, sans: { a: 0 }, vide: { a: 1 } }, 'a'), 31 + 10 + 6 + 3 - 2 - 2 - 5);
});

test('Tammany Hall : 2 points à chaque premier ex æquo d’une communauté, calomnies à 1', () => {
  assert.deepEqual(tablee('tammany-hall', 'irlandais', { a: 4, b: 4, c: 1 }), [2, 2, 0]);
  assert.deepEqual(tablee('tammany-hall', 'italiens', { a: 0, b: 0, c: 0 }), [0, 0, 0]);
  assert.equal(pts('tammany-hall', 'calomnies', { a: 2 }), 2);
});

test('Caylus 1303, Luxor et Cerebria : or, collections, fragments', () => {
  assert.equal(somme('caylus-1303', { prestige: { a: 52 }, or: { a: 3 } }, 'a'), 58);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => pts('luxor', 'collections', { a: n })), [0, 3, 7, 12, 18, 25, 33, 42, 52, 52]);
  assert.equal(somme('luxor', { sarco5: { a: 1 }, sarco3: { a: 1 }, cles: { a: 2 } }, 'a'), 10);
  assert.equal(somme('cerebria', { roue: { a: 17 }, mineurs: { a: 2 }, majeurs: { a: 1 }, faite: { a: 1 } }, 'a'), 17 + 6 + 5 + 4);
});

test('Dinosaur World : morts en trop sur le parc le plus sûr, 3 de plus au-delà de 10', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7, 12, 13, 14].map((n) => pts('dinosaur-world', 'morts', { a: n, b: 2 })), [0, -1, -1, -2, -3, -5, -15, -18, -21]);
  assert.equal(pts('dinosaur-world', 'pieces', { a: 14 }), 2);
});

test('Shipyard, Roam et Super Motherload s’additionnent', () => {
  assert.equal(somme('shipyard', { piste: { a: 48 }, vert: { a: 14 }, bleu: { a: 16 }, employes: { a: 3 } }, 'a'), 81);
  assert.equal(somme('roam', { cartes: { a: 27 }, artefacts: { a: 3 }, avantposte: { a: 1 } }, 'a'), 33);
  assert.equal(somme('super-motherload', { pilotes: { a: 30 }, succes: { a: 9 }, artefacts: { a: 3 } }, 'a'), 42);
});

// Séance 41 : lot 5, lignes 394 à 413 (sauf 400 et 401), puis 368 et 387.
test('Scarface 1920 : argent, commerces à 3, niveaux d’associé à 2', () => {
  assert.equal(somme('scarface-1920', { argent: { a: 31 }, commerces: { a: 5 }, associes: { a: 9 }, autres: { a: 4 } }, 'a'), 31 + 15 + 18 + 4);
});

test('Black Angel : exemple de la règle (48 points), 5 objets restants font 2 points', () => {
  assert.equal(somme('black-angel', { piste: { a: 34 }, avancees: { a: 12 }, restes: { a: 5 } }, 'a'), 48);
});

test('Container : les trois joueurs de l’exemple de la règle (55, 62 et 71 dollars)', () => {
  assert.equal(somme('container', { argent: { a: 8 }, ile: { a: 46 }, navire: { a: 4 }, prets: { a: 1 } }, 'a'), 55);
  assert.equal(somme('container', { argent: { a: 51 }, ile: { a: 5 }, port: { a: 3 } }, 'a'), 62);
  assert.equal(somme('container', { argent: { a: 36 }, ile: { a: 26 }, navire: { a: 3 } }, 'a'), 71);
});

test('Outlive : exemple de la règle (30 points), salles pleines de 0 à 17', () => {
  assert.equal(somme('outlive', { survivants: { a: 15 }, evenements: { a: 5 }, equipements: { a: 6 }, paires: { a: 2 }, salles: { a: 4 }, radio: { a: -2 } }, 'a'), 30);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => pts('outlive', 'salles', { a: n })), [0, 0, 1, 2, 4, 7, 11, 17]);
});

test('Tang Garden : paires à 6, ponts à 2, pavillons à 12 et 6 partagés, arbres au carré', () => {
  assert.equal(somme('tang-garden', { faune: { a: 1 }, ponts: { a: 3 }, arbres1: { a: 1 } }, 'a'), 13); // exemple de la règle
  assert.deepEqual(tablee('tang-garden', 'pavillons', { a: 3, b: 3, c: 1 }), [9, 9, 0]);
  assert.deepEqual(tablee('tang-garden', 'pavillons', { a: 3, b: 2, c: 2 }), [12, 3, 3]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('tang-garden', 'arbres2', { a: n })), [0, 1, 4, 9, 16, 25]);
});

test('Among the Stars : exemple de la règle (79 points)', () => {
  assert.equal(somme('among-the-stars', { piste: { a: 63 }, objectifs: { a: 5 }, jaunes: { a: 7 }, reacteurs: { a: 3 }, credits: { a: 5 } }, 'a'), 79);
});

test('Spyrium : une technique ne dépasse jamais 7 points', () => {
  assert.deepEqual([3, 7, 11].map((n) => pts('spyrium', 'tspyrium', { a: n })), [3, 7, 7]);
  assert.deepEqual([5, 14, 21].map((n) => pts('spyrium', 'targent', { a: n })), [2, 7, 7]);
  assert.equal(somme('spyrium', { piste: { a: 41 }, batiments: { a: 27 }, tbatiments: { a: 5 }, touvriers: { a: 8 } }, 'a'), 41 + 27 + 5 + 7);
});

test('Red Rising : flotte au barème, institut selon le rang, cartes en trop à -10', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => pts('red-rising', 'flotte', { a: n })), [0, 1, 3, 6, 10, 15, 21, 28, 34, 39, 43]);
  assert.deepEqual(tablee('red-rising', 'institut', { a: 10, b: 10, c: 5, d: 2 }), [40, 40, 10, 2]);
  assert.deepEqual(tablee('red-rising', 'institut', { a: 6, b: 2 }), [24, 2]);
  assert.equal(somme('red-rising', { cartes: { a: 180 }, flotte: { a: 5 }, helium: { a: 4 }, souverain: { a: 1 }, institut: { a: 3 }, trop: { a: 2 } }, 'a'), 180 + 15 + 12 + 10 + 12 - 20);
});

test('DinoGenics : espèces à 3, crédits par 3, ADN par 2, scandales à -6', () => {
  assert.equal(somme('dinogenics', { jeu: { a: 90 }, installations: { a: 8 }, carnivores: { a: 2 }, herbivores: { a: 4 }, especes: { a: 5 }, credits: { a: 7 }, adn: { a: 5 }, scandales: { a: 2 } }, 'a'), 90 + 8 + 6 + 8 + 15 + 2 + 2 - 12);
});

test('Vasco da Gama : 1 point par 3 réaux, 3 par navire à capitaine', () => {
  assert.equal(somme('vasco-da-gama', { piste: { a: 50 }, reaux: { a: 10 }, capitaines: { a: 2 } }, 'a'), 59);
});

test('Up Front : hommes × portée par groupe, portée négative comprise, puis les pertes adverses', () => {
  assert.equal(somme('up-front', { pa: { a: 4 }, ha: { a: 3 }, pb: { a: -1 }, hb: { a: 2 }, tues: { a: 3 }, blesses: { a: 2 }, prisonniers: { a: 1 }, canons: { a: 1 }, blindes: { a: 1 }, force: { a: 7 } }, 'a'), 12 - 2 + 6 + 2 + 5 + 6 + 10 + 7);
});

test('Palm Island et Thunderstone s’additionnent', () => {
  assert.equal(somme('palm-island', { cartes: { a: 31 }, avantpostes: { a: 4 } }, 'a'), 35);
  assert.equal(somme('thunderstone', { monstres: { a: 21 }, heros: { a: 8 }, pierre: { a: 3 }, autres: { a: 2 } }, 'a'), 34);
});

test('Scoville : exemple de la règle (45 points)', () => {
  assert.equal(somme('scoville', { marche: { a: 8 }, recettes: { a: 21 }, plaques: { a: 7 }, bonus: { a: 1 }, argent: { a: 17 } }, 'a'), 45);
});

test('Reef Encounter : exemple de la règle (18, 23, 20 et 20 points)', () => {
  const cours = { gris: 2, rose: 3, orange: 2, blanc: 3, jaune: 5 };
  const lire = (mange) => somme('reef-encounter', Object.fromEntries(Object.entries(cours).flatMap(([k, v]) => [[`v-${k}`, { a: v }], [k, { a: mange[k] ?? 0 }]])), 'a');
  assert.deepEqual([{ gris: 2, blanc: 3, jaune: 1 }, { rose: 1, jaune: 4 }, { orange: 4, blanc: 4 }, { gris: 3, rose: 3, jaune: 1 }].map(lire), [18, 23, 20, 20]);
});

test('Merchants of the Dark Road : le plus bas des pièces et du prestige, puis points et dés', () => {
  assert.equal(somme('merchants-of-the-dark-road', { pieces: { a: 12 }, prestige: { a: 9 }, pv: { a: 2 }, des: { a: 1 } }, 'a'), 12);
  assert.equal(somme('merchants-of-the-dark-road', { pieces: { a: 7 }, prestige: { a: 9 } }, 'a'), 7);
});

test('Fungi : saveur par champignon, beurre à 3, cidre à 5', () => {
  assert.equal(pts('fungi', 'c3', { a: 4 }), 12); // exemple de la règle : quatre bolets
  assert.equal(somme('fungi', { c1: { a: 5 }, c2: { a: 4 }, c3: { a: 4 }, c4: { a: 4 }, c6: { a: 3 }, beurre: { a: 2 }, cidre: { a: 1 } }, 'a'), 5 + 8 + 12 + 16 + 18 + 6 + 5);
});

test('Thunderstone répond aussi à Advance et au Pic du dragon, dans une seule tuile', () => {
  assert.match(fiche('thunderstone').alias, /Advance/);
  assert.match(fiche('thunderstone').alias, /Dragonspire/);
  assert.equal(catalogue.filter((j) => j.id.startsWith('thunderstone')).length, 2); // Thunderstone Quest garde la sienne
});

// Séance 42 : fin du lot 5, lignes 400, 401, 412, puis 414 à 427.
test('Rurik : guerre à 3 pour le premier et 1 pour le deuxième, égalité en tête sans deuxième', () => {
  assert.deepEqual(tablee('rurik', 'guerre', { a: 4, b: 4, c: 2 }), [3, 3, 0]);
  assert.deepEqual(tablee('rurik', 'guerre', { a: 4, b: 2, c: 2 }), [3, 1, 1]);
  assert.equal(somme('rurik', { regne: { a: 8 }, construction: { a: 5 }, commerce: { a: 1 }, dessein: { a: 1 }, exploits: { a: 3 } }, 'a'), 19);
});

test('Nightmare Productions : films, prix à 5 et à 10, millions restants, et ses anciens titres', () => {
  assert.equal(somme('nightmare-productions', { films: { a: 47 }, prix5: { a: 2 }, prix10: { a: 1 }, argent: { a: 6 } }, 'a'), 47 + 10 + 10 + 6);
  for (const t of [/Traumfabrik/, /Dream Factory/, /Hollywood Blockbuster/]) assert.match(fiche('nightmare-productions').alias, t);
});

test('Grove : l’écureuil coûte 1, plus 1 par dé voisin', () => {
  assert.deepEqual([0, 1, 4].map((n) => pts('grove', 'ecureuil', { a: n })), [-1, -2, -5]);
  assert.equal(somme('grove', { verts: { a: 18 }, oranges: { a: 21 }, citrons: { a: 14 }, ecureuil: { a: 2 }, recettes: { a: 5 } }, 'a'), 55);
});

test('Coffee Traders : coopératives à 16, 8, 4, partagées à l’arrondi supérieur, sans troisième à trois joueurs', () => {
  assert.deepEqual(tablee('coffee-traders', 'c1', { a: 5, b: 3, c: 3, d: 1 }), [16, 6, 6, 0]);
  assert.deepEqual(tablee('coffee-traders', 'c1', { a: 5, b: 5, c: 5, d: 1 }), [10, 10, 10, 0]);
  assert.deepEqual(tablee('coffee-traders', 'c1', { a: 5, b: 4, c: 2 }), [16, 8, 0]);
  assert.equal(somme('coffee-traders', { a2: { a: 1 }, a3: { a: 1 }, a6: { a: 2 }, a7: { a: 1 }, camions: { a: 2 }, penalites: { a: 1 } }, 'a'), 3 + 7 + 12 + 4 + 6 - 3);
});

test('Hyperborea : fantômes à 1, 3, 6 puis 1 de plus, hexagones à 1, 2 et 4', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('hyperborea', 'fantomes', { a: n })), [0, 1, 3, 6, 7, 9]);
  assert.equal(somme('hyperborea', { gemmes: { a: 11 }, objectifs: { a: 1 }, patries: { a: 3 }, confins: { a: 2 }, centre: { a: 1 } }, 'a'), 11 + 2 + 3 + 4 + 4);
});

test('Botanik : exemple de la règle (14 points)', () => {
  assert.equal(somme('botanik', { groupes: { a: 7 }, fleurs: { a: 7 } }, 'a'), 14);
});

test('Carcassonne : La Cité, exemples de la règle (intendant à 6, garde à 9)', () => {
  assert.equal(pts('carcassonne-la-cite', 'marches', { a: 3 }), 6);
  assert.equal(somme('carcassonne-la-cite', { publics: { a: 3 }, historiques: { a: 1 } }, 'a'), 9);
});

test('DC Comics Deck-Building Game : Suicide Squad au carré, faiblesses à -1', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('dc-comics-deck-building-game', 'squad', { a: n })), [0, 1, 4, 9, 16, 25, 36]);
  assert.equal(somme('dc-comics-deck-building-game', { cartes: { a: 20 }, vilains: { a: 11 }, squad: { a: 3 }, faiblesses: { a: 2 } }, 'a'), 38);
});

test('Skulls of Sedlec : exemples de la règle (rois 8, prêtres 8, amants 12, criminels 4)', () => {
  const v = { rois: { a: 8 }, pretres: { a: 4 }, amants: { a: 2 }, criminels: { a: 2 } };
  assert.deepEqual(Object.keys(v).map((l) => pts('skulls-of-sedlec', l, v[l])), [8, 8, 12, 4]);
  assert.equal(pts('skulls-of-sedlec', 'paysans', { a: 3 }), 3);
});

test('Akrotiri, Tiny Epic Dinosaurs et Yedo : drachmes par 10, sommes, carte Chantage à 2', () => {
  assert.equal(somme('akrotiri', { temples: { a: 24 }, objectif: { a: 8 }, drachmes: { a: 27 } }, 'a'), 34);
  assert.equal(somme('tiny-epic-dinosaurs', { contrats: { a: 14 }, dinosaures: { a: 9 }, uniques: { a: 5 }, recherches: { a: 3 } }, 'a'), 31);
  assert.equal(somme('yedo', { piste: { a: 40 }, bonus: { a: 6 }, chantage: { a: 1 } }, 'a'), 48);
});

test('Pictomania et Nokosu Dice en quatre manches, Star Trek : Fleet Captains à 10 points, 1989 à deux', () => {
  for (const id of ['pictomania', 'nokosu-dice']) assert.deepEqual([fiche(id).gabarit, fiche(id).nbManches], ['manches', 4]);
  assert.deepEqual([fiche('star-trek-fleet-captains').gabarit, fiche('star-trek-fleet-captains').seuil], ['seuil', 10]);
  assert.deepEqual(fiche('1989-l-aube-de-la-liberte').joueurs, [2, 2]);
});

// Séance 43 : lot 6, lignes 428 à 451, sauf la 450.
test('Union Pacific : actions UP à 10, 8, 6, 4, 2 puis 15 et 20 en tête, partagées à l’arrondi inférieur', () => {
  assert.deepEqual(tablee('union-pacific', 'u3', { a: 4, b: 4, c: 4 }), [12, 12, 12]); // exemple de la règle : trois ex æquo en tête au troisième dividende
  assert.deepEqual(tablee('union-pacific', 'u2', { a: 5, b: 3, c: 2, d: 1, e: 0 }), [10, 8, 6, 4, 0]);
  assert.equal(somme('union-pacific', { c1: { a: 7, b: 3 }, c2: { a: 11, b: 9 }, u2: { a: 2, b: 1 }, u4: { a: 3, b: 6 } }, 'a'), 7 + 11 + 10 + 16);
});

test('Faiyum : la catastrophe rapporte selon l’ordre de départ et le nombre de joueurs', () => {
  assert.deepEqual(tablee('faiyum', 'depart', { a: 2, b: 1 }), [0, 6]);
  assert.deepEqual(tablee('faiyum', 'depart', { a: 2, b: 1, c: 3 }), [6, 10, 0]);
  assert.deepEqual(tablee('faiyum', 'depart', { a: 4, b: 1, c: 3, d: 2 }), [0, 10, 3, 6]);
  assert.deepEqual(tablee('faiyum', 'depart', { a: 4, b: 1, c: 3, d: 2, e: 5 }), [1, 10, 3, 6, 0]);
  assert.deepEqual(tablee('faiyum', 'depart', { a: 1 }), [0]); // en solo, personne à devancer
});

test('Call to Adventure : icônes de récit à 2, 4 et 8, corruption signée', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('call-to-adventure', 'justice', { a: n })), [0, 0, 2, 4, 8, 8]);
  assert.equal(somme('call-to-adventure', { destin: { a: 14 }, nature: { a: 3 }, arcanes: { a: 5 }, xp: { a: 2 }, heros: { a: 3 }, corruption: { a: -4 }, carte: { a: 6 } }, 'a'), 14 + 4 + 8 + 2 + 3 - 4 + 6);
});

test('Rolling Realms : une étoile par étoile, un dixième par ressource restante', () => {
  const v = { e1: { a: 11 }, r1: { a: 3 }, e2: { a: 9 }, r2: { a: 0 }, e3: { a: 12 }, r3: { a: 4 } };
  assert.equal(sommeLignes(fiche('rolling-realms').lignes, v, 'a', ['a']), 32.7);
});

test('Les Palais de Carrara : objets à 3, coût des bâtiments, 1 point par 5 pièces', () => {
  assert.equal(somme('les-palais-de-carrara', { piste: { a: 41 }, objets: { a: 6 }, batiments: { a: 22 }, pieces: { a: 14 } }, 'a'), 41 + 18 + 22 + 2);
});

test('Kingdomino Origins : totems à 3, 4, 5 et 6, primes de 10 et de 5', () => {
  assert.deepEqual(['mammouth', 'poisson', 'champignon', 'silex', 'empire', 'habilis'].map((l) => pts('kingdomino-origins', l, { a: 1 })), [3, 4, 5, 6, 10, 5]);
  assert.equal(somme('kingdomino-origins', { domaines: { a: 38 }, ressources: { a: 4 }, silex: { a: 1 }, poisson: { a: 0 } }, 'a'), 48);
});

test('Adrenaline : la piste des tirs mortels rapporte 8, 6, 4, 2, 1 selon la place', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('adrenaline', 'tirs', { a: n })), [0, 8, 6, 4, 2, 1]);
  assert.equal(somme('adrenaline', { jetons: { a: 31 }, plateaux: { a: 6 }, tirs: { a: 2 } }, 'a'), 43);
});

test('Tidal Blades : places à 3, 2, 1 partagées à l’arrondi inférieur, buts secrets à 7 ou 10', () => {
  assert.deepEqual(tablee('tidal-blades', 'place', { a: 9, b: 9, c: 4, d: 2 }), [2, 2, 1, 0]); // exemple de la règle
  assert.equal(somme('tidal-blades', { defis: { a: 21 }, cadrans: { a: 13 }, avancee: { a: 8 }, touches: { a: 5 }, difficile: { a: 1 } }, 'a'), 57);
});

test('Genoa et Tinners’ Trail : marqueurs à 10 ducats, quatre tours d’investissements', () => {
  assert.equal(somme('genoa', { ducats: { a: 345 }, marqueurs: { a: 4 }, contrats: { a: 110 } }, 'a'), 495);
  assert.equal(somme('tinners-trail', { t1: { a: 40 }, t2: { a: 35 }, t3: { a: 16 }, t4: { a: 10 } }, 'a'), 101); // exemple de la règle : bleu à 101
});

test('Meeple Circus : acrobates à 1, vedettes doublées au dernier acte', () => {
  assert.equal(somme('meeple-circus', { a1: { a: 4 }, r1: { a: 3 }, d1: { a: 6 }, v1: { a: 2 }, a3: { a: 5 }, vedettes: { a: 4 }, defis: { a: 5 } }, 'a'), 4 + 3 + 6 + 2 + 5 + 8 + 5);
});

test('Santa Monica : les trois tuiles Objectif', () => {
  assert.deepEqual(tablee('santa-monica', 'b3', { a: 3, b: 1, c: 0 }), [-4, -2, 0]);
  assert.equal(somme('santa-monica', { cartes: { a: 30 }, pas: { a: 6 }, b1: { a: 4 }, b2: { a: 5 } }, 'a'), 30 + 6 + 8 + 10);
  assert.equal(somme('santa-monica', { v1: { a: 3 }, v2: { a: 2 }, v3: { a: 2 } }, 'a'), 9 + 6 - 2);
  assert.equal(somme('santa-monica', { o1: { a: 9 }, o2: { a: 4 }, o3: { a: 3 }, o4: { a: 5 } }, 'a'), 9 + 4 + 3 - 2);
});

test('Les Basses Terres : digues et moutons multipliés par leur valeur, cartes par deux', () => {
  assert.equal(somme('les-basses-terres', { 'v-digue': { a: 3 }, digues: { a: 11 }, 'v-mouton': { a: 4 }, moutons: { a: 9 }, batiments: { a: 14 }, pieces: { a: 5 }, ressources: { a: 5 }, dette: { a: 2 } }, 'a'), 33 + 36 + 14 + 5 + 2 - 2);
});

test('Era : Medieval Age, bâtiments par valeur, plus grande enceinte à 10 pour chaque ex æquo', () => {
  assert.deepEqual(tablee('era-medieval-age', 'enceinte', { a: 24, b: 24, c: 9 }), [10, 10, 0]);
  assert.equal(somme('era-medieval-age', { b1: { a: 7 }, b2: { a: 2 }, b3: { a: 1 }, b4: { a: 2 }, b5: { a: 1 }, marche: { a: 6 }, des: { a: 8 }, culture: { a: 12 }, premier: { a: 1 }, cranes: { a: 9 } }, 'a'), 7 + 4 + 3 + 8 + 5 + 6 + 8 + 12 + 5 - 9);
});

test('Pictures en cinq manches, Spyfall manche par manche, 13 Days à deux', () => {
  assert.deepEqual([fiche('pictures').gabarit, fiche('pictures').nbManches], ['manches', 5]);
  assert.deepEqual([fiche('spyfall').gabarit, fiche('spyfall').nbManches], ['manches', undefined]);
  assert.deepEqual(fiche('13-days').joueurs, [2, 2]);
});

test('rééditions du lot 6 : Small World of Warcraft, Container, Here I Stand et Yedo répondent à leur titre', () => {
  assert.match(fiche('small-world').alias, /Warcraft/);
  assert.match(fiche('small-world').alias, /Underground/);
  assert.match(fiche('container').alias, /Jumbo/);
  assert.match(fiche('here-i-stand').alias, /500th/);
  assert.match(fiche('yedo').alias, /Deluxe Master Set/);
  assert.equal(catalogue.some((j) => j.id === 'small-world-of-warcraft'), false);
});

test('Yspahan et Coffee Traders acceptent deux joueurs, comme le fichier de Yanis l’indique', () => {
  assert.deepEqual(fiche('yspahan').joueurs, [2, 4]);
  assert.deepEqual(fiche('coffee-traders').joueurs, [2, 5]);
});

// Séance 44 : lot 6, ligne 450, puis 452 à 475 (sauf 458 et 464).
test('Orchard : dés à 1, 3, 6 et 10, fruits pourris à -3, en solitaire', () => {
  assert.equal(somme('orchard', { d1: { a: 3 }, d3: { a: 4 }, d6: { a: 3 }, d10: { a: 1 }, pourris: { a: 2 } }, 'a'), 3 + 12 + 18 + 10 - 6);
  assert.deepEqual(fiche('orchard').joueurs, [1, 1]);
});

test('Comic Hunters : pistes à 15, 12, 8, 3, égalités partagées à l’arrondi inférieur', () => {
  assert.deepEqual(tablee('comic-hunters', 'h1', { a: 6, b: 4, c: 3, d: 1 }), [15, 12, 8, 3]);
  assert.deepEqual(tablee('comic-hunters', 'h2', { a: 6, b: 4, c: 4 }), [15, 7, 7]); // exemple de la règle : (12 + 3) / 2 = 7
  assert.deepEqual(tablee('comic-hunters', 'h3', { a: 2, b: 5 }), [8, 15]);
});

test('Botswana et Linko : manche par manche, nombre de manches libre', () => {
  for (const id of ['botswana', 'linko']) assert.deepEqual([fiche(id).gabarit, fiche(id).nbManches, fiche(id).joueurs], ['manches', undefined, [2, 5]]);
});

test('Habitats et Signorie : de simples sommes', () => {
  assert.equal(somme('habitats', { piste: { a: 5 }, but3: { a: 6 }, animaux: { a: 20 }, fleurs: { a: 4 }, tours: { a: 6 }, touristes: { a: 5 }, routes: { a: 3 } }, 'a'), 49);
  // exemple de la règle : rangées à 9 et 9, puis 4, 4 et 6 pour les pions restés sur les pistes
  assert.equal(somme('signorie', { piste: { a: 60 }, politique: { a: 9 }, clerge: { a: 9 }, militaire: { a: 0 }, mariages: { a: 0 }, carrieres: { a: 14 } }, 'a'), 92);
});

test('Les Aventuriers du Rail : Londres, quartiers en plus et billets ratés en moins', () => {
  assert.equal(somme('les-aventuriers-du-rail-londres', { piste: { a: 28 }, reussis: { a: 13 }, rates: { a: 4 }, quartiers: { a: 6 } }, 'a'), 43);
});

test('Thunder Alley : une ligne par voiture, six au plus', () => {
  assert.equal(somme('thunder-alley', { v1: { a: 30 }, v2: { a: 22 }, v3: { a: 9 }, meneur: { a: 4 } }, 'a'), 65);
  assert.equal(fiche('thunder-alley').lignes.filter((l) => /^v\d$/.test(l.id)).length, 6);
  assert.deepEqual(fiche('thunder-alley').joueurs, [2, 7]);
});

test('Les Châteaux de Bourgogne : Le Jeu de Cartes, trios et séries d’animaux', () => {
  // exemple de la règle : 3 moutons, 2 vaches, 1 poule, soit une série de trois et une de deux
  assert.equal(somme('les-chateaux-de-bourgogne-le-jeu-de-cartes', { a3: { a: 1 }, a2: { a: 1 } }, 'a'), 3);
  assert.equal(somme('les-chateaux-de-bourgogne-le-jeu-de-cartes', { batiments: { a: 2 }, paturages: { a: 1 }, cloitres: { a: 1 }, trios: { a: 9 }, a4: { a: 1 }, premier: { a: 1 } }, 'a'), 6 + 4 + 6 + 9 + 4 + 1);
});

test('Manila : parts à leur cours, 15 de moins par part gagée', () => {
  assert.equal(somme('manila', { argent: { a: 40 }, p10: { a: 1 }, p20: { a: 1 }, gages: { a: 1 } }, 'a'), 55);
  assert.equal(somme('manila', { argent: { a: 12 }, p5: { a: 2 }, p30: { a: 3 } }, 'a'), 112);
});

test('Tiny Epic Quest : barèmes de la carte Manche, négatifs en bas', () => {
  const tous = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual(tous.map((n) => pts('tiny-epic-quest', 'sorts', { a: n })), [-4, -2, -1, 1, 2, 4, 6, 8, 10, 13, 16]);
  assert.deepEqual(tous.map((n) => pts('tiny-epic-quest', 'quetes', { a: n })), [-3, -1, 1, 3, 6, 8, 12, 16, 20, 25, 30]);
  assert.deepEqual(tous.map((n) => pts('tiny-epic-quest', 'gobelins', { a: n })), [-2, 1, 3, 6, 8, 12, 16, 20, 25, 30, 35]);
  assert.equal(pts('tiny-epic-quest', 'legendaires', { a: 2 }), 8);
});

test('Gold West : groupe à 2 par bâtiment, camps recherchés à -1 ou -1 par 2', () => {
  assert.equal(somme('gold-west', { piste: { a: 50 }, groupe: { a: 6 }, terrains: { a: 17 }, boomtown: { a: 9 }, tete: { a: 4 } }, 'a'), 84);
  assert.equal(pts('gold-west', 'second', { a: 3 }), -1);
});

test('Little Town : 1 point par 3 pièces, le château et la tour à la fin', () => {
  assert.equal(somme('little-town', { piste: { a: 31 }, retenus: { a: 5 }, pieces: { a: 8 } }, 'a'), 38);
});

test('Louis XIV : missions à 5, blasons à 1, une prime par symbole à chaque ex æquo', () => {
  assert.deepEqual(tablee('louis-xiv', 's1', { a: 3, b: 3, c: 1 }), [1, 1, 0]);
  assert.deepEqual(tablee('louis-xiv', 's6', { a: 0, b: 0 }), [0, 0]);
  assert.equal(somme('louis-xiv', { missions: { a: 6 }, blasons: { a: 11 }, s1: { a: 3 }, s2: { a: 2 } }, 'a'), 43);
});

test('Calimala : cinq cartes de décompte à 5, 3 et 1', () => {
  assert.deepEqual(tablee('calimala', 'c1', { a: 4, b: 2, c: 1, d: 0 }), [5, 3, 1, 0]);
  assert.deepEqual(tablee('calimala', 'c5', { a: 2, b: 2, c: 1 }), [4, 4, 1]);
  assert.deepEqual(fiche('calimala').joueurs, [3, 5]);
});

test('Homesteaders : 2 points par or, bétail ou cuivre, dettes à -1, -2, -3...', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('homesteaders', 'dettes', { a: n })), [0, -1, -3, -6, -10, -15]); // exemple de la règle : cinq dettes, -15
  assert.equal(somme('homesteaders', { jetons: { a: 18 }, batiments: { a: 22 }, primes: { a: 6 }, biens: { a: 4 }, dettes: { a: 2 } }, 'a'), 51);
});

test('Riverboat : port entier en tête, moitié arrondie au-dessus sinon, agents à 20, 10, 5', () => {
  assert.equal(pts('riverboat', 'tete', { a: 19 }), 19); // exemple de la règle : Annabelle, 19 ou 10
  assert.equal(pts('riverboat', 'port', { a: 19 }), 10);
  assert.deepEqual(tablee('riverboat', 'agents', { a: 5, b: 3, c: 1, d: 0 }), [20, 10, 5, 0]);
  assert.equal(somme('riverboat', { piste: { a: 70 }, pieces: { a: 3 }, couleurs: { a: 2 }, domaine: { a: 1 }, port: { a: 7 }, agents: { a: 2 } }, 'a'), 70 + 3 + 14 + 2 + 4 + 20);
});

test('Cat Lady : jouets, herbe à chat selon les chats nourris, costumes partagés', () => {
  assert.equal(somme('cat-lady', { j3: { a: 1 }, j2: { a: 1 }, j1: { a: 1 } }, 'a'), 9); // exemple de la règle : Kat, 5 + 3 + 1
  const herbe = (n, chats) => sommeLignes(fiche('cat-lady').lignes, { herbe: { a: n }, nourris: { a: chats } }, 'a', ['a']);
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => herbe(n, 5)), [0, 0, 5, 5, 10, 10]);
  assert.equal(pts('cat-lady', 'seule', { a: 1 }), -2);
  assert.deepEqual(tablee('cat-lady', 'costumes', { a: 2, b: 2, c: 1 }), [3, 3, 0]);
  assert.deepEqual(tablee('cat-lady', 'restes', { a: 4, b: 4, c: 1 }), [-2, -2, 0]);
  assert.equal(somme('cat-lady', { chats: { a: 21 }, affames: { a: 2 }, sans: { a: 1 }, jetons: { a: 3 } }, 'a'), 21 - 4 - 2 + 6);
});

test('Maharaja et Wasteland Express ne sont pas au catalogue : pas de points à compter', () => {
  assert.equal(catalogue.some((j) => /maharaja|wasteland/i.test(j.nom)), false);
});

// Séance 45 : lot 6, lignes 458 et 464, puis 477 à 500.
test('Conflict of Heroes, Virgin Queen et Core Worlds : des sommes, pénalités comprises', () => {
  assert.equal(somme('conflict-of-heroes', { pertes: { a: 6 }, objectifs: { a: 9 }, autres: { a: 1 } }, 'a'), 16);
  assert.match(fiche('conflict-of-heroes').alias, /Barbarossa/);
  assert.equal(somme('virgin-queen', { base: { a: 12 }, speciaux: { a: 5 }, bonus: { a: 4 }, malus: { a: 2 } }, 'a'), 19);
  assert.equal(somme('core-worlds', { imprimes: { a: 41 }, bonus: { a: 6 } }, 'a'), 47); // exemple de la règle : Zeus et six chasseurs, 6 de bonus
});

test('Brew Crafters : recettes, étiquettes d’or, premier emprunt à -2 et les suivants à -3', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('brew-crafters', 'emprunts', { a: n })), [0, -2, -5, -8, -11]);
  assert.equal(somme('brew-crafters', { bieres: { a: 38 }, basiques: { a: 3 }, avancees: { a: 4 }, jetons: { a: 11 }, etiquettes: { a: 2 }, collab: { a: 1 }, labo: { a: 5 }, emprunts: { a: 2 } }, 'a'), 38 + 6 + 4 + 11 + 6 + 1 + 5 - 5);
});

test('Pixies : exemple de la règle (40 points à la première manche), zone à 2, 3 puis 4 points par carte', () => {
  assert.equal(somme('pixies', { v1: { a: 21 }, s1: { a: 15 }, x1: { a: 4 }, z1: { a: 4 } }, 'a'), 40);
  assert.deepEqual(['z1', 'z2', 'z3'].map((l) => pts('pixies', l, { a: 5 })), [10, 15, 20]);
});

test('Herbaceous : biscuit à 5 points, herbes non mises en pot à 1', () => {
  assert.equal(somme('herbaceous', { grand: { a: 14 }, petits: { a: 8 }, jardiniere: { a: 10 }, bocal: { a: 12 }, biscuit: { a: 1 }, jardin: { a: 3 } }, 'a'), 14 + 8 + 10 + 12 + 5 + 3);
});

test('Britannia : une ligne par décompte, de trois à cinq joueurs', () => {
  assert.equal(somme('britannia', { t3: { a: 18 }, t5: { a: 6 }, t7: { a: 30 }, t10: { a: 24 }, t13: { a: 41 }, t16: { a: 52 } }, 'a'), 171);
  assert.deepEqual(fiche('britannia').joueurs, [3, 5]);
});

test('Dice Town : exemple de la règle (36 points)', () => {
  assert.equal(somme('dice-town', { pepites: { a: 6 }, dollars: { a: 7 }, sherif: { a: 1 }, magasin: { a: 10 }, titres: { a: 12 } }, 'a'), 36);
});

test('Winner’s Circle : meneur à 100, dernier à -100, tout doublé à la troisième course', () => {
  assert.equal(somme('winners-circle', { g1: { a: 850 }, m1: { a: 2 }, d1: { a: 1 } }, 'a'), 850 + 200 - 100);
  assert.equal(somme('winners-circle', { g3: { a: 500 }, m3: { a: 1 }, d3: { a: 2 } }, 'a'), 1000 + 200 - 400);
});

test('The Castles of Tuscany : piste rouge, restes à 1, cartes Région par trois', () => {
  assert.equal(somme('the-castles-of-tuscany', { piste: { a: 118 }, restes: { a: 4 }, cartes: { a: 8 } }, 'a'), 124);
});

test('Hawaii : irrigation à 1, 3, 6, 10, faces I et II des autres tuiles', () => {
  assert.deepEqual(['i1', 'i2', 'i3', 'i4', 'danse1', 'danse2', 'hutte', 'laka1', 'laka2', 'kanaloa1', 'kanaloa2'].map((l) => pts('hawaii', l, { a: 2 })), [2, 6, 12, 20, 2, 4, 10, 2, 4, 4, 8]);
  assert.equal(somme('hawaii', { piste: { a: 40 }, kahunas: { a: 15 }, i3: { a: 1 }, danse1: { a: 7 } }, 'a'), 68);
});

test('Legacy, Paper Tales, Irish Gauge et Archaeology : des sommes', () => {
  assert.equal(somme('legacy-the-testament-of-duke-de-crecy', { honneur: { a: 24 }, principal: { a: 9 }, mineurs: { a: 4 } }, 'a'), 37); // exemples de la règle : 9 et 4
  assert.equal(somme('paper-tales', { piste: { a: 27 }, batiments: { a: 11 } }, 'a'), 38);
  assert.equal(somme('irish-gauge', { argent: { a: 34 }, actions: { a: 52 } }, 'a'), 86);
  assert.equal(somme('archaeology-the-new-expedition', { talismans: { a: 42 }, pieces: { a: 30 } }, 'a'), 72); // exemple de la règle : Adèle
});

test('Jump Drive et Haggis : manche par manche, jusqu’à 50 et 250 points', () => {
  assert.deepEqual(['jump-drive', 'haggis'].map((id) => [fiche(id).gabarit, fiche(id).seuil, fiche(id).joueurs]), [['manches', 50, [2, 4]], ['manches', 250, [2, 4]]]);
});

test('Age of Industry : 1 point par 5 dollars, dette à -5 par tranche de 10 dollars', () => {
  assert.equal(somme('age-of-industry', { argent: { a: 48 }, industries: { a: 9 }, dettes: { a: 1 } }, 'a'), 9 + 9 - 5);
});

test('Café : les deux exemples de la règle (23 et 15 points)', () => {
  assert.equal(somme('cafe', { cafes: { a: 9 }, moins: { a: 4 }, second: { a: 6 } }, 'a'), 23);
  assert.equal(somme('cafe', { cafes: { a: 9 }, moins: { a: 0 }, second: { a: 6 } }, 'a'), 15);
});

test('Cottage Garden : six cubes et les ruches', () => {
  assert.equal(somme('cottage-garden', { o1: { a: 20 }, o2: { a: 11 }, o3: { a: 0 }, b1: { a: 20 }, b2: { a: 14 }, b3: { a: 2 }, ruches: { a: 2 } }, 'a'), 69);
});

test('World’s Fair 1893 : séries de 5, 4, 3, 2 et 1 catégories à 15, 10, 6, 3 et 1', () => {
  assert.deepEqual(['s5', 's4', 's3', 's2', 's1'].map((l) => pts('worlds-fair-1893', l, { a: 1 })), [15, 10, 6, 3, 1]);
  assert.equal(somme('worlds-fair-1893', { pieces: { a: 9 }, medailles: { a: 14 }, s5: { a: 2 }, s3: { a: 1 }, s1: { a: 2 } }, 'a'), 9 + 14 + 30 + 6 + 2);
});

test('Ecos, Oriflamme et Fallout Shelter ne sont pas au catalogue : rien à calculer à la fin', () => {
  assert.equal(catalogue.some((j) => /^ecos|oriflamme|fallout/i.test(j.nom)), false);
});

// Séance 46 : fin du lot 6 (501 à 512), début du lot 7 (513 à 522).
test('Explorers of the North Sea : séries d’animaux, avant-postes, morts au carré (exemples de la règle)', () => {
  assert.equal(somme('explorers-of-the-north-sea', { a1: { a: 6 }, a2: { a: 3 }, a3: { a: 1 } }, 'a'), 28);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('explorers-of-the-north-sea', 'postes', { a: n })), [0, 2, 5, 9, 14, 20]);
  assert.deepEqual([1, 2, 3, 7].map((n) => pts('explorers-of-the-north-sea', 'morts', { a: n })), [1, 4, 9, 49]);
  assert.equal(somme('explorers-of-the-north-sea', { navires: { a: 3 }, colonies: { a: 11 }, iles: { a: 5 }, capitaine: { a: 6 } }, 'a'), 25);
});

test('Tawantinsuyu : tapisseries à 0, 1, 3, 6, 10, 15, 21, bâtiments à 2, restes à 1', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => pts('tawantinsuyu', 't1', { a: n })), [0, 0, 1, 3, 6, 10, 15, 21]);
  assert.equal(somme('tawantinsuyu', { piste: { a: 80 }, t1: { a: 5 }, t2: { a: 2 }, temple: { a: 12 }, batiments: { a: 4 }, dieux: { a: 3 }, armee: { a: 2 }, restes: { a: 5 } }, 'a'), 80 + 10 + 1 + 12 + 8 + 3 + 2 + 5);
});

test('Flick of Faith : présence à 1, domination à 2 (Freja, 7 points), quatre générations', () => {
  assert.equal(somme('flick-of-faith', { p1: { a: 3 }, d1: { a: 2 } }, 'a'), 7);
  assert.equal(somme('flick-of-faith', { p4: { a: 2 }, d4: { a: 1 }, nombril: { a: 4 } }, 'a'), 8);
});

test('The Speicherstadt : contrats à 5, 8, 11, comptoirs à 2, 5, 9, 14', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('the-speicherstadt', 'comptoirs', { a: n })), [0, 2, 5, 9, 14]);
  assert.equal(somme('the-speicherstadt', { piste: { a: -3 }, petits: { a: 2 }, moyens: { a: 1 }, grands: { a: 1 }, chambre: { a: 7 }, entrepot: { a: 3 }, port: { a: 2 }, eglise: { a: 1 }, michel: { a: 1 }, negociants: { a: 2 } }, 'a'), -3 + 10 + 8 + 11 + 7 + 3 + 2 + 3 + 4 + 2);
});

test('Floriferous : exemple de la règle (39 points), sculptures à 5, 3, 1', () => {
  const v = { arrangements: { bleu: 5 }, desirs: { bleu: 20 }, primes: { bleu: 7 }, pierres: { bleu: 5 }, the: { bleu: 1 }, sculptures: { bleu: 2, a: 4, b: 1, c: 0 } };
  assert.equal(somme('floriferous', v, 'bleu'), 39);
  assert.deepEqual(tablee('floriferous', 'sculptures', { a: 3, b: 3, c: 1 }), [5, 5, 3]); // à égalité en tête, le suivant est deuxième
});

test('Reavers of Midgard : effroi, jetons payés au nombre, butins en séries', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map((n) => pts('reavers-of-midgard', 'effroi', { a: n })), [0, -1, -3, -6, -10, -15, -21, -33]);
  assert.deepEqual([1, 3, 4, 5, 6, 7].map((n) => pts('reavers-of-midgard', 'fermes', { a: n })), [1, 3, 8, 10, 18, 21]);
  assert.deepEqual([1, 3, 4, 5, 6, 7].map((n) => pts('reavers-of-midgard', 'murs', { a: n })), [2, 6, 12, 15, 24, 28]);
  assert.deepEqual([1, 3, 4, 5, 6, 7].map((n) => pts('reavers-of-midgard', 'tours', { a: n })), [3, 9, 16, 20, 30, 35]);
  assert.deepEqual(['armures', 'tresors', 'art', 'lin'].map((l) => pts('reavers-of-midgard', l, { a: 3 })), [6, 9, 10, 13]);
  assert.equal(somme('reavers-of-midgard', { pfermes: { a: 1 }, pmurs: { a: 1 }, ptours: { a: 1 } }, 'a'), 12);
});

test('Alma Mater : réputation selon la tablée, produits, bustes à 3, 7, 12', () => {
  assert.deepEqual(tablee('alma-mater', 'reputation', { a: 9, b: 6, c: 4, d: 1 }), [12, 7, 3, 0]);
  assert.deepEqual(tablee('alma-mater', 'reputation', { a: 9, b: 6, c: 4 }), [12, 5, 0]);
  assert.equal(somme('alma-mater', { piste: { a: 20 }, ducats: { a: 11 }, dictionnaires: { a: 1 }, etapes: { a: 3 }, professeurs: { a: 4 }, sallesa: { a: 5 }, sallesb: { a: 3 }, bustes: { a: 2 } }, 'a'), 20 + 2 + 1 + 12 + 15 + 7);
});

test('Majesty : variété au carré (4 lieux, 16 ; 6 lieux, 36), infirmerie selon la face', () => {
  assert.deepEqual([4, 6, 7].map((n) => pts('majesty', 'variete', { a: n })), [16, 36, 49]);
  assert.equal(somme('majesty', { pieces: { a: 90 }, infa: { a: 2 }, variete: { a: 5 }, majorites: { a: 22 } }, 'a'), 135);
  assert.equal(somme('majesty', { infb: { a: 3 }, plus: { a: 1 } }, 'a'), -16);
});

test('Empires of the Void II et Northgard : piste ou jetons, puis la fin', () => {
  assert.equal(somme('empires-of-the-void-ii', { piste: { a: 27 }, empire: { a: 6 } }, 'a'), 33);
  assert.equal(somme('northgard', { gloire: { a: 31 }, ressources: { a: 8 }, cartes: { a: 12 }, troubles: { a: 2 } }, 'a'), 31 + 2 + 12 - 10);
});

test('Les Aventuriers du Rail : New York, trajets à 1, 2, 4, 7 et attractions à 1', () => {
  assert.equal(somme('les-aventuriers-du-rail-new-york', { t1: { a: 1 }, t2: { a: 3 }, t3: { a: 1 }, t4: { a: 1 }, reussis: { a: 12 }, rates: { a: 3 }, attractions: { a: 5 } }, 'a'), 1 + 6 + 4 + 7 + 12 - 3 + 5);
});

test('A Study in Emerald : exemple de la règle (Mardi, 16 points puis 12), camp du dernier à -5', () => {
  assert.equal(somme('a-study-in-emerald', { piste: { a: 16 }, adverses: { a: 1 }, ecart: { a: 3 } }, 'a'), 12);
  assert.equal(pts('a-study-in-emerald', 'dernier', { a: 1 }), -5);
});

test('La Città : habitants à 1, villes complètes à 3, famine à -5', () => {
  assert.equal(somme('la-citta', { habitants: { a: 22 }, villes: { a: 3 }, famine: { a: 1 } }, 'a'), 26);
});

test('Time of Crisis : exemple de la règle, tours d’empereur à 10, 10, 3 et 0', () => {
  assert.deepEqual(tablee('time-of-crisis', 'empereur', { vert: 5, rouge: 5, jaune: 3, bleu: 0 }), [10, 10, 3, 0]);
});

test('The Prodigals Club : le plus haut des trois scores compte, le plus petit gagne', () => {
  assert.equal(fiche('the-prodigals-club').sens, 'bas');
  assert.equal(somme('the-prodigals-club', { biens: { a: 24 }, voix: { a: 11 }, societe: { a: 18 } }, 'a'), 24);
});

test('Discoveries : séries d’espèces à 3, 8, 15, 24, tipis partagés (exemple de la règle)', () => {
  assert.deepEqual(['s4', 's3', 's2', 's1'].map((l) => pts('discoveries', l, { a: 1 })), [24, 15, 8, 3]);
  assert.deepEqual(tablee('discoveries', 'tipis', { a: 9, b: 9, c: 5, d: 2 }), [10, 10, 4, 0]);
  assert.deepEqual(tablee('discoveries', 'tipis', { a: 9, b: 7, c: 5 }), [12, 6, 0]);
});

test('History of the World : une ligne par époque et les marqueurs de l’ancienne édition', () => {
  assert.equal(somme('history-of-the-world', { e1: { a: 13 }, e2: { a: 20 }, marqueurs: { a: 5 } }, 'a'), 38); // exemple de la règle : Nicole, 13 à l’époque I
  assert.deepEqual(fiche('history-of-the-world').joueurs, [3, 6]);
});

test('Valley of the Kings : séries au carré (exemple de la règle : 8 points)', () => {
  assert.equal(somme('valley-of-the-kings', { uniques: { a: 3 }, sarcophages: { a: 1 }, statues: { a: 2 } }, 'a'), 8);
  assert.deepEqual([3, 6, 7].map((n) => pts('valley-of-the-kings', 'livres', { a: n })), [9, 36, 49]);
});

test('Fauna n’est pas au catalogue : tout se marque sur la piste du plateau', () => {
  assert.equal(catalogue.some((j) => /^fauna/i.test(j.nom)), false);
});

// Séance 47 : lot 7, lignes 523 à 547.
test('Star Trek : Frontiers : titres au meilleur (exemple de la règle : 7 points de savoir contre 5)', () => {
  assert.deepEqual(tablee('star-trek-frontiers', 'savoir', { a: 7, b: 5 }), [10, 5]);
  assert.deepEqual(tablee('star-trek-frontiers', 'conquete', { a: 3, b: 3, c: 1 }), [7, 7, 2]);
  assert.deepEqual(tablee('star-trek-frontiers', 'cubes', { a: 14, b: 8 }), [19, 8]);
  assert.deepEqual(tablee('star-trek-frontiers', 'desastres', { a: 2, b: 0 }), [-7, 0]);
});

test('Conspiracy : plus grande coalition à 3 par seigneur, maître des perles à 5', () => {
  assert.equal(somme('conspiracy', { seigneurs: { a: 31 }, lieux: { a: 14 }, coalition: { a: 5 }, perles: { a: 1 } }, 'a'), 31 + 14 + 15 + 5);
});

test('Mottainai : exemple de la règle, 12 d’œuvres, 3 de ventes, 6 de commandes', () => {
  assert.equal(somme('mottainai', { oeuvres: { a: 12 }, ventes: { a: 3 }, commandes: { a: 6 } }, 'a'), 21);
});

test('Metropolys : jetons, cartes, zone secrète et objectifs de la version experte', () => {
  assert.equal(somme('metropolys', { tendance: { a: 3 }, metro: { a: 2 }, cmetro: { a: 1 }, fouilles: { a: 2 }, cfouilles: { a: 1 }, secrete: { a: 4 } }, 'a'), 9 + 2 + 3 - 2 - 2 + 12);
  assert.equal(somme('metropolys', { hauts: { a: 2 }, quartier: { a: 5 }, g4: { a: 3 }, g5: { a: 1 }, g7: { a: 1 }, bords: { a: 2 } }, 'a'), 10 + 10 + 12 + 5 + 7 + 8);
});

test('Merlin : piste, puis pommes à 1, bâtons à 2, matériel par 3', () => {
  assert.equal(somme('merlin', { piste: { a: 74 }, pommes: { a: 2 }, batons: { a: 3 }, materiel: { a: 8 } }, 'a'), 84);
});

test('NMBR 9 : la somme des nombres de chaque étage × l’étage (exemple : un 8 au 2e étage, 16)', () => {
  assert.equal(pts('nmbr-9', 'e2', { a: 8 }), 16);
  assert.equal(somme('nmbr-9', { e1: { a: 25 }, e2: { a: 17 }, e3: { a: 9 } }, 'a'), 25 + 34 + 27);
});

test('Bad Company : effets des casses, colliers à 2, marqueurs par 2, derrière la police -3', () => {
  assert.equal(somme('bad-company', { casses: { a: 18 }, symboles: { a: 4 }, equipiers: { a: 3 }, primes: { a: 2 }, butin: { a: 6 }, ameliorations: { a: 7 }, colliers: { a: 2 }, marqueurs: { a: 5 }, police: { a: 1 } }, 'a'), 18 + 4 + 6 + 10 + 6 + 7 + 4 + 2 - 3);
});

test('Nations : le Jeu de Dés : piste, puis les points imprimés', () => {
  assert.equal(somme('nations-the-dice-game', { piste: { a: 9 }, merveilles: { a: 5 }, colonies: { a: 3 }, batiments: { a: 4 }, conseillers: { a: 1 } }, 'a'), 22);
});

test('Fields of Green : les deux feuilles de l’exemple de la règle, 62 et 59', () => {
  assert.equal(somme('fields-of-green', { lieux: { a: 23 }, equipements: { a: 8 }, pieces: { a: 22 }, vivres: { a: 8 }, chateaux: { a: 3 }, fin: { a: 17 } }, 'a'), 62);
  assert.equal(somme('fields-of-green', { lieux: { a: 22 }, jetons: { a: 4 }, equipements: { a: 5 }, nonposes: { a: 1 }, pieces: { a: 32 }, vivres: { a: 3 }, chateaux: { a: 1 }, fin: { a: 15 } }, 'a'), 59);
});

test('Seas of Strife : le moins de plis gagne, fin à 15, 12 à cinq, 10 à six', () => {
  const f = fiche('seas-of-strife');
  assert.equal(f.sens, 'bas');
  assert.equal(f.gabarit, 'manches');
  assert.deepEqual(f.seuil, { 5: 12, 6: 10, defaut: 15 });
  assert.deepEqual(controleFiche(f), []);
});

test('Via Nebula : explorateurs à 2, carte de fin à 2, ressources stockées à -1', () => {
  assert.equal(somme('via-nebula', { exploitations: { a: 5 }, contrats: { a: 21 }, explorateurs: { a: 3 }, fin: { a: 1 }, stock: { a: 4 } }, 'a'), 5 + 21 + 6 + 2 - 4);
});

test('Dream Home : exemple de la règle, 15 + 4 + 6 + 4 = 29', () => {
  assert.equal(somme('dream-home', { pieces: { a: 15 }, deco: { a: 4 }, ensembles: { a: 2 }, toitmele: { a: 1 }, fenetres: { a: 1 } }, 'a'), 29);
  assert.equal(pts('dream-home', 'toituni', { a: 1 }), 8);
});

test('Dice Miner : gemmes doublées au seul premier, dangers retournés par les outils (exemples de la règle)', () => {
  assert.deepEqual(tablee('dice-miner', 'g1', { a: 3, b: 4 }), [3, 8]);
  // 2 pioches et 3 éboulements, 4 dragons sans bouclier : 6 - 4 = 2.
  assert.equal(somme('dice-miner', { p2: { a: 2 }, e2: { a: 3 }, b2: { a: 0 }, d2: { a: 4 } }, 'a'), 2);
  assert.equal(fiche('dice-miner').lignes.length, 18);
});

test('Genotype : exemple de la règle (Sara), 41 + 6 + 1 + 3 = 51', () => {
  assert.equal(somme('genotype', { plants: { a: 41 }, phenotypes: { a: 6 }, marqueurs: { a: 1 }, pieces: { a: 3 } }, 'a'), 51);
});

test('Encore! : jokers restants à 1, étoiles non cochées à -2', () => {
  assert.equal(somme('encore', { colonnes: { a: 23 }, couleurs: { a: 8 }, jokers: { a: 3 }, etoiles: { a: 6 } }, 'a'), 23 + 8 + 3 - 12);
  assert.equal(pts('encore', 'etoiles', { a: 15 }), -30);
});

test('Islebound : pièces à 1, bâtiments à leur coût, piste, jetons à 7', () => {
  assert.equal(somme('islebound', { pieces: { a: 6 }, batiments: { a: 38 }, piste: { a: 5 }, jetons: { a: 2 }, effets: { a: 4 } }, 'a'), 67);
});

test('Firenze, Warhammer Underworlds et Automobiles ne sont pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /^(firenze|warhammer underworlds|automobiles)/i.test(j.nom)), false);
});

// Séance 48 : lot 7, lignes 548 à 575.
test('When I Dream : une manche par joueur, le plus haut total gagne', () => {
  const f = fiche('when-i-dream');
  assert.equal(f.gabarit, 'manches');
  assert.equal(f.sens, 'haut');
  assert.deepEqual(f.joueurs, [4, 10]);
  for (let n = 4; n <= 10; n += 1) assert.equal(f.nbManches[n], n);
  assert.deepEqual(controleFiche(f), []);
});

test('Merchant of Venus : exemple de la règle, 1000 + 700 de primes, doublées par les dés', () => {
  // Cinq spatioports, 37 de renommée moins 2 d'infamie, dés doubles : 1000 + 20 × 35.
  assert.equal(somme('merchant-of-venus', { credits: { a: 840 }, ports: { a: 5 }, doubles: { a: 1 }, renommee: { a: 37 }, infamie: { a: 2 } }, 'a'), 2540);
  assert.equal(somme('merchant-of-venus', { ports: { a: 1 }, renommee: { a: 12 }, infamie: { a: 2 } }, 'a'), 300);
  assert.equal(somme('merchant-of-venus', { doubles: { a: 0 }, renommee: { a: 12 } }, 'a'), 120);
});

test('Terror in Meeple City : séries à 10, étages à 1, dents à 2', () => {
  assert.equal(somme('terror-in-meeple-city', { series: { a: 2 }, etages: { a: 9 }, dents: { a: 3 }, personnage: { a: 6 } }, 'a'), 20 + 9 + 6 + 6);
});

test('Super Mega Lucky Box : cartes à 15, 12, 10 (exemple de la règle), étoiles au carré, lunes à +6 et -6', () => {
  assert.equal(somme('super-mega-lucky-box', { c1: { a: 1 }, c2: { a: 0 }, c3: { a: 2 } }, 'a'), 35);
  assert.deepEqual([0, 1, 2, 3, 5].map((n) => pts('super-mega-lucky-box', 'e1', { a: n })), [0, 1, 4, 9, 9]);
  assert.deepEqual(tablee('super-mega-lucky-box', 'lunes', { a: 5, b: 2, c: 0 }), [6, 0, -6]);
  assert.deepEqual(tablee('super-mega-lucky-box', 'lunes', { a: 5, b: 2 }), [6, 0]);
  assert.equal(pts('super-mega-lucky-box', 'lunes', { a: 5 }), 0); // en solo, un barème à part
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map((n) => pts('super-mega-lucky-box', 'solo', { a: n })), [-6, -2, 0, 1, 3, 6, 10, 10]);
  assert.equal(pts('super-mega-lucky-box', 'croix', { a: 11 }), 5);
});

test('Railroad Revolution : exemples de la règle, 3 bureaux × 5 = 15, liaisons 5 + 5 + 8 = 18', () => {
  assert.equal(somme('railroad-revolution', { vbureaux: { a: 5 }, bureaux: { a: 3 } }, 'a'), 15);
  assert.equal(somme('railroad-revolution', { l5: { a: 2 }, l8: { a: 1 } }, 'a'), 18);
  assert.equal(somme('railroad-revolution', { trains: { a: 2 }, jalons: { a: 21 }, vvilles: { a: 4 }, villes: { a: 3 }, vgares: { a: 3 }, gares: { a: 5 } }, 'a'), 16 + 21 + 12 + 15);
});

test('Stick ’Em : cinq manches, scores négatifs permis', () => {
  const f = fiche('stick-em');
  assert.equal(f.gabarit, 'manches');
  assert.equal(f.nbManches, 5);
  assert.deepEqual(controleFiche(f), []);
});

test('Polis : population et prestige à 1, projets à leur valeur', () => {
  assert.equal(somme('polis', { population: { a: 12 }, prestige: { a: 6 }, projets: { a: 5 } }, 'a'), 23);
});

test('Mountain Goats : un jeton de chaque montagne et la prime de 15 font 60', () => {
  assert.equal(somme('mountain-goats', { m5: { a: 1 }, m6: { a: 1 }, m7: { a: 1 }, m8: { a: 1 }, m9: { a: 1 }, m10: { a: 1 }, primes: { a: 15 } }, 'a'), 60);
});

test('China : exemples de la règle, alliance de 4 et 2 émissaires, route de 5 maisons', () => {
  assert.equal(somme('china', { piste: { a: 30 }, alliances: { a: 6 }, routes: { a: 5 }, fortifiees: { a: 4 } }, 'a'), 30 + 6 + 5 + 8);
  assert.match(fiche('china').alias, /Web of Power/);
});

test('Eight-Minute Empire : Legends : élixirs à 2 pour le premier, 1 chacun à égalité', () => {
  assert.deepEqual(tablee('eight-minute-empire-legends', 'elixirs', { a: 3, b: 1, c: 1 }), [2, 0, 0]);
  assert.deepEqual(tablee('eight-minute-empire-legends', 'elixirs', { a: 3, b: 3, c: 1 }), [1, 1, 0]);
  assert.equal(somme('eight-minute-empire-legends', { regions: { a: 5 }, continents: { a: 2 }, capacites: { a: 9 } }, 'a'), 16);
});

test('Maglev Metro : voyageurs à 1 et 2, colonnes pleines, liaisons × (1 + rangées pleines)', () => {
  assert.equal(somme('maglev-metro', { corail: { a: 1 }, colonnes: { a: 1 } }, 'a'), 3); // exemple de la règle
  assert.equal(somme('maglev-metro', { rangees: { a: 2 }, liaisons: { a: 6 } }, 'a'), 18);
  assert.equal(somme('maglev-metro', { liaisons: { a: 6 } }, 'a'), 6);
  assert.equal(somme('maglev-metro', { rangees: { a: 0 }, liaisons: { a: 6 }, cartes: { a: 15 }, solo: { a: 4 } }, 'a'), 17);
});

test('L’Aube d’Acier et Julius Caesar : les points du scénario, les cités et les chefs tués', () => {
  assert.deepEqual(controleFiche(fiche('l-aube-d-acier')), []);
  assert.equal(somme('julius-caesar', { cites: { a: 8 }, chefs: { a: 2 } }, 'a'), 10);
});

test('La Isla : exemple de la règle (Karen), 20 + 36 + 1 = 57', () => {
  assert.equal(somme('la-isla', { series: { a: 2 }, v2: { a: 4 }, v3: { a: 2 }, v4: { a: 3 }, v5: { a: 2 }, ressources: { a: 3 } }, 'a'), 57);
});

test('Three Kingdoms Redux : exemple de la règle (rangs), 9, 5 et 2 points ; entente civile et tribus', () => {
  assert.deepEqual(tablee('three-kingdoms-redux', 'rang', { wei: 4, wu: 3, shu: 2 }), [9, 5, 2]);
  assert.deepEqual(tablee('three-kingdoms-redux', 'developpement', { wei: 6, wu: 6, shu: 4 }), [3, 3, 0]);
  assert.deepEqual(tablee('three-kingdoms-redux', 'entente', { wei: 9, wu: 5, shu: 5 }), [5, 1, 1]);
  assert.deepEqual([8, 9, 10, 11, 12].map((n) => pts('three-kingdoms-redux', 'tribus', { a: n })), [0, 1, 2, 3, 4]);
  assert.equal(somme('three-kingdoms-redux', { empereur: { a: 1 }, deficit: { a: 2 } }, 'a'), 2 - 6);
});

test('Sushi Roll : exemples de la règle, 4 tempuras et 2 sashimis = 17, makis à 6, 6, 3, 3, puddings à ±6', () => {
  assert.equal(somme('sushi-roll', { t1: { a: 4 }, s1: { a: 2 } }, 'a'), 17);
  assert.deepEqual(tablee('sushi-roll', 'm2', { a: 4, b: 4, c: 3, d: 3 }), [6, 6, 3, 3]);
  assert.deepEqual([0, 1, 2, 3, 4, 6, 8].map((n) => pts('sushi-roll', 'r3', { a: n })), [0, 2, 4, 8, 10, 16, 20]);
  assert.deepEqual([1, 2, 3, 5, 6].map((n) => pts('sushi-roll', 's3', { a: n })), [0, 6, 13, 19, 26]);
  assert.deepEqual(tablee('sushi-roll', 'puddings', { a: 6, b: 6, c: 0, d: 0 }), [6, 6, -6, -6]);
  assert.equal(pts('sushi-roll', 'jetons', { a: 5 }), 2);
});

test('Loony Quest et Domaine ne sont pas au catalogue : tout se marque sur la piste', () => {
  assert.equal(catalogue.some((j) => /^(loony quest|domaine$)/i.test(j.nom)), false);
});

// Séance 49 : lot 7, lignes 561 à 594.
test('Lockup : exemples de la règle, cultistes × objets, démons × objets de valeur, nains, hobgobelins, hommes-rats', () => {
  assert.equal(somme('lockup', { objets: { a: 4 }, cultistes: { a: 3 } }, 'a'), 12);
  assert.equal(somme('lockup', { valeurs: { a: 8 }, demons: { a: 1 } }, 'a'), 16);
  assert.equal(somme('lockup', { cubes: { a: 5 }, hobgobelins: { a: 3 } }, 'a'), 15);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 9].map((n) => pts('lockup', 'nains', { a: n })), [1, 3, 7, 12, 18, 25, 30, 30]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('lockup', 'rats', { a: n })), [0, -3, 1, 6, 13, 25, 25]);
  assert.equal(somme('lockup', { piste: { a: 40 }, chef: { a: 8 }, bandits: { a: 2 }, ecorcheurs: { a: 3 }, restes: { a: 2 }, or: { a: 2 }, grimoires: { a: 1 }, premier: { a: 1 } }, 'a'), 40 + 8 + 6 + 6 + 2 + 4 + 1 + 2);
});

test('Automania : argent à 10, 6, 3 (exemple de la règle, le bureau de vente départage : 1 de plus à la saisie)', () => {
  assert.deepEqual(tablee('automania', 'argent', { rouge: 12, bleu: 8, jaune: 7, vert: 3 }), [10, 6, 3, 0]);
  assert.deepEqual(tablee('automania', 'argent', { a: 5, b: 2 }), [10, 6]);
  assert.equal(somme('automania', { piste: { a: 61 }, europe: { a: 2 }, medailles: { a: 5 } }, 'a'), 68);
});

test('Paris : piste, quartiers, francs de la tuile 27', () => {
  assert.equal(somme('paris', { piste: { a: 52 }, q1: { a: 20 }, q2: { a: 4 }, q3: { a: 18 }, francs: { a: 7 } }, 'a'), 101);
});

test('Forum Trajanum : dernier décompte de l’exemple (Tom), 3 + 22 + 15 + 14 = 54', () => {
  // Colonia : 1, 2, 2 et 1 sans citoyen, 2 types × 2, 4 types × 3.
  const tom = { grues: { a: 3 }, c0: { a: 6 }, c1: { a: 2 }, c2: { a: 4 }, aigles: { a: 6 }, zone: { a: 9 }, tete: { a: 7 }, taches: { a: 2 } };
  assert.equal(somme('forum-trajanum', tom, 'a'), 54);
});

test('Spirits of the Wild : séries de la tortue et du saumon, paires du hibou, castor complet', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('spirits-of-the-wild', 'tortue', { a: n })), [0, 1, 3, 6, 9, 14]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('spirits-of-the-wild', 'saumon', { a: n })), [0, 1, 2, 4, 6, 9, 13]);
  assert.equal(somme('spirits-of-the-wild', { lapin: { a: 1 }, hibou: { a: 3 }, trio: { a: 1 }, paire: { a: 1 }, complet: { a: 1 }, doubles: { a: 14 } }, 'a'), 6 + 12 + 5 + 2 + 7 + 14);
});

test('Circle the Wagons : exemple de la règle, 4 + 1 + 6 + 5 + 1 + 3 = 20, avant les cartes', () => {
  const terres = { desert: { a: 4 }, foret: { a: 1 }, montagnes: { a: 6 }, plaines: { a: 5 }, neige: { a: 1 }, eau: { a: 3 } };
  assert.equal(somme('circle-the-wagons', terres, 'a'), 20);
  assert.equal(somme('circle-the-wagons', { ...terres, k1: { a: 7 }, k2: { a: -2 }, k3: { a: 0 } }, 'a'), 25);
});

test('Trails : 4 points au plus d’oiseaux, en entier à chaque ex æquo', () => {
  assert.deepEqual(tablee('trails', 'oiseaux', { a: 6, b: 6, c: 2 }), [4, 4, 0]);
  assert.equal(somme('trails', { badges: { a: 21 }, photos: { a: 5 }, oiseaux: { a: 6, b: 3 }, observateur: { a: 1 } }, 'a'), 32);
});

test('Augustus : exemple de la règle (Paolo), 15 + 31 + 8 + 10 = 64, plafonds des pouvoirs', () => {
  assert.equal(somme('augustus', { recompenses: { a: 15 }, objectifs: { a: 31 }, boucliers: { a: 10 }, vertes: { a: 5 } }, 'a'), 64);
  const plafonds = { epees: 6, boucliers: 8, chars: 10, etendards: 15, catapultes: 12, dagues: 20 };
  for (const [l, p] of Object.entries(plafonds)) assert.equal(pts('augustus', l, { a: 12 }), p, l);
  assert.deepEqual(['chars', 'etendards', 'catapultes', 'dagues'].map((l) => pts('augustus', l, { a: 2 })), [4, 6, 6, 8]);
  assert.deepEqual(['senateurs', 'vertes', 'roses', 'oranges', 'rouges'].map((l) => pts('augustus', l, { a: 2 })), [4, 4, 8, 12, 10]);
});

test('Wendake : la plus basse piste de chaque paire (exemple de la règle : Paul 38, Ringo 36, John 34)', () => {
  assert.equal(somme('wendake', { a1: { a: 19 }, b1: { a: 24 }, a2: { a: 21 }, b2: { a: 18 }, echange: { a: 1 } }, 'a'), 38);
  assert.equal(somme('wendake', { a1: { a: 25 }, b1: { a: 17 }, a2: { a: 19 }, b2: { a: 19 }, echange: { a: 0 } }, 'a'), 36);
  assert.equal(somme('wendake', { a1: { a: 18 }, b1: { a: 20 }, a2: { a: 15 }, b2: { a: 25 }, echange: { a: 1 } }, 'a'), 34);
});

test('Brew : créatures en forêt à 3, hors forêt à 1, ingrédients par 3', () => {
  assert.equal(somme('brew', { potions: { a: 9 }, forets: { a: 14 }, enforet: { a: 3 }, hors: { a: 2 }, jetons: { a: 6 }, ingredients: { a: 8 } }, 'a'), 9 + 14 + 9 + 2 + 6 + 2);
});

test('Chimera Station : pièces par 3, nourriture par 2, composants à 2', () => {
  assert.equal(somme('chimera-station', { piste: { a: 88 }, pieces: { a: 8 }, nourriture: { a: 5 }, composants: { a: 6 }, avantages: { a: 15 } }, 'a'), 88 + 2 + 2 + 12 + 15);
});

test('Gutenberg : exemple de la règle (John), 84 + 1 + 10 + 16 = 111', () => {
  assert.equal(somme('gutenberg', { piste: { a: 84 }, n6: { a: 1 }, n5: { a: 1 }, n4: { a: 1 }, mecenat: { a: 2 }, florins: { a: 4 } }, 'a'), 111);
});

test('Diamonds : exemple de la règle, 21 au coffre et 5 en vitrine = 47', () => {
  assert.equal(somme('diamonds', { coffre: { a: 21 }, vitrine: { a: 5 } }, 'a'), 47);
});

test('Hansa : marchandises vendues à 1 plus leurs tonneaux, villes à 2, monopoles à 4', () => {
  assert.deepEqual(['v1', 'v2', 'v3'].map((l) => pts('hansa', l, { a: 1 })), [2, 3, 4]);
  assert.equal(somme('hansa', { invendues: { a: 3 }, v1: { a: 2 }, v3: { a: 1 }, villes: { a: 3 }, monopoles: { a: 1 } }, 'a'), 3 + 4 + 4 + 6 + 4);
});

test('Blueprints : trois manches, le plus haut total gagne', () => {
  const f = fiche('blueprints');
  assert.equal(f.gabarit, 'manches');
  assert.equal(f.nbManches, 3);
  assert.equal(f.sens, 'haut');
  assert.deepEqual(controleFiche(f), []);
});

test('Dead Man’s Draw : la plus forte carte des dix familles, 5 de plus avec les Écailles dorées', () => {
  const familles = fiche('dead-man-s-draw').lignes.filter((l) => !l.calcul);
  assert.equal(familles.length, 10);
  assert.equal(somme('dead-man-s-draw', { ...Object.fromEntries(familles.map((l) => [l.id, { a: 7 }])), ecailles: { a: 1 } }, 'a'), 75);
});

test('Vinci et Mégawatts : Elektro Manager ne sont pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /^vinci$|elektro manager|factory manager/i.test(`${j.nom}|${j.en ?? ''}`)), false);
});

// Séance 50 : fin du lot 7, lignes 550 à 603.
test('Le Lièvre et la Tortue : exemple de la règle, 8, 5 et 4 points ; trois courses au championnat', () => {
  assert.equal(somme('le-lievre-et-la-tortue', { a1: { a: 1 }, a2: { a: 1 } }, 'a'), 8);
  assert.equal(somme('le-lievre-et-la-tortue', { a1: { a: 1 } }, 'a'), 5);
  assert.equal(somme('le-lievre-et-la-tortue', { a3: { a: 2 } }, 'a'), 4);
  assert.equal(somme('le-lievre-et-la-tortue', { a1: { a: 1 }, b2: { a: 2 }, c3: { a: 1 } }, 'a'), 5 + 6 + 2);
});

test('1862 : argent et actions au cours, l’argent des compagnies reste dehors', () => {
  assert.equal(somme('1862', { argent: { a: 1240 }, actions: { a: 3310 } }, 'a'), 4550);
  assert.deepEqual(fiche('1862').joueurs, [2, 8]);
});

test('Euthia : or par 5, six catégories à 2, 5, 9 et 15 selon leurs propres paliers, 2 de moins par mort', () => {
  const paliers = { jetons: [4, 7, 10, 14], elementaires: [7, 10, 14, 20], commerce: [1, 2, 4, 5], adverses: [1, 2, 3, 4], quetes: [2, 4, 6, 8], elites: [1, 2, 4, 6] };
  for (const [l, seuils] of Object.entries(paliers)) {
    assert.deepEqual(seuils.map((n) => pts('euthia', l, { a: n })), [2, 5, 9, 15], l);
    assert.deepEqual(seuils.map((n) => pts('euthia', l, { a: n - 1 })), [0, 2, 5, 9], `${l}, un de moins`);
    assert.equal(pts('euthia', l, { a: 30 }), 15, `${l}, au-delà`);
  }
  assert.equal(somme('euthia', { reputation: { a: 11 }, or: { a: 34 }, morts: { a: 2 } }, 'a'), 11 + 6 - 4);
});

test('Wilderness War : deux joueurs, écran sur mesure à venir', () => {
  const f = fiche('wilderness-war');
  assert.deepEqual(f.joueurs, [2, 2]);
  assert.match(f.rappel.join(' '), /11/);
});

test('Wild Space : exemple de la règle (Joachim), 20 + 15 + 8 + 8 + 6 = 57', () => {
  // Cinq chouettes et trois ours : trois et une cartes au-delà de la deuxième.
  assert.equal(somme('wild-space', { identiques: { a: 4 }, series: { a: 1 }, emissaires: { a: 8 }, robots: { a: 8 }, capitaine: { a: 6 } }, 'a'), 57);
});

test('Honshū : forêts à 2, plus grande ville à 1, lacs à 3 par case après la première', () => {
  assert.equal(somme('honshu', { forets: { a: 7 }, ville: { a: 9 }, usines: { a: 11 }, lacs: { a: 5 }, carte: { a: 4 } }, 'a'), 14 + 9 + 11 + 15 + 4);
});

test('Carnival of Monsters : exemple de la règle (Richard), 36 + 13 + 7 + 3 - 5 = 54', () => {
  assert.equal(somme('carnival-of-monsters', { monstres: { a: 36 }, objectifs: { a: 13 }, couronnes: { a: 7 }, trophees: { a: 1 }, emprunts: { a: 1 } }, 'a'), 54);
  assert.equal(pts('carnival-of-monsters', 'chasseurs', { a: 3 }), 3);
});

test('Colossal Arena : paris à 4, 3, 2 et 1, pari secret à 5', () => {
  assert.deepEqual(['m1', 'm2', 'm3', 'm4'].map((l) => pts('colossal-arena', l, { a: 1 })), [4, 3, 2, 1]);
  assert.equal(somme('colossal-arena', { secret: { a: 1 }, m1: { a: 2 } }, 'a'), 13);
  assert.match(fiche('colossal-arena').alias, /Titan: The Arena/);
});

test('Tussie Mussie : trois manches, le plus haut total gagne', () => {
  const f = fiche('tussie-mussie');
  assert.equal(f.gabarit, 'manches');
  assert.equal(f.nbManches, 3);
  assert.equal(f.sens, 'haut');
  assert.deepEqual(controleFiche(f), []);
});

test('Blokus Duo : exemple de la règle, +20 pour l’orange, -10 pour le violet', () => {
  assert.equal(somme('blokus-duo', { carres: { a: 0 }, toutes: { a: 1 }, petit: { a: 1 } }, 'a'), 20);
  assert.equal(somme('blokus-duo', { carres: { a: 10 }, toutes: { a: 0 }, petit: { a: 0 } }, 'a'), -10);
});

test('Cléopâtre : talents à 1, marchands du Nil à 3', () => {
  assert.equal(somme('cleopatre-et-la-societe-des-architectes', { talents: { a: 47 }, marchands: { a: 2 } }, 'a'), 53);
});

// Séance 51 : début du lot 8, lignes 605 à 627.
test('It’s a Wonderful Kingdom : exemple de la règle (Simon), 11 + 36 - 8 = 39', () => {
  assert.equal(somme('it-s-a-wonderful-kingdom', { imprimes: { a: 11 }, n1: { a: 9 }, m1: { a: 4 }, calamites: { a: 2 } }, 'a'), 39);
  assert.equal(somme('it-s-a-wonderful-kingdom', { n1: { a: 3 }, m1: { a: 2 }, n2: { a: 5 }, m2: { a: 1 }, menaces: { a: 4 } }, 'a'), 6 + 5 - 4);
});

test('Witch’s Brew : chaudrons, étagères et fioles, 1 point par fiole', () => {
  assert.equal(somme('witch-s-brew', { chaudrons: { a: 17 }, etageres: { a: 6 }, fioles: { a: 3 } }, 'a'), 26);
});

test('Vanuatu : dix vatus en 5 points, le reste par 3, trésors doublés, touristes à 2 par étal', () => {
  assert.deepEqual([0, 2, 3, 9, 10, 12, 13, 20, 29].map((n) => pts('vanuatu', 'vatus', { a: n })), [0, 0, 1, 3, 5, 5, 6, 10, 13]);
  // Exemple de la règle : deux étals sur une île à quatre touristes, 16 points.
  assert.equal(pts('vanuatu', 'touristes', { a: 8 }), 16);
  assert.equal(somme('vanuatu', { piste: { a: 40 }, tresors: { a: 7 }, premier: { a: 1 } }, 'a'), 57);
});

test('Fairy Tale : exemples de la règle, 16 pour quatre colons, 12, 8 avec le Filou, 10 avec l’Œuf', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pts('fairy-tale', 'colons', { a: n })), [0, 1, 4, 9, 16]);
  assert.equal(somme('fairy-tale', { fixes: { a: 6 }, triples: { a: 2 } }, 'a'), 12);
  assert.equal(somme('fairy-tale', { conditions: { a: 9 }, filou: { a: 1 } }, 'a'), 8);
  assert.equal(somme('fairy-tale', { fixes: { a: 2 }, simples: { a: 2 }, triples: { a: 2 } }, 'a'), 10);
});

test('Llamaland : lamas, objectifs, cultures à 1, pièces par 2', () => {
  assert.equal(somme('llamaland', { lamas: { a: 48 }, objectifs: { a: 15 }, cultures: { a: 4 }, pieces: { a: 7 } }, 'a'), 48 + 15 + 4 + 3);
});

test('Whistle Stop : compagnies à 15, ressources à 1 et 3, charbon par 2, tuiles spéciales à -10', () => {
  assert.equal(somme('whistle-stop', { piste: { a: 52 }, compagnies: { a: 2 }, ameliorations: { a: 12 }, or: { a: 9 }, communes: { a: 3 }, rares: { a: 2 }, charbon: { a: 5 }, speciales: { a: 1 } }, 'a'), 52 + 30 + 12 + 9 + 3 + 6 + 2 - 10);
});

test('Plague Inc. : 4 points à chacun de ceux qui ont le plus de jetons, 6 par continent, 7 pour le pays aux plus de villes', () => {
  assert.deepEqual(tablee('plague-inc', 'jetons', { a: 9, b: 9, c: 4 }), [4, 4, 0]);
  assert.equal(somme('plague-inc', { piste: { a: 21 }, cartes: { a: 38 }, jetons: { a: 9, b: 2 }, continents: { a: 2 }, villes: { a: 1 } }, 'a'), 21 + 38 + 4 + 12 + 7);
});

test('Crisis : crédits par 5, emprunts à -2, pénalités à -1 et -3', () => {
  assert.equal(somme('crisis', { piste: { a: 63 }, credits: { a: 24 }, emprunts: { a: 2 }, p1: { a: 2 }, p3: { a: 1 } }, 'a'), 63 + 4 - 4 - 2 - 3);
});

test('Caylus Magna Carta : jetons du château à 4, 3 et 2, or à 1, cubes et deniers par 3', () => {
  assert.equal(somme('caylus-magna-carta', { batiments: { a: 22 }, j4: { a: 2 }, j3: { a: 1 }, j2: { a: 3 }, or: { a: 2 }, cubes: { a: 7 }, deniers: { a: 5 } }, 'a'), 22 + 8 + 3 + 6 + 2 + 2 + 1);
});

test('Paper Dungeons : dégâts et résurrection en moins, héros au niveau 6 à 1', () => {
  assert.equal(somme('paper-dungeons', { monstres: { a: 12 }, heros: { a: 6 }, six: { a: 1 }, artefacts: { a: 9 }, degats: { a: 5 }, mort: { a: 1 } }, 'a'), 12 + 6 + 1 + 9 - 5 - 9);
  assert.deepEqual(fiche('paper-dungeons').joueurs, [1, 8]);
});

test('18Chesapeake : argent, actions au cours, compagnies privées', () => {
  assert.equal(somme('18chesapeake', { argent: { a: 812 }, actions: { a: 4100 }, privees: { a: 0 } }, 'a'), 4912);
});

test('Steam Park : la saleté se retire des danari', () => {
  assert.equal(somme('steam-park', { argent: { a: 74 }, salete: { a: 11 } }, 'a'), 63);
});

test('New York 1901 : rues à 5, défis au barème, cartes Action à 1', () => {
  assert.deepEqual([2, 3, 4, 5, 7].map((n) => pts('new-york-1901', 'architecte', { a: n })), [0, 3, 6, 10, 10]);
  assert.deepEqual([3, 4, 5, 6, 7].map((n) => pts('new-york-1901', 'bronze', { a: n })), [0, 5, 10, 15, 15]);
  assert.equal(somme('new-york-1901', { piste: { a: 58 }, rues: { a: 2 }, cartes: { a: 1 }, magnat: { a: 2 } }, 'a'), 58 + 10 + 1 + 6);
});

test('Royals : un titre partagé à deux vaut la moitié de ses points', () => {
  assert.equal(somme('royals', { periodes: { a: 40 }, villes: { a: 11 }, titres: { a: 10 }, demis: { a: 5 } }, 'a'), 63.5);
});

test('Kraftwagen : marqueurs de prix, récompenses à 3 et 7', () => {
  assert.equal(somme('kraftwagen', { ventes: { a: 41 }, blancs: { a: 18 }, r3: { a: 2 }, r7: { a: 1 } }, 'a'), 41 + 18 + 6 + 7);
});

test('Elfenland : exemple de la règle (Brandy), 17 villes à une étape de la carte = 16', () => {
  assert.equal(somme('elfenland', { villes: { a: 17 }, distance: { a: 1 } }, 'a'), 16);
});

test('Time’s Up! Party se trouve sur la tuile de Time’s Up!', () => {
  assert.match(fiche('time-s-up').alias, /Time’s Up! Party/);
});

test('Ghost Blitz, Sons of Anarchy, Primordial Soup et Quartermaster General ne sont pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /ghost blitz|sons of anarchy|primordial soup|ursuppe|quartermaster/i.test(`${j.nom}|${j.en ?? ''}|${j.alias ?? ''}`)), false);
});

// Séance 52 : lot 8, lignes 628 à 649.
test('Les Aventuriers du Rail : Allemagne, voyageurs à 20 et 10 par couleur, Globe-trotter à 15 pour chaque ex æquo', () => {
  assert.deepEqual(tablee('les-aventuriers-du-rail-allemagne', 'rouges', { a: 5, b: 3, c: 1 }), [20, 10, 0]);
  assert.deepEqual(tablee('les-aventuriers-du-rail-allemagne', 'verts', { a: 4, b: 4, c: 2 }), [20, 20, 0]);
  assert.deepEqual(tablee('les-aventuriers-du-rail-allemagne', 'bleus', { a: 4, b: 2, c: 2 }), [20, 10, 10]);
  assert.deepEqual(tablee('les-aventuriers-du-rail-allemagne', 'nombre', { a: 2, b: 2, c: 1 }), [15, 15, 0]);
  // Exemple de la règle : billets 9 et 12 réussis, 7 raté, premier en rouge, deuxième en vert.
  assert.equal(somme('les-aventuriers-du-rail-allemagne', { reussis: { a: 21, b: 0 }, rates: { a: 7, b: 0 }, rouges: { a: 3, b: 1 }, verts: { a: 1, b: 2 } }, 'a'), 14 + 30);
});

test('On Tour : 1 point par État, 1 de plus par case cerclée ou étoile entourée', () => {
  assert.equal(somme('on-tour', { etats: { a: 27 }, cercles: { a: 6 } }, 'a'), 33);
  assert.deepEqual(fiche('on-tour').joueurs, [1, 8]);
});

test('Council of 4 : noblesse à 5 et 2, ex æquo compris, permis à 3', () => {
  assert.deepEqual(tablee('council-of-4', 'noblesse', { a: 12, b: 9, c: 3 }), [5, 2, 0]);
  assert.deepEqual(tablee('council-of-4', 'noblesse', { a: 12, b: 9, c: 12 }), [5, 0, 5]);
  assert.equal(somme('council-of-4', { piste: { a: 41, b: 38 }, recompenses: { a: 20, b: 8 }, noblesse: { a: 6, b: 10 }, permis: { a: 7, b: 4 } }, 'a'), 41 + 20 + 2 + 3);
});

test('Strasbourg : exemples de la règle, Peter 7, Sandra 4, Thomas 14, Nicole 1 ; mission ratée à -3', () => {
  assert.equal(somme('strasbourg', { famille: { a: 2 }, chapelles: { a: 1 }, edifices: { a: 4 } }, 'a'), 7);
  assert.equal(somme('strasbourg', { famille: { a: 2 }, chapelles: { a: 2 }, edifices: { a: 0 } }, 'a'), 4);
  assert.equal(somme('strasbourg', { famille: { a: 3 }, edifices: { a: 11 } }, 'a'), 14);
  assert.equal(somme('strasbourg', { famille: { a: 1 } }, 'a'), 1);
  assert.equal(somme('strasbourg', { privileges: { a: 2 }, missions: { a: 9 }, ratees: { a: 2 } }, 'a'), 2 + 9 - 6);
});

test('Medina : exemples de la règle, palais orange 9 et brun 12, puits à 4 par bâtiment ou étable', () => {
  assert.equal(somme('medina', { batiments: { a: 4 }, etables: { a: 2 }, murs: { a: 2 }, marchands: { a: 1 } }, 'a'), 9);
  assert.equal(somme('medina', { batiments: { a: 5 }, etables: { a: 1 }, murs: { a: 3 }, marchands: { a: 3 } }, 'a'), 12);
  assert.equal(pts('medina', 'puits', { a: 2 }), 8);
});

test('Liberty or Death : exemple de la règle, marges de +1, +4, -1 et -4', () => {
  const marge = (pour, contre, pieces, adverses, ecart) => somme('liberty-or-death', { pour: { a: pour }, contre: { a: contre }, pieces: { a: pieces }, adverses: { a: adverses }, ecart: { a: ecart } }, 'a');
  assert.equal(marge(24, 27, 16, 12, 0), 1); // Britanniques
  assert.equal(marge(27, 24, 6, 8, 3), 4); // Patriotes
  assert.equal(marge(27, 24, 12, 16, 0), -1); // Français
  assert.equal(marge(24, 27, 8, 6, -3), -4); // Indiens
});

test('Arkadia : exemple de la règle, 7 sceaux à 3 et 5 sceaux à 4 = 41', () => {
  assert.equal(somme('arkadia', { c1: { a: 3 }, s1: { a: 7 }, c2: { a: 4 }, s2: { a: 5 }, or: { a: 0 } }, 'a'), 41);
  assert.equal(somme('arkadia', { or: { a: 38 }, c4: { a: 0 }, s4: { a: 3 } }, 'a'), 38);
});

test('Nanty Narking : agents à 5, bâtiments à leur prix, livres à 1, dette impayée à -15', () => {
  assert.equal(somme('nanty-narking', { agents: { a: 3 }, batiments: { a: 21 }, livres: { a: 10 } }, 'a'), 46);
  assert.equal(pts('nanty-narking', 'dettes', { a: 1 }), -15);
});

test('The Hunger : effets, missions et château en plus, 5 de moins au cimetière', () => {
  assert.equal(somme('the-hunger', { piste: { a: 58 }, cimetiere: { a: 1 } }, 'a'), 53);
  assert.equal(somme('the-hunger', { piste: { a: 44 }, effets: { a: 7 }, missions: { a: 10 }, chateau: { a: 8 }, cimetiere: { a: 0 } }, 'a'), 69);
});

test('Ubongo : exemple de la règle, un rubis, un saphir, trois émeraudes, trois ambres = 16', () => {
  assert.equal(somme('ubongo', { rubis: { a: 1 }, saphirs: { a: 1 }, emeraudes: { a: 3 }, ambres: { a: 3 } }, 'a'), 16);
});

test('Imhotep : Le Duel, face A : exemple de la règle, 69', () => {
  assert.equal(somme('imhotep-le-duel', { obelisques: { a: 2, b: 4 }, temple: { a: 7, b: 0 }, claire: { a: 4 }, foncee: { a: 6 }, g1: { a: 1 }, g5: { a: 1 }, jetons: { a: 3 } }, 'a'), 69);
  assert.deepEqual(tablee('imhotep-le-duel', 'obelisques', { a: 5, b: 3 }), [11, 3]);
  assert.deepEqual(tablee('imhotep-le-duel', 'obelisques', { a: 4, b: 4 }), [4, 4]);
});

test('Imhotep : Le Duel, face B : exemple de la règle, 43', () => {
  assert.equal(somme('imhotep-le-duel', { cinquieme: { a: 1 }, seconde: { a: 0 }, petite: { a: 0 }, g1: { a: 1 }, g3: { a: 1 }, g4: { a: 1 }, tombe: { a: 2 }, jetons: { a: 3 } }, 'a'), 43);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('imhotep-le-duel', 'petite', { a: n })), [-6, 0, 4, 10, 15, 30, 45]);
});

test('Coloma : camps au barème, ponts plafonnés, hôtels limités à 6 points chacun, tombes en moins', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('coloma', 'camps', { a: n })), [0, 3, 6, 10, 15, 21]);
  assert.deepEqual([2, 5, 8].map((n) => pts('coloma', 'tonneaux', { a: n })), [6, 15, 15]);
  assert.deepEqual([3, 4, 6].map((n) => pts('coloma', 'rivieres', { a: n })), [9, 12, 12]);
  assert.deepEqual([1, 5, 14].map((n) => pts('coloma', 'dollars', { a: n })), [0, 6, 15]);
  assert.equal(somme('coloma', { hommes: { a: 5 }, hotels: { a: 3 } }, 'a'), 15);
  assert.equal(somme('coloma', { hommes: { a: 4 }, hotels: { a: 2 } }, 'a'), 8);
  assert.equal(somme('coloma', { hommes: { a: 9 }, hotels: { a: 2 }, tombes: { a: 5 } }, 'a'), 12 - 5);
});

test('Sobek : 2 Joueurs, exemples de la règle, 4 tuiles et 6 scarabées = 24, 3 et 3 = 9', () => {
  assert.equal(somme('sobek-2-joueurs', { t1: { a: 4 }, s1: { a: 6 } }, 'a'), 24);
  assert.equal(somme('sobek-2-joueurs', { t1: { a: 4 }, s1: { a: 6 }, t2: { a: 3 }, s2: { a: 3 }, debens: { a: 7 }, pirogues: { a: 4 } }, 'a'), 24 + 9 + 7 + 4);
});

test('Sentient : exemple de la règle, 12 + 2 + 0 + 3 + 0 = 17, plus les jetons', () => {
  assert.equal(somme('sentient', { jetons: { a: 30 }, i1: { a: 1 }, r1: { a: 2 }, i2: { a: 1 }, r2: { a: 0 }, i3: { a: 0 }, r3: { a: 3 }, i4: { a: 1 }, r4: { a: 3 }, i5: { a: 3 }, r5: { a: 4 } }, 'a'), 47);
});

test('Qwinto : exemple de la règle (Sarah), 4 + 16 + 6 + 27 - 10 = 43', () => {
  assert.equal(somme('qwinto', { orange: { a: 4 }, jaune: { a: 16 }, violette: { a: 6 }, bonus: { a: 27 }, rates: { a: 2 } }, 'a'), 43);
});

test('Carcassonne : South Seas, exemple de la règle, 24 de navires et 10 marchandises = 27', () => {
  assert.equal(somme('carcassonne-south-seas', { n2: { a: 1 }, n3: { a: 1 }, n4: { a: 2 }, n5: { a: 1 }, n6: { a: 1 }, marchandises: { a: 10 } }, 'a'), 27);
});

test('No Retreat! : deux joueurs, écran sur mesure à venir, victoire soviétique à 34 dans le rappel', () => {
  const f = fiche('no-retreat');
  assert.deepEqual(f.joueurs, [2, 2]);
  assert.match(f.rappel.join(' '), /34/);
});

test('Medieval Academy : les écus perdus se retirent des écus gagnés', () => {
  assert.equal(somme('medieval-academy', { gagnes: { a: 41 }, perdus: { a: 9 } }, 'a'), 32);
});

test('Rattus et Copenhagen ne sont pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /^rattus|^copenhag/i.test(j.nom)), false);
});

// Séance 53 : lot 8, lignes 650 à 672.
test('Santiago de Cuba : jetons de points, puis 1 point par trois marchandises', () => {
  assert.equal(somme('santiago-de-cuba', { jetons: { a: 40 }, marchandises: { a: 7 } }, 'a'), 42);
});

test('Fleet : exemples de la règle, 7 capitaines = 7, cinq licences différentes = 6 ; caisses par 3, 10 au plus', () => {
  assert.equal(pts('fleet', 'capitaines', { a: 7 }), 7);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((n) => pts('fleet', 'differentes', { a: n })), [0, 2, 4, 5, 6, 8, 10]);
  assert.deepEqual([2, 3, 29, 30, 42].map((n) => pts('fleet', 'parcaisses', { a: n })), [0, 1, 9, 10, 10]);
  assert.equal(pts('fleet', 'capitaines', { a: 12 }), 10);
  // Une crevette et deux morues (4), une usine (3), deux crabes royaux (5), un pub (10) : 35 points de licences.
  assert.equal(somme('fleet', { l4: { a: 3 }, l3: { a: 1 }, l5: { a: 2 }, pubs: { a: 1 } }, 'a'), 35);
});

test('Vikings Gone Wild : 6 points par bonus de fin, 3, 2 ou 1 quand on le partage à deux, trois ou quatre', () => {
  assert.deepEqual(tablee('vikings-gone-wild', 'b1', { a: 1, b: 0, c: 0, d: 0 }), [6, 0, 0, 0]);
  assert.deepEqual(tablee('vikings-gone-wild', 'b2', { a: 1, b: 1, c: 0, d: 0 }), [3, 3, 0, 0]);
  assert.deepEqual(tablee('vikings-gone-wild', 'b3', { a: 1, b: 1, c: 1, d: 0 }), [2, 2, 2, 0]);
  assert.deepEqual(tablee('vikings-gone-wild', 'b4', { a: 1, b: 1, c: 1, d: 1 }), [1, 1, 1, 1]);
});

test('Yukon Airways : exemple de la règle (Marco), 58 + 22 + 8 = 88', () => {
  assert.equal(somme('yukon-airways', { argent: { a: 58 }, lieux: { a: 8 }, cubes: { a: 4 } }, 'a'), 88);
  assert.deepEqual([1, 2, 5, 10, 12].map((n) => pts('yukon-airways', 'lieux', { a: n })), [0, 1, 7, 37, 37]);
});

test('Edge of Darkness : exemple de la règle, 12 + 16 + 14 + 7 + 3,75 = 52,75 ; prime de 2, ou 1 chacun à égalité', () => {
  const v = { reputation: { a: 12, b: 20 }, agents: { a: 7, b: 9 }, cartes: { a: 6, b: 8 }, cases: { a: 16, b: 10 }, defense: { a: 14, b: 15 }, reste: { a: 15, b: 0 } };
  assert.equal(somme('edge-of-darkness', v, 'a'), 52.75);
  assert.deepEqual(tablee('edge-of-darkness', 'agents', { a: 7, b: 5, c: 5 }), [9, 5, 5]);
  assert.deepEqual(tablee('edge-of-darkness', 'cartes', { a: 6, b: 6, c: 5 }), [1, 1, 0]);
});

test('Agra : exemple de la règle, 36 + 4 + 4 + 4 + 2 + 5 + 11 = 66', () => {
  assert.equal(somme('agra', { roupies: { a: 36 }, notables: { a: 8 }, tete: { a: 2 }, second: { a: 2 }, tuiles: { a: 5 }, akbar: { a: 5 }, meditation: { a: 0 } }, 'a'), 66);
  assert.deepEqual([0, 1, 2, 3, 4, 14].map((n) => pts('agra', 'akbar', { a: n })), [0, 1, 3, 5, 8, 38]);
  assert.equal(pts('agra', 'meditation', { a: 1 }), 5);
});

test('CloudAge : piste, missions, héritage, dirigeable et projets s’additionnent', () => {
  assert.equal(somme('cloudage', { piste: { a: 41 }, missions: { a: 12 }, heritage: { a: 4 }, dirigeable: { a: 9 }, projets: { a: 11 } }, 'a'), 77);
});

test('La Cosa Nostra : revenu et argent blanchi doublés, 15 au plus de gangsters, force × 2, 4 ou 6', () => {
  assert.equal(somme('la-cosa-nostra', { argent: { a: 40, b: 0 }, revenu: { a: 20, b: 0 }, gangsters: { a: 5, b: 3 }, blanchi: { a: 15, b: 0 }, tues: { a: 1, b: 0 }, force: { a: 3, b: 0 } }, 'a'), 40 + 40 + 15 + 30 + 6);
  assert.deepEqual([0, 1, 2, 3, 5].map((n) => somme('la-cosa-nostra', { tues: { a: n }, force: { a: 4 } }, 'a')), [0, 8, 16, 24, 24]);
  assert.deepEqual(tablee('la-cosa-nostra', 'gangsters', { a: 4, b: 4, c: 2 }), [0, 0, 0]);
});

test('Princes of the Renaissance : or à 6 et 3, influence à 4, chacun des ex æquo prend tout, guerres 1, 3, 6, 10', () => {
  assert.deepEqual(tablee('princes-of-the-renaissance', 'or', { a: 30, b: 12, c: 5 }), [6, 3, 0]);
  assert.deepEqual(tablee('princes-of-the-renaissance', 'influence', { a: 7, b: 7, c: 5 }), [4, 4, 0]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => pts('princes-of-the-renaissance', 'guerres', { a: n })), [0, 1, 3, 6, 10, 15, 21]);
  assert.equal(somme('princes-of-the-renaissance', { villes: { a: 17, b: 0 }, evenements: { a: 4, b: 0 }, pape: { a: 1, b: 0 }, or: { a: 9, b: 2 }, guerres: { a: 2, b: 0 } }, 'a'), 33);
});

test('Hamburgum : exemples de la règle, 4 navires = 8, 3 citoyens à 4 = 12, 5 jetons = 5 ; 1 point par 100 livres', () => {
  assert.equal(pts('hamburgum', 'navires', { a: 4 }), 8);
  assert.equal(pts('hamburgum', 'c4', { a: 3 }), 12);
  assert.equal(pts('hamburgum', 'dons', { a: 5 }), 5);
  assert.equal(pts('hamburgum', 'livres', { a: 350 }), 3);
});

test('Photograph : exemple de la règle, six bobines, trois photos floues et une réussie = 20', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9].map((n) => pts('photograph', 'p1', { a: n })), [-3, 1, 3, 4, 7, 8, 10, 11, 11]);
  assert.equal(somme('photograph', { p1: { a: 5 }, p2: { a: 1 }, p3: { a: 1 }, p4: { a: 4 }, p5: { a: 4 }, p6: { a: 0 }, floues: { a: 3 }, reussies: { a: 1 } }, 'a'), 20);
});

test('Renature : nuages en plus, plantes restantes à -1, -2, -3 et -4', () => {
  assert.equal(somme('renature', { piste: { a: 62 }, jetons: { a: 9 }, nuages: { a: 3 }, herbes: { a: 2 }, buissons: { a: 1 }, pins: { a: 2 }, chenes: { a: 1 } }, 'a'), 62 + 9 + 3 - 2 - 2 - 6 - 4);
});

test('Viceroy : exemples de la règle, 3 magies × 7 = 21, 2 séries = 24, 3 attaques non parées = -12', () => {
  assert.equal(somme('viceroy', { bonus: { a: 7 }, magie: { a: 3 } }, 'a'), 21);
  assert.equal(pts('viceroy', 'series', { a: 2 }), 24);
  assert.equal(pts('viceroy', 'attaques', { a: 3 }), -12);
  assert.equal(somme('viceroy', { cercles: { a: 6 }, infinies: { a: 7 }, lois: { a: 5 }, jetons: { a: 4 } }, 'a'), 22);
});

test('Trekking the World : voyages, rencontres et valise s’additionnent', () => {
  assert.equal(somme('trekking-the-world', { voyages: { a: 61 }, rencontres: { a: 7 }, valise: { a: 12 } }, 'a'), 80);
});

test('Hacienda : exemple de la règle, rouge 53 et bleu 52, aux deux décomptes', () => {
  const v = (k) => ({ [`m${k}`]: { a: 5, b: 4 }, [`t${k}`]: { a: 7, b: 10 }, [`h${k}`]: { a: 6, b: 11 }, [`e${k}`]: { a: 17, b: 11 }, [`p${k}`]: { a: 12, b: 8 } });
  for (const k of [1, 2]) assert.deepEqual([somme('hacienda', v(k), 'a'), somme('hacienda', v(k), 'b')], [53, 52]);
  assert.equal(pts('hacienda', 'm2', { a: 11 }), 66);
});

test('Java : exemple de la règle, palais à 10, 10 au premier et 5 aux deuxièmes', () => {
  assert.equal(somme('java', { piste: { a: 50 }, premier: { a: 10 } }, 'a'), 60);
  assert.equal(somme('java', { piste: { a: 50 }, deuxieme: { a: 10 } }, 'a'), 55);
});

test('Ulm : exemples de la règle, cathédrale 18, trois cartes pareilles 15, trois différentes 12, péniche -2 et +5', () => {
  assert.equal(somme('ulm', { cartes: { a: 3 }, cathedrales: { a: 1 } }, 'a'), 18);
  assert.equal(somme('ulm', { cartes: { a: 3 }, pareilles: { a: 1 } }, 'a'), 15);
  assert.equal(somme('ulm', { cartes: { a: 3 }, differentes: { a: 1 } }, 'a'), 12);
  assert.equal(pts('ulm', 'avant', { a: 2 }), -2);
  assert.equal(pts('ulm', 'apres', { a: 5 }), 5);
});

test('Duelosaur Island : exemple de la règle (Claire), 33 + 17 + 2 + 8 + 4 - 5 = 59', () => {
  assert.equal(somme('duelosaur-island', { visiteurs: { a: 33 }, dinosaures: { a: 17 }, attractions: { a: 2 }, series: { a: 2 }, specialistes: { a: 4 }, proces: { a: 1 } }, 'a'), 59);
});

test('Kahuna : 1 point, puis 2, puis l’écart d’îles ; rien à égalité', () => {
  assert.deepEqual(tablee('kahuna', 'm1', { a: 5, b: 3 }), [1, 0]);
  assert.deepEqual(tablee('kahuna', 'm2', { a: 4, b: 4 }), [0, 0]);
  assert.deepEqual(tablee('kahuna', 'm2', { a: 2, b: 6 }), [0, 2]);
  assert.deepEqual(tablee('kahuna', 'm3', { a: 7, b: 3 }), [4, 0]);
});

test('Super-Skill Pinball : 4-Cade n’est pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /pinball/i.test(`${j.nom}|${j.en ?? ''}`)), false);
});

// Séance 54 : fin du lot 8 (671 à 685), début du lot 9 (687 à 695).
test('New Angeles : le capital, comparé à celui de son rival', () => {
  assert.equal(somme('new-angeles', { capital: { a: 14, b: 12 } }, 'a'), 14);
  assert.deepEqual(fiche('new-angeles').joueurs, [4, 6]);
});

test('Rialto : exemple de la règle, 5 + 4 + 1 + 1 font 11, 5, 2 et 1 ; moitié des pièces et conseillers, au-dessus', () => {
  const v = { p1: { a: 1, b: 2, c: 3, d: 4 }, v1: { a: 11, b: 11, c: 11, d: 11 } };
  assert.deepEqual(['a', 'b', 'c', 'd'].map((q) => somme('rialto', v, q)), [11, 5, 2, 1]);
  assert.deepEqual([0, 1, 4, 5].map((n) => pts('rialto', 'reserve', { a: n })), [0, 1, 2, 3]);
  assert.equal(somme('rialto', { piste: { a: 20 }, batiments: { a: 9 }, reserve: { a: 7 }, p6: { a: 2 }, v6: { a: 9 } }, 'a'), 37);
});

test('Turn the Tide : autant de manches que de joueurs, au plus haut score', () => {
  const j = fiche('turn-the-tide');
  assert.deepEqual([j.gabarit, j.sens, j.joueurs], ['manches', 'haut', [3, 5]]);
  assert.deepEqual([3, 4, 5].map((n) => j.nbManches[n]), [3, 4, 5]);
});

test('Manhattan : exemple de la règle, une manche à 4, 7, 13 et 8 points', () => {
  const v = { h1: { o: 1, j: 0, v: 0, b: 0 }, q1: { o: 0, j: 1, v: 2, b: 1 }, i1: { o: 1, j: 5, v: 9, b: 6 } };
  assert.deepEqual(['o', 'j', 'v', 'b'].map((q) => somme('manhattan', v, q)), [4, 7, 13, 8]);
  assert.equal(somme('manhattan', { h6: { a: 1 }, q6: { a: 3 }, i6: { a: 4 } }, 'a'), 13);
});

test('Monumental : 1 ou 2 points l’unité, 3 de plus à qui en a le plus, à chacun des ex æquo', () => {
  assert.equal(somme('monumental', { provinces: { a: 6, b: 7 }, savoirs: { a: 2, b: 5 }, merveilles: { a: 1, b: 0 }, politiques: { a: 3, b: 4 } }, 'a'), 19);
  assert.deepEqual(tablee('monumental', 'merveilles', { a: 2, b: 2, c: 1 }), [7, 7, 2]);
  assert.equal(pts('monumental', 'automa', { a: 8 }), 2);
});

test('Les Châteaux de Bourgogne, le jeu de dés : trois phases additionnées', () => {
  assert.equal(somme('les-chateaux-de-bourgogne-le-jeu-de-des', { p1: { a: 21 }, p2: { a: 18 }, p3: { a: 15 } }, 'a'), 54);
});

test('Museum : exemple de la règle (Vincent), avec les valeurs du tableau : 47 + 22 + 21 + 10 + 2 - 3 = 99', () => {
  assert.equal(somme('museum', { piste: { a: 47 }, c1: { a: 7 }, c2: { a: 6 }, d1: { a: 3 }, d2: { a: 3 }, d3: { a: 5 }, mecene: { a: 10 }, prestige: { a: 2 }, galeries: { a: 0 }, opinion: { a: 3 } }, 'a'), 99);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => pts('museum', 'c1', { a: n })), [0, 1, 3, 5, 9, 13, 17, 22, 28, 35, 43, 52, 62, 73, 85]);
  assert.deepEqual([2, 3, 4, 5, 6, 7].map((n) => pts('museum', 'd1', { a: n })), [0, 5, 7, 11, 17, 25]);
});

test('Agricola, édition familiale : 3 par personne, 1 par tuile, ateliers par deux, dépôt par trois', () => {
  assert.equal(somme('agricola-edition-familiale', { famille: { a: 4 }, mendicite: { a: 1 }, tuiles: { a: 9 }, cereales: { a: 5 }, animaux: { a: 7 }, etables: { a: 2 }, moulin: { a: 5 }, depot: { a: 7 } }, 'a'), 12 - 3 + 9 + 5 + 7 + 2 + 2 + 2);
  assert.deepEqual(['moulin', 'vannerie', 'poterie', 'menuiserie', 'depot'].map((l) => pts('agricola-edition-familiale', l, { a: 6 })), [3, 3, 3, 3, 2]);
});

test('The Artemis Project : réserves par cinq, 3 au plus ; séries à 3 ; 2 points au plus d’outils, ex æquo compris', () => {
  assert.deepEqual([4, 5, 14, 15, 30].map((n) => pts('the-artemis-project', 'energie', { a: n })), [0, 1, 2, 3, 3]);
  assert.equal(pts('the-artemis-project', 'mineraux', { a: 22 }), 3);
  assert.equal(pts('the-artemis-project', 'series', { a: 2 }), 6);
  assert.equal(pts('the-artemis-project', 'colons', { a: 5 }), 1);
  assert.deepEqual(tablee('the-artemis-project', 'outils', { a: 4, b: 4, c: 1 }), [2, 2, 0]);
});

test('Unearth : 2, 6, 12, 20, 30 points par couleur, 5 par série de cinq, 5 dès trois merveilles', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => pts('unearth', 'r1', { a: n })), [0, 2, 6, 12, 20, 30]);
  assert.equal(somme('unearth', { r1: { a: 3 }, r2: { a: 2 }, r3: { a: 1 }, r4: { a: 1 }, r5: { a: 1 }, series: { a: 1 }, merveilles: { a: 8 }, trois: { a: 1 } }, 'a'), 12 + 6 + 2 + 2 + 2 + 5 + 8 + 5);
});

test('Evo et Rise of Tribes ne sont pas au catalogue', () => {
  assert.equal(catalogue.some((j) => /^evo$|rise of tribes/i.test(j.nom)), false);
});

test('Le Petit Prince : exemple de la règle, Bruno 45 - 6 = 39, Antoine 41', () => {
  const v = { chasseur: { a: 4 }, jardinier: { a: 2 }, blancs: { a: 6 }, roi: { a: 2 }, volcans: { a: 6, b: 2 },
    geographe: { b: 9 }, ivrogne: { b: 3 }, couleurs: { b: 3 }, boites: { b: 4 }, bruns: { b: 2 } };
  assert.equal(somme('le-petit-prince', v, 'a'), 39);
  assert.equal(somme('le-petit-prince', v, 'b'), 41);
  assert.deepEqual([0, 1, 2, 3, 5].map((n) => pts('le-petit-prince', 'roi', { a: n })), [0, 14, 7, 0, 0]);
  assert.deepEqual(['vaniteux', 'astronome', 'allumeur', 'gris', 'turc'].map((l) => pts('le-petit-prince', l, { a: 2 })), [8, 4, 2, 6, 2]);
});

test('Dragomino : 1 point par bébé dragon, 1 pour la maman', () => {
  assert.equal(somme('dragomino', { bebes: { a: 6 }, maman: { a: 1 } }, 'a'), 7);
});

test('Mariposas : papillons du Michoacán à 3, 7, 12, 17, 21, 24, puis 2 de plus chacun', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9].map((n) => pts('mariposas', 'michoacan', { a: n })), [0, 3, 7, 12, 17, 21, 24, 26, 30]);
  assert.equal(somme('mariposas', { piste: { a: 41 }, michoacan: { a: 3 }, cycle: { a: 9 }, pouvoirs: { a: 3 } }, 'a'), 65);
});

test('Barony : exemple de la règle, 70 points et 4 en ressources = 74', () => {
  assert.equal(somme('barony', { piste: { a: 70 }, ressources: { a: 4 } }, 'a'), 74);
});

test('Marrakech : 1 point par dirham et par moitié de tapis visible', () => {
  assert.equal(somme('marrakech', { dirhams: { a: 31 }, tapis: { a: 12 } }, 'a'), 43);
});

test('Say Anything : le nombre de manches suit le nombre de joueurs', () => {
  const j = fiche('say-anything');
  assert.deepEqual([j.gabarit, j.joueurs], ['manches', [3, 8]]);
  assert.deepEqual([3, 4, 5, 6, 7, 8].map((n) => j.nbManches[n]), [9, 12, 10, 12, 7, 8]);
});

// Séance 55 : fin du lot 8 (686) et du lot 9 (694 à 724).
test('Naga Raja : reliques à 3, 4, 5 et 6 points, amulettes en plus', () => {
  assert.equal(somme('naga-raja', { r3: { a: 1 }, r4: { a: 2 }, r5: { a: 1 }, maudites: { a: 1 }, amulettes: { a: 4 } }, 'a'), 3 + 8 + 5 + 6 + 4);
  assert.deepEqual(fiche('naga-raja').joueurs, [2, 2]);
});

test('Fire & Axe : villes au seul meneur, colonies doublées ou triplées, sagas à 10 et 5 par patrie', () => {
  assert.deepEqual(tablee('fire-and-axe', 'villes', { a: 4, b: 4, c: 2 }), [12, 12, 0]);
  assert.equal(somme('fire-and-axe', { route: { a: 31 }, seules: { a: 4 }, deux: { a: 5 }, trois: { a: 6 } }, 'a'), 31 + 4 + 10 + 18);
  assert.deepEqual(tablee('fire-and-axe', 'norvege', { a: 3, b: 3, c: 2 }), [30, 30, 0]);
  assert.deepEqual(tablee('fire-and-axe', 'danemark', { a: 1, b: 2, c: 2, d: 4 }), [0, 10, 10, 40]);
});

test('Mykerinos : exemple de la règle, 29 points au musée ; 5 par série', () => {
  assert.equal(somme('mykerinos', { s3: { a: 3 }, s5: { a: 3 }, s2: { a: 2 }, s1: { a: 1 } }, 'a'), 29);
  assert.equal(pts('mykerinos', 'series', { a: 2 }), 10);
});

test('Ca$h ’n Gun$ : billets par valeur, 5 000 de moins par marqueur Honte, en milliers', () => {
  assert.equal(somme('cash-n-guns', { b5: { a: 3 }, b10: { a: 2 }, b20: { a: 1 }, honte: { a: 2 } }, 'a'), 15 + 20 + 20 - 10);
});

test('Fireball Island : trésors à 1, 3, 6, 10 et 15 par couleur, cœur à 7, clichés à 5, sou à 6', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 7].map((n) => pts('fireball-island', 't1', { a: n })), [0, 1, 3, 6, 10, 15, 15]);
  assert.equal(somme('fireball-island', { t1: { a: 2 }, t2: { a: 1 }, coeur: { a: 1 }, photos: { a: 3 }, sou: { a: 1 } }, 'a'), 3 + 1 + 7 + 15 + 6);
});

test('Porta Nigra : séries de cartes à 2, 6, 12 et 20, 1 point par 3 sesterces ; exemple de la basilique', () => {
  assert.equal(somme('porta-nigra', { s4: { a: 1 }, s3: { a: 1 }, s2: { a: 1 }, s1: { a: 1 }, reserve: { a: 5 }, sesterces: { a: 8 } }, 'a'), 20 + 12 + 6 + 2 + 5 + 2);
  assert.equal(somme('porta-nigra', { piste: { a: 60 }, basilique: { a: 18 } }, 'a'), 78);
});

test('Wyatt Earp, L.A.M.A., Gang of Four, Crescendo, Kaleidos : marqués manche par manche', () => {
  const lire = (id) => { const j = fiche(id); return [j.gabarit, j.sens, j.seuil ?? j.nbManches, j.joueurs]; };
  assert.deepEqual(lire('wyatt-earp'), ['manches', 'haut', 25, [2, 4]]);
  assert.deepEqual(lire('lama'), ['manches', 'bas', 40, [2, 6]]);
  assert.deepEqual(lire('gang-of-four'), ['manches', 'bas', 100, [3, 4]]);
  assert.deepEqual(lire('crescendo'), ['manches', 'haut', 3, [2, 6]]);
  assert.deepEqual(lire('kaleidos'), ['manches', 'haut', 10, [2, 12]]);
  assert.match(fiche('lama').alias, /Lama/);
});

test('Tournay et Symbiose : trois sommes à additionner', () => {
  assert.equal(somme('tournay', { prestige: { a: 15 }, quartier: { a: 22 }, remparts: { a: 3 } }, 'a'), 40);
  assert.equal(somme('symbiose', { gauche: { a: 8 }, centre: { a: 19 }, droite: { a: 6 } }, 'a'), 33);
});

test('Solenia : paires à 1, 3, 6 et 10 étoiles, 1 étoile par deux ressources', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6].map((n) => pts('solenia', 'paires', { a: n })), [0, 1, 3, 6, 10, 10]);
  assert.equal(somme('solenia', { etoiles: { a: 12 }, livraisons: { a: 20 }, paires: { a: 3 }, ressources: { a: 5 } }, 'a'), 12 + 20 + 6 + 2);
});

test('Amyitis : la faveur dépend du nombre de joueurs', () => {
  assert.deepEqual([2, 3, 4, 5].map((n) => pts('amyitis', 'jardins', { a: n, b: 0, c: 0, d: 0 })), [0, 5, 5, 10]);
  assert.deepEqual([3, 4, 5, 6].map((n) => pts('amyitis', 'jardins', { a: n, b: 0, c: 0 })), [0, 5, 5, 10]);
  assert.deepEqual([4, 5, 6, 7].map((n) => pts('amyitis', 'jardins', { a: n, b: 0 })), [0, 5, 5, 10]);
  assert.equal(somme('amyitis', { piste: { a: 44 }, jardins: { a: 3, b: 1, c: 1, d: 1 }, ressources: { a: 2 } }, 'a'), 51);
});

test('Olympos : 1 point par territoire, 2 en Atlantide et par découverte, 2 de moins pour les Kères', () => {
  assert.equal(somme('olympos', { temps: { a: 3 }, prestige: { a: 6 }, territoires: { a: 7 }, atlantide: { a: 2 }, decouvertes: { a: 5 }, merveilles: { a: 10 }, primes: { a: 8 }, destin: { a: 2 }, keres: { a: 1 } }, 'a'), 3 + 6 + 7 + 4 + 10 + 10 + 8 + 2 - 2);
});

test('FITS : quatre plateaux, cases vides en moins, paires à 3 et symboles seuls à -3', () => {
  assert.equal(somme('fits', { l1: { a: 5 }, v1: { a: 3 }, n2: { a: 6 }, v2: { a: 2 }, n3: { a: -1 }, v3: { a: 4 }, p4: { a: 2 }, s4: { a: 1 }, v4: { a: 5 } }, 'a'), -1);
});

test('Happy City : exemple de la règle, 5 habitants et 8 cœurs font 40', () => {
  assert.equal(somme('happy-city', { habitants: { a: 5 }, coeurs: { a: 8 } }, 'a'), 40);
});

test('Koryŏ : la valeur de la famille au seul majoritaire, rien à égalité', () => {
  assert.deepEqual(tablee('koryo', 'f9', { a: 3, b: 2, c: 0 }), [9, 0, 0]);
  assert.deepEqual(tablee('koryo', 'f6', { a: 2, b: 2, c: 1 }), [0, 0, 0]);
  assert.deepEqual([9, 8, 7, 6, 5, 4, 3, 2].map((k) => pts('koryo', `f${k}`, { a: 1, b: 0 })), [9, 8, 7, 6, 5, 4, 3, 2]);
  assert.equal(somme('koryo', { f1: { a: 1 }, jetons: { a: 3 }, evenements: { a: 2 } }, 'a'), 2);
});

test('For a Crown : l’héritage vaut 10 rubis, 1 de plus au plus riche, 1 de moins au plus de bandits', () => {
  assert.deepEqual(tablee('for-a-crown', 'pieces', { a: 5, b: 5, c: 2 }), [1, 1, 0]);
  assert.deepEqual(tablee('for-a-crown', 'bandits', { a: 2, b: 0, c: 1 }), [-1, 0, 0]);
  assert.equal(somme('for-a-crown', { rubis: { a: 7 }, heritage: { a: 1 }, influent: { a: 1 } }, 'a'), 18);
});

test('Yin Yang : exemple de la règle, soie 15, Yang 9, trois royaumes 9', () => {
  assert.equal(somme('yin-yang', { soie: { a: 5 }, yang: { a: 7 }, approbation: { a: 3 } }, 'a'), 33);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 8].map((n) => pts('yin-yang', 'jade', { a: n })), [1, 3, 6, 10, 15, 21, 21]);
  assert.deepEqual([pts('yin-yang', 'temples', { a: 5 }), pts('yin-yang', 'avance', { a: 9 }), pts('yin-yang', 'missions', { a: 2 })], [6, 6, 12]);
});

test('les sept écartés de la séance 55 ne sont pas au catalogue', () => {
  for (const nom of [/^imagine$/i, /^moustache$/i, /^jericho$/i, /^dreams$/i, /^mediterr[aá]neo$/i, /^showtime$/i, /^la famiglia$/i]) {
    assert.equal(catalogue.some((j) => nom.test(j.nom) || nom.test(j.en ?? '')), false, String(nom));
  }
});

// --- Rééditions des 300 premiers jeux (séance 56) : les 33 dernières lignes « fusion » du registre ---
test('rééditions : chaque titre trouve la fiche qui le porte', () => {
  const titres = {
    eclipse: /Second Dawn/, 'great-western-trail': /deuxième édition/, agricola: /édition révisée/, concordia: /Concordia Venus/,
    'through-the-ages': /Histoire vous appartient/, dominion: /Intrigue/, 'twilight-imperium': /troisième édition/,
    '7-wonders': /deuxième édition/, 'camel-up': /deuxième édition/, 'century-la-route-des-epices': /Golem/, kemet: /Blood and Sand/,
    dixit: /Odyssey/, azul: /Chocolatier/, 'smash-up': /Awesome Level 9000/, 'railroad-ink': /Blazing Red/,
    'saint-petersbourg': /deuxième édition/, 'castles-of-mad-king-ludwig': /Collector/, kingsburg: /deuxième édition/,
    'catan-le-jeu-de-cartes': /Rivals for Catan/, ascension: /Storm of Souls/, 'le-sherif-de-nottingham': /deuxième édition/,
    'android-netrunner': /System Gateway/, '6-qui-prend': /25 Jahre/, carcassonne: /Hiver/, medina: /deuxième édition/, catan: /Star Trek/,
  };
  for (const [id, t] of Object.entries(titres)) assert.match(fiche(id).alias ?? '', t, id);
  assert.match(fiche('dixit').alias, /Journey/);
  for (const t of [/Science Fiction Double Feature/, /Pretty Pretty/, /Monster Smash/, /Your Fault/]) assert.match(fiche('smash-up').alias, t);
  assert.match(fiche('ascension').alias, /Return of the Fallen/);
  assert.match(fiche('dominion').alias, /deuxième édition/);
});

test('rééditions : le registre n’a plus aucune ligne à fusionner', () => {
  const registre = JSON.parse(readFileSync(new URL('../atelier/extension/registre.json', import.meta.url), 'utf8'));
  assert.equal(registre.filter((l) => l.st === 'fusion').length, 0);
  const fusionnes = registre.filter((l) => l.st === 'fusionné');
  assert.equal(fusionnes.length, 67);
  for (const l of fusionnes) fiche(l.id);
});

test('rééditions : les fiches dont le décompte ou la tablée change', () => {
  assert.deepEqual(fiche('dixit').joueurs, [3, 12]);
  assert.match(fiche('dixit').rappel.join(' '), /seconde image/);
  assert.ok(fiche('concordia').lignes.some((l) => l.id === 'venus'));
  assert.deepEqual(fiche('concordia').joueurs, [2, 6]);
  assert.deepEqual(controleFiche(fiche('concordia')), []);
  assert.deepEqual(fiche('saint-petersbourg').joueurs, [2, 5]);
  assert.match(fiche('saint-petersbourg').rappel.join(' '), /marché/);
  assert.match(fiche('kemet').rappel.join(' '), /9 points/);
  assert.match(fiche('eclipse').rappel.join(' '), /huit manches/i);
  assert.match(fiche('catan-le-jeu-de-cartes').rappel.join(' '), /13 pour/);
  assert.match(fiche('railroad-ink').rappel.join(' '), /lac de lave/);
  assert.match(fiche('le-sherif-de-nottingham').rappel.join(' '), /adjoints/);
});

test('Millennium Blades : de 2 à 5 joueurs, cinq places de tournoi', () => {
  assert.deepEqual(fiche('millennium-blades').joueurs, [2, 5]);
});
