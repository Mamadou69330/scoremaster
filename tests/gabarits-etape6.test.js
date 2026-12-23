// Tests des cinq gabarits de l'étape 6 : manches cumulées, piste de score (avec décompte final),
// course à un seuil, feuille à catégories, score commun ; et de la fiche de règle tirée du catalogue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { regleDuJeu } from '../js/gabarits/regle.js';
import { manches } from '../js/gabarits/manches.js';
import { piste } from '../js/gabarits/piste.js';
import { seuil } from '../js/gabarits/seuil.js';
import { categories } from '../js/gabarits/categories.js';
import { commun } from '../js/gabarits/commun.js';
import { moduleDuJeu, moduleDe, departDuJeu, rappelDuJeu } from '../js/jeux/index.js';

const partie = (sens, detail, n = 3) => ({
  sens,
  participants: Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] })),
  detail,
});

// --- Fiche de règle ---

test('la fiche de règle reprend le gabarit, le seuil, les manches et les lignes du catalogue', () => {
  const jeu = { id: 'x', gabarit: 'manches', seuil: 66, nbManches: 4, lignes: [{ id: 'a', nom: 'A' }] };
  assert.deepEqual(regleDuJeu(jeu, 3), { seuil: 66, nbManches: 4, lignes: [{ id: 'a', nom: 'A' }] });
});

test('un seuil qui dépend du nombre de joueurs se résout au lancement', () => {
  const jeu = { id: 'x', gabarit: 'seuil', seuil: { 2: 15, 3: 12, defaut: 10 } };
  assert.equal(regleDuJeu(jeu, 2).seuil, 15);
  assert.equal(regleDuJeu(jeu, 3).seuil, 12);
  assert.equal(regleDuJeu(jeu, 5).seuil, 10);
});

test('la fiche de règle est une copie : changer le catalogue ne change pas une partie lancée', () => {
  const jeu = { id: 'x', gabarit: 'categories', lignes: [{ id: 'a', nom: 'A' }] };
  const regle = regleDuJeu(jeu, 2);
  jeu.lignes[0].nom = 'Autre';
  assert.equal(regle.lignes[0].nom, 'A');
});

// --- Manches cumulées ---

const partieManches = (sens, regle, lignes) => partie(sens, { regle, manches: lignes.map((scores) => ({ scores })) });

test('manches : au départ, une manche vide et la règle du jeu', () => {
  assert.deepEqual(manches.depart({ seuil: 66 }), { regle: { seuil: 66 }, manches: [{ scores: {} }] });
});

test('manches : les totaux additionnent les manches, une dernière manche vide ne compte pas', () => {
  const p = partieManches('bas', { seuil: 66 }, [{ p1: 12, p2: 5, p3: 0 }, { p1: 7, p2: 14, p3: 3 }, {}]);
  assert.deepEqual(manches.totaux(p), { p1: 19, p2: 19, p3: 3 });
  assert.equal(manches.jouees(p).length, 2);
});

test('manches : une manche incomplète bloque la fin, et dit laquelle', () => {
  assert.equal(manches.blocage(partieManches('bas', {}, [{}])), 'Aucune manche n’est encore saisie.');
  assert.equal(manches.blocage(partieManches('bas', {}, [{ p1: 1, p2: 2, p3: 3 }, { p1: 4 }])), 'Il manque 2 scores à la manche 2.');
  assert.equal(manches.blocage(partieManches('bas', {}, [{ p1: 1, p2: 2 }])), 'Il manque un score à la manche 1.');
  assert.equal(manches.blocage(partieManches('bas', {}, [{ p1: 1, p2: 2, p3: 3 }, {}])), null);
});

test('manches : la fin est atteinte dès qu’un total touche le seuil', () => {
  assert.equal(manches.finAtteinte(partieManches('bas', { seuil: 66 }, [{ p1: 40, p2: 5, p3: 0 }, { p1: 25, p2: 1, p3: 3 }])), false);
  assert.equal(manches.finAtteinte(partieManches('bas', { seuil: 66 }, [{ p1: 40, p2: 5, p3: 0 }, { p1: 26, p2: 1, p3: 3 }])), true);
  assert.equal(manches.finAtteinte(partieManches('bas', { seuil: 66 }, [{ p1: 70, p2: 5 }])), false, 'manche incomplète');
});

