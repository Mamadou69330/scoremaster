// Étape 10 de l'extension : l'écran calculé. Une ligne du bloc de score peut porter une recette (`calcul`) :
// on saisit ce qu'on compte sur la table, l'app applique le barème de la règle. Logique pure : js/gabarits/recette.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pointsLigne, pointsParLigne, controleCalcul, indiceCalcul } from '../js/gabarits/recette.js';
import { sommeLignes, controleFiche } from '../js/gabarits/regle.js';
import { categories } from '../js/gabarits/categories.js';

const IDS = ['p1', 'p2', 'p3'];

test('sans recette, la valeur saisie est le nombre de points, comme avant', () => {
  assert.equal(pointsLigne({ id: 'a', nom: 'A' }, { a: { p1: 12 } }, 'p1', IDS), 12);
  assert.equal(pointsLigne({ id: 'a', nom: 'A', moins: true }, { a: { p1: 4 } }, 'p1', IDS), -4);
  assert.equal(pointsLigne({ id: 'a', nom: 'A' }, {}, 'p1', IDS), undefined);
});

test('fois : nombre compté multiplié par sa valeur', () => {
  const l = { id: 'sbires', nom: 'Sbires', calcul: { type: 'fois', valeur: 5 } };
  assert.equal(pointsLigne(l, { sbires: { p1: 7 } }, 'p1', IDS), 35);
  assert.equal(pointsLigne(l, { sbires: { p1: 0 } }, 'p1', IDS), 0);
});

test('par : un point par paquet complet (1 point par 3 pièces)', () => {
  const l = { id: 'pieces', nom: 'Pièces', calcul: { type: 'par', taille: 3 } };
  assert.equal(pointsLigne(l, { pieces: { p1: 14 } }, 'p1', IDS), 4);
  const l2 = { id: 'x', nom: 'X', calcul: { type: 'par', taille: 2, valeur: 3 } };
  assert.equal(pointsLigne(l2, { x: { p1: 5 } }, 'p1', IDS), 6);
});

test('barème : points lus dans la table selon le nombre, au-delà le dernier ou un pas', () => {
  const l = { id: 'set', nom: 'Série', calcul: { type: 'bareme', points: [0, 1, 3, 6, 10, 15] } };
  assert.equal(pointsLigne(l, { set: { p1: 3 } }, 'p1', IDS), 6);
  assert.equal(pointsLigne(l, { set: { p1: 9 } }, 'p1', IDS), 15);
  const pas = { id: 'set', nom: 'Série', calcul: { type: 'bareme', points: [0, 1, 3, 6], audela: 4 } };
  assert.equal(pointsLigne(pas, { set: { p1: 5 } }, 'p1', IDS), 14);
});

test('case : 1 vaut la prime, 0 rien', () => {
  const l = { id: 'pret', nom: 'Prêt non remboursé', moins: true, calcul: { type: 'fois', valeur: 15 } };
  assert.equal(pointsLigne(l, { pret: { p1: 2 } }, 'p1', IDS), -30);
  const c = { id: 'route', nom: 'Plus longue route', calcul: { type: 'case', valeur: 10 } };
  assert.equal(pointsLigne(c, { route: { p1: 1 } }, 'p1', IDS), 10);
  assert.equal(pointsLigne(c, { route: { p1: 0 } }, 'p1', IDS), 0);
});

test('plafond et plancher bornent les points de la ligne', () => {
  const l = { id: 'x', nom: 'X', calcul: { type: 'fois', valeur: 2, max: 10 } };
  assert.equal(pointsLigne(l, { x: { p1: 8 } }, 'p1', IDS), 10);
  const m = { id: 'y', nom: 'Y', calcul: { type: 'fois', valeur: -1, min: -5 } };
  assert.equal(pointsLigne(m, { y: { p1: 9 } }, 'p1', IDS), -5);
});

test('majorité : primes par rang, nul pour qui n’a rien', () => {
  const l = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3] } };
  const v = { maj: { p1: 4, p2: 2, p3: 0 } };
  assert.deepEqual(IDS.map((id) => pointsLigne(l, v, id, IDS)), [6, 3, 0]);
});

test('majorité à égalité : partage arrondi au plancher (par défaut), ou prime pleine', () => {
  const partage = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3, 1] } };
  const v = { maj: { p1: 4, p2: 4, p3: 1 } };
  // p1 et p2 se partagent 6 + 3 = 9 : 4 chacun ; p3 prend le troisième rang : 1.
  assert.deepEqual(IDS.map((id) => pointsLigne(partage, v, id, IDS)), [4, 4, 1]);
  const plein = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3, 1], egalite: 'plein' } };
  // Chacun des deux premiers prend 6 ; le suivant est troisième : 1.
  assert.deepEqual(IDS.map((id) => pointsLigne(plein, v, id, IDS)), [6, 6, 1]);
  const seul = { id: 'maj', nom: 'Majorité', calcul: { type: 'majorite', points: [6, 3], egalite: 'aucun' } };
  // À égalité, personne ne prend la prime disputée ; le rang suivant reste attribué.
  assert.deepEqual(IDS.map((id) => pointsLigne(seul, v, id, IDS)), [0, 0, 0]);
  assert.deepEqual(IDS.map((id) => pointsLigne(seul, { maj: { p1: 4, p2: 2, p3: 2 } }, id, IDS)), [6, 0, 0]);
});

