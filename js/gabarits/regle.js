// Fiche de règle d'un jeu à compteur générique : ce que le gabarit a besoin de savoir, tiré du catalogue
// (donnees/catalogue.json) au lancement d'une partie. La fiche est copiée dans le détail de la partie
// (detail.regle) : une partie enregistrée se relit avec la règle du jour où elle a été jouée.
// Fonctions pures, testées dans tests/gabarits-etape6.test.js.
//
// Champs du catalogue lus ici : seuil (nombre, ou { 2: 15, 3: 12, defaut: 10 } s'il dépend du nombre de joueurs),
// nbManches, lignes ([{ id, nom, moins? }] : lignes du bloc de score, vérifiées sur la règle),
// max et paliers ([{ min, nom }]) pour un score commun.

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
  if (saisi(jeu.nbManches)) regle.nbManches = jeu.nbManches;
  if (Array.isArray(jeu.lignes)) regle.lignes = jeu.lignes.map((l) => ({ ...l }));
  if (saisi(jeu.max)) regle.max = jeu.max;
  if (Array.isArray(jeu.paliers)) regle.paliers = jeu.paliers.map((p) => ({ ...p }));
  return regle;
}

// Somme des lignes d'un bloc de score pour un participant. valeurs : { idLigne: { idParticipant: nombre } }.
// Une ligne « moins » se retranche : on y saisit un nombre positif (des pénalités, par exemple).
export function sommeLignes(lignes, valeurs, id) {
  return (lignes ?? []).reduce((somme, l) => {
    const v = valeurs?.[l.id]?.[id];
    return saisi(v) ? somme + (l.moins ? -v : v) : somme;
  }, 0);
}

// Contrôle d'une entrée du catalogue : ce qui manque à son gabarit. Rend la liste des soucis (vide si tout va bien).
// tests/gabarits-etape6.test.js l'applique aux 300 jeux.
const GABARITS_CONNUS = ['total', 'manches', 'piste', 'seuil', 'categories', 'commun'];

export function controleFiche(jeu) {
  const soucis = [];
  const g = jeu.gabarit;
  if (g === undefined) return soucis;
  if (!GABARITS_CONNUS.includes(g)) return [`gabarit inconnu : ${g}`];
  if (jeu.seuil && typeof jeu.seuil === 'object' && !saisi(jeu.seuil.defaut)) soucis.push('seuil sans valeur par défaut');
  else if (g === 'seuil' && !saisi(jeu.seuil) && typeof jeu.seuil !== 'object') soucis.push('seuil manquant');
  if (g === 'categories' && !(Array.isArray(jeu.lignes) && jeu.lignes.length)) soucis.push('lignes manquantes');
  if (g === 'commun' && jeu.sens !== 'commun') soucis.push('un score commun demande le sens « commun »');
  if (jeu.sens === 'commun' && g !== 'commun' && g !== 'total') soucis.push('un jeu coopératif demande le gabarit « commun »');
  const vus = new Set();
  for (const l of jeu.lignes ?? []) {
    if (vus.has(l.id)) soucis.push(`ligne en double : ${l.id}`);
    vus.add(l.id);
    if (!l.nom) soucis.push(`ligne sans nom : ${l.id}`);
  }
  const paliers = jeu.paliers ?? [];
  if (paliers.some((p, i) => i > 0 && p.min <= paliers[i - 1].min)) soucis.push('paliers à ranger du plus bas au plus haut');
  return soucis;
}
