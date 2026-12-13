// Rummikub : logique de score. Fonctions pures, testées dans tests/lot-f.test.js ; l'écran est js/ecrans/rummikub.js.
//
// Règle (règle de l'éditeur, vérifiée, voir le journal de bord ; choix de Yanis du 12 décembre 2026 : on touche les
// tuiles restantes, la partie s'arrête quand on veut) : 2 à 4 joueurs. Le joueur qui pose toutes ses tuiles gagne la
// manche. Chaque perdant marque en négatif la valeur des tuiles qui lui restent (un joker vaut 30) ; le gagnant
// marque en positif le total des perdants. Si la pioche est vide et que personne ne peut plus jouer, le plus petit
// total gagne : chaque perdant marque en négatif son total moins celui du gagnant, le gagnant la somme en positif.
// Pas de nombre de manches fixé : le plus haut total gagne quand on s'arrête.
//
// Détail enregistré : { donnes: [{ gagnant: 'p4', tuiles: { p1: [11, 9, 13, 4], p2: [8, 'J'] } }, …] }.
// « gagnant » : le joueur qui a posé toutes ses tuiles, ou 'personne' (pioche vide) ; « tuiles » : les tuiles restées
// sur le chevalet de chacun, dans l'ordre où on les a touchées (1 à 13, ou 'J' pour un joker).
import { jeuDeDonnes, signe } from './donnes.js';

export const JOKER = 'J';
export const VALEUR_JOKER = 30;
export const TUILES_PAR_VALEUR = 8; // deux séries de quatre couleurs
export const JOKERS_DU_JEU = 2;
const valable = (t) => t === JOKER || (Number.isInteger(t) && t >= 1 && t <= 13);
const tuilesDe = (donne, id) => (Array.isArray(donne.tuiles?.[id]) ? donne.tuiles[id] : []);
export const valeurDe = (tuile) => (tuile === JOKER ? VALEUR_JOKER : tuile);
export const sommeDe = (tuiles) => tuiles.reduce((n, t) => n + valeurDe(t), 0);

export const rummikub = jeuDeDonnes({
  id: 'rummikub',
  nom: 'Rummikub',
  joueurs: [2, 4],
  mot: 'manche',

  nouvelleDonne: () => ({ gagnant: null, tuiles: {} }),
  vide: (donne) => !donne.gagnant && !Object.values(donne.tuiles ?? {}).some((t) => Array.isArray(t) && t.length),
  tuilesDe,
  sommeDe: (donne, id) => sommeDe(tuilesDe(donne, id)),

  // Peut-on encore ajouter cette tuile à un chevalet ? Le jeu n'a que huit tuiles de chaque valeur et deux jokers.
  place(donne, tuile) {
    const posees = Object.values(donne.tuiles ?? {}).flat().filter((t) => t === tuile).length;
    return posees < (tuile === JOKER ? JOKERS_DU_JEU : TUILES_PAR_VALEUR);
  },

  manque(donne, partie, nom = (id) => id) {
    const ids = partie.participants.map((p) => p.id);
    if (donne.gagnant !== 'personne' && !ids.includes(donne.gagnant)) return 'Indique qui a posé toutes ses tuiles, ou « Personne » si la pioche est vide.';
    const toutes = ids.filter((id) => id !== donne.gagnant).flatMap((id) => tuilesDe(donne, id));
    if (!toutes.every(valable)) return 'Une tuile vaut de 1 à 13, ou c’est un joker.';
    if (toutes.filter((t) => t === JOKER).length > JOKERS_DU_JEU) return `Le jeu n’a que ${JOKERS_DU_JEU} jokers.`;
    for (let v = 1; v <= 13; v += 1) if (toutes.filter((t) => t === v).length > TUILES_PAR_VALEUR) return `Le jeu n’a que ${TUILES_PAR_VALEUR} tuiles ${v}.`;
    const sans = ids.find((id) => id !== donne.gagnant && !tuilesDe(donne, id).length);
    return sans ? `Touche les tuiles restées chez ${nom(sans)}.` : null;
  },

  marque(donne, partie, nom = (id) => id) {
    const ids = partie.participants.map((p) => p.id);
    const sommes = Object.fromEntries(ids.map((id) => [id, id === donne.gagnant ? 0 : sommeDe(tuilesDe(donne, id))]));
    const points = {};
    let gagnants;
    if (donne.gagnant === 'personne') {
      // Pioche vide : le plus petit total gagne ; à égalité, les gagnants se partagent la somme.
      const mini = Math.min(...ids.map((id) => sommes[id]));
      gagnants = ids.filter((id) => sommes[id] === mini);
      let pot = 0;
      for (const id of ids) if (!gagnants.includes(id)) { points[id] = -(sommes[id] - mini); pot += sommes[id] - mini; }
      for (const id of gagnants) points[id] = Math.floor(pot / gagnants.length);
    } else {
      gagnants = [donne.gagnant];
      for (const id of ids) if (id !== donne.gagnant) points[id] = -sommes[id];
      points[donne.gagnant] = ids.reduce((n, id) => n + sommes[id], 0);
    }
    const perdants = ids.filter((id) => !gagnants.includes(id));
    const qui = gagnants.map(nom).join(' et ');
    return {
      points, sommes, gagnants,
      titre: `${qui} ${gagnants.length > 1 ? 'gagnent' : 'gagne'} la manche : ${signe(points[gagnants[0]])}${gagnants.length > 1 ? ' chacun' : ''}`,
      lignes: [
        perdants.map((id) => `${nom(id)} ${signe(points[id])}`).join(', ') || 'Tout le monde a le même total',
        donne.gagnant === 'personne' ? 'Pioche vide : le plus petit total gagne, les autres marquent leur écart avec lui' : 'Le gagnant marque le total des tuiles restées chez les autres',
      ],
      court: donne.gagnant === 'personne' ? `Pioche vide, ${qui}` : `${qui} pose tout`,
    };
  },

  rappel: [
    'Le joueur qui pose toutes ses tuiles gagne la manche. Chaque perdant marque en négatif la valeur des tuiles restées sur son chevalet ; un joker vaut 30.',
    'Le gagnant marque en positif le total des tuiles restées chez les autres.',
    'Pioche vide et plus personne ne peut jouer : touche « Personne ». Le plus petit total gagne ; chaque perdant marque en négatif son écart avec lui, le gagnant marque la somme de ces écarts.',
    'Pas de fin fixée : touche « Terminer » quand vous arrêtez. Le joueur qui a le plus de points gagne.',
  ],
});
