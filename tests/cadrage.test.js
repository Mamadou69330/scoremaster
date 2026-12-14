// Étape 8, finition choisie par Yanis le 13 décembre 2026 : recadrer à la main la photo d'un joueur (avant : le
// centre de l'image). Calcul du cadrage, sans affichage : une image de largeur l et de hauteur h, vue dans un cadre
// carré de côté c ; { echelle, x, y } : taille de l'image à l'écran et décalage de son centre par rapport au cadre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cadrageInitial, borner, deplacer, zoomer, zoneSource, ZOOM_MAX } from '../js/socle/cadrage.js';

const L = 600; const H = 300; const C = 200; // une photo en largeur, un cadre de 200 points
const proche = (a, b, quoi) => assert.ok(Math.abs(a - b) < 1e-9, `${quoi} : ${a} au lieu de ${b}`);

test('cadrage de départ : le carré du centre, comme avant la finition', () => {
  const k = cadrageInitial(L, H, C);
  assert.deepEqual(k, { echelle: C / H, x: 0, y: 0 });
  const z = zoneSource(k, L, H, C);
  proche(z.sx, 150, 'gauche'); proche(z.sy, 0, 'haut'); proche(z.cote, 300, 'côté');
  // une photo en hauteur : le carré du milieu aussi
  const v = zoneSource(cadrageInitial(300, 500, C), 300, 500, C);
  proche(v.sx, 0, 'gauche'); proche(v.sy, 100, 'haut'); proche(v.cote, 300, 'côté');
});

test('glisser la photo : elle suit le doigt, sans jamais laisser de vide dans le cadre', () => {
  const k = cadrageInitial(L, H, C);
  // vers la gauche jusqu'au bout : on voit le bord droit de la photo
  let d = deplacer(k, -1000, 0, L, H, C);
  proche(d.x, -(L * k.echelle - C) / 2, 'butée');
  let z = zoneSource(d, L, H, C);
  proche(z.sx + z.cote, L, 'bord droit');
  // vers la droite jusqu'au bout : le bord gauche
  d = deplacer(k, 1000, 0, L, H, C);
  proche(zoneSource(d, L, H, C).sx, 0, 'bord gauche');
  // une photo en largeur, au zoom de départ, ne monte ni ne descend
  d = deplacer(k, 0, 80, L, H, C);
  assert.equal(d.y, 0);
  // un petit pas se fait tel quel
  d = deplacer(k, -30, 0, L, H, C);
  assert.equal(d.x, -30);
  z = zoneSource(d, L, H, C);
  proche(z.sx, 150 + 30 / k.echelle, 'trente points vers la gauche');
});

test('zoomer : entre le zoom de départ et quatre fois plus, le point sous les doigts ne bouge pas', () => {
  const k = cadrageInitial(L, H, C);
  const z2 = zoomer(k, 2, 0, 0, L, H, C);
  proche(z2.echelle, 2 * k.echelle, 'double');
  const z = zoneSource(z2, L, H, C);
  proche(z.cote, 150, 'moitié du côté'); proche(z.sx + z.cote / 2, 300, 'toujours centré');
  // autour d'un point : le point de la photo sous (50, -20) reste sous (50, -20)
  const sous = (q, px, py) => [(px - q.x) / q.echelle, (py - q.y) / q.echelle];
  const avant = sous(z2, 50, -20);
  const z3 = zoomer(z2, 1.5, 50, -20, L, H, C);
  const apres = sous(z3, 50, -20);
  proche(apres[0], avant[0], 'point fixe en largeur'); proche(apres[1], avant[1], 'point fixe en hauteur');
  // bornes
  proche(zoomer(k, 100, 0, 0, L, H, C).echelle, ZOOM_MAX * k.echelle, 'zoom maximal');
  proche(zoomer(z2, 0.01, 0, 0, L, H, C).echelle, k.echelle, 'zoom minimal');
  // dézoomer près d'un bord ramène la photo pour couvrir le cadre
  const auBord = deplacer(z2, 1000, 1000, L, H, C);
  const retour = zoomer(auBord, 0.5, 0, 0, L, H, C);
  const zr = zoneSource(retour, L, H, C);
  assert.ok(zr.sx >= -1e-9 && zr.sy >= -1e-9 && zr.sx + zr.cote <= L + 1e-9 && zr.sy + zr.cote <= H + 1e-9, JSON.stringify(zr));
});

test('borner : un cadrage abîmé (valeurs absentes ou hors bornes) redevient un cadrage permis', () => {
  const k = borner({ echelle: Number.NaN, x: undefined, y: 9999 }, L, H, C);
  assert.deepEqual(k, cadrageInitial(L, H, C));
  const z = zoneSource(borner({ echelle: 50, x: -9999, y: 9999 }, L, H, C), L, H, C);
  assert.ok(z.cote > 0 && z.sx + z.cote <= L + 1e-9 && z.sy >= -1e-9);
});