test('majorité au plus petit nombre (la minorité est pénalisée)', () => {
  const l = { id: 'min', nom: 'Le moins', moins: true, calcul: { type: 'majorite', points: [6], ordre: 'bas' } };
  assert.deepEqual(IDS.map((id) => pointsLigne(l, { min: { p1: 4, p2: 1, p3: 3 } }, id, IDS)), [0, -6, 0]);
});

test('pointsParLigne et sommeLignes tiennent compte des recettes et de toute la tablée', () => {
  const lignes = [
    { id: 'sbires', nom: 'Sbires', calcul: { type: 'fois', valeur: 5 } },
    { id: 'batiments', nom: 'Bâtiments (coût)' },
    { id: 'argent', nom: 'Argent' },
    { id: 'prets', nom: 'Prêts non remboursés', moins: true, calcul: { type: 'fois', valeur: 15 } },
  ];
  // Exemple bâti sur la règle de Disque-Monde : Ankh-Morpork (décompte quand la pioche est épuisée).
  const v = { sbires: { p1: 6, p2: 4 }, batiments: { p1: 24, p2: 30 }, argent: { p1: 7, p2: 12 }, prets: { p2: 1 } };
  assert.equal(sommeLignes(lignes, v, 'p1', ['p1', 'p2']), 61);
  assert.equal(sommeLignes(lignes, v, 'p2', ['p1', 'p2']), 47);
  assert.deepEqual(pointsParLigne(lignes, v, ['p1', 'p2']).sbires, { p1: 30, p2: 20 });
  const partie = { participants: [{ id: 'p1' }, { id: 'p2' }], sens: 'haut', detail: { regle: { lignes }, cases: v } };
  assert.deepEqual(categories.totaux(partie), { p1: 61, p2: 47 });
  assert.deepEqual(categories.resultat(partie).vainqueurs, ['p1']);
});

test('contrôle des recettes du catalogue', () => {
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 5 }), []);
  assert.deepEqual(controleCalcul({ type: 'magie' }), ['recette inconnue : magie']);
  assert.deepEqual(controleCalcul({ type: 'par' }), ['recette « par » sans taille']);
  assert.deepEqual(controleCalcul({ type: 'bareme', points: [] }), ['recette « bareme » sans points']);
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [3], egalite: 'hasard' }), ['égalité inconnue : hasard']);
  const jeu = { id: 'x', sens: 'haut', gabarit: 'categories', lignes: [{ id: 'a', nom: 'A', calcul: { type: 'fois' } }] };
  assert.deepEqual(controleFiche(jeu), ['ligne a : recette « fois » sans valeur']);
});

test('indice affiché à côté du nom de la ligne', () => {
  assert.equal(indiceCalcul({ type: 'fois', valeur: 5 }), '×5');
  assert.equal(indiceCalcul({ type: 'par', taille: 3 }), '1 pt par 3');
  assert.equal(indiceCalcul({ type: 'par', taille: 2, valeur: 3 }), '3 pts par 2');
  assert.equal(indiceCalcul({ type: 'bareme', points: [0, 1, 3] }), 'barème');
  assert.equal(indiceCalcul({ type: 'majorite', points: [6, 3] }), 'majorité');
  assert.equal(indiceCalcul({ type: 'case', valeur: 10 }), '1 = oui');
  assert.equal(indiceCalcul(undefined), '');
});

test('écart : points selon l’avance sur le joueur qui a le moins (Glen More II)', () => {
  // Règle de Glen More II : 1, 2, 3, 5 ou 8 points pour une avance de 1, 2, 3, 4, 5 et plus ; le dernier ne marque rien.
  const l = { id: 'whisky', nom: 'Whisky', calcul: { type: 'ecart', points: [0, 1, 2, 3, 5, 8] } };
  const v = { whisky: { p1: 7, p2: 1, p3: 4 } };
  assert.equal(pointsLigne(l, v, 'p1', IDS), 8);
  assert.equal(pointsLigne(l, v, 'p2', IDS), 0);
  assert.equal(pointsLigne(l, v, 'p3', IDS), 3);
  assert.equal(pointsLigne(l, { whisky: { p1: 5, p2: 1 } }, 'p1', IDS), 5);
  assert.equal(pointsLigne(l, { whisky: { p1: 2, p2: 2 } }, 'p1', IDS), 0);
  // Pénalité des tuiles : 3 points de moins par tuile de plus que le plus petit territoire.
  const t = { id: 'tuiles', nom: 'Tuiles', moins: true, calcul: { type: 'ecart', valeur: 3 } };
  assert.equal(pointsLigne(t, { tuiles: { p1: 14, p2: 11, p3: 12 } }, 'p1', IDS), -9);
  assert.equal(pointsLigne(t, { tuiles: { p1: 14, p2: 11, p3: 12 } }, 'p2', IDS), 0);
  assert.deepEqual(controleCalcul({ type: 'ecart' }), ['recette « ecart » sans points ni valeur']);
  assert.deepEqual(controleCalcul({ type: 'ecart', valeur: 3 }), []);
  assert.equal(indiceCalcul({ type: 'ecart', valeur: 3 }), 'écart');
});

