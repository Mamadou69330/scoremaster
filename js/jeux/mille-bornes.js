// Mille Bornes : logique de score. Fonctions pures, testées dans tests/lot-f.test.js ; l'écran est js/ecrans/mille-bornes.js.
//
// Règle (barème classique, vérifié, voir le journal de bord ; choix de Yanis du 12 décembre 2026 : barème classique
// complet) : chaque camp (un joueur, ou une équipe) marque à chaque manche 1 point par borne posée ; 100 points par
// botte ; 300 de plus pour une botte posée en coup-fourré ; 300 de plus pour les quatre bottes. Le camp qui termine
// son voyage (1000 bornes, ou 700 quand le voyage est court) marque 400 points, et selon le cas : allonge 200,
// sans les 200 (aucune carte de 200 bornes) 300, capot (l'adversaire n'a posé aucune borne) 500, coup du
// couronnement (voyage terminé après la fin de la pioche) 300. Partie en 5000 points : le plus haut total gagne.
//
// Détail enregistré : { donnes: [{ camps: { p3: { bornes: 1000, cartes: { 100: 6, 200: 2 }, bottes: { as: 'coup',
// increvable: 'posee' }, primes: { voyage: true } } } }, …] }. « cartes » ne sert qu'à l'affichage (les cartes touchées).
import { jeuDeDonnes, nombre } from './donnes.js';

export const SEUIL_MILLE_BORNES = 5000;
export const VOYAGE = 1000;
export const CARTES_BORNES = [25, 50, 75, 100, 200];
export const BOTTES = { as: 'As du volant', increvable: 'Increvable', citerne: 'Citerne', prioritaire: 'Prioritaire' };
export const PRIMES = {
  voyage: { nom: 'Voyage terminé', points: 400, texte: 'de voyage terminé' },
  allonge: { nom: 'Allonge', points: 200, texte: 'd’allonge' },
  sans200: { nom: 'Sans les 200', points: 300, texte: 'sans les 200' },
  capot: { nom: 'Capot', points: 500, texte: 'de capot' },
  couronnement: { nom: 'Couronnement', points: 300, texte: 'de couronnement' },
};
const DU_VOYAGE = ['sans200', 'capot', 'couronnement']; // primes réservées au camp qui termine son voyage
const campDe = (donne, id) => donne.camps?.[id] ?? {};
const bornesDe = (camp) => (nombre(camp.bornes) ? camp.bornes : 0);
const bottesDe = (camp) => Object.entries(camp.bottes ?? {}).filter(([cle, etat]) => Object.hasOwn(BOTTES, cle) && (etat === 'posee' || etat === 'coup'));
const primesDe = (camp) => Object.keys(PRIMES).filter((cle) => camp.primes?.[cle]);
const campVide = (camp) => !bornesDe(camp) && !bottesDe(camp).length && !primesDe(camp).length;

