// Aiguillage des modules de jeu : chaque jeu à écran sur mesure a le sien ; les autres prennent le gabarit
// indiqué par leur fiche du catalogue (champ « gabarit »), et le « Total de fin de partie » tant que leur fiche
// n'est pas faite. Une partie enregistrée garde le module avec lequel elle a été jouée (champ « module ») :
// les parties saisies avec le compteur d'essai restent lues par lui.
import { total } from '../gabarits/total.js';
import { manches } from '../gabarits/manches.js';
import { piste } from '../gabarits/piste.js';
import { seuil } from '../gabarits/seuil.js';
import { categories } from '../gabarits/categories.js';
import { commun } from '../gabarits/commun.js';
import { regleDuJeu } from '../gabarits/regle.js';
import { skyjo } from './skyjo.js';
import { chateauCombo } from './chateau-combo.js';

const SUR_MESURE = { [skyjo.id]: skyjo, [chateauCombo.id]: chateauCombo };

export const GABARITS = { total, manches, piste, seuil, categories, commun };
const propre = (table, cle) => (Object.hasOwn(table, cle ?? '') ? table[cle] : null);

// Module d'une nouvelle partie de ce jeu (une entrée du catalogue).
export const moduleDuJeu = (jeu) => propre(SUR_MESURE, jeu?.id) ?? propre(GABARITS, jeu?.gabarit) ?? total;
// Module d'une partie enregistrée.
export const moduleDe = (partie) => propre(SUR_MESURE, partie?.module) ?? propre(GABARITS, partie?.module) ?? total;

// Module et détail de départ d'une nouvelle partie : un gabarit embarque la règle du jeu dans le détail.
export function departDuJeu(jeu, nbParticipants) {
  const module = moduleDuJeu(jeu);
  const generique = propre(GABARITS, module.id) && module !== total;
  return { module, detail: generique ? module.depart(regleDuJeu(jeu, nbParticipants)) : module.depart() };
}

// Message si la partie ne peut pas encore être terminée, sinon null.
export function blocage(partie) {
  const module = moduleDe(partie);
  if (module.blocage) return module.blocage(partie);
  const manque = module.manquants(partie);
  return manque ? `Il manque ${manque} score${manque > 1 ? 's' : ''} pour terminer.` : null;
}

// Rappel du décompte : rédigé pour un écran sur mesure ou dans la fiche vérifiée du jeu (champs « rappel » et
// « source » du catalogue), sinon la ligne du catalogue (aide-mémoire non vérifié).
export function rappelDuJeu(jeu) {
  const module = propre(SUR_MESURE, jeu.id);
  if (module?.rappel) return { verifie: true, lignes: module.rappel };
  if (Array.isArray(jeu.rappel) && jeu.rappel.length && jeu.source) return { verifie: true, lignes: jeu.rappel };
  return { verifie: false, lignes: jeu.decompte ? [jeu.decompte] : [] };
}
