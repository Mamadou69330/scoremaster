// Fête de fin de partie : même déclenchement et même durée pour tous les jeux, une scène par thème.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { DUREE, FONDU, SCENES, SCENE_PAR_DEFAUT, FAMILLES_FETE, planFete, feteVoulue, SALVES, MONTEE, VIE, confettis, eclats, semis, lacher } from '../js/socle/fete.js';
import { THEMES, themeDuJeu } from '../js/jeux/themes.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
const jeux = Array.isArray(catalogue) ? catalogue : catalogue.jeux;

// Demande de Yanis (11 décembre 2026) : une seconde de plus pour toutes les fêtes, qu'il trouvait un peu rapides.
test('la fête dure 3 secondes, puis disparaît en fondu, quel que soit le jeu', () => {
  assert.equal(DUREE, 3000);
  assert.ok(FONDU >= 300 && FONDU <= 600);
  assert.ok(jeux.length >= 300, 'tout le catalogue');
  for (const jeu of jeux) {
    const plan = planFete(themeDuJeu(jeu).fete);
    assert.equal(plan.duree, DUREE, jeu.id);
    assert.equal(plan.fondu, FONDU, jeu.id);
    assert.ok(SCENES[plan.scene], jeu.id);
  }
});

test('chaque jeu à thème propre a sa scène ; les autres reçoivent les confettis', () => {
  assert.deepEqual(planFete(THEMES.skyjo.fete), { scene: 'artifice', son: 'artifice', duree: DUREE, fondu: FONDU });
  assert.deepEqual(planFete(THEMES['chateau-combo'].fete), { scene: 'liesse', son: 'foule', duree: DUREE, fondu: FONDU });
  for (const theme of Object.values(THEMES)) assert.ok(SCENES[theme.fete], `${theme.jeu} : scène « ${theme.fete} » inconnue`);
  assert.equal(SCENE_PAR_DEFAUT, 'confettis');
  assert.equal(planFete(undefined).scene, 'confettis');
  assert.equal(planFete('scène-inconnue').scene, 'confettis');
  assert.equal(planFete(themeDuJeu({ id: 'azul', couleur: '#2A6FB0' }).fete).son, 'applaudissements');
});

test('chaque scène a pour son de victoire un enregistrement présent, léger, et dont la licence est notée', () => {
  const sons = readFileSync(new URL('../js/socle/sons.js', import.meta.url), 'utf8');
  const licences = readFileSync(new URL('../sons/LICENCES.txt', import.meta.url), 'utf8');
  for (const [nom, scene] of Object.entries(SCENES)) {
    const fichier = `sons/${scene.son}.mp3`;
    const taille = statSync(new URL(`../${fichier}`, import.meta.url)).size;
    assert.ok(taille > 5_000 && taille < 60_000, `${nom} : ${fichier} pèse ${taille} octets`);
    assert.ok(sons.includes(`${scene.son}: '${fichier}'`), `${nom} : ${fichier} n’est pas déclaré dans sons.js`);
    assert.ok(licences.includes(`${scene.son}.mp3`), `${nom} : licence de ${fichier} non notée`);
  }
});

test('les huit scènes de la fin de l’étape 6 ont chacune leur enregistrement', () => {
  const attendu = { vehicule: 'bolide', vaisseau: 'fusee', soleil: 'gong', creature: 'rugissement', dragon: 'dragon', ver: 'tonnerre', lanternes: 'carillon', neige: 'grelots' };
  for (const [scene, son] of Object.entries(attendu)) assert.equal(planFete(scene).son, son, scene);
  const sons = Object.values(SCENES).map((s) => s.son);
  assert.equal(new Set(sons).size, sons.length, 'deux scènes partagent le même son');
});

test('un écran ne charge que le son de son jeu, pas tous les enregistrements', () => {
  const dossier = new URL('../js/ecrans/', import.meta.url);
  for (const fichier of readdirSync(dossier)) {
    const texte = readFileSync(new URL(fichier, dossier), 'utf8');
    assert.ok(!texte.includes('victoire: true'), `${fichier} charge encore tous les sons de victoire`);
  }
  const sons = readFileSync(new URL('../js/socle/sons.js', import.meta.url), 'utf8');
  assert.ok(!/for \(const nom of Object\.keys\(ENREGISTRES\)\) charger/.test(sons), 'sons.js charge encore tous les enregistrements');
});

