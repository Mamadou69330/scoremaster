// Lot E de l'étape 7, cartes à contrats et équipes : Tarot, Belote / Coinche, Bridge, Tichu.
// Les cas viennent des règles vérifiées (voir le journal de bord), des réponses de Yanis du 12 décembre 2026
// et des maquettes du lot E (les exemples chiffrés des maquettes sont rejoués ici).
import test from 'node:test';
import assert from 'node:assert/strict';
import { tichu } from '../js/jeux/tichu.js';
import { beloteCoinche, arrondiCoinche } from '../js/jeux/belote-coinche.js';
import { bridge, marqueBridge } from '../js/jeux/bridge.js';
import { tarot, POINTS_A_FAIRE } from '../js/jeux/tarot.js';
import { moduleDuJeu, departDuJeu, refusTablee, rappelDuJeu, optionsDuJeu, optionsDe, blocage } from '../js/jeux/index.js';

// Deux équipes de deux : A (j1, j2) et B (j3, j4).
const EQUIPES = [{ id: 'A', joueurs: ['j1', 'j2'] }, { id: 'B', joueurs: ['j3', 'j4'] }];
const enEquipes = (module, donnes, reglage = {}) => ({ participants: EQUIPES, detail: { ...module.depart(reglage), donnes } });
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));

// --- Tichu ---

test('Tichu : l’exemple de la maquette (65 de cartes, Grand Tichu manqué, Tichu réussi)', () => {
  const donne = { premier: 'j4', annonces: { j2: 'grand', j4: 'tichu' }, double: null, cartes: 65 };
  const p = enEquipes(tichu, [donne]);
  assert.equal(tichu.manque(donne, p), null);
  assert.deepEqual(tichu.marque(donne, p).points, { A: -135, B: 135 });
  assert.deepEqual(tichu.totaux(p), { A: -135, B: 135 });
});

test('Tichu : un doublé vaut 200 points, sans points de cartes ; les annonces s’ajoutent', () => {
  const p = enEquipes(tichu, []);
  assert.deepEqual(tichu.marque({ premier: 'j1', annonces: {}, double: 'A', cartes: null }, p).points, { A: 200, B: 0 });
  assert.deepEqual(tichu.marque({ premier: 'j1', annonces: { j1: 'tichu', j3: 'tichu' }, double: 'A', cartes: 40 }, p).points, { A: 300, B: -100 });
  assert.deepEqual(tichu.marque({ premier: 'j3', annonces: { j3: 'grand' }, double: null, cartes: -25 }, p).points, { A: -25, B: 325 });
});

test('Tichu : ce qui manque à une manche', () => {
  const p = enEquipes(tichu, []);
  assert.equal(tichu.vide(tichu.nouvelleDonne()), true);
  assert.match(tichu.manque({ premier: null, annonces: {}, double: null, cartes: null }, p), /points de cartes/);
  assert.match(tichu.manque({ premier: null, annonces: { j1: 'tichu' }, double: null, cartes: 50 }, p), /premier/);
  assert.match(tichu.manque({ premier: 'j3', annonces: {}, double: 'A', cartes: null }, p), /doublé/);
  assert.equal(tichu.manque({ premier: null, annonces: {}, double: null, cartes: 50 }, p), null, 'sans annonce, le premier sorti ne compte pas');
  assert.match(tichu.manque({ premier: null, annonces: {}, double: null, cartes: 130 }, p), /cartes/);
  assert.match(tichu.manque({ premier: null, annonces: {}, double: null, cartes: 52 }, p), /cartes/);
});

test('Tichu : partie en 1000 points (500 en partie courte), la plus haute gagne', () => {
  const pleine = { premier: 'j1', annonces: { j1: 'grand' }, double: 'A', cartes: null }; // 400 pour A
  const p = enEquipes(tichu, [pleine, pleine, tichu.nouvelleDonne()]);
  assert.equal(tichu.jouees(p).length, 2, 'la manche vide de la fin ne compte pas');
  assert.equal(tichu.finie(p), false);
  const fin = enEquipes(tichu, [pleine, pleine, pleine]);
  assert.equal(tichu.finie(fin), true);
  const r = tichu.resultat(fin);
  assert.deepEqual(r.scores, { A: 1200, B: 0 });
  assert.deepEqual(r.vainqueurs, ['A']);
  assert.equal(tichu.finie(enEquipes(tichu, [pleine, pleine], { seuil: 500 })), true);
  assert.deepEqual(optionsDe({ module: 'tichu', detail: tichu.depart({ seuil: 500 }) }), { seuil: 500 });
  assert.equal(tichu.depart().seuil, 1000);
  assert.match(tichu.blocage(enEquipes(tichu, [tichu.nouvelleDonne()])), /manche/);
});

