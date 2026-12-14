// Tests des dates affichées et du thème provisoire tiré de la couleur d'une tuile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jourCourt, moisAnnee, cleMois, ilYA, duree, depuis, versionLisible } from '../js/socle/dates.js';
import { contraste, themeProvisoire, COULEURS_JOUEURS } from '../js/socle/theme.js';

const d = (a, m, j, h = 12, min = 0) => new Date(a, m - 1, j, h, min).toISOString();

test('le jour court s’écrit « sam. 5 déc. » dans l’année en cours', () => {
  assert.equal(jourCourt(d(2026, 12, 5), new Date(2026, 11, 9)), 'sam. 5 déc.');
  assert.equal(jourCourt(d(2026, 3, 1), new Date(2026, 11, 9)), 'dim. 1er mars');
});

test('le jour court porte l’année quand elle n’est pas l’année en cours', () => {
  assert.equal(jourCourt(d(2025, 12, 5), new Date(2026, 11, 9)), 'ven. 5 déc. 2025');
});

test('le mois s’écrit en toutes lettres pour les intertitres du journal', () => {
  assert.equal(moisAnnee(d(2026, 12, 5)), 'Décembre 2026');
  assert.equal(moisAnnee(d(2026, 8, 31)), 'Août 2026');
  assert.equal(cleMois(d(2026, 8, 31)), '2026-08');
});

test('« il y a » compte en jours de calendrier, puis en mois', () => {
  const now = new Date(2026, 11, 9, 9, 0);
  assert.equal(ilYA(d(2026, 12, 9, 8), now), 'aujourd’hui');
  assert.equal(ilYA(d(2026, 12, 8, 23), now), 'hier');
  assert.equal(ilYA(d(2026, 12, 6), now), 'il y a 3 jours');
  assert.equal(ilYA(d(2026, 10, 1), now), 'il y a 2 mois');
  assert.equal(ilYA(d(2025, 10, 1), now), 'il y a plus d’un an');
});

test('la durée s’écrit en minutes, puis en heures et minutes', () => {
  assert.equal(duree(d(2026, 12, 5, 20, 0), d(2026, 12, 5, 20, 47)), '47 min');
  assert.equal(duree(d(2026, 12, 5, 20, 0), d(2026, 12, 5, 21, 5)), '1 h 05');
  assert.equal(duree(d(2026, 12, 5, 20, 0), d(2026, 12, 5, 22, 0)), '2 h');
  assert.equal(duree(d(2026, 12, 5, 20, 0), new Date(2026, 11, 5, 20, 0, 20).toISOString()), 'moins d’une minute');
});

test('« depuis » donne le mois et l’année', () => {
  assert.equal(depuis(d(2026, 3, 14)), 'mars 2026');
});

// --- Thème provisoire ---

test('le contraste se calcule selon la formule des WCAG', () => {
  assert.equal(Math.round(contraste('#000000', '#FFFFFF')), 21);
  assert.equal(contraste('#777777', '#777777'), 1);
});

test('le thème tiré de la couleur de Skyjo est sombre, de la même teinte', () => {
  const t = themeProvisoire('#0E7C86');
  assert.match(t.fond, /^#[0-9A-F]{6}$/);
  assert.ok(contraste(t.texte, t.fond) >= 7);
});

test('pour les 300 jeux du catalogue, les textes du thème provisoire restent lisibles', () => {
  const jeux = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));
  for (const jeu of jeux) {
    const t = themeProvisoire(jeu.couleur);
    assert.ok(contraste(t.texte, t.fond) >= 7, `${jeu.id} : texte sur fond`);
    assert.ok(contraste(t.texte, t.surface) >= 7, `${jeu.id} : texte sur surface`);
    assert.ok(contraste(t.second, t.fond) >= 4.5, `${jeu.id} : texte secondaire sur fond`);
    assert.ok(contraste(t.second, t.surface) >= 4.5, `${jeu.id} : texte secondaire sur surface`);
  }
});

test('une couleur illisible donne le thème de secours', () => {
  assert.deepEqual(themeProvisoire('rouge'), themeProvisoire('#4A4038'));
});

test('chaque couleur de joueur porte une initiale bleu nuit lisible', () => {
  assert.ok(COULEURS_JOUEURS.length >= 10);
  assert.equal(new Set(COULEURS_JOUEURS).size, COULEURS_JOUEURS.length);
  for (const c of COULEURS_JOUEURS) assert.ok(contraste(c, '#0B1F45') >= 4.5, c);
});

// Étape 8 : les réglages affichaient encore « Étape 5 … 9 décembre 2026 ». La version affichée se lit désormais
// dans celle du service worker, la seule qu'on change à chaque livraison.
test('la version d’une livraison s’écrit en toutes lettres', () => {
  assert.equal(versionLisible('scoremaster-2026-12-14-1'), 'version du 14 décembre 2026');
  assert.equal(versionLisible('scoremaster-2026-12-01-3'), 'version du 1er décembre 2026, n° 3');
  assert.equal(versionLisible('n’importe quoi'), 'n’importe quoi');
});

test('la version affichée dans les réglages est celle du service worker', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/const VERSION = '([^']+)';/)[1];
  const reglages = readFileSync(new URL('../js/ecrans/reglages.js', import.meta.url), 'utf8').match(/export const VERSION = '([^']+)';/)[1];
  assert.equal(reglages, sw);
});
