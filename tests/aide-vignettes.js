// Contrôle d'un dessin de tuile (contenu d'un SVG, cadre 64 × 60). Sert aux tests seulement.
// Rend la liste des défauts trouvés : vide quand le dessin est bon.
const FORMES = new Set(['rect', 'circle', 'ellipse', 'path', 'polygon', 'polyline', 'line']);
const ATTRIBUTS = new Set(['x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'd', 'points', 'x1', 'y1', 'x2', 'y2',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform']);
const NOMBRE = /^-?\d+(\.\d+)?$/;
const TRACE = /^[MLHVCSQTAZmlhvcsqtaz0-9 .,-]+$/;
const POINTS = /^[0-9 .,-]+$/;
const TRANSFORME = /^((translate|scale|rotate)\(-?\d+(\.\d+)?( -?\d+(\.\d+)?){0,2}\) ?)+$/;
const COULEUR = /^#[0-9A-F]{6}$/;
export const LONGUEUR_MAX = 3600;
export const COULEURS_MAX = 12;

export function defautsDuDessin(dessin) {
  if (typeof dessin !== 'string' || !dessin) return ['dessin absent'];
  const defauts = [];
  if (dessin.length > LONGUEUR_MAX) defauts.push(`trop long (${dessin.length} caractères)`);
  if (!/^<rect x="-30" y="-10" width="124" height="80" fill="#[0-9A-F]{6}"\/>/.test(dessin)) defauts.push('le fond plein cadre doit venir en premier');
  const couleurs = new Set();
  let ouverts = 0;
  let reste = dessin;
  while (reste) {
    const balise = /^<(\/?)([a-z]+)((?: [a-z0-9-]+="[^"<>]*")*)(\/?)>/.exec(reste);
    if (!balise) { defauts.push(`ni balise ni fin : « ${reste.slice(0, 30)} »`); break; }
    reste = reste.slice(balise[0].length);
    const [, ferme, nom, attributs, seule] = balise;
    if (ferme) {
      if (nom !== 'g' || attributs || seule) defauts.push(`fermeture imprévue : ${balise[0]}`);
      else if (--ouverts < 0) { defauts.push('groupe refermé sans avoir été ouvert'); break; }
      continue;
    }
    if (nom === 'g') {
      if (seule) defauts.push('groupe vide');
      else ouverts += 1;
    } else if (!FORMES.has(nom)) defauts.push(`élément imprévu : ${nom}`);
    else if (!seule) defauts.push(`forme pas refermée : ${nom}`);
    const lus = new Map([...attributs.matchAll(/ ([a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    for (const [cle, valeur] of lus) {
      if (!ATTRIBUTS.has(cle)) defauts.push(`attribut imprévu : ${cle}`);
      else if (cle === 'fill' || cle === 'stroke') {
        if (valeur === 'none') continue;
        if (!COULEUR.test(valeur)) defauts.push(`couleur imprévue : ${valeur}`);
        else couleurs.add(valeur);
      } else if (cle === 'd') { if (!TRACE.test(valeur)) defauts.push(`tracé raté : ${valeur.slice(0, 30)}`); }
      else if (cle === 'points') { if (!POINTS.test(valeur)) defauts.push(`points ratés : ${valeur.slice(0, 30)}`); }
      else if (cle === 'transform') { if (!TRANSFORME.test(valeur)) defauts.push(`transformation imprévue : ${valeur}`); }
      else if (cle === 'stroke-linecap' || cle === 'stroke-linejoin') { if (valeur !== 'round') defauts.push(`${cle} imprévu : ${valeur}`); }
      else if (!NOMBRE.test(valeur)) defauts.push(`nombre raté : ${cle}="${valeur}"`);
    }
    if (nom === 'g') {
      if ([...lus.keys()].some((c) => c !== 'transform' && c !== 'opacity')) defauts.push('un groupe ne porte qu’une transformation ou une opacité');
    } else if (FORMES.has(nom)) {
      // Sans « fill », une forme est noire : toute couleur est voulue et écrite.
      if (!lus.has('fill')) defauts.push(`forme sans couleur de remplissage : ${nom}`);
      if (lus.get('fill') === 'none' && !lus.has('stroke')) defauts.push(`forme invisible : ${nom}`);
    }
  }
  if (ouverts > 0) defauts.push('groupe pas refermé');
  if (couleurs.size > COULEURS_MAX) defauts.push(`trop de couleurs (${couleurs.size})`);
  return defauts;
}
