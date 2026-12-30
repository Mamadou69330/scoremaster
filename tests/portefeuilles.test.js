// Étape 12, famille 4 : les dix jeux à portefeuille (js/jeux/portefeuilles.js), sur le socle js/jeux/portefeuille.js.
// Les règles viennent des pages lues sur rulespal.com (étape 11, relues en séance 68) ; les exemples chiffrés des
// règles sont repris quand la page en donne (Imperial : la France à 17 points ; Chicago 1875 : deux actions à 100).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PORTEFEUILLES, j1830, j1846, shikoku1889, j1862, chesapeake18, imperial, skymines, stockpile, chicago1875, panamax,
  OBLIGATIONS_IMPERIAL, facteurImperial } from '../js/jeux/portefeuilles.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const IDS = ['p1', 'p2', 'p3', 'p4'];

function remplir(jeu, { cours = {}, ...mains }, depart = jeu.depart()) {
  let d = depart;
  for (const [t, n] of Object.entries(cours)) d = jeu.fixerCours(d, t, n);
  for (const [id, main] of Object.entries(mains)) {
    for (const [cle, n] of Object.entries(main)) {
      if (Array.isArray(n)) for (const j of n) ({ detail: d } = jeu.basculer(d, IDS, id, cle, j));
      else if (jeu.lignes.some((l) => l.id === cle)) d = jeu.fixerLigne(d, id, cle, n);
      else if (cle.includes('/')) d = jeu.fixerParts(d, id, cle.split('/')[1], cle.split('/')[0], n);
      else d = jeu.fixerParts(d, id, jeu.sortes[0].id, cle, n);
    }
  }
  return d;
}