test('facteur et produit : deux nombres saisis multipliés (Navegador, Le Bien & le Malt, Tiletum)', () => {
  // Le Bien & le Malt : case de la ressource la plus en retard × valeur débloquée par le maître brasseur.
  const lignes = [
    { id: 'valeur', nom: 'Valeur du maître brasseur', calcul: { type: 'facteur' } },
    { id: 'case', nom: 'Ressource la plus en retard', calcul: { type: 'produit', par: 'valeur' } },
  ];
  const v = { valeur: { p1: 4, p2: 3 }, case: { p1: 9, p2: 12 } };
  assert.equal(pointsLigne(lignes[0], v, 'p1', IDS), 0);
  assert.equal(pointsLigne(lignes[1], v, 'p1', IDS), 36);
  assert.equal(sommeLignes(lignes, v, 'p2', IDS), 36);
  // Sans le facteur, le produit ne compte pas encore.
  assert.equal(pointsLigne(lignes[1], { case: { p3: 7 } }, 'p3', IDS), undefined);
  // Expeditions : le facteur passe par un barème (jetons de gloire à 5, 6, 8 ou 10 selon les quêtes résolues).
  const quetes = { id: 'quetes', nom: 'Quêtes résolues', calcul: { type: 'facteur' } };
  const gloire = { id: 'gloire', nom: 'Jetons de gloire', calcul: { type: 'produit', par: 'quetes', points: [5, 6, 8, 10] } };
  assert.equal(pointsLigne(gloire, { quetes: { p1: 2 }, gloire: { p1: 3 } }, 'p1', IDS), 24);
  assert.equal(pointsLigne(gloire, { quetes: { p1: 5 }, gloire: { p1: 3 } }, 'p1', IDS), 30);
  assert.deepEqual(controleCalcul({ type: 'produit' }), ['recette « produit » sans ligne facteur']);
  assert.equal(indiceCalcul({ type: 'facteur' }), 'facteur');
  assert.equal(indiceCalcul({ type: 'produit', par: 'valeur' }), '× facteur');
  // Le contrôle de la fiche vérifie que la ligne facteur existe et la précède.
  const fiche = { id: 'x', nom: 'X', gabarit: 'categories', lignes: [lignes[1], lignes[0]] };
  assert.ok(controleFiche(fiche).some((s) => s.includes('facteur')));
  assert.deepEqual(controleFiche({ ...fiche, lignes }), []);
});

test('indice : demi-point écrit à la française (Sidereal Confluence)', () => {
  assert.equal(indiceCalcul({ type: 'fois', valeur: 0.5 }), '×0,5');
  assert.equal(indiceCalcul({ type: 'par', taille: 2, valeur: 0.5 }), '0,5 pt par 2');
  assert.equal(pointsLigne({ id: 'o', nom: 'O', calcul: { type: 'fois', valeur: 0.5 } }, { o: { p1: 5 } }, 'p1', IDS), 2.5);
});

test('majorité partagée à l’arrondi supérieur (Airlines Europe)', () => {
  const l = { id: 'm', nom: 'M', calcul: { type: 'majorite', points: [4, 1, 0], arrondi: 'haut' } };
  assert.equal(pointsLigne(l, { m: { p1: 3, p2: 3, p3: 1 } }, 'p1', IDS), 3);
  assert.equal(pointsLigne({ ...l, calcul: { type: 'majorite', points: [4, 1, 0] } }, { m: { p1: 3, p2: 3, p3: 1 } }, 'p1', IDS), 2);
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [4], arrondi: 'haut' }), []);
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [4], arrondi: 'x' }), ['arrondi inconnu : x']);
});

// Séance 33 : trois briques lues dans les règles du lot 3.
test('bas : seul le plus petit de plusieurs totaux compte (Beer & Bread, Triumph & Tragedy)', () => {
  const lignes = [
    { id: 'biere', nom: 'Bière', calcul: { type: 'facteur', indice: 'comparé' } },
    { id: 'pain', nom: 'Pain', calcul: { type: 'bas', avec: ['biere'] } },
  ];
  const v = { biere: { p1: 31, p2: 24 }, pain: { p1: 27, p2: 40 } };
  assert.equal(pointsLigne(lignes[1], v, 'p1', IDS), 27);
  assert.equal(pointsLigne(lignes[1], v, 'p2', IDS), 24);
  assert.equal(sommeLignes(lignes, v, 'p2', IDS), 24);
  // Tant qu'un des totaux manque, rien n'est compté.
  assert.equal(pointsLigne(lignes[1], { pain: { p3: 12 } }, 'p3', IDS), undefined);
  const trois = { id: 'industrie', nom: 'Industrie', calcul: { type: 'bas', avec: ['population', 'ressources'] } };
  assert.equal(pointsLigne(trois, { population: { p1: 9 }, ressources: { p1: 7 }, industrie: { p1: 11 } }, 'p1', IDS), 7);
  assert.equal(pointsLigne(trois, { population: { p1: 9 }, industrie: { p1: 11 } }, 'p1', IDS), undefined);
  assert.equal(indiceCalcul(lignes[0].calcul), 'comparé');
  assert.equal(indiceCalcul(lignes[1].calcul), 'le plus bas');
  assert.deepEqual(controleCalcul({ type: 'bas' }), ['recette « bas » sans lignes à comparer']);
  assert.deepEqual(controleCalcul(lignes[1].calcul), []);
  const fiche = (l) => controleFiche({ id: 'x', sens: 'haut', gabarit: 'categories', lignes: l });
  assert.deepEqual(fiche(lignes), []);
  assert.deepEqual(fiche([...lignes].reverse()), ['ligne pain : la ligne facteur biere doit la précéder']);
});

