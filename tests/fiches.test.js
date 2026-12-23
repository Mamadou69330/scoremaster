// Étape 6 : ce que l'app lit dans la fiche d'un jeu du catalogue en plus de sa règle :
// thème (palette calculée, police de titre, motif d'en-tête, scène de fête), nombre de joueurs, équipes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { themeDeFiche, contraste } from '../js/socle/theme.js';
import { themeDuJeu, POLICES, THEMES } from '../js/jeux/themes.js';
import { MOTIFS, urlMotif } from '../js/jeux/motifs.js';
import { SCENES, FAMILLES_FETE, planFete } from '../js/socle/fete.js';
import { refusTablee, parEquipes } from '../js/jeux/index.js';
import { controleFiche } from '../js/gabarits/regle.js';

const catalogue = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));

function lisible(t, quoi) {
  for (const encre of [t.texte, t.second, t.or, t.alerte]) {
    assert.ok(contraste(encre, t.fond) >= 4.5, `${quoi} : ${encre} sur le fond ${t.fond}`);
    assert.ok(contraste(encre, t.surface) >= 4.5, `${quoi} : ${encre} sur la surface ${t.surface}`);
  }
  assert.ok(contraste(t.texte, t.surface) >= 7, `${quoi} : texte principal`);
  assert.ok(contraste(t.surPlein, t.plein) >= 4.5, `${quoi} : bouton principal`);
  assert.ok(contraste(t.fond, t.or) >= 4.5, `${quoi} : marche du vainqueur`);
  assert.ok(contraste(t.filet, t.fond) >= 1.25, `${quoi} : filets visibles`);
}

const COULEURS = ['#000000', '#FFFFFF', '#7F7F7F', '#C8102E', '#0B3D91', '#F2C14E', '#1F6B3A', '#5B2A86', '#F28B5B', '#0F6E6A', '#3A2412', '#E8E0C8'];

test('thème calculé : lisible quelles que soient les deux couleurs données, en sombre comme en clair', () => {
  for (const fond of COULEURS) for (const accent of COULEURS) for (const clair of [false, true]) {
    lisible(themeDeFiche({ fond, accent, clair }), `${fond} / ${accent} / ${clair ? 'clair' : 'sombre'}`);
  }
});

test('thème calculé : le fond garde la teinte donnée, et un thème clair est marqué clair', () => {
  const sombre = themeDeFiche({ fond: '#1F6B3A', accent: '#F2C14E' });
  assert.equal(sombre.clair, undefined);
  const [r, v, b] = [1, 3, 5].map((i) => parseInt(sombre.fond.slice(i, i + 2), 16));
  assert.ok(v > r && v > b, 'un fond vert reste vert');
  assert.equal(sombre.accent, sombre.or);
  const clair = themeDeFiche({ fond: '#E8E0C8', accent: '#8E1B1B', clair: true });
  assert.equal(clair.clair, true);
  assert.ok(contraste(clair.fond, '#000000') > contraste(clair.texte, '#000000'), 'fond clair, encre sombre');
});

test('thème calculé : une couleur illisible ou absente ne casse rien', () => {
  lisible(themeDeFiche({ fond: 'rouge', accent: undefined }), 'couleurs absentes');
  lisible(themeDeFiche({}), 'fiche vide');
});