// --- Belote ---

const belote = (donnes) => enEquipes(beloteCoinche, donnes, { jeu: 'belote' });

test('Belote : l’exemple de la maquette (96 pour les preneurs, 66 pour la défense)', () => {
  const donne = { preneurs: 'B', points: 96, capot: false, belote: null };
  const m = beloteCoinche.marque(donne, belote([donne]));
  assert.deepEqual(m.points, { A: 66, B: 96 });
  assert.equal(m.reussi, true);
});

test('Belote : dedans à 81 partout et en dessous, la défense marque 162 ; la belote reste acquise', () => {
  const p = belote([]);
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 81, capot: false, belote: null }, p).points, { A: 0, B: 162 });
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 82, capot: false, belote: null }, p).points, { A: 82, B: 80 });
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 60, capot: false, belote: 'A' }, p).points, { A: 20, B: 162 });
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 60, capot: false, belote: 'B' }, p).points, { A: 0, B: 182 });
});

test('Belote : la belote compte pour savoir qui a le plus de points', () => {
  const p = belote([]);
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 75, capot: false, belote: 'A' }, p).points, { A: 95, B: 87 });
  assert.equal(beloteCoinche.marque({ preneurs: 'A', points: 71, capot: false, belote: 'A' }, p).reussi, false, '91 partout : dedans');
  assert.equal(beloteCoinche.marque({ preneurs: 'A', points: 90, capot: false, belote: 'B' }, p).reussi, false);
  assert.equal(beloteCoinche.marque({ preneurs: 'A', points: 92, capot: false, belote: 'B' }, p).reussi, true);
  assert.equal(beloteCoinche.aFaire({ preneurs: 'A', belote: 'A' }), 72);
  assert.equal(beloteCoinche.aFaire({ preneurs: 'A', belote: 'B' }), 92);
  assert.equal(beloteCoinche.aFaire({ preneurs: 'A', belote: null }), 82);
});

test('Belote : capot à 252, pour les preneurs ou pour la défense', () => {
  const p = belote([]);
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: null, capot: true, belote: 'A' }, p).points, { A: 272, B: 0 });
  assert.deepEqual(beloteCoinche.marque({ preneurs: 'A', points: 0, capot: false, belote: null }, p).points, { A: 0, B: 252 });
});

test('Belote : ce qui manque à une donne, seuil de la partie', () => {
  const p = belote([]);
  assert.match(beloteCoinche.manque({ preneurs: null, points: 90, capot: false, belote: null }, p), /preneurs/);
  assert.match(beloteCoinche.manque({ preneurs: 'A', points: null, capot: false, belote: null }, p), /points/);
  assert.match(beloteCoinche.manque({ preneurs: 'A', points: 163, capot: false, belote: null }, p), /162/);
  assert.equal(beloteCoinche.manque({ preneurs: 'A', points: null, capot: true, belote: null }, p), null);
  const d = { preneurs: 'A', points: null, capot: true, belote: null };
  assert.equal(beloteCoinche.finie(enEquipes(beloteCoinche, [d], { jeu: 'belote', seuil: 501 })), false);
  assert.equal(beloteCoinche.finie(enEquipes(beloteCoinche, [d, d], { jeu: 'belote', seuil: 501 })), true);
  assert.equal(beloteCoinche.finie(enEquipes(beloteCoinche, [d, d], { jeu: 'belote', seuil: 1000 })), false);
});

// --- Coinche ---

const coinche = (donnes) => enEquipes(beloteCoinche, donnes, { jeu: 'coinche' });
const enchere = (preneurs, contrat, suite = {}) => ({ preneurs, contrat, coinche: 0, points: null, capot: false, belote: null, ...suite });

