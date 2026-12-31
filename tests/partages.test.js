// Étape 12, famille 6 : les deux jeux où la valeur d'un titre se partage selon une règle à elle
// (js/jeux/partages.js), sur le socle des portefeuilles (js/jeux/portefeuille.js). Règles relues sur rulespal.com le
// 31 décembre 2026 ; leurs exemples chiffrés sont rejoués ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTAGES, wyattEarp, startups, partagePrime, majoriteStartups } from '../js/jeux/partages.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const portes = (...unites) => unites.map((n, i) => ({ id: `p${i + 1}`, unites: n }));

// Remplit un détail à partir d'une écriture courte : { cours: { jesse: 8 }, p1: { jesse: 9 } }.
function remplir(jeu, { cours = {}, ...mains }, depart = jeu.depart()) {
  let d = depart;
  for (const [t, n] of Object.entries(cours)) d = jeu.fixerCours(d, t, n);
  for (const [id, main] of Object.entries(mains)) {
    for (const [cle, n] of Object.entries(main)) d = jeu.lignes.some((l) => l.id === cle) ? jeu.fixerLigne(d, id, cle, n) : jeu.fixerParts(d, id, jeu.sortes[0].id, cle, n);
  }
  return d;
}

test('partages : les deux jeux ont leur fiche au catalogue et leur module', () => {
  assert.deepEqual(PARTAGES.map((j) => j.id), ['wyatt-earp', 'startups']);
  assert.deepEqual(PARTAGES.map((j) => j.joueurs), [[2, 4], [3, 7]]);
  for (const j of PARTAGES) {
    const jeu = fiche(j.id);
    assert.equal(moduleDuJeu(jeu), j, j.id);
    assert.equal(jeu.gabarit, undefined, `${j.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${j.id} : la fiche ne garde pas de lignes`);
    assert.ok(jeu.theme?.fond, `${j.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 3, j.id);
    assert.deepEqual(optionsDuJeu(jeu), j.options, j.id);
    const feuille = j.feuille ?? j;
    const titres = feuille.titres(feuille.depart());
    assert.equal(new Set(titres.map((t) => t.id)).size, titres.length, `${j.id} : identifiants uniques`);
  }
  assert.match(refusTablee({ id: 'wyatt-earp', nom: 'Wyatt Earp' }, table(5)), /de 2 à 4 joueurs/);
  assert.match(refusTablee({ id: 'startups', nom: 'Startups' }, table(2)), /de 3 à 7 joueurs/);
  assert.equal(refusTablee({ id: 'startups', nom: 'Startups' }, table(7)), null);
});

// --- Wyatt Earp ---

test('Wyatt Earp : les quatre exemples de la règle', () => {
  // Anna 11, Burt 6, Curt 2 sur 9 000 dollars : Anna, à 5 points d'avance, prend tout.
  assert.deepEqual(partagePrime(9, portes(11, 6, 2)), { gains: { p1: 9 }, reste: 0, capture: true });
  // 9, 5 et 4 sur 8 000 : Anna 5 000, Burt 3 000 ; Curt, à 5 points d'Anna, n'a rien.
  assert.deepEqual(partagePrime(8, portes(9, 5, 4)), { gains: { p1: 5, p2: 3 }, reste: 0, capture: true });
  // 4, 4 et 2 sur 3 000 : on ne peut pas payer 2 000 aux deux premiers, personne ne touche rien.
  assert.deepEqual(partagePrime(3, portes(4, 4, 2)), { gains: { p1: 0, p2: 0, p3: 0 }, reste: 3, capture: true });
  // 4, 4 et 2 sur 6 000 : 2 000 chacun aux deux premiers, 1 000 au troisième, 1 000 restent sur l'affiche.
  assert.deepEqual(partagePrime(6, portes(4, 4, 2)), { gains: { p1: 2, p2: 2, p3: 1 }, reste: 1, capture: true });
});

test('Wyatt Earp : moins de 8 points de capture en tout, le hors-la-loi court toujours et sa prime reste', () => {
  assert.deepEqual(partagePrime(5, portes(4, 3, 0)), { gains: {}, reste: 5, capture: false });
  assert.deepEqual(partagePrime(5, portes(0, 0)), { gains: {}, reste: 5, capture: false });
  assert.deepEqual(partagePrime(5, portes(8, 0)), { gains: { p1: 5 }, reste: 0, capture: true }, 'seul sur l’affiche avec 8 points : toute la prime');
  assert.deepEqual(partagePrime(4, portes(0, 6, 2)), { gains: { p2: 3, p3: 1 }, reste: 0, capture: true }, 'à 4 points du meneur, on partage : 2 puis 1, puis 1 encore au meneur');
});

test('Wyatt Earp : le partage va dans l’ordre des points, 2 au meneur, 1 aux suivants, puis 1 à tour de rôle', () => {
  assert.deepEqual(partagePrime(4, portes(6, 4)).gains, { p1: 3, p2: 1 });
  assert.deepEqual(partagePrime(1, portes(6, 4)), { gains: { p1: 1, p2: 0 }, reste: 0, capture: true }, 'une prime de 1 000 : le meneur prend ce qu’il y a');
  assert.deepEqual(partagePrime(7, portes(3, 7, 5)).gains, { p2: 3, p3: 2, p1: 2 }, 'l’ordre est celui des points, pas celui de la table');
  // Un meneur, puis deux ex æquo : 2, puis 1 et 1 ; au tour suivant 1 au meneur, et il ne reste pas de quoi payer les deux autres.
  assert.deepEqual(partagePrime(6, portes(6, 4, 4)), { gains: { p1: 3, p2: 1, p3: 1 }, reste: 1, capture: true });
  // Un joueur sans aucun point sur l'affiche ne partage pas, même à 4 points du meneur.
  assert.deepEqual(partagePrime(3, portes(4, 4, 0)).gains, { p1: 0, p2: 0 });
});

test('Wyatt Earp : une manche se compte affiche par affiche, en milliers de dollars', () => {
  const f = wyattEarp.feuille;
  assert.equal(f.titres(f.depart()).length, 7);
  const d = remplir(f, { cours: { jesse: 9, billy: 8, belle: 3 }, p1: { jesse: 11, billy: 9, belle: 4 }, p2: { jesse: 6, billy: 5, belle: 4 }, p3: { jesse: 2, billy: 4, belle: 2 } });
  const p = partie(3, d);
  assert.equal(f.blocage(p), null);
  assert.deepEqual(f.totaux(p), { p1: 14, p2: 3, p3: 0 });
  assert.deepEqual(f.points(p, 'p1').titres, { jesse: 9, billy: 5, belle: 0, wes: 0, butch: 0, sundance: 0, bob: 0 });
  assert.deepEqual([f.bilan(p, 'belle').reste, f.bilan(p, 'jesse').reste], [3, 0]);
  // Une prime manque pour une affiche où quelqu'un a des points.
  assert.equal(f.blocage(partie(3, f.fixerParts(d, 'p3', 'parts', 'wes', 2))), 'Il manque la prime d’une affiche : Wes Hardin.');
});

test('Wyatt Earp : la partie s’arrête après une manche où un joueur a 25 000 dollars ; un duel tranche l’égalité', () => {
  assert.equal(wyattEarp.manches, true);
  assert.equal(wyattEarp.seuil, 25);
  const f = wyattEarp.feuille;
  let d = wyattEarp.ecrire(wyattEarp.depart(), 0, remplir(f, { cours: { jesse: 12, billy: 12 }, p1: { jesse: 9 }, p2: { billy: 9 } }));
  assert.equal(wyattEarp.prevues(partie(2, d)), null);
  assert.equal(wyattEarp.atteint(partie(2, d)), false);
  d = wyattEarp.ecrire(wyattEarp.ouvrir(d), 1, remplir(f, { cours: { jesse: 13, billy: 13 }, p1: { jesse: 9 }, p2: { billy: 9 } }));
  assert.deepEqual(wyattEarp.totaux(partie(2, d)), { p1: 25, p2: 25 });
  assert.equal(wyattEarp.atteint(partie(2, d)), true);
  assert.deepEqual(wyattEarp.resultat(partie(2, d)).vainqueurs, ['p1', 'p2']);
  assert.deepEqual(wyattEarp.resultat(partie(2, { ...d, departage: 'p2' })).vainqueurs, ['p2']);
  assert.match(wyattEarp.question.question, /duel/);
});

// --- Startups ---

test('Startups : les deux exemples de la règle', () => {
  // Cartes : A 2, B 1, C 0, D 3. D est majoritaire : A lui paie 2 jetons, B 1 ; chez D ils valent 3.
  assert.deepEqual(majoriteStartups(1, portes(2, 1, 0, 3)), { gains: { p1: -2, p2: -1, p4: 9 }, reste: 0, recus: { p4: 3 } });
  // A 2, B 2, C 1, D 1 : égalité en tête, personne ne paie.
  assert.deepEqual(majoriteStartups(1, portes(2, 2, 1, 1)), { gains: {}, reste: 0, recus: {} });
  assert.deepEqual(majoriteStartups(1, portes(0, 0, 0)), { gains: {}, reste: 0, recus: {} });
  assert.deepEqual(majoriteStartups(1, portes(0, 4, 0)), { gains: { p2: 0 }, reste: 0, recus: { p2: 0 } }, 'seul porteur : il ne reçoit rien');
});

test('Startups : jetons restants, moins ceux que l’on paie, plus 3 par jeton reçu', () => {
  assert.equal(startups.manches, undefined);
  const titres = startups.titres(startups.depart());
  assert.deepEqual(titres.map((t) => t.cartes), [5, 6, 7, 8, 9, 10]);
  assert.equal(startups.cours(startups.depart(), 'e5'), 1, 'aucune valeur commune à saisir');
  const d = remplir(startups, { p1: { jetons: 8, e5: 2, e10: 1 }, p2: { jetons: 10, e5: 1, e10: 4 }, p3: { jetons: 9, e7: 2 }, p4: { jetons: 7, e5: 3, e10: 4 } });
  const p = partie(4, d);
  assert.equal(startups.blocage(p), null);
  // Entreprise 5 : p4 majoritaire reçoit 2 + 1 ; entreprise 10 : égalité entre p2 et p4, rien ; entreprise 7 : p3 seul.
  assert.deepEqual(startups.totaux(p), { p1: 6, p2: 9, p3: 9, p4: 16 });
  assert.deepEqual(startups.points(p, 'p4').titres, { e5: 9, e6: 0, e7: 0, e8: 0, e9: 0, e10: 0 });
});

test('Startups : qui n’a plus de jetons passe en négatif ; les jetons doivent être saisis, zéro compris', () => {
  const d = remplir(startups, { p1: { jetons: 1, e9: 3 }, p2: { jetons: 4, e9: 4 }, p3: { e8: 1 } });
  assert.equal(startups.blocage(partie(3, d)), 'Il manque les jetons d’un joueur.');
  const e = startups.fixerLigne(d, 'p3', 'jetons', 0);
  assert.equal(startups.blocage(partie(3, e)), null);
  assert.deepEqual(startups.totaux(partie(3, e)), { p1: -2, p2: 13, p3: 0 });
});

test('Startups : à égalité, le plus de jetons côté 3 ; puis la question du dernier joueur', () => {
  // p1 : 4 jetons et 2 reçus (10) ; p2 : 10 jetons, rien reçu (10) ; p3 paie 2.
  const d = remplir(startups, { p1: { jetons: 4, e6: 3 }, p2: { jetons: 10 }, p3: { jetons: 5, e6: 2 } });
  const p = partie(3, d);
  assert.deepEqual(startups.totaux(p), { p1: 10, p2: 10, p3: 3 });
  assert.deepEqual(startups.aDepartager(p), [], 'p1 a deux jetons côté 3 : pas de question');
  assert.deepEqual(startups.resultat(p).rangs, { p1: 1, p2: 2, p3: 3 });
  // Même total, autant de jetons côté 3 : on demande qui a joué le dernier.
  const e = remplir(startups, { p1: { jetons: 6 }, p2: { jetons: 6 }, p3: { jetons: 2 } });
  assert.deepEqual(startups.aDepartager(partie(3, e)), ['p1', 'p2']);
  assert.match(startups.blocage(partie(3, e)), /joué le dernier/);
  assert.deepEqual(startups.resultat(partie(3, { ...e, departage: 'p2' })).vainqueurs, ['p2']);
});