test('majorité selon le nombre de joueurs (Medici : valeur des navires)', () => {
  const calcul = { type: 'majorite', points: [30, 20, 10], selon: { 2: [20], 3: [30, 15], 6: [30, 20, 15, 10, 5] } };
  const l = { id: 'navire', nom: 'Navire', calcul };
  const lire = (v) => Object.keys(v).map((id) => pointsLigne(l, { navire: v }, id, Object.keys(v)));
  assert.deepEqual(lire({ a: 20, b: 12 }), [20, 0]);
  assert.deepEqual(lire({ a: 20, b: 12, c: 9 }), [30, 15, 0]);
  assert.deepEqual(lire({ a: 20, b: 12, c: 9, d: 3 }), [30, 20, 10, 0]);
  assert.deepEqual(lire({ a: 20, b: 12, c: 12, d: 9, e: 8, f: 1 }), [30, 17, 17, 10, 5, 0]);
  assert.deepEqual(controleCalcul(calcul), []);
  assert.deepEqual(controleCalcul({ ...calcul, selon: { 2: [] } }), ['recette « majorite » : primes à 2 joueurs manquantes']);
});

test('majorité serrée : une égalité ne décale pas le rang suivant (Archipelago)', () => {
  const l = { id: 'obj', nom: 'Objectif', calcul: { type: 'majorite', points: [3, 2, 1], egalite: 'serre' } };
  assert.deepEqual(IDS.map((id) => pointsLigne(l, { obj: { p1: 5, p2: 5, p3: 2 } }, id, IDS)), [3, 3, 2]);
  assert.deepEqual(IDS.map((id) => pointsLigne(l, { obj: { p1: 5, p2: 1, p3: 0 } }, id, IDS)), [3, 2, 0]);
});

// Séance 34 : deux briques lues dans les règles de la fin du lot 3.
test('bas avec joker : les points jokers relèvent les totaux les plus faibles (Yellow & Yangtze)', () => {
  const comparee = (id, nom) => ({ id, nom, calcul: { type: 'facteur', indice: 'comparé' } });
  const lignes = [comparee('noir', 'Noir'), comparee('rouge', 'Rouge'), comparee('bleu', 'Bleu'), comparee('vert', 'Vert'),
    { id: 'jaune', nom: 'Jaune', calcul: { type: 'bas', avec: ['noir', 'rouge', 'bleu', 'vert'], joker: true } }];
  const partie = (noir, rouge, bleu, vert, jaune) => ({ noir: { p1: noir }, rouge: { p1: rouge }, bleu: { p1: bleu }, vert: { p1: vert }, jaune: { p1: jaune } });
  // 8, 5, 9, 6 et 3 jaunes : un jaune porte le rouge à 6, les deux autres portent rouge et vert à 7.
  assert.equal(pointsLigne(lignes[4], partie(8, 5, 9, 6, 3), 'p1', IDS), 7);
  // Sans jaune, la couleur la plus faible telle quelle.
  assert.equal(pointsLigne(lignes[4], partie(8, 5, 9, 6, 0), 'p1', IDS), 5);
  // Plus de jaunes qu'il n'en faut pour tout égaliser : le reste se répartit encore.
  assert.equal(pointsLigne(lignes[4], partie(2, 2, 2, 2, 9), 'p1', IDS), 4);
  assert.equal(pointsLigne(lignes[4], partie(10, 0, 0, 0, 5), 'p1', IDS), 1);
  // Tant qu'une couleur ou le jaune manque, rien n'est compté.
  assert.equal(pointsLigne(lignes[4], { noir: { p1: 8 }, jaune: { p1: 3 } }, 'p1', IDS), undefined);
  assert.equal(sommeLignes(lignes, partie(8, 5, 9, 6, 3), 'p1', IDS), 7);
  assert.equal(indiceCalcul(lignes[4].calcul), 'joker');
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'categories', lignes }), []);
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 2, joker: true }), ['joker hors d’une recette « bas »']);
});

test('majorité : prime propre aux ex æquo (Thebes : 5 points au premier, 3 à chacun à égalité)', () => {
  const calcul = { type: 'majorite', points: [5], exaequo: [3] };
  const l = { id: 'savoir', nom: 'Savoir', calcul };
  const lire = (p1, p2, p3) => IDS.map((id) => pointsLigne(l, { savoir: { p1, p2, p3 } }, id, IDS));
  assert.deepEqual(lire(4, 2, 0), [5, 0, 0]);
  assert.deepEqual(lire(4, 4, 1), [3, 3, 0]);
  assert.deepEqual(lire(2, 2, 2), [3, 3, 3]);
  assert.deepEqual(controleCalcul(calcul), []);
  assert.deepEqual(controleCalcul({ ...calcul, exaequo: 3 }), ['recette « majorite » : primes des ex æquo illisibles']);
});

