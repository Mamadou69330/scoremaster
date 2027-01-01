// Étape 12, famille 7 : Colosseum sur le socle des manches à barème (js/jeux/baremes.js). Cinq tours ; à chaque tour,
// le nombre du programme joué et les jetons qui attirent la foule ; seul le meilleur spectacle de chacun compte.
// Règle relue sur rulespal.com le 1er janvier 2027 ; l'exemple de la règle repris par la fiche provisoire (un Circus
// Maximus auquel il manque deux éléments : 24 spectateurs, 70 avec ce qui attire la foule) est rejoué ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAREMES, colosseum, spectateursColosseum } from '../js/jeux/baremes.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const NOMS = { p1: 'Camille', p2: 'Hugo', p3: 'Inès', p4: 'Yanis' };
const nom = (id) => NOMS[id] ?? id;
const fois = (n, jeton) => Array.from({ length: n }, () => jeton);
// Un tour en écriture courte : pour chaque joueur, [programme, ...jetons] ; « ! » coche son podium à l'égalité.
const tour = (...mains) => ({ table: {}, mains: Object.fromEntries(mains.map(([programme, ...reste], i) => {
  const atouts = reste.filter((j) => j !== '!');
  return [`p${i + 1}`, { programme, ...(atouts.length ? { atouts } : {}), ...(reste.includes('!') ? { podium: true } : {}) }];
})) });
const partieDe = (n, donnes) => ({ participants: table(n), detail: { ...colosseum.depart(), donnes } });
const EXEMPLE = [24, 'abonne', ...fois(3, 'ancien'), ...fois(2, 'vedette'), 'empereur', 'consul', ...fois(2, 'senateur')];

test('Colosseum : sa fiche au catalogue et son module, cinq tours de 3 à 5 joueurs', () => {
  assert.ok(BAREMES.includes(colosseum));
  const jeu = fiche('colosseum');
  assert.equal(moduleDuJeu(jeu), colosseum);
  assert.deepEqual(colosseum.joueurs, [3, 5]);
  assert.equal(colosseum.manches(partieDe(3, [])), 5);
  assert.equal(jeu.gabarit, undefined, 'la fiche ne garde pas de gabarit');
  assert.equal(jeu.lignes, undefined, 'la fiche ne garde pas de lignes');
  assert.ok(jeu.theme?.fond, 'la fiche garde son thème');
  assert.equal(rappelDuJeu(jeu).verifie, true);
  assert.ok(rappelDuJeu(jeu).lignes.length >= 3);
  assert.deepEqual(optionsDuJeu(jeu), []);
  assert.equal(refusTablee(jeu, table(2)), 'Colosseum se joue de 3 à 5 joueurs.');
  assert.deepEqual(colosseum.fin, { phrase: 'le meilleur spectacle l’emporte' });
  assert.equal(colosseum.libelleTotal, 'Meilleur', 'le détail n’écrit pas « Total » sous une colonne qui n’est pas une somme');
});

test('Colosseum : les spectateurs d’un spectacle, l’exemple de la fiche provisoire fait 70', () => {
  const [programme, ...atouts] = EXEMPLE;
  // 24 + 5 (abonnement) + 15 (trois anciens programmes) + 8 (deux vedettes) + 7 + 5 + 6 (Empereur, Consul, deux Sénateurs).
  assert.deepEqual(spectateursColosseum(programme, atouts), {
    points: 70,
    lignes: ['Programme : 24', 'Anciens +15, abonnés +5, vedettes +8', 'Empereur +7, Consuls +5, Sénateurs +6'],
  });
  // Un podium (donné par l'app) et deux médailles rendues : 9 de plus.
  assert.deepEqual(spectateursColosseum(24, [...atouts, 'medaille', 'medaille'], 1), {
    points: 79,
    lignes: ['Programme : 24', 'Anciens +15, abonnés +5, vedettes +8', 'Empereur +7, Consuls +5, Sénateurs +6', 'Podiums +3, médailles +6'],
  });
  assert.deepEqual(spectateursColosseum(12, []), { points: 12, lignes: ['Programme : 12'] });
});

test('Colosseum : sans spectacle (programme à 0), aucun spectateur, quels que soient les jetons et les podiums', () => {
  assert.deepEqual(spectateursColosseum(0, ['abonne', 'empereur'], 2), { points: 0, lignes: ['Pas de spectacle à cette manche'] });
});

