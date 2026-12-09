// Aiguillage des modules de jeu : chaque jeu à écran sur mesure a le sien ; les autres gardent, pour l'instant,
// le compteur d'essai « Total de fin de partie ». Une partie enregistrée garde le module avec lequel elle a été
// jouée (champ « module ») : les parties de Skyjo saisies avec le compteur d'essai restent lues par lui.
import { total } from '../gabarits/total.js';
import { skyjo } from './skyjo.js';
import { chateauCombo } from './chateau-combo.js';

const SUR_MESURE = { [skyjo.id]: skyjo, [chateauCombo.id]: chateauCombo };

// Module d'une nouvelle partie de ce jeu.
export const moduleDuJeu = (idJeu) => SUR_MESURE[idJeu] ?? total;
// Module d'une partie enregistrée.
export const moduleDe = (partie) => SUR_MESURE[partie?.module] ?? total;

// Message si la partie ne peut pas encore être terminée, sinon null.
export function blocage(partie) {
  const module = moduleDe(partie);
  if (module.blocage) return module.blocage(partie);
  const manque = module.manquants(partie);
  return manque ? `Il manque ${manque} score${manque > 1 ? 's' : ''} pour terminer.` : null;
}

// Rappel du décompte : rédigé pour un écran sur mesure, sinon la ligne du catalogue (aide-mémoire non vérifié).
export function rappelDuJeu(jeu) {
  const module = SUR_MESURE[jeu.id];
  if (module?.rappel) return { verifie: true, lignes: module.rappel };
  return { verifie: false, lignes: jeu.decompte ? [jeu.decompte] : [] };
}
