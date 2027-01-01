// Classement de fin de partie. Fonctions pures, testées dans tests/classement.test.js.
//
// participants : [{ id }] dans l'ordre de table. scores : { id: nombre }.
// sens : « haut » (le plus grand total gagne), « bas » (le plus petit), « commun » (jeu coopératif).
// Les égalités partagent la place : 1er, 1er, 3e. La règle de départage propre à un jeu
// se traite dans son module, avant d'appeler ce classement.

// « departage » (facultatif) : { id: nombre }, pour un jeu dont la règle départage les égalités (le plus grand
// nombre passe devant, quel que soit le sens) ; à égalité là aussi, la place reste partagée.
export function classer(participants, scores, sens, departage = null) {
  const ids = participants.map((p) => p.id);
  if (sens === 'commun') return { rangs: {}, vainqueurs: [], ordre: ids };
  const signe = sens === 'bas' ? 1 : -1;
  const place = new Map(ids.map((id, i) => [id, i]));
  const second = (id) => departage?.[id] ?? 0;
  const ordre = [...ids].sort((a, b) => signe * (scores[a] - scores[b]) || second(b) - second(a) || place.get(a) - place.get(b));
  const rangs = {};
  ordre.forEach((id, i) => {
    const precedent = ordre[i - 1];
    rangs[id] = i > 0 && scores[precedent] === scores[id] && second(precedent) === second(id) ? rangs[precedent] : i + 1;
  });
  return { rangs, vainqueurs: ordre.filter((id) => rangs[id] === 1), ordre };
}

// Forme de l'écran de fin : « podium » (trois marches), « classement » (lignes simples :
// deux participants, ou une égalité parmi les trois premiers), « commun » (score partagé).
export function formePodium({ rangs, ordre }) {
  if (!Object.keys(rangs).length) return 'commun';
  if (ordre.length < 3) return 'classement';
  const places = ordre.map((id) => rangs[id]);
  const troisDistincts = places[0] === 1 && places[1] === 2 && places[2] === 3 && places[3] !== 3;
  return troisDistincts ? 'podium' : 'classement';
}

// L'app ne connaît pas le genre des joueurs : « 1er », « 2e ».
export const rangEcrit = (rang) => (rang === 1 ? '1er' : `${rang}e`);

// Le rang d'un participant tel que le classement l'écrit. Quand personne ne gagne et que tous partagent la même place
// (la menace a emporté la ville à New Angeles), on n'écrit pas « 1er » devant chaque perdant.
export function rangAffiche(resultat, id) {
  const rang = resultat?.rangs?.[id];
  if (!rang) return '';
  const tousEgaux = new Set(Object.values(resultat.rangs)).size === 1;
  return !resultat.vainqueurs?.length && tousEgaux ? '' : rangEcrit(rang);
}

// Un score écrit à la française : virgule décimale (des règles comptent des demi-points).
export const scoreEcrit = (n) => String(n).replace('.', ',');