test('Coinche : l’exemple de la maquette (100 demandés, 112 faits, belote aux preneurs)', () => {
  const donne = enchere('A', 100, { points: 112, belote: 'A' });
  const m = beloteCoinche.marque(donne, coinche([donne]));
  assert.deepEqual(m.points, { A: 230, B: 50 });
  assert.equal(m.reussi, true);
});

test('Coinche : les deux donnes de la feuille de marque de la maquette', () => {
  const p = coinche([]);
  assert.deepEqual(beloteCoinche.marque(enchere('B', 110, { points: 140 }), p).points, { A: 20, B: 250 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 90, { coinche: 1, points: 70 }), p).points, { A: 0, B: 500 });
});

test('Coinche : arrondi à la dizaine, la belote compte pour le contrat', () => {
  assert.equal(arrondiCoinche(84), 80);
  assert.equal(arrondiCoinche(85), 90);
  assert.equal(arrondiCoinche(162), 160);
  const p = coinche([]);
  assert.deepEqual(beloteCoinche.marque(enchere('A', 100, { points: 82, belote: 'A' }), p).points, { A: 200, B: 80 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 100, { points: 99 }), p).points, { A: 0, B: 260 }, 'chute : 160 + le contrat');
  assert.deepEqual(beloteCoinche.marque(enchere('A', 100, { points: 60, belote: 'A' }), p).points, { A: 20, B: 260 }, 'les preneurs gardent leur belote');
  assert.deepEqual(beloteCoinche.marque(enchere('A', 80, { points: 95, belote: 'B' }), p).points, { A: 180, B: 80 });
});

test('Coinche : coinché et surcoinché, le camp qui gagne la donne marque seul', () => {
  const p = coinche([]);
  assert.deepEqual(beloteCoinche.marque(enchere('A', 120, { coinche: 1, points: 130 }), p).points, { A: 560, B: 0 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 120, { coinche: 2, points: 130, belote: 'B' }), p).points, { A: 1120, B: 20 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 120, { coinche: 2, points: 90, belote: 'A' }), p).points, { A: 20, B: 1120 });
});

test('Coinche : capot demandé (500), chuté (410 à la défense), fait sans être demandé', () => {
  const p = coinche([]);
  assert.deepEqual(beloteCoinche.marque(enchere('A', 'capot', { capot: true }), p).points, { A: 500, B: 0 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 'capot', { points: 150 }), p).points, { A: 0, B: 410 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 120, { capot: true }), p).points, { A: 370, B: 0 });
  assert.deepEqual(beloteCoinche.marque(enchere('A', 'capot', { capot: true, coinche: 1, belote: 'A' }), p).points, { A: 840, B: 0 });
});

test('Coinche : enchère puis décompte, options de lancement', () => {
  const p = coinche([]);
  assert.match(beloteCoinche.manqueContrat(enchere(null, 100), p), /preneurs/);
  assert.match(beloteCoinche.manqueContrat(enchere('A', null), p), /contrat/);
  assert.equal(beloteCoinche.manqueContrat(enchere('A', 'capot'), p), null);
  assert.match(beloteCoinche.manque(enchere('A', 100), p), /points/);
  assert.equal(beloteCoinche.manqueContrat({ preneurs: 'A' }, belote([])), null, 'pas d’enchère à la belote');
  const jeu = { id: 'belote-coinche', nom: 'Belote / Coinche', equipes: true };
  assert.deepEqual(optionsDuJeu(jeu).map((o) => o.id), ['jeu', 'seuil']);
  const { module, detail } = departDuJeu(jeu, 2, { jeu: 'coinche', seuil: 2000 });
  assert.equal(module.id, 'belote-coinche');
  assert.deepEqual([detail.jeu, detail.seuil], ['coinche', 2000]);
  assert.deepEqual(optionsDe({ module: 'belote-coinche', detail }), { jeu: 'coinche', seuil: 2000 });
  assert.deepEqual([departDuJeu(jeu, 2).detail.jeu, departDuJeu(jeu, 2).detail.seuil], ['belote', 1000]);
  assert.equal(departDuJeu(jeu, 2, { jeu: 'tarot', seuil: 7 }).detail.seuil, 1000);
});

// --- Bridge ---

const contrat = (niveau, couleur, suite = {}) => marqueBridge({ niveau, couleur, contre: 0, vulnerable: false, ecart: 0, ...suite });

