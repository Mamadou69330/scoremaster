// Étape 12, famille 3 : Paper Dungeons, la feuille entière (donjon, héros, artefacts, potions, gemmes, sbires, dégâts) et
// toutes les cartes (12 donjons, 12 monstres, 16 pouvoirs, 16 objectifs, 16 missions).
// Feuille et cartes relues le 30 décembre 2026 sur les photos de la critique de whatsericplaying.com, agrandies ; règle
// lue sur rulespal.com. L'exemple chiffré de la règle (la Chimère à 16, 13 et 22) sert de test.
// Recoupements de la lecture : trois sbires par famille, un de chaque niveau ; autant de sbires que de cases sur leur
// piste ; huit gemmes de A à H, et deux de plus par les bonus pour les dix cases de leur piste ; sept pans de mur
// ajoutés par chaque carte Donjon ; les trois monstres de chaque donjon atteignables sans artefact.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  paperDungeons as pd, SALLES, MURS, EAUX, DONJONS, MONSTRES, HEROS, ARTEFACTS, POUVOIRS, OBJECTIFS, MISSIONS, PISTE_GEMMES, PISTE_SBIRES,
  PENALITES, NIVEAU_BAS, MANCHES, SOLO, passage,
} from '../js/jeux/paper-dungeons.js';
import { moduleDuJeu, rappelDuJeu, optionsDuJeu } from '../js/jeux/index.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, joueurs: [`j${i + 1}`] }));
const partie = (n, detail) => ({ participants: table(n), detail });
const ids = (n) => table(n).map((p) => p.id);
const avec = (feuille, plus = {}) => ({ ...pd.depart(), donjon: 0, ...plus, feuilles: { p1: feuille, ...(plus.feuilles ?? {}) } });
const f = (d, id = 'p1') => pd.feuille(d, id);
const e = (d, id = 'p1') => pd.etat(d, id);
const heros = (guerrier, mage, clerc, voleur) => ({ guerrier, mage, clerc, voleur });
function suite(d, ...coups) {
  for (const [nom, ...args] of coups) {
    const apres = pd[nom](d, 'p1', ...args);
    assert.ok(apres, `coup refusé : ${nom} ${JSON.stringify(args)}`);
    d = apres;
  }
  return d;
}
const marche = (d, ...salles) => suite(d, ...salles.map((s) => ['entrer', s]));
const TOUTES = Object.keys(SALLES);

// --- La feuille ---

test('la feuille : 42 salles, douze sbires (trois par famille, aux niveaux 3, 4 et 5), seize pièges, huit gemmes', () => {
  assert.equal(TOUTES.length, 42);
  const sbires = TOUTES.filter((s) => SALLES[s].sbire);
  assert.equal(sbires.length, 12);
  assert.equal(PISTE_SBIRES.length, 12);
  for (const { id } of HEROS) assert.deepEqual(sbires.filter((s) => SALLES[s].sbire === id).map((s) => SALLES[s].niveau).sort(), [3, 4, 5], id);
  assert.equal(TOUTES.filter((s) => SALLES[s].piege).length, 16);
  assert.deepEqual(TOUTES.map((s) => SALLES[s].gemme).filter(Boolean).sort(), [...'ABCDEFGH']);
  assert.equal(PISTE_GEMMES.length, 8 + 2);
  assert.deepEqual(TOUTES.filter((s) => SALLES[s].sbire && SALLES[s].piege), [], 'une salle a un sbire ou un piège, jamais les deux');
});

test('la feuille : valeurs des pistes', () => {
  assert.deepEqual(PISTE_SBIRES, [1, 3, 4, 6, 8, 10, 12, 14, 16, 19, 22, 25]);
  assert.deepEqual(PISTE_GEMMES.map((g) => g.vaut), [3, 6, 10, 15, 20, 25, 30, 36, 42, 48]);
  assert.deepEqual(PISTE_GEMMES.map((g) => g.bonus ?? null), [null, 'artefact', null, 'potion', null, 'niveau', null, 'potion', null, 'artefact']);
  assert.deepEqual(NIVEAU_BAS, [0, 3, 6, 8, 11, 14]);
  assert.deepEqual(PENALITES, [[3, 1], [6, 3], [9, 6], [12, 9], [15, 13], [18, 17], [21, 21], [24, 25]]);
  assert.deepEqual(ARTEFACTS.map((a) => [a.id, a.heros ?? null, a.gloire]), [['epee', 'guerrier', 0], ['sceptre', 'mage', -1], ['medaillon', 'clerc', 1], ['cape', 'voleur', 0],
    ['couronne', null, 4], ['chaudron', null, 0], ['armure', null, 2], ['grimoire', null, 3]]);
});

test('les donjons : sept pans de mur chacun, hors des murs imprimés, et tous différents', () => {
  assert.equal(DONJONS.length, 12);
  for (const [k, d] of DONJONS.entries()) {
    assert.equal(new Set(d.murs).size, 7, `donjon ${k + 1}`);
    assert.ok(d.murs.every((m) => !MURS.includes(m)), `donjon ${k + 1} : un mur est déjà imprimé`);
    assert.ok(d.monstres.length === 3 && d.monstres.every((s) => SALLES[s]));
  }
  assert.equal(new Set(DONJONS.map((d) => [...d.murs].sort().join())).size, 12);
  assert.equal(EAUX.length, 7);
});