test('manches : la fin est atteinte après le nombre de manches prévu', () => {
  const regle = { nbManches: 2 };
  assert.equal(manches.finAtteinte(partieManches('haut', regle, [{ p1: 1, p2: 2, p3: 3 }])), false);
  assert.equal(manches.finAtteinte(partieManches('haut', regle, [{ p1: 1, p2: 2, p3: 3 }, { p1: 1, p2: 2, p3: 3 }])), true);
});

test('manches : le nombre de manches se change en cours de partie, sans descendre sous les manches déjà jouées', () => {
  assert.equal(manches.minManches(partieManches('haut', { nbManches: 4 }, [{}])), 1);
  assert.equal(manches.minManches(partieManches('haut', { nbManches: 4 }, [{ p1: 1, p2: 2, p3: 3 }, { p1: 4 }])), 2, 'une manche commencée compte');
  const p = partieManches('haut', { nbManches: 4 }, [{ p1: 1, p2: 2, p3: 3 }, { p1: 4, p2: 5, p3: 6 }, {}]);
  assert.equal(manches.minManches(p), 2);
  assert.equal(manches.finAtteinte(p), false);
  p.detail.regle.nbManches = 2;
  assert.equal(manches.finAtteinte(p), true, 'ramené à deux manches : la partie est finie');
});

test('manches : sans seuil ni nombre de manches, la fin n’est jamais annoncée', () => {
  assert.equal(manches.finAtteinte(partieManches('haut', {}, [{ p1: 900, p2: 2, p3: 3 }])), false);
});

test('manches : le résultat classe selon le sens du jeu', () => {
  const r = manches.resultat(partieManches('bas', { seuil: 66 }, [{ p1: 40, p2: 5, p3: 9 }, { p1: 30, p2: 1, p3: 3 }, {}]));
  assert.deepEqual(r, { scores: { p1: 70, p2: 6, p3: 12 }, rangs: { p1: 3, p2: 1, p3: 2 }, vainqueurs: ['p2'] });
  assert.throws(() => manches.resultat(partieManches('bas', {}, [{ p1: 1 }])), (e) => e.code === 'scores-manquants');
});

test('manches : « en tête » désigne les meilleurs totaux, personne tant que rien n’est joué', () => {
  assert.deepEqual(manches.enTete(partieManches('bas', {}, [{}])), []);
  assert.deepEqual(manches.enTete(partieManches('bas', {}, [{ p1: 4, p2: 4, p3: 9 }])), ['p1', 'p2']);
  assert.deepEqual(manches.enTete(partieManches('haut', {}, [{ p1: 4, p2: 4, p3: 9 }])), ['p3']);
});

// --- Piste de score ---

const LIGNES = [{ id: 'routes', nom: 'Routes' }, { id: 'champs', nom: 'Champs' }, { id: 'malus', nom: 'Malus', moins: true }];
const partiePiste = (ajouts, final = {}, regle = { lignes: LIGNES }) => partie('haut', { regle, ajouts, final });

test('piste : au départ, aucun ajout et aucun décompte final', () => {
  assert.deepEqual(piste.depart({ lignes: LIGNES }), { regle: { lignes: LIGNES }, ajouts: [], final: {} });
});

test('piste : le score courant additionne les ajouts de chacun', () => {
  const p = partiePiste([{ p: 'p1', n: 8 }, { p: 'p2', n: 3 }, { p: 'p1', n: -2 }]);
  assert.deepEqual(piste.courant(p), { p1: 6, p2: 3, p3: 0 });
  assert.equal(piste.dernier(p, 'p1'), -2);
  assert.equal(piste.dernier(p, 'p3'), null);
});

test('piste : le total ajoute les lignes du décompte final, une ligne « moins » se retranche', () => {
  const p = partiePiste([{ p: 'p1', n: 60 }, { p: 'p2', n: 50 }], { routes: { p1: 3, p2: 5 }, champs: { p1: 9 }, malus: { p2: 4 } });
  assert.deepEqual(piste.totaux(p), { p1: 72, p2: 51, p3: 0 });
});

