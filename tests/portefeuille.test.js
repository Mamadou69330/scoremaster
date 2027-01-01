// Étape 12, famille 4 : les portefeuilles. Des parts multipliées par une valeur commune à la table (le cours d'une
// compagnie, la puissance d'une nation), saisie une seule fois ; plus des lignes propres à chacun (argent, jetons).
// Ce fichier teste le socle (js/jeux/portefeuille.js) sur un jeu d'essai ; les dix jeux sont dans
// tests/portefeuilles.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { portefeuille, portefeuilleParManches } from '../js/jeux/portefeuille.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const IDS = ['p1', 'p2', 'p3'];

// Un jeu de bourse d'essai : deux compagnies de dix actions, de l'argent, deux compagnies privées en jetons.
const essai = (plus = {}) => portefeuille({
  id: 'essai', nom: 'Essai', joueurs: [2, 4],
  cours: { nom: 'Cours', max: 500, manque: 'un cours' },
  titres: [{ id: 'a', court: 'A', nom: 'Alpha' }, { id: 'b', court: 'B', nom: 'Bêta' }],
  parts: { total: 10, max: 10, nom: 'action' },
  lignes: [
    { id: 'argent', nom: 'Argent', max: 99999 },
    { id: 'privees', nom: 'Privées', unique: true, jetons: [{ id: 'x', nom: 'X', valeur: 20 }, { id: 'y', nom: 'Y', valeur: 40 }] },
  ],
  rappel: ['Rappel.'],
  ...plus,
});

// Remplit un détail à partir d'une écriture courte : { cours: { a: 100 }, p1: { argent: 300, a: 4 } }.
function remplir(jeu, { cours = {}, ...mains }, depart = jeu.depart()) {
  let d = depart;
  for (const [t, n] of Object.entries(cours)) d = jeu.fixerCours(d, t, n);
  for (const [id, main] of Object.entries(mains)) {
    for (const [cle, n] of Object.entries(main)) {
      if (jeu.lignes.some((l) => l.id === cle)) d = jeu.fixerLigne(d, id, cle, n);
      else if (cle.includes('/')) d = jeu.fixerParts(d, id, cle.split('/')[1], cle.split('/')[0], n);
      else d = jeu.fixerParts(d, id, jeu.sortes[0].id, cle, n);
    }
  }
  return d;
}

test('portefeuille : une partie neuve n’a ni cours ni main', () => {
  const jeu = essai();
  assert.deepEqual(jeu.depart(), { cours: {}, mains: {} });
  assert.equal(jeu.id, 'essai');
  assert.deepEqual(jeu.joueurs, [2, 4]);
  assert.deepEqual(jeu.rappel, ['Rappel.']);
  assert.deepEqual(jeu.sortes.map((s) => s.id), ['parts']);
});

test('portefeuille : la fortune est l’argent plus chaque action à son cours, saisi une fois pour la table', () => {
  const jeu = essai();
  const d = remplir(jeu, { cours: { a: 100, b: 50 }, p1: { argent: 300, a: 4, b: 2 }, p2: { argent: 120, a: 1 } });
  assert.equal(jeu.cours(d, 'a'), 100);
  assert.equal(jeu.unites(d, 'p1', 'a'), 4);
  assert.equal(jeu.valeur(d, 'p1', 'a'), 400);
  assert.equal(jeu.valeur(d, 'p1', 'b'), 100);
  assert.equal(jeu.total(partie(2, d), 'p1'), 800);
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 800, p2: 220 });
});

test('portefeuille : les écritures rendent un nouveau détail et un champ vidé disparaît', () => {
  const jeu = essai();
  const d0 = jeu.depart();
  const d1 = jeu.fixerCours(d0, 'a', 100);
  assert.deepEqual(d0, { cours: {}, mains: {} }, 'le détail de départ n’est pas touché');
  assert.equal(jeu.cours(jeu.fixerCours(d1, 'a', null), 'a'), null);
  const d2 = jeu.fixerLigne(jeu.fixerParts(d1, 'p1', 'parts', 'a', 3), 'p1', 'argent', 0);
  assert.equal(jeu.saisi(d2, 'p1'), true, 'un zéro tapé est une saisie');
  assert.equal(jeu.saisi(d2, 'p2'), false);
  const d3 = jeu.fixerLigne(jeu.fixerParts(d2, 'p1', 'parts', 'a', null), 'p1', 'argent', null);
  assert.equal(jeu.saisi(d3, 'p1'), false);
  assert.equal(jeu.nombre(d2, 'p1', 'argent'), 0);
  assert.equal(jeu.nombre(d3, 'p1', 'argent'), null);
  assert.equal(jeu.parts(d2, 'p1', 'parts', 'a'), 3);
  assert.equal(jeu.parts(d3, 'p1', 'parts', 'a'), null);
});

test('portefeuille : sans saisie ou sans cours, la partie ne se termine pas', () => {
  const jeu = essai();
  let d = remplir(jeu, { p1: { argent: 300 } });
  assert.equal(jeu.blocage(partie(3, d)), 'Il manque le portefeuille de 2 joueurs.');
  d = remplir(jeu, { p2: { argent: 10 } }, d);
  assert.equal(jeu.blocage(partie(3, d)), 'Il manque le portefeuille d’un joueur.');
  assert.deepEqual(jeu.sansSaisie(partie(3, d)), ['p3']);
  d = remplir(jeu, { p3: { argent: 0, b: 2 } }, d);
  assert.deepEqual(jeu.sansCours(partie(3, d)).map((t) => t.id), ['b']);
  assert.equal(jeu.blocage(partie(3, d)), 'Il manque un cours : Bêta.');
  assert.equal(jeu.valeur(d, 'p3', 'b'), 0, 'sans cours, une action ne vaut rien');
  d = jeu.fixerCours(d, 'b', 60);
  assert.equal(jeu.blocage(partie(3, d)), null);
  assert.throws(() => jeu.resultat(partie(3, jeu.depart())), /portefeuille/);
});

test('portefeuille : on ne peut pas détenir plus d’actions que la compagnie n’en a', () => {
  const jeu = essai();
  const d = remplir(jeu, { cours: { a: 100 }, p1: { argent: 0, a: 6 }, p2: { argent: 0, a: 5 } });
  assert.deepEqual(jeu.enTrop(partie(2, d)).map((t) => [t.titre.id, t.somme]), [['a', 11]]);
  assert.equal(jeu.blocage(partie(2, d)), 'A : 11 actions saisies, il n’en existe que 10.');
});

