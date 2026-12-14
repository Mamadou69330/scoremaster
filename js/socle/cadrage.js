// Cadrage d'une photo à la main (étape 8, finition choisie par Yanis le 13 décembre 2026 ; avant, l'app gardait
// le carré du centre). Fonctions pures, testées dans tests/cadrage.test.js ; l'écran est js/cadrage.js.
//
// Une image de largeur l et de hauteur h (pixels de l'image) est vue dans un cadre carré de côté c (points d'écran).
// Cadrage : { echelle, x, y } ; echelle : points d'écran par pixel d'image ; x, y : décalage du centre de l'image
// par rapport au centre du cadre, en points d'écran. L'image couvre toujours tout le cadre : pas de vide sur les bords.

export const ZOOM_MAX = 4; // jusqu'à quatre fois le zoom de départ

const nombre = (v, defaut) => (typeof v === 'number' && Number.isFinite(v) ? v : defaut);
const entre = (v, min, max) => Math.max(min, Math.min(max, v)) || 0; // jamais « -0 »
const echelleMin = (l, h, c) => c / Math.min(l, h);

// Départ : le petit côté de l'image remplit le cadre, centré (le carré du centre).
export const cadrageInitial = (l, h, c) => ({ echelle: echelleMin(l, h, c), x: 0, y: 0 });

// Ramène un cadrage dans ce qui est permis : zoom entre le départ et ZOOM_MAX fois plus, image qui couvre le cadre.
export function borner(cadrage, l, h, c) {
  const min = echelleMin(l, h, c);
  const echelle = entre(nombre(cadrage?.echelle, min), min, min * ZOOM_MAX);
  const jeuX = Math.max(0, (l * echelle - c) / 2);
  const jeuY = Math.max(0, (h * echelle - c) / 2);
  return { echelle, x: entre(nombre(cadrage?.x, 0), -jeuX, jeuX), y: entre(nombre(cadrage?.y, 0), -jeuY, jeuY) };
}

// Le doigt glisse de (dx, dy) points : l'image le suit.
export const deplacer = (cadrage, dx, dy, l, h, c) => borner({ ...cadrage, x: cadrage.x + dx, y: cadrage.y + dy }, l, h, c);

// Zoom d'un facteur autour du point (px, py) du cadre (en points, depuis son centre) : ce point de l'image ne bouge pas.
export function zoomer(cadrage, facteur, px, py, l, h, c) {
  const min = echelleMin(l, h, c);
  const echelle = entre(cadrage.echelle * facteur, min, min * ZOOM_MAX);
  const r = echelle / cadrage.echelle;
  return borner({ echelle, x: px - (px - cadrage.x) * r, y: py - (py - cadrage.y) * r }, l, h, c);
}

// Carré de l'image (en pixels d'image) que montre le cadre : c'est lui qu'on enregistre.
export function zoneSource(cadrage, l, h, c) {
  const k = borner(cadrage, l, h, c);
  const cote = c / k.echelle;
  return { sx: l / 2 - k.x / k.echelle - cote / 2, sy: h / 2 - k.y / k.echelle - cote / 2, cote };
}
