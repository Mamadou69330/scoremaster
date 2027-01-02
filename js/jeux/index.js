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
import { skullKing } from './skull-king.js';
import { wizard } from './wizard.js';
import { renard } from './renard-des-bois.js';
import { catInTheBox } from './cat-in-the-box.js';
import { nonMerci } from './non-merci.js';
import { coloretto } from './coloretto.js';
import { scout } from './scout.js';
import { phase10 } from './phase-10.js';
import { citesPerdues } from './les-cites-perdues.js';
import { septMerveilles } from './7-wonders.js';
import { BOITES_KINGDOMINO } from './kingdomino.js';
import { BOITES_AVENTURIERS } from './aventuriers-du-rail.js';
import { citadelles } from './citadelles.js';
import { dominion } from './dominion.js';
import { BOITES_KING } from './king-of-tokyo.js';
import { yams } from './yams.js';
import { qwixx } from './qwixx.js';
import { qwinto } from './qwinto.js';
import { encore } from './encore.js';
import { nextStationLondon } from './next-station-london.js';
import { threeSisters } from './three-sisters.js';
import { fleetDes } from './fleet-the-dice-game.js';
import { fliptown } from './fliptown.js';
import { paperDungeons } from './paper-dungeons.js';
import { twilightInscription } from './twilight-inscription.js';
import { vraimentTresFute } from './vraiment-tres-fute.js';
import { cleverCubed } from './clever-cubed.js';
import { chateauxDeBourgogneDes } from './chateaux-de-bourgogne-des.js';
import { welcomeToTheMoon } from './welcome-to-the-moon.js';
import { tresFute } from './tres-fute.js';
import { tichu } from './tichu.js';
import { beloteCoinche } from './belote-coinche.js';
import { bridge } from './bridge.js';
import { tarot } from './tarot.js';
import { rummikub } from './rummikub.js';
import { milleBornes } from './mille-bornes.js';
import { sushiGo, sushiGoParty, sushiRoll } from './sushi-go.js';
import { twilightStruggle } from './twilight-struggle.js';
import { BASCULES } from './bascule.js';
import { rajasOfTheGanges } from './rajas-of-the-ganges.js';
import { PORTEFEUILLES } from './portefeuilles.js';
import { VALEURS_COMMUNES } from './valeurs-communes.js';
import { BAREMES } from './baremes.js';
import { PARTAGES } from './partages.js';
import { SINGULIERS } from './singuliers.js';
import { kennedyNixon } from './1960.js';

const SUR_MESURE = Object.fromEntries([skyjo, chateauCombo, skullKing, wizard, renard, catInTheBox, nonMerci, coloretto, scout, phase10, citesPerdues,
  septMerveilles, ...BOITES_KINGDOMINO, ...BOITES_AVENTURIERS, citadelles, dominion, yams, qwixx, tresFute, ...BOITES_KING, tichu, beloteCoinche, bridge, tarot, rummikub, milleBornes, sushiGo, sushiGoParty, sushiRoll,
  twilightStruggle, ...BASCULES, rajasOfTheGanges, qwinto, encore, nextStationLondon, chateauxDeBourgogneDes, welcomeToTheMoon, threeSisters, fleetDes, fliptown, paperDungeons, twilightInscription, vraimentTresFute, cleverCubed, ...PORTEFEUILLES, ...VALEURS_COMMUNES, ...BAREMES, ...PARTAGES, ...SINGULIERS, kennedyNixon].map((module) => [module.id, module]));

export const GABARITS = { total, manches, piste, seuil, categories, commun };
const propre = (table, cle) => (Object.hasOwn(table, cle ?? '') ? table[cle] : null);

// Module d'une nouvelle partie de ce jeu (une entrée du catalogue).
export const moduleDuJeu = (jeu) => propre(SUR_MESURE, jeu?.id) ?? propre(GABARITS, jeu?.gabarit) ?? total;
// Module d'une partie enregistrée.
export const moduleDe = (partie) => propre(SUR_MESURE, partie?.module) ?? propre(GABARITS, partie?.module) ?? total;

// Options qu'un jeu propose au lancement d'une partie (la longueur de la partie au Renard des Bois) :
// [{ id, nom, defaut, choix: [{ valeur, nom, precision }] }]. La plupart des jeux n'en ont pas.
export const optionsDuJeu = (jeu) => propre(SUR_MESURE, jeu?.id)?.options ?? [];
// Options avec lesquelles une partie a été jouée, pour la relancer à l'identique.
export const optionsDe = (partie) => propre(SUR_MESURE, partie?.module)?.optionsDe?.(partie.detail) ?? {};

// Module et détail de départ d'une nouvelle partie : un gabarit embarque la règle du jeu dans le détail,
// un jeu sur mesure reçoit les options choisies au lancement, et le nombre de participants (peu s'en servent).
export function departDuJeu(jeu, nbParticipants, options = {}) {
  const module = moduleDuJeu(jeu);
  const generique = propre(GABARITS, module.id) && module !== total;
  return { module, detail: generique ? module.depart(regleDuJeu(jeu, nbParticipants)) : module.depart(options, nbParticipants) };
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

// Jeu qui se joue par équipes : indication du catalogue (champ « equipes »).
export const parEquipes = (jeu) => Boolean(jeu?.equipes);

// Message si la tablée ne convient pas au jeu, sinon null. Un écran sur mesure porte ses bornes ; sinon ce sont
// celles de la fiche du catalogue (champ « joueurs » : [min, max]). On compte les joueurs, équipes comprises.
export function refusTablee(jeu, participants) {
  const module = propre(SUR_MESURE, jeu?.id);
  // Un jeu qui impose ses équipes le dit lui-même (deux équipes de deux à la Belote, au Bridge, au Tichu).
  const refus = module?.refus?.(participants);
  if (refus) return refus;
  const bornes = module?.joueurs ?? jeu?.joueurs;
  if (!Array.isArray(bornes) || bornes.length !== 2) return null;
  const [min, max] = bornes;
  const nb = participants.reduce((n, p) => n + p.joueurs.length, 0);
  if (nb >= min && nb <= max) return null;
  return min === max ? `${jeu.nom} se joue à ${min} joueurs.` : `${jeu.nom} se joue de ${min} à ${max} joueurs.`;
}