test('piste : une case vide du décompte final compte zéro, la partie peut se terminer', () => {
  const p = partiePiste([{ p: 'p1', n: 60 }]);
  assert.equal(piste.blocage(p), null);
  assert.deepEqual(piste.resultat(p).scores, { p1: 60, p2: 0, p3: 0 });
  assert.deepEqual(piste.resultat(p).vainqueurs, ['p1']);
});

test('piste : rien n’est marqué, la partie ne peut pas se terminer', () => {
  assert.equal(piste.blocage(partiePiste([])), 'Aucun point n’est encore marqué.');
  assert.equal(piste.blocage(partiePiste([], { routes: { p1: 2 } })), null);
});

test('piste : avec un seuil, les joueurs qui l’ont atteint sont signalés', () => {
  const p = partiePiste([{ p: 'p1', n: 480 }, { p: 'p2', n: 510 }], {}, { seuil: 500 });
  assert.deepEqual(piste.auSeuil(p), ['p2']);
  assert.deepEqual(piste.auSeuil(partiePiste([{ p: 'p1', n: 480 }])), [], 'pas de seuil dans la règle');
});

// --- Course à un seuil ---

const partieSeuil = (points, valeur = 10) => partie('haut', { regle: { seuil: valeur }, points });

test('seuil : au départ, personne n’a de point', () => {
  assert.deepEqual(seuil.depart({ seuil: 10 }), { regle: { seuil: 10 }, points: {} });
  assert.deepEqual(seuil.points(partieSeuil({ p2: 3 })), { p1: 0, p2: 3, p3: 0 });
});

test('seuil : un pas ajoute ou retire un point, sans descendre sous zéro', () => {
  assert.equal(seuil.apres(partieSeuil({ p1: 3 }), 'p1', 1), 4);
  assert.equal(seuil.apres(partieSeuil({ p1: 3 }), 'p1', -1), 2);
  assert.equal(seuil.apres(partieSeuil({}), 'p1', -1), 0);
});

test('seuil : ceux qui ont atteint le seuil sont signalés', () => {
  assert.deepEqual(seuil.atteint(partieSeuil({ p1: 7, p2: 10, p3: 11 })), ['p2', 'p3']);
  assert.deepEqual(seuil.atteint(partieSeuil({ p1: 7 })), []);
});

test('seuil : la partie se termine même avant le seuil, mais pas à zéro partout', () => {
  assert.equal(seuil.blocage(partieSeuil({})), 'Aucun point n’est encore marqué.');
  assert.equal(seuil.blocage(partieSeuil({ p1: 2 })), null);
  assert.deepEqual(seuil.resultat(partieSeuil({ p1: 7, p2: 10, p3: 5 })), { scores: { p1: 7, p2: 10, p3: 5 }, rangs: { p1: 2, p2: 1, p3: 3 }, vainqueurs: ['p2'] });
});

// --- Feuille à catégories ---

const partieCategories = (cases, sens = 'haut') => partie(sens, { regle: { lignes: LIGNES }, cases });

test('catégories : au départ, aucune case n’est remplie', () => {
  assert.deepEqual(categories.depart({ lignes: LIGNES }), { regle: { lignes: LIGNES }, cases: {} });
});

test('catégories : le total additionne les lignes, une ligne « moins » se retranche', () => {
  const p = partieCategories({ routes: { p1: 38, p2: 31 }, champs: { p1: 7 }, malus: { p1: 5, p2: 1 } });
  assert.deepEqual(categories.totaux(p), { p1: 40, p2: 30, p3: 0 });
});

test('catégories : un joueur sans aucune case remplie bloque la fin', () => {
  assert.equal(categories.blocage(partieCategories({})), '3 joueurs n’ont encore aucun point saisi.');
  assert.equal(categories.blocage(partieCategories({ routes: { p1: 3, p2: 0 } })), 'Un joueur n’a encore aucun point saisi.');
  assert.equal(categories.blocage(partieCategories({ routes: { p1: 3, p2: 0 }, champs: { p3: 2 } })), null);
});