test('portefeuille : un jeton unique passe d’un joueur à l’autre, un second toucher le rend', () => {
  const jeu = essai();
  let { detail: d, repris } = jeu.basculer(jeu.depart(), IDS, 'p1', 'privees', 'x');
  assert.equal(repris, null);
  assert.deepEqual(jeu.jetons(d, 'p1', 'privees'), ['x']);
  assert.equal(jeu.porteur(d, IDS, 'privees', 'x'), 'p1');
  ({ detail: d, repris } = jeu.basculer(d, IDS, 'p2', 'privees', 'x'));
  assert.equal(repris, 'p1');
  assert.deepEqual(jeu.jetons(d, 'p1', 'privees'), []);
  assert.deepEqual(jeu.jetons(d, 'p2', 'privees'), ['x']);
  ({ detail: d } = jeu.basculer(d, IDS, 'p2', 'privees', 'y'));
  assert.equal(jeu.pointsLigne(d, 'p2', 'privees'), 60);
  assert.equal(jeu.saisi(d, 'p2'), true);
  ({ detail: d } = jeu.basculer(d, IDS, 'p2', 'privees', 'x'));
  assert.deepEqual(jeu.jetons(d, 'p2', 'privees'), ['y']);
  assert.equal(jeu.porteur(d, IDS, 'privees', 'x'), null);
  d = jeu.fixerLigne(jeu.fixerCours(d, 'a', 10), 'p2', 'argent', 5);
  assert.equal(jeu.total(partie(2, d), 'p2'), 45);
});

test('portefeuille : une ligne multipliée, une ligne en moins', () => {
  const jeu = essai({ lignes: [{ id: 'argent', nom: 'Argent' }, { id: 'objectifs', nom: 'Objectifs', fois: 200, max: 5 }, { id: 'renflouements', nom: 'Renflouements', fois: -15 }] });
  const d = remplir(jeu, { p1: { argent: 100, objectifs: 2, renflouements: 3 } });
  assert.equal(jeu.pointsLigne(d, 'p1', 'objectifs'), 400);
  assert.equal(jeu.pointsLigne(d, 'p1', 'renflouements'), -45);
  assert.equal(jeu.total(partie(2, d), 'p1'), 455);
});

test('portefeuille : seules les compagnies cotées ou détenues sont en jeu', () => {
  const jeu = essai({ titres: [{ id: 'a', court: 'A', nom: 'Alpha' }, { id: 'b', court: 'B', nom: 'Bêta' }, { id: 'c', court: 'C', nom: 'Gamma' }] });
  const d = remplir(jeu, { cours: { a: 100 }, p1: { c: 2 } });
  assert.deepEqual(jeu.enJeu(partie(2, d)).map((t) => t.id), ['a', 'c']);
  assert.deepEqual(jeu.enJeu(partie(2, jeu.depart())), []);
});

test('portefeuille : deux sortes de parts, la seconde compte double (actions fractionnées)', () => {
  const jeu = essai({ parts: { max: 99, nom: 'action' }, sortes: [{ id: 'simples', nom: 'Actions', poids: 1 }, { id: 'doubles', nom: 'Fractionnées', poids: 2 }] });
  const d = remplir(jeu, { cours: { a: 7 }, p1: { argent: 10, a: 3, 'a/doubles': 2 } });
  assert.equal(jeu.parts(d, 'p1', 'doubles', 'a'), 2);
  assert.equal(jeu.unites(d, 'p1', 'a'), 7);
  assert.equal(jeu.total(partie(2, d), 'p1'), 10 + 7 * 7);
  assert.equal(jeu.blocage(partie(2, remplir(jeu, { p2: { argent: 0 } }, d))), null, 'sans total, pas de plafond');
});

test('portefeuille : prime au plus gros actionnaire, partagée à égalité', () => {
  const jeu = essai({ majorite: { seul: 10, partage: 5 }, parts: { max: 99, nom: 'action' } });
  const d = remplir(jeu, { cours: { a: 4, b: 6 }, p1: { argent: 0, a: 3, b: 1 }, p2: { argent: 0, a: 2, b: 1 }, p3: { argent: 0 } });
  const m = jeu.majorites(partie(3, d));
  assert.deepEqual(m.a, { ids: ['p1'], prime: 10 });
  assert.deepEqual(m.b, { ids: ['p1', 'p2'], prime: 5 });
  assert.equal(jeu.prime(partie(3, d), 'p1'), 15);
  assert.equal(jeu.prime(partie(3, d), 'p3'), 0);
  assert.deepEqual(jeu.totaux(partie(3, d)), { p1: 12 + 6 + 15, p2: 8 + 6 + 5, p3: 0 });
  // Une compagnie que personne ne détient ne donne rien.
  assert.equal(jeu.majorites(partie(3, remplir(jeu, { p1: { argent: 0 } }))).a, undefined);
});

test('portefeuille : la valeur commune peut passer par un facteur (points de puissance vers multiplicateur)', () => {
  const jeu = essai({ cours: { nom: 'Puissance', max: 25, manque: 'les points de puissance', facteur: (v) => Math.floor(v / 5) } });
  const d = remplir(jeu, { cours: { a: 17, b: 4 }, p1: { argent: 6, a: 5, b: 9 } });
  assert.equal(jeu.cours(d, 'a'), 17);
  assert.equal(jeu.facteur(d, 'a'), 3);
  assert.equal(jeu.facteur(d, 'b'), 0);
  assert.equal(jeu.facteur(d, 'zzz'), 0);
  assert.equal(jeu.total(partie(2, d), 'p1'), 6 + 15);
});

test('portefeuille : des obligations à la place des parts, chacune en un seul exemplaire par titre', () => {
  const jeu = essai({ obligations: [{ id: 'o2', nom: '2', valeur: 1, credit: 2 }, { id: 'o12', nom: '12', valeur: 5, credit: 12 }, { id: 'o30', nom: '30', valeur: 9, credit: 30 }],
    cours: { nom: 'Puissance', max: 25, manque: 'les points de puissance', facteur: (v) => Math.floor(v / 5) } });
  let d = remplir(jeu, { cours: { a: 17, b: 25 }, p1: { argent: 4 }, p2: { argent: 0 } });
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'a', 'o12'));
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'b', 'o2'));
  ({ detail: d } = jeu.basculer(d, IDS, 'p2', 'b', 'o30'));
  assert.equal(jeu.unites(d, 'p1', 'a'), 5);
  assert.equal(jeu.valeur(d, 'p1', 'a'), 15, '5 d’intérêt, facteur 3');
  assert.equal(jeu.credit(d, 'p1', 'a'), 12);
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 4 + 15 + 5, p2: 45 });
  const pris = jeu.basculer(d, IDS, 'p1', 'b', 'o30');
  assert.equal(pris.repris, 'p2');
  assert.equal(jeu.porteur(pris.detail, IDS, 'b', 'o30'), 'p1');
  assert.equal(jeu.porteur(pris.detail, IDS, 'a', 'o30'), null, 'la même obligation d’un autre titre reste libre');
});

