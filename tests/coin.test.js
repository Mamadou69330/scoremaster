// Étape 12, famille 7 : Fire in the Lake et Liberty or Death (série COIN) sur le socle des portefeuilles
// (js/jeux/singuliers.js). On tape les valeurs du plateau une fois, chacun prend sa ou ses factions, l'app calcule la
// marge de victoire de chaque faction par sa formule. Règles relues sur rulespal.com le 1er janvier 2027 ; l'exemple
// chiffré de Liberty or Death est rejoué ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SINGULIERS, fireInTheLake, libertyOrDeath, margesFire, margesLiberty } from '../js/jeux/singuliers.js';
import { moduleDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const ids = (n) => table(n).map((p) => p.id);

// Une partie en écriture courte : les valeurs du plateau, puis les factions de chaque joueur.
function jouer(jeu, plateau, ...camps) {
  const n = camps.length;
  let d = jeu.depart({}, n);
  for (const [t, v] of Object.entries(plateau)) d = jeu.fixerCours(d, t, v);
  camps.forEach((factions, i) => { for (const f of factions) ({ detail: d } = jeu.basculer(d, ids(n), `p${i + 1}`, 'factions', f)); });
  return { participants: table(n), detail: d };
}

// États-Unis +3, ARVN -2, NVA +1, VC -4.
const FL = { soutien: 30, dispo: 23, coin: 28, patronage: 20, nva: 12, basesNva: 7, opposition: 25, basesVc: 6 };
// L'exemple de la règle : Britanniques +1, Patriotes +4, Français -1, Indiens -4.
const LD = { soutien: 24, opposition: 27, pertesBrit: 12, pertesReb: 16, forts: 6, villages: 8, traite: 1 };

test('COIN : les deux jeux ont leur fiche au catalogue et leur module, sur l’écran des portefeuilles', () => {
  assert.deepEqual(SINGULIERS.map((j) => j.id).slice(-2), ['fire-in-the-lake', 'liberty-or-death']);
  for (const j of [fireInTheLake, libertyOrDeath]) {
    const jeu = fiche(j.id);
    assert.equal(moduleDuJeu(jeu), j, j.id);
    assert.deepEqual(j.joueurs, [1, 4], j.id);
    assert.equal(jeu.gabarit, undefined, `${j.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${j.id} : la fiche ne garde pas de lignes`);
    assert.ok(jeu.theme?.fond, `${j.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 3, j.id);
    assert.deepEqual(optionsDuJeu(jeu), [], j.id);
  }
  assert.equal(refusTablee(fiche('fire-in-the-lake'), table(5)), 'Fire in the Lake se joue de 1 à 4 joueurs.');
});

// --- Fire in the Lake ---

test('Fire in the Lake : la marge de chaque faction par sa formule', () => {
  assert.deepEqual(margesFire(FL), { us: 30 + 23 - 50, arvn: 28 + 20 - 50, nva: 12 + 7 - 18, vc: 25 + 6 - 35 });
  assert.deepEqual(margesFire(FL), { us: 3, arvn: -2, nva: 1, vc: -4 });
});

test('Fire in the Lake : une marge ne se calcule que si ses deux valeurs sont saisies', () => {
  assert.deepEqual(margesFire({ soutien: 30, dispo: 23, coin: 28 }), { us: 3, arvn: null, nva: null, vc: null });
  assert.deepEqual(margesFire({}), { us: null, arvn: null, nva: null, vc: null });
});

test('Fire in the Lake : huit valeurs à lire sur le plateau, le patronage s’arrête à 75', () => {
  const d = fireInTheLake.depart({}, 4);
  assert.deepEqual(fireInTheLake.titres(d).map((t) => t.id), ['soutien', 'dispo', 'coin', 'patronage', 'nva', 'basesNva', 'opposition', 'basesVc']);
  assert.equal(fireInTheLake.maxCours(d, 'patronage'), 75);
  assert.equal(fireInTheLake.maxCours(d, 'soutien'), 99);
});

test('Fire in the Lake : à quatre, chacun marque la marge de sa faction, la plus haute gagne', () => {
  const p = jouer(fireInTheLake, FL, ['us'], ['arvn'], ['nva'], ['vc']);
  assert.equal(fireInTheLake.blocage(p), null);
  assert.deepEqual(fireInTheLake.totaux(p), { p1: 3, p2: -2, p3: 1, p4: -4 });
  assert.deepEqual(fireInTheLake.bonus(p, 'p2'), [{ nom: 'Marge : ARVN', points: -2 }]);
  assert.equal(fireInTheLake.gagnants(p), null, 'aucune faction sans joueur : le classement ordinaire');
  const r = fireInTheLake.resultat(p);
  assert.deepEqual(r.scores, { p1: 3, p2: -2, p3: 1, p4: -4 });
  assert.deepEqual(r.rangs, { p1: 1, p2: 3, p3: 2, p4: 4 });
  assert.deepEqual(r.vainqueurs, ['p1']);
  assert.equal(fireInTheLake.sort(p, 'p1'), null, 'une seule faction, rien à préciser');
});

test('Fire in the Lake : à égalité, le VC passe devant l’ARVN, puis la NVA, puis les États-Unis', () => {
  // États-Unis +3, ARVN +3, NVA +3, VC +3.
  const p = jouer(fireInTheLake, { ...FL, patronage: 25, nva: 14, opposition: 32 }, ['us'], ['arvn'], ['nva'], ['vc']);
  assert.deepEqual(fireInTheLake.totaux(p), { p1: 3, p2: 3, p3: 3, p4: 3 });
  const r = fireInTheLake.resultat(p);
  assert.deepEqual(r.rangs, { p1: 4, p2: 2, p3: 3, p4: 1 });
  assert.deepEqual(r.vainqueurs, ['p4']);
});

test('Fire in the Lake : qui mène deux factions ne marque que la plus faible de ses deux marges', () => {
  const p = jouer(fireInTheLake, FL, ['us', 'arvn'], ['nva', 'vc']);
  assert.deepEqual(fireInTheLake.totaux(p), { p1: -2, p2: -4 });
  assert.deepEqual(fireInTheLake.bonus(p, 'p1'), [{ nom: 'Marge : ARVN', points: -2 }]);
  assert.equal(fireInTheLake.sort(p, 'p1'), 'Compte la plus faible (États-Unis +3)');
  assert.equal(fireInTheLake.sort(p, 'p2'), 'Compte la plus faible (NVA +1)');
  assert.deepEqual(fireInTheLake.resultat(p).vainqueurs, ['p1']);
});

test('Fire in the Lake : une faction sans joueur qui a la meilleure marge, ou l’égale, fait perdre tout le monde', () => {
  // États-Unis et VC joués ; la NVA, sans joueur, reste derrière les États-Unis : le classement ordinaire.
  const devant = jouer(fireInTheLake, FL, ['us'], ['vc']);
  assert.equal(fireInTheLake.gagnants(devant), null);
  assert.deepEqual(fireInTheLake.resultat(devant).vainqueurs, ['p1']);
  // La NVA monte à +3, comme les États-Unis : l'égalité va à la faction sans joueur.
  const egal = jouer(fireInTheLake, { ...FL, nva: 14 }, ['us'], ['vc']);
  assert.deepEqual(fireInTheLake.gagnants(egal), []);
  const r = fireInTheLake.resultat(egal);
  assert.deepEqual(r.vainqueurs, []);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1 });
  assert.equal(fireInTheLake.sort(egal, 'p1'), 'Battu par la NVA (sans joueur)');
  assert.equal(fireInTheLake.sort(egal, 'p2'), 'Battu par la NVA (sans joueur)');
});

test('Fire in the Lake : seul avec deux factions, on gagne en battant les deux factions sans joueur', () => {
  const perdu = jouer(fireInTheLake, FL, ['us', 'arvn']);
  assert.deepEqual(fireInTheLake.totaux(perdu), { p1: -2 });
  assert.deepEqual(fireInTheLake.resultat(perdu).vainqueurs, []);
  assert.equal(fireInTheLake.sort(perdu, 'p1'), 'Battu par la NVA (sans joueur)');
  const gagne = jouer(fireInTheLake, { ...FL, patronage: 26 }, ['us', 'arvn']);
  assert.deepEqual(fireInTheLake.totaux(gagne), { p1: 3 });
  assert.deepEqual(fireInTheLake.resultat(gagne).vainqueurs, ['p1']);
  assert.equal(fireInTheLake.sort(gagne, 'p1'), 'Compte la plus faible (ARVN +4)');
});

test('Fire in the Lake : à marges égales, un joueur à deux factions garde la mieux placée en cas d’égalité', () => {
  // États-Unis +3 et ARVN +3 pour p1 ; NVA +3 pour p2 : l'ARVN passe devant la NVA.
  const p = jouer(fireInTheLake, { ...FL, patronage: 25, nva: 14, opposition: 20 }, ['us', 'arvn'], ['nva'], ['vc']);
  assert.deepEqual(fireInTheLake.bonus(p, 'p1'), [{ nom: 'Marge : ARVN', points: 3 }]);
  assert.deepEqual(fireInTheLake.resultat(p).rangs, { p1: 1, p2: 2, p3: 3 });
});

test('Fire in the Lake : il faut une faction par joueur, puis toutes les valeurs du plateau', () => {
  const sansFaction = jouer(fireInTheLake, FL, ['us'], []);
  assert.equal(fireInTheLake.blocage(sansFaction), 'Il manque la faction d’un joueur.');
  const { patronage, ...reste } = FL;
  const sansValeur = jouer(fireInTheLake, reste, ['us'], ['arvn']);
  assert.equal(fireInTheLake.blocage(sansValeur), 'Il manque une valeur du plateau : Patronage.');
  assert.deepEqual(fireInTheLake.bonus(sansValeur, 'p2'), [], 'pas de marge tant qu’il manque une de ses valeurs');
  assert.equal(fireInTheLake.gagnants(sansValeur), null);
});

test('Fire in the Lake : une faction n’a qu’un joueur, un joueur peut en mener deux', () => {
  const p = jouer(fireInTheLake, FL, ['us', 'arvn'], ['nva']);
  assert.deepEqual(fireInTheLake.jetons(p.detail, 'p1', 'factions'), ['us', 'arvn']);
  const suite = fireInTheLake.basculer(p.detail, ids(2), 'p2', 'factions', 'arvn');
  assert.equal(suite.repris, 'p1');
  assert.deepEqual(fireInTheLake.jetons(suite.detail, 'p1', 'factions'), ['us']);
  assert.deepEqual(fireInTheLake.jetons(suite.detail, 'p2', 'factions'), ['arvn', 'nva']);
});

test('Fire in the Lake : l’onglet du plateau écrit les marges, qui les mène, et celles qui dépassent leur seuil', () => {
  const p = jouer(fireInTheLake, FL, ['us'], ['arvn', 'vc']);
  assert.deepEqual(fireInTheLake.tableau(p), [
    { nom: 'États-Unis', points: 3, id: 'p1', note: 'seuil dépassé' },
    { nom: 'ARVN', points: -2, id: 'p2', note: null },
    { nom: 'NVA', points: 1, id: null, note: 'seuil dépassé' },
    { nom: 'VC', points: -4, id: 'p2', note: null },
  ]);
  const debut = jouer(fireInTheLake, { soutien: 30, dispo: 20 }, ['us'], ['arvn']);
  assert.deepEqual(fireInTheLake.tableau(debut), [{ nom: 'États-Unis', points: 0, id: 'p1', note: null }]);
});

// --- Liberty or Death ---

test('Liberty or Death : l’exemple de la règle donne +1, +4, -1 et -4', () => {
  assert.deepEqual(margesLiberty(LD), { britanniques: 1, patriotes: 4, francais: -1, indiens: -4 });
});

test('Liberty or Death : une marge ne se calcule que si toutes ses valeurs sont saisies', () => {
  assert.deepEqual(margesLiberty({ soutien: 24, opposition: 27, pertesBrit: 12, pertesReb: 16 }), { britanniques: 1, patriotes: null, francais: null, indiens: null });
  assert.deepEqual(margesLiberty({ soutien: 24, opposition: 27, pertesBrit: 12, pertesReb: 16, traite: 0 }).francais, -1);
});

test('Liberty or Death : sept valeurs à lire sur le plateau, le traité d’alliance vaut 0 ou 1', () => {
  const d = libertyOrDeath.depart({}, 4);
  assert.deepEqual(libertyOrDeath.titres(d).map((t) => t.id), ['soutien', 'opposition', 'pertesBrit', 'pertesReb', 'forts', 'villages', 'traite']);
  assert.equal(libertyOrDeath.maxCours(d, 'traite'), 1);
  assert.equal(libertyOrDeath.maxCours(d, 'soutien'), 99);
  const traite = libertyOrDeath.titre(d, 'traite');
  assert.equal(traite.ecrit(1), 'Oui');
  assert.equal(traite.ecrit(0), 'Non');
});

test('Liberty or Death : à quatre, l’exemple de la règle classe Patriotes, Britanniques, Français, Indiens', () => {
  const p = jouer(libertyOrDeath, LD, ['britanniques'], ['patriotes'], ['francais'], ['indiens']);
  assert.equal(libertyOrDeath.blocage(p), null);
  const r = libertyOrDeath.resultat(p);
  assert.deepEqual(r.scores, { p1: 1, p2: 4, p3: -1, p4: -4 });
  assert.deepEqual(r.rangs, { p1: 2, p2: 1, p3: 3, p4: 4 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(libertyOrDeath.hors(p), []);
});

test('Liberty or Death : à égalité, les Patriotes passent devant les Britanniques, les Français puis les Indiens', () => {
  const p = jouer(libertyOrDeath, { soutien: 25, opposition: 25, pertesBrit: 10, pertesReb: 10, forts: 5, villages: 8, traite: 1 }, ['britanniques'], ['patriotes'], ['francais'], ['indiens']);
  assert.deepEqual(libertyOrDeath.totaux(p), { p1: 0, p2: 0, p3: 0, p4: 0 });
  assert.deepEqual(libertyOrDeath.resultat(p).rangs, { p1: 2, p2: 1, p3: 3, p4: 4 });
});

test('Liberty or Death : sans traité d’alliance, les Français finissent derniers quelle que soit leur marge', () => {
  // Français +17, Patriotes +4, Indiens -4, Britanniques -17.
  const plateau = { ...LD, pertesBrit: 30 };
  const avec = jouer(libertyOrDeath, plateau, ['britanniques'], ['patriotes'], ['francais'], ['indiens']);
  assert.deepEqual(libertyOrDeath.resultat(avec).rangs, { p1: 4, p2: 2, p3: 1, p4: 3 });
  const sans = jouer(libertyOrDeath, { ...plateau, traite: 0 }, ['britanniques'], ['patriotes'], ['francais'], ['indiens']);
  assert.deepEqual(libertyOrDeath.hors(sans), ['p3']);
  const r = libertyOrDeath.resultat(sans);
  assert.deepEqual(r.scores, { p1: -17, p2: 4, p3: 17, p4: -4 });
  assert.deepEqual(r.rangs, { p1: 3, p2: 1, p3: 4, p4: 2 });
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.equal(libertyOrDeath.sort(sans, 'p3'), 'Dernier : traité d’alliance non signé');
});

test('Liberty or Death : Patriotes et Français dans la même main, sans traité : la marge des Français compte, dernière', () => {
  const p = jouer(libertyOrDeath, { ...LD, pertesBrit: 30, traite: 0 }, ['britanniques', 'indiens'], ['patriotes', 'francais']);
  assert.deepEqual(libertyOrDeath.hors(p), ['p2']);
  assert.deepEqual(libertyOrDeath.bonus(p, 'p2'), [{ nom: 'Marge : Français', points: 17 }]);
  // Britanniques -17, Indiens -4 : la plus faible des deux.
  assert.deepEqual(libertyOrDeath.totaux(p), { p1: -17, p2: 17 });
  assert.deepEqual(libertyOrDeath.resultat(p).vainqueurs, ['p1']);
});

test('Liberty or Death : des Français sans joueur et sans traité ne battent personne ; avec le traité, ils l’emportent', () => {
  const plateau = { ...LD, pertesBrit: 30 };
  const sans = jouer(libertyOrDeath, { ...plateau, traite: 0 }, ['britanniques'], ['patriotes'], ['indiens']);
  assert.equal(libertyOrDeath.gagnants(sans), null);
  assert.deepEqual(libertyOrDeath.resultat(sans).vainqueurs, ['p2']);
  const avec = jouer(libertyOrDeath, plateau, ['britanniques'], ['patriotes'], ['indiens']);
  assert.deepEqual(libertyOrDeath.gagnants(avec), []);
  assert.equal(libertyOrDeath.sort(avec, 'p2'), 'Battu par les Français (sans joueur)');
});

test('Liberty or Death : l’onglet du plateau écrit les marges et dit quelles factions remplissent leurs conditions de victoire', () => {
  const exemple = jouer(libertyOrDeath, LD, ['britanniques', 'indiens'], ['patriotes']);
  assert.deepEqual(libertyOrDeath.tableau(exemple), [
    { nom: 'Britanniques', points: 1, id: 'p1', note: null },
    { nom: 'Patriotes', points: 4, id: 'p2', note: null },
    { nom: 'Français', points: -1, id: null, note: null },
    { nom: 'Indiens', points: -4, id: 'p1', note: null },
  ]);
  // Soutien 15 au-dessus de l'opposition ; les pertes rebelles dépassent les britanniques ; villages - 3 > forts.
  const hiver = jouer(libertyOrDeath, { soutien: 40, opposition: 25, pertesBrit: 12, pertesReb: 16, forts: 4, villages: 8, traite: 1 }, ['britanniques'], ['patriotes'], ['francais'], ['indiens']);
  assert.deepEqual(libertyOrDeath.tableau(hiver).map((l) => [l.nom, l.points, l.note]), [
    ['Britanniques', 19, 'conditions remplies'], ['Patriotes', -16, null], ['Français', -19, null], ['Indiens', 16, 'conditions remplies'],
  ]);
  // Un écart de 10 tout juste ne suffit pas.
  const juste = jouer(libertyOrDeath, { soutien: 35, opposition: 25, pertesBrit: 12, pertesReb: 16, forts: 4, villages: 8, traite: 1 }, ['britanniques'], ['patriotes']);
  assert.deepEqual(libertyOrDeath.tableau(juste).map((l) => l.note), [null, null, null, null]);
  const sansTraite = jouer(libertyOrDeath, { ...LD, traite: 0 }, ['britanniques'], ['patriotes']);
  assert.equal(libertyOrDeath.tableau(sansTraite)[2].note, 'sans traité : derniers');
});

test('Liberty or Death : les Français ne remplissent leurs conditions qu’une fois le traité signé', () => {
  // Opposition 15 au-dessus du soutien, pertes britanniques au-dessus des rebelles.
  const plateau = { soutien: 20, opposition: 35, pertesBrit: 18, pertesReb: 10, forts: 6, villages: 8 };
  const avec = jouer(libertyOrDeath, { ...plateau, traite: 1 }, ['francais'], ['patriotes']);
  assert.deepEqual(libertyOrDeath.tableau(avec).map((l) => l.note), [null, 'conditions remplies', 'conditions remplies', null]);
  const sans = jouer(libertyOrDeath, { ...plateau, traite: 0 }, ['francais'], ['patriotes']);
  assert.deepEqual(libertyOrDeath.tableau(sans).map((l) => l.note), [null, 'conditions remplies', 'sans traité : derniers', null]);
});

test('COIN : la page de fin dit que la plus grande marge l’emporte', () => {
  assert.deepEqual(fireInTheLake.fin, { phrase: 'la plus grande marge l’emporte' });
  assert.deepEqual(libertyOrDeath.fin, { phrase: 'la plus grande marge l’emporte' });
});
