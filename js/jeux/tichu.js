// Tichu : logique de score. Fonctions pures, testées dans tests/lot-e.test.js ; l'écran est js/ecrans/tichu.js.
//
// Règle (règle de l'éditeur, vérifiée, voir le journal de bord) : deux équipes de deux. Une manche met 100 points de
// cartes en jeu, partagés entre les équipes (une équipe peut finir entre -25 et 125). Si les deux partenaires
// sortent premier et deuxième, c'est un doublé : 200 points pour eux, et les cartes ne sont pas comptées.
// Tichu annoncé : +100 si l'annonceur sort premier, -100 sinon ; Grand Tichu : +200 ou -200. Ces points s'ajoutent
// à ceux de la manche. Partie en 1000 points (500 pour une partie courte) : la plus haute des deux équipes gagne.
//
// Détail enregistré : { seuil: 1000, donnes: [{ premier: 'j1', annonces: { j2: 'tichu', j3: 'grand' }, double: 'p1', cartes: 65 }, …] }.
// « premier » : le joueur sorti premier ; « double » : l'équipe qui fait le doublé ; « cartes » : les points de cartes
// de la première équipe (l'autre a le reste des 100).
import { jeuDeDonnes, nombre, signe, equipeDe } from './donnes.js';

export const SEUILS_TICHU = [1000, 500];
export const ANNONCES_TICHU = { tichu: { nom: 'Tichu', points: 100 }, grand: { nom: 'Grand Tichu', points: 200 } };
export const CARTES_MIN = -25;
export const CARTES_MAX = 125;
const seuilDe = (x) => (SEUILS_TICHU.includes(x) ? x : SEUILS_TICHU[0]);
const annoncesDe = (donne) => Object.entries(donne.annonces ?? {}).filter(([, a]) => Object.hasOwn(ANNONCES_TICHU, a));

export const tichu = jeuDeDonnes({
  id: 'tichu',
  nom: 'Tichu',
  joueurs: [4, 4],
  enEquipes: true,
  mot: 'manche',

  options: [{
    id: 'seuil', nom: 'Partie', defaut: 1000,
    choix: [{ valeur: 1000, nom: '1000 points', precision: 'Partie classique' }, { valeur: 500, nom: '500 points', precision: 'Partie courte' }],
  }],
  optionsDe: (detail) => ({ seuil: seuilDe(detail?.seuil) }),
  reglage: ({ seuil } = {}) => ({ seuil: seuilDe(seuil) }),
  seuil: (detail) => seuilDe(detail?.seuil),

  nouvelleDonne: () => ({ premier: null, annonces: {}, double: null, cartes: null }),
  vide: (donne) => !donne.premier && !annoncesDe(donne).length && !donne.double && !nombre(donne.cartes),

  manque(donne, partie) {
    if (donne.double) {
      if (donne.premier && equipeDe(partie, donne.premier) !== donne.double) return 'Le doublé revient à l’équipe du joueur sorti premier : corrige l’un ou l’autre.';
    } else {
      if (!nombre(donne.cartes)) return 'Règle les points de cartes : il y en a 100 à partager.';
      if (donne.cartes < CARTES_MIN || donne.cartes > CARTES_MAX || donne.cartes % 5) return `Les points de cartes d’une équipe vont de ${CARTES_MIN} à ${CARTES_MAX}, de 5 en 5.`;
    }
    if (annoncesDe(donne).length && !donne.premier) return 'Touche le nom du joueur sorti premier : il décide des annonces.';
    return null;
  },

  // Une annonce est-elle réussie ? null tant qu'on ne sait pas qui est sorti premier.
  reussie: (donne, idJoueur) => (donne.premier ? donne.premier === idJoueur : null),

  marque(donne, partie, nom = (id) => id) {
    const [a, b] = partie.participants.map((p) => p.id);
    const cartes = donne.double ? { [a]: donne.double === a ? 200 : 0, [b]: donne.double === b ? 200 : 0 } : { [a]: donne.cartes, [b]: 100 - donne.cartes };
    const points = { ...cartes };
    const lignes = {
      [a]: [donne.double ? (donne.double === a ? '200 de doublé' : '0, doublé adverse') : `${cartes[a]} de cartes`],
      [b]: [donne.double ? (donne.double === b ? '200 de doublé' : '0, doublé adverse') : `${cartes[b]} de cartes`],
    };
    for (const [idJoueur, annonce] of annoncesDe(donne)) {
      const equipe = equipeDe(partie, idJoueur);
      if (!equipe) continue;
      const { nom: mot, points: valeur } = ANNONCES_TICHU[annonce];
      const ok = donne.premier === idJoueur;
      points[equipe] += ok ? valeur : -valeur;
      lignes[equipe].push(`${ok ? '+' : '-'} ${valeur} de ${mot} ${ok ? 'réussi' : 'manqué'} (${nom(idJoueur)})`);
    }
    return {
      points,
      titre: `${nom(a)} ${signe(points[a])}, ${nom(b)} ${signe(points[b])}`,
      lignes: [lignes[a].join(' '), lignes[b].join(' ')],
      court: donne.double ? `Doublé ${nom(donne.double)}` : `Cartes ${cartes[a]} et ${cartes[b]}`,
    };
  },

  rappel: [
    'Chaque manche met 100 points de cartes en jeu : rois et dix 10 points, cinq 5 points, dragon 25, phénix -25. On saisit les points d’une équipe, l’autre a le reste.',
    'Doublé : les deux partenaires sortent premier et deuxième. Leur équipe marque 200 points et les cartes ne sont pas comptées.',
    'Tichu annoncé : 100 points de plus si l’annonceur sort premier, 100 de moins sinon. Grand Tichu : 200 de plus ou de moins.',
    'La partie se joue en 1000 points (500 pour une partie courte). Si les deux équipes y arrivent à la même manche, la plus haute gagne.',
  ],
});