test('portefeuille : sans règle de départage, l’égalité partage la victoire', () => {
  const jeu = essai();
  const d = remplir(jeu, { cours: { a: 100 }, p1: { argent: 100, a: 1 }, p2: { argent: 200 }, p3: { argent: 50 } });
  const r = jeu.resultat(partie(3, d));
  assert.deepEqual(r.scores, { p1: 200, p2: 200, p3: 50 });
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(jeu.aDepartager(partie(3, d)), []);
});

test('portefeuille : départage par une ligne (le plus d’objectifs)', () => {
  const jeu = essai({ lignes: [{ id: 'argent', nom: 'Argent' }, { id: 'objectifs', nom: 'Objectifs', fois: 200 }], departage: { par: 'ligne', ligne: 'objectifs' } });
  const d = remplir(jeu, { p1: { argent: 400, objectifs: 1 }, p2: { argent: 200, objectifs: 2 }, p3: { argent: 600 } });
  const r = jeu.resultat(partie(3, d));
  assert.deepEqual(r.scores, { p1: 600, p2: 600, p3: 600 });
  assert.deepEqual(r.rangs, { p2: 1, p1: 2, p3: 3 });
  assert.deepEqual(r.vainqueurs, ['p2']);
});

test('portefeuille : départage par les crédits, nation par nation de la plus puissante à la moins puissante', () => {
  const obligations = [{ id: 'o2', nom: '2', valeur: 1, credit: 2 }, { id: 'o4', nom: '4', valeur: 2, credit: 4 }, { id: 'o6', nom: '6', valeur: 3, credit: 6 }];
  const jeu = essai({ obligations, departage: { par: 'credits' }, cours: { nom: 'Puissance', max: 25, manque: 'les points de puissance', facteur: (v) => Math.floor(v / 5) } });
  // A est à 25 (facteur 5), B à 10 (facteur 2). p1 : 2 en A (10), 6 en B (6) = 16. p2 : 4 en A (20)... on égalise par l'argent.
  let d = remplir(jeu, { cours: { a: 25, b: 10 }, p1: { argent: 10 }, p2: { argent: 0 }, p3: { argent: 20 } });
  for (const [id, t, o] of [['p1', 'a', 'o2'], ['p1', 'b', 'o6'], ['p2', 'a', 'o4'], ['p2', 'b', 'o4']]) ({ detail: d } = jeu.basculer(d, IDS, id, t, o));
  // p1 : 10 + 5 + 6 = 21 ; p2 : 10 + 4 = 14 ; on ajuste pour une triple égalité à 24.
  d = jeu.fixerLigne(jeu.fixerLigne(jeu.fixerLigne(d, 'p1', 'argent', 13), 'p2', 'argent', 10), 'p3', 'argent', 24);
  const p = partie(3, d);
  assert.deepEqual(jeu.totaux(p), { p1: 24, p2: 24, p3: 24 });
  // Crédits dans la nation la plus puissante (A) : p2 4, p1 2, p3 0.
  assert.deepEqual(jeu.resultat(p).rangs, { p2: 1, p1: 2, p3: 3 });
  // Si B devient la plus puissante, p1 (6 en B) passe devant p2 (4 en B) ; les totaux changent, on les égalise de nouveau.
  let e = jeu.fixerCours(jeu.fixerCours(d, 'a', 10), 'b', 25);
  // p1 : 1×2 + 3×5 = 17 ; p2 : 2×2 + 2×5 = 14.
  e = jeu.fixerLigne(jeu.fixerLigne(jeu.fixerLigne(e, 'p1', 'argent', 3), 'p2', 'argent', 6), 'p3', 'argent', 20);
  assert.deepEqual(jeu.totaux(partie(3, e)), { p1: 20, p2: 20, p3: 20 });
  assert.deepEqual(jeu.resultat(partie(3, e)).rangs, { p1: 1, p2: 2, p3: 3 });
  // Mêmes crédits partout : la place reste partagée.
  let f = remplir(jeu, { cours: { a: 25, b: 3 }, p1: { argent: 5 }, p2: { argent: 5 } });
  assert.deepEqual(jeu.resultat(partie(2, f)).vainqueurs, ['p1', 'p2']);
  ({ detail: f } = jeu.basculer(f, IDS, 'p2', 'b', 'o2'));
  assert.deepEqual(jeu.resultat(partie(2, f)).vainqueurs, ['p2'], 'A départage d’abord (0 partout), puis B');
});

test('portefeuille : départage par une question posée seulement en cas d’égalité en tête', () => {
  const jeu = essai({ departage: { par: 'question', titre: 'Égalité en tête', question: 'Qui joue le premier ?', gagne: 'Joue avant : gagne', manque: 'Égalité en tête : indique qui joue le premier.' } });
  const d = remplir(jeu, { p1: { argent: 50 }, p2: { argent: 50 }, p3: { argent: 10 } });
  const p = partie(3, d);
  assert.deepEqual(jeu.aDepartager(p), ['p1', 'p2']);
  assert.equal(jeu.departageValable(p), false);
  assert.equal(jeu.blocage(p), 'Égalité en tête : indique qui joue le premier.');
  const q = partie(3, { ...d, departage: 'p2' });
  assert.equal(jeu.blocage(q), null);
  assert.deepEqual(jeu.resultat(q).rangs, { p2: 1, p1: 2, p3: 3 });
  assert.deepEqual(jeu.resultat(partie(3, { ...d, departage: 'egal' })).vainqueurs, ['p1', 'p2']);
  // Une réponse qui ne vaut plus (le joueur désigné n'est plus à égalité) est redemandée.
  const r = partie(3, { ...jeu.fixerLigne(d, 'p1', 'argent', 10), departage: 'p1' });
  assert.deepEqual(jeu.aDepartager(r), []);
  assert.equal(jeu.blocage(r), null);
  assert.deepEqual(jeu.resultat(r).vainqueurs, ['p2']);
  const s = partie(3, { ...jeu.fixerLigne(d, 'p3', 'argent', 50), departage: 'p3' });
  assert.equal(jeu.departageValable(s), true);
});