test('majorité « dessous » : à égalité, chacun prend la prime du rang suivant, et le reste descend d’autant (Belfort)', () => {
  const l = { id: 'q', nom: 'Quartier', calcul: { type: 'majorite', points: [5, 3, 1], selon: { 3: [5, 3] }, egalite: 'dessous' } };
  const r = (v) => Object.keys(v).map((q) => pointsLigne(l, { q: v }, q, Object.keys(v)));
  assert.deepEqual(controleCalcul(l.calcul), []);
  // Exemple de la règle : Bleu 4, Jaune et Violet 2, Rouge 1 ; Rouge sort du tableau.
  assert.deepEqual(r({ bleu: 4, jaune: 2, violet: 2, rouge: 1 }), [5, 1, 1, 0]);
  assert.deepEqual(r({ a: 4, b: 4, c: 2, d: 1 }), [3, 3, 1, 0]);
  assert.deepEqual(r({ a: 4, b: 2, c: 2 }), [5, 0, 0]);
  assert.deepEqual(r({ a: 4, b: 4, c: 4 }), [3, 3, 3]);
  assert.deepEqual(r({ a: 4, b: 0, c: 0, d: 0 }), [5, 0, 0, 0]);
});

// Séance 39 : une part du total des lignes précédentes est retenue (Imperial Steam : 10 % par investisseur).
test('retenue : chaque unité ôte une part du total des lignes qui précèdent (Imperial Steam)', () => {
  const lignes = [
    { id: 'argent', nom: 'Argent' },
    { id: 'biens', nom: 'Biens', calcul: { type: 'fois', valeur: 10 } },
    { id: 'rates', nom: 'Ratés', moins: true },
    { id: 'inv', nom: 'Investisseurs', calcul: { type: 'retenue', parts: 10 } },
    { id: 'apres', nom: 'Après' },
  ];
  const v = (n) => ({ argent: { p1: 200 }, biens: { p1: 3 }, rates: { p1: 40 }, inv: { p1: n }, apres: { p1: 7 } });
  const lire = (n) => pointsLigne(lignes[3], v(n), 'p1', IDS, lignes);
  assert.deepEqual([0, 1, 2, 10, 12].map(lire), [0, -19, -38, -190, -190]);
  assert.equal(sommeLignes(lignes, v(2), 'p1', IDS), 190 - 38 + 7);
  assert.equal(pointsParLigne(lignes, v(1), IDS).inv.p1, -19);
  // Pas d'arrondi caché : 10 % de 203 font 20,3 ; rien à retenir sur un total nul ou négatif.
  assert.equal(pointsLigne(lignes[3], { argent: { p1: 203 }, inv: { p1: 3 } }, 'p1', IDS, lignes), -60.9);
  assert.equal(pointsLigne(lignes[3], { rates: { p1: 40 }, inv: { p1: 3 } }, 'p1', IDS, lignes), 0);
  assert.equal(pointsLigne(lignes[3], { argent: { p1: 203 } }, 'p1', IDS, lignes), undefined);
  assert.equal(sommeLignes(lignes, { argent: { p1: 1 }, inv: { p1: 9 } }, 'p1', IDS), 0.1); // et non 0,09999999999999998
  assert.equal(indiceCalcul(lignes[3].calcul), '−10 %');
  assert.deepEqual(controleCalcul({ type: 'retenue', parts: 10 }), []);
  assert.deepEqual(controleCalcul({ type: 'retenue' }), ['recette « retenue » sans parts']);
});

test('majoritaire : qui a le plus de cartes d’une couleur les compte 1 point chacune, les autres leur valeur (Parade)', () => {
  const lignes = [
    { id: 'v', nom: 'Couleur 1 : valeurs', calcul: { type: 'facteur', indice: 'total' } },
    { id: 'n', nom: 'Couleur 1 : cartes', calcul: { type: 'majoritaire', par: 'v', avance: { 2: 2 } } },
  ];
  const lire = (n, v, qui, ids) => pointsLigne(lignes[1], { n, v }, qui, ids, lignes);
  const trois = ['a', 'b', 'c'];
  // À trois : le plus grand nombre l'emporte, une égalité en tête sert à tous les ex æquo.
  assert.deepEqual(trois.map((q) => lire({ a: 4, b: 3, c: 1 }, { a: 22, b: 15, c: 9 }, q, trois)), [4, 15, 9]);
  assert.deepEqual(trois.map((q) => lire({ a: 3, b: 3, c: 1 }, { a: 22, b: 15, c: 9 }, q, trois)), [3, 3, 9]);
  // À deux : il faut au moins deux cartes de plus que l'autre.
  assert.deepEqual(['a', 'b'].map((q) => lire({ a: 4, b: 3 }, { a: 22, b: 15 }, q, ['a', 'b'])), [22, 15]);
  assert.deepEqual(['a', 'b'].map((q) => lire({ a: 5, b: 3 }, { a: 22, b: 15 }, q, ['a', 'b'])), [5, 15]);
  // Le majoritaire n'a pas à additionner ses valeurs ; aux autres, le total manque tant qu'il n'est pas saisi.
  assert.equal(lire({ a: 4, b: 3, c: 0 }, { b: 15 }, 'a', trois), 4);
  assert.equal(lire({ a: 4, b: 3, c: 0 }, {}, 'b', trois), undefined);
  assert.equal(lire({ a: 4, b: 3, c: 0 }, { b: 15 }, 'c', trois), 0);
  assert.equal(lire({ a: 0, b: 0, c: 0 }, {}, 'a', trois), 0);
  assert.equal(indiceCalcul(lignes[1].calcul), 'majorité');
  assert.deepEqual(controleCalcul(lignes[1].calcul), []);
  assert.deepEqual(controleCalcul({ type: 'majoritaire' }), ['recette « majoritaire » sans ligne facteur']);
});

