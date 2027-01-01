// Étape 12, famille 7 : trois formes singulières sur le socle des portefeuilles (js/jeux/singuliers.js) : QE et
// Cléopâtre et la Société des Architectes (un joueur éliminé du classement), New Angeles (un rival secret, plusieurs
// vainqueurs). Règles relues sur rulespal.com le 1er janvier 2027 ; l'exemple chiffré de QE est rejoué ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SINGULIERS, qe, cleopatre, newAngeles, diversification, ecritGrand, enClair } from '../js/jeux/singuliers.js';
import { moduleDuJeu, departDuJeu, optionsDuJeu, rappelDuJeu, refusTablee } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const fiche = (id) => catalogue.find((j) => j.id === id) ?? assert.fail(`fiche absente : ${id}`);
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const ids = (n) => table(n).map((p) => p.id);

// Remplit une partie à partir d'une écriture courte : { cours: { menace: 12 }, p1: { capital: 30, societe: 'nbn' } }.
// Une ligne à jetons prend l'identifiant du jeton ; le reste est une ligne au pavé, ou les parts d'un titre.
function jouer(jeu, n, { cours = {}, ...mains }) {
  let d = jeu.depart({}, n);
  for (const [t, v] of Object.entries(cours)) d = jeu.fixerCours(d, t, v);
  for (const [id, main] of Object.entries(mains)) {
    for (const [cle, v] of Object.entries(main)) {
      const ligne = jeu.lignes.find((l) => l.id === cle);
      if (ligne?.jetons || ligne?.appui) ({ detail: d } = jeu.basculer(d, ids(n), id, cle, v));
      else if (ligne) d = jeu.fixerLigne(d, id, cle, v);
      else d = jeu.fixerParts(d, id, jeu.sortes[0].id, cle, v);
    }
  }
  return { participants: table(n), detail: d };
}

// Les deux jeux de la série COIN, ajoutés à la liste en séance 74, ont leurs tests dans tests/coin.test.js.
test('singuliers : les trois jeux ont leur fiche au catalogue et leur module', () => {
  const trois = SINGULIERS.slice(0, 3);
  assert.deepEqual(trois.map((j) => j.id), ['qe', 'cleopatre-et-la-societe-des-architectes', 'new-angeles']);
  assert.deepEqual(trois.map((j) => j.joueurs), [[3, 5], [3, 5], [4, 6]]);
  for (const j of trois) {
    const jeu = fiche(j.id);
    assert.equal(moduleDuJeu(jeu), j, j.id);
    assert.equal(jeu.gabarit, undefined, `${j.id} : la fiche ne garde pas de gabarit`);
    assert.equal(jeu.lignes, undefined, `${j.id} : la fiche ne garde pas de lignes`);
    assert.ok(jeu.theme?.fond, `${j.id} : la fiche garde son thème`);
    assert.equal(rappelDuJeu(jeu).verifie, true);
    assert.ok(rappelDuJeu(jeu).lignes.length >= 3, j.id);
    assert.deepEqual(optionsDuJeu(jeu), [], j.id);
    assert.ok(j.regles.textes.aideMain, `${j.id} : la consigne d'un joueur`);
  }
  assert.equal(refusTablee(fiche('qe'), table(2)), 'QE se joue de 3 à 5 joueurs.');
  assert.equal(refusTablee(fiche('new-angeles'), table(3)), 'New Angeles se joue de 4 à 6 joueurs.');
});

test('singuliers : une partie neuve garde la tablée, que le lancement lui donne', () => {
  assert.equal(departDuJeu(fiche('qe'), 5).detail.tablee, 5);
  assert.equal(departDuJeu(fiche('qe'), 3).detail.tablee, 3);
});

// --- QE ---

test('QE : quatre secteurs à trois ou quatre joueurs, cinq à cinq joueurs', () => {
  assert.deepEqual(qe.titres(qe.depart({}, 4)).map((t) => t.id), ['agriculture', 'logement', 'finance', 'industrie']);
  assert.deepEqual(qe.titres(qe.depart({}, 5)).map((t) => t.id), ['agriculture', 'logement', 'finance', 'industrie', 'etat']);
});

