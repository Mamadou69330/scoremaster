// Étape 8, finition choisie par Yanis le 13 décembre 2026 : un marqueur unique à bascule pour Twilight Struggle
// (un seul marqueur de points de victoire entre les deux camps) et Rajas of the Ganges (pour chaque joueur, l'écart
// entre ses deux marqueurs, de « pas encore croisés » à « croisés »). Cas tirés des règles vérifiées (voir le journal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { twilightStruggle, VP_MAX, autreCamp } from '../js/jeux/twilight-struggle.js';
import { rajasOfTheGanges } from '../js/jeux/rajas-of-the-ganges.js';
import { moduleDuJeu, moduleDe, refusTablee, rappelDuJeu } from '../js/jeux/index.js';

const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), sens: 'haut', detail });
const ts = twilightStruggle;
const rj = rajasOfTheGanges;

// --- Twilight Struggle ---

test('Twilight Struggle : le marqueur part de 0, le premier joueur tient les USA, le second l’URSS', () => {
  const d = ts.depart();
  assert.equal(ts.position(d), 0);
  assert.deepEqual(ts.camps(partie(2, d)), { usa: 'p1', urss: 'p2' });
  assert.equal(ts.campDe(partie(2, d), 'p2'), 'urss');
  assert.equal(autreCamp('usa'), 'urss');
  assert.equal(autreCamp('urss'), 'usa');
});

test('Twilight Struggle : chaque coup pousse le marqueur vers le camp qui marque', () => {
  let d = ts.depart();
  d = ts.ajouter(d, 'urss', 3);
  assert.equal(ts.position(d), -3, 'négatif : le marqueur penche vers l’URSS');
  d = ts.ajouter(d, 'usa', 5);
  assert.equal(ts.position(d), 2);
  assert.deepEqual(d.coups, [{ c: 'urss', n: 3 }, { c: 'usa', n: 5 }]);
  assert.equal(ts.ajouter(d, 'usa', 0), null, 'pas de coup nul');
  assert.equal(ts.ajouter(d, 'usa', -2), null, 'pas de coup négatif : on donne les points à l’autre camp');
  assert.equal(ts.ajouter(d, 'usa', 2.5), null);
  assert.equal(ts.ajouter(d, 'chine', 2), null);
  assert.equal(ts.ajouter(d, 'usa', 41), null, `${2 * VP_MAX} points au plus d’un coup`);
});

test('Twilight Struggle : à 20 points la partie est finie, le marqueur ne va pas plus loin', () => {
  let d = ts.ajouter(ts.depart(), 'usa', 15);
  assert.equal(ts.finie(d), false);
  d = ts.ajouter(d, 'usa', 9);
  assert.equal(ts.position(d), VP_MAX, 'le marqueur s’arrête à 20');
  assert.equal(ts.finie(d), true);
  assert.equal(ts.ajouter(d, 'urss', 4), null, 'plus aucun coup après 20');
  d = ts.annuler(d);
  assert.equal(ts.position(d), 15, 'annuler retire le dernier coup');
  assert.equal(ts.annuler(ts.depart()), null, 'rien à annuler au départ');
  assert.equal(ts.finie(ts.ajouter(ts.depart(), 'urss', 20)), true, 'vers l’URSS aussi');
});

test('Twilight Struggle : échanger les camps garde le marqueur et change les noms', () => {
  const d = ts.ajouter(ts.depart(), 'urss', 4);
  const e = ts.echanger(d, partie(2, d));
  assert.deepEqual(ts.camps(partie(2, e)), { usa: 'p2', urss: 'p1' });
  assert.equal(ts.position(e), -4);
  assert.deepEqual(ts.camps(partie(2, ts.echanger(e, partie(2, e)))), { usa: 'p1', urss: 'p2' });
  // des camps enregistrés qui ne correspondent pas à la tablée sont ignorés
  assert.deepEqual(ts.camps(partie(2, { coups: [], camps: { usa: 'x', urss: 'p2' } })), { usa: 'p1', urss: 'p2' });
});