test('la fête ne part qu’à la fin d’une partie qui vient d’être terminée', () => {
  assert.equal(feteVoulue({ etat: 'terminee' }, { vientDeFinir: true }), true);
  assert.equal(feteVoulue({ etat: 'terminee' }), false, 'partie rouverte depuis l’historique ou après une correction');
  assert.equal(feteVoulue({ etat: 'abandonnee' }, { vientDeFinir: true }), false);
  // Battu par le jeu (Twilight Inscription contre l'IA) : personne ne gagne, pas de fête. Un score commun, lui, se fête.
  assert.equal(feteVoulue({ etat: 'terminee', sens: 'haut', resultat: { vainqueurs: [] } }, { vientDeFinir: true }), false);
  assert.equal(feteVoulue({ etat: 'terminee', sens: 'commun', resultat: { vainqueurs: [] } }, { vientDeFinir: true }), true);
  assert.equal(feteVoulue({ etat: 'en-cours' }, { vientDeFinir: true }), false);
  assert.equal(feteVoulue(null, { vientDeFinir: true }), false);
});

test('feu d’artifice : toutes les salves éclatent pendant la fête et s’éteignent avant la fin du fondu', () => {
  assert.ok(SALVES.length >= 4);
  for (const s of SALVES) {
    assert.ok(s.depart >= 0 && (s.depart + MONTEE) * 1000 < DUREE - 400, `salve à ${s.depart} s`);
    assert.ok((s.depart + MONTEE + VIE) * 1000 <= DUREE + FONDU);
    assert.ok(s.x >= 10 && s.x <= 90 && s.y >= 10 && s.y <= 60);
  }
});

test('confettis et éclats : le nombre demandé, dans l’écran, et finis avant la fin du fondu', () => {
  let graine = 7;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const pieces = confettis(60, alea);
  assert.equal(pieces.length, 60);
  for (const p of pieces) {
    assert.ok(p.x >= 0 && p.x <= 100);
    assert.ok(p.delai >= 0 && p.delai + p.duree <= (DUREE + FONDU) / 1000 + 1e-9);
    assert.ok(Number.isInteger(p.couleur) && p.couleur >= 0);
  }
  const morceaux = eclats(16, 80, alea);
  assert.equal(morceaux.length, 16);
  for (const m of morceaux) assert.ok(Math.hypot(m.dx, m.dy) <= 80 * 1.2 + 1e-9);
});

// --- Fin de l'étape 6 : toutes les familles de scènes sont dessinées ---