test('QE : la diversification prend la meilleure répartition en séries de secteurs différents', () => {
  const B4 = { 3: 4, 4: 8 };
  const B5 = { 3: 8, 4: 12, 5: 17 };
  assert.equal(diversification([1, 1, 0, 0], B4), 0);
  assert.equal(diversification([1, 1, 1, 0], B4), 4);
  assert.equal(diversification([3, 2, 1, 1], B4), 8, 'une série de quatre');
  assert.equal(diversification([2, 2, 2, 1], B4), 12, 'quatre puis trois');
  assert.equal(diversification([2, 2, 2, 0], B4), 8, 'deux séries de trois');
  assert.equal(diversification([2, 2, 1, 1, 1], B5), 20, 'quatre et trois valent mieux que cinq');
  assert.equal(diversification([2, 2, 2, 1, 1], B5), 25, 'cinq puis trois');
  assert.equal(diversification([0, 0, 0, 0, 0], B5), 0);
});

test('QE : l’exemple de la règle fait 39 points, 45 avec la prime du moins dépensier', () => {
  // 13 points de compagnies, trois mises à zéro, deux tuiles de sa nation, trois compagnies d'un secteur et deux
  // d'un autre, les quatre secteurs (le jeton compte).
  const p = jouer(qe, 4, {
    p1: { compagnies: 13, zeros: 3, nation: 2, agriculture: 3, logement: 2, finance: 1, jeton: 'industrie', depense: 100 },
    p2: { compagnies: 5, depense: 500 }, p3: { compagnies: 4, depense: 300 }, p4: { compagnies: 3, depense: 900 },
  });
  const points = qe.points(p, 'p1');
  assert.deepEqual(points.lignes, { compagnies: 13, zeros: 6, nation: 3, jeton: 0, depense: 0 });
  assert.deepEqual(points.titres, { agriculture: 6, logement: 3, finance: 0, industrie: 0 });
  assert.deepEqual(qe.bonus(p, 'p1'), [{ nom: 'Diversification', points: 8 }, { nom: 'Le moins dépensé', points: 6 }]);
  assert.equal(points.total, 45);
});

test('QE : à cinq joueurs les barèmes changent', () => {
  const p = jouer(qe, 5, {
    p1: { compagnies: 6, nation: 2, agriculture: 2, logement: 1, finance: 1, industrie: 1, jeton: 'etat', depense: 10 },
    p2: { depense: 20 }, p3: { depense: 30 }, p4: { depense: 40 }, p5: { depense: 50 },
  });
  const points = qe.points(p, 'p1');
  assert.equal(points.lignes.nation, 6, 'deux tuiles de sa nation : 6');
  assert.equal(points.titres.agriculture, 6, 'deux compagnies d’un secteur : 6');
  assert.deepEqual(qe.bonus(p, 'p1'), [{ nom: 'Diversification', points: 17 }, { nom: 'Le moins dépensé', points: 7 }]);
  assert.equal(points.total, 6 + 6 + 6 + 17 + 7);
});

test('QE : le jeton Secteur compte comme une compagnie de plus pour le monopole', () => {
  const p = jouer(qe, 3, { p1: { finance: 1, jeton: 'finance', depense: 5 }, p2: { depense: 6 }, p3: { depense: 7 } });
  assert.equal(qe.unites(p.detail, 'p1', 'finance'), 2);
  assert.equal(qe.gain(p, 'p1', 'finance'), 3);
});

test('QE : le plus dépensier est éliminé, même avec le plus de points', () => {
  const p = jouer(qe, 3, { p1: { compagnies: 20, depense: 1000000 }, p2: { compagnies: 9, depense: 500 }, p3: { compagnies: 6, depense: 40 } });
  assert.deepEqual(qe.hors(p), ['p1']);
  assert.equal(qe.sort(p, 'p1'), 'Éliminé : a le plus dépensé');
  assert.equal(qe.sort(p, 'p2'), null);
  const r = qe.resultat(p);
  assert.deepEqual(r.scores, { p1: 20, p2: 9, p3: 12 });
  assert.deepEqual(r.vainqueurs, ['p3']);
  assert.deepEqual(r.rangs, { p3: 1, p2: 2, p1: 3 });
});