test('Twilight Struggle : au décompte final, le camp vers qui penche le marqueur gagne ; à 0, partie nulle', () => {
  let d = { ...ts.ajouter(ts.ajouter(ts.depart(), 'urss', 7), 'usa', 3), fin: { type: 'marqueur' } };
  let r = ts.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: -4, p2: 4 }, 'chacun garde la position du marqueur vue de son camp');
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p1: 2 });
  assert.deepEqual(ts.issue(partie(2, d)), { gagnants: ['urss'], raison: 'marqueur' });
  d = { ...ts.ajouter(d, 'usa', 4) };
  r = ts.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: 0, p2: 0 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2'], 'partie nulle : la place est partagée');
  assert.deepEqual(ts.issue(partie(2, d)).gagnants, ['usa', 'urss']);
  // sans fin indiquée, le marqueur décide
  assert.deepEqual(ts.resultat(partie(2, ts.ajouter(ts.depart(), 'usa', 2))).vainqueurs, ['p1']);
});

test('Twilight Struggle : l’Europe contrôlée et le DEFCON 1 l’emportent sur le marqueur ; 20 points avant tout', () => {
  const base = ts.ajouter(ts.depart(), 'usa', 5); // les USA mènent de 5
  let p = partie(2, { ...base, fin: { type: 'europe', camp: 'urss' } });
  assert.deepEqual(ts.issue(p), { gagnants: ['urss'], raison: 'europe' });
  assert.deepEqual(ts.resultat(p).vainqueurs, ['p2']);
  assert.deepEqual(ts.resultat(p).scores, { p1: 5, p2: -5 }, 'les scores restent ceux du marqueur');
  p = partie(2, { ...base, fin: { type: 'defcon', camp: 'usa' } });
  assert.deepEqual(ts.issue(p), { gagnants: ['urss'], raison: 'defcon' }, 'qui fait tomber le DEFCON à 1 perd');
  assert.deepEqual(ts.resultat(p).rangs, { p2: 1, p1: 2 });
  p = partie(2, { ...ts.ajouter(base, 'usa', 15), fin: { type: 'defcon', camp: 'usa' } });
  assert.deepEqual(ts.issue(p), { gagnants: ['usa'], raison: 'piste' }, 'à 20, la partie était déjà finie');
  // une fin mal formée laisse décider le marqueur
  assert.deepEqual(ts.issue(partie(2, { ...base, fin: { type: 'europe', camp: 'chine' } })), { gagnants: ['usa'], raison: 'marqueur' });
});

test('Twilight Struggle : le jeu a son écran, se joue à deux, et une partie jouée à la piste de score le reste', () => {
  assert.equal(moduleDuJeu({ id: 'twilight-struggle', gabarit: 'piste' }), ts);
  assert.equal(moduleDe({ module: 'piste' }).id, 'piste');
  assert.equal(moduleDe({ module: 'twilight-struggle' }), ts);
  const jeu = { id: 'twilight-struggle', nom: 'Twilight Struggle' };
  assert.equal(refusTablee(jeu, table(2)), null);
  assert.equal(refusTablee(jeu, table(3)), 'Twilight Struggle se joue à 2 joueurs.');
  const { verifie, lignes } = rappelDuJeu(jeu);
  assert.equal(verifie, true);
  assert.ok(lignes.some((l) => /DEFCON/.test(l)) && lignes.some((l) => /20/.test(l)));
});

// --- Rajas of the Ganges ---

test('Rajas of the Ganges : chacun dit si ses marqueurs se sont croisés, puis leur écart', () => {
  let d = rj.depart();
  assert.deepEqual(rj.saisie(d, 'p1'), { croise: null, ecart: null });
  d = rj.ecrire(rj.croiser(d, 'p1', true), 'p1', 4);
  d = rj.ecrire(rj.croiser(d, 'p2', false), 'p2', 3);
  assert.equal(rj.valeur(d, 'p1'), 4);
  assert.equal(rj.valeur(d, 'p2'), -3, 'pas encore croisés : l’écart compte en négatif');
  assert.equal(rj.valeur(d, 'p3'), null);
  assert.equal(rj.valeur(rj.croiser(d, 'p2', true), 'p2'), 3, 'changer d’avis garde l’écart');
  assert.equal(rj.valeur(rj.ecrire(d, 'p1', null), 'p1'), null, 'un écart effacé');
  assert.equal(rj.ecrire(d, 'p1', -2), null, 'l’écart se compte sans signe');
  assert.equal(rj.ecrire(d, 'p1', 1.5), null);
});