test('catégories : le résultat classe selon le sens du jeu', () => {
  const r = categories.resultat(partieCategories({ routes: { p1: 3, p2: 9, p3: 9 } }));
  assert.deepEqual(r, { scores: { p1: 3, p2: 9, p3: 9 }, rangs: { p1: 3, p2: 1, p3: 1 }, vainqueurs: ['p2', 'p3'] });
  assert.throws(() => categories.resultat(partieCategories({})), (e) => e.code === 'scores-manquants');
});

// --- Score commun ---

const BAREME = { max: 25, paliers: [{ min: 0, nom: 'Timide' }, { min: 6, nom: 'Correct' }, { min: 21, nom: 'Superbe' }, { min: 25, nom: 'Parfait' }] };
const partieCommune = (score, regle = BAREME) => partie('commun', { regle, score }, 2);

test('commun : au départ, le score n’est pas saisi', () => {
  assert.deepEqual(commun.depart(BAREME), { regle: BAREME, score: null });
  assert.equal(commun.blocage(partieCommune(null)), 'Saisis le score commun.');
});

test('commun : le palier atteint est le plus haut dont le minimum est franchi', () => {
  assert.equal(commun.palier(partieCommune(0)), 0);
  assert.equal(commun.palier(partieCommune(20)), 1);
  assert.equal(commun.palier(partieCommune(21)), 2);
  assert.equal(commun.palier(partieCommune(25)), 3);
  assert.equal(commun.palier(partieCommune(null)), -1);
  assert.equal(commun.palier(partieCommune(12, {})), -1, 'jeu sans barème');
});

test('commun : les bornes de chaque palier s’écrivent d’après le suivant et le maximum', () => {
  assert.deepEqual(commun.bornes(BAREME), ['0 à 5', '6 à 20', '21 à 24', '25']);
  assert.deepEqual(commun.bornes({ paliers: [{ min: 0, nom: 'A' }, { min: 10, nom: 'B' }] }), ['0 à 9', '10 et plus']);
});

test('commun : un score au-dessus du maximum est refusé', () => {
  assert.equal(commun.blocage(partieCommune(26)), 'Le score ne dépasse pas 25.');
  assert.equal(commun.blocage(partieCommune(25)), null);
});

test('commun : le résultat attribue le score à tous, sans rang ni vainqueur', () => {
  assert.deepEqual(commun.resultat(partieCommune(21)), { scores: { p1: 21, p2: 21 }, rangs: {}, vainqueurs: [] });
});

// --- Aiguillage ---

test('un jeu du catalogue reçoit le gabarit de sa fiche, sinon le total de fin de partie', () => {
  assert.equal(moduleDuJeu({ id: 'x', gabarit: 'manches' }).id, 'manches');
  assert.equal(moduleDuJeu({ id: 'x' }).id, 'total');
  assert.equal(moduleDuJeu({ id: 'x', gabarit: 'inconnu' }).id, 'total');
  assert.equal(moduleDuJeu({ id: 'skyjo', gabarit: 'manches' }).id, 'skyjo', 'l’écran sur mesure passe avant');
});

test('une partie enregistrée retrouve le gabarit avec lequel elle a été jouée', () => {
  assert.equal(moduleDe({ module: 'piste' }).id, 'piste');
  assert.equal(moduleDe({ module: 'total' }).id, 'total');
  assert.equal(moduleDe({ module: 'disparu' }).id, 'total');
});

test('le départ d’une partie embarque la règle du jeu', () => {
  const { module, detail } = departDuJeu({ id: 'x', gabarit: 'seuil', seuil: { 2: 15, defaut: 10 } }, 2);
  assert.equal(module.id, 'seuil');
  assert.deepEqual(detail, { regle: { seuil: 15 }, points: {} });
  assert.deepEqual(departDuJeu({ id: 'x' }, 3).detail, { scores: {} });
});

