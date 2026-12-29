// Étape 12, famille 3 : Welcome to the Moon. Huit aventures, chacune avec la zone de score de sa feuille,
// sur l'écran à catégories (js/ecrans/gabarits.js). Règles lues dans le livret de l'éditeur (Blue Cocker) et
// recoupées sur rulespal.com ; les exemples chiffrés ci-dessous sont de Claude (le livret n'en donne pas en texte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { welcomeToTheMoon, AVENTURES_MOON, lignesMoon } from '../js/jeux/welcome-to-the-moon.js';
import { controleFiche } from '../js/gabarits/regle.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee, departDuJeu, optionsDe } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = catalogue.find((j) => j.id === 'welcome-to-the-moon');
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
// cases : { idLigne: [valeur de p1, de p2...] } ; null = case vide.
const partie = (aventure, n, cases) => ({
  participants: table(n),
  detail: {
    ...welcomeToTheMoon.depart({ aventure }),
    cases: Object.fromEntries(Object.entries(cases).map(([id, v]) => [id, Object.fromEntries(v.map((x, i) => [`p${i + 1}`, x]).filter(([, x]) => x !== null))])),
  },
});

test('Welcome to the Moon : huit aventures, chacune avec des lignes que l’écran calculé sait lire', () => {
  assert.deepEqual(Object.keys(AVENTURES_MOON), ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.deepEqual(Object.values(AVENTURES_MOON).map((a) => a.nom), ['Le Décollage', 'Le Voyage', 'La Colonie', 'La Mine', 'Le Dôme', 'Le Virus', 'La Fuite', 'L’Affrontement']);
  for (const n of Object.keys(AVENTURES_MOON)) {
    const lignes = lignesMoon(n);
    assert.ok(lignes.length >= 3 && lignes.length <= 15, `aventure ${n} : ${lignes.length} lignes`);
    assert.deepEqual(controleFiche({ gabarit: 'categories', lignes }), [], `aventure ${n}`);
    // Une ligne de départage par aventure, qui ne rapporte rien.
    assert.equal(lignes.filter((l) => l.id === AVENTURES_MOON[n].departage.ligne && l.calcul.type === 'facteur').length, 1, `aventure ${n} : départage`);
  }
  // Les missions rapportent des points partout, sauf au Décollage (elles y donnent des fusées).
  assert.equal(lignesMoon(1).some((l) => /mission/i.test(l.nom)), false);
  for (const n of [2, 3, 4, 5, 6, 7]) assert.deepEqual(lignesMoon(n).slice(0, 3).map((l) => l.nom), ['Mission A', 'Mission B', 'Mission C']);
});

test('Welcome to the Moon : fiche du catalogue, module, options de lancement', () => {
  assert.equal(fiche.gabarit, undefined);
  assert.equal(fiche.lignes, undefined);
  assert.equal(fiche.theme.police, 'orbitron');
  assert.equal(moduleDuJeu(fiche), welcomeToTheMoon);
  const [option] = optionsDuJeu(fiche);
  assert.equal(option.id, 'aventure');
  assert.equal(option.defaut, 1);
  assert.deepEqual(option.choix.map((c) => c.valeur), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(option.choix.map((c) => c.precision), ['Décollage', 'Voyage', 'Colonie', 'Mine', 'Dôme', 'Virus', 'Fuite', 'Affrontement']);
  assert.equal(refusTablee(fiche, table(1)), null);
  assert.equal(refusTablee(fiche, table(6)), null);
  assert.match(refusTablee(fiche, table(7)), /de 1 à 6 joueurs/);
  assert.ok(rappelDuJeu(fiche).verifie && rappelDuJeu(fiche).lignes.length >= 9);

  const { module, detail } = departDuJeu(fiche, 3, { aventure: 6 });
  assert.equal(module, welcomeToTheMoon);
  assert.equal(detail.aventure, 6);
  assert.deepEqual(detail.regle.lignes, lignesMoon(6));
  assert.deepEqual(detail.cases, {});
  assert.deepEqual(optionsDe({ module: 'welcome-to-the-moon', detail }), { aventure: 6 });
  // Une option absente ou inconnue : la première aventure.
  assert.equal(welcomeToTheMoon.depart().aventure, 1);
  assert.equal(welcomeToTheMoon.depart({ aventure: 12 }).aventure, 1);
  assert.equal(welcomeToTheMoon.titre(detail), 'Aventure 6 · Le Virus');
  assert.equal(welcomeToTheMoon.sousTitre(detail), '6 · Le Virus');
});

test('Le Décollage : le score visible de la fusée, 5 de moins par erreur entourée non barrée', () => {
  const p = partie(1, 3, { fusee: [150, 95, 95], entourees: [0, 2, null], finales: [3, 0, 0] });
  assert.deepEqual(welcomeToTheMoon.totaux(p), { p1: 150, p2: 85, p3: 95 });
  assert.deepEqual(welcomeToTheMoon.resultat(p).vainqueurs, ['p1']);
  // Deux décollages au même tour : le plus de fusées finales barrées.
  const q = partie(1, 2, { fusee: [150, 150], finales: [2, 5] });
  assert.deepEqual(welcomeToTheMoon.resultat(q).vainqueurs, ['p2']);
  assert.deepEqual(welcomeToTheMoon.resultat(q).rangs, { p1: 2, p2: 1 });
});

test('Le Voyage : zones complètes à 20, 10 et 5, la plus longue zone à 1 point par case', () => {
  const p = partie(2, 4, {
    missionA: [8, 4, null, 4], missionB: [null, 10, 5, null], missionC: [6, null, null, null],
    plantes: [12, 9, 0, 4], eau: [7, 3, 5, 0], zone: [6, 5, 4, 3], zones: [3, 3, 1, 0], erreurs: [0, 5, 0, 12], barrees: [0, 1, 0, 2],
  });
  // Deux premiers à égalité : 20 chacun, et le suivant prend la deuxième prime ; aucune zone complète : rien.
  assert.deepEqual(welcomeToTheMoon.totaux(p), { p1: 8 + 6 + 12 + 7 + 6 + 20, p2: 4 + 10 + 9 + 3 + 5 + 20 - 5, p3: 5 + 5 + 4 + 10, p4: 4 + 4 + 3 - 12 });
});

test('La Colonie : trois produits, quartiers, astronautes, plannings', () => {
  const p = partie(3, 3, {
    missionA: [10, 5, 5], vPlantes: [3, 2, 4], plantes: [6, 5, 2], vEau: [2, 3, 1], eau: [4, 3, 6], vAntennes: [4, 1, 2], antennes: [3, 7, 2],
    quartiers: [20, 5, 15], astronautes: [4, 6, 0], plannings: [3, 0, 8], erreurs: [0, 3, 0], barrees: [0, 1, 0],
  });
  assert.deepEqual(welcomeToTheMoon.totaux(p), {
    p1: 10 + 18 + 8 + 12 + 20 + 10 - 3,
    p2: 5 + 10 + 9 + 7 + 5 + 20 - 3,
    p3: 5 + 8 + 6 + 4 + 15 + 0 - 8,
  });
  // Un produit sans sa valeur visible ne compte pas encore.
  const q = partie(3, 1, { plantes: [6] });
  assert.deepEqual(welcomeToTheMoon.totaux(q), { p1: 0 });
});

test('La Mine, Le Virus, La Fuite : points des zones, pénalités retranchées', () => {
  const mine = partie(4, 2, { missionA: [6, 3], usines: [41, 35], astronautes: [9, 4], plannings: [6, 0], erreurs: [0, 2] });
  assert.deepEqual(welcomeToTheMoon.totaux(mine), { p1: 50, p2: 40 });
  const virus = partie(6, 2, { missionB: [7, 7], plantes: [15, 10], quartiers: [38, 44], infectees: [6, 11], erreurs: [0, 0] });
  assert.deepEqual(welcomeToTheMoon.totaux(virus), { p1: 54, p2: 50 });
  const fuite = partie(7, 2, { serres: [22, 18], modules: [35, 41], plannings: [5, 2], erreurs: [3, 0] });
  assert.deepEqual(welcomeToTheMoon.totaux(fuite), { p1: 49, p2: 57 });
});

test('Le Dôme : niveaux de la tour par nombre de symboles, sections du dôme non construites retranchées', () => {
  const p = partie(5, 2, {
    missionA: [9, 6], v1: [1, 1], n1: [4, 2], v2: [3, 2], n2: [3, 5], v3: [6, 5], n3: [2, 1],
    gratteCiel: [14, 9], astronautes: [12, 5], vDome: [8, 6], dome: [0, 3], erreurs: [0, 0],
  });
  assert.deepEqual(welcomeToTheMoon.totaux(p), { p1: 9 + 4 + 9 + 12 + 14 + 12, p2: 6 + 2 + 10 + 5 + 9 + 5 - 18 });
});

test('L’Affrontement : les deux feuilles du joueur s’additionnent', () => {
  const p = partie(8, 2, {
    missions1: [12, 8], plantes1: [10, 15], planetes1: [24, 18], plannings1: [3, 0], erreurs1: [0, 5],
    missions2: [6, 10], plantes2: [5, 5], planetes2: [20, 27], plannings2: [0, 6], erreurs2: [0, 0],
  });
  assert.deepEqual(welcomeToTheMoon.totaux(p), { p1: 74, p2: 72 });
});

test('Welcome to the Moon : à égalité, le moins d’erreurs système barrées ; sinon la victoire est partagée', () => {
  const p = partie(7, 3, { serres: [30, 30, 30], modules: [20, 20, 12], barrees: [2, 1, 0] });
  const r = welcomeToTheMoon.resultat(p);
  assert.deepEqual(r.scores, { p1: 50, p2: 50, p3: 42 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p1: 2, p2: 1, p3: 3 });
  const q = partie(7, 2, { serres: [30, 30], barrees: [1, 1] });
  assert.deepEqual(welcomeToTheMoon.resultat(q).vainqueurs, ['p1', 'p2']);
  // Une ligne de départage ne rapporte rien et ne suffit pas à terminer : il faut au moins un score par joueur.
  const vide = partie(7, 2, { serres: [30, null], barrees: [0, 3] });
  assert.match(welcomeToTheMoon.blocage(vide), /Un joueur n’a encore aucun point saisi/);
  assert.throws(() => welcomeToTheMoon.resultat(vide));
});