test('Bridge : contrats réussis (levées, partielle, manche, chelems)', () => {
  assert.equal(contrat(4, 'P', { vulnerable: true, ecart: 1 }).total, 650, 'maquette : 4 piques et une de mieux, vulnérable');
  assert.equal(contrat(3, 'SA').total, 400);
  assert.equal(contrat(4, 'P', { vulnerable: true }).total, 620);
  assert.equal(contrat(1, 'SA').total, 90);
  assert.equal(contrat(2, 'T', { ecart: 2 }).total, 130);
  assert.equal(contrat(5, 'K').total, 400);
  assert.equal(contrat(3, 'C', { ecart: 1 }).total, 170);
  assert.equal(contrat(6, 'SA').total, 990);
  assert.equal(contrat(6, 'P', { vulnerable: true }).total, 1430);
  assert.equal(contrat(7, 'C', { vulnerable: true }).total, 2210);
  assert.equal(contrat(7, 'SA').total, 1520);
});

test('Bridge : contrats contrés et surcontrés réussis', () => {
  assert.equal(contrat(3, 'SA', { contre: 1 }).total, 550);
  assert.equal(contrat(2, 'C', { contre: 1 }).total, 470, '2 cœurs contrés font la manche');
  assert.equal(contrat(2, 'T', { contre: 1 }).total, 180);
  assert.equal(contrat(2, 'T', { contre: 1, ecart: 1 }).total, 280);
  assert.equal(contrat(4, 'C', { contre: 2, vulnerable: true, ecart: 1 }).total, 1480);
  assert.equal(contrat(1, 'SA', { contre: 2 }).total, 560);
});

test('Bridge : chutes', () => {
  const chute = (n, suite) => contrat(4, 'P', { ecart: -n, ...suite });
  assert.equal(chute(1).total, 50);
  assert.equal(chute(3, { vulnerable: true }).total, 300);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => chute(n, { contre: 1 }).total), [100, 300, 500, 800, 1100]);
  assert.deepEqual([1, 2, 3, 4].map((n) => chute(n, { contre: 1, vulnerable: true }).total), [200, 500, 800, 1100]);
  assert.equal(chute(3, { contre: 2 }).total, 1000);
  assert.equal(chute(2, { contre: 2, vulnerable: true }).total, 1000);
  assert.equal(chute(1).reussi, false);
});

test('Bridge : les points vont au camp du déclarant ou à la défense ; donne par donne', () => {
  const faite = { declarant: 'A', vulnerable: true, niveau: 4, couleur: 'P', contre: 0, ecart: 1 };
  const chutee = { declarant: 'A', vulnerable: false, niveau: 2, couleur: 'C', contre: 0, ecart: -1 };
  const p = enEquipes(bridge, [faite, chutee, bridge.nouvelleDonne()]);
  assert.deepEqual(bridge.marque(faite, p).points, { A: 650, B: 0 });
  assert.deepEqual(bridge.marque(chutee, p).points, { A: 0, B: 50 });
  assert.deepEqual(bridge.totaux(p), { A: 650, B: 50 });
  assert.equal(bridge.finie(p), false, 'pas de fin fixée');
  assert.deepEqual(bridge.resultat(p).vainqueurs, ['A']);
  assert.match(bridge.manque({ declarant: null, niveau: 3, couleur: 'SA' }, p), /déclarant/);
  assert.match(bridge.manque({ declarant: 'A', niveau: null, couleur: 'SA' }, p), /contrat/);
  assert.deepEqual(bridge.bornesEcart(4), [-10, 3]);
  assert.deepEqual(bridge.bornesEcart(7), [-13, 0]);
});

// --- Tarot ---

const tarotA = (n, donnes) => ({ participants: table(n), detail: { ...tarot.depart(), donnes } });
const prise = (suite) => ({ preneur: 'p4', contrat: 'garde', appele: null, bouts: 2, points: 49, petit: null, poignee: null, chelem: null, ...suite });

test('Tarot : l’exemple de la maquette (garde, 2 bouts, 49 points, petit au bout, poignée)', () => {
  const donne = prise({ petit: 'attaque', poignee: 'simple' });
  const p = tarotA(4, [donne]);
  assert.deepEqual(POINTS_A_FAIRE, [56, 51, 41, 36]);
  assert.equal(tarot.manque(donne, p), null);
  const m = tarot.marque(donne, p);
  assert.equal(m.valeur, 106);
  assert.deepEqual(m.points, { p1: -106, p2: -106, p3: -106, p4: 318 });
});