test('portefeuille : des titres qui changent avec une option de lancement', () => {
  const jeu = essai({
    variantes: { id: 'edition', nom: 'Édition', defaut: 'un', choix: [
      { valeur: 'un', nom: 'Un', titres: [{ id: 'a', court: 'A', nom: 'Alpha' }] },
      { valeur: 'deux', nom: 'Deux', precision: 'Autre carte', titres: [{ id: 'z', court: 'Z', nom: 'Oméga' }, { id: 'y', court: 'Y', nom: 'Psi' }] }] },
  });
  assert.deepEqual(jeu.options, [{ id: 'edition', nom: 'Édition', defaut: 'un', choix: [{ valeur: 'un', nom: 'Un' }, { valeur: 'deux', nom: 'Deux', precision: 'Autre carte' }] }]);
  assert.deepEqual(jeu.depart(), { edition: 'un', cours: {}, mains: {} });
  assert.deepEqual(jeu.depart({ edition: 'deux' }), { edition: 'deux', cours: {}, mains: {} });
  assert.deepEqual(jeu.depart({ edition: 'inconnue' }).edition, 'un');
  assert.deepEqual(jeu.titres(jeu.depart()).map((t) => t.id), ['a']);
  assert.deepEqual(jeu.titres(jeu.depart({ edition: 'deux' })).map((t) => t.id), ['z', 'y']);
  assert.deepEqual(jeu.optionsDe({ edition: 'deux' }), { edition: 'deux' });
  assert.deepEqual(jeu.optionsDe({}), { edition: 'un' });
});

test('portefeuille : le détail des points d’un joueur, ligne par ligne', () => {
  const jeu = essai({ majorite: { seul: 10, partage: 5 } });
  let d = remplir(jeu, { cours: { a: 100, b: 30 }, p1: { argent: 300, a: 4 }, p2: { argent: 0, b: 1 } });
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'privees', 'y'));
  assert.deepEqual(jeu.points(partie(2, d), 'p1'), { lignes: { argent: 300, privees: 40 }, titres: { a: 400, b: 0 }, prime: 10, total: 750 });
});

// --- Famille 5 de l'étape 12 (séance 69) : les valeurs communes. Réglages de plus, testés avant les sept jeux
// (tests/valeurs-communes.test.js). ---

test('portefeuille : une valeur commune peut être négative, entre un plancher et un plafond', () => {
  const jeu = essai({ cours: { nom: 'Valeur', min: -1, max: 9, manque: 'une valeur' } });
  assert.deepEqual([jeu.coursRegle.min, jeu.coursRegle.max], [-1, 9]);
  assert.equal(essai().coursRegle.min, 0);
  const d = remplir(jeu, { cours: { a: -1, b: 5 }, p1: { a: 2, b: 1 }, p2: { argent: 0 } });
  assert.equal(jeu.valeur(d, 'p1', 'a'), -2);
  assert.equal(jeu.total(partie(2, d), 'p1'), 3);
});

test('portefeuille : un titre compté en moins retranche ses parts fois sa valeur', () => {
  const jeu = essai({ titres: [{ id: 'a', court: 'A', nom: 'Alpha' }, { id: 'b', court: 'B', nom: 'Bêta', signe: -1 }] });
  const d = remplir(jeu, { cours: { a: 5, b: 4 }, p1: { a: 2, b: 3 }, p2: { argent: 1 } });
  assert.deepEqual(jeu.points(partie(2, d), 'p1').titres, { a: 10, b: -12 });
  assert.equal(jeu.total(partie(2, d), 'p1'), -2);
  assert.equal(jeu.signe('b'), -1);
  assert.equal(jeu.signe('a'), 1);
});

test('portefeuille : une ligne divisée (1 point par 2 pièces), au plancher ou arrondie au-dessus', () => {
  const jeu = essai({ lignes: [{ id: 'pieces', nom: 'Pièces', par: 2 }, { id: 'reserve', nom: 'Réserve', par: 2, arrondi: 'haut' }] });
  const pts = (ligne, n) => jeu.pointsLigne(jeu.fixerLigne(jeu.depart(), 'p1', ligne, n), 'p1', ligne);
  assert.deepEqual([0, 1, 4, 5].map((n) => pts('pieces', n)), [0, 0, 2, 2]);
  assert.deepEqual([0, 1, 4, 5].map((n) => pts('reserve', n)), [0, 1, 2, 3]);
});

test('portefeuille : une sorte de parts réservée à certains titres, comptée en moins (jetons de brèche)', () => {
  const jeu = essai({ sortes: [{ id: 'parts', nom: 'Parts', poids: 1 }, { id: 'breches', nom: 'Brèches', poids: -1, titres: ['b'] }], parts: { nom: 'part', max: 99 } });
  assert.deepEqual(jeu.sortesDe('a').map((s) => s.id), ['parts']);
  assert.deepEqual(jeu.sortesDe('b').map((s) => s.id), ['parts', 'breches']);
  const d = remplir(jeu, { cours: { a: 3, b: 4 }, p1: { a: 2, b: 2, 'b/breches': 3 }, p2: { argent: 1 } });
  assert.equal(jeu.unites(d, 'p1', 'b'), -1);
  assert.equal(jeu.total(partie(2, d), 'p1'), 6 - 4);
  // Une part saisie hors de ses titres ne compte pas.
  assert.equal(jeu.unites(jeu.fixerParts(d, 'p1', 'breches', 'a', 5), 'p1', 'a'), 2);
  // Un titre que l'on ne détient qu'en moins demande quand même sa valeur.
  const e = remplir(jeu, { p1: { argent: 5, 'b/breches': 1 }, p2: { argent: 1 } });
  assert.equal(jeu.blocage(partie(2, e)), 'Il manque un cours : Bêta.');
});

test('portefeuille : une carte d’appui compte pour deux parts de son titre, une seule par joueur', () => {
  const jeu = essai({ lignes: [{ id: 'argent', nom: 'Argent' }, { id: 'soutien', nom: 'Soutien', appui: 2 }] });
  assert.deepEqual(jeu.jetonsDe('soutien', jeu.depart()).map((j) => [j.id, j.nom]), [['a', 'A'], ['b', 'B']]);
  let d = remplir(jeu, { cours: { a: 5, b: 1 }, p1: { b: 3 } });
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'soutien', 'a'));
  assert.deepEqual(jeu.jetons(d, 'p1', 'soutien'), ['a']);
  assert.equal(jeu.unites(d, 'p1', 'a'), 2);
  assert.equal(jeu.pointsLigne(d, 'p1', 'soutien'), 0, 'les points de l’appui sont comptés avec le titre');
  assert.equal(jeu.appui(d, 'p1', 'soutien'), 10);
  assert.equal(jeu.total(partie(2, d), 'p1'), 10 + 3);
  // Un second toucher sur une autre maison la remplace ; deux joueurs peuvent soutenir la même.
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'soutien', 'b'));
  assert.deepEqual(jeu.jetons(d, 'p1', 'soutien'), ['b']);
  const { detail: e, repris } = jeu.basculer(d, IDS, 'p2', 'soutien', 'b');
  assert.equal(repris, null);
  assert.deepEqual([jeu.jetons(e, 'p1', 'soutien'), jeu.jetons(e, 'p2', 'soutien')], [['b'], ['b']]);
  assert.equal(jeu.total(partie(2, e), 'p1'), 5);
  assert.equal(jeu.saisi(e, 'p2'), true);
  assert.equal(jeu.detenu(partie(2, e), 'b'), true);
});

