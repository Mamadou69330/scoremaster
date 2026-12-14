// Rajas of the Ganges : logique du marqueur à bascule. Fonctions pures, testées dans tests/bascule.test.js ;
// l'écran est js/ecrans/rajas-of-the-ganges.js. Finition de l'étape 8 choisie par Yanis le 13 décembre 2026
// (« un seul marqueur d'écart ») ; avant, on saisissait l'écart signé au total de fin de partie.
//
// Règle (ultraboardgames.com/rajas-of-the-ganges/game-rules.php, relue le 14 décembre 2026) : pas de points à
// additionner. Chaque joueur a un marqueur sur la piste de gloire et un sur la piste d'argent, qui avancent l'un vers
// l'autre. Dès que les deux marqueurs d'un joueur se rejoignent ou se croisent, on termine le tour de table. Si un seul
// joueur a croisé ses marqueurs, il gagne ; s'ils sont plusieurs, le plus grand écart entre ses deux marqueurs,
// compté en points de gloire, l'emporte ; à écart égal, le premier à avoir croisé. L'écart classe aussi les suivants.
// Les deux pistes n'ont pas le même pas : l'app ne peut pas calculer l'écart, chacun le compte sur le plateau.
//
// Détail enregistré : { marqueurs: { p1: { croise: true, ecart: 4 }, p2: { croise: false, ecart: 3 } }, premier?: 'p1' }.
// Valeur d'un joueur : l'écart, positif s'il a croisé ses marqueurs (0 : rejoints), négatif sinon (au moins 1).
// « premier » : à écart égal en tête, celui qui a croisé le premier (demandé à la fin seulement s'il le faut).
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { de } from './donnes.js';

const idsDe = (partie) => partie.participants.map((p) => p.id);
const ecartValable = (x) => Number.isInteger(x) && x >= 0 && x <= 999;

export const rajasOfTheGanges = {
  id: 'rajas-of-the-ganges',
  nom: 'Rajas of the Ganges',
  joueurs: [2, 4],

  depart: () => ({ marqueurs: {} }),

  // Ce qui est saisi pour un joueur : croisés ou non (null : pas encore dit), écart (null : pas encore tapé).
  saisie(detail, id) {
    const m = detail?.marqueurs?.[id] ?? {};
    return { croise: typeof m.croise === 'boolean' ? m.croise : null, ecart: ecartValable(m.ecart) ? m.ecart : null };
  },
  croiser(detail, id, croise) {
    return { ...detail, marqueurs: { ...(detail?.marqueurs ?? {}), [id]: { ...this.saisie(detail, id), croise: Boolean(croise) } } };
  },
  // « ecart » : nombre entier, sans signe ; null efface. Rend null pour un écart refusé.
  ecrire(detail, id, ecart) {
    if (ecart !== null && !ecartValable(ecart)) return null;
    return { ...detail, marqueurs: { ...(detail?.marqueurs ?? {}), [id]: { ...this.saisie(detail, id), ecart } } };
  },
  // Valeur signée d'un joueur, ou null si sa saisie n'est pas complète (ou pas croisés à 0 d'écart).
  valeur(detail, id) {
    const { croise, ecart } = this.saisie(detail, id);
    if (croise === null || ecart === null) return null;
    if (croise) return ecart;
    return ecart >= 1 ? -ecart : null;
  },

  blocage(partie, nom = (id) => id) {
    for (const id of idsDe(partie)) {
      const { croise, ecart } = this.saisie(partie.detail, id);
      if (croise === null || ecart === null) return `Il manque l’écart ${de(nom(id))}.`;
      if (!croise && ecart < 1) return `Marqueurs ${de(nom(id))} pas encore croisés : l’écart est d’au moins 1.`;
    }
    return null;
  },

  // Quelqu'un a-t-il rejoint ou croisé ses marqueurs ? (c'est ce qui finit la partie)
  finie(partie) { return idsDe(partie).some((id) => this.saisie(partie.detail, id).croise === true); },

  // Joueurs à égalité en tête après avoir croisé : la règle les départage par l'ordre où ils ont croisé.
  aDepartager(partie) {
    const valeurs = idsDe(partie).map((id) => [id, this.valeur(partie.detail, id)]).filter(([, v]) => v !== null);
    if (!valeurs.length) return [];
    const max = Math.max(...valeurs.map(([, v]) => v));
    const tete = valeurs.filter(([, v]) => v === max).map(([id]) => id);
    return max >= 0 && tete.length > 1 ? tete : [];
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = Object.fromEntries(idsDe(partie).map((id) => [id, this.valeur(partie.detail, id)]));
    const premier = partie.detail?.premier;
    const departage = this.aDepartager(partie).includes(premier) ? { [premier]: 1 } : null;
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Pas de points à additionner : chacun a un marqueur sur la piste de gloire et un sur la piste d’argent, qui avancent l’un vers l’autre. Dès que les deux marqueurs d’un joueur se rejoignent ou se croisent, on termine le tour de table.',
    'Si un seul joueur a croisé ses marqueurs, il gagne. S’ils sont plusieurs, le plus grand écart entre ses deux marqueurs l’emporte, compté en points de gloire. L’écart classe aussi les suivants.',
    'Ici, pour chacun : « Croisés » ou « Pas encore », puis l’écart compté sur le plateau. Égalité en tête : le premier à avoir croisé gagne ; l’app le demande s’il le faut.',
  ],
};