test('QE : à égalité, tous les plus dépensiers sont éliminés, et tous les moins dépensiers ont la prime', () => {
  const p = jouer(qe, 4, { p1: { compagnies: 9, depense: 800 }, p2: { compagnies: 9, depense: 800 }, p3: { compagnies: 5, depense: 10 }, p4: { compagnies: 5, depense: 10 } });
  assert.deepEqual(qe.hors(p), ['p1', 'p2']);
  assert.deepEqual(qe.totaux(p), { p1: 9, p2: 9, p3: 11, p4: 11 });
  assert.deepEqual(qe.resultat(p).vainqueurs, ['p3', 'p4']);
  const trois = jouer(qe, 3, { p1: { depense: 40 }, p2: { depense: 25 }, p3: { depense: 25 } });
  assert.deepEqual(qe.totaux(trois), { p1: 0, p2: 6, p3: 6 }, 'l’exemple de la fiche provisoire');
});

test('QE : une égalité de points va à celui qui a le moins dépensé', () => {
  const p = jouer(qe, 4, { p1: { compagnies: 9, depense: 300 }, p2: { compagnies: 9, depense: 200 }, p3: { compagnies: 1, depense: 10 }, p4: { compagnies: 2, depense: 900 } });
  const r = qe.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p1: 2, p3: 3, p4: 4 });
});

test('QE : personne n’est éliminé ni primé tant qu’il manque une dépense', () => {
  const p = jouer(qe, 3, { p1: { compagnies: 4, depense: 50 }, p2: { compagnies: 2, depense: 9 }, p3: { compagnies: 3 } });
  assert.deepEqual(qe.hors(p), []);
  assert.deepEqual(qe.bonus(p, 'p2'), []);
  assert.equal(qe.blocage(p), 'Il manque le total dépensé d’un joueur.');
});

test('QE : un très grand nombre s’écrit court sur la tuile, en entier dans la consigne', () => {
  assert.equal(ecritGrand(9999), '9999');
  assert.equal(ecritGrand(12500), '12,5 k');
  assert.equal(ecritGrand(999999), '999 k');
  assert.equal(ecritGrand(1000000), '1 M');
  assert.equal(ecritGrand(2500000000), '2,5 Md');
  assert.equal(ecritGrand(3200000000000), '3,2e12');
  assert.equal(ecritGrand(999999999999999), '9,9e14');
  assert.equal(enClair(1234567), '1\u00a0234\u00a0567');
  assert.equal(enClair(999), '999');
  const depense = qe.lignes.find((l) => l.id === 'depense');
  assert.equal(depense.max, 999999999999999);
  assert.equal(depense.ecrit(12500), '12,5 k');
});

// --- Cléopâtre et la Société des Architectes ---

const corruption = (p, id) => cleopatre.regles.corruption(p.detail, id, cleopatre);

test('Cléopâtre : 1 point par talent, 3 par marchand du Nil gardé', () => {
  const p = jouer(cleopatre, 3, { p1: { talents: 31, marchands: 2 }, p2: { talents: 28 }, p3: { talents: 12 } });
  assert.deepEqual(cleopatre.totaux(p), { p1: 37, p2: 28, p3: 12 });
  assert.equal(cleopatre.total(jouer(cleopatre, 3, { p1: { talents: 47, marchands: 2 } }), 'p1'), 53, 'l’exemple de la fiche provisoire');
  assert.deepEqual(cleopatre.resultat(p).vainqueurs, ['p1']);
  assert.deepEqual(cleopatre.hors(p), [], 'sans amulette, le crocodile reste sur sa faim');
});

test('Cléopâtre : la corruption ajoute les cartes corrompues de la main et retire une amulette par case de sanctuaire', () => {
  const p = jouer(cleopatre, 3, { p1: { talents: 31, amulettes: 6, cartes: 2, sanctuaires: 3 }, p2: { talents: 28, amulettes: 1, sanctuaires: 4 }, p3: { talents: 12, cartes: 1 } });
  assert.deepEqual([corruption(p, 'p1'), corruption(p, 'p2'), corruption(p, 'p3')], [5, 0, 1]);
});

test('Cléopâtre : le plus corrompu est livré au crocodile, quel que soit son trésor', () => {
  const p = jouer(cleopatre, 3, { p1: { talents: 31, amulettes: 6 }, p2: { talents: 28, amulettes: 2 }, p3: { talents: 12 } });
  assert.deepEqual(cleopatre.hors(p), ['p1']);
  assert.equal(cleopatre.sort(p, 'p1'), 'Livré au crocodile : 6 amulettes');
  assert.equal(cleopatre.sort(p, 'p2'), 'Corruption : 2 amulettes');
  assert.equal(cleopatre.sort(p, 'p3'), null);
  const r = cleopatre.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p2']);
  assert.deepEqual(r.rangs, { p2: 1, p3: 2, p1: 3 });
});