test('portefeuille : la somme des valeurs communes peut être imposée (les cinq couleurs font 15)', () => {
  const jeu = essai({ cours: { nom: 'Valeur', min: 1, max: 5, somme: 6, manque: 'la valeur d’une couleur' } });
  const p = (cours) => partie(2, remplir(jeu, { cours, p1: { a: 1 }, p2: { argent: 1 } }));
  assert.equal(jeu.blocage(p({ a: 3 })), 'Il manque la valeur d’une couleur : Bêta.');
  assert.equal(jeu.blocage(p({ a: 3, b: 2 })), 'Les valeurs font 5 en tout : il en faut 6.');
  assert.equal(jeu.blocage(p({ a: 4, b: 2 })), null);
});

test('portefeuille : départage par les parts d’un titre, puis par une question s’il le faut', () => {
  const puis = { titre: 'Égalité', question: 'Quel marqueur est au-dessus ?', gagne: 'Au-dessus : gagne', manque: 'Égalité : indique le marqueur du dessus.' };
  const jeu = essai({ parts: { nom: 'part', max: 99 }, departage: { par: 'unites', titre: 'a', puis } });
  assert.equal(jeu.question, puis);
  assert.equal(essai().question, null);
  const d = remplir(jeu, { cours: { a: 10, b: 10 }, p1: { a: 3, b: 1 }, p2: { a: 1, b: 3 }, p3: { a: 3, b: 1 } });
  // p1 et p3 : même total, mêmes parts du titre a ; p2 a le même total mais moins de parts.
  const p = partie(3, d);
  assert.deepEqual(jeu.aDepartager(p), ['p1', 'p3']);
  assert.equal(jeu.blocage(p), 'Égalité : indique le marqueur du dessus.');
  assert.deepEqual(jeu.resultat(partie(3, { ...d, departage: 'p3' })).rangs, { p3: 1, p1: 2, p2: 3 });
  assert.deepEqual(jeu.resultat(partie(3, { ...d, departage: 'egal' })).rangs, { p1: 1, p3: 1, p2: 3 });
  // Sans égalité sur le titre, aucune question.
  const q = partie(3, jeu.fixerParts(jeu.fixerLigne(d, 'p3', 'argent', 20), 'p3', 'parts', 'a', 1));
  assert.deepEqual(jeu.aDepartager(q), []);
  assert.deepEqual(jeu.resultat(q).rangs, { p1: 1, p2: 2, p3: 2 });
});

// --- Le même portefeuille, manche par manche (Botswana) : une feuille par manche, les totaux s'additionnent. ---

const parManches = () => portefeuilleParManches({
  id: 'essai-manches', nom: 'Essai par manches', joueurs: [2, 5],
  cours: { nom: 'Valeur', max: 5, manque: 'une valeur' },
  titres: [{ id: 'a', court: 'A', nom: 'Alpha' }, { id: 'b', court: 'B', nom: 'Bêta' }],
  parts: { nom: 'figurine', max: 5, total: 5 },
  rappel: ['Rappel.'],
});
// Une feuille de manche, écrite court comme plus haut.
const feuilleDe = (jeu, ecriture) => remplir(jeu.feuille, ecriture);

test('portefeuille par manches : une partie neuve a une seule feuille, vide', () => {
  const jeu = parManches();
  assert.equal(jeu.manches, true);
  assert.deepEqual(jeu.depart(), { manches: [{ cours: {}, mains: {} }] });
  assert.deepEqual([jeu.id, jeu.joueurs, jeu.rappel], ['essai-manches', [2, 5], ['Rappel.']]);
  assert.equal(jeu.feuilles(jeu.depart()).length, 1);
  assert.equal(jeu.feuilles({}).length, 1, 'un détail sans manche se lit comme une feuille vide');
  assert.equal(jeu.nbManches(partie(3, jeu.depart())), 3, 'autant de manches que de joueurs');
  assert.equal(jeu.blocage(partie(2, jeu.depart())), 'Aucune manche n’est saisie.');
});

test('portefeuille par manches : les totaux des manches s’additionnent', () => {
  const jeu = parManches();
  let d = jeu.ecrire(jeu.depart(), 0, feuilleDe(jeu, { cours: { a: 3, b: 5 }, p1: { a: 2 }, p2: { b: 1 } }));
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 6, p2: 5 });
  d = jeu.ecrire(d, 1, feuilleDe(jeu, { cours: { a: 1 }, p1: { a: 1 }, p2: { a: 3 } }));
  assert.equal(jeu.feuilles(d).length, 2);
  assert.deepEqual([jeu.totalManche(partie(2, d), 0, 'p1'), jeu.totalManche(partie(2, d), 1, 'p1'), jeu.totalManche(partie(2, d), 5, 'p1')], [6, 1, 0]);
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 7, p2: 8 });
  assert.equal(jeu.total(partie(2, d), 'p2'), 8);
  const r = jeu.resultat(partie(2, d));
  assert.deepEqual([r.scores, r.rangs, r.vainqueurs], [{ p1: 7, p2: 8 }, { p2: 1, p1: 2 }, ['p2']]);
  assert.deepEqual(jeu.enTete(partie(2, d)), ['p2']);
});

test('portefeuille par manches : ouvrir une manche ajoute une feuille vide, une seule', () => {
  const jeu = parManches();
  const d = jeu.ecrire(jeu.depart(), 0, feuilleDe(jeu, { cours: { a: 3 }, p1: { a: 2 }, p2: { a: 1 } }));
  const e = jeu.ouvrir(d);
  assert.equal(jeu.feuilles(e).length, 2);
  assert.equal(jeu.ouvrir(e), e, 'la dernière feuille est déjà vide');
  assert.equal(jeu.vide(jeu.feuilles(e)[1]), true);
  assert.equal(jeu.vide(jeu.feuilles(e)[0]), false);
  // Une feuille vide ne compte pas et ne bloque rien.
  assert.equal(jeu.blocage(partie(2, e)), null);
  assert.deepEqual(jeu.jouees(e), [0]);
  assert.deepEqual(jeu.resultat(partie(2, e)).scores, { p1: 6, p2: 3 });
});