test('rang : chaque unité vaut selon son rang dans la tablée, ex æquo au même rang (Red Rising)', () => {
  const l = { id: 'i', nom: 'Influence', calcul: { type: 'rang', points: [4, 2, 1], neutre: { 2: 3 } } };
  const lire = (v) => Object.keys(v).map((q) => pointsLigne(l, { i: v }, q, Object.keys(v)));
  // Exemple de la règle : 10, 10, 5 et 2 influences donnent 40, 40, 10 et 2 points.
  assert.deepEqual(lire({ a: 10, b: 10, c: 5, d: 2 }), [40, 40, 10, 2]);
  assert.deepEqual(lire({ a: 6, b: 5, c: 4, d: 3, e: 0 }), [24, 10, 4, 3, 0]); // au-delà du dernier rang, la dernière valeur
  // À deux, une maison neutre de 3 influences entre dans le classement.
  assert.deepEqual(lire({ a: 5, b: 2 }), [20, 2]);
  assert.deepEqual(lire({ a: 5, b: 4 }), [20, 8]);
  assert.deepEqual(lire({ a: 2, b: 3 }), [4, 12]);
  assert.equal(pointsLigne(l, { i: { b: 3 } }, 'a', ['a', 'b']), undefined);
  assert.equal(indiceCalcul(l.calcul), 'selon le rang');
  assert.deepEqual(controleCalcul(l.calcul), []);
  assert.deepEqual(controleCalcul({ type: 'rang' }), ['recette « rang » sans points']);
});

test('fois : un dixième par unité s’écrit sans poussière de calcul (Rolling Realms : ressources à 0,1 étoile)', () => {
  const l = { id: 'r', nom: 'Ressources', calcul: { type: 'fois', valeur: 0.1 } };
  assert.deepEqual([1, 3, 6, 7].map((n) => pointsLigne(l, { r: { a: n } }, 'a', ['a'])), [0.1, 0.3, 0.6, 0.7]);
});

test('« par » arrondi au-dessus : la moitié d’un port, 19 donne 10 (Riverboat)', () => {
  const l = { id: 'port', nom: 'Port', calcul: { type: 'par', taille: 2, arrondi: 'haut' } };
  assert.deepEqual([0, 1, 18, 19].map((n) => pointsLigne(l, { port: { a: n } }, 'a', ['a'])), [0, 1, 9, 10]);
  assert.deepEqual(controleCalcul(l.calcul), []);
});

test('haut : seul le plus grand de plusieurs totaux compte (The Prodigals Club)', () => {
  const lignes = [
    { id: 'biens', nom: 'Biens', calcul: { type: 'facteur', indice: 'comparé' } },
    { id: 'voix', nom: 'Voix', calcul: { type: 'facteur', indice: 'comparé' } },
    { id: 'societe', nom: 'Société', calcul: { type: 'haut', avec: ['biens', 'voix'] } },
  ];
  const v = { biens: { a: 12, b: -4, c: 9 }, voix: { a: 7, b: -2, c: 3 }, societe: { a: 5, b: -6 } };
  assert.equal(sommeLignes(lignes, v, 'a', ['a', 'b', 'c']), 12);
  assert.equal(sommeLignes(lignes, v, 'b', ['a', 'b', 'c']), -2);
  assert.equal(pointsLigne(lignes[2], v, 'c', ['a', 'b', 'c']), undefined); // rien tant que la dernière ligne est vide
  assert.equal(pointsLigne(lignes[2], { voix: { a: 7 }, societe: { a: 7 } }, 'a', ['a']), 7); // un total absent ne bloque pas
  assert.equal(indiceCalcul(lignes[2].calcul), 'le plus haut');
  assert.deepEqual(controleCalcul({ type: 'haut' }), ['recette « haut » sans lignes à comparer']);
});

