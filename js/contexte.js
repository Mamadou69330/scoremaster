// Ce que tous les écrans partagent : le dépôt des données et le catalogue des jeux.
// Rempli une fois au démarrage par app.js.
export const app = {
  depot: null,          // js/socle/depot.js
  jeux: [],             // catalogue trié de A à Z
  parId: new Map(),     // id du jeu → jeu
  ouvrirOnglet: () => {},      // (nom) => affiche un onglet
  ouvrirHistorique: () => {},  // ({ jeu, joueur }) => onglet Historique filtré
  dansUnCadre: false,   // page d'aperçu de claude.ai : pas de hors-ligne, pas de téléchargement
  horsLigne: { etat: 'absent', verifier: null }, // tenu par app.js
};

export const jeuDe = (id) => app.parId.get(id) ?? { id, nom: 'Jeu retiré du catalogue', sens: 'haut', picto: 'etoile', couleur: '#4A4038' };

// Jeux qui se jouent par équipes : l'interrupteur « Par équipes » y est déjà mis.
// Provisoire : cette indication rejoindra le catalogue avec les compteurs (étapes 5 à 7).
export const JEUX_PAR_EQUIPES = new Set(['belote-coinche', 'bridge', 'tichu', 'time-s-up', 'taboo', 'wavelength']);

export const phraseSens = (sens) => ({ bas: 'le score le plus bas l’emporte', haut: 'le score le plus haut l’emporte', commun: 'jeu coopératif, score commun' }[sens] ?? '');
