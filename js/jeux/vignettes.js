// Dessins des tuiles, style « Vignette » : une petite scène en aplats qui remplit toute la tuile.
// Les 300 dessins sont des données (donnees/vignettes.json : id du jeu → contenu du SVG), fabriquées par
// atelier/vignettes.py. Ici : seulement le cadre commun, pour la tuile de l'accueil et les vignettes carrées.
export const VUE_VIGNETTE = '0 0 64 60';

// « slice » : le dessin est recadré pour remplir sa zone, d'où le fond qui déborde du cadre dans chaque dessin.
export function svgDeVignette(dessin) {
  if (typeof dessin !== 'string' || !dessin) return '';
  return `<svg class="dessin" aria-hidden="true" viewBox="${VUE_VIGNETTE}" preserveAspectRatio="xMidYMid slice">${dessin}</svg>`;
}
