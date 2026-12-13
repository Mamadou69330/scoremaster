// Geste « retour » de l'iPhone (choix de Yanis, étape 8) : un doigt posé sur le bord gauche de l'écran et glissé
// vers la droite revient à l'écran précédent. Ici, la seule logique du geste, sans écran : testée dans tests/geste.test.js.
export const BORD = 20;   // largeur du bord où le geste peut commencer, en points
export const SEUIL = 80;  // distance à glisser pour valider
export const ECART = 60;  // écart vertical au-delà duquel ce n'est plus un retour

const REPOS = { suivi: false, avance: 0, pret: false };

export function gesteRetour({ bord = BORD, seuil = SEUIL, ecart = ECART } = {}) {
  let depart = null;
  let etat = { ...REPOS };
  const lacher = () => { depart = null; etat = { ...REPOS }; return etat; };
  return {
    // Le doigt se pose : le geste n'est suivi que s'il part du bord.
    debut(x, y) {
      depart = x <= bord ? { x, y } : null;
      etat = { suivi: depart !== null, avance: 0, pret: false };
      return etat;
    },
    // Le doigt glisse : « avance » va de 0 à 1 (le seuil), « pret » dit si lâcher maintenant validerait.
    bouge(x, y) {
      if (!depart) return etat;
      const dx = x - depart.x;
      const dy = Math.abs(y - depart.y);
      if (dy > ecart || (dy > 24 && dx < dy)) return lacher(); // le doigt défile : on abandonne
      etat = { suivi: true, avance: Math.max(0, Math.min(1, dx / seuil)), pret: dx >= seuil };
      return etat;
    },
    // Le doigt se lève : vrai si le retour est validé.
    fin() { const pret = etat.pret; lacher(); return pret; },
    annule() { lacher(); },
  };
}
