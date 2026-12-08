// Navigation : quatre onglets, et par-dessus une pile de pages (fiche d'un joueur, page d'un jeu, partie…).
// Une page est un objet { rendre(): Element, onglets?: bool, theme?: { fond, surface, … } }.
// « rendre » est rappelé à chaque rafraîchissement : la page se redessine à partir du dépôt.

const pile = [];
let surChangement = () => {};

const racine = document.documentElement;
const VARIABLES = { fond: '--fond', surface: '--surface', filet: '--filet', texte: '--texte', second: '--second', or: '--or' };

function appliquerTheme(theme) {
  for (const [cle, variable] of Object.entries(VARIABLES)) {
    if (theme?.[cle]) racine.style.setProperty(variable, theme[cle]); else racine.style.removeProperty(variable);
  }
  racine.classList.toggle('theme-jeu', Boolean(theme));
  if (theme) { racine.style.setProperty('--plein', theme.texte); racine.style.setProperty('--sur-plein', theme.fond); }
  else { racine.style.removeProperty('--plein'); racine.style.removeProperty('--sur-plein'); }
}

function montrer({ hautDePage = false } = {}) {
  const page = pile[pile.length - 1] ?? null;
  appliquerTheme(page?.theme ?? null);
  surChangement(page);
  if (hautDePage) window.scrollTo(0, 0);
}

export const nav = {
  brancher(rappel) { surChangement = rappel; },
  sommet: () => pile[pile.length - 1] ?? null,
  profondeur: () => pile.length,
  ouvrir(page) {
    (pile[pile.length - 1] ?? nav).defilement = window.scrollY;
    pile.push(page);
    montrer({ hautDePage: true });
  },
  remplacer(page) {
    pile.pop()?.quitter?.();
    pile.push(page);
    montrer({ hautDePage: true });
  },
  fermer() {
    pile.pop()?.quitter?.();
    montrer();
    window.scrollTo(0, (pile[pile.length - 1] ?? nav).defilement ?? 0);
  },
  retourRacine() {
    if (!pile.length) return;
    while (pile.length) pile.pop().quitter?.();
    montrer();
  },
  rafraichir() { montrer(); },
  defilement: 0,
};