test('Tarot : les trois donnes de la feuille de marque de la maquette', () => {
  const p = tarotA(4, []);
  assert.deepEqual(tarot.marque(prise({ preneur: 'p1', contrat: 'prise', bouts: 0, points: 60 }), p).points, { p1: 87, p2: -29, p3: -29, p4: -29 });
  assert.deepEqual(tarot.marque(prise({ preneur: 'p2', contrat: 'garde', bouts: 2, points: 35 }), p).points, { p1: 62, p2: -186, p3: 62, p4: 62 });
  assert.deepEqual(tarot.marque(prise({ preneur: 'p3', contrat: 'sans', bouts: 3, points: 46 }), p).points, { p1: -140, p2: -140, p3: 420, p4: -140 });
  assert.equal(tarot.marque(prise({ contrat: 'contre', bouts: 1, points: 51 }), p).valeur, 150);
});

test('Tarot : petit au bout, poignée et chelems', () => {
  const p = tarotA(4, []);
  assert.equal(tarot.marque(prise({ points: 41, petit: 'defense' }), p).valeur, 30, '(25 + 0) × 2 - 20');
  assert.equal(tarot.marque(prise({ points: 38, petit: 'attaque' }), p).valeur, -36, '-(25 + 3) × 2 + 20');
  assert.equal(tarot.marque(prise({ points: 38, poignee: 'double' }), p).valeur, -86, 'la poignée va au camp qui gagne');
  assert.equal(tarot.marque(prise({ points: 45, poignee: 'triple' }), p).valeur, 98);
  assert.equal(tarot.marque(prise({ points: 87, bouts: 3, chelem: 'annonce' }), p).valeur, (25 + 51) * 2 + 400);
  assert.equal(tarot.marque(prise({ points: 87, bouts: 3, chelem: 'reussi' }), p).valeur, (25 + 51) * 2 + 200);
  assert.equal(tarot.marque(prise({ points: 60, bouts: 3, chelem: 'manque' }), p).valeur, (25 + 24) * 2 - 200);
  assert.equal(tarot.marque(prise({ points: 0, bouts: 0, chelem: 'defense' }), p).valeur, -(25 + 56) * 2 - 200);
});

test('Tarot : à trois et à cinq joueurs, la marque reste à somme nulle', () => {
  const trois = tarotA(3, []);
  assert.deepEqual(tarot.marque(prise({ preneur: 'p1', contrat: 'prise', points: 45 }), trois).points, { p1: 58, p2: -29, p3: -29 });
  const cinq = tarotA(5, []);
  assert.deepEqual(tarot.marque(prise({ preneur: 'p1', appele: 'p3', contrat: 'prise', points: 45 }), cinq).points, { p1: 58, p2: -29, p3: 29, p4: -29, p5: -29 });
  assert.deepEqual(tarot.marque(prise({ preneur: 'p1', appele: 'seul', contrat: 'prise', points: 45 }), cinq).points, { p1: 116, p2: -29, p3: -29, p4: -29, p5: -29 });
  assert.match(tarot.manqueContrat(prise({ preneur: 'p1', appele: null }), cinq), /appelé/);
  assert.match(tarot.manqueContrat(prise({ preneur: 'p1', appele: 'p1' }), cinq), /appelé/);
  assert.equal(tarot.manqueContrat(prise({ preneur: 'p1', appele: 'seul' }), cinq), null);
  for (const [n, t] of [[3, trois], [4, tarotA(4, [])], [5, cinq]]) {
    for (const contratJoue of ['prise', 'garde', 'sans', 'contre']) for (const points of [0, 30, 41, 56, 91]) {
      const m = tarot.marque(prise({ preneur: 'p2', appele: n === 5 ? 'p5' : null, contrat: contratJoue, points, petit: 'defense', poignee: 'simple' }), t);
      assert.equal(Object.values(m.points).reduce((a, b) => a + b, 0), 0, `${n} joueurs, ${contratJoue}, ${points}`);
    }
  }
});

