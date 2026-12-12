// Jeux marqués donne par donne (Tarot, Belote / Coinche, Bridge, Tichu) : ce que leurs règles ont en commun.
// Fonctions pures, sans affichage, testées dans tests/lot-e.test.js.
//
// Détail enregistré : { …réglages de la partie (seuil, jeu), donnes: [{ … }, …] }. La dernière donne est celle en
// cours ; elle peut être vide. Les points d'une donne vont aux participants (joueurs au Tarot, équipes ailleurs).
//
// « regle » : {
//   id, nom, joueurs: [min, max], enEquipes (deux équipes de deux), mot (« donne » ou « manche »),
//   reglage(options) → réglages rangés dans le détail, seuil(detail) → points à atteindre, ou null,
//   nouvelleDonne(), vide(donne), manque(donne, partie) → message ou null,
//   marque(donne, partie, nom) → { points: { id: n }, titre, lignes, court } (« nom » rend le nom d'un participant ou d'un joueur),
//   rappel }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const nombre = (x) => typeof x === 'number' && Number.isFinite(x);
export const idsDe = (partie) => partie.participants.map((p) => p.id);
export const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
export const moins = (n) => String(n).replace('-', '−');
// « de Camille », « d’Inès » (un prénom en H garde « de » : « de Hugo »).
export const de = (nom) => (/^[aeiouyàâäéèêëîïôöùûü]/i.test(String(nom)) ? `d’${nom}` : `de ${nom}`);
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
      for (const donne of this.jouees(partie).slice(0, n)) for (const [id, v] of Object.entries(this.points(donne, partie))) totaux[id] += v;
      return totaux;
    },

    // La partie a-t-elle atteint son seuil ? (jamais pour un jeu sans fin fixée)
    finie(partie) {
      const seuil = (regle.seuil ?? (() => null))(partie.detail ?? {});
      return nombre(seuil) && Object.values(this.totaux(partie)).some((t) => t >= seuil);
    },

    // Message si la partie ne peut pas être terminée, sinon null.
    blocage(partie) {
      const jouees = this.jouees(partie);
      if (!jouees.length) return `Aucune ${mot} jouée : saisis-en une, ou abandonne la partie depuis le menu.`;
      const fautive = jouees.findIndex((donne) => regle.manque(donne, partie));
      return fautive >= 0 ? `${majuscule(mot)} ${fautive + 1} : ${regle.manque(jouees[fautive], partie)}` : null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
      return { scores, rangs, vainqueurs };
    },

    // Message si la tablée ne convient pas (deux équipes de deux joueurs), sinon null.
    refus(participants) {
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