test('les donjons : sans artefact, les trois monstres s’atteignent, et toutes les salles sauf B7, murée, et un coin du huitième', () => {
  for (const [k] of DONJONS.entries()) {
    const vues = new Set(['A1', 'B1', 'C1', 'D1', 'E1', 'F1']);
    for (const s of vues) for (const t of TOUTES) if (!vues.has(t)) { const p = passage(k, s, t); if (p && !p.mur && !p.eau) vues.add(t); }
    for (const s of DONJONS[k].monstres) assert.ok(vues.has(s), `donjon ${k + 1} : ${s}`);
    assert.deepEqual(TOUTES.filter((s) => !vues.has(s)).sort(), k === 7 ? ['B7', 'E6', 'E7', 'F5', 'F6', 'F7'] : ['B7'], `donjon ${k + 1}`);
  }
});

test('les passages : voisines, murs, eaux, arches qui relient A2 à F2 et A4 à F4', () => {
  assert.equal(passage(0, 'A1', 'C1'), null);
  assert.equal(passage(0, 'A1', 'B2'), null);
  assert.deepEqual(passage(0, 'A1', 'A2'), { mur: false, eau: true });
  assert.deepEqual(passage(0, 'D1', 'D2'), { mur: true, eau: false });
  assert.deepEqual(passage(0, 'A2', 'F2'), { mur: false, eau: false });
  assert.deepEqual(passage(0, 'F4', 'A4'), { mur: false, eau: false });
  assert.equal(passage(0, 'A3', 'F3'), null);
  assert.deepEqual(passage(6, 'D6', 'E6'), { mur: true, eau: true }, 'au septième donjon, un mur longe la rivière');
});

test('les cartes : douze monstres, seize pouvoirs, seize objectifs, seize missions', () => {
  assert.deepEqual(MONSTRES.map((m) => m.lettre), [...'ABCDEFGHIJKL']);
  for (const rang of [1, 2, 3]) {
    const quatre = MONSTRES.filter((m) => m.rang === rang);
    assert.equal(quatre.length, 4);
    assert.deepEqual(quatre.map((m) => m.faible).sort(), ['clerc', 'guerrier', 'mage', 'voleur']);
    for (const m of quatre) assert.deepEqual([m.seuils, m.gloires, m.degats, m.fuite], { 1: [[9, 13, 17], [2, 4, 6], [3, 2, 1], 3], 2: [[14, 18, 22], [3, 5, 7], [4, 3, 2], 4], 3: [[18, 23, 28], [4, 6, 8], [5, 4, 3], 5] }[rang]);
  }
  assert.deepEqual(MONSTRES.map((m) => m.disparaissent?.join('') ?? ''), ['AD', 'AC', 'BD', 'BC', 'EF', 'FG', 'EH', 'GH', '', '', '', '']);
  assert.deepEqual(MONSTRES.map((m) => m.prime), ['niveau', 'artefact', 'potions', 'gloire', 'niveau', 'gloire', 'artefact', 'potions', 'gloire', 'gloire', 'gloire', 'gloire']);
  assert.equal(new Set(POUVOIRS.map((x) => x.id)).size, 16);
  assert.deepEqual(Object.fromEntries(POUVOIRS.map((x) => [x.id, x.gloire])), { assassin: 0, alchimiste: -1, veteran: -3, rodeur: -1, guerisseur: 2, belluaire: -2, barbare: 0, berserker: -2, chaman: 3, artisan: -3, voyante: 2, chasseur: 0, noble: -1, eclaireur: -2, marchand: -1, psionique: 2 });
  assert.equal(new Set(OBJECTIFS.map((x) => x.id)).size, 16);
  assert.equal(new Set(MISSIONS.map((x) => x.id)).size, 16);
  assert.deepEqual(SOLO, [6, 5, 4, 4, 3, 3, 2, 1]);
  assert.equal(MANCHES, 8);
});

// --- Départ et héros ---

test('le départ : quatre héros au niveau 1, quatre points de vie, zéro', () => {
  const d = pd.depart();
  assert.deepEqual([f(d).heros, e(d).sante, e(d).position], [heros(1, 1, 1, 1), 4, null]);
  assert.deepEqual([d.donjon, d.monstres, d.missions, pd.manche(d), pd.phase(d)], [null, [null, null, null], [], 1, 0]);
  assert.equal(pd.total(d, 'p1'), 0);
});

test('héros : chaque niveau donne un point de vie ; pas au-delà de 6', () => {
  const d = suite(avec({}), ['monter', 'mage'], ['monter', 'mage']);
  assert.deepEqual([f(d).heros.mage, e(d).sante], [3, 6]);
  assert.equal(pd.monter(avec({ heros: heros(6, 1, 1, 1) }), 'p1', 'guerrier'), null);
  assert.equal(pd.monter(d, 'p1', 'barde'), null);
});

test('voleur au niveau 4 : une gemme bonus ; noble au niveau 5 : un artefact à fabriquer', () => {
  const d = suite(avec({ heros: heros(1, 1, 1, 3) }), ['monter', 'voleur']);
  assert.deepEqual([e(d).gemmes, f(d).gemmesBonus], [1, 1]);
  assert.equal(e(suite(d, ['monter', 'voleur'])).gemmes, 1);
  assert.deepEqual(f(suite(avec({ pouvoir: 'noble', heros: heros(1, 4, 1, 1) }), ['monter', 'mage'])).carnet, ['artefact']);
});