test('Tarot : le demi-point va au camp qui gagne (à trois et à cinq)', () => {
  const trois = tarotA(3, []);
  assert.equal(tarot.marque(prise({ preneur: 'p1', contrat: 'prise', points: 40.5 }), trois).valeur, -26, '40 et demi avec deux bouts : chute de 1');
  assert.equal(tarot.marque(prise({ preneur: 'p1', contrat: 'prise', points: 41.5 }), trois).valeur, 26, '41 et demi : réussie de 1');
  assert.match(tarot.manque(prise({ points: 40.5 }), tarotA(4, [])), /demi/);
  assert.equal(tarot.manque(prise({ preneur: 'p1', points: 40.5 }), trois), null);
});

test('Tarot : ce qui manque à une donne, totaux et classement', () => {
  const p = tarotA(4, []);
  assert.match(tarot.manqueContrat(prise({ preneur: null }), p), /preneur/);
  assert.match(tarot.manqueContrat(prise({ contrat: null }), p), /contrat/);
  assert.match(tarot.manque(prise({ bouts: null }), p), /bouts/);
  assert.match(tarot.manque(prise({ points: null }), p), /points/);
  assert.match(tarot.manque(prise({ points: 92 }), p), /91/);
  const partie = tarotA(4, [prise({ petit: 'attaque', poignee: 'simple' }), prise({ preneur: 'p1', contrat: 'prise', bouts: 0, points: 60 }), tarot.nouvelleDonne()]);
  assert.deepEqual(tarot.totaux(partie), { p1: -19, p2: -135, p3: -135, p4: 289 });
  const r = tarot.resultat(partie);
  assert.deepEqual(r.vainqueurs, ['p4']);
  assert.deepEqual(r.rangs, { p4: 1, p1: 2, p2: 3, p3: 3 });
  assert.equal(tarot.finie(partie), false);
});

// --- Branchement des quatre jeux ---

test('lot E : les quatre jeux ont leur module, leurs bornes et leur rappel', () => {
  for (const [id, nom] of [['tarot', 'Tarot'], ['belote-coinche', 'Belote / Coinche'], ['bridge', 'Bridge'], ['tichu', 'Tichu']]) {
    const jeu = { id, nom, equipes: id !== 'tarot' };
    assert.equal(moduleDuJeu(jeu).id, id);
    const rappel = rappelDuJeu(jeu);
    assert.equal(rappel.verifie, true);
    assert.ok(rappel.lignes.length >= 3, id);
    for (const ligne of rappel.lignes) assert.ok(!/[\u2014\u2013]/.test(ligne), `${id} : tiret long dans le rappel`);
  }
  const jeuTarot = { id: 'tarot', nom: 'Tarot' };
  assert.equal(refusTablee(jeuTarot, table(4)), null);
  assert.ok(refusTablee(jeuTarot, table(2)));
  assert.ok(refusTablee(jeuTarot, table(6)));
  for (const id of ['belote-coinche', 'bridge', 'tichu']) {
    const jeu = { id, nom: id, equipes: true };
    assert.equal(refusTablee(jeu, EQUIPES), null, id);
    assert.match(refusTablee(jeu, table(4)), /deux équipes de deux/, `${id} : quatre joueurs sans équipes`);
    assert.match(refusTablee(jeu, [{ joueurs: ['j1', 'j2', 'j3'] }, { joueurs: ['j4'] }]), /deux équipes de deux/, `${id} : trois contre un`);
    assert.ok(refusTablee(jeu, [{ joueurs: ['j1'] }, { joueurs: ['j2'] }]), `${id} : deux joueurs`);
  }
});

test('lot E : une partie sans donne jouée ne se termine pas ; une donne incomplète bloque', () => {
  const vide = { module: 'tichu', participants: EQUIPES, detail: tichu.depart() };
  assert.match(blocage(vide), /Aucune manche/);
  const incomplete = { module: 'bridge', participants: EQUIPES, detail: { donnes: [{ declarant: 'A', niveau: null, couleur: null, contre: 0, ecart: 0 }] } };
  assert.match(blocage(incomplete), /Donne 1/);
  assert.throws(() => bridge.resultat(incomplete));
});