test('portefeuilles : dix jeux sur le même écran, chacun avec sa fiche au catalogue', () => {
  assert.deepEqual(PORTEFEUILLES.map((j) => j.id), ['1830', '1846', 'shikoku-1889', '1862', '18chesapeake', 'imperial', 'skymines', 'stockpile', 'chicago-1875', 'panamax']);
  assert.deepEqual(PORTEFEUILLES.map((j) => j.joueurs), [[2, 7], [3, 5], [2, 6], [2, 8], [2, 6], [2, 6], [1, 4], [2, 5], [2, 4], [2, 4]]);
  for (const j of PORTEFEUILLES) {
    const jeu = fiche(j.id);
    assert.equal(moduleDuJeu(jeu), j, j.id);
    assert.equal(jeu.gabarit, undefined, `${j.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${j.id} : la fiche ne garde pas de lignes`);
    assert.equal(jeu.source, undefined, `${j.id} : le rappel est porté par le module`);
    assert.ok(jeu.theme?.fond, `${j.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 3, j.id);
    for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, `${j.id} : pas de tiret long`);
    // Chaque titre a un identifiant et un nom court uniques, qui tient sur une tuile.
    for (const d of j.options.length ? j.options[0].choix.map((c) => j.depart({ [j.options[0].id]: c.valeur })) : [j.depart()]) {
      const titres = j.titres(d);
      assert.equal(new Set(titres.map((t) => t.id)).size, titres.length, `${j.id} : identifiants uniques`);
      assert.equal(new Set(titres.map((t) => t.court)).size, titres.length, `${j.id} : noms courts uniques`);
      for (const t of titres) assert.ok(t.court.length <= 11 && t.nom.length >= t.court.length, `${j.id} : ${t.court}`);
    }
    assert.ok(j.regles.textes?.table && j.regles.textes?.aideTable && j.regles.textes?.aideMain, `${j.id} : textes de l’écran`);
  }
  assert.equal(refusTablee(fiche('1846'), table(2)), '1846 : The Race for the Midwest se joue de 3 à 5 joueurs.');
  assert.equal(refusTablee(fiche('skymines'), table(1)), null);
});

test('1830 : huit compagnies de dix actions, six compagnies privées à leur valeur nominale', () => {
  assert.deepEqual(j1830.titres(j1830.depart()).map((t) => t.court), ['PRR', 'NYC', 'CPR', 'B&O', 'C&O', 'Erie', 'NNH', 'B&M']);
  assert.deepEqual(j1830.jetonsDe('privees').map((j) => [j.nom, j.valeur]), [['SV', 20], ['CS', 40], ['DH', 70], ['MH', 110], ['CA', 160], ['BO', 220]]);
  assert.equal(j1830.partsRegle.total, 10);
  assert.equal(j1830.coursRegle.max, 350);
  const d = remplir(j1830, { cours: { prr: 126, nyc: 90 }, p1: { argent: 1200, prr: 3, privees: ['mh'] }, p2: { argent: 950, prr: 2, nyc: 6 } });
  assert.deepEqual(j1830.totaux(partie(2, d)), { p1: 1200 + 378 + 110, p2: 950 + 252 + 540 });
  assert.deepEqual(j1830.resultat(partie(2, d)).vainqueurs, ['p2']);
  // Le certificat du président vaut deux actions : 2 + 8 font les dix actions, une onzième est une erreur de saisie.
  const trop = remplir(j1830, { p3: { argent: 0, prr: 6 } }, d);
  assert.equal(j1830.blocage(partie(3, trop)), 'PRR : 11 actions saisies, il n’en existe que 10.');
  // Une compagnie privée n'a qu'un porteur.
  const pris = j1830.basculer(d, IDS, 'p2', 'privees', 'mh');
  assert.equal(pris.repris, 'p1');
  // Égalité : la règle lue ne départage pas.
  const egal = remplir(j1830, { cours: { prr: 100 }, p1: { argent: 500 }, p2: { argent: 300, prr: 2 } });
  assert.deepEqual(j1830.resultat(partie(2, egal)).vainqueurs, ['p1', 'p2']);
});

test('1846 : sept compagnies, les compagnies privées au prix affiché si la partie finit avant la phase III', () => {
  assert.deepEqual(j1846.titres(j1846.depart()).map((t) => t.court), ['B&O', 'C&O', 'Erie', 'GT', 'IC', 'NYC', 'PRR']);
  assert.equal(j1846.coursRegle.max, 550);
  assert.equal(j1846.lignes.find((l) => l.id === 'privees').jetons, undefined, 'un montant au pavé, pas des jetons');
  const d = remplir(j1846, { cours: { ic: 150, gt: 80 }, p1: { argent: 800, ic: 2, privees: 40 }, p2: { argent: 1000, gt: 1 }, p3: { argent: 0 } });
  assert.deepEqual(j1846.totaux(partie(3, d)), { p1: 1140, p2: 1080, p3: 0 });
});

test('Shikoku 1889 : sept compagnies, sept compagnies privées de A à G', () => {
  assert.deepEqual(shikoku1889.titres(shikoku1889.depart()).map((t) => t.court), ['AR', 'IR', 'SR', 'KO', 'TR', 'KU', 'UR']);
  assert.deepEqual(shikoku1889.jetonsDe('privees').map((j) => j.valeur), [20, 30, 40, 50, 60, 80, 150]);
  assert.equal(shikoku1889.coursRegle.max, 350);
  const d = remplir(shikoku1889, { cours: { ar: 100 }, p1: { argent: 420, ar: 2, privees: ['g', 'a'] }, p2: { argent: 600 } });
  assert.equal(shikoku1889.total(partie(2, d), 'p1'), 420 + 200 + 170);
});

test('1862 : vingt compagnies, le certificat du directeur vaut trois parts sur dix', () => {
  const titres = j1862.titres(j1862.depart());
  assert.equal(titres.length, 20);
  assert.deepEqual(titres.slice(0, 4).map((t) => t.court), ['E&H', 'ECR', 'ENR', 'ESR']);
  assert.equal(j1862.regles.filtre, true, 'liste longue : un portefeuille ne montre que les compagnies en jeu');
  assert.equal(j1862.lignes.length, 1, 'pas de compagnies privées');
  const d = remplir(j1862, { cours: { ecr: 200 }, p1: { argent: 300, ecr: 3 }, p2: { argent: 100, ecr: 7 } });
  assert.deepEqual(j1862.totaux(partie(2, d)), { p1: 900, p2: 1500 });
  assert.equal(j1862.blocage(partie(2, j1862.fixerParts(d, 'p1', 'parts', 'ecr', 4))), 'ECR : 11 actions saisies, il n’en existe que 10.');
});

test('18Chesapeake : huit compagnies, six compagnies privées dont Cornelius Vanderbilt à 200', () => {
  assert.deepEqual(chesapeake18.titres(chesapeake18.depart()).map((t) => t.court), ['B&O', 'C&A', 'C&O', 'LV', 'N&W', 'PRR', 'P&LE', 'SRR']);
  assert.deepEqual(chesapeake18.jetonsDe('privees').map((j) => [j.nom, j.valeur]), [['P1', 20], ['P2', 40], ['P3', 50], ['P4', 80], ['P5', 100], ['P6', 200]]);
  const d = remplir(chesapeake18, { cours: { bo: 95 }, p1: { argent: 100, bo: 2, privees: ['p6'] }, p2: { argent: 480 } });
  assert.deepEqual(chesapeake18.totaux(partie(2, d)), { p1: 490, p2: 480 });
});

test('Imperial : le facteur de puissance se lit sur les points, de 0 à 5', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 14, 15, 17, 19, 20, 24, 25].map(facteurImperial), [0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5]);
  assert.deepEqual(OBLIGATIONS_IMPERIAL.map((o) => [o.credit, o.valeur]), [[2, 1], [4, 2], [6, 3], [9, 4], [12, 5], [16, 6], [20, 7], [25, 8], [30, 9]]);
  assert.equal(imperial.coursRegle.max, 25);
});

test('Imperial : intérêt des obligations fois le facteur de la nation, plus l’argent', () => {
  assert.deepEqual(optionsDuJeu(fiche('imperial')).map((o) => o.id), ['edition']);
  const d0 = imperial.depart();
  assert.deepEqual(imperial.titres(d0).map((t) => t.nom), ['Autriche-Hongrie', 'Italie', 'France', 'Grande-Bretagne', 'Allemagne', 'Russie']);
  // L'exemple de la règle : la France a 17 points, facteur 3 ; son obligation de 12 millions rapporte 5 : 15.
  let d = remplir(imperial, { cours: { france: 17, russie: 25, italie: 4 }, p1: { argent: 6, france: ['o12'] }, p2: { argent: 2, russie: ['o30', 'o2'], italie: ['o9'] } });
  assert.equal(imperial.valeur(d, 'p1', 'france'), 15);
  assert.deepEqual(imperial.totaux(partie(2, d)), { p1: 21, p2: 2 + 50 });
  // Une obligation n'existe qu'une fois par nation.
  const pris = imperial.basculer(d, IDS, 'p1', 'russie', 'o30');
  assert.equal(pris.repris, 'p2');
  // Égalité : la plus grosse somme de crédits dans la nation la plus puissante, puis dans la suivante.
  d = remplir(imperial, { cours: { france: 20, russie: 25 }, p1: { argent: 0, russie: ['o2'], france: ['o4'] }, p2: { argent: 4, russie: ['o4'], france: [] }, p3: { argent: 10 } });
  // p1 : 1 × 5 + 2 × 4 = 13 ; p2 : 4 + 2 × 5 = 14 ; p3 : 10. On égalise p1 et p2.
  d = imperial.fixerLigne(d, 'p1', 'argent', 1);
  assert.deepEqual(imperial.totaux(partie(3, d)), { p1: 14, p2: 14, p3: 10 });
  assert.deepEqual(imperial.resultat(partie(3, d)).rangs, { p2: 1, p1: 2, p3: 3 }, 'p2 a prêté 4 à la Russie, p1 2');
});

test('Imperial 2030 : les six puissances de 2030 sur la même tuile', () => {
  const d = imperial.depart({ edition: '2030' });
  assert.deepEqual(imperial.titres(d).map((t) => t.nom), ['Russie', 'Chine', 'Inde', 'Brésil', 'États-Unis', 'Europe']);
  // L'exemple de la règle : l'Inde à 17 points, obligation de 12 millions : 5 × 3 = 15.
  const e = remplir(imperial, { cours: { inde: 17 }, p1: { argent: 0, inde: ['o12'] }, p2: { argent: 3 } }, d);
  assert.deepEqual(imperial.totaux(partie(2, e)), { p1: 15, p2: 3 });
  assert.deepEqual(imperial.optionsDe(e), { edition: '2030' });
});

test('Skymines : pièces visibles de la station fois les parts, liquidités, hélium-3 et recherche', () => {
  assert.deepEqual(skymines.titres(skymines.depart()).map((t) => t.nom), ['Astrogo', 'Tawac', 'Skymine', 'Minerva']);
  assert.deepEqual(skymines.lignes.map((l) => l.id), ['liquidites', 'helium', 'recherche']);
  // L'exemple de la règle : 5 parts sur la piste et 2 sur des cartes font 7 parts.
  const d = remplir(skymines, { cours: { astrogo: 6, minerva: 3 }, p1: { liquidites: 12, astrogo: 7, helium: 15, recherche: 20 }, p2: { liquidites: 30, minerva: 4 } });
  assert.deepEqual(skymines.totaux(partie(2, d)), { p1: 12 + 42 + 15 + 20, p2: 30 + 12 });
  assert.equal(skymines.partsRegle.total, undefined);
});

test('Stockpile : majorités à 10 ou 5, actions fractionnées comptées double, vente au cours final', () => {
  assert.deepEqual(stockpile.titres(stockpile.depart()).map((t) => t.nom), ['American Automotive', 'Bottomline Bank', 'Cosmic Computers', 'Epic Electric', 'Leading Laboratories', 'Stanford Steel']);
  assert.deepEqual(stockpile.sortes.map((s) => s.poids), [1, 2]);
  const d = remplir(stockpile, { cours: { aa: 7, bb: 3, cc: 10 },
    p1: { argent: 21, aa: 2, 'aa/doubles': 1, bb: 1 },
    p2: { argent: 34, aa: 3, bb: 1 },
    p3: { argent: 8, cc: 1 } });
  const p = partie(3, d);
  // AA : p1 a 2 + 2 = 4, p2 a 3 : p1 seul. BB : égalité, 5 chacun. CC : p3 seul.
  assert.deepEqual(stockpile.majorites(p), { aa: { ids: ['p1'], prime: 10 }, bb: { ids: ['p1', 'p2'], prime: 5 }, cc: { ids: ['p3'], prime: 10 } });
  assert.deepEqual(stockpile.totaux(p), { p1: 21 + 28 + 3 + 15, p2: 34 + 21 + 3 + 5, p3: 8 + 10 + 10 });
  assert.deepEqual(stockpile.resultat(p).vainqueurs, ['p1']);
});

test('Chicago 1875 : actions au cours final, 200 dollars par objectif public, qui départage aussi', () => {
  const titres = chicago1875.titres(chicago1875.depart());
  assert.ok(titres.length >= 15);
  assert.equal(chicago1875.regles.filtre, true);
  assert.equal(chicago1875.coursRegle.max, 400);
  assert.equal(chicago1875.partsRegle.max, 6, 'jamais plus de 60 % d’une compagnie');
  // L'exemple de la règle : deux actions d'une compagnie à 100 dollars valent 200.
  let d = remplir(chicago1875, { cours: { elgin: 100 }, p1: { argent: 0, elgin: 2 }, p2: { argent: 0, objectifs: 1 } });
  assert.deepEqual(chicago1875.totaux(partie(2, d)), { p1: 200, p2: 200 });
  assert.deepEqual(chicago1875.resultat(partie(2, d)).vainqueurs, ['p2'], 'à égalité, le plus d’objectifs publics');
  d = chicago1875.fixerParts(chicago1875.fixerLigne(d, 'p1', 'objectifs', 1), 'p1', 'parts', 'elgin', 0);
  assert.deepEqual(chicago1875.resultat(partie(2, d)).vainqueurs, ['p1', 'p2'], 'sinon victoire partagée');
});

test('Panamax : argent, conseillers, primes de directeur, actions au cours du marché, 15 par renflouement', () => {
  assert.deepEqual(panamax.titres(panamax.depart()).map((t) => t.court), ['Rouge', 'Verte', 'Jaune', 'Noire']);
  assert.deepEqual(panamax.jetonsDe('primes').map((j) => j.valeur), [3, 5, 7]);
  assert.equal(panamax.partsRegle.total, 5);
  let d = remplir(panamax, { cours: { rouge: 9, noire: 6 },
    p1: { argent: 40, conseillers: 12, primes: ['m1', 'm3'], rouge: 2, renflouements: 1 },
    p2: { argent: 52, conseillers: 8, noire: 3, primes: ['m2'] } });
  assert.deepEqual(panamax.totaux(partie(2, d)), { p1: 40 + 12 + 10 + 18 - 15, p2: 52 + 8 + 18 + 5 });
  // Égalité : l'ordre du tour final départage, l'app le demande.
  d = panamax.fixerLigne(d, 'p1', 'argent', 58);
  const p = partie(2, d);
  assert.deepEqual(panamax.totaux(p), { p1: 83, p2: 83 });
  assert.match(panamax.blocage(p), /ordre du tour/);
  assert.deepEqual(panamax.resultat(partie(2, { ...d, departage: 'p1' })).vainqueurs, ['p1']);
});

test('portefeuilles : les exemples chiffrés des fiches provisoires de l’étape 11 retombent juste', () => {
  // Shikoku 1889, exemple de la règle : 6 actions à 110, 3 à 90, 840 yens, une compagnie privée à 150.
  let d = remplir(shikoku1889, { cours: { ar: 110, ir: 90 }, p1: { argent: 840, ar: 6, ir: 3, privees: ['g'] }, p2: { argent: 0 } });
  assert.equal(shikoku1889.total(partie(2, d), 'p1'), 1920);
  // Chicago 1875 : 350 dollars, deux actions à 100, un objectif public.
  d = remplir(chicago1875, { cours: { libby: 100 }, p1: { argent: 350, libby: 2, objectifs: 1 }, p2: { argent: 0 } });
  assert.equal(chicago1875.total(partie(2, d), 'p1'), 750);
  // Panamax : 60 dollars, 20 de conseillers, trois actions à 9, une à 6, deux renflouements.
  d = remplir(panamax, { cours: { rouge: 9, verte: 6 }, p1: { argent: 60, conseillers: 20, rouge: 3, verte: 1, renflouements: 2 }, p2: { argent: 0 } });
  assert.equal(panamax.total(partie(2, d), 'p1'), 60 + 20 + 27 + 6 - 30);
  // 1862 : 1 240 livres et 3 310 d'actions.
  d = remplir(j1862, { cours: { ecr: 200, eur: 191 }, p1: { argent: 1240, ecr: 7, eur: 10 }, p2: { argent: 0 } });
  assert.equal(j1862.total(partie(2, d), 'p1'), 4550);
  // 18Chesapeake : 812 dollars et 4 100 d'actions, aucune compagnie privée.
  d = remplir(chesapeake18, { cours: { bo: 410 }, p1: { argent: 812, bo: 10 }, p2: { argent: 0 } });
  assert.equal(chesapeake18.total(partie(2, d), 'p1'), 4912);
});
