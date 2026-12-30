// Fête de fin de partie : une courte animation au premier plan quand le classement s'affiche, avec un son de victoire.
// Demande de Yanis : le même principe pour tous les jeux, une scène adaptée au thème de chaque jeu,
// et surtout le même déclenchement et la même durée partout. Ce fichier fixe ces règles ; il n'affiche rien.
//
// Règles communes :
// - la fête part une seule fois, quand une partie vient d'être terminée (jamais pour une partie rouverte, corrigée ou abandonnée) ;
// - elle dure DUREE, puis disparaît en fondu (FONDU) ; elle ne bloque aucun bouton ;
// - le son suit l'interrupteur « Sons » ; avec « Réduire les animations », le son joue sans l'animation.
//
// Ajouter une scène : son nom dans FAMILLES_FETE, une entrée dans SCENES (avec son son, déclaré dans js/socle/sons.js),
// son dessin dans js/ecrans/fete.js, ses styles dans css/jeux.css (classes en « f- »), puis « fete: '<scène>' » dans le thème
// du jeu (js/jeux/themes.js pour un écran sur mesure, donnees/catalogue.json pour une fiche).

export const DUREE = 3000; // millisecondes d'animation (2 000 jusqu'au 11 décembre 2026 : Yanis les trouvait un peu rapides)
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
  // Fin de l'étape 6 : enregistrements choisis par Yanis (11 décembre 2026).
  vehicule: { son: 'bolide' },        // un bolide passe la ligne d'arrivée : moteur, puis crissement de pneus
  vaisseau: { son: 'fusee' },         // une fusée file entre les étoiles : décollage
  soleil: { son: 'gong' },            // le soleil se lève derrière les dunes : un coup de gong
  creature: { son: 'rugissement' },   // une grande bête surgit : rugissement, puis barrissement
  dragon: { son: 'dragon' },          // un dragon traverse le ciel en crachant des braises : rugissement sur souffle de flamme
  ver: { son: 'tonnerre' },           // un ver des sables jaillit des dunes : roulement de tonnerre
  lanternes: { son: 'carillon' },     // un lâcher de lanternes : carillon
  neige: { son: 'grelots' },          // il neige : grelots
};
export const SCENE_PAR_DEFAUT = 'confettis';
// Familles de scènes que la fiche d'un jeu peut demander (catalogue, theme.fete). Toutes sont dessinées depuis la séance 17.
// Une famille ajoutée ici sans dessin (absente de SCENES) jouerait les confettis en attendant.
export const FAMILLES_FETE = ['confettis', 'artifice', 'liesse', 'train', 'vehicule', 'vaisseau', 'soleil', 'creature', 'dragon', 'ver', 'navire', 'envol', 'pieces', 'feuilles', 'lanternes', 'neige'];

// Ce qu'il faut jouer pour un jeu dont le thème demande la scène « scene » : toujours la même durée.
export function planFete(scene) {
  const nom = Object.hasOwn(SCENES, scene ?? '') ? scene : SCENE_PAR_DEFAUT;
  return { scene: nom, son: SCENES[nom].son, duree: DUREE, fondu: FONDU };
}

// La fête ne part que pour une partie terminée à l'instant.
// Sans vainqueur (battu par le jeu), pas de fête ; un score commun n'a jamais de vainqueur, il se fête.
const perdue = (partie) => partie.sens !== 'commun' && partie.resultat?.vainqueurs?.length === 0;
export const feteVoulue = (partie, { vientDeFinir = false } = {}) => Boolean(vientDeFinir && partie?.etat === 'terminee' && !perdue(partie));

// Feu d'artifice : départ de chaque fusée (secondes), point d'éclatement (% de l'écran). L'image et le son suivent ce tableau.
export const MONTEE = 0.28; // secondes entre le départ d'une fusée et son éclatement
export const VIE = 0.9;     // secondes de vie des étincelles
export const SALVES = [
  { depart: 0, x: 27, y: 30 },
  { depart: 0.24, x: 72, y: 22 },
  { depart: 0.5, x: 50, y: 42 },
  { depart: 0.8, x: 20, y: 54 },
  { depart: 1.1, x: 80, y: 48 },
  // Trois salves de plus depuis que la fête dure 3 secondes. Les cinq premières ne bougent pas : le son est calé dessus.
  { depart: 1.45, x: 40, y: 20 },
  { depart: 1.8, x: 62, y: 56 },
  { depart: 2.15, x: 24, y: 34 },
];

// n confettis : position de départ (% de la largeur), dérive (px), tours, délai et durée de chute (s), numéro de couleur.
export function confettis(n, alea = Math.random) {
  const fin = (DUREE + FONDU) / 1000;
  return Array.from({ length: n }, (_, i) => {
    const delai = alea() * (DUREE / 1000 - 0.8); // la pluie se renouvelle jusqu'au fondu : les derniers confettis sont encore en l'air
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

// n étoiles semées sur l'écran : position (% de l'écran), taille (px), délai d'allumage et période du scintillement (s).
export function semis(n, alea = Math.random) {
  return Array.from({ length: n }, () => ({
    x: alea() * 100,
    y: alea() * 100,
    taille: 2 + alea() * 4,
    delai: alea() * 0.6,
    periode: 0.5 + alea() * 0.7,
  }));
}

// n lanternes lâchées du bas de l'écran : une par colonne (jamais deux au même endroit), départ échelonné (s),
// durée de la montée de tout l'écran (s), taille et balancement (px). Elles montent encore quand le fondu commence.
export function lacher(n, alea = Math.random) {
  const pas = 92 / n;
  const rangs = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [rangs[i], rangs[j]] = [rangs[j], rangs[i]]; }
  return rangs.map((rang, i) => ({
    x: 4 + pas * rang + pas * (0.2 + alea() * 0.6),
    delai: (i / n) * (DUREE / 1000 - 0.95), // le lâcher s'étale sur toute la fête
    duree: 2.6 + alea() * 1.6,
    taille: 0.72 + alea() * 0.6,
    balance: (alea() < 0.5 ? -1 : 1) * (6 + alea() * 12),
  }));
}
