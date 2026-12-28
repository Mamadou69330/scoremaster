// Étape 12, famille 3 : les feuilles à cocher de l'extension, dans la lignée de Qwixx et de Très Futé !.
// Encore! : la feuille (couleurs, étoiles, points des colonnes, jokers) est relue sur le dessin de la règle de l'éditeur
// (Schmidt Spiele), le 28 décembre 2026 ; les règles viennent de son texte.
// Qwinto : la feuille et les deux exemples chiffrés viennent de la règle lue le 28 décembre 2026 (texte sur rulespal.com,
// dessins de la feuille sur ultraboardgames.com : l'exemple de Tim pour les règles d'inscription, celui de Sarah pour le décompte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qwinto, RANGEES_QWINTO, COLONNES_BONUS, NB_COLONNES, RATES_MAX, SOMME_MAX } from '../js/jeux/qwinto.js';
import { encore, GRILLE_ENCORE, ETOILES_ENCORE, POINTS_COLONNES, BONUS_COULEUR, COULEURS_ENCORE, LETTRES_ENCORE, JOKERS, LANCERS_SOLO, caseDe } from '../js/jeux/encore.js';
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

// --- Encore! ---

// Coche une suite de cases écrites « H1 », « G1 »… (colonne puis rang, de 1 en haut à 7 en bas).
function cocherTout(detail, id, cases) {
  let d = detail;
  for (const c of cases) {
    const suite = encore.cocher(d, id, caseDe(c));
    assert.ok(suite, `${id} : ${c}`);
    d = suite.detail;
  }
  return d;
}
const colonne = (lettre) => [1, 2, 3, 4, 5, 6, 7].map((r) => `${lettre}${r}`);

test('Encore! : la feuille compte 21 cases par couleur, une étoile par colonne et trois par couleur', () => {
  assert.equal(GRILLE_ENCORE.length, 7);
  assert.ok(GRILLE_ENCORE.every((rang) => rang.length === 15));
  assert.deepEqual(LETTRES_ENCORE, 'ABCDEFGHIJKLMNO'.split(''));
  const toutes = GRILLE_ENCORE.join('');
  for (const c of COULEURS_ENCORE) assert.equal([...toutes].filter((x) => x === c.id).length, 21, c.nom);
  assert.deepEqual(COULEURS_ENCORE.map((c) => c.id), ['v', 'j', 'b', 'r', 'o']);
  assert.equal(ETOILES_ENCORE.length, 15);
  const parCouleur = {};
  ETOILES_ENCORE.forEach((rang, col) => { const c = GRILLE_ENCORE[rang][col]; parCouleur[c] = (parCouleur[c] ?? 0) + 1; });
  assert.deepEqual(parCouleur, { v: 3, j: 3, b: 3, r: 3, o: 3 });
  // Quelques cases relues une à une sur la feuille.
  assert.equal(GRILLE_ENCORE[0], 'vvvjjjjvbbbojjj');
  assert.equal(GRILLE_ENCORE.map((r) => r[7]).join(''), 'vorbbjj', 'la colonne H, de haut en bas');
  assert.equal(encore.etoile(caseDe('H1')), true);
  assert.equal(encore.etoile(caseDe('M7')), true);
  assert.equal(encore.etoile(caseDe('H2')), false);
  assert.deepEqual(POINTS_COLONNES.map((p) => p[0]), [5, 3, 3, 3, 2, 2, 2, 1, 2, 2, 2, 3, 3, 3, 5]);
  assert.deepEqual(POINTS_COLONNES.map((p) => p[1]), [3, 2, 2, 2, 1, 1, 1, 0, 1, 1, 1, 2, 2, 2, 3]);
  assert.deepEqual(BONUS_COULEUR, [5, 3]);
  assert.equal(JOKERS, 8);
  assert.equal(LANCERS_SOLO, 30);
});

test('Encore! : au départ, huit jokers et quinze étoiles à cocher : 8 - 30 = -22', () => {
  assert.deepEqual(encore.decompte(encore.depart(), 'p1'), { colonnes: 0, couleurs: 0, jokers: 8, etoiles: 15, perdu: 30, total: -22 });
});

