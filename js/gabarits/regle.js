// Fiche de règle d'un jeu à compteur générique : ce que le gabarit a besoin de savoir, tiré du catalogue
// (donnees/catalogue.json) au lancement d'une partie. La fiche est copiée dans le détail de la partie
// (detail.regle) : une partie enregistrée se relit avec la règle du jour où elle a été jouée.
// Fonctions pures, testées dans tests/gabarits-etape6.test.js.
//
// Champs du catalogue lus ici : seuil (nombre, ou { 2: 15, 3: 12, defaut: 10 } s'il dépend du nombre de joueurs),
// nbManches (de même : autant de manches que de joueurs à When I Dream), lignes ([{ id, nom, moins? }] : lignes du bloc de score, vérifiées sur la règle),
// max et paliers ([{ min, nom }]) pour un score commun ; depasse (true : la partie ne finit qu'au-delà du seuil,
// « plus de 66 » à 6 qui prend ! ; sans lui, toucher le seuil suffit).

import { pointsLigne, controleCalcul } from './recette.js';

export const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
export const idsDe = (partie) => partie.participants.map((p) => p.id);

function seuilPour(seuil, nb) {
  if (saisi(seuil)) return seuil;
  if (seuil && typeof seuil === 'object') return seuil[nb] ?? seuil.defaut;
  return undefined;
}

export function regleDuJeu(jeu, nbParticipants) {
  const regle = {};
  const seuil = seuilPour(jeu.seuil, nbParticipants);
  if (saisi(seuil)) regle.seuil = seuil;
  if (saisi(seuil) && jeu.depasse === true) regle.depasse = true;
  const nbManches = seuilPour(jeu.nbManches, nbParticipants);
  if (saisi(nbManches)) regle.nbManches = nbManches;
  if (Array.isArray(jeu.lignes)) regle.lignes = jeu.lignes.map((l) => ({ ...l }));
  if (saisi(jeu.max)) regle.max = jeu.max;
  if (Array.isArray(jeu.paliers)) regle.paliers = jeu.paliers.map((p) => ({ ...p }));
  return regle;
}

// Somme des lignes d'un bloc de score pour un participant. valeurs : { idLigne: { idParticipant: nombre } }.
// Une ligne « moins » se retranche : on y saisit un nombre positif (des pénalités, par exemple).
// Une ligne à recette (`calcul`, js/gabarits/recette.js) convertit ce qu'on a compté en points ; une majorité
// compare toute la tablée (ids ; à défaut, ceux qui ont une valeur dans la ligne).
export function sommeLignes(lignes, valeurs, id, ids = null) {
  const total = (lignes ?? []).reduce((somme, l) => {
    const tablee = ids ?? [...new Set([id, ...Object.keys(valeurs?.[l.id] ?? {})])];
    const p = pointsLigne(l, valeurs, id, tablee, lignes);
    return p === undefined ? somme : somme + p;
  }, 0);
  return Math.round(total * 100) / 100; // une retenue laisse des dixièmes : pas de 142,10000000000002
}

// Contrôle d'une entrée du catalogue : ce qui manque à son gabarit. Rend la liste des soucis (vide si tout va bien).
// tests/gabarits-etape6.test.js l’applique à tout le catalogue.
const GABARITS_CONNUS = ['total', 'manches', 'piste', 'seuil', 'categories', 'commun'];

const HEX = /^#[0-9A-Fa-f]{6}$/;

// connus : { polices, motifs, fetes } (listes de noms) ; sans elles, ces noms ne sont pas contrôlés.
export function controleFiche(jeu, connus = {}) {
  const soucis = [];
  const j = jeu.joueurs;
  if (j !== undefined && !(Array.isArray(j) && j.length === 2 && j.every(Number.isInteger) && j[0] >= 1 && j[0] <= j[1])) soucis.push('nombre de joueurs mal borné');
  const t = jeu.theme;
  if (t !== undefined) {
    if (!HEX.test(t?.fond ?? '')) soucis.push('thème : couleur de fond illisible');
    if (!HEX.test(t?.accent ?? '')) soucis.push('thème : couleur d’accent illisible');
    if (connus.polices && t?.police !== undefined && !connus.polices.includes(t.police)) soucis.push(`thème : police inconnue (${t.police})`);
    if (connus.motifs && t?.motif !== undefined && !connus.motifs.includes(t.motif)) soucis.push(`thème : motif inconnu (${t.motif})`);
    if (connus.fetes && t?.fete !== undefined && !connus.fetes.includes(t.fete)) soucis.push(`thème : scène de fête inconnue (${t.fete})`);
  }
  const g = jeu.gabarit;
  if (g === undefined) return soucis;
  if (!GABARITS_CONNUS.includes(g)) return [...soucis, `gabarit inconnu : ${g}`];
  if (jeu.seuil && typeof jeu.seuil === 'object' && !saisi(jeu.seuil.defaut)) soucis.push('seuil sans valeur par défaut');
  else if (g === 'seuil' && !saisi(jeu.seuil) && typeof jeu.seuil !== 'object') soucis.push('seuil manquant');
  if (jeu.nbManches && typeof jeu.nbManches === 'object' && !saisi(jeu.nbManches.defaut)) soucis.push('nombre de manches sans valeur par défaut');
  if (g === 'categories' && !(Array.isArray(jeu.lignes) && jeu.lignes.length)) soucis.push('lignes manquantes');
  if (g === 'commun' && jeu.sens !== 'commun') soucis.push('un score commun demande le sens « commun »');
  if (jeu.sens === 'commun' && g !== 'commun' && g !== 'total') soucis.push('un jeu coopératif demande le gabarit « commun »');
  const vus = new Set();
  for (const l of jeu.lignes ?? []) {
    if (vus.has(l.id)) soucis.push(`ligne en double : ${l.id}`);
    vus.add(l.id);
    if (!l.nom) soucis.push(`ligne sans nom : ${l.id}`);
    if (l.calcul !== undefined) soucis.push(...controleCalcul(l.calcul).map((s) => `ligne ${l.id} : ${s}`));
    const facteurs = ['produit', 'majoritaire'].includes(l.calcul?.type) && l.calcul.par ? [l.calcul.par] : ['bas', 'haut'].includes(l.calcul?.type) ? l.calcul.avec ?? [] : [];
    for (const f of facteurs) {
      if (!(vus.has(f) && jeu.lignes.find((x) => x.id === f)?.calcul?.type === 'facteur')) soucis.push(`ligne ${l.id} : la ligne facteur ${f} doit la précéder`);
    }
  }
  const paliers = jeu.paliers ?? [];
  if (paliers.some((p, i) => i > 0 && p.min <= paliers[i - 1].min)) soucis.push('paliers à ranger du plus bas au plus haut');
  return soucis;
}
