// Étape 12, famille 5 : les valeurs communes à la table (js/jeux/valeurs-communes.js), sur le socle des
// portefeuilles (js/jeux/portefeuille.js). Les règles viennent des pages lues sur rulespal.com (étape 11, relues
// en séance 69) ; les exemples chiffrés des règles et des fiches provisoires sont repris ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALEURS_COMMUNES, reefEncounter, arkadia, dogsOfWar, merchantsCove, bassesTerres, botswana, rialto } from '../js/jeux/valeurs-communes.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const IDS = ['p1', 'p2', 'p3', 'p4', 'p5'];

// Remplit un détail à partir d'une écriture courte : { cours: { harlow: 1 }, p1: { points: 11, harlow: 5, soutien: ['harlow'] } }.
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

test('valeurs communes : chaque jeu de la famille a sa fiche au catalogue et son module', () => {
  const ids = VALEURS_COMMUNES.map((j) => j.id);
  assert.deepEqual(ids, ['reef-encounter', 'arkadia', 'dogs-of-war', 'merchants-cove', 'les-basses-terres', 'botswana', 'rialto']);
  assert.deepEqual([reefEncounter, arkadia, dogsOfWar, merchantsCove, bassesTerres, botswana, rialto].map((j) => j.joueurs), [[2, 4], [2, 4], [3, 5], [1, 4], [2, 4], [2, 5], [2, 5]]);
  for (const j of VALEURS_COMMUNES) {
    const jeu = fiche(j.id);
    assert.equal(moduleDuJeu(jeu), j, j.id);
    assert.equal(jeu.gabarit, undefined, `${j.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${j.id} : la fiche ne garde pas de lignes`);
    assert.equal(jeu.source, undefined, `${j.id} : le rappel est porté par le module`);
    assert.ok(jeu.theme?.fond, `${j.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 3, j.id);
    for (const l of rappelDuJeu(jeu).lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, `${j.id} : pas de tiret long`);
    assert.deepEqual(optionsDuJeu(jeu), j.options, j.id);
    const feuille = j.feuille ?? j; // un jeu par manches confie chaque manche à son portefeuille
    const titres = feuille.titres(feuille.depart());
    assert.equal(new Set(titres.map((t) => t.id)).size, titres.length, `${j.id} : identifiants uniques`);
    assert.equal(new Set(titres.map((t) => t.court)).size, titres.length, `${j.id} : noms courts uniques`);
    for (const t of titres) assert.ok(t.court.length <= 11 && t.nom.length >= t.court.length, `${j.id} : ${t.court}`);
    assert.ok(j.regles.textes?.table && j.regles.textes?.aideTable && j.regles.textes?.aideMain, `${j.id} : textes de l’écran`);
  }
  assert.equal(refusTablee(fiche('dogs-of-war'), table(2)), 'Dogs of War se joue de 3 à 5 joueurs.');
  assert.equal(refusTablee(fiche('merchants-cove'), table(1)), null);
});

test('Reef Encounter : exemple de la règle (18, 23, 20 et 20 points), seuls les polypes mangés comptent', () => {
  assert.deepEqual(reefEncounter.titres(reefEncounter.depart()).map((t) => t.court), ['Gris', 'Orange', 'Rose', 'Blanc', 'Jaune']);
  assert.deepEqual([reefEncounter.coursRegle.min, reefEncounter.coursRegle.max, reefEncounter.coursRegle.somme], [1, 5, 15]);
  assert.deepEqual(reefEncounter.lignes, []);
  const cours = { gris: 2, rose: 3, orange: 2, blanc: 3, jaune: 5 };
  const d = remplir(reefEncounter, { cours, p1: { gris: 2, blanc: 3, jaune: 1 }, p2: { rose: 1, jaune: 4 }, p3: { orange: 4, blanc: 4 }, p4: { gris: 3, rose: 3, jaune: 1 } });
  const p = partie(4, d);
  assert.equal(reefEncounter.valeur(d, 'p2', 'jaune'), 20, 'quatre polypes jaunes à 5');
  assert.deepEqual(reefEncounter.totaux(p), { p1: 18, p2: 23, p3: 20, p4: 20 });
  assert.deepEqual(reefEncounter.resultat(p).rangs, { p2: 1, p3: 2, p4: 2, p1: 4 });
});

test('Reef Encounter : les cinq valeurs vont de 1 à 5 et font 15 ; l’égalité en tête se tranche par une question', () => {
  const mains = { p1: { jaune: 4 }, p2: { jaune: 4 } };
  const sans = partie(2, remplir(reefEncounter, { cours: { jaune: 5, gris: 2, rose: 3, orange: 2 }, ...mains }));
  assert.equal(reefEncounter.blocage(sans), 'Il manque la valeur d’une couleur : Blanc.');
  const faux = partie(2, remplir(reefEncounter, { cours: { jaune: 5, gris: 2, rose: 3, orange: 2, blanc: 4 }, ...mains }));
  assert.equal(reefEncounter.blocage(faux), 'Les valeurs font 16 en tout : il en faut 15.');
  const d = remplir(reefEncounter, { cours: { jaune: 5, gris: 2, rose: 3, orange: 2, blanc: 3 }, ...mains });
  assert.deepEqual(reefEncounter.aDepartager(partie(2, d)), ['p1', 'p2']);
  assert.match(reefEncounter.question.question, /devant son écran/);
  assert.deepEqual(reefEncounter.resultat(partie(2, { ...d, departage: 'p2' })).vainqueurs, ['p2']);
});

test('Arkadia : exemple de la règle, 7 sceaux à 3 et 5 sceaux à 4 font 41 pièces d’or', () => {
  assert.deepEqual(arkadia.titres(arkadia.depart()).map((t) => t.court), ['Rouge', 'Olive', 'Noir', 'Argent']);
  assert.equal(arkadia.coursRegle.max, 10);
  const d = remplir(arkadia, { cours: { rouge: 3, argent: 4, noir: 0 }, p1: { or: 0, rouge: 7, argent: 5 }, p2: { or: 38, noir: 3 } });
  const p = partie(2, d);
  assert.deepEqual(arkadia.totaux(p), { p1: 41, p2: 38 });
  assert.deepEqual(arkadia.resultat(p).vainqueurs, ['p1']);
  // Égalité : victoire partagée, sans question.
  assert.equal(arkadia.question, null);
  assert.deepEqual(arkadia.resultat(partie(2, arkadia.fixerLigne(d, 'p2', 'or', 41))).vainqueurs, ['p1', 'p2']);
});

test('Dogs of War : exemple complet de la règle (28 points), une maison à valeur négative et la carte Soutien comprises', () => {
  assert.deepEqual(dogsOfWar.titres(dogsOfWar.depart()).map((t) => t.court), ['Harlow', 'Tornborn', 'Bastiani', 'Hackett', 'Talbot', 'Mallory']);
  assert.deepEqual([dogsOfWar.coursRegle.min, dogsOfWar.coursRegle.max], [-1, 9]);
  const cours = { talbot: -1, bastiani: 0, harlow: 1, hackett: 5 };
  const d = remplir(dogsOfWar, { cours, p1: { points: 11, pieces: 5, cartes: 5, talbot: 2, bastiani: 2, harlow: 5, hackett: 1, soutien: ['harlow'] }, p2: { points: 20 }, p3: { points: 3 } });
  const p = partie(3, d);
  const points = dogsOfWar.points(p, 'p1');
  assert.deepEqual(points.lignes, { points: 11, pieces: 2, cartes: 5, soutien: 0 });
  assert.deepEqual(points.titres, { harlow: 7, tornborn: 0, bastiani: 0, hackett: 5, talbot: -2, mallory: 0 });
  assert.equal(points.total, 28);
  assert.equal(dogsOfWar.appui(d, 'p1', 'soutien'), 2);
  // Une maison que l'on soutient sans en avoir de jeton demande aussi sa valeur.
  const e = remplir(dogsOfWar, { p1: { points: 4, soutien: ['mallory'] }, p2: { points: 1 }, p3: { points: 1 } });
  assert.equal(dogsOfWar.blocage(partie(3, e)), 'Il manque la valeur d’une maison : Mallory.');
  assert.equal(dogsOfWar.total(partie(3, dogsOfWar.fixerCours(e, 'mallory', -1)), 'p1'), 2);
});

test('Merchants Cove : icônes de faction × aventuriers de la halle, corruption × voleurs du repaire en moins', () => {
  assert.deepEqual(merchantsCove.titres(merchantsCove.depart()).map((t) => t.court), ['Guerriers', 'Bardes', 'Mages', 'Nobles', 'Repaire']);
  assert.equal(merchantsCove.signe('repaire'), -1);
  const d = remplir(merchantsCove, { cours: { guerriers: 5, bardes: 3, repaire: 4 }, p1: { or: 64, guerriers: 2, bardes: 1, repaire: 3 } });
  assert.equal(merchantsCove.total(partie(1, d), 'p1'), 64 + 10 + 3 - 12);
  assert.deepEqual(merchantsCove.resultat(partie(1, d)).vainqueurs, ['p1']);
  // Égalité : marchandises invendues, puis le moins de cartes Corruption : l'app le demande.
  const e = remplir(merchantsCove, { p1: { or: 70 }, p2: { or: 70 } });
  assert.deepEqual(merchantsCove.aDepartager(partie(2, e)), ['p1', 'p2']);
  assert.match(merchantsCove.question.question, /invendues/);
});

test('Les Basses Terres : digue et moutons multipliés par leur valeur, une carte Ressource sur deux', () => {
  assert.deepEqual(bassesTerres.titres(bassesTerres.depart()).map((t) => t.court), ['Digue', 'Moutons']);
  const d = remplir(bassesTerres, { cours: { digue: 3, mouton: 4 }, p1: { digue: 11, mouton: 9, blasons: 14, pieces: 5, ressources: 5 }, p2: { pieces: 1 } });
  const points = bassesTerres.points(partie(2, d), 'p1');
  assert.deepEqual(points.titres, { digue: 33, mouton: 36 });
  assert.deepEqual(points.lignes, { exclamation: 0, blasons: 14, pieces: 5, ressources: 2, bonus: 0 });
  assert.equal(points.total, 33 + 36 + 14 + 5 + 2);
});

test('Les Basses Terres : si la digue cède, un jeton de brèche coûte un mouton, ou sa valeur en pièces, ou autant de points', () => {
  assert.deepEqual(bassesTerres.sortesDe('digue').map((s) => s.id), ['parts']);
  assert.deepEqual(bassesTerres.sortesDe('mouton').map((s) => s.id), ['parts', 'breches']);
  const total = (main) => bassesTerres.total(partie(2, remplir(bassesTerres, { cours: { digue: 2, mouton: 4 }, p1: main, p2: { pieces: 1 } })), 'p1');
  assert.equal(total({ mouton: 9, 'mouton/breches': 2, pieces: 5 }), 7 * 4 + 5, 'deux moutons perdus');
  assert.equal(total({ mouton: 1, 'mouton/breches': 2, pieces: 5 }), 0 + 1, 'un mouton perdu, puis 4 pièces payées');
  assert.equal(total({ 'mouton/breches': 1, pieces: 2 }), -2, 'sans mouton et avec 2 pièces : 2 points de moins');
});

test('Les Basses Terres : égalité au plus loin sur la piste de la digue, puis au marqueur du dessus', () => {
  const d = remplir(bassesTerres, { cours: { digue: 2, mouton: 3 }, p1: { digue: 6, mouton: 2 }, p2: { digue: 3, mouton: 4 }, p3: { digue: 6, mouton: 2 } });
  const p = partie(3, d);
  assert.deepEqual(bassesTerres.totaux(p), { p1: 18, p2: 18, p3: 18 });
  assert.deepEqual(bassesTerres.aDepartager(p), ['p1', 'p3']);
  assert.match(bassesTerres.question.question, /dessus/);
  assert.deepEqual(bassesTerres.resultat(partie(3, { ...d, departage: 'p3' })).rangs, { p3: 1, p1: 2, p2: 3 });
  const q = partie(2, remplir(bassesTerres, { cours: { digue: 2, mouton: 3 }, p1: { digue: 6, mouton: 2 }, p2: { digue: 3, mouton: 4 } }));
  assert.deepEqual(bassesTerres.aDepartager(q), []);
  assert.deepEqual(bassesTerres.resultat(q).vainqueurs, ['p1']);
});

test('Botswana : exemple de la règle (18, 13, 7 et 3 points), manche après manche, cinq figurines par espèce', () => {
  assert.equal(botswana.manches, true);
  const f = botswana.feuille;
  assert.deepEqual(f.titres(f.depart()).map((t) => t.court), ['Girafe', 'Hippopotame', 'Éléphant', 'Suricate', 'Lion']);
  assert.deepEqual([f.coursRegle.max, f.partsRegle.max, f.partsRegle.total], [5, 5, 5]);
  const manche = remplir(f, { cours: { girafe: 1, hippopotame: 1, elephant: 3, suricate: 5, lion: 0 },
    p1: { girafe: 2, elephant: 2, suricate: 2 }, p2: { hippopotame: 2, elephant: 2, suricate: 1 }, p3: { hippopotame: 2, suricate: 1, lion: 2 }, p4: { girafe: 3, lion: 2 } });
  const d = botswana.ecrire(botswana.depart(), 0, manche);
  assert.deepEqual(botswana.totaux(partie(4, d)), { p1: 18, p2: 13, p3: 7, p4: 3 });
  assert.equal(botswana.nbManches(partie(4, d)), 4, 'autant de manches que de joueurs');
  // Une seconde manche s'ajoute à la première.
  const e = botswana.ecrire(d, 1, remplir(f, { cours: { lion: 5, girafe: 0 }, p1: { girafe: 1 }, p2: { lion: 1 }, p3: { lion: 3 }, p4: { girafe: 4 } }));
  const r = botswana.resultat(partie(4, e));
  assert.deepEqual([r.scores, r.vainqueurs], [{ p1: 18, p2: 18, p3: 22, p4: 3 }, ['p3']]);
  // Six girafes dans une manche : il n'en existe que cinq.
  const trop = botswana.ecrire(d, 1, remplir(f, { cours: { girafe: 2 }, p1: { girafe: 3 }, p2: { girafe: 3 }, p3: { girafe: 0 }, p4: { girafe: 0 } }));
  assert.equal(botswana.blocage(partie(4, trop)), 'Manche 2 : Girafe : 6 figurines saisies, il n’en existe que 5.');
  // Une espèce détenue sans sa dernière carte.
  const sans = botswana.ecrire(d, 1, remplir(f, { p1: { lion: 1 }, p2: { lion: 1 }, p3: { lion: 1 }, p4: { lion: 1 } }));
  assert.equal(botswana.blocage(partie(4, sans)), 'Manche 2 : Il manque la dernière carte d’une espèce : Lion.');
});

// --- Rialto : un rang par quartier, la somme des ponts et des gondoles divisée de moitié en moitié ---

// Rangs sur la piste du Doge, dans l'ordre donné : doge(d, 'p2', 'p1') met p2 devant p1.
function doge(d, ...ordre) {
  let suite = d;
  ordre.forEach((id, i) => { ({ detail: suite } = rialto.basculer(suite, ordre, id, 'doge', `r${i + 1}`)); });
  return suite;
}

test('Rialto : exemple de la règle, des ponts à 5 et 4 et deux gondoles font 11, puis 5, 2 et 1', () => {
  assert.deepEqual(rialto.titres(rialto.depart()).map((t) => t.court), ['San Polo', 'Santa Croce', 'Dorsoduro', 'Cannaregio', 'San Marco', 'Castello']);
  let d = remplir(rialto, { cours: { 'san-marco': 11 }, p1: { 'san-marco': 4 }, p2: { 'san-marco': 3 }, p3: { 'san-marco': 2 }, p4: { 'san-marco': 1 }, p5: { piste: 0 } });
  d = doge(d, 'p5', 'p4', 'p3', 'p2', 'p1');
  const p = partie(5, d);
  assert.deepEqual(rialto.places(p, 'san-marco'), { p1: { place: 1, points: 11 }, p2: { place: 2, points: 5 }, p3: { place: 3, points: 2 }, p4: { place: 4, points: 1 } });
  assert.deepEqual(rialto.totaux(p), { p1: 11, p2: 5, p3: 2, p4: 1, p5: 0 });
  assert.equal(rialto.gain(p, 'p5', 'san-marco'), 0, 'qui n’a personne dans le quartier n’y marque rien');
});

test('Rialto : à égalité de conseillers, le plus haut sur la piste du Doge passe devant', () => {
  let d = remplir(rialto, { cours: { castello: 9 }, p1: { castello: 2 }, p2: { castello: 2 }, p3: { castello: 5 } });
  // Sans la piste du Doge, les deux ex æquo partagent la place, et la partie ne se termine pas.
  assert.deepEqual(rialto.places(partie(3, d), 'castello'), { p3: { place: 1, points: 9 }, p1: { place: 2, points: 4 }, p2: { place: 2, points: 4 } });
  assert.equal(rialto.blocage(partie(3, d)), 'Il manque la place d’un joueur sur la piste du Doge.');
  assert.deepEqual(rialto.sansRang(partie(3, d)), ['p1', 'p2', 'p3']);
  d = doge(d, 'p2', 'p3', 'p1');
  assert.deepEqual([rialto.rang(d, 'p2'), rialto.rang(d, 'p3'), rialto.rang(d, 'p1')], [1, 2, 3]);
  assert.deepEqual(rialto.places(partie(3, d), 'castello'), { p3: { place: 1, points: 9 }, p2: { place: 2, points: 4 }, p1: { place: 3, points: 2 } });
  assert.equal(rialto.blocage(partie(3, d)), null);
  // Une place sur la piste n'a qu'un joueur : la prendre la retire à celui qui l'avait, et remplace la sienne.
  const { detail: e, repris } = rialto.basculer(d, ['p1', 'p2', 'p3'], 'p1', 'doge', 'r1');
  assert.equal(repris, 'p2');
  assert.deepEqual([rialto.rang(e, 'p1'), rialto.rang(e, 'p2'), rialto.rang(e, 'p3')], [1, null, 2]);
});

test('Rialto : piste, moitié de la réserve arrondie au-dessus, bâtiments ; l’égalité finale va au Doge', () => {
  const reserve = (n) => rialto.pointsLigne(rialto.fixerLigne(rialto.depart(), 'p1', 'reserve', n), 'p1', 'reserve');
  assert.deepEqual([0, 1, 4, 5].map(reserve), [0, 1, 2, 3]);
  let d = remplir(rialto, { cours: { 'san-polo': 9 }, p1: { piste: 20, batiments: 9, reserve: 7, 'san-polo': 2 }, p2: { piste: 33, 'san-polo': 3 }, p3: { piste: 37 } });
  d = doge(d, 'p1', 'p3', 'p2');
  const p = partie(3, d);
  assert.deepEqual(rialto.points(p, 'p1').lignes, { piste: 20, reserve: 4, batiments: 9, doge: 0 });
  assert.deepEqual(rialto.totaux(p), { p1: 20 + 4 + 9 + 4, p2: 33 + 9, p3: 37 });
  // p1 et p3 à 37 : p1 est plus haut sur la piste du Doge.
  assert.deepEqual(rialto.resultat(p).rangs, { p2: 1, p1: 2, p3: 3 });
  assert.equal(rialto.question, null);
});

test('Rialto : à deux, le joueur virtuel prend sa place dans les quartiers et sur la piste du Doge, sans rien marquer', () => {
  assert.deepEqual(rialto.rivaux(partie(2, rialto.depart())), ['p1', 'p2', 'virtuel']);
  assert.deepEqual(rialto.rivaux(partie(3, rialto.depart())), ['p1', 'p2', 'p3']);
  assert.equal(rialto.jetonsDe('doge', rialto.depart(), 3).map((j) => j.nom).join(' '), '1er 2e 3e');
  let d = remplir(rialto, { cours: { dorsoduro: 12 }, p1: { dorsoduro: 2 }, p2: { dorsoduro: 1 } });
  d = rialto.fixerParts(d, 'virtuel', 'parts', 'dorsoduro', 3);
  assert.equal(rialto.blocage(partie(2, d)), 'Il manque la place d’un joueur sur la piste du Doge.');
  d = doge(d, 'virtuel', 'p2', 'p1');
  const p = partie(2, d);
  assert.deepEqual(rialto.places(p, 'dorsoduro'), { virtuel: { place: 1, points: 12 }, p1: { place: 2, points: 6 }, p2: { place: 3, points: 3 } });
  assert.deepEqual(rialto.resultat(p).scores, { p1: 6, p2: 3 });
});
