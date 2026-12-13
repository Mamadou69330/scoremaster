// Tests des tirages des outils de table (js/socle/hasard.js) : équité, équipes équilibrées, ordre de table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { entierAuHasard, melanger, premierJoueur, formerEquipes, lancerDes, pileOuFace, ordreDeTable, tableDesEquipes, MAX_DES } from '../js/socle/hasard.js';

// Source d'octets écrite à l'avance, pour des tirages reproductibles.
const octets = (...liste) => { let i = 0; return () => liste[i++ % liste.length]; };
// Entier « au hasard » écrit à l'avance.
const entiers = (...liste) => { let i = 0; return () => liste[i++ % liste.length]; };

test('un entier au hasard rejette les octets qui fausseraient le tirage', () => {
  // Pour 6 issues, seuls les octets de 0 à 251 servent (252 = 6 × 42) : 255 et 253 sont rejetés.
  assert.equal(entierAuHasard(6, octets(255, 253, 7)), 1);
  assert.equal(entierAuHasard(6, octets(251)), 5);
  assert.equal(entierAuHasard(2, octets(254)), 0);
  assert.equal(entierAuHasard(1, octets(200)), 0);
});

test('chaque issue a exactement la même chance, quel que soit le nombre d’issues', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 12]) {
    const compte = new Array(n).fill(0);
    for (let o = 0; o < 256; o++) {
      let servi = false;
      const source = () => { if (servi) return 0; servi = true; return o; };
      const valeur = entierAuHasard(n, source);
      if (o < 256 - (256 % n)) compte[valeur] += 1; // les octets rejetés ne comptent pas
    }
    assert.equal(new Set(compte).size, 1, `issues inégales pour ${n} : ${compte}`);
    assert.equal(compte[0], Math.floor(256 / n));
  }
});

test('un nombre d’issues hors limites est refusé', () => {
  assert.throws(() => entierAuHasard(0));
  assert.throws(() => entierAuHasard(257));
  assert.throws(() => entierAuHasard(2.5));
});

test('avec le vrai hasard, un dé tombe à peu près autant sur chaque face', () => {
  const compte = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60000; i++) compte[entierAuHasard(6)] += 1;
  for (const c of compte) assert.ok(c > 9400 && c < 10600, `répartition suspecte : ${compte}`);
});