export const milleBornes = jeuDeDonnes({
  id: 'mille-bornes',
  nom: 'Mille Bornes',
  joueurs: [2, 8],
  mot: 'manche',
  seuil: () => SEUIL_MILLE_BORNES,

  // De 2 à 4 camps : des joueurs seuls, ou des équipes (à quatre, six ou huit joueurs).
  refuse: (participants) => (participants.length >= 2 && participants.length <= 4 ? null
    : 'Le Mille Bornes se joue à 2, 3 ou 4 camps : au-delà de quatre joueurs, active « Par équipes ».'),

  nouvelleDonne: () => ({ camps: {} }),
  vide: (donne) => Object.values(donne.camps ?? {}).every(campVide),
  campDe,
  // À qui est une botte dans cette manche ? (une seule carte de chaque botte dans le jeu)
  porteur: (donne, botte) => Object.keys(donne.camps ?? {}).find((id) => ['posee', 'coup'].includes(donne.camps[id]?.bottes?.[botte])) ?? null,

  manque(donne, partie, nom = (id) => id) {
    const ids = partie.participants.map((p) => p.id);
    if (ids.every((id) => campVide(campDe(donne, id)))) return 'Compte les bornes d’au moins un camp.';
    for (const id of ids) {
      const camp = campDe(donne, id);
      const bornes = bornesDe(camp);
      if (bornes < 0 || bornes > VOYAGE || bornes % 25) return `Les bornes de ${nom(id)} vont de 0 à ${VOYAGE}, de 25 en 25.`;
      const primes = primesDe(camp);
      if (primes.includes('voyage') && bornes !== VOYAGE && bornes !== 700) return `Voyage terminé : ${nom(id)} doit avoir 1000 bornes (ou 700 pour un voyage court).`;
      const reservee = primes.find((cle) => DU_VOYAGE.includes(cle));
      if (reservee && !primes.includes('voyage')) return `« ${PRIMES[reservee].nom} » va au camp qui termine son voyage : coche d’abord « Voyage terminé » pour ${nom(id)}.`;
    }
    if (ids.filter((id) => campDe(donne, id).primes?.voyage).length > 1) return 'Un seul camp termine son voyage dans une manche.';
    // Capot : aucun adversaire n'a posé de borne (ses bottes ne l'empêchent pas).
    const capot = ids.find((id) => campDe(donne, id).primes?.capot);
    const autres = ids.filter((id) => id !== capot);
    if (capot && autres.every((id) => bornesDe(campDe(donne, id)) > 0)) return `Capot : ${nom(autres[0])} a posé des bornes. Le capot ne vaut que contre un adversaire qui n’en a aucune.`;
    for (const botte of Object.keys(BOTTES)) {
      if (ids.filter((id) => ['posee', 'coup'].includes(campDe(donne, id).bottes?.[botte])).length > 1) return `« ${BOTTES[botte]} » : il n’y en a qu’une dans le jeu.`;
    }
    return null;
  },

  // Décompte d'un camp : { total, parts: [[points, libellé], …] }.
  // « ids » : tous les camps de la partie (un camp sans saisie n'a pas de borne), pour compter les capots.
  compte(donne, id, ids = Object.keys(donne.camps ?? {})) {
    const camp = campDe(donne, id);
    const capots = ids.filter((autre) => autre !== id && bornesDe(campDe(donne, autre)) === 0).length;
    const bottes = bottesDe(camp);
    const coups = bottes.filter(([, etat]) => etat === 'coup').length;
    const parts = [[bornesDe(camp), 'de bornes']];
    const pointsBottes = bottes.length * 100 + coups * 300 + (bottes.length === 4 ? 300 : 0);
    if (pointsBottes) parts.push([pointsBottes, bottes.length === 4 ? 'de bottes, les quatre' : 'de bottes']);
    for (const cle of primesDe(camp)) {
      // Un capot par adversaire resté sans borne (deux sont possibles à trois camps).
      if (cle === 'capot') parts.push([PRIMES.capot.points * Math.max(1, capots), capots > 1 ? `de capot, ${['', '', 'deux', 'trois'][capots]} adversaires` : PRIMES.capot.texte]);
      else parts.push([PRIMES[cle].points, PRIMES[cle].texte]);
    }
    return { total: parts.reduce((n, [v]) => n + v, 0), parts, bottes: bottes.length, coups };
  },

  marque(donne, partie, nom = (id) => id) {
    const ids = partie.participants.map((p) => p.id);
    const comptes = Object.fromEntries(ids.map((id) => [id, this.compte(donne, id, ids)]));
    const arrive = ids.find((id) => campDe(donne, id).primes?.voyage);
    return {
      points: Object.fromEntries(ids.map((id) => [id, comptes[id].total])),
      comptes,
      titre: ids.map((id) => `${nom(id)} ${comptes[id].total}`).join(', '),
      lignes: ids.map((id) => `${nom(id)} : ${comptes[id].parts.map(([v, libelle]) => `${v} ${libelle}`).join(' + ')}`),
      court: arrive ? `Voyage terminé par ${nom(arrive)}` : 'Personne ne termine son voyage',
    };
  },

  rappel: [
    'À chaque manche, un camp marque 1 point par borne posée, 100 points par botte, et 300 de plus pour une botte posée en coup-fourré. Les quatre bottes dans le même camp : 300 de plus.',
    'Le camp qui termine son voyage marque 400 points. S’y ajoutent, selon le cas : 300 sans aucune carte de 200 bornes, 500 pour un capot (par adversaire qui n’a posé aucune borne), 300 pour le coup du couronnement (voyage terminé après la fin de la pioche).',
    'Allonge : quand le voyage est de 700 bornes, le premier arrivé peut le prolonger jusqu’à 1000. S’il gagne la manche, il marque 200 points de plus ; sinon ce sont ses adversaires qui les marquent.',
    'La partie se joue en 5000 points. Si deux camps les passent à la même manche, le plus haut total gagne.',
  ],
});
