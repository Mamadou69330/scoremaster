// Étape 12, famille 3 : les feuilles à cocher de l'extension, dans la lignée de Qwixx et de Très Futé !.
// Qwinto : la feuille et les deux exemples chiffrés viennent de la règle lue le 28 décembre 2026 (texte sur rulespal.com,
// dessins de la feuille sur ultraboardgames.com : l'exemple de Tim pour les règles d'inscription, celui de Sarah pour le décompte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qwinto, RANGEES_QWINTO, COLONNES_BONUS, NB_COLONNES, RATES_MAX, SOMME_MAX } from '../js/jeux/qwinto.js';
import { moduleDuJeu, rappelDuJeu, refusTablee, optionsDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });

// Inscrit une feuille entière : { orange: { colonne: nombre }, jaune: { … }, violet: { … } }, dans l'ordre donné.
function remplir(detail, id, feuille) {
  let d = detail;
  for (const [rangee, nombres] of Object.entries(feuille)) {
    for (const [colonne, n] of Object.entries(nombres)) {
      const suite = qwinto.inscrire(d, id, rangee, Number(colonne), n);
      assert.ok(suite, `${rangee}, colonne ${colonne} : ${n}`);
      d = suite;
    }
  }
  return d;
}
const TIM = { orange: { 3: 3, 8: 10, 9: 12, 12: 16 }, jaune: { 3: 2, 5: 7, 9: 15 }, violet: { 2: 3, 3: 6, 6: 7, 8: 9, 9: 11 } };
const SARAH = {
  jaune: { 11: 16, 2: 2, 6: 10, 3: 3, 9: 12, 4: 7, 8: 11, 5: 8, 10: 15 }, // dans le désordre : l'ordre d'inscription est libre
  orange: { 4: 5, 8: 10, 9: 13, 11: 17 },
  violet: { 1: 2, 2: 4, 4: 6, 6: 7, 8: 9, 9: 11 },
};

test('Qwinto : trois rangées de neuf cases décalées, une case manquante par rangée, cinq colonnes de trois cases', () => {
  assert.equal(NB_COLONNES, 12);
  assert.deepEqual(RANGEES_QWINTO.map((r) => r.id), ['orange', 'jaune', 'violet']);
  assert.deepEqual(RANGEES_QWINTO.map((r) => r.colonnes), [[3, 4, 5, 7, 8, 9, 10, 11, 12], [2, 3, 4, 5, 6, 8, 9, 10, 11], [1, 2, 3, 4, 6, 7, 8, 9, 10]]);
  // Les colonnes où les trois rangées ont une case, et la rangée qui porte le pentagone de chacune.
  const pleines = Array.from({ length: NB_COLONNES }, (_, i) => i + 1).filter((c) => RANGEES_QWINTO.every((r) => r.colonnes.includes(c)));
  assert.deepEqual(pleines, [3, 4, 8, 9, 10]);
  assert.deepEqual(COLONNES_BONUS, [{ colonne: 3, rangee: 'violet' }, { colonne: 4, rangee: 'orange' }, { colonne: 8, rangee: 'orange' }, { colonne: 9, rangee: 'jaune' }, { colonne: 10, rangee: 'violet' }]);
  assert.equal(qwinto.bonusDe('orange', 4), true);
  assert.equal(qwinto.bonusDe('jaune', 4), false);
  assert.equal(RATES_MAX, 4);
  assert.equal(SOMME_MAX, 18, 'trois dés');
});

test('Qwinto : l’exemple de Tim (règles d’inscription, bonus de 6 et de 15)', () => {
  const d = remplir(qwinto.depart(), 'p1', TIM);
  assert.equal(qwinto.nombre(d, 'p1', 'violet', 3), 6);
  assert.equal(qwinto.nombre(d, 'p1', 'violet', 4), null);
  assert.deepEqual(qwinto.permis(d, 'p1', 'jaune', 2), [1], 'à gauche du 2 jaune, seul le 1 entre');
  assert.deepEqual(qwinto.permis(d, 'p1', 'violet', 4), [], 'plus rien n’entre entre le 6 et le 7');
  assert.equal(qwinto.perdue(d, 'p1', 'violet', 4), true);
  assert.equal(qwinto.perdue(d, 'p1', 'jaune', 2), false);
  assert.deepEqual(qwinto.decompte(d, 'p1'), { orange: 4, jaune: 3, violet: 5, bonus: [6, 0, 0, 15, 0], primes: 21, rates: 0, total: 33 });
});

test('Qwinto : l’exemple de Sarah (4 + 16 + 6 + 5 + 10 + 12 - 10 = 43)', () => {
  let d = remplir(qwinto.depart(), 'p1', SARAH);
  d = qwinto.rater(d, 'p1', 2);
  assert.equal(qwinto.complete(d, 'p1', 'jaune'), true);
  assert.equal(qwinto.complete(d, 'p1', 'orange'), false);
  assert.deepEqual(qwinto.decompte(d, 'p1'), { orange: 4, jaune: 16, violet: 6, bonus: [0, 5, 10, 12, 0], primes: 27, rates: 10, total: 43 });
  assert.equal(qwinto.total(d, 'p1'), 43);
  assert.equal(qwinto.fin(partie(2, d)), null, 'une seule rangée pleine');
});