test('héros au décompte : le bouclier du plus faible, plus 1 par héros au niveau 6', () => {
  const points = (...n) => pd.decompte(avec({ heros: heros(...n) }), 'p1').heros;
  assert.deepEqual([points(1, 6, 6, 6), points(3, 3, 4, 5), points(2, 2, 2, 2), points(4, 4, 4, 4), points(5, 5, 5, 5), points(6, 6, 6, 6)], [3, 6, 3, 8, 11, 18]);
});

// --- Potions, gemmes, artefacts ---

test('potions : deux par dé, trois à l’alchimiste ; bonus à la 4e, la 8e et la 12e ; douze au plus', () => {
  let d = suite(avec({}), ['brasser'], ['brasser']);
  assert.deepEqual([f(d).potions, f(d).carnet], [4, ['niveau']]);
  d = suite(d, ['brasser'], ['brasser']);
  assert.deepEqual([f(d).potions, f(d).carnet], [8, ['niveau', 'artefact']]);
  d = suite(d, ['brasser'], ['brasser']);
  assert.deepEqual([f(d).potions, e(d).gemmes], [12, 1]);
  assert.equal(pd.brasser(d, 'p1'), null);
  assert.equal(f(suite(avec({ potions: 11 }), ['brasser'])).potions, 12);
  assert.equal(f(suite(avec({ pouvoir: 'alchimiste' }), ['brasser'])).potions, 3);
});

test('artefacts : deux moitiés, 1 point par case, puis l’effet et la gloire de l’artefact fini', () => {
  const vaut = (artefacts) => pd.decompte(avec({ artefacts }), 'p1').artefacts;
  assert.deepEqual([vaut({ couronne: 1 }), vaut({ couronne: 2 }), vaut({ sceptre: 2 }), vaut({ medaillon: 2, armure: 2, grimoire: 1 })], [1, 6, 1, 3 + 4 + 1]);
  assert.equal(pd.fabriquer(avec({ artefacts: { epee: 2 } }), 'p1', 'epee'), null);
  assert.equal(pd.fabriquer(avec({}), 'p1', 'bague'), null);
  assert.equal(f(suite(avec({ artefacts: { chaudron: 1 } }), ['fabriquer', 'chaudron'])).potions, 3);
  assert.deepEqual(f(suite(avec({ artefacts: { grimoire: 1 } }), ['fabriquer', 'grimoire'])).carnet, ['niveau']);
  assert.deepEqual(f(suite(avec({ artefacts: { sceptre: 1 } }), ['fabriquer', 'sceptre'])).carnet, ['sbire', 'sbire']);
});

test('gemmes : la valeur de la dernière case, et un bonus une case sur deux ; le marchand prépare une potion à chacune', () => {
  const gemmes = (n) => pd.decompte(avec({ gemmesBonus: n }), 'p1').gemmes;
  assert.deepEqual([0, 1, 5, 10].map(gemmes), [0, 3, 20, 48]);
  const d = marche(avec({ pouvoir: 'marchand', heros: heros(5, 5, 5, 5), artefacts: { medaillon: 2 }, gemmesBonus: 1 }), 'A1', 'A2');
  assert.deepEqual([e(d).gemmes, f(d).carnet, f(d).potions], [2, ['artefact'], 2 + 1]);
});

test('le carnet : un geste raye l’action qui lui correspond, et une action se raye à la main', () => {
  const d = avec({ carnet: ['niveau', 'artefact', 'niveau'] });
  assert.deepEqual(f(suite(d, ['monter', 'clerc'])).carnet, ['artefact', 'niveau']);
  assert.deepEqual(f(suite(d, ['fabriquer', 'cape'])).carnet, ['niveau', 'niveau']);
  assert.deepEqual(f(suite(d, ['rayer', 1])).carnet, ['niveau', 'niveau']);
  assert.equal(pd.rayer(d, 'p1', 3), null);
});

// --- L'exploration ---

test('exploration : on entre par la rangée du bas, puis de salle en salle ; murs et eaux arrêtent', () => {
  const d = avec({});
  assert.deepEqual([pd.motifPas(pd.depart(), 'p1', 'A1'), pd.motifPas(d, 'p1', 'Z9'), pd.motifPas(d, 'p1', 'A2'), pd.motifPas(d, 'p1', 'C1')], ['donjon', 'salle', 'entree', null]);
  const c = marche(d, 'C1');
  assert.deepEqual([pd.motifPas(c, 'p1', 'C1'), pd.motifPas(c, 'p1', 'E1'), pd.motifPas(c, 'p1', 'C2'), pd.motifPas(c, 'p1', 'D1')], ['loin', 'loin', null, null]);
  const dd = marche(c, 'D1');
  assert.deepEqual([pd.motifPas(dd, 'p1', 'D2'), pd.motifPas(dd, 'p1', 'E1')], ['mur', 'mur'], 'mur imprimé, puis mur de la carte');
  assert.equal(pd.entrer(dd, 'p1', 'D2'), null);
  const a = marche(d, 'A1');
  assert.equal(pd.motifPas(a, 'p1', 'A2'), 'eau');
  assert.equal(pd.motifPas(avec({ chemin: ['A1'], artefacts: { medaillon: 2 } }), 'p1', 'A2'), null);
  assert.equal(pd.motifPas(avec({ chemin: ['D1'], artefacts: { cape: 2 } }), 'p1', 'D2'), null);
  assert.equal(pd.motifPas(avec({ chemin: ['D1'], artefacts: { cape: 1 } }), 'p1', 'D2'), 'mur', 'une moitié ne suffit pas');
  assert.equal(pd.motifPas(avec({ chemin: ['D6'], artefacts: { cape: 2 } }, { donjon: 6 }), 'p1', 'E6'), 'eau');
});