test('thème d’un jeu : celui de sa fiche, avec sa police, son motif et sa scène', () => {
  const jeu = { id: 'essai', couleur: '#2A6FB0', theme: { fond: '#23402B', accent: '#E9B44C', police: 'almendra', motif: 'tours', fete: 'liesse' } };
  const t = themeDuJeu(jeu);
  assert.equal(t.jeu, 'essai');
  assert.equal(t.titre, POLICES.almendra.titre);
  assert.equal(t.graisse, POLICES.almendra.graisse);
  assert.equal(t.fete, 'liesse');
  assert.match(t.motif, /^url\("data:image\/svg\+xml,/);
  lisible(t, 'essai');
});

test('thème d’un jeu : police ou motif inconnus → police commune, pas de motif ; un écran sur mesure garde le sien', () => {
  const t = themeDuJeu({ id: 'essai', theme: { fond: '#23402B', accent: '#E9B44C', police: 'inconnue', motif: 'inconnu' } });
  assert.equal(t.titre, POLICES.bricolage.titre);
  assert.equal(t.motif, undefined);
  assert.equal(themeDuJeu({ id: 'skyjo', theme: { fond: '#000000', accent: '#FFFFFF' } }), THEMES.skyjo);
});

test('motifs : chaque motif donne une image, teintée de la couleur demandée', () => {
  assert.ok(Object.keys(MOTIFS).length >= 12);
  for (const nom of Object.keys(MOTIFS)) {
    const url = urlMotif(nom, '#3A5F44');
    assert.match(url, /^url\("data:image\/svg\+xml,/, nom);
    assert.ok(url.includes('%233A5F44'), nom);
    assert.ok(!/[<>#]/.test(url.slice(5, -2).replace(/^data:image\/svg\+xml,/, '')), `${nom} : caractères à encoder`);
  }
  assert.equal(urlMotif('inconnu', '#3A5F44'), undefined);
});

test('fête : une famille de scène pas encore dessinée retombe sur les confettis', () => {
  for (const scene of Object.keys(SCENES)) assert.ok(FAMILLES_FETE.includes(scene), scene);
  const pasDessinee = FAMILLES_FETE.find((f) => !Object.hasOwn(SCENES, f));
  if (pasDessinee) assert.equal(planFete(pasDessinee).scene, 'confettis');
  assert.equal(planFete('artifice').scene, 'artifice');
});

test('nombre de joueurs : la fiche du catalogue borne la tablée, en comptant les joueurs des équipes', () => {
  const jeu = { id: 'x', nom: 'Essai', joueurs: [3, 4] };
  const seuls = (n) => Array.from({ length: n }, (_, i) => ({ joueurs: [`j${i}`] }));
  assert.equal(refusTablee(jeu, seuls(3)), null);
  assert.equal(refusTablee(jeu, seuls(4)), null);
  assert.equal(refusTablee(jeu, seuls(2)), 'Essai se joue de 3 à 4 joueurs.');
  assert.equal(refusTablee(jeu, seuls(5)), 'Essai se joue de 3 à 4 joueurs.');
  assert.equal(refusTablee(jeu, [{ joueurs: ['a', 'b'] }, { joueurs: ['c', 'd'] }]), null, 'deux équipes de deux = quatre joueurs');
  assert.equal(refusTablee({ id: 'y', nom: 'Duel', joueurs: [2, 2] }, seuls(3)), 'Duel se joue à 2 joueurs.');
  assert.equal(refusTablee({ id: 'z', nom: 'Libre' }, seuls(9)), null, 'pas de bornes : tout passe');
});

test('nombre de joueurs : un écran sur mesure garde ses propres bornes', () => {
  const seuls = (n) => Array.from({ length: n }, (_, i) => ({ joueurs: [`j${i}`] }));
  assert.equal(refusTablee({ id: 'skyjo', nom: 'Skyjo', joueurs: [2, 4] }, seuls(8)), null);
  assert.equal(refusTablee({ id: 'skyjo', nom: 'Skyjo' }, seuls(9)), 'Skyjo se joue de 2 à 8 joueurs.');
});

test('équipes : l’indication vient du catalogue', () => {
  assert.equal(parEquipes({ id: 'x', equipes: true }), true);
  assert.equal(parEquipes({ id: 'x' }), false);
  const enEquipes = catalogue.filter(parEquipes).map((j) => j.id).sort();
  assert.deepEqual(enEquipes, ['belote-coinche', 'bridge', 'cerebria', 'monikers', 'taboo', 'tichu', 'time-s-up', 'wavelength']);
});

test('contrôle d’une fiche : bornes de joueurs, thème, police, motif et scène connus', () => {
  const base = { id: 'x', gabarit: 'manches', sens: 'haut' };
  assert.deepEqual(controleFiche(base), []);
  assert.deepEqual(controleFiche({ ...base, joueurs: [5, 2] }), ['nombre de joueurs mal borné']);
  assert.deepEqual(controleFiche({ ...base, joueurs: [2] }), ['nombre de joueurs mal borné']);
  assert.deepEqual(controleFiche({ ...base, theme: { fond: '#12345', accent: '#E9B44C' } }), ['thème : couleur de fond illisible']);
  assert.deepEqual(controleFiche({ ...base, theme: { fond: '#123456', accent: 'or' } }), ['thème : couleur d’accent illisible']);
  assert.deepEqual(controleFiche({ ...base, theme: { fond: '#123456', accent: '#E9B44C', police: 'zz', motif: 'zz', fete: 'zz' } }, { polices: ['a'], motifs: ['b'], fetes: ['c'] }),
    ['thème : police inconnue (zz)', 'thème : motif inconnu (zz)', 'thème : scène de fête inconnue (zz)']);
});

test('catalogue : chaque fiche faite est complète, et chaque thème est lisible', () => {
  const connus = { polices: Object.keys(POLICES), motifs: Object.keys(MOTIFS), fetes: FAMILLES_FETE };
  for (const jeu of catalogue) {
    assert.deepEqual(controleFiche(jeu, connus), [], jeu.id);
    if (jeu.theme) lisible(themeDuJeu(jeu), jeu.id);
  }
});
