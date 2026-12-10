// Étape 6 : les dessins des tuiles (style « Vignette »). Un dessin original par jeu du catalogue,
// rangé dans donnees/vignettes.json : { id du jeu : contenu du SVG }, hors de index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { svgDeVignette, VUE_VIGNETTE } from '../js/jeux/vignettes.js';
import { defautsDuDessin } from './aide-vignettes.js';

const lire = (chemin) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const catalogue = lire('../donnees/catalogue.json');
const chemin = new URL('../donnees/vignettes.json', import.meta.url);
const dessins = existsSync(chemin) ? lire('../donnees/vignettes.json') : {};

const FOND = '<rect x="-30" y="-10" width="124" height="80" fill="#8FC8EC"/>';

test('chaque jeu du catalogue a son dessin de tuile', () => {
  const sans = catalogue.filter((j) => typeof dessins[j.id] !== 'string' || !dessins[j.id]).map((j) => j.id);
  assert.deepEqual(sans, []);
});

test('aucun dessin ne reste pour un jeu absent du catalogue', () => {
  const connus = new Set(catalogue.map((j) => j.id));
  assert.deepEqual(Object.keys(dessins).filter((id) => !connus.has(id)), []);
});

test('chaque dessin est un SVG bien formé, sans texte, en aplats de couleurs écrites en toutes lettres', () => {
  const fautes = Object.entries(dessins).flatMap(([id, d]) => defautsDuDessin(d).map((f) => `${id} : ${f}`));
  assert.deepEqual(fautes, []);
});

test('deux jeux n’ont jamais le même dessin', () => {
  const vus = new Map();
  const doubles = [];
  for (const [id, d] of Object.entries(dessins)) {
    if (vus.has(d)) doubles.push(`${id} = ${vus.get(d)}`);
    vus.set(d, id);
  }
  assert.deepEqual(doubles, []);
});

test('le contrôle accepte un dessin simple', () => {
  assert.deepEqual(defautsDuDessin(`${FOND}<g transform="translate(32 54) scale(0.9)"><circle cx="0" cy="-8" r="6" fill="#FFD23F"/><path d="M-4 0L0 -8L4 0Z" fill="none" stroke="#1E2A44" stroke-width="2.2" stroke-linecap="round"/></g>`), []);
});

test('le contrôle refuse du texte, un élément ou un attribut imprévu', () => {
  assert.notDeepEqual(defautsDuDessin(`${FOND}<text x="3" y="3" fill="#FFFFFF">Catan</text>`), []);
  assert.notDeepEqual(defautsDuDessin(`${FOND}<g>Catan</g>`), []);
  assert.notDeepEqual(defautsDuDessin(`${FOND}<image href="boite.jpg"/>`), []);
  assert.notDeepEqual(defautsDuDessin(`${FOND}<script>alert(1)</script>`), []);
  assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="3" cy="3" r="2" fill="#FFFFFF" onclick="x()"/>`), []);
  assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="3" cy="3" r="2" style="fill:red"/>`), []);
});

test('le contrôle refuse une couleur qui n’est pas écrite « #RRGGBB »', () => {
  for (const c of ['red', '#FFF', 'currentColor', 'url(#g)', 'rgb(1,2,3)']) {
    assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="3" cy="3" r="2" fill="${c}"/>`), [], c);
  }
  assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="3" cy="3" r="2"/>`), [], 'forme sans couleur : noire par défaut');
});

test('le contrôle refuse un SVG mal formé', () => {
  assert.notDeepEqual(defautsDuDessin(`${FOND}<g><circle cx="3" cy="3" r="2" fill="#FFFFFF"/>`), [], 'groupe pas refermé');
  assert.notDeepEqual(defautsDuDessin(`${FOND}</g>`), [], 'fermeture en trop');
  assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="3" cy="3" r="2" fill="#FFFFFF">`), [], 'forme pas refermée');
  assert.notDeepEqual(defautsDuDessin(`${FOND}<circle cx="NaN" cy="3" r="2" fill="#FFFFFF"/>`), [], 'nombre raté');
  assert.notDeepEqual(defautsDuDessin(`${FOND}<path d="M0 0Lundefined 3" fill="#FFFFFF"/>`), [], 'tracé raté');
});

test('le contrôle exige un fond qui remplit toute la tuile, en premier', () => {
  assert.notDeepEqual(defautsDuDessin('<circle cx="3" cy="3" r="2" fill="#FFFFFF"/>'), []);
  assert.notDeepEqual(defautsDuDessin('<rect x="0" y="0" width="64" height="60" fill="#8FC8EC"/>'), [], 'fond trop juste : la tuile recadre le dessin');
});

test('le contrôle refuse un dessin trop lourd ou bariolé', () => {
  const rond = (c) => `<circle cx="3" cy="3" r="2" fill="${c}"/>`;
  assert.notDeepEqual(defautsDuDessin(FOND + rond('#FFFFFF').repeat(120)), [], 'trop long');
  const treize = Array.from({ length: 13 }, (_, i) => rond(`#0000${(i + 16).toString(16).toUpperCase()}`)).join('');
  assert.notDeepEqual(defautsDuDessin(FOND + treize), [], 'trop de couleurs');
});

test('svgDeVignette pose le dessin dans le cadre des vignettes, recadré pour remplir la tuile', () => {
  const svg = svgDeVignette(FOND);
  assert.equal(VUE_VIGNETTE, '0 0 64 60');
  assert.ok(svg.startsWith('<svg class="dessin" aria-hidden="true" viewBox="0 0 64 60" preserveAspectRatio="xMidYMid slice">'));
  assert.ok(svg.endsWith(`${FOND}</svg>`));
});

test('svgDeVignette ne rend rien sans dessin', () => {
  assert.equal(svgDeVignette(undefined), '');
  assert.equal(svgDeVignette(''), '');
  assert.equal(svgDeVignette(42), '');
});