test('fois avec prime : le premier prend 3 de plus, 1 chacun à égalité (Star Trek : Frontiers)', () => {
  // Règle : « Greatest Conqueror », 2 par jeton, puis 3 au meilleur, ou 1 à chacun des ex æquo.
  const l = { id: 'titre', nom: 'Conquête', calcul: { type: 'fois', valeur: 2, prime: [3, 1] } };
  const pour = (v) => IDS.map((id) => pointsLigne(l, { titre: v }, id, IDS));
  assert.deepEqual(pour({ p1: 4, p2: 2, p3: 0 }), [11, 4, 0]);
  assert.deepEqual(pour({ p1: 4, p2: 4, p3: 1 }), [9, 9, 2]);
  assert.deepEqual(pour({ p1: 0, p2: 0, p3: 0 }), [0, 0, 0]);
  // En négatif, le plus touché perd davantage.
  const d = { ...l, moins: true };
  assert.deepEqual(IDS.map((id) => pointsLigne(d, { titre: { p1: 3, p2: 1, p3: 0 } }, id, IDS)), [-9, -2, 0]);
  // Seul à la table : personne à dépasser, pas de prime.
  assert.equal(pointsLigne(l, { titre: { p1: 4 } }, 'p1', ['p1']), 8);
});

test('fois avec prime « double » : seul en tête, on double ; à égalité, personne (Dice Miner)', () => {
  // Exemple de la règle : 3 gemmes contre 4 font 3 et 8 points.
  const l = { id: 'gemmes', nom: 'Gemmes', calcul: { type: 'fois', valeur: 1, prime: ['double', 0] } };
  const deux = ['p1', 'p2'];
  assert.deepEqual(deux.map((id) => pointsLigne(l, { gemmes: { p1: 3, p2: 4 } }, id, deux)), [3, 8]);
  assert.deepEqual(deux.map((id) => pointsLigne(l, { gemmes: { p1: 4, p2: 4 } }, id, deux)), [4, 4]);
});

test('produit avec repli : sans facteur, chaque unité vaut « sans » (Dice Miner)', () => {
  // Exemples de la règle : 2 pioches et 4 éboulements font 8 ; aucun bouclier et 4 dragons font -4.
  const lignes = [
    { id: 'pioches', nom: 'Pioches', calcul: { type: 'facteur' } },
    { id: 'eboulis', nom: 'Éboulis', calcul: { type: 'produit', par: 'pioches', sans: -1 } },
  ];
  const pour = (v) => pointsLigne(lignes[1], v, 'p1', IDS, lignes);
  assert.equal(pour({ pioches: { p1: 2 }, eboulis: { p1: 4 } }), 8);
  assert.equal(pour({ pioches: { p1: 0 }, eboulis: { p1: 4 } }), -4);
  assert.equal(pour({ eboulis: { p1: 4 } }), -4);
  assert.equal(pour({ eboulis: { p1: 0 } }), 0);
});

test('contrôle et indice des primes', () => {
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 2, prime: [3, 1] }), []);
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 1, prime: ['double', 0] }), []);
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 1, prime: [3] }), ['recette « fois » : prime illisible']);
  assert.deepEqual(controleCalcul({ type: 'bareme', points: [0, 1], prime: [3, 1] }), ['prime hors d’une recette « fois »']);
  assert.deepEqual(controleCalcul({ type: 'produit', par: 'x', sans: 'rien' }), ['recette « produit » : repli illisible']);
  assert.equal(indiceCalcul({ type: 'fois', valeur: 2, prime: [3, 1] }), '×2 + prime');
  assert.equal(indiceCalcul({ type: 'fois', valeur: 1, prime: [3, 1] }), '+ prime');
  assert.equal(indiceCalcul({ type: 'fois', valeur: 1, prime: ['double', 0] }), '1er doublé');
});

test('majorité avec malus du dernier : +6 au plus grand nombre, -6 au plus petit, dès trois joueurs (Sushi Roll, Super Mega Lucky Box)', () => {
  const l = { id: 'pud', nom: 'Puddings', calcul: { type: 'majorite', points: [6], egalite: 'plein', dernier: 6 } };
  const pour = (v) => Object.keys(v).map((id) => pointsLigne(l, { pud: v }, id, Object.keys(v)));
  // Exemple de la règle de Sushi Roll : deux joueurs à 6 puddings prennent 6 chacun, deux joueurs à 0 en perdent 6 chacun.
  assert.deepEqual(pour({ a: 6, b: 6, c: 0, d: 0 }), [6, 6, -6, -6]);
  assert.deepEqual(pour({ a: 4, b: 2, c: 1 }), [6, 0, -6]);
  // À deux, le dernier ne perd rien ; tous à égalité, le gain et la perte s'annulent.
  assert.deepEqual(pour({ a: 4, b: 2 }), [6, 0]);
  assert.deepEqual(pour({ a: 3, b: 3, c: 3 }), [0, 0, 0]);
  assert.deepEqual(pour({ a: 0, b: 0, c: 0 }), [0, 0, 0]);
});

test('majorité où 0 compte, et où chaque unité vaut un point de plus (Three Kingdoms Redux)', () => {
  // Exemple de la règle : rangs 4, 3 et 2 font 5 + 4, 2 + 3 et 0 + 2 ; ex æquo en tête 3, au deuxième rang 1.
  const l = { id: 'rang', nom: 'Rang', calcul: { type: 'majorite', points: [5, 2, 0], exaequo: [3, 1], zero: true, unite: 1 } };
  const pour = (v) => IDS.map((id) => pointsLigne(l, { rang: v }, id, IDS));
  assert.deepEqual(pour({ p1: 4, p2: 3, p3: 2 }), [9, 5, 2]);
  assert.deepEqual(pour({ p1: 2, p2: 0, p3: 0 }), [7, 1, 1]);
  assert.deepEqual(pour({ p1: 0, p2: 0, p3: 0 }), [3, 3, 3]);
  // Sans ces deux réglages, 0 ne prend toujours rien.
  assert.equal(pointsLigne({ ...l, calcul: { type: 'majorite', points: [5, 2] } }, { rang: { p1: 2, p2: 0 } }, 'p2', ['p1', 'p2']), 0);
});