test('sbire : les dégâts de l’écart de niveau, puis le trésor ; rien quand on revient', () => {
  // A1 : fantôme de niveau 3 contre le mage, puis deux potions ; les dégâts tombent avant les potions.
  const d = marche(avec({}), 'A1');
  assert.deepEqual([f(d).coeurs, f(d).amortis, f(d).potions, f(d).sbires], [2, 0, 2, ['A1']]);
  assert.equal(pd.decompte(d, 'p1').sbires, 1);
  const r = marche(d, 'B1', 'A1');
  assert.deepEqual([f(r).potions, f(r).sbires.length, e(r).salles], [2, 2, 2]);
  assert.equal(f(marche(avec({ heros: heros(1, 3, 1, 1) }), 'A1')).coeurs, 0);
  assert.equal(f(marche(avec({ artefacts: { armure: 2 } }), 'A1')).coeurs, 1, 'l’armure des héros : + 1 contre les sbires');
});

test('piège : 1 dégât à chaque passage, sauf à l’éclaireur ; artefact et niveau vont au carnet', () => {
  const d = marche(avec({}), 'E1');
  assert.deepEqual([f(d).coeurs, f(d).carnet], [1, ['artefact']]);
  const r = marche(d, 'F1', 'E1');
  assert.deepEqual([f(r).coeurs, f(r).carnet, f(r).amortis], [1, ['artefact'], 1], 'la potion de F1 amortit le second passage');
  assert.equal(f(marche(avec({ pouvoir: 'eclaireur' }), 'E1')).coeurs, 0);
});

test('dégâts : deux par potion d’abord, puis les cœurs ; on meurt une seule fois, au-delà de ses points de vie', () => {
  let d = suite(avec({ potions: 1 }), ['blesser', 3]);
  assert.deepEqual([f(d).amortis, f(d).coeurs, f(d).mort], [2, 1, false]);
  d = suite(d, ['blesser', 3]);
  assert.deepEqual([f(d).coeurs, f(d).mort], [4, false]);
  d = suite(d, ['blesser', 1]);
  assert.deepEqual([f(d).coeurs, f(d).mort, pd.decompte(d, 'p1').resurrection, pd.decompte(d, 'p1').degats], [5, true, -9, -1]);
  assert.equal(pd.decompte(suite(d, ['blesser', 4]), 'p1').total, -6 - 9);
  assert.deepEqual([2, 3, 11, 12, 24].map((n) => pd.decompte(avec({ coeurs: n }), 'p1').degats), [0, -1, -6, -9, -25]);
});

test('un dégât s’efface à la main, et la résurrection se bascule', () => {
  const d = avec({ potions: 1, amortis: 2, coeurs: 1 });
  assert.deepEqual([f(suite(d, ['soigner'])).coeurs, f(suite(d, ['soigner'], ['soigner'])).amortis], [0, 1]);
  assert.equal(pd.soigner(avec({}), 'p1'), null);
  assert.equal(f(suite(d, ['basculerMort'])).mort, true);
});

test('la gemme prise par un autre à une manche passée n’est plus là ; à la même manche, chacun la prend', () => {
  const fort = { heros: heros(5, 5, 5, 5), artefacts: { medaillon: 2 }, chemin: ['A1'] };
  let d = avec(fort, { feuilles: { p2: fort } });
  d = pd.entrer(d, 'p1', 'A2');
  assert.deepEqual(f(d).gemmes, { A: 1 });
  assert.deepEqual(f(pd.entrer(d, 'p2', 'A2'), 'p2').gemmes, { A: 1 });
  const apres = pd.entrer({ ...d, manche: 2 }, 'p2', 'A2');
  assert.deepEqual([f(apres, 'p2').gemmes, pd.gemmesParties({ ...d, manche: 2 }, 'p2', 2)], [{}, ['A']]);
});

test('le sceptre ou l’assassin tue un sbire à distance ; sa salle garde son trésor', () => {
  let d = suite(avec({ carnet: ['sbire', 'sbire'] }), ['tuer', 'B1']);
  assert.deepEqual([f(d).sbires, f(d).carnet, f(d).coeurs], [['B1'], ['sbire'], 0]);
  assert.equal(pd.tuer(d, 'p1', 'B1'), null);
  assert.equal(pd.tuer(d, 'p1', 'C1'), null);
  d = marche(d, 'B1');
  assert.deepEqual([f(d).coeurs, f(d).carnet, f(d).sbires], [0, ['sbire', 'artefact'], ['B1']]);
});