test('portefeuille par manches : ce qui manque est dit avec sa manche ; l’égalité finale partage la victoire', () => {
  const jeu = parManches();
  let d = jeu.ecrire(jeu.depart(), 0, feuilleDe(jeu, { cours: { a: 3 }, p1: { a: 2 }, p2: { a: 2 } }));
  d = jeu.ecrire(d, 1, feuilleDe(jeu, { p1: { a: 1 }, p2: { b: 0 } }));
  assert.equal(jeu.blocage(partie(2, d)), 'Manche 2 : Il manque une valeur : Alpha.');
  assert.equal(jeu.blocageManche(partie(2, d), 0), null);
  const e = jeu.ecrire(d, 1, feuilleDe(jeu, { cours: { a: 0 }, p1: { a: 1 } }));
  assert.equal(jeu.blocage(partie(2, e)), 'Manche 2 : Il manque le portefeuille d’un joueur.');
  const f = jeu.ecrire(d, 1, feuilleDe(jeu, { cours: { a: 2 }, p1: { a: 3 }, p2: { a: 3 } }));
  assert.equal(jeu.blocage(partie(2, f)), 'Manche 2 : A : 6 figurines saisies, il n’en existe que 5.');
  const g = jeu.ecrire(d, 1, feuilleDe(jeu, { cours: { a: 2 }, p1: { a: 2 }, p2: { a: 2 } }));
  assert.deepEqual(jeu.enTete(partie(2, g)), ['p1', 'p2']);
  assert.deepEqual(jeu.resultat(partie(2, g)).vainqueurs, ['p1', 'p2']);
});

// --- Séance 72 : un partage par titre, une valeur fixe, une ligne exigée, un départage calculé, une fin au seuil ---

// Partage d'essai : le seul plus gros porteur prend toute la valeur ; à égalité, personne ne prend rien et tout reste.
const toutAuPremier = (valeur, portes) => {
  const max = Math.max(0, ...portes.map((p) => p.unites));
  const premiers = portes.filter((p) => p.unites === max && max > 0);
  return premiers.length === 1 ? { gains: { [premiers[0].id]: valeur }, reste: 0 } : { gains: {}, reste: valeur };
};

test('portefeuille : un partage par titre remplace la multiplication', () => {
  const jeu = essai({ parts: { nom: 'part', max: 99 }, partage: toutAuPremier });
  const d = remplir(jeu, { cours: { a: 9, b: 4 }, p1: { a: 3, b: 2 }, p2: { a: 1, b: 2 }, p3: { argent: 5 } });
  const p = partie(3, d);
  assert.deepEqual(jeu.bilan(p, 'a'), { gains: { p1: 9 }, reste: 0 });
  assert.deepEqual(jeu.bilan(p, 'b'), { gains: {}, reste: 4 });
  assert.deepEqual([jeu.gain(p, 'p1', 'a'), jeu.gain(p, 'p2', 'a'), jeu.gain(p, 'p1', 'b')], [9, 0, 0]);
  assert.deepEqual(jeu.totaux(p), { p1: 9, p2: 0, p3: 5 });
  assert.equal(essai().bilan(p, 'a'), null, 'sans partage : rien à dire');
  assert.deepEqual(jeu.bilan(partie(3, remplir(jeu, { p1: { a: 3 } })), 'a'), { gains: {}, reste: null }, 'sans valeur commune, pas de partage');
});

test('portefeuille : une valeur fixe ne se saisit pas, et rien ne manque à la table', () => {
  const jeu = essai({ cours: { fixe: 1 }, parts: { nom: 'carte', max: 10 } });
  const d = remplir(jeu, { p1: { a: 3 }, p2: { b: 2, argent: 4 } });
  const p = partie(2, d);
  assert.equal(jeu.cours(d, 'a'), 1);
  assert.deepEqual(jeu.sansCours(p), []);
  assert.equal(jeu.blocage(p), null);
  assert.deepEqual(jeu.totaux(p), { p1: 3, p2: 6 });
});

test('portefeuille : une ligne exigée manque tant qu’un joueur ne l’a pas saisie, zéro compris', () => {
  const jeu = essai({ lignes: [{ id: 'argent', nom: 'Argent', exige: true, manque: 'l’argent' }], parts: { nom: 'part', max: 99 } });
  let d = remplir(jeu, { cours: { a: 2 }, p1: { a: 3, argent: 0 }, p2: { a: 1 } });
  assert.deepEqual(jeu.sansLigne(partie(2, d)), [{ id: 'p2', ligne: jeu.lignes[0] }]);
  assert.equal(jeu.blocage(partie(2, d)), 'Il manque l’argent d’un joueur.');
  d = jeu.fixerLigne(d, 'p2', 'argent', 7);
  assert.deepEqual(jeu.sansLigne(partie(2, d)), []);
  assert.equal(jeu.blocage(partie(2, d)), null);
  assert.deepEqual(essai().sansLigne(partie(2, d)), [], 'sans ligne exigée, rien ne manque');
});

test('portefeuille : un départage calculé, puis une question s’il reste une égalité', () => {
  const puis = { titre: 'Égalité', question: 'Qui a joué le dernier ?', gagne: 'Gagne', manque: 'Égalité : indique qui a joué le dernier.' };
  const jeu = essai({ parts: { nom: 'part', max: 99 }, departage: { par: 'calcul', critere: (p, id, j) => j.unites(p.detail, id, 'b'), puis } });
  const d = remplir(jeu, { cours: { a: 10, b: 10 }, p1: { a: 3, b: 1 }, p2: { a: 1, b: 3 }, p3: { a: 2, b: 2 } });
  assert.deepEqual(jeu.resultat(partie(3, d)).rangs, { p2: 1, p3: 2, p1: 3 });
  const e = remplir(jeu, { cours: { a: 10, b: 10 }, p1: { a: 2, b: 2 }, p2: { a: 2, b: 2 }, p3: { a: 3 } });
  assert.deepEqual(jeu.aDepartager(partie(3, e)), ['p1', 'p2']);
  assert.equal(jeu.blocage(partie(3, e)), 'Égalité : indique qui a joué le dernier.');
  assert.deepEqual(jeu.resultat(partie(3, { ...e, departage: 'p2' })).vainqueurs, ['p2']);
});