test('Cléopâtre : tous les ex æquo les plus corrompus sont éliminés', () => {
  const p = jouer(cleopatre, 4, { p1: { talents: 31, amulettes: 3 }, p2: { talents: 28, amulettes: 3 }, p3: { talents: 12, amulettes: 1 }, p4: { talents: 9 } });
  assert.deepEqual(cleopatre.hors(p), ['p1', 'p2']);
  assert.equal(cleopatre.sort(p, 'p3'), 'Corruption : 1 amulette');
  assert.deepEqual(cleopatre.resultat(p).vainqueurs, ['p3']);
});

test('Cléopâtre : une égalité de talents va à celui qui garde le moins d’amulettes', () => {
  const p = jouer(cleopatre, 4, { p1: { talents: 20, amulettes: 2 }, p2: { talents: 20, amulettes: 1 }, p3: { talents: 5, amulettes: 7 }, p4: { talents: 20, amulettes: 1 } });
  const r = cleopatre.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p2', 'p4']);
  assert.deepEqual(r.rangs, { p2: 1, p4: 1, p1: 3, p3: 4 });
});

test('Cléopâtre : il manque les talents tant qu’un joueur ne les a pas saisis', () => {
  const p = jouer(cleopatre, 3, { p1: { talents: 31 }, p2: { talents: 28 }, p3: { amulettes: 2 } });
  assert.equal(cleopatre.blocage(p), 'Il manque les talents d’un joueur.');
});

// --- New Angeles ---

const NA = {
  cours: { menace: 14 },
  p1: { capital: 30, societe: 'jinteki', rival: 'nbn' },
  p2: { capital: 24, societe: 'nbn', rival: 'jinteki' },
  p3: { capital: 26, societe: 'weyland', rival: 'weyland' },
  p4: { capital: 19, societe: 'haas', rival: 'federaliste' },
  p5: { capital: 22, societe: 'melange', rival: 'haas' },
};

test('New Angeles : chacun gagne s’il a plus de capital que la société de sa carte Rival', () => {
  const p = jouer(newAngeles, 5, NA);
  assert.equal(newAngeles.blocage(p), null);
  // p1 bat NBN (30 contre 24) ; p2 ne bat pas Jinteki (24 contre 30) ; p3, sa propre société : bat p2, p4 et p5 ;
  // p4, fédéraliste, perd puisque la menace n'a pas atteint 25 ; p5 bat Haas-Bioroid (22 contre 19).
  assert.deepEqual(newAngeles.gagnants(p), ['p1', 'p3', 'p5']);
  const r = newAngeles.resultat(p);
  assert.deepEqual(r.vainqueurs, ['p1', 'p3', 'p5']);
  assert.deepEqual(r.rangs, { p1: 1, p2: 4, p3: 1, p4: 4, p5: 1 });
  assert.deepEqual(r.scores, { p1: 30, p2: 24, p3: 26, p4: 19, p5: 22 });
  assert.equal(newAngeles.sort(p, 'p1'), 'Gagne : plus de capital que NBN (30 contre 24)');
  assert.equal(newAngeles.sort(p, 'p2'), 'Perd : pas plus de capital que Jinteki (24 contre 30)');
  assert.equal(newAngeles.sort(p, 'p5'), 'Gagne : plus de capital que Haas-Bioroid (22 contre 19)');
  assert.equal(newAngeles.sort(p, 'p3'), 'Gagne : sa propre société, plus de capital que 3 joueurs');
  assert.equal(newAngeles.sort(p, 'p4'), 'Perd : fédéraliste, la menace n’a pas atteint 25');
});

test('New Angeles : une égalité de capital avec son rival ne suffit pas', () => {
  const p = jouer(newAngeles, 5, { ...NA, p1: { capital: 24, societe: 'jinteki', rival: 'nbn' } });
  assert.ok(!newAngeles.gagnants(p).includes('p1'));
  assert.equal(newAngeles.sort(p, 'p1'), 'Perd : pas plus de capital que NBN (24 contre 24)');
});