test('belluaire et chaman : un artefact, une potion, tous les trois sbires', () => {
  assert.deepEqual(f(suite(avec({ pouvoir: 'belluaire', sbires: ['A5', 'F5'] }), ['tuer', 'B1'])).carnet, ['artefact']);
  assert.equal(f(suite(avec({ pouvoir: 'chaman', sbires: ['A5', 'F5'] }), ['tuer', 'B1'], ['tuer', 'D1'])).potions, 1);
});

// --- Les cartes ---

test('pouvoirs de mise en place : assassin, vétéran, guérisseur, artisan, chasseur de trésors', () => {
  const apres = (id) => f(suite(avec({}), ['choisirPouvoir', id]));
  assert.deepEqual(apres('assassin').carnet, ['sbire', 'sbire']);
  assert.deepEqual(apres('veteran').carnet, ['niveau', 'niveau']);
  assert.deepEqual(apres('artisan').carnet, ['artefact', 'artefact']);
  assert.equal(apres('guerisseur').potions, 2);
  assert.equal(apres('chasseur').gemmesBonus, 1);
  assert.equal(pd.choisirPouvoir(avec({}), 'p1', 'barde'), null);
});

test('un pouvoir se change tant que rien n’est joué, plus après', () => {
  let d = suite(avec({}), ['choisirPouvoir', 'veteran'], ['choisirPouvoir', 'guerisseur']);
  assert.deepEqual([f(d).pouvoir, f(d).carnet, f(d).potions], ['guerisseur', [], 2]);
  d = suite(d, ['choisirObjectif', 'potions'], ['choisirPouvoir', null]);
  assert.deepEqual([f(d).pouvoir, f(d).objectif, f(d).potions], [null, 'potions', 0]);
  d = suite(d, ['choisirPouvoir', 'noble'], ['monter', 'mage']);
  assert.equal(pd.choisirPouvoir(d, 'p1', 'veteran'), null);
  assert.ok(pd.choisirObjectif(d, 'p1', 'sante'), 'l’objectif, lui, se corrige toujours');
});

test('objectifs : 2, 4 ou 6 points selon le palier', () => {
  const vaut = (objectif, feuille, plus) => pd.decompte(avec({ objectif, ...feuille }, plus), 'p1').objectif;
  const chemin = (...lignes) => lignes.flatMap((n) => [...'ABCDEF'].map((c) => `${c}${n}`));
  assert.deepEqual([1, 2, 4, 5, 7, 10].map((n) => vaut('gemmes', { gemmesBonus: n })), [0, 2, 2, 4, 6, 6], 'l’exemple de la règle : 2, 5, 7 gemmes');
  assert.deepEqual([5, 6, 9, 12].map((n) => vaut('potions', { potions: n })), [0, 2, 4, 6]);
  assert.deepEqual([[2, 3, 3, 3], [3, 3, 3, 3], [4, 4, 4, 4], [5, 5, 5, 5]].map((n) => vaut('sante', { heros: heros(...n) })), [0, 2, 4, 6]);
  assert.deepEqual([[5, 5, 1, 1], [5, 6, 5, 1], [5, 5, 5, 5]].map((n) => vaut('heros5', { heros: heros(...n) })), [2, 4, 6]);
  assert.equal(vaut('artefacts', { artefacts: { epee: 2, cape: 2, couronne: 2, armure: 1 } }), 2);
  assert.equal(vaut('lignes', { chemin: chemin(1, 3) }), 4);
  assert.equal(vaut('colonnes', { chemin: chemin(1, 2, 3, 4) }), 6);
  assert.equal(vaut('coins', { chemin: ['A1', 'F1', 'A7'] }), 6);
  assert.equal(vaut('bord', { chemin: chemin(1, 7) }), 2, 'douze salles du bord');
  assert.equal(vaut('salles', { chemin: chemin(1, 2, 3, 4) }), 2);
  assert.equal(vaut('sbires', { sbires: ['A1', 'B1', 'D1', 'E2', 'A2', 'F3', 'C4'] }), 4);
  assert.deepEqual([vaut('sbires3', { sbires: ['A1', 'B1', 'D1', 'E2', 'A2'] }), vaut('sbires4', { sbires: ['A2', 'F3'] }), vaut('sbires5', { sbires: ['A5', 'F5', 'D6'] })], [6, 2, 4]);
  // Pièges, murs et rivières franchis : E1 et F2 (pièges), A2 par l'arche, A1 par l'eau, puis A2 par l'eau.
  assert.equal(vaut('passages', { chemin: ['E1', 'F1', 'F2', 'A2', 'A1', 'A2'] }), 2);
  // La gloire des combats : ce qu'on y a gagné, sans retrancher les fuites.
  assert.equal(vaut('gloire', { combats: [{ gloire: 6, prime: 2 }, { gloire: -4 }, { gloire: 8, prime: 0 }] }), 4);
});