test('contrôle des réglages de la majorité', () => {
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [6], dernier: 6, zero: true, unite: 1 }), []);
  assert.deepEqual(controleCalcul({ type: 'majorite', points: [6], dernier: 'six' }), ['recette « majorite » : dernier illisible']);
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 1, unite: 1 }), ['recette « fois » : unite hors d’une majorité']);
});

test('produit arrondi au plancher : la moitié, le quart, le huitième d’une valeur commune (Rialto)', () => {
  const lignes = [{ id: 'place', nom: 'Place', calcul: { type: 'facteur' } },
    { id: 'valeur', nom: 'Valeur', calcul: { type: 'produit', par: 'place', points: [0, 1, 0.5, 0.25, 0.125], arrondi: 'bas' } }];
  const pour = (place) => pointsLigne(lignes[1], { place: { p1: place }, valeur: { p1: 11 } }, 'p1', IDS, lignes);
  // Exemple de la règle : 11 points au premier, puis 5, 2 et 1.
  assert.deepEqual([1, 2, 3, 4].map(pour), [11, 5, 2, 1]);
  assert.equal(pour(0), 0);
});

test('fois « tete » : seul le plus grand nombre de la tablée compte, tous les ex æquo compris (volcans du Petit Prince)', () => {
  const l = { id: 'v', nom: 'Volcans', moins: true, calcul: { type: 'fois', valeur: 1, tete: true } };
  const pour = (v) => Object.keys(v).map((id) => pointsLigne(l, { v }, id, Object.keys(v)));
  assert.deepEqual(pour({ a: 6, b: 4, c: 1 }), [-6, 0, 0]);
  assert.deepEqual(pour({ a: 5, b: 5, c: 1 }), [-5, -5, 0]);
  assert.deepEqual(pour({ a: 0, b: 0 }), [0, 0]);
});

test('contrôle et indice de l’arrondi au plancher et de « tete »', () => {
  assert.deepEqual(controleCalcul({ type: 'produit', par: 'x', arrondi: 'bas' }), []);
  assert.deepEqual(controleCalcul({ type: 'par', taille: 2, arrondi: 'bas' }), ['arrondi inconnu : bas']);
  assert.deepEqual(controleCalcul({ type: 'fois', valeur: 1, tete: true }), []);
  assert.deepEqual(controleCalcul({ type: 'par', taille: 2, tete: true }), ['« tete » hors d’une recette « fois »']);
  assert.equal(indiceCalcul({ type: 'fois', valeur: 1, tete: true }), 'si en tête');
});

test('rang « décalé » : des ex æquo prennent chacun une place, le suivant descend d’autant (Fire & Axe)', () => {
  const l = { id: 's', nom: 'Sagas', calcul: { type: 'rang', points: [10, 5, 0], decale: true } };
  const lire = (v) => Object.keys(v).map((q) => pointsLigne(l, { s: v }, q, Object.keys(v)));
  assert.deepEqual(lire({ a: 3, b: 2, c: 1 }), [30, 10, 0]);
  assert.deepEqual(lire({ a: 3, b: 3, c: 2 }), [30, 30, 0]); // deux premiers : pas de deuxième
  assert.deepEqual(lire({ a: 3, b: 2, c: 2 }), [30, 10, 10]); // deux deuxièmes : 5 par saga chacun
  assert.deepEqual(lire({ a: 0, b: 2, c: 0 }), [0, 20, 0]);
  assert.deepEqual(controleCalcul(l.calcul), []);
  assert.notDeepEqual(controleCalcul({ type: 'fois', valeur: 1, decale: true }), []);
  assert.notDeepEqual(controleCalcul({ type: 'rang', points: [1], decale: 1 }), []);
});

test('barème « selon » : un barème propre à un nombre de joueurs (Amyitis)', () => {
  const l = { id: 'j', nom: 'Jardins', calcul: { type: 'bareme', points: [0, 0, 0, 5, 5, 10], selon: { 2: [0, 0, 0, 0, 0, 5, 5, 10], 3: [0, 0, 0, 0, 5, 5, 10] } } };
  const lire = (n, ids) => pointsLigne(l, { j: { a: n } }, 'a', ids);
  assert.deepEqual([2, 3, 4, 5, 8].map((n) => lire(n, ['a', 'b', 'c', 'd'])), [0, 5, 5, 10, 10]);
  assert.deepEqual([3, 4, 5, 6].map((n) => lire(n, ['a', 'b', 'c'])), [0, 5, 5, 10]);
  assert.deepEqual([4, 5, 6, 7, 9].map((n) => lire(n, ['a', 'b'])), [0, 5, 5, 10, 10]);
  assert.deepEqual(controleCalcul(l.calcul), []);
});