test('mélanger garde tous les éléments et ne touche pas à la liste d’origine', () => {
  const liste = ['a', 'b', 'c', 'd', 'e'];
  const melange = melanger(liste);
  assert.deepEqual([...melange].sort(), liste);
  assert.deepEqual(liste, ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(melanger([]), []);
});

test('mélanger suit le tirage qu’on lui donne', () => {
  // Fisher-Yates en partant de la fin : i = 2 échange avec 0, puis i = 1 échange avec 1.
  assert.deepEqual(melanger(['a', 'b', 'c'], entiers(0, 1)), ['c', 'b', 'a']);
});

test('le premier joueur est l’un des participants', () => {
  assert.equal(premierJoueur(['a', 'b', 'c'], entiers(2)), 'c');
  assert.equal(premierJoueur(['a'], entiers(0)), 'a');
  assert.equal(premierJoueur([]), null);
  for (let i = 0; i < 50; i++) assert.ok(['a', 'b', 'c'].includes(premierJoueur(['a', 'b', 'c'])));
});

test('les équipes sont équilibrées : jamais plus d’un joueur d’écart', () => {
  for (let joueurs = 2; joueurs <= 12; joueurs++) {
    const ids = Array.from({ length: joueurs }, (_, i) => `j${i}`);
    for (let nb = 2; nb <= Math.min(4, joueurs); nb++) {
      const equipes = formerEquipes(ids, nb);
      assert.equal(equipes.length, nb);
      const tailles = equipes.map((e) => e.length);
      assert.ok(Math.max(...tailles) - Math.min(...tailles) <= 1, `${joueurs} joueurs, ${nb} équipes : ${tailles}`);
      assert.deepEqual(equipes.flat().sort(), [...ids].sort());
    }
  }
});

test('pas plus d’équipes que de joueurs, et au moins une', () => {
  assert.equal(formerEquipes(['a', 'b'], 4).length, 2);
  assert.equal(formerEquipes(['a', 'b', 'c'], 0).length, 1);
  assert.deepEqual(formerEquipes([], 2), []);
});

test('les équipes suivent le mélange : distribution à tour de rôle', () => {
  const sansMelange = () => 0; // avec ce tirage, Fisher-Yates fait tourner la liste : b, c, d, e, a
  assert.deepEqual(formerEquipes(['a', 'b', 'c', 'd', 'e'], 2, sansMelange), [['b', 'd', 'a'], ['c', 'e']]);
});

test('les dés donnent des faces de 1 à 6, six dés au plus', () => {
  assert.equal(MAX_DES, 6);
  assert.deepEqual(lancerDes(3, entiers(0, 5, 2)), [1, 6, 3]);
  assert.equal(lancerDes(9).length, 6);
  assert.equal(lancerDes(0).length, 1);
  for (const face of lancerDes(6)) assert.ok(face >= 1 && face <= 6);
});

test('pile ou face rend l’un ou l’autre', () => {
  assert.equal(pileOuFace(entiers(0)), 'pile');
  assert.equal(pileOuFace(entiers(1)), 'face');
  const vus = new Set();
  for (let i = 0; i < 200; i++) vus.add(pileOuFace());
  assert.deepEqual([...vus].sort(), ['face', 'pile']);
});

test('l’ordre de table commence par le joueur tiré et garde la suite', () => {
  assert.deepEqual(ordreDeTable(['a', 'b', 'c', 'd'], 'c'), ['c', 'd', 'a', 'b']);
  assert.deepEqual(ordreDeTable(['a', 'b'], 'a'), ['a', 'b']);
  assert.deepEqual(ordreDeTable(['a', 'b'], 'x'), ['a', 'b']);
});

test('à table, les équipes alternent leurs joueurs', () => {
  assert.deepEqual(tableDesEquipes([['a', 'b', 'c'], ['d', 'e']]), ['a', 'd', 'b', 'e', 'c']);
  assert.deepEqual(tableDesEquipes([['a'], ['b'], ['c']]), ['a', 'b', 'c']);
  assert.deepEqual(tableDesEquipes([]), []);
});

test('dernier résultat des outils : ce qui est relu du téléphone est contrôlé avant de servir', async () => {
  const { dernierValide } = await import('../js/socle/hasard.js');
  const vide = { des: null, piece: null, tirage: null };
  for (const brut of [undefined, null, 'x', 3, [], {}]) assert.deepEqual(dernierValide(brut), vide);
  assert.deepEqual(dernierValide({ des: [1, 6, 3], piece: 'pile', tirage: { mode: 'premier', premier: 'b', ordre: ['b', 'c', 'a'] } }),
    { des: [1, 6, 3], piece: 'pile', tirage: { mode: 'premier', premier: 'b', ordre: ['b', 'c', 'a'] } });
  assert.deepEqual(dernierValide({ tirage: { mode: 'equipes', equipes: [['a', 'b'], ['c']] }, piece: 'face' }), { des: null, piece: 'face', tirage: { mode: 'equipes', equipes: [['a', 'b'], ['c']] } });
  assert.deepEqual(dernierValide({ des: [0, 7], piece: 'tranche', tirage: { mode: 'premier', premier: 'z', ordre: ['a', 'b'] } }), vide, 'dés hors de 1 à 6, côté inconnu, premier joueur absent de la table');
  assert.deepEqual(dernierValide({ des: [1, 2, 3, 4, 5, 6, 1], tirage: { mode: 'equipes', equipes: [['a'], 'b'] } }), vide, 'plus de six dés, équipe mal formée');
  assert.deepEqual(dernierValide({ des: [2.5], tirage: { mode: 'autre' } }), vide);
});