test('chaque famille de scène est dessinée : règle, dessin et styles', () => {
  const ecran = readFileSync(new URL('../js/ecrans/fete.js', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  const dessins = ecran.slice(ecran.indexOf('const DESSINS = {'));
  for (const famille of FAMILLES_FETE) {
    assert.ok(Object.hasOwn(SCENES, famille), `${famille} : pas de règle dans SCENES`);
    assert.match(dessins, new RegExp(`\\n  ${famille}: \\(`), `${famille} : pas de dessin dans js/ecrans/fete.js`);
  }
  for (const famille of ['vehicule', 'vaisseau', 'soleil', 'creature', 'dragon', 'ver', 'lanternes', 'neige']) {
    assert.ok(styles.includes(`.fete-${famille} `), `${famille} : pas de styles dans css/jeux.css`);
  }
});

test('aucune fiche du catalogue ne retombe sur les confettis faute de dessin', () => {
  for (const jeu of jeux) {
    const voulue = jeu.theme?.fete;
    if (voulue) assert.equal(planFete(voulue).scene, voulue, `${jeu.id} demande « ${voulue} »`);
  }
});

test('les créatures : un ver des sables pour Dune, un dragon pour les jeux de dragons, une bête ailleurs', () => {
  const scene = (id) => jeux.find((j) => j.id === id).theme.fete;
  assert.equal(scene('dune-imperium'), 'ver');
  assert.equal(scene('dune-imperium-insurrection'), 'ver');
  for (const id of ['wyrmspan', 'flamecraft', 'clank', 'clank-catacombes', 'dungeon-lords']) assert.equal(scene(id), 'dragon', id);
  for (const id of ['ark-nova', 'draftosaurus', 'zooloretto', 'evolution']) assert.equal(scene(id), 'creature', id);
});

test('semis (étoiles) et lâcher (lanternes) : le nombre demandé, dans l’écran, visibles avant le fondu', () => {
  let graine = 11;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const etoiles = semis(40, alea);
  assert.equal(etoiles.length, 40);
  for (const e of etoiles) {
    assert.ok(e.x >= 0 && e.x <= 100 && e.y >= 0 && e.y <= 100);
    assert.ok(e.taille >= 2 && e.taille <= 6);
    assert.ok(e.delai >= 0 && e.delai <= 0.6, 'une étoile s’allume tôt');
  }
  const lanternes = lacher(14, alea);
  assert.equal(lanternes.length, 14);
  for (const l of lanternes) {
    assert.ok(l.x >= 4 && l.x <= 96);
    assert.ok(l.delai >= 0 && l.delai * 1000 <= DUREE - 900, 'une lanterne part assez tôt pour être vue');
    assert.ok(l.duree >= 2 && l.duree <= 4.2);
    assert.ok(l.taille >= 0.7 && l.taille <= 1.35);
  }
  // les lanternes sont réparties sur la largeur : pas deux voisines au même endroit
  const xs = lanternes.map((l) => l.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 2, 'lanternes superposées');
});

// --- Fête de 3 secondes : le mouvement remplit toute la durée, il ne s'arrête pas une seconde avant la fin ---

test('confettis : la pluie se renouvelle jusqu’au fondu, sans trou à la fin', () => {
  let graine = 3;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const pieces = confettis(200, alea);
  const fin = DUREE / 1000;
  assert.ok(Math.max(...pieces.map((p) => p.delai)) >= fin - 1.2, 'aucun confetti ne part dans la dernière seconde');
  assert.ok(pieces.filter((p) => p.delai + p.duree >= fin).length >= 40, 'trop peu de confettis encore en l’air au fondu');
  assert.ok(pieces.filter((p) => p.delai <= 0.3).length >= 15, 'trop peu de confettis au départ');
});

test('feu d’artifice : des salves jusqu’à la dernière seconde ; les cinq premières ne bougent pas (le son est calé dessus)', () => {
  assert.deepEqual(SALVES.slice(0, 5).map((s) => s.depart), [0, 0.24, 0.5, 0.8, 1.1]);
  const dernier = Math.max(...SALVES.map((s) => s.depart + MONTEE));
  assert.ok(dernier * 1000 >= DUREE - 1000, `dernier éclatement à ${dernier} s`);
  const departs = SALVES.map((s) => s.depart);
  for (let i = 1; i < departs.length; i++) assert.ok(departs[i] - departs[i - 1] >= 0.2 && departs[i] - departs[i - 1] <= 0.5, 'salves trop serrées ou trop espacées');
});

test('lanternes : le lâcher s’étale sur la fête, les dernières partent dans la seconde moitié', () => {
  let graine = 5;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const lanternes = lacher(14, alea);
  assert.ok(Math.max(...lanternes.map((l) => l.delai)) * 1000 >= DUREE / 2);
});

test('les traversées de l’écran suivent la durée de la fête (variable --f-duree posée sur le calque)', () => {
  const ecran = readFileSync(new URL('../js/ecrans/fete.js', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../css/jeux.css', import.meta.url), 'utf8');
  assert.match(ecran, /'--f-duree': `\$\{plan\.duree\}ms`/);
  const regle = (selecteur) => styles.split('\n').find((l) => l.startsWith(`${selecteur} {`)) ?? '';
  for (const selecteur of ['.defile', '.fete-vaisseau .f-navette', '.fete-dragon .f-dragon', '.fete-vehicule .f-bolide', '.oiseau']) {
    assert.ok(regle(selecteur).includes('var(--f-duree'), `${selecteur} ne suit pas la durée de la fête`);
  }
  assert.ok(!/calque au premier plan, 2 s/.test(styles), 'le commentaire des styles parle encore de 2 s');
});

// Demande de Yanis (11 décembre 2026) : les sons rallongés avec la fête. À 96 kbit/s, un MP3 pèse 12 000 octets par seconde.
test('les sons de victoire durent comme la fête (3,35 s) ; le feu d’artifice et le carillon restent à 2,35 s', () => {
  const courts = new Set(['artifice', 'carillon']); // source absente du projet ; enregistrement trop bref
  for (const scene of Object.values(SCENES)) {
    const secondes = statSync(new URL(`../sons/${scene.son}.mp3`, import.meta.url)).size / 12_000;
    const voulu = courts.has(scene.son) ? 2.35 : (DUREE + FONDU) / 1000 - 0.1;
    assert.ok(Math.abs(secondes - voulu) <= 0.15, `${scene.son}.mp3 dure environ ${secondes.toFixed(2)} s, attendu ${voulu} s`);
  }
});
