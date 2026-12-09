// Fête de fin de partie : une courte animation au premier plan quand le classement s'affiche, avec un son de victoire.
// Demande de Yanis : le même principe pour tous les jeux, une scène adaptée au thème de chaque jeu,
// et surtout le même déclenchement et la même durée partout. Ce fichier fixe ces règles ; il n'affiche rien.
//
// Règles communes :
// - la fête part une seule fois, quand une partie vient d'être terminée (jamais pour une partie rouverte, corrigée ou abandonnée) ;
// - elle dure DUREE, puis disparaît en fondu (FONDU) ; elle ne bloque aucun bouton ;
// - le son suit l'interrupteur « Sons » ; avec « Réduire les animations », le son joue sans l'animation.
//
// Ajouter une scène : une entrée dans SCENES (avec son son, écrit dans js/socle/sons.js), son dessin dans js/ecrans/fete.js,
// ses styles dans css/jeux.css, puis « fete: '<scène>' » dans le thème du jeu (js/jeux/themes.js).

export const DUREE = 2000; // millisecondes d'animation
export const FONDU = 450;  // millisecondes de disparition

export const SCENES = {
  confettis: { son: 'applaudissements' }, // scène par défaut : pluie de confettis
  artifice: { son: 'artifice' },          // Skyjo : feu d'artifice
  liesse: { son: 'foule' },               // Château Combo : confettis, villageois et châtelains en liesse
  // Familles de l'étape 6 (jeux à compteur générique), chacune avec son enregistrement :
  train: { son: 'train' },       // une locomotive et ses wagons traversent l'écran
  navire: { son: 'rames' },      // un voilier passe sur la houle
  envol: { son: 'oiseaux' },     // une nuée d'oiseaux s'envole
  pieces: { son: 'pieces' },     // pluie de pièces d'or
  feuilles: { son: 'foret' },    // chute de feuilles
};
export const SCENE_PAR_DEFAUT = 'confettis';
// Familles de scènes que la fiche d'un jeu peut demander (catalogue, theme.fete). Une famille pas encore dessinée
// (absente de SCENES) joue les confettis en attendant : la fiche n'aura pas à changer quand la scène arrivera.
export const FAMILLES_FETE = ['confettis', 'artifice', 'liesse', 'train', 'vehicule', 'vaisseau', 'soleil', 'creature', 'navire', 'envol', 'pieces', 'feuilles', 'lanternes', 'neige'];

// Ce qu'il faut jouer pour un jeu dont le thème demande la scène « scene » : toujours la même durée.
export function planFete(scene) {
  const nom = Object.hasOwn(SCENES, scene ?? '') ? scene : SCENE_PAR_DEFAUT;
  return { scene: nom, son: SCENES[nom].son, duree: DUREE, fondu: FONDU };
}

// La fête ne part que pour une partie terminée à l'instant.
export const feteVoulue = (partie, { vientDeFinir = false } = {}) => Boolean(vientDeFinir && partie?.etat === 'terminee');

// Feu d'artifice : départ de chaque fusée (secondes), point d'éclatement (% de l'écran). L'image et le son suivent ce tableau.
export const MONTEE = 0.28; // secondes entre le départ d'une fusée et son éclatement
export const VIE = 0.9;     // secondes de vie des étincelles
export const SALVES = [
  { depart: 0, x: 27, y: 30 },
  { depart: 0.24, x: 72, y: 22 },
  { depart: 0.5, x: 50, y: 42 },
  { depart: 0.8, x: 20, y: 54 },
  { depart: 1.1, x: 80, y: 48 },
];

// n confettis : position de départ (% de la largeur), dérive (px), tours, délai et durée de chute (s), numéro de couleur.
export function confettis(n, alea = Math.random) {
  const fin = (DUREE + FONDU) / 1000;
  return Array.from({ length: n }, (_, i) => {
    const delai = alea() * 0.95; // la pluie se renouvelle jusqu'au fondu
    return {
      x: alea() * 100,
      derive: (alea() - 0.5) * 120,
      tours: (alea() < 0.5 ? -1 : 1) * (1 + alea() * 2.5),
      delai,
      duree: Math.min(1.3 + alea() * 0.7, fin - delai),
      couleur: i % 6,
      large: alea() < 0.3,
    };
  });
}

// n étincelles autour d'un point : écart final (px), en couronne de rayon « rayon », un peu irrégulière.
export function eclats(n, rayon, alea = Math.random) {
  return Array.from({ length: n }, (_, i) => {
    const angle = ((i + alea() * 0.6) / n) * Math.PI * 2;
    const r = rayon * (0.7 + alea() * 0.5);
    return { dx: Math.cos(angle) * r, dy: Math.sin(angle) * r };
  });
}