test('missions : 4 points aux premiers, à la même manche chacun les prend ; rien aux suivants', () => {
  let d = { ...avec({ potions: 6 }, { feuilles: { p2: { potions: 6 }, p3: { potions: 7 } } }), missions: ['potions8', 'gemmes4', 'sante12'] };
  d = pd.brasser(d, 'p1');
  assert.deepEqual(f(d).missions, { potions8: 1 });
  d = pd.brasser(d, 'p2');
  d = pd.brasser({ ...d, manche: 2 }, 'p3');
  const m = (id) => pd.decomptes(partie(3, d))[id].missions;
  assert.deepEqual([m('p1'), m('p2'), m('p3')], [4, 4, 0]);
  assert.equal(pd.decomptes(partie(1, { ...d, feuilles: { p1: { missions: { potions8: 2 } } } })).p1.missions, 5, 'en solo : 5 points à la manche 2');
});

test('missions : les seize conditions', () => {
  const faite = (id, feuille, plus = {}) => MISSIONS.find((m) => m.id === id).faite(pd.faits({ ...avec(feuille), ...plus }, 'p1'));
  const colonne = [1, 2, 3, 4, 5, 6, 7].map((n) => `A${n}`);
  const oui = {
    colonne: { chemin: colonne }, ligne: { chemin: [...'ABCDEF'].map((c) => `${c}1`) }, artefacts4: { artefacts: { epee: 2, cape: 2, armure: 2, chaudron: 2 } }, potions8: { potions: 8 },
    monstres3: { chemin: DONJONS[0].monstres }, sbires6: { sbires: ['A1', 'B1', 'D1', 'E2', 'A2', 'F3'] }, deux5: { heros: heros(5, 5, 1, 1) }, coins2: { chemin: ['A1', 'F7'] },
    trois4: { heros: heros(4, 4, 4, 1) }, sante12: { heros: heros(3, 3, 3, 3) }, pieges5: { chemin: ['E1', 'F1', 'E1', 'F1', 'E1', 'F1', 'E1', 'F1', 'F2'] }, quatre4: { heros: heros(4, 4, 4, 4) },
    un6: { heros: heros(6, 1, 1, 1) }, niveaux3: { sbires: ['A1', 'A2', 'A5'] }, salles15: { chemin: [...colonne, ...colonne.map((s) => s.replace('A', 'B')), 'C1'] }, gemmes4: { gemmes: { A: 1, B: 1 }, gemmesBonus: 2 },
  };
  assert.deepEqual(Object.keys(oui).sort(), MISSIONS.map((m) => m.id).sort());
  for (const [id, feuille] of Object.entries(oui)) assert.ok(faite(id, feuille), id);
  const non = { colonne: { chemin: colonne.slice(1) }, coins2: { chemin: ['A1'] }, sante12: { heros: heros(3, 3, 3, 2) }, pieges5: { chemin: ['E1', 'F1', 'E1'] }, niveaux3: { sbires: ['A1', 'B1', 'A2'] }, quatre4: { heros: heros(4, 4, 4, 3) }, trois4: { heros: heros(6, 6, 3, 3) } };
  for (const [id, feuille] of Object.entries(non)) assert.ok(!faite(id, feuille), id);
});

test('cartes de la table : trois missions différentes, un monstre par rang ; le donjon se choisit avant d’explorer', () => {
  let d = pd.choisirMission(pd.choisirMission(pd.depart(), 'gemmes4'), 'un6');
  assert.deepEqual(d.missions, ['gemmes4', 'un6']);
  assert.deepEqual(pd.choisirMission(d, 'gemmes4').missions, ['un6'], 'un second toucher la retire');
  d = pd.choisirMission(d, 'ligne');
  assert.equal(pd.choisirMission(d, 'colonne'), null);
  d = pd.choisirMonstre(pd.choisirMonstre(d, 'chimere'), 'dragon');
  assert.deepEqual(d.monstres, [null, 'chimere', 'dragon']);
  assert.deepEqual(pd.choisirMonstre(d, 'vampire').monstres, [null, 'vampire', 'dragon']);
  d = pd.choisirDonjon(d, 4);
  assert.equal(pd.choisirDonjon(d, 12), null);
  assert.equal(pd.choisirDonjon(d, 5).donjon, 5);
  assert.equal(pd.choisirDonjon(pd.entrer(d, 'p1', 'C1'), 5), null);
});

// --- Les manches et les combats ---

test('les crânes des dés : un dégât par crâne à chacun, une fois par manche ; ni au clerc de niveau 4, un de moins à la voyante', () => {
  const d = avec({}, { feuilles: { p2: { heros: heros(1, 1, 4, 1) }, p3: { pouvoir: 'voyante' } } });
  const apres = pd.cranes(d, ids(3), 2);
  assert.deepEqual(ids(3).map((id) => f(apres, id).coeurs), [2, 0, 1]);
  assert.equal(pd.cranesFaits(d), false);
  assert.equal(pd.cranesFaits(apres), true);
  assert.equal(pd.cranes(apres, ids(3), 1), null);
  assert.equal(pd.cranes(d, ids(3), 3), null, 'à trois crânes, on relance');
  assert.equal(pd.cranesFaits(pd.avancer(apres, ids(3))), false);
});

