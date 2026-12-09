// Minuteur : compte à rebours calculé sur l'heure du téléphone, pas sur des tics.
// Un iPhone qui ralentit ou met la page en veille ne fausse donc pas le temps restant.
// Fonctions pures, testées dans tests/minuteur.test.js. Un minuteur est un objet
// { duree (secondes), etat: 'pret' | 'marche' | 'pause' | 'fini', finA (ms) | null, reste (ms) } jamais modifié sur place.

export const DUREES_PRETES = [30, 60];
export const DUREE_MIN = 5;
export const DUREE_MAX = 99 * 60 + 59;

function borner(secondes) {
  const s = Math.round(Number(secondes));
  if (!Number.isFinite(s)) return 60;
  return Math.min(DUREE_MAX, Math.max(DUREE_MIN, s));
}

export function creerMinuteur(duree = 60) {
  const d = borner(duree);
  return { duree: d, etat: 'pret', finA: null, reste: d * 1000 };
}

export function resteMs(m, maintenant) {
  if (m.etat === 'marche') return Math.max(0, m.finA - maintenant);
  if (m.etat === 'pause') return m.reste;
  return m.etat === 'fini' ? 0 : m.duree * 1000;
}

// Part du temps qui reste, de 1 (plein) à 0 (écoulé) : c'est le niveau du sablier.
export const part = (m, maintenant) => resteMs(m, maintenant) / (m.duree * 1000);

// Démarrer, reprendre après une pause, ou relancer un minuteur fini.
export function demarrer(m, maintenant) {
  if (m.etat === 'marche') return m;
  const reste = m.etat === 'pause' ? m.reste : m.duree * 1000;
  return { ...m, etat: 'marche', finA: maintenant + reste, reste };
}

export function mettreEnPause(m, maintenant) {
  if (m.etat !== 'marche') return m;
  return { ...m, etat: 'pause', finA: null, reste: Math.max(0, m.finA - maintenant) };
}

export const remettre = (m) => creerMinuteur(m.duree);
export const regler = (m, duree) => creerMinuteur(duree);

// À appeler régulièrement : rend le minuteur à jour et « fini: true » la seule fois où il vient de s'achever.
export function avancer(m, maintenant) {
  if (m.etat === 'marche' && maintenant >= m.finA) return { minuteur: { ...m, etat: 'fini', finA: null, reste: 0 }, fini: true };
  return { minuteur: m, fini: false };
}

// « 1:05 ». Arrondi à la seconde supérieure : on lit 0:30 pendant la première seconde, 0:00 seulement à la fin.
export function afficher(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const dureeLibre = (minutes, secondes) => borner((Number(minutes) || 0) * 60 + (Number(secondes) || 0));