test('le rappel d’un jeu à fiche vérifiée est celui de la fiche', () => {
  assert.deepEqual(rappelDuJeu({ id: 'x', gabarit: 'manches', rappel: ['Ligne à nous.'], source: 'règle de l’éditeur' }), { verifie: true, lignes: ['Ligne à nous.'] });
  assert.deepEqual(rappelDuJeu({ id: 'x', decompte: 'Aide-mémoire' }), { verifie: false, lignes: ['Aide-mémoire'] });
});

// --- Contrôle des fiches du catalogue ---

import { readFileSync } from 'node:fs';
import { controleFiche } from '../js/gabarits/regle.js';

test('une fiche complète passe le contrôle', () => {
  assert.deepEqual(controleFiche({ id: 'x', sens: 'bas', gabarit: 'manches', seuil: 66 }), []);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut' }), [], 'sans gabarit : total de fin de partie');
});

test('le contrôle signale ce qui manque à un gabarit', () => {
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'zzz' }), ['gabarit inconnu : zzz']);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'seuil' }), ['seuil manquant']);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'categories' }), ['lignes manquantes']);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'commun' }), ['un score commun demande le sens « commun »']);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'commun', gabarit: 'manches' }), ['un jeu coopératif demande le gabarit « commun »']);
});

test('le contrôle signale des lignes ou des paliers mal formés', () => {
  const lignes = [{ id: 'a', nom: 'A' }, { id: 'a', nom: 'B' }, { id: 'c' }];
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'categories', lignes }), ['ligne en double : a', 'ligne sans nom : c']);
  const paliers = [{ min: 6, nom: 'B' }, { min: 0, nom: 'A' }];
  assert.deepEqual(controleFiche({ id: 'x', sens: 'commun', gabarit: 'commun', paliers }), ['paliers à ranger du plus bas au plus haut']);
  assert.deepEqual(controleFiche({ id: 'x', sens: 'haut', gabarit: 'seuil', seuil: { 2: 15 } }), ['seuil sans valeur par défaut']);
});

test('toutes les fiches du catalogue passent le contrôle', () => {
  const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
  const soucis = catalogue.flatMap((jeu) => controleFiche(jeu).map((s) => `${jeu.id} : ${s}`));
  assert.deepEqual(soucis, []);
});

test('les cinq jeux d’essai de l’étape 6 ont leur gabarit', () => {
  const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
  const gabarit = (id) => catalogue.find((j) => j.id === id).gabarit;
  assert.deepEqual(['6-qui-prend', 'carcassonne', 'catan', 'wingspan', 'hanabi'].map(gabarit), ['manches', 'piste', 'seuil', 'categories', 'commun']);
});

test('un seuil « à dépasser » ne termine la partie qu\'au-delà du seuil', () => {
  assert.deepEqual(regleDuJeu({ id: 'x', gabarit: 'manches', seuil: 66, depasse: true }, 4), { seuil: 66, depasse: true });
  assert.equal(regleDuJeu({ id: 'x', gabarit: 'manches', depasse: true }, 4).depasse, undefined);
  const pile = partieManches('bas', { seuil: 66, depasse: true }, [{ p1: 66, p2: 5, p3: 0 }, {}]);
  assert.equal(manches.finAtteinte(pile), false);
  const dessus = partieManches('bas', { seuil: 66, depasse: true }, [{ p1: 67, p2: 5, p3: 0 }, {}]);
  assert.equal(manches.finAtteinte(dessus), true);
  const sans = partieManches('bas', { seuil: 66 }, [{ p1: 66, p2: 5, p3: 0 }, {}]);
  assert.equal(manches.finAtteinte(sans), true);
});

test('un nombre de manches qui dépend du nombre de joueurs se résout au lancement (When I Dream)', () => {
  const jeu = { id: 'x', sens: 'haut', gabarit: 'manches', nbManches: { 4: 4, 5: 5, defaut: 6 } };
  assert.equal(regleDuJeu(jeu, 5).nbManches, 5);
  assert.equal(regleDuJeu(jeu, 9).nbManches, 6);
  assert.deepEqual(controleFiche(jeu), []);
  assert.deepEqual(controleFiche({ ...jeu, nbManches: { 4: 4 } }), ['nombre de manches sans valeur par défaut']);
});