test('New Angeles : avec sa propre société pour rival, il faut battre trois joueurs, deux à quatre joueurs', () => {
  const cinq = jouer(newAngeles, 5, { ...NA, p3: { capital: 23, societe: 'weyland', rival: 'weyland' } });
  assert.ok(!newAngeles.gagnants(cinq).includes('p3'), 'deux joueurs battus à cinq : perdu');
  assert.equal(newAngeles.sort(cinq, 'p3'), 'Perd : sa propre société, plus de capital que 2 joueurs, il en fallait 3');
  const quatre = jouer(newAngeles, 4, {
    cours: { menace: 3 },
    p1: { capital: 30, societe: 'jinteki', rival: 'nbn' }, p2: { capital: 24, societe: 'nbn', rival: 'haas' },
    p3: { capital: 26, societe: 'weyland', rival: 'weyland' }, p4: { capital: 19, societe: 'haas', rival: 'jinteki' },
  });
  assert.deepEqual(newAngeles.gagnants(quatre), ['p1', 'p2', 'p3'], 'à quatre, deux joueurs battus suffisent');
});

test('New Angeles : la menace à 25 fait perdre tout le monde, sauf le fédéraliste s’il a 25 de capital', () => {
  const riche = jouer(newAngeles, 5, { ...NA, cours: { menace: 25 }, p4: { capital: 25, societe: 'haas', rival: 'federaliste' } });
  assert.deepEqual(newAngeles.gagnants(riche), ['p4']);
  assert.equal(newAngeles.sort(riche, 'p4'), 'Gagne : fédéraliste, la menace est à 25');
  assert.equal(newAngeles.sort(riche, 'p1'), 'Perd : la menace est à 25');
  const pauvre = jouer(newAngeles, 5, { ...NA, cours: { menace: 25 } });
  assert.deepEqual(newAngeles.gagnants(pauvre), []);
  assert.equal(newAngeles.sort(pauvre, 'p4'), 'Perd : fédéraliste, mais moins de 25 de capital');
  const r = newAngeles.resultat(pauvre);
  assert.deepEqual(r.vainqueurs, []);
  assert.deepEqual(r.rangs, { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1 });
});

test('New Angeles : il faut la menace, puis le capital, la société et la carte Rival de chacun', () => {
  const sansMenace = jouer(newAngeles, 5, { ...NA, cours: {} });
  assert.equal(newAngeles.blocage(sansMenace), 'Il manque la menace : Menace.');
  const sansRival = jouer(newAngeles, 4, { cours: { menace: 3 }, p1: { capital: 30, societe: 'jinteki', rival: 'nbn' }, p2: { capital: 24, societe: 'nbn', rival: 'haas' },
    p3: { capital: 26, societe: 'weyland', rival: 'weyland' }, p4: { capital: 19, societe: 'haas' } });
  assert.equal(newAngeles.blocage(sansRival), 'Il manque la carte Rival d’un joueur.');
  assert.equal(newAngeles.sort(sansRival, 'p4'), null, 'sans carte Rival, rien à dire');
});

test('New Angeles : une carte Rival ne peut pas montrer une société que personne ne joue', () => {
  const p = jouer(newAngeles, 4, { cours: { menace: 3 }, p1: { capital: 30, societe: 'jinteki', rival: 'globalsec' }, p2: { capital: 24, societe: 'nbn', rival: 'haas' },
    p3: { capital: 26, societe: 'weyland', rival: 'weyland' }, p4: { capital: 19, societe: 'haas', rival: 'jinteki' } });
  assert.equal(newAngeles.blocage(p), 'Une carte Rival montre Globalsec, que personne ne joue.');
});

test('New Angeles : deux joueurs ne jouent pas la même société, ni n’ont la même carte Rival', () => {
  let p = jouer(newAngeles, 4, { cours: { menace: 3 }, p1: { capital: 30, societe: 'jinteki', rival: 'nbn' } });
  const suite = newAngeles.basculer(p.detail, ids(4), 'p2', 'societe', 'jinteki');
  assert.equal(suite.repris, 'p1');
  assert.deepEqual(newAngeles.jetons(suite.detail, 'p1', 'societe'), []);
  p = { ...p, detail: suite.detail };
  assert.equal(newAngeles.basculer(p.detail, ids(4), 'p2', 'rival', 'nbn').repris, 'p1');
});

test('singuliers : la page de fin dit la règle du jeu, et New Angeles annonce plusieurs vainqueurs sans parler d’égalité', () => {
  assert.deepEqual(qe.fin, { phrase: 'le plus dépensier est éliminé' });
  assert.deepEqual(cleopatre.fin, { phrase: 'le plus corrompu est éliminé' });
  assert.deepEqual(newAngeles.fin, { plusieurs: true, phrase: 'chacun contre son rival' });
});