test('la Chimère, exemple de la règle : 16 gagne 3 et perd 4 cœurs, 13 fuit et perd 4 points, 22 gagne 7, perd 2 cœurs et fabrique', () => {
  const chemin = ['C1', DONJONS[0].monstres[1]];
  const d = avec({ heros: heros(3, 3, 4, 3), chemin }, { manche: 6, monstres: ['minotaure', 'chimere', 'dragon'], feuilles: { p2: { heros: heros(3, 2, 2, 3), chemin }, p3: { heros: heros(3, 5, 4, 5), chemin } } });
  assert.deepEqual(ids(3).map((id) => pd.force(d, id, 1)), [16, 13, 22]);
  assert.equal(pd.prochaine(d), 'combat');
  const apres = pd.avancer(d, ids(3));
  assert.deepEqual(ids(3).map((id) => pd.decompte(apres, id).monstres[1]), [3, -4, 7]);
  assert.deepEqual(ids(3).map((id) => f(apres, id).coeurs), [4, 0, 2]);
  assert.deepEqual(ids(3).map((id) => f(apres, id).carnet), [[], [], ['artefact']]);
  assert.deepEqual([pd.manche(apres), pd.phase(apres), pd.prochaine(apres)], [6, 1, 'manche']);
  assert.deepEqual([pd.manche(pd.avancer(apres, ids(3))), pd.phase(pd.avancer(apres, ids(3)))], [7, 0]);
});

test('force : guerrier au niveau 4, épée flamboyante, berserker ; le héros que craint le monstre compte double', () => {
  const force = (feuille) => pd.force(avec(feuille, { monstres: ['minotaure', null, null] }), 'p1', 0);
  assert.equal(force({}), 5);
  assert.equal(force({ heros: heros(4, 1, 1, 1) }), 7 + 4 + 1);
  assert.equal(force({ artefacts: { epee: 2 }, pouvoir: 'berserker' }), 5 + 3 + 2);
  assert.equal(pd.force(avec({}), 'p1', 0), null, 'sans carte Monstre, pas de force');
});

test('qui n’a pas atteint le monstre fuit, même fort ; le barbare ne prend pas de dégâts', () => {
  const chemin = ['C1', DONJONS[0].monstres[0]];
  const d = avec({ heros: heros(6, 6, 6, 6), chemin: ['C1'] }, { manche: 3, monstres: ['minotaure', null, null], feuilles: { p2: { heros: heros(3, 1, 2, 1), chemin, pouvoir: 'barbare' } } });
  const apres = pd.avancer(d, ids(2));
  assert.deepEqual([pd.decompte(apres, 'p1').monstres[0], f(apres, 'p1').coeurs], [-3, 0]);
  assert.deepEqual([pd.decompte(apres, 'p2').monstres[0], f(apres, 'p2').coeurs, f(apres, 'p2').carnet], [2, 0, ['niveau']], 'la prime va au plus fort de ceux qui se battent');
});

test('la prime du plus fort : rien à égalité, rien en solo ; deux potions, ou 2 points de plus', () => {
  const chemin = ['C1', ...DONJONS[0].monstres];
  const joue = (n, monstre, manche) => pd.avancer(avec({ heros: heros(5, 5, 5, 5), chemin }, { manche, monstres: [0, 1, 2].map((k) => (k === { 3: 0, 6: 1, 8: 2 }[manche] ? monstre : null)), feuilles: { p2: { heros: heros(5, 5, 5, n), chemin } } }), ids(2));
  assert.equal(f(joue(4, 'golem', 3)).potions, 2);
  assert.equal(f(joue(5, 'golem', 3)).potions, 0, 'égalité');
  assert.deepEqual(pd.decompte(joue(4, 'momie', 3), 'p1').monstres, [8, null, null]);
  assert.deepEqual(pd.decompte(joue(4, 'dragon', 8), 'p1').monstres[2], 6 + 2);
  const solo = pd.avancer(avec({ heros: heros(5, 5, 5, 5), chemin }, { manche: 3, monstres: ['momie', null, null] }), ids(1));
  assert.equal(pd.decompte(solo, 'p1').monstres[0], 6);
});

test('les gemmes qui disparaissent : en option à plusieurs, toujours en solo, après les combats des manches 3 et 6', () => {
  const d = avec({}, { manche: 3, monstres: ['minotaure', 'geant', null] });
  const quatre = (x) => pd.avancer(pd.avancer(x, ids(2)), ids(2));
  assert.deepEqual(pd.gemmesParties(quatre(d), 'p1', 2), []);
  assert.deepEqual(pd.gemmesParties(quatre({ ...d, disparition: true }), 'p1', 2), ['A', 'D']);
  assert.deepEqual(pd.gemmesParties({ ...d, disparition: true }, 'p1', 2), [], 'pas avant la fin du combat');
  assert.deepEqual(pd.gemmesParties({ ...d, manche: 7 }, 'p1', 1), ['A', 'D', 'E', 'F']);
  assert.equal(pd.depart({ disparition: 'oui' }).disparition, true);
  assert.deepEqual(pd.optionsDe({ disparition: true }), { disparition: 'oui' });
});

test('avancer : il faut la carte du monstre à la fin des manches 3, 6 et 8 ; la partie finit après le troisième', () => {
  assert.equal(pd.avancer(avec({}, { manche: 3 }), ids(1)), null);
  assert.equal(pd.manche(pd.avancer(avec({}), ids(1))), 2);
  const fin = pd.avancer(avec({}, { manche: 8, monstres: [null, null, 'hydre'] }), ids(1));
  assert.equal(pd.fin(partie(1, fin)), 'manches');
  assert.equal(pd.prochaine(fin), null);
  assert.equal(pd.avancer(fin, ids(1)), null);
  assert.equal(pd.fin(partie(1, avec({}, { manche: 8 }))), null);
});

