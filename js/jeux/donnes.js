// Jeux marqués donne par donne (Tarot, Belote / Coinche, Bridge, Tichu) : ce que leurs règles ont en commun.
// Fonctions pures, sans affichage, testées dans tests/lot-e.test.js.
//
// Détail enregistré : { …réglages de la partie (seuil, jeu), donnes: [{ … }, …] }. La dernière donne est celle en
// cours ; elle peut être vide. Les points d'une donne vont aux participants (joueurs au Tarot, équipes ailleurs).
//
// « regle » : {
//   id, nom, joueurs: [min, max], enEquipes (deux équipes de deux), mot (« donne » ou « manche »),
//   reglage(options) → réglages rangés dans le détail, seuil(detail) → points à atteindre, ou null,
//   nbManches (partie en un nombre fixe de manches : un nombre, ou une fonction de la partie quand il dépend de la
//   tablée ou d'une prolongation), sens (« bas » quand le plus petit total gagne ; « haut » par défaut),
//   cumul (« max » : le total d'un participant est sa meilleure manche, pas leur somme : Colosseum),
//   final(partie) → points comptés à la fin seulement, libelleTotal (« Total » par défaut, au bas du détail d'une partie),
//   departage(partie) → { id: n } pour départager une égalité, refuse(participants) → message si la tablée ne convient pas,
//   nouvelleDonne(), vide(donne), manque(donne, partie) → message ou null,
//   marque(donne, partie, nom) → { points: { id: n }, titre, lignes, court } (« nom » rend le nom d'un participant ou d'un joueur),
//   rappel }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const nombre = (x) => typeof x === 'number' && Number.isFinite(x);
export const idsDe = (partie) => partie.participants.map((p) => p.id);
export const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
export const moins = (n) => String(n).replace('-', '−');
// « de Camille », « d’Inès » (un prénom en H garde « de » : « de Hugo » ; un Y suivi d'une voyelle aussi : « de Yanis », mais « d’Yves »).
export const de = (nom) => (/^([aeiouàâäéèêëîïôöùûü]|y(?![aeiouàâäéèêëîïôöùûü]))/i.test(String(nom)) ? `d’${nom}` : `de ${nom}`);
const majuscule = (mot) => mot.charAt(0).toUpperCase() + mot.slice(1);

export function jeuDeDonnes(regle) {
  const mot = regle.mot ?? 'donne';
  return {
    mot,
    seuil: () => null,
    reglage: () => ({}),
    ...regle,

    depart: (options = {}) => ({ ...(regle.reglage?.(options) ?? {}), donnes: [regle.nouvelleDonne()] }),

    // Donnes qui comptent : toutes, sauf une dernière donne encore vide.
    jouees(partie) {
      const donnes = partie.detail?.donnes ?? [];
      return donnes.length && regle.vide(donnes[donnes.length - 1]) ? donnes.slice(0, -1) : donnes;
    },

    // Points de chaque participant pour une donne ; zéro partout tant qu'elle n'est pas complète.
    points(donne, partie) {
      const zero = Object.fromEntries(idsDe(partie).map((id) => [id, 0]));
      return regle.manque(donne, partie) ? zero : { ...zero, ...regle.marque(donne, partie).points };
    },

    // Totaux après les n premières donnes (toutes par défaut).
    totaux(partie, n = Infinity) {
      const totaux = Object.fromEntries(idsDe(partie).map((id) => [id, 0]));
      const ajouter = regle.cumul === 'max' ? Math.max : (total, v) => total + v;
      for (const donne of this.jouees(partie).slice(0, n)) for (const [id, v] of Object.entries(this.points(donne, partie))) totaux[id] = ajouter(totaux[id], v);
      return totaux;
    },

    // Nombre de manches de cette partie, ou null si elle ne se joue pas en un nombre fixé de manches.
    manches(partie) {
      const nb = typeof regle.nbManches === 'function' ? regle.nbManches(partie) : regle.nbManches;
      return nombre(nb) ? nb : null;
    },

    // La partie est-elle arrivée à sa fin ? Un seuil atteint, ou toutes les manches jouées (jamais pour un jeu sans fin fixée).
    finie(partie) {
      const nb = this.manches(partie);
      if (nb !== null) return this.jouees(partie).filter((donne) => !regle.manque(donne, partie)).length >= nb;
      const seuil = (regle.seuil ?? (() => null))(partie.detail ?? {});
      return nombre(seuil) && Object.values(this.totaux(partie)).some((t) => t >= seuil);
    },

    // Scores de fin de partie : les totaux des manches, plus ce qui ne se compte qu'à la fin (les desserts de Sushi Go!).
    scores(partie) {
      const scores = this.totaux(partie);
      for (const [id, v] of Object.entries(regle.final?.(partie) ?? {})) scores[id] = (scores[id] ?? 0) + v;
      return scores;
    },

    // Message si la partie ne peut pas être terminée, sinon null.
    // « nom » (facultatif) rend le nom d'un participant, pour les messages qui en citent un.
    blocage(partie, nom = undefined) {
      const jouees = this.jouees(partie);
      if (!jouees.length) return `Aucune ${mot} jouée : saisis-en une, ou abandonne la partie depuis le menu.`;
      const fautive = jouees.findIndex((donne) => regle.manque(donne, partie));
      return fautive >= 0 ? `${majuscule(mot)} ${fautive + 1} : ${regle.manque(jouees[fautive], partie, nom)}` : null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.scores(partie);
      const { rangs, vainqueurs } = classer(partie.participants, scores, regle.sens === 'bas' ? 'bas' : 'haut', regle.departage?.(partie) ?? null);
      return { scores, rangs, vainqueurs };
    },

    // Message si la tablée ne convient pas (deux équipes de deux joueurs), sinon null.
    refus(participants) {
      if (regle.refuse) return regle.refuse(participants);
      if (!regle.enEquipes) return null;
      const ok = participants.length === 2 && participants.every((p) => p.joueurs.length === 2);
      return ok ? null : `${regle.nom} se joue à deux équipes de deux joueurs : active « Par équipes » et répartis les quatre joueurs.`;
    },
  };
}

// Équipe (participant) d'un joueur.
export const equipeDe = (partie, idJoueur) => partie.participants.find((p) => p.joueurs.includes(idJoueur))?.id ?? null;
// L'autre participant, dans un jeu à deux camps.
export const adversaire = (partie, id) => partie.participants.find((p) => p.id !== id)?.id ?? null;
