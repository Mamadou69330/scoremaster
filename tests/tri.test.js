// Tests du tri de A à Z et de la recherche de l'accueil.
// Lancer : npm test   (depuis le dossier scoremaster)
import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliser, cleDeTri, comparerJeux, grouperParLettre, chercher, tranches } from '../js/tri.js';

const jeu = (nom, en = '', alias = '') => ({ id: nom, nom, en, alias });
const noms = (liste) => liste.map((j) => j.nom);
const trier = (liste) => noms(liste.map((n) => jeu(n)).sort(comparerJeux));

test('normaliser retire la casse, les accents et la ponctuation', () => {
  assert.equal(normaliser('L’Âge de Pierre'), 'l age de pierre');
  assert.equal(normaliser("  Tzolk'in : Le Calendrier Maya "), 'tzolk in le calendrier maya');
  assert.equal(normaliser('6 qui prend !'), '6 qui prend');
  assert.equal(normaliser('Bärenpark'), 'barenpark');
});

test('un titre à article français se range à la lettre du mot suivant', () => {
  assert.equal(cleDeTri('Les Aventuriers du Rail').groupe, 'A');
  assert.equal(cleDeTri("L'Âge de Pierre").groupe, 'A');
  assert.equal(cleDeTri('L’Île des Chats').groupe, 'I');
  assert.equal(cleDeTri('Le Havre').groupe, 'H');
  assert.equal(cleDeTri('La Granja').groupe, 'G');
});

test('« The » est ignoré comme un article', () => {
  assert.equal(cleDeTri('The Island').groupe, 'I');
  assert.equal(cleDeTri('The Gallerist').groupe, 'G');
});

test('ce qui n’est pas un article français ni « The » reste en tête du titre', () => {
  assert.equal(cleDeTri('À la Recherche de la Planète X').groupe, 'A');
  assert.equal(cleDeTri('Las Vegas').groupe, 'L');
  assert.equal(cleDeTri('El Grande').groupe, 'E');
  assert.equal(cleDeTri('Lanterns').groupe, 'L');
  assert.equal(cleDeTri('Les').groupe, 'L');
});

test('une lettre accentuée se range à sa lettre de base', () => {
  assert.equal(cleDeTri('Râ').groupe, 'R');
  assert.equal(cleDeTri('Ca$h ’n Guns').groupe, 'C');
});

test('un titre qui commence par un chiffre va dans le groupe #, avec sa valeur', () => {
  assert.deepEqual([cleDeTri('6 qui prend !').groupe, cleDeTri('6 qui prend !').nombre], ['#', 6]);
  assert.deepEqual([cleDeTri('7 Wonders Duel').groupe, cleDeTri('7 Wonders Duel').nombre], ['#', 7]);
  assert.deepEqual([cleDeTri('10 000').groupe, cleDeTri('10 000').nombre], ['#', 10000]);
});

test('le groupe # se trie par valeur, puis par la suite du titre', () => {
  assert.deepEqual(
    trier(['10 000', '7 Wonders Duel', '7 Wonders', '6 qui prend !', '7 Wonders Architects']),
    ['6 qui prend !', '7 Wonders', '7 Wonders Architects', '7 Wonders Duel', '10 000']);
});

test('le groupe # passe avant la lettre A', () => {
  assert.deepEqual(trier(['Abyss', '10 000', 'Zooloretto']), ['10 000', 'Abyss', 'Zooloretto']);
});

test('l’ordre de A à Z ignore articles, accents, casse et espaces (ordre de la maquette validée)', () => {
  assert.deepEqual(
    trier(['Alhambra', 'Alchimistes', 'À la Recherche de la Planète X', 'Agricola', 'Age of Steam',
      "L'Âge de Pierre", 'Acquire', 'Abyss', 'Above and Below']),
    ['Above and Below', 'Abyss', 'Acquire', "L'Âge de Pierre", 'Age of Steam', 'Agricola',
      'À la Recherche de la Planète X', 'Alchimistes', 'Alhambra']);
});

test('un titre court passe avant ses déclinaisons', () => {
  assert.deepEqual(
    trier(['Azul : Pavillon d’Été', 'Azul', 'Azul : Les Vitraux de Sintra']),
    ['Azul', 'Azul : Les Vitraux de Sintra', 'Azul : Pavillon d’Été']);
  assert.deepEqual(trier(['Bärenpark', 'Barrage', 'SCOUT', 'Scrabble']), ['Bärenpark', 'Barrage', 'SCOUT', 'Scrabble']);
});