test('lot E : les textes de la marque n’emploient pas de tiret long', () => {
  const nom = (id) => ({ A: 'Camille et Hugo', B: 'Inès et Yanis', j1: 'Camille', j2: 'Hugo', j3: 'Inès', j4: 'Yanis', p1: 'Camille', p2: 'Hugo', p3: 'Inès', p4: 'Yanis' }[id] ?? id);
  const textes = [
    tichu.marque({ premier: 'j4', annonces: { j2: 'grand', j4: 'tichu' }, double: null, cartes: 65 }, enEquipes(tichu, []), nom),
    beloteCoinche.marque(enchere('A', 100, { points: 112, belote: 'A' }), coinche([]), nom),
    beloteCoinche.marque({ preneurs: 'B', points: 96, capot: false, belote: null }, belote([]), nom),
    bridge.marque({ declarant: 'A', vulnerable: true, niveau: 4, couleur: 'P', contre: 0, ecart: 1 }, enEquipes(bridge, []), nom),
    tarot.marque(prise({ petit: 'attaque', poignee: 'simple' }), tarotA(4, []), nom),
  ];
  for (const m of textes) {
    for (const t of [m.titre, m.court, ...m.lignes]) { assert.equal(typeof t, 'string'); assert.ok(t.length > 0); assert.ok(!/[\u2014\u2013]/.test(t), t); }
  }
  assert.equal(textes[0].titre, 'Camille et Hugo −135, Inès et Yanis +135');
  assert.deepEqual(textes[0].lignes, ['65 de cartes - 200 de Grand Tichu manqué (Hugo)', '35 de cartes + 100 de Tichu réussi (Yanis)']);
  assert.equal(textes[1].titre, 'Contrat réussi : 230 pour Camille et Hugo');
  assert.deepEqual(textes[1].lignes, ['110 de points faits + 100 de contrat + 20 de belote', 'Inès et Yanis : 50']);
  assert.equal(textes[2].titre, 'Réussi : 96 pour Inès et Yanis');
  assert.equal(textes[3].titre, '650 points pour Nord-Sud');
  assert.deepEqual(textes[3].lignes, ['150 de levées (4 piques et une de mieux) + 500 de manche vulnérable']);
  assert.equal(textes[4].titre, 'Garde réussie de 8 : 106 points');
  assert.deepEqual(textes[4].lignes, ['(25 + 8 + 10 de petit au bout) × 2 + 20 de poignée', 'Yanis +318, les trois autres −106 chacun']);
  assert.equal(tarot.marque(prise({ preneur: 'p3', contrat: 'sans', bouts: 3, points: 46 }), tarotA(4, []), nom).court, 'Garde sans d’Inès');
  assert.equal(tarot.marque(prise({ preneur: 'p2', points: 35 }), tarotA(4, []), nom).court, 'Garde de Hugo, chute');
});

test('lot E : les couleurs fixes des écrans restent lisibles', async () => {
  const { contraste } = await import('../js/socle/theme.js');
  const { THEMES, COULEURS_BRIDGE, COULEURS_TICHU } = await import('../js/jeux/themes.js');
  for (const id of ['tarot', 'belote-coinche', 'bridge', 'tichu']) {
    const t = THEMES[id];
    assert.ok(t, id);
    assert.ok(contraste(t.texte, t.fond) >= 7, `${id} : texte`);
    assert.ok(contraste(t.second, t.fond) >= 4.5, `${id} : second`);
    assert.ok(contraste(t.second, t.surface) >= 4.5, `${id} : second sur surface`);
    assert.ok(contraste(t.surPlein, t.plein) >= 4.5, `${id} : bouton plein`);
    assert.ok(contraste(t.or, t.surface) >= 4.5, `${id} : or sur surface`);
  }
  // Bridge : chaque couleur de carte se lit sur la carte ivoire, et sur la carte choisie (plus claire).
  for (const c of ['trefle', 'carreau', 'coeur', 'pique']) assert.ok(contraste(COULEURS_BRIDGE[c], COULEURS_BRIDGE.carte) >= 3, `Bridge : ${c}`);
  assert.ok(contraste(COULEURS_BRIDGE.encre, COULEURS_BRIDGE.carte) >= 7);
  // Tichu : encre sombre sur l'annonce réussie, blanc cassé sur l'annonce manquée.
  assert.ok(contraste(COULEURS_TICHU.encre, COULEURS_TICHU.reussie) >= 4.5);
  assert.ok(contraste(COULEURS_TICHU.encreManquee, COULEURS_TICHU.manquee) >= 4.5);
});