test('Encore! : une croix part de la colonne H ou touche une case déjà cochée', () => {
  let d = encore.depart();
  assert.equal(encore.etat(d, 'p1', caseDe('G1')), 'loin');
  assert.equal(encore.cocher(d, 'p1', caseDe('G1')), null);
  assert.equal(encore.etat(d, 'p1', caseDe('H4')), 'libre');
  d = cocherTout(d, 'p1', ['H4', 'G4']);
  assert.equal(encore.etat(d, 'p1', caseDe('G4')), 'cochee');
  assert.equal(encore.etat(d, 'p1', caseDe('F4')), 'libre', 'voisine de G4');
  assert.equal(encore.etat(d, 'p1', caseDe('F3')), 'loin', 'en diagonale : pas voisine');
  assert.equal(encore.cocher(d, 'p1', caseDe('G4')), null, 'déjà cochée');
  assert.equal(encore.etat(d, 'p2', caseDe('G4')), 'loin', 'chacun sa feuille');
  assert.equal(encore.cocher(d, 'p1', 105), null);
  // Une croix se retire librement (correction).
  d = encore.decocher(d, 'p1', caseDe('H4'));
  assert.equal(encore.etat(d, 'p1', caseDe('H4')), 'libre');
  assert.equal(encore.decocher(d, 'p1', caseDe('H4')), null);
});

test('Encore! : le premier à finir une colonne prend le nombre du haut, les suivants celui du bas', () => {
  let d = cocherTout(encore.depart(), 'p1', colonne('H').slice(0, 6));
  assert.equal(encore.decompte(d, 'p1').colonnes, 0);
  const fin = encore.cocher(d, 'p1', caseDe('H7'));
  assert.deepEqual(fin.gains, [{ genre: 'colonne', cle: 'H', rang: 'haut', points: 1 }]);
  d = fin.detail;
  assert.equal(encore.prise(d, 'p1', 'colonne', 'H'), 'haut');
  assert.equal(encore.prisePar(d, 'colonne', 'H', 'p2'), true, 'pour p2, le nombre du haut est barré');
  assert.equal(encore.prisePar(d, 'colonne', 'H', 'p1'), false);
  // H1 est une étoile : il en reste 14. Colonnes 1, jokers 8, étoiles -28.
  assert.deepEqual(encore.decompte(d, 'p1'), { colonnes: 1, couleurs: 0, jokers: 8, etoiles: 14, perdu: 28, total: -19 });
  // p2 finit H plus tard (0 point), puis G le premier (2 points).
  d = cocherTout(d, 'p2', colonne('H'));
  assert.equal(encore.prise(d, 'p2', 'colonne', 'H'), 'bas');
  d = cocherTout(d, 'p2', colonne('G'));
  assert.equal(encore.prise(d, 'p2', 'colonne', 'G'), 'haut');
  assert.equal(encore.decompte(d, 'p2').colonnes, 0 + 2);
  // Au même lancer, tous prennent le nombre du haut : la prise se bascule à la main.
  d = encore.basculer(d, 'p2', 'colonne', 'H');
  assert.equal(encore.prise(d, 'p2', 'colonne', 'H'), 'haut');
  assert.equal(encore.decompte(d, 'p2').colonnes, 1 + 2);
  assert.equal(encore.basculer(d, 'p2', 'colonne', 'A'), null, 'colonne pas finie');
  // Retirer une croix d'une colonne finie rend sa prise.
  d = encore.decocher(d, 'p2', caseDe('G3'));
  assert.equal(encore.prise(d, 'p2', 'colonne', 'G'), null);
  assert.equal(encore.decompte(d, 'p2').colonnes, 1);
});

test('Encore! : une couleur finie vaut 5 au premier, 3 aux suivants ; la deuxième couleur d’un joueur finit la partie', () => {
  // Un joueur coche toute sa feuille, de proche en proche depuis la colonne H ; on note l'état de la partie à chaque couleur finie.
  function toutCocher(detail, id) {
    let d = detail;
    const fins = [];
    for (let reste = true; reste;) {
      reste = false;
      for (let i = 0; i < 105; i += 1) {
        if (encore.etat(d, id, i) !== 'libre') continue;
        const suite = encore.cocher(d, id, i);
        d = suite.detail;
        reste = true;
        for (const g of suite.gains) if (g.genre === 'couleur') fins.push([g.rang, g.points, encore.fin(partie(2, d))]);
      }
    }
    return { d, fins };
  }
  assert.equal(encore.reste(encore.depart(), 'p1', 'v'), 21);
  const un = toutCocher(encore.depart(), 'p1');
  assert.deepEqual(un.fins.map((f) => f[0]), ['haut', 'haut', 'haut', 'haut', 'haut']);
  assert.deepEqual(un.fins.map((f) => f[2]), [null, 'couleurs', 'couleurs', 'couleurs', 'couleurs'], 'la partie finit à la deuxième couleur');
  assert.equal(encore.reste(un.d, 'p1', 'v'), 0);
  // Tout coché le premier : 41 de colonnes, 25 de couleurs, 8 jokers, plus aucune étoile.
  assert.deepEqual(encore.decompte(un.d, 'p1'), { colonnes: 41, couleurs: 25, jokers: 8, etoiles: 0, perdu: 0, total: 74 });
  const deux = toutCocher(un.d, 'p2');
  assert.deepEqual(deux.fins.map((f) => [f[0], f[1]]), Array(5).fill(['bas', 3]));
  assert.deepEqual(encore.decompte(deux.d, 'p2'), { colonnes: 24, couleurs: 15, jokers: 8, etoiles: 0, perdu: 0, total: 47 });
  assert.equal(encore.prisePar(deux.d, 'couleur', 'j', 'p2'), true);
  assert.equal(encore.prise(deux.d, 'p2', 'couleur', 'j'), 'bas');
  assert.equal(encore.prise(encore.basculer(deux.d, 'p2', 'couleur', 'j'), 'p2', 'couleur', 'j'), 'haut');
});