test('Qwinto : dans une rangée les nombres montent de gauche à droite, sans doublon', () => {
  let d = remplir(qwinto.depart(), 'p1', { orange: { 5: 8, 9: 12 } });
  assert.equal(qwinto.motif(d, 'p1', 'orange', 7, 8), 'rangee', 'pas deux fois le même nombre dans une rangée');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 7, 12), 'rangee');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 7, 13), 'rangee');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 3, 9), 'rangee');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 7, 9), null);
  assert.equal(qwinto.inscrire(d, 'p1', 'orange', 7, 7), null);
  assert.deepEqual(qwinto.permis(d, 'p1', 'orange', 7), [9, 10, 11]);
  assert.deepEqual(qwinto.permis(d, 'p1', 'orange', 8), [9, 10, 11], 'deux cases libres entre le 8 et le 12');
  assert.deepEqual(qwinto.permis(d, 'p1', 'orange', 12), [13, 14, 15, 16, 17, 18]);
  d = qwinto.inscrire(d, 'p1', 'orange', 7, 10);
  assert.deepEqual(qwinto.permis(d, 'p1', 'orange', 8), [11]);
});

test('Qwinto : pas deux fois le même nombre dans une colonne, de deux comme de trois cases', () => {
  const d = remplir(qwinto.depart(), 'p1', { orange: { 4: 6 }, jaune: { 2: 4 } });
  assert.equal(qwinto.motif(d, 'p1', 'jaune', 4, 6), 'colonne');
  assert.equal(qwinto.motif(d, 'p1', 'violet', 4, 6), 'colonne');
  assert.equal(qwinto.motif(d, 'p1', 'violet', 2, 4), 'colonne', 'colonne de deux cases');
  assert.equal(qwinto.motif(d, 'p1', 'violet', 3, 6), null, 'une autre colonne');
  assert.ok(!qwinto.permis(d, 'p1', 'violet', 4).includes(6));
  assert.equal(qwinto.permis(d, 'p1', 'violet', 4).length, 17);
});

test('Qwinto : une somme va de 1 à 18 ; la case manquante d’une rangée ne reçoit rien', () => {
  const d = qwinto.depart();
  assert.equal(qwinto.motif(d, 'p1', 'orange', 3, 0), 'nombre');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 3, 19), 'nombre');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 3, 2.5), 'nombre');
  assert.equal(qwinto.motif(d, 'p1', 'orange', 6, 9), 'case', 'la case manquante de la rangée orange');
  assert.equal(qwinto.motif(d, 'p1', 'jaune', 7, 9), 'case');
  assert.equal(qwinto.motif(d, 'p1', 'violet', 5, 9), 'case');
  assert.equal(qwinto.motif(d, 'p1', 'violet', 11, 9), 'case', 'la rangée violette s’arrête à la colonne 10');
  assert.equal(qwinto.motif(d, 'p1', 'rose', 3, 9), 'case');
  assert.equal(qwinto.inscrire(d, 'p1', 'orange', 6, 9), null);
  assert.deepEqual(qwinto.permis(d, 'p1', 'orange', 6), []);
  assert.equal(qwinto.permis(d, 'p1', 'orange', 3).length, 18);
});

test('Qwinto : un nombre se corrige ou s’efface ; les autres joueurs ne sont pas touchés', () => {
  let d = remplir(qwinto.depart(), 'p1', { violet: { 1: 4, 3: 9 } });
  d = remplir(d, 'p2', { violet: { 1: 4 } });
  assert.deepEqual(qwinto.permis(d, 'p1', 'violet', 1), [1, 2, 3, 4, 5, 6, 7, 8], 'une case remplie accepte un autre nombre, le sien compris');
  d = qwinto.inscrire(d, 'p1', 'violet', 1, 2);
  assert.equal(qwinto.nombre(d, 'p1', 'violet', 1), 2);
  assert.equal(qwinto.nombre(d, 'p2', 'violet', 1), 4);
  assert.equal(qwinto.effacer(d, 'p1', 'violet', 2), null, 'case vide');
  d = qwinto.effacer(d, 'p1', 'violet', 3);
  assert.equal(qwinto.nombre(d, 'p1', 'violet', 3), null);
  assert.equal(qwinto.decompte(d, 'p1').violet, 1);
  // Une feuille abîmée (nombre hors bornes, colonne sans case) se lit sans erreur.
  const abime = { feuilles: { p1: { orange: { 3: 40, 6: 5, 4: 'x', 7: 9 }, jaune: null, rates: 'beaucoup' } } };
  assert.deepEqual(qwinto.decompte(abime, 'p1'), { orange: 1, jaune: 0, violet: 0, bonus: [0, 0, 0, 0, 0], primes: 0, rates: 0, total: 1 });
});