const auSeuil = () => portefeuilleParManches({
  id: 'essai-seuil', nom: 'Essai au seuil', joueurs: [2, 4], seuil: 10,
  duel: { titre: 'Égalité', question: 'Qui gagne le duel ?', gagne: 'Gagne le duel', manque: 'Égalité : indique qui gagne le duel.' },
  cours: { nom: 'Prime', max: 99, manque: 'une prime' },
  titres: [{ id: 'a', court: 'A', nom: 'Alpha' }],
  parts: { nom: 'point', max: 99 },
  rappel: ['Rappel.'],
});

test('portefeuille par manches : avec un seuil, pas de nombre de manches prévu ; il est atteint quand un total y arrive', () => {
  const jeu = auSeuil();
  let d = jeu.ecrire(jeu.depart(), 0, feuilleDe(jeu, { cours: { a: 3 }, p1: { a: 2 }, p2: { a: 1 } }));
  assert.equal(jeu.prevues(partie(2, d)), null);
  assert.equal(parManches().prevues(partie(3, parManches().depart())), 3, 'sans seuil : autant de manches que de joueurs');
  assert.equal(jeu.atteint(partie(2, d)), false);
  d = jeu.ecrire(d, 1, feuilleDe(jeu, { cours: { a: 2 }, p1: { a: 2 }, p2: { a: 3 } }));
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 10, p2: 9 });
  assert.equal(jeu.atteint(partie(2, d)), true);
  assert.equal(parManches().atteint(partie(2, d)), false, 'sans seuil, jamais');
});

test('portefeuille par manches : une question tranche l’égalité finale (un duel)', () => {
  const jeu = auSeuil();
  const d = jeu.ecrire(jeu.depart(), 0, feuilleDe(jeu, { cours: { a: 5 }, p1: { a: 2 }, p2: { a: 2 }, p3: { a: 1 } }));
  assert.equal(jeu.question.question, 'Qui gagne le duel ?');
  assert.equal(parManches().question, null);
  assert.deepEqual(jeu.resultat(partie(3, d)).vainqueurs, ['p1', 'p2'], 'sans réponse : victoire partagée');
  const r = jeu.resultat(partie(3, { ...d, departage: 'p2' }));
  assert.deepEqual([r.vainqueurs, r.rangs], [['p2'], { p2: 1, p1: 2, p3: 3 }]);
  assert.deepEqual(jeu.resultat(partie(3, { ...d, departage: 'p3' })).vainqueurs, ['p1', 'p2'], 'une réponse qui ne désigne pas un ex æquo de tête ne compte pas');
  assert.deepEqual(jeu.resultat(partie(3, { ...d, departage: 'egal' })).vainqueurs, ['p1', 'p2']);
});

// --- Étape 12, famille 7 : les formes singulières (QE, Cléopâtre, New Angeles) ---

test('portefeuille : la tablée est gardée au départ quand des titres en dépendent', () => {
  const jeu = essai({ cours: { fixe: 1 }, titres: [{ id: 'a', court: 'A', nom: 'Alpha' }, { id: 'b', court: 'B', nom: 'Bêta', si: (n) => n === 5 }] });
  assert.deepEqual(jeu.depart({}, 4), { tablee: 4, cours: {}, mains: {} });
  assert.deepEqual(jeu.titres(jeu.depart({}, 4)).map((t) => t.id), ['a']);
  assert.deepEqual(jeu.titres(jeu.depart({}, 5)).map((t) => t.id), ['a', 'b']);
  assert.deepEqual(essai().depart({}, 4), { cours: {}, mains: {} }, 'sans titre conditionnel, la tablée n’est pas gardée');
});

test('portefeuille : une ligne à barème compte selon le nombre saisi, et le barème peut dépendre de la tablée', () => {
  const jeu = essai({ cours: { fixe: 1 }, titres: [{ id: 'a', court: 'A', nom: 'Alpha', si: () => true }],
    lignes: [{ id: 'nation', nom: 'Nation', bareme: (n) => (n === 5 ? [0, 3, 6, 10] : [0, 1, 3, 6, 10]) }, { id: 'fixe', nom: 'Fixe', bareme: [0, 2, 5] }] });
  const d4 = remplir(jeu, { p1: { nation: 2, fixe: 1 }, p2: { nation: 4, fixe: 9 } }, jeu.depart({}, 4));
  assert.equal(jeu.pointsLigne(d4, 'p1', 'nation'), 3);
  assert.equal(jeu.pointsLigne(d4, 'p2', 'nation'), 10);
  assert.equal(jeu.pointsLigne(d4, 'p1', 'fixe'), 2);
  assert.equal(jeu.pointsLigne(d4, 'p2', 'fixe'), 5, 'au-delà du barème : sa dernière valeur');
  const d5 = remplir(jeu, { p1: { nation: 2 } }, jeu.depart({}, 5));
  assert.equal(jeu.pointsLigne(d5, 'p1', 'nation'), 6);
});

test('portefeuille : une ligne muette se saisit sans rien marquer', () => {
  const jeu = essai({ cours: { fixe: 1 }, lignes: [{ id: 'argent', nom: 'Argent' }, { id: 'amulettes', nom: 'Amulettes', muet: true }] });
  const d = remplir(jeu, { p1: { argent: 7, amulettes: 4 } });
  assert.equal(jeu.pointsLigne(d, 'p1', 'amulettes'), 0);
  assert.equal(jeu.total(partie(2, d), 'p1'), 7);
  assert.equal(jeu.nombre(d, 'p1', 'amulettes'), 4);
});

test('portefeuille : un jeton seul et unique, un par joueur et un joueur par jeton', () => {
  const jeu = essai({ cours: { fixe: 1 }, lignes: [{ id: 'societe', nom: 'Société', seul: true, unique: true, muet: true, jetons: [{ id: 'x', nom: 'X' }, { id: 'y', nom: 'Y' }] }] });
  let { detail: d } = jeu.basculer(jeu.depart(), IDS, 'p1', 'societe', 'x');
  assert.deepEqual(jeu.jetons(d, 'p1', 'societe'), ['x']);
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'societe', 'y'));
  assert.deepEqual(jeu.jetons(d, 'p1', 'societe'), ['y'], 'le nouveau remplace l’ancien');
  const suite = jeu.basculer(d, IDS, 'p2', 'societe', 'y');
  assert.equal(suite.repris, 'p1');
  assert.deepEqual(jeu.jetons(suite.detail, 'p1', 'societe'), []);
  assert.deepEqual(jeu.jetons(suite.detail, 'p2', 'societe'), ['y']);
  assert.equal(jeu.pointsLigne(suite.detail, 'p2', 'societe'), 0, 'ligne muette : le jeton ne vaut rien');
});