test('Colosseum : le programme est exigé, les jetons ne le sont pas', () => {
  const p = partieDe(3, [tour([24], [0], [])]);
  const [d] = p.detail.donnes;
  delete d.mains.p3.programme;
  assert.equal(colosseum.manque(d, p, nom), 'Il manque le programme d’Inès.');
  d.mains.p3.programme = 18;
  assert.equal(colosseum.manque(d, p, nom), null);
  assert.deepEqual(colosseum.points(d, p), { p1: 24, p2: 0, p3: 18 });
});

test('Colosseum : chaque jeton a son maximum ; l’Empereur se reprend d’un second toucher', () => {
  const p = partieDe(3, [colosseum.nouvelleDonne()]);
  const [d] = p.detail.donnes;
  const champ = colosseum.tousLesChamps(p).find((c) => c.cle === 'atouts');
  assert.deepEqual(colosseum.cartesDe(champ).map((c) => c.valeur), ['ancien', 'abonne', 'vedette', 'medaille', 'empereur', 'consul', 'senateur']);
  assert.deepEqual(colosseum.cartesDe(champ).map((c) => colosseum.foisDe(champ, c.valeur)), [4, 10, 7, 9, 1, 2, 3]);
  assert.equal(colosseum.toucher(p, d, 'p1', champ, 'empereur'), null);
  assert.deepEqual(d.mains.p1.atouts, ['empereur']);
  assert.equal(colosseum.toucher(p, d, 'p1', champ, 'empereur'), null);
  assert.equal(d.mains.p1.atouts, undefined);
  for (let i = 0; i < 2; i += 1) assert.equal(colosseum.toucher(p, d, 'p1', champ, 'consul'), null);
  assert.equal(colosseum.toucher(p, d, 'p1', champ, 'consul'), 'Deux Consuls au plus.');
});

test('Colosseum : un seul Empereur, deux Consuls et trois Sénateurs pour toute la tablée', () => {
  const empereurs = partieDe(3, [tour([24, 'empereur'], [20, 'empereur'], [18])]);
  assert.equal(colosseum.manque(empereurs.detail.donnes[0], empereurs, nom), 'Il n’y a qu’un Empereur : il est compté chez Camille et chez Hugo.');
  const consuls = partieDe(3, [tour([24, 'consul', 'consul'], [20, 'consul'], [18])]);
  assert.equal(colosseum.manque(consuls.detail.donnes[0], consuls, nom), 'Il n’y a que 2 Consuls : 3 sont comptés.');
  const senateurs = partieDe(3, [tour([24, ...fois(3, 'senateur')], [20, 'senateur'], [18])]);
  assert.equal(colosseum.manque(senateurs.detail.donnes[0], senateurs, nom), 'Il n’y a que 3 Sénateurs : 4 sont comptés.');
  const bon = partieDe(3, [tour([24, 'empereur', 'consul'], [20, 'consul', ...fois(2, 'senateur')], [18, 'senateur'])]);
  assert.equal(colosseum.manque(bon.detail.donnes[0], bon, nom), null);
});

test('Colosseum : le podium va au meilleur spectacle depuis le début, et l’app l’ajoute seule aux tours suivants', () => {
  const p = partieDe(3, [tour([30], [12], [20]), tour([10], [40], [0])]);
  const [un, deux] = p.detail.donnes;
  assert.equal(colosseum.marque(un, p, nom).court, 'Podium : Camille');
  assert.equal(colosseum.manque(deux, p, nom), null);
  // Camille a son podium du tour 1 : 10 + 3.
  assert.deepEqual(colosseum.points(deux, p), { p1: 13, p2: 40, p3: 0 });
  assert.deepEqual(colosseum.apercu(deux, p, 'p1', nom), { points: 13, lignes: ['Programme : 10', 'Podiums +3'] });
  // Hugo passe en tête avec 40 : le podium du tour 2 est pour lui.
  assert.equal(colosseum.marque(deux, p, nom).court, 'Podium : Hugo');
  assert.ok(!colosseum.champsDe(p, deux, 'p1').some((c) => c.cle === 'podium'), 'sans égalité, rien à cocher');
});

