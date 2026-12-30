// Étape 12, famille 3 : Twilight Inscription, le décompte des quatre feuilles avec les objets du jeu, Mecatol Rex, les
// cartes Objectif et les guerres entre voisins (les 32 feuilles étant toutes différentes, elles ne sont pas dans l'app).
// Valeurs imprimées lues le 30 décembre 2026 sur les photos d'opinionatedgamers.com (feuilles 2A et 8A) et de
// theboardgameschronicle.com (Mecatol Rex des deux côtés, parties terminées), et sur les feuilles 1B de l'éditeur : piste
// de population, piste d'industrie, unités et guerres y sont les mêmes d'une feuille à l'autre. Règle : livret officiel
// polonais (Rebel) et rulespal.com. Les totaux écrits à la main sur ces feuilles servent de tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  twilightInscription as tw, FEUILLES, PISTE_POPULATION, INDUSTRIE, UNITES, OBJECTIFS, MECATOL, MECATOL_IA, PISTE_IA, ETAPES,
} from '../js/jeux/twilight-inscription.js';
import { moduleDuJeu, rappelDuJeu, optionsDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const ids = (n) => table(n).map((p) => p.id);
const partie = (n, detail) => ({ participants: table(n), detail });
// Joue une suite de gestes du module ; un geste refusé fait échouer le test.
function suite(d, ...coups) {
  for (const [nom, ...args] of coups) {
    const apres = tw[nom](d, ...args);
    assert.ok(apres, `geste refusé : ${nom} ${JSON.stringify(args)}`);
    d = apres;
  }
  return d;
}
const cercles = (id, rang, ...ks) => ks.map((k) => ['cercle', id, rang, k]);
const points = (d, id, n, feuille) => tw.decompte(d, id, ids(n))[feuille];

test('les valeurs imprimées : population, industrie, unités, Mecatol Rex, piste de l’IA', () => {
  assert.deepEqual(PISTE_POPULATION, [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4]);
  assert.deepEqual(INDUSTRIE.map((r) => [r.id, r.points]), [['conseil', [3, 4, 6]], ['rouge', [1, 3, 5]], ['bleu', [1, 3, 5]], ['jaune', [1, 3, 5]]]);
  assert.deepEqual(UNITES.map((u) => [u.id, u.max, u.points]), [['croiseurs', 4, 1], ['cuirasses', 4, 2], ['soleils', 2, 4]]);
  assert.deepEqual(MECATOL.map((m) => [m.points, m.votes]), [[7, 4], [5, 4], [3, 3], [2, 2], [2, 2], [2, 2], [2, 2], [2, 2]]);
  assert.deepEqual(MECATOL_IA.map((m) => [m.points, m.votes]), [[7, 3], [4, 2], [2, 1]]);
  assert.deepEqual(PISTE_IA, { 2: [1, 2, 3, 4, 5, 6, 7], 3: [2, 3, 4, 5, 7], 4: [2, 4, 5, 7, 9], 5: [4, 6, 8, 10] });
  assert.deepEqual(ETAPES, [2, 3, 4, 5]);
});

test('les cartes Objectif : trois par feuille, à 5 et 3, 7 et 4, 9 et 5 points', () => {
  assert.deepEqual(FEUILLES.map((x) => x.id), ['navigation', 'expansion', 'industrie', 'guerre']);
  for (const { id } of FEUILLES) assert.deepEqual(OBJECTIFS[id].map((o) => [o.premier, o.ensuite]), [[5, 3], [7, 4], [9, 5]], id);
  assert.equal(new Set(FEUILLES.flatMap(({ id }) => OBJECTIFS[id].map((o) => o.id))).size, 12);
});

test('Navigation : la feuille de Michal (partie à trois), 35 points et l’objectif : 40', () => {
  let d = suite(tw.depart(), ['compter', 'p1', 'systemes2', 5], ['compter', 'p1', 'systemes4', 2], ['relique', 'p1', 0, 6], ['relique', 'p1', 1, 4], ['conquerir', 'p1', false, 3]);
  assert.equal(points(d, 'p1', 3, 'navigation').feuille, 18 + 10 + 7);
  d = suite(d, ['choisirObjectif', 'navigation', 'prospecteur'], ['atteindre', 'p1', 'navigation', 'premier']);
  assert.deepEqual(points(d, 'p1', 3, 'navigation'), { objectif: 5, feuille: 35, total: 40 });
});

test('Navigation : la feuille solo de Michal, 32 points et 7 d’objectif : 39', () => {
  const d = suite(tw.depart(), ['compter', 'p1', 'systemes2', 4], ['compter', 'p1', 'systemes4', 2], ['relique', 'p1', 0, 3], ['relique', 'p1', 1, 6], ['conquerir', 'p1', false, 1],
    ['choisirObjectif', 'navigation', 'mercantiliste'], ['atteindre', 'p1', 'navigation', 'premier']);
  assert.deepEqual(points(d, 'p1', 1, 'navigation'), { objectif: 7, feuille: 32, total: 39 });
});

test('Expansion : la piste de population se remplit par le bas', () => {
  const pour = (n) => points(suite(tw.depart(), ['compter', 'p1', 'population', n]), 'p1', 3, 'expansion').feuille;
  assert.equal(pour(3), 3); // Michal, partie à trois
  assert.equal(pour(6), 8); // Michal, partie solo
  assert.equal(pour(14), 32);
  assert.equal(tw.compter(tw.depart(), 'p1', 'population', 15), null);
});

test('Industrie : les cercles de Michal (37), et un point par deux marchandises non dépensées', () => {
  let d = suite(tw.depart(), ...cercles('p1', 'conseil', 0, 1, 2), ...cercles('p1', 'rouge', 1, 2), ...cercles('p1', 'bleu', 1, 2), ...cercles('p1', 'jaune', 1, 2));
  assert.equal(points(d, 'p1', 3, 'industrie').feuille, 37);
  d = suite(d, ['compter', 'p1', 'marchandises', 7]);
  assert.equal(points(d, 'p1', 3, 'industrie').feuille, 40);
  d = suite(d, ['cercle', 'p1', 'conseil', 2]); // un second toucher efface le cercle
  assert.equal(points(d, 'p1', 3, 'industrie').feuille, 34);
  assert.equal(tw.cercle(d, 'p1', 'conseil', 3), null);
  assert.equal(tw.cercle(d, 'p1', 'vert', 0), null);
});

test('Guerre : la feuille de la Baronnie (solo), 12 d’unités, 11 de nœuds, 6 des dernières guerres : 29', () => {
  let d = suite(tw.depart(), ['compter', 'p1', 'croiseurs', 2], ['compter', 'p1', 'cuirasses', 3], ['compter', 'p1', 'soleils', 1], ['compter', 'p1', 'noeuds', 11]);
  for (const e of ETAPES) for (const f of tw.frontieres(d, ids(1))) d = suite(d, ['noterIssue', e, f.cle, f.gauche === 'p1' ? 'gauche' : 'droite']);
  assert.equal(points(d, 'p1', 1, 'guerre').feuille, 12 + 11 + 6);
  d = suite(d, ['choisirObjectif', 'guerre', 'armada'], ['atteindre', 'p1', 'guerre', 'premier']);
  assert.equal(points(d, 'p1', 1, 'guerre').total, 36);
});

test('une partie entière : les totaux écrits sur Mecatol Rex, 93 et 75, tous deux dans la première case', () => {
  let d = suite(tw.depart(), ['choisirObjectif', 'navigation', 'prospecteur'], ['choisirObjectif', 'expansion', 'technocrate'], ['choisirObjectif', 'industrie', 'production'], ['choisirObjectif', 'guerre', 'front'],
    ['conquerir', 'p1', false, 3], ['conquerir', 'p2', true, 3], ['conquerir', 'p3', false, 3],
    ['compter', 'p1', 'systemes2', 5], ['compter', 'p1', 'systemes4', 2], ['relique', 'p1', 0, 6], ['relique', 'p1', 1, 4], ['atteindre', 'p1', 'navigation', 'premier'],
    ['compter', 'p1', 'population', 3], ['atteindre', 'p1', 'expansion', 'ensuite'], ...cercles('p1', 'conseil', 0, 1, 2), ...cercles('p1', 'rouge', 1, 2), ...cercles('p1', 'bleu', 1, 2), ...cercles('p1', 'jaune', 1, 2),
    ['atteindre', 'p1', 'industrie', 'premier'], ['compter', 'p1', 'noeuds', 4],
    // Kuba : sous-totaux lus (27, 7 + 4, 0 + 10, 9 + 18), répartition possible.
    ['compter', 'p2', 'systemes2', 3], ['compter', 'p2', 'systemes4', 2], ['relique', 'p2', 0, 2], ['relique', 'p2', 1, 4], ['compter', 'p2', 'population', 4], ['atteindre', 'p2', 'expansion', 'premier'],
    ...cercles('p2', 'conseil', 0), ...cercles('p2', 'rouge', 0, 1), ...cercles('p2', 'bleu', 0), ['compter', 'p2', 'marchandises', 5], ['compter', 'p2', 'croiseurs', 4], ['compter', 'p2', 'cuirasses', 2], ['compter', 'p2', 'noeuds', 10], ['atteindre', 'p2', 'guerre', 'premier']);
  const t = tw.totaux(partie(3, d));
  assert.deepEqual([t.p1, t.p2, t.p3], [93, 75, 3]);
  const r = tw.resultat(partie(3, d));
  assert.deepEqual([r.rangs, r.vainqueurs], [{ p1: 1, p2: 2, p3: 3 }, ['p1']]);
});

test('Mecatol Rex : à la même étape, tous prennent la case la plus haute ; le suivant, la sienne', () => {
  // L'exemple du livret : les cases 3 et 4 remplies à la même étape donnent 3 points et 3 votes à chacun.
  let d = suite(tw.depart(), ['conquerir', 'p1', false, 5], ['conquerir', 'p2', false, 5], ['conquerir', 'p3', false, 5], ['conquerir', 'p4', true, 5], ['conquerir', 'p5', false, 5]);
  const place = (id) => tw.placeMecatol(d, id, 5);
  assert.deepEqual(place('p2'), { rang: 2, points: 5, votes: 4 });
  assert.deepEqual([place('p3'), place('p4')], [{ rang: 3, points: 3, votes: 3 }, { rang: 3, points: 3, votes: 3 }]);
  assert.deepEqual(place('p5'), { rang: 5, points: 2, votes: 2 });
  assert.equal(tw.conquerir(d, 'p1', false, 5), null);
  // Celui qui ouvrait la case s'en va : le suivant de la même étape prend sa place.
  d = suite(d, ['quitterMecatol', 'p3']);
  assert.deepEqual(place('p4'), { rang: 3, points: 3, votes: 3 });
  assert.deepEqual(place('p5'), { rang: 4, points: 2, votes: 2 });
  assert.equal(place('p3'), null);
  assert.equal(tw.quitterMecatol(d, 'p3'), null);
  assert.equal(tw.conquerir(tw.depart(), 'p1', true, 3), null, 'personne avant lui à la même étape');
});

test('Mecatol Rex contre l’IA : trois cases, et l’IA peut prendre la meilleure', () => {
  const d = suite(tw.depart(), ['conquerir', 'ia', false, 1], ['conquerir', 'p1', false, 1]);
  assert.deepEqual(tw.placeMecatol(d, 'p1', 1), { rang: 2, points: 4, votes: 2 });
  assert.equal(tw.conquerir(tw.depart(), 'ia', false, 3), null, 'pas d’IA à trois');
});

test('les voisins : le joueur suivant est à gauche, la table fait le tour', () => {
  const f = tw.frontieres(tw.depart(), ids(3));
  assert.deepEqual(f.map((x) => [x.gauche, x.droite]), [['p1', 'p2'], ['p2', 'p3'], ['p3', 'p1']]);
});

test('seul : l’IA des deux côtés ; à deux : l’IA du côté où l’on n’est pas voisins', () => {
  const lire = (d, n) => tw.frontieres(d, ids(n)).map((x) => [x.gauche, x.droite]);
  assert.deepEqual(lire(tw.depart(), 1), [['p1', 'ia'], ['ia', 'p1']]);
  assert.deepEqual(lire(tw.depart(), 2), [['p1', 'p2'], ['p2', 'ia'], ['ia', 'p1']]);
  const d = suite(tw.depart(), ['changerCote']);
  assert.deepEqual(lire(d, 2), [['p1', 'ia'], ['ia', 'p2'], ['p2', 'p1']]);
});

test('une guerre : la force de gauche contre la force de droite du voisin', () => {
  // L'exemple du livret : 6 contre 3, gagné ; de l'autre côté, égalité.
  const t = ids(3);
  const d = suite(tw.depart(), ['noterForce', 2, 'p1', 'gauche', 6], ['noterForce', 2, 'p1', 'droite', 3], ['noterForce', 2, 'p3', 'gauche', 4], ['noterForce', 2, 'p3', 'droite', 4]);
  const g = tw.guerresDe(d, t, 'p1')[0];
  assert.deepEqual(g.gauche, { contre: 'p2', moi: 6, lui: 3, issue: 'gagnee' });
  assert.deepEqual(g.droite, { contre: 'p3', moi: 4, lui: 4, issue: 'nulle' });
  assert.equal(tw.guerresDe(d, t, 'p2')[0].droite.issue, 'perdue');
  assert.equal(tw.guerresDe(d, t, 'p2')[0].gauche.issue, null);
  assert.deepEqual(['p1', 'p2', 'p3'].map((q) => points(d, q, 3, 'guerre').feuille), [0, -1, 0]);
});

test('la guerre de l’étape V rapporte 3 points au vainqueur, 1 de moins au vaincu', () => {
  const d = suite(tw.depart(), ['noterForce', 5, 'p1', 'gauche', 9], ['noterForce', 5, 'p1', 'droite', 8]);
  assert.deepEqual(['p1', 'p2'].map((q) => points(d, q, 3, 'guerre').feuille), [3, -1]);
});

test('la force de l’IA se donne une fois par étape et sert des deux côtés', () => {
  let d = suite(tw.depart(), ['noterForceIA', 4, 5], ['noterForce', 4, 'p1', 'gauche', 7], ['noterForce', 4, 'ia', 'droite', 2]);
  const g = tw.guerresDe(d, ids(1), 'p1').find((x) => x.etape === 4);
  assert.deepEqual(g.gauche, { contre: 'ia', moi: 7, lui: 5, issue: 'gagnee' });
  assert.deepEqual(g.droite, { contre: 'ia', moi: 2, lui: 5, issue: 'perdue' });
  assert.equal(tw.noterForceIA(d, 4, 6), null, 'la piste de l’étape IV ne porte pas de 6');
  d = suite(d, ['noterForceIA', 4, null]);
  assert.equal(tw.guerresDe(d, ids(1), 'p1').find((x) => x.etape === 4).gauche.issue, null);
});

test('un résultat noté à la main l’emporte sur les forces, une force notée ensuite l’efface', () => {
  let d = suite(tw.depart(), ['noterForce', 3, 'p1', 'gauche', 2], ['noterForce', 3, 'p1', 'droite', 5], ['noterIssue', 3, 'p1', 'nulle']);
  const lire = () => tw.guerresDe(d, ids(3), 'p1').find((x) => x.etape === 3).gauche.issue;
  assert.equal(lire(), 'nulle');
  d = suite(d, ['noterForce', 3, 'p1', 'gauche', 6]);
  assert.equal(lire(), 'gagnee');
  assert.equal(tw.noterForce(d, 3, 'p1', 'gauche', -1), null);
  assert.equal(tw.noterForce(d, 6, 'p1', 'gauche', 1), null);
  assert.equal(tw.noterIssue(d, 3, 'p1', 'autre'), null);
});

test('la prochaine guerre, et la fin quand les quatre sont résolues', () => {
  let d = tw.depart();
  const t = ids(3);
  assert.equal(tw.prochaineGuerre(d, t), 2);
  assert.equal(tw.fin(partie(3, d)), null);
  for (const e of ETAPES) {
    assert.equal(tw.prochaineGuerre(d, t), e);
    for (const f of tw.frontieres(d, t)) d = suite(d, ['noterIssue', e, f.cle, 'nulle']);
  }
  assert.equal(tw.prochaineGuerre(d, t), null);
  assert.equal(tw.fin(partie(3, d)), 'guerres');
});

test('un objectif demande sa carte ; changer de carte garde qui l’a rempli', () => {
  assert.equal(tw.atteindre(tw.depart(), 'p1', 'expansion', 'premier'), null);
  let d = suite(tw.depart(), ['choisirObjectif', 'expansion', 'expansionniste'], ['atteindre', 'p1', 'expansion', 'ensuite']);
  assert.equal(points(d, 'p1', 3, 'expansion').objectif, 3);
  d = suite(d, ['choisirObjectif', 'expansion', 'perceur']);
  assert.equal(points(d, 'p1', 3, 'expansion').objectif, 5);
  d = suite(d, ['atteindre', 'p1', 'expansion', null]);
  assert.equal(points(d, 'p1', 3, 'expansion').objectif, 0);
  assert.equal(tw.choisirObjectif(d, 'expansion', 'armada'), null);
});

test('les reliques : quatre au plus, une valeur se corrige ou s’efface', () => {
  let d = suite(tw.depart(), ['relique', 'p1', 0, 4], ['relique', 'p1', 1, 5], ['relique', 'p1', 0, 6]);
  assert.deepEqual(tw.feuille(d, 'p1').reliques, [6, 5]);
  d = suite(d, ['relique', 'p1', 0, null]);
  assert.deepEqual(tw.feuille(d, 'p1').reliques, [5]);
  assert.equal(tw.relique(d, 'p1', 3, 2), null);
  assert.equal(tw.relique(d, 'p1', 4, 2), null);
  assert.equal(tw.relique(d, 'p1', 1, -1), null);
});

test('égalité : le plus de votes non dépensés, sinon victoire partagée', () => {
  const egal = suite(tw.depart(), ['compter', 'p1', 'population', 2], ['compter', 'p2', 'noeuds', 2]);
  assert.deepEqual(tw.resultat(partie(3, egal)).vainqueurs, ['p1', 'p2']);
  assert.deepEqual(tw.resultat(partie(3, suite(egal, ['compter', 'p2', 'votes', 3]))).vainqueurs, ['p2']);
});

test('contre l’IA : le titre selon la difficulté, et la défaite sous le premier seuil', () => {
  const pour = (difficulte, score, n = 1) => tw.niveau(tw.depart({ difficulte }), n, score);
  assert.deepEqual(pour('moyen', 91), { titre: 'Puissance galactique', defaite: false }); // la partie solo de Michal
  assert.deepEqual(pour('facile', 39), { titre: 'Défaite', defaite: true });
  assert.deepEqual(pour('facile', 40), { titre: 'Note de bas de page', defaite: false });
  assert.deepEqual(pour('facile', 130), { titre: 'Puissance galactique', defaite: false });
  assert.equal(pour('difficile', 79).defaite, true);
  assert.equal(pour('difficile', 120).titre, 'Au-dessus des Lazax');
  assert.equal(pour('facile', 10, 3), null);
});

test('battu par l’IA : personne ne gagne ; à trois joueurs, le premier gagne toujours', () => {
  assert.deepEqual(tw.resultat(partie(1, tw.depart())).vainqueurs, []);
  assert.deepEqual(tw.resultat(partie(2, tw.depart())).vainqueurs, []);
  assert.deepEqual(tw.resultat(partie(3, suite(tw.depart(), ['compter', 'p1', 'population', 1]))).vainqueurs, ['p1']);
  const gagne = suite(tw.depart(), ['compter', 'p2', 'population', 14], ['compter', 'p2', 'noeuds', 10]);
  assert.deepEqual(tw.resultat(partie(2, gagne)).vainqueurs, ['p2']);
});

test('une correction par feuille, à la main', () => {
  const d = suite(tw.depart(), ['ajuster', 'p1', 'guerre', 2], ['ajuster', 'p1', 'guerre', -3], ['ajuster', 'p1', 'navigation', 1]);
  assert.deepEqual([points(d, 'p1', 3, 'guerre').feuille, points(d, 'p1', 3, 'navigation').feuille, tw.total(d, 'p1', ids(3))], [-1, 1, 0]);
  assert.equal(tw.ajuster(d, 'p1', 'guerre', 0), null);
  assert.equal(tw.ajuster(d, 'p1', 'autre', 1), null);
});

test('le module ne change jamais le détail reçu, et lit une feuille abîmée sans casser', () => {
  const d = tw.depart();
  const avant = JSON.stringify(d);
  suite(d, ['compter', 'p1', 'noeuds', 3], ['conquerir', 'p1', false, 3], ['noterForce', 2, 'p1', 'gauche', 3], ['choisirObjectif', 'guerre', 'armada'], ['relique', 'p1', 0, 3], ['changerCote']);
  assert.equal(JSON.stringify(d), avant);
  const x = tw.feuille({ feuilles: { p1: { population: 40, systemes2: 'non', reliques: [3, 'x', -2], industrie: { rouge: 'oui', bleu: [true] }, objectifs: { guerre: 'jamais' }, autres: 7 } } }, 'p1');
  assert.deepEqual([x.population, x.systemes2, x.reliques, x.industrie.rouge, x.industrie.bleu, x.objectifs.guerre, x.autres.guerre], [14, 0, [3], [false, false, false], [true, false, false], null, 0]);
  assert.equal(tw.total(null, 'p1', ids(3)), 0);
  assert.equal(tw.total({ mecatol: 'x', guerres: { 2: 3 }, ia: 4, objectifs: 5 }, 'p1', ids(1)), 0);
});

test('branchement : module, joueurs, rappel, catalogue', () => {
  const fiche = catalogue.find((j) => j.id === 'twilight-inscription');
  assert.equal(moduleDuJeu(fiche), tw);
  assert.deepEqual(tw.joueurs, [1, 8]);
  assert.ok(fiche.theme && !fiche.gabarit && !fiche.lignes && !fiche.rappel && !fiche.joueurs, 'la fiche provisoire n’est plus au catalogue');
  assert.equal(rappelDuJeu(fiche).verifie, true);
  assert.ok(rappelDuJeu(fiche).lignes.length >= 5);
  assert.deepEqual(optionsDuJeu(fiche).map((o) => o.id), ['difficulte']);
  assert.equal(tw.optionsDe(tw.depart({ difficulte: 'moyen' })).difficulte, 'moyen');
});

test('les couleurs de la feuille se lisent, et la feuille de style porte les mêmes', async () => {
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const { COULEURS_INSCRIPTION: C } = await import('../js/jeux/themes.js');
  for (const fond of [C.papier, C.case]) {
    assert.ok(contraste(C.encre, fond) >= 7);
    for (const [nom, teinte] of [['points', C.points], ['gris', C.gris], ['perte', C.perte], ...Object.entries(C.feuilles), ...Object.entries(C.rangs)]) assert.ok(contraste(teinte, fond) >= 4.5, `${nom} sur ${fond}`);
  }
  for (const teinte of [C.points, ...Object.values(C.feuilles), ...Object.values(C.rangs)]) assert.ok(contraste(C.papier, teinte) >= 4.5, `texte sombre sur ${teinte}`);
  const regle = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8').split('\n').find((l) => l.startsWith('.jeu-twilight-inscription {'));
  assert.ok(regle, 'la règle .jeu-twilight-inscription');
  for (const [variable, valeur] of [['sis-papier', C.papier], ['sis-encre', C.encre], ['sis-case', C.case], ['sis-p', C.points], ['sis-gris', C.gris], ['in-perte', C.perte], ...Object.entries(C.feuilles).map(([id, v]) => [`in-${id}`, v]), ...Object.entries(C.rangs).map(([id, v]) => [`in-${id}`, v])]) {
    assert.ok(regle.includes(`--${variable}: ${valeur};`), `--${variable}`);
  }
});