test('Rajas of the Ganges : marqueurs rejoints = croisés ; pas encore croisés = au moins 1 d’écart', () => {
  const nom = (id) => ({ p1: 'Ana', p2: 'Bob', p3: 'Cléo' })[id];
  let d = rj.ecrire(rj.croiser(rj.depart(), 'p1', true), 'p1', 0);
  assert.equal(rj.valeur(d, 'p1'), 0);
  assert.equal(rj.blocage(partie(2, d), nom), 'Il manque l’écart de Bob.');
  d = rj.croiser(d, 'p2', false);
  assert.equal(rj.blocage(partie(2, d), nom), 'Il manque l’écart de Bob.', 'croisés ou non, il faut l’écart');
  d = rj.ecrire(d, 'p2', 0);
  assert.equal(rj.valeur(d, 'p2'), null);
  assert.equal(rj.blocage(partie(2, d), nom), 'Marqueurs de Bob pas encore croisés : l’écart est d’au moins 1.');
  d = rj.ecrire(d, 'p2', 2);
  assert.equal(rj.blocage(partie(2, d), nom), null);
  assert.equal(rj.blocage(partie(3, d), nom), 'Il manque l’écart de Cléo.');
  assert.match(rj.blocage(partie(3, d)), /^Il manque l’écart de /, 'sans les noms, le message reste écrit');
});

test('Rajas of the Ganges : le plus grand écart parmi ceux qui ont croisé gagne ; les autres suivent, du plus proche au plus loin', () => {
  let d = rj.depart();
  for (const [id, croise, ecart] of [['p1', true, 2], ['p2', false, 5], ['p3', true, 4], ['p4', false, 1]]) d = rj.ecrire(rj.croiser(d, id, croise), id, ecart);
  const p = partie(4, d);
  assert.equal(rj.finie(p), true);
  const r = rj.resultat(p);
  assert.deepEqual(r.scores, { p1: 2, p2: -5, p3: 4, p4: -1 });
  assert.deepEqual(r.vainqueurs, ['p3']);
  assert.deepEqual(r.rangs, { p3: 1, p1: 2, p4: 3, p2: 4 });
});

test('Rajas of the Ganges : un seul joueur a croisé, il gagne même avec un petit écart', () => {
  let d = rj.depart();
  for (const [id, croise, ecart] of [['p1', false, 1], ['p2', true, 0]]) d = rj.ecrire(rj.croiser(d, id, croise), id, ecart);
  assert.deepEqual(rj.resultat(partie(2, d)).vainqueurs, ['p2']);
});

test('Rajas of the Ganges : à écart égal, le premier à avoir croisé gagne ; l’app le demande', () => {
  let d = rj.depart();
  for (const [id, croise, ecart] of [['p1', true, 3], ['p2', true, 3], ['p3', false, 2]]) d = rj.ecrire(rj.croiser(d, id, croise), id, ecart);
  let p = partie(3, d);
  assert.deepEqual(rj.aDepartager(p), ['p1', 'p2']);
  assert.deepEqual(rj.resultat(p).vainqueurs, ['p1', 'p2'], 'sans réponse, la place est partagée');
  p = partie(3, { ...d, premier: 'p2' });
  assert.deepEqual(rj.resultat(p).vainqueurs, ['p2']);
  assert.deepEqual(rj.resultat(p).rangs, { p2: 1, p1: 2, p3: 3 });
  assert.deepEqual(rj.resultat(partie(3, { ...d, premier: 'p3' })).vainqueurs, ['p1', 'p2'], 'un premier hors de l’égalité ne compte pas');
  // égalité entre joueurs qui n'ont pas croisé : rien à demander
  let e = rj.depart();
  for (const [id, croise, ecart] of [['p1', false, 2], ['p2', false, 2]]) e = rj.ecrire(rj.croiser(e, id, croise), id, ecart);
  assert.deepEqual(rj.aDepartager(partie(2, e)), []);
  assert.equal(rj.finie(partie(2, e)), false, 'personne n’a croisé : la partie n’est pas finie');
  assert.deepEqual(rj.resultat(partie(2, e)).vainqueurs, ['p1', 'p2']);
});

test('Rajas of the Ganges : le jeu a son écran et se joue de 2 à 4', () => {
  assert.equal(moduleDuJeu({ id: 'rajas-of-the-ganges' }), rj);
  assert.equal(moduleDe({ module: 'total' }).id, 'total', 'une partie saisie au total simple le reste');
  const jeu = { id: 'rajas-of-the-ganges', nom: 'Rajas of the Ganges' };
  assert.equal(refusTablee(jeu, table(4)), null);
  assert.equal(refusTablee(jeu, table(5)), 'Rajas of the Ganges se joue de 2 à 4 joueurs.');
  assert.ok(rappelDuJeu(jeu).lignes.some((l) => /premier/.test(l)));
});