test('Colosseum : seul le meilleur spectacle de chacun compte, pas la somme', () => {
  // Camille mène après les tours 1 et 2 : 45 + 3 au tour 2, 40 + 6 au tour 3.
  const p = partieDe(3, [tour([30], [12], [20]), tour([45], [40], [0]), tour([40], [38], [21])]);
  assert.deepEqual(colosseum.totaux(p, 1), { p1: 30, p2: 12, p3: 20 });
  assert.deepEqual(colosseum.points(p.detail.donnes[2], p), { p1: 46, p2: 38, p3: 21 });
  assert.deepEqual(colosseum.totaux(p), { p1: 48, p2: 40, p3: 21 });
});

test('Colosseum : la partie finit après cinq tours, le meilleur spectacle gagne ; une égalité partage la victoire', () => {
  // Meneurs : Camille (30), Hugo (40), Inès (41), Inès.
  const quatre = partieDe(3, [tour([30], [12], [20]), tour([10], [40], [5]), tour([10], [8], [41]), tour([10], [8], [5])]);
  assert.equal(colosseum.finie(quatre), false);
  assert.deepEqual(colosseum.totaux(quatre), { p1: 30, p2: 40, p3: 41 });
  // Au dernier tour : Camille 52 + 3, Hugo 52 + 3, Inès 30 + 6.
  const cinq = partieDe(3, [...quatre.detail.donnes, tour([52], [52], [30])]);
  assert.equal(colosseum.finie(cinq), true);
  const r = colosseum.resultat(cinq);
  assert.deepEqual(r.scores, { p1: 55, p2: 55, p3: 41 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
  assert.equal(colosseum.marque(cinq.detail.donnes[4], cinq, nom).court, 'Meilleur spectacle : Camille et Hugo (55)');
});

test('Colosseum : à égalité pour le podium, il va au plus riche : une coche chez les ex æquo, au tour suivant', () => {
  const egal = tour([30], [30], [20]);
  assert.equal(colosseum.marque(egal, partieDe(3, [egal]), nom).court, 'Podium : Camille ou Hugo, au plus riche');
  const sans = partieDe(3, [egal, tour([10], [40], [0])]);
  const deux = sans.detail.donnes[1];
  assert.deepEqual(['p1', 'p2', 'p3'].map((id) => colosseum.champsDe(sans, deux, id).some((c) => c.cle === 'podium')), [true, true, false]);
  assert.equal(colosseum.manque(deux, sans, nom), 'Égalité à la manche 1 : coche le podium chez le plus riche, Camille ou Hugo.');
  const avec = partieDe(3, [egal, tour([10, '!'], [40], [0])]);
  assert.equal(colosseum.manque(avec.detail.donnes[1], avec, nom), null);
  assert.deepEqual(colosseum.points(avec.detail.donnes[1], avec), { p1: 13, p2: 40, p3: 0 });
  const double = partieDe(3, [egal, tour([10, '!'], [40, '!'], [0])]);
  assert.equal(colosseum.manque(double.detail.donnes[1], double, nom), 'Un seul podium pour la manche 1 : il est coché chez Camille et chez Hugo.');
});

test('Colosseum : un podium gagné à l’égalité compte aussi aux tours d’après', () => {
  // Égalité au tour 1, podium coché chez Hugo au tour 2 ; Inès mène seule après le tour 2 (50).
  const p = partieDe(3, [tour([30], [30], [20]), tour([10], [12, '!'], [50]), tour([10], [20], [10])]);
  assert.equal(colosseum.blocage(p, nom), null);
  assert.deepEqual(colosseum.points(p.detail.donnes[1], p), { p1: 10, p2: 15, p3: 50 });
  assert.deepEqual(colosseum.points(p.detail.donnes[2], p), { p1: 10, p2: 23, p3: 13 });
});

test('Colosseum : le dernier tour ne donne pas de podium, son résumé nomme le meilleur spectacle de la partie', () => {
  // Camille mène le tour 1, puis Hugo les tours 2, 3 et 4 : au dernier tour, 61 + 3 pour Camille, 8 + 9 pour Hugo.
  const donnes = [tour([30], [12], [20]), tour([10], [40], [0]), tour([10], [8], [0]), tour([10], [8], [0]), tour([61], [8], [0])];
  const p = partieDe(3, donnes);
  assert.equal(colosseum.blocage(p, nom), null);
  assert.deepEqual(colosseum.points(donnes[4], p), { p1: 64, p2: 17, p3: 0 });
  assert.equal(colosseum.marque(donnes[4], p, nom).court, 'Meilleur spectacle : Camille (64)');
});
