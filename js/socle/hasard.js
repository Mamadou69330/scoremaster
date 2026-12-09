// Tirages des outils de table : dés, pile ou face, premier joueur, équipes.
// Fonctions pures, testées dans tests/hasard.test.js. Le tirage (« entier ») peut être remplacé dans les tests.
//
// Équité : un octet tiré par le téléphone (crypto.getRandomValues) est rejeté s'il tombe dans le reste
// de la division de 256 par le nombre d'issues. Chaque issue garde ainsi exactement la même chance.

export const MAX_DES = 6;

function octetAuHasard() {
  try {
    const o = new Uint8Array(1);
    crypto.getRandomValues(o);
    return o[0];
  } catch {
    return Math.floor(Math.random() * 256);
  }
}

// Entier de 0 à n − 1, chaque valeur ayant la même chance. n va de 1 à 256.
export function entierAuHasard(n, octet = octetAuHasard) {
  if (!Number.isInteger(n) || n < 1 || n > 256) throw new RangeError(`Nombre d’issues impossible : ${n}`);
  const limite = 256 - (256 % n);
  for (;;) {
    const o = octet();
    if (o < limite) return o % n;
  }
}

// Mélange de Fisher-Yates : rend une nouvelle liste, toutes les permutations étant aussi probables.
export function melanger(liste, entier = entierAuHasard) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const k = entier(i + 1);
    [copie[i], copie[k]] = [copie[k], copie[i]];
  }
  return copie;
}

export function premierJoueur(ids, entier = entierAuHasard) {
  return ids.length ? ids[entier(ids.length)] : null;
}

// Équipes au hasard : les joueurs sont mélangés puis distribués à tour de rôle, donc un joueur d'écart au plus.
export function formerEquipes(ids, nombre, entier = entierAuHasard) {
  if (!ids.length) return [];
  const nb = Math.min(ids.length, Math.max(1, Math.floor(nombre) || 1));
  const equipes = Array.from({ length: nb }, () => []);
  melanger(ids, entier).forEach((id, i) => equipes[i % nb].push(id));
  return equipes;
}

export function lancerDes(nombre, entier = entierAuHasard) {
  const nb = Math.min(MAX_DES, Math.max(1, Math.floor(nombre) || 1));
  return Array.from({ length: nb }, () => entier(6) + 1);
}

export const pileOuFace = (entier = entierAuHasard) => (entier(2) === 0 ? 'pile' : 'face');

// Ordre de table : le joueur tiré en tête, les autres à la suite dans le même sens.
export function ordreDeTable(ids, premier) {
  const rang = ids.indexOf(premier);
  return rang <= 0 ? [...ids] : [...ids.slice(rang), ...ids.slice(0, rang)];
}

// À table, les équipes alternent : un joueur de chaque équipe à tour de rôle.
export function tableDesEquipes(equipes) {
  const table = [];
  const plusGrande = Math.max(0, ...equipes.map((e) => e.length));
  for (let i = 0; i < plusGrande; i++) for (const equipe of equipes) if (i < equipe.length) table.push(equipe[i]);
  return table;
}