test('Encore! : un joker utilisé ne rapporte plus son point ; à égalité, le plus de jokers restants l’emporte', () => {
  let d = encore.joker(encore.depart(), 'p1', 3);
  assert.equal(encore.decompte(d, 'p1').jokers, 5);
  assert.equal(encore.decompte(encore.joker(d, 'p1', 12), 'p1').jokers, 0);
  assert.equal(encore.decompte(encore.joker(d, 'p1', -1), 'p1').jokers, 8);
  // p1 : colonne H (1) et 3 jokers utilisés ; p2 : rien de coché mais 2 jokers utilisés, et une étoile de plus... on égalise à la main.
  d = cocherTout(d, 'p1', colonne('H'));
  assert.equal(encore.total(d, 'p1'), 1 + 5 - 28);
  d = cocherTout(d, 'p2', ['H1']);
  d = encore.joker(d, 'p2', 2);
  assert.equal(encore.total(d, 'p2'), 6 - 28);
  const r = encore.resultat(partie(2, d));
  assert.deepEqual(r.scores, { p1: -22, p2: -22 });
  assert.deepEqual(r.vainqueurs, ['p2'], '6 jokers restants contre 5');
  assert.deepEqual(r.rangs, { p1: 2, p2: 1 });
});

test('Encore! : en solo, trente lancers', () => {
  let d = encore.depart();
  assert.equal(encore.lancers(d), 0);
  for (let i = 0; i < 29; i += 1) d = encore.lancer(d, 1);
  assert.equal(encore.fin(partie(1, d)), null);
  d = encore.lancer(d, 1);
  assert.equal(encore.lancers(d), 30);
  assert.equal(encore.fin(partie(1, d)), 'lancers');
  assert.equal(encore.lancers(encore.lancer(d, 1)), 30);
  assert.equal(encore.lancers(encore.lancer(encore.depart(), -1)), 0);
  assert.equal(encore.fin(partie(2, d)), null, 'à plusieurs, pas de compte des lancers');
});

test('Encore! : la fiche du catalogue passe à l’écran fait à la main', () => {
  const jeu = fiche('encore');
  assert.equal(moduleDuJeu(jeu), encore);
  assert.equal(jeu.gabarit, undefined);
  assert.equal(jeu.lignes, undefined);
  assert.equal(jeu.source, undefined);
  assert.ok(jeu.theme?.fond);
  assert.deepEqual(encore.joueurs, [1, 6]);
  assert.equal(refusTablee(jeu, table(1)), null);
  assert.equal(refusTablee(jeu, table(7)), 'Encore! se joue de 1 à 6 joueurs.');
  const rappel = rappelDuJeu(jeu);
  assert.equal(rappel.verifie, true);
  assert.ok(rappel.lignes.length >= 4);
  for (const l of rappel.lignes) assert.doesNotMatch(l, /[\u2013\u2014]/, 'pas de tiret long');
});

test('Encore! : les couleurs fixes de la feuille restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { COULEURS_FEUILLE_ENCORE } = await import('../js/jeux/themes.js');
  const css = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  for (const c of COULEURS_ENCORE) {
    const teinte = COULEURS_FEUILLE_ENCORE.cases[c.id];
    assert.ok(contraste(COULEURS_FEUILLE_ENCORE.encre, teinte) >= 4.5, `${c.nom} : la croix sur la case`);
    assert.ok(contraste(teinte, COULEURS_FEUILLE_ENCORE.papier) >= 3, `${c.nom} : la case sur la feuille`);
    assert.ok(css.includes(teinte), `${c.nom} : même couleur dans css/jeux.css`);
  }
  assert.ok(contraste(COULEURS_FEUILLE_ENCORE.encre, '#FFFFFF') >= 7, 'les nombres des colonnes');
});
