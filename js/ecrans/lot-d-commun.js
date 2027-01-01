// Ce que partagent les écrans du lot D de l'étape 7 (7 Wonders, Kingdomino, Les Aventuriers du Rail, Citadelles, Dominion) :
// petits dessins au trait, boutons - et + qu'on peut tenir, saisie d'un nombre au pavé.
// Les onglets de joueurs, l'en-tête et la fin de partie viennent du lot C (js/ecrans/lot-c-commun.js).
import { h, icone } from '../ui.js';
import { appuyer, valeur } from '../socle/pave.js';
import { dessin, maintien } from './lot-c-commun.js';

// Un pictogramme au trait, dessiné pour l'app, à partir de son tracé (viewBox de 24).
export const trace = (chemin, taille = 20, trait = 1.9) => dessin(`<svg aria-hidden="true" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${trait}" stroke-linecap="round" stroke-linejoin="round"><path d="${chemin}"/></svg>`);

// Boutons - et + autour d'un nombre : un toucher agit une fois, un appui long répète.
// « lire » rend le nombre à afficher ; « changer(delta) » applique -1 ou +1 ; « ecrire » met le nombre en forme.
// À créer une seule fois par écran (un bouton tenu ne doit pas être remplacé pendant l'appui) : après chaque
// changement, appeler « actualiser() » sur l'élément rendu.
export function pasAPas({ nom, lire, changer, ecrire = String, classe = '' }) {
  const nombre = h('span', { class: 'ld-nombre num' });
  const moins = maintien(h('button', { class: 'ld-pas', type: 'button', 'aria-label': `Retirer : ${nom}` }, icone('moins', 22, 2.4)), () => changer(-1));
  const plus = maintien(h('button', { class: 'ld-pas', type: 'button', 'aria-label': `Ajouter : ${nom}` }, icone('plus', 22, 2.4)), () => changer(1));
  const element = h('span', { class: `ld-pas-a-pas ${classe}` }, moins, nombre, plus);
  element.actualiser = () => { nombre.textContent = ecrire(lire()); };
  element.actualiser();
  return element;
}

// Saisie d'un nombre au pavé, chiffre après chiffre. « commencer() » à chaque champ choisi : la première touche
// remplace alors la valeur du champ. « taper(touche, { max, min, signe }) » rend le nouveau nombre, null si le champ
// est vidé, ou undefined si la touche est refusée (nombre trop grand ou trop petit, signe interdit).
export function saisieAuPave() {
  let saisie = '';
  return {
    commencer() { saisie = ''; },
    taper(touche, { max = 99, min = -Infinity, signe = false } = {}) {
      if (touche === '-' && !signe) return undefined;
      // Un maximum de plus de cinq chiffres (le total dépensé de QE) laisse taper autant de chiffres qu'il en compte.
      const suite = appuyer(saisie, touche, Number.isFinite(max) ? Math.max(5, String(Math.abs(max)).length) : 5);
      const n = valeur(suite);
      if (n !== null && (Math.abs(n) > max || n < min)) return undefined;
      saisie = suite;
      return n;
    },
  };
}