test('Qwinto : un lancer raté coûte 5 points, quatre au plus', () => {
  let d = qwinto.rater(qwinto.depart(), 'p1', 3);
  assert.equal(qwinto.rates(d, 'p1'), 3);
  assert.equal(qwinto.total(d, 'p1'), -15);
  assert.equal(qwinto.fin(partie(2, d)), null);
  d = qwinto.rater(d, 'p1', 9);
  assert.equal(qwinto.rates(d, 'p1'), 4);
  assert.equal(qwinto.fin(partie(2, d)), 'rates');
  assert.equal(qwinto.rates(qwinto.rater(d, 'p1', -2), 'p1'), 0);
});

test('Qwinto : la partie finit quand un joueur a deux rangées pleines ; une rangée pleine vaut son nombre de droite', () => {
  const pleine = (colonnes, depart) => Object.fromEntries(colonnes.map((c, i) => [c, depart + i]));
  let d = remplir(qwinto.depart(), 'p2', { orange: pleine(RANGEES_QWINTO[0].colonnes, 5) });
  assert.equal(qwinto.decompte(d, 'p2').orange, 13);
  assert.equal(qwinto.fin(partie(3, d)), null);
  // Deux rangées pleines chez deux joueurs différents ne finissent pas la partie.
  d = remplir(d, 'p1', { jaune: pleine(RANGEES_QWINTO[1].colonnes, 1) });
  assert.equal(qwinto.fin(partie(3, d)), null);
  d = remplir(d, 'p2', { violet: pleine(RANGEES_QWINTO[2].colonnes, 10) });
  assert.equal(qwinto.fin(partie(3, d)), 'rangees');
  // p2 : orange 13, violet 18, colonnes 3 (violet 12), 4 et 8 incomplètes faute de jaune.
  assert.deepEqual(qwinto.decompte(d, 'p2'), { orange: 13, jaune: 0, violet: 18, bonus: [0, 0, 0, 0, 0], primes: 0, rates: 0, total: 31 });
});

test('Qwinto : le plus grand total gagne, la victoire se partage à égalité', () => {
  let d = remplir(qwinto.depart(), 'p1', { orange: { 3: 1, 4: 2 } });
  d = remplir(d, 'p2', { violet: { 9: 17, 10: 18 } });
  d = remplir(d, 'p3', { jaune: { 2: 5 } });
  const r = qwinto.resultat(partie(3, d));
  assert.deepEqual(r.scores, { p1: 2, p2: 2, p3: 1 });
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 3 });
  assert.deepEqual(r.vainqueurs, ['p1', 'p2']);
  assert.equal(qwinto.blocage(), null);
});

test('Qwinto : la fiche du catalogue passe à l’écran fait à la main', () => {
  const jeu = fiche('qwinto');
  assert.equal(moduleDuJeu(jeu), qwinto);
  assert.equal(jeu.gabarit, undefined, 'la fiche ne garde pas de gabarit');
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined, 'le rappel est porté par le module');
  assert.ok(jeu.theme?.fond, 'la fiche garde son thème');
  assert.deepEqual(qwinto.joueurs, [2, 6]);
  assert.deepEqual(optionsDuJeu(jeu), []);
  assert.equal(refusTablee(jeu, table(2)), null);
  assert.equal(refusTablee(jeu, table(6)), null);
  assert.equal(refusTablee(jeu, table(1)), 'Qwinto se joue de 2 à 6 joueurs.');
  assert.equal(refusTablee(jeu, table(7)), 'Qwinto se joue de 2 à 6 joueurs.');
  const rappel = rappelDuJeu(jeu);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 4);
  for (const l of rappel.lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, 'pas de tiret long');
});

test('Qwinto : les couleurs fixes de la feuille restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_QWINTO } = await import('../js/jeux/themes.js');
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  assert.ok(contraste(COULEURS_QWINTO.encre, COULEURS_QWINTO.case) >= 7, 'le nombre sur sa case');
  assert.ok(contraste(COULEURS_QWINTO.encre, COULEURS_QWINTO.papier) >= 7, 'l’encre sur le papier');
  for (const [rangee, [bandeau, sur]] of Object.entries(COULEURS_QWINTO.rangees)) {
    assert.ok(contraste(sur, bandeau) >= 4.5, `${rangee} : points de la rangée`);
    assert.ok(contraste(COULEURS_QWINTO.case, bandeau) >= 1.5, `${rangee} : la case se détache du bandeau`);
    assert.ok(css.includes(bandeau), `${rangee} : même couleur dans css/jeux.css`);
  }
  for (const c of [COULEURS_QWINTO.encre, COULEURS_QWINTO.case, COULEURS_QWINTO.papier]) assert.ok(css.includes(c), `${c} dans css/jeux.css`);
});