test('portefeuille : un jeton exigé manque tant que le joueur n’en a pas pris', () => {
  const jeu = essai({ cours: { fixe: 1 }, lignes: [{ id: 'argent', nom: 'Argent' }, { id: 'rival', nom: 'Rival', seul: true, exige: true, muet: true, manque: 'la carte Rival', jetons: [{ id: 'x', nom: 'X' }, { id: 'y', nom: 'Y' }] }] });
  let d = remplir(jeu, { p1: { argent: 3 }, p2: { argent: 4 } });
  ({ detail: d } = jeu.basculer(d, IDS, 'p1', 'rival', 'x'));
  assert.deepEqual(jeu.sansLigne(partie(2, d)).map((s) => s.id), ['p2']);
  assert.equal(jeu.blocage(partie(2, d)), 'Il manque la carte Rival d’un joueur.');
  ({ detail: d } = jeu.basculer(d, IDS, 'p2', 'rival', 'y'));
  assert.equal(jeu.blocage(partie(2, d)), null);
});

test('portefeuille : des primes calculées s’ajoutent au total', () => {
  const jeu = essai({ cours: { fixe: 1 }, bonus: (p, id, j) => (j.nombre(p.detail, id, 'argent') >= 5 ? [{ nom: 'Riche', points: 6 }] : []) });
  const d = remplir(jeu, { p1: { argent: 5 }, p2: { argent: 4 } });
  const p = partie(2, d);
  assert.deepEqual(jeu.bonus(p, 'p1'), [{ nom: 'Riche', points: 6 }]);
  assert.deepEqual(jeu.bonus(p, 'p2'), []);
  assert.deepEqual(jeu.totaux(p), { p1: 11, p2: 4 });
  assert.deepEqual(essai().bonus(p, 'p1'), [], 'sans règle : aucune prime');
});

test('portefeuille : un joueur éliminé ne gagne pas, même avec le plus gros total', () => {
  const jeu = essai({ cours: { fixe: 1 }, hors: (p, j) => ['p1', 'p2', 'p3'].filter((id) => j.nombre(p.detail, id, 'argent') === 9) });
  const p = partie(3, remplir(jeu, { p1: { argent: 9 }, p2: { argent: 4 }, p3: { argent: 2 } }));
  assert.deepEqual(jeu.hors(p), ['p1']);
  assert.deepEqual(jeu.enTete(p), ['p2']);
  const r = jeu.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p3: 2, p1: 3 });
  assert.deepEqual(r.scores, { p1: 9, p2: 4, p3: 2 });
  assert.deepEqual(essai().hors(p), [], 'sans règle : personne n’est éliminé');
});

test('portefeuille : tous éliminés, personne ne gagne ; les éliminés partagent la dernière place', () => {
  const jeu = essai({ cours: { fixe: 1 }, hors: () => ['p1', 'p2'] });
  const r = jeu.resultat(partie(2, remplir(jeu, { p1: { argent: 9 }, p2: { argent: 4 } })));
  assert.deepEqual(r.vainqueurs, []);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1 });
  const trois = essai({ cours: { fixe: 1 }, hors: () => ['p1', 'p2'] }).resultat(partie(3, remplir(jeu, { p1: { argent: 9 }, p2: { argent: 4 }, p3: { argent: 1 } })));
  assert.deepEqual(trois.rangs, { p3: 1, p1: 2, p2: 2 });
  assert.deepEqual(trois.vainqueurs, ['p3']);
});

test('portefeuille : une égalité ne se départage qu’entre joueurs encore en course', () => {
  const question = { par: 'question', titre: 'Égalité', question: 'Qui ?', gagne: 'Gagne', manque: 'Égalité : indique qui gagne.' };
  const jeu = essai({ cours: { fixe: 1 }, departage: question, hors: () => ['p1'] });
  const p = partie(3, remplir(jeu, { p1: { argent: 9 }, p2: { argent: 4 }, p3: { argent: 2 } }));
  assert.deepEqual(jeu.aDepartager(p), [], 'le total de l’éliminé ne crée pas d’égalité');
  assert.equal(jeu.blocage(p), null);
  const egal = partie(3, remplir(jeu, { p1: { argent: 4 }, p2: { argent: 4 }, p3: { argent: 4 } }));
  assert.deepEqual(jeu.aDepartager(egal), ['p2', 'p3']);
});

test('portefeuille : des vainqueurs désignés par la règle, plusieurs ou aucun', () => {
  const jeu = essai({ cours: { fixe: 1 }, gagnants: (p, j) => ['p1', 'p2', 'p3'].filter((id) => j.nombre(p.detail, id, 'argent') >= 5) });
  const r = jeu.resultat(partie(3, remplir(jeu, { p1: { argent: 5 }, p2: { argent: 9 }, p3: { argent: 2 } })));
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
  assert.deepEqual(jeu.enTete(partie(3, remplir(jeu, { p1: { argent: 5 }, p2: { argent: 9 }, p3: { argent: 2 } }))), ['p1', 'p2']);
  const aucun = jeu.resultat(partie(2, remplir(jeu, { p1: { argent: 1 }, p2: { argent: 2 } })));
  assert.deepEqual(aucun.vainqueurs, []);
  assert.deepEqual(aucun.rangs, { p1: 1, p2: 1 });
});

test('portefeuille : une valeur commune exigée manque même si personne ne détient le titre', () => {
  const jeu = essai({ cours: { nom: 'Menace', max: 25, exige: true, manque: 'la menace' }, titres: [{ id: 'menace', court: 'Menace', nom: 'Menace' }], sortes: [] });
  let d = remplir(jeu, { p1: { argent: 3 }, p2: { argent: 4 } });
  assert.deepEqual(jeu.sansCours(partie(2, d)).map((t) => t.id), ['menace']);
  assert.equal(jeu.blocage(partie(2, d)), 'Il manque la menace : Menace.');
  d = jeu.fixerCours(d, 'menace', 12);
  assert.equal(jeu.blocage(partie(2, d)), null);
  assert.deepEqual(jeu.totaux(partie(2, d)), { p1: 3, p2: 4 }, 'sans sorte de parts, un titre ne rapporte rien');
});

test('portefeuille : un contrôle propre au jeu peut retenir la fin de partie', () => {
  const jeu = essai({ cours: { fixe: 1 }, controle: (p, j) => (j.nombre(p.detail, 'p1', 'argent') === 13 ? 'Treize porte malheur.' : null) });
  assert.equal(jeu.blocage(partie(2, remplir(jeu, { p1: { argent: 13 }, p2: { argent: 4 } }))), 'Treize porte malheur.');
  assert.equal(jeu.blocage(partie(2, remplir(jeu, { p1: { argent: 12 }, p2: { argent: 4 } }))), null);
});