// --- Le décompte ---

test('le décompte entier, bouclier par bouclier', () => {
  const d = avec({
    heros: heros(4, 6, 3, 5), artefacts: { epee: 2, couronne: 2, sceptre: 2, cape: 1 }, gemmes: { A: 2, C: 3 }, gemmesBonus: 2, sbires: ['A1', 'B1', 'D1', 'E2', 'C4'], coeurs: 7, mort: false,
    combats: [{ gloire: 4, prime: 0 }, { gloire: -4, prime: 0 }, { gloire: 6, prime: 2 }], pouvoir: 'chaman', objectif: 'gemmes', missions: { un6: 5 }, autres: 1,
  }, { missions: ['un6', 'ligne'] });
  const r = pd.decompte(d, 'p1');
  assert.deepEqual([r.monstres, r.heros, r.artefacts, r.gemmes, r.sbires, r.degats, r.resurrection, r.objectif, r.pouvoir, r.autres], [[4, -4, 8], 7, 7 + 4 - 1, 15, 8, -3, 0, 2, 3, 1]);
  assert.equal(pd.decomptes(partie(2, d)).p1.missions, 4);
  assert.equal(pd.totaux(partie(2, d)).p1, 8 + 7 + 10 + 15 + 8 - 3 + 2 + 3 + 1 + 4);
});

test('égalité : le plus de salles visitées, sinon victoire partagée', () => {
  const r = (a, b) => pd.resultat(partie(2, avec({ chemin: a }, { feuilles: { p2: { chemin: b } } })));
  assert.deepEqual(r(['C1', 'C2', 'C1'], ['C1']).vainqueurs, ['p1']);
  assert.deepEqual(r(['C1'], ['C2']).vainqueurs, ['p1', 'p2']);
});

test('une correction à la main, et ce qu’un coup a changé', () => {
  const d = avec({});
  assert.equal(f(suite(d, ['ajuster', 2], ['ajuster', -3])).autres, -1);
  assert.equal(pd.ajuster(d, 'p1', 0), null);
  const x = pd.effets(d, marche(d, 'A1'), 'p1');
  assert.deepEqual([x.coeurs, x.potions, x.sbires, x.niveaux, x.gemmes, x.mort, x.bonus], [2, 2, 1, 0, 0, false, []]);
});

test('le module ne change jamais le détail reçu, et lit une feuille abîmée sans casser', () => {
  const d = avec({});
  const avant = JSON.stringify(d);
  marche(d, 'A1', 'B1'); pd.monter(d, 'p1', 'mage'); pd.avancer(d, ids(1));
  assert.equal(JSON.stringify(d), avant);
  const x = pd.feuille({ feuilles: { p1: { heros: { mage: 9 }, potions: 40, chemin: ['A1', 'Q7'], sbires: 'non', artefacts: { epee: 7 }, combats: [3], gemmes: { Z: 1 } } } }, 'p1');
  assert.deepEqual([x.heros.mage, x.potions, x.chemin, x.sbires, x.artefacts.epee, x.combats, x.gemmes], [6, 12, ['A1'], [], 2, [null, null, null], {}]);
  assert.equal(Number.isFinite(pd.total(null, 'p1')), true);
});

test('branchement : module, joueurs, rappel, catalogue', () => {
  assert.equal(moduleDuJeu(catalogue.find((j) => j.id === 'paper-dungeons')), pd);
  assert.deepEqual(pd.joueurs, [1, 8]);
  const fiche = catalogue.find((j) => j.id === 'paper-dungeons');
  assert.ok(fiche.theme && !fiche.gabarit && !fiche.lignes && !fiche.rappel && !fiche.joueurs, 'la fiche provisoire n’est plus au catalogue');
  assert.equal(rappelDuJeu(fiche).verifie, true);
  assert.ok(rappelDuJeu(fiche).lignes.length >= 5);
  assert.deepEqual(optionsDuJeu(fiche).map((o) => o.id), ['disparition']);
});

test('les couleurs de la feuille se lisent, et la feuille de style porte les mêmes', async () => {
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const { COULEURS_DONJON: C } = await import('../js/jeux/themes.js');
  assert.ok(contraste(C.encre, C.papier) >= 7 && contraste(C.encre, C.case) >= 7 && contraste('#FFFFFF', C.encre) >= 7);
  for (const [nom, teinte] of [['points', C.points], ['gris', C.gris], ['dégâts', C.degats], ...Object.entries(C.heros)]) {
    assert.ok(contraste(teinte, C.case) >= 4.5 && contraste(teinte, C.papier) >= 4.5, nom);
  }
  const regle = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8').split('\n').find((l) => l.startsWith('.jeu-paper-dungeons {'));
  assert.ok(regle, 'la règle .jeu-paper-dungeons');
  for (const [variable, valeur] of [['sis-papier', C.papier], ['sis-encre', C.encre], ['sis-case', C.case], ['sis-p', C.points], ['sis-gris', C.gris], ['pd-degats', C.degats], ...Object.entries(C.heros).map(([id, v]) => [`pd-${id}`, v])]) {
    assert.ok(regle.includes(`--${variable}: ${valeur};`), `--${variable}`);
  }
});