test('grouperParLettre rend les groupes dans l’ordre, # en premier, sans groupe vide', () => {
  const groupes = grouperParLettre(['Skyjo', 'Abyss', '7 Wonders', 'Les Aventuriers du Rail', 'Le Havre'].map((n) => jeu(n)));
  assert.deepEqual(groupes.map((g) => g.lettre), ['#', 'A', 'H', 'S']);
  assert.deepEqual(noms(groupes[1].jeux), ['Abyss', 'Les Aventuriers du Rail']);
});

const catalogue = [
  jeu('10 000', 'Dix Mille', '10000'), jeu('6 qui prend !', 'Take 5'), jeu("L'Âge de Pierre", 'Stone Age'),
  jeu('Les Aventuriers du Rail', 'Ticket to Ride'), jeu('Les Aventuriers du Rail : Europe', 'Ticket to Ride: Europe'),
  jeu('Château Combo', 'Castle Combo'), jeu('Isle of Skye', 'Isle of Skye: From Chieftain to King'),
  jeu('Skull King', 'Skull King'), jeu('Skyjo'),
];
const outils = [
  { id: 'tirage', nom: 'Tirage au sort' }, { id: 'des', nom: 'Lancer de dés' },
  { id: 'piece', nom: 'Pile ou face' }, { id: 'minuteur', nom: 'Minuteur' },
];

test('une recherche vide ne filtre rien', () => {
  assert.equal(chercher(catalogue, outils, '   '), null);
});

test('la recherche ignore les accents, la casse et l’article', () => {
  assert.deepEqual(noms(chercher(catalogue, outils, 'AGE de').jeux), ["L'Âge de Pierre"]);
  assert.deepEqual(noms(chercher(catalogue, outils, 'chateau').jeux), ['Château Combo']);
  assert.deepEqual(noms(chercher(catalogue, outils, "l'age").jeux), ["L'Âge de Pierre"]);
});

test('la recherche trouve un jeu par son titre anglais', () => {
  assert.deepEqual(noms(chercher(catalogue, outils, 'ticket').jeux),
    ['Les Aventuriers du Rail', 'Les Aventuriers du Rail : Europe']);
  assert.deepEqual(noms(chercher(catalogue, outils, 'stone').jeux), ["L'Âge de Pierre"]);
});

test('tous les mots saisis doivent se retrouver', () => {
  assert.deepEqual(noms(chercher(catalogue, outils, 'aventuriers europe').jeux), ['Les Aventuriers du Rail : Europe']);
});

test('« 10000 » et « dix mille » trouvent 10 000', () => {
  assert.deepEqual(noms(chercher(catalogue, outils, '10000').jeux), ['10 000']);
  assert.deepEqual(noms(chercher(catalogue, outils, 'dix mille').jeux), ['10 000']);
});

test('les titres qui commencent par la saisie passent avant ceux qui la contiennent', () => {
  assert.deepEqual(noms(chercher(catalogue, outils, 'sk').jeux), ['Skull King', 'Skyjo', 'Isle of Skye']);
});

test('les outils dont le nom correspond apparaissent aussi', () => {
  const r = chercher(catalogue, outils, 'des');
  assert.deepEqual(r.outils.map((o) => o.id), ['des']);
  assert.deepEqual(chercher(catalogue, outils, 'skyjo').outils, []);
});

test('une recherche sans résultat rend deux listes vides', () => {
  assert.deepEqual(chercher(catalogue, outils, 'zzz'), { jeux: [], outils: [] });
});

test('tranches : une première tranche courte, puis des tranches régulières, sans trou ni chevauchement', () => {
  assert.deepEqual(tranches(0, 48, 160), []);
  assert.deepEqual(tranches(30, 48, 160), [[0, 30]]);
  assert.deepEqual(tranches(48, 48, 160), [[0, 48]]);
  assert.deepEqual(tranches(400, 48, 160), [[0, 48], [48, 208], [208, 368], [368, 400]]);
  const t = tranches(951, 48, 160);
  assert.equal(t[0][0], 0); assert.equal(t.at(-1)[1], 951);
  for (let i = 1; i < t.length; i++) assert.equal(t[i][0], t[i - 1][1]);
});
