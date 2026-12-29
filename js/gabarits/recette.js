// Écran calculé (extension du catalogue, étape 10) : la recette d'une ligne du bloc de score.
// On saisit ce qu'on compte sur la table (sbires, pièces, cartes d'une couleur...), l'app applique le barème de la règle.
// La ligne est celle du gabarit « categories » : { id, nom, moins?, calcul? }. Sans `calcul`, la valeur saisie est
// le nombre de points, comme avant. La recette est copiée dans la partie au lancement (detail.regle.lignes) :
// une partie se relit toujours avec la recette du jour où elle a été jouée. Logique pure, testée dans tests/recette.test.js.
//
// Recettes (`calcul.type`) :
// - `fois` : nombre × `valeur` (5 points par sbire) ; `prime: [seul, égalité]` : ce que prend en plus le plus grand nombre
//   de la tablée, seul en tête ou à égalité, jamais pour 0 ni en solo (Star Trek : Frontiers : 3, ou 1 chacun) ;
//   « double » à la place du premier nombre : ses points comptent deux fois (Dice Miner : les gemmes) ;
//   `tete: true` : seul le plus grand nombre de la tablée compte, tous les ex æquo compris (Le Petit Prince : les volcans) ;
// - `par` : `valeur` (1 par défaut) par paquet complet de `taille` (1 point par 3 pièces) ; un paquet entamé compte
//   avec `arrondi: 'haut'` (Riverboat : la moitié d'un port, arrondie au-dessus) ;
// - `bareme` : `points[n]` (série de n cartes), au-delà le dernier, ou + `audela` par unité en plus ; `selon` : un barème
//   propre à un nombre de joueurs, { 2: [...], 3: [...] } (Amyitis : la faveur demande plus de jardins à deux qu'à quatre) ;
// - `case` : on saisit 1 (oui) ou 0 (non), 1 vaut `valeur` (prime de la plus longue route) ;
// - `majorite` : primes `points` par rang entre les joueurs, au plus grand nombre (`ordre: 'bas'` : au plus petit) ;
//   à égalité, `egalite` : `partage` (par défaut : les primes couvertes sont partagées, arrondi au plancher, ou au-dessus avec `arrondi: 'haut'`),
//   `plein` (chacun prend la prime du rang), `serre` (de même, sans décaler le rang suivant : 3, 3, 2),
//   `dessous` (chacun prend la prime du rang suivant, et les autres descendent d'autant : 5, 1, 1 au lieu de 5, 3, 3 ; Belfort),
//   `aucun` (personne ne prend la prime disputée). Qui n'a rien (0, au plus grand nombre) ne prend rien ;
//   `selon` : primes propres à un nombre de joueurs, { 2: [20], 3: [30, 15] } (Medici) ; `points` sert aux autres ;
//   `exaequo` : primes par rang que prend chacun des ex æquo, à la place de celle du rang (Thebes : 5 points, 3 à égalité) ;
//   `dernier` : ce que perd le plus petit nombre, 0 compris, chacun des ex æquo, dès trois joueurs (Sushi Roll : 6) ;
//   `zero: true` : 0 entre dans le classement ; `unite` : ce que vaut chaque unité, en plus de la prime (Three
//   Kingdoms Redux : 5, 2 ou 0 selon le rang, puis 1 point par grade) ;
// - `ecart` : l'avance sur le joueur qui a le moins (parmi ceux qui ont saisi), lue dans `points[écart]` (au-delà le
//   dernier), ou multipliée par `valeur` (Glen More II : 1, 2, 3, 5, 8 points ; 3 points de moins par tuile en trop) ;
// - `facteur` : un nombre saisi qui ne rapporte rien seul (0 point, rien d'affiché dessous) ; `produit` : le nombre
//   saisi × le facteur de la ligne `par`, qui la précède, lu tel quel ou dans `points[n]` du produit (au-delà le
//   dernier), et `sans` : ce que vaut chaque unité quand le facteur est vide ou nul (Dice Miner : un danger sans outil,
//   -1), `arrondi: 'bas'` au plancher (Rialto : 11 points, puis 5, 2 et 1) (Le Bien & le Malt : case × valeur du maître brasseur ; Expeditions : jetons de gloire × 5, 6, 8 ou 10) ;
// - `bas` : le plus petit de plusieurs totaux, celui de la ligne et ceux des lignes facteur `avec`, qui la précèdent ;
//   rien tant qu'un total manque (Beer & Bread : bière et pain). Un facteur peut porter son `indice` (« comparé »), un produit aussi (« × valeur »).
//   Avec `joker: true`, le nombre de la ligne n'est pas un total : ce sont des points jokers, donnés un à un au total
//   le plus faible des lignes `avec` ; le score est le plus petit total ainsi relevé (Yellow & Yangtze : le jaune).
// - `haut` : le plus grand de plusieurs totaux, celui de la ligne et ceux des lignes facteur `avec` qui sont remplis
//   (The Prodigals Club : trois compétitions, seul le score le plus haut compte) ;
// - `retenue` : chaque unité saisie ôte 1/`parts` du total des lignes qui la précèdent (Imperial Steam : 10 % de
//   l'argent par investisseur, `parts: 10`) ; rien à retenir sur un total nul ou négatif, et jamais plus que ce total.
// - `majoritaire` : un nombre de cartes ; qui en a le plus (tous les ex æquo) marque 1 point par carte, les autres le
//   total de leurs valeurs, saisi à la ligne facteur `par`, qui la précède ; `avance` : écart exigé sur tous les autres
//   à un nombre de joueurs donné, { 2: 2 } (Parade : à deux, deux cartes de plus que l'adversaire).
// - `rang` : chaque unité vaut `points[rang]`, le rang étant celui du joueur dans la tablée, ex æquo au même rang sans
//   décaler le suivant (au-delà du dernier, la dernière valeur) ; `neutre` : une maison neutre qui entre dans le
//   classement à un nombre de joueurs donné, { 2: 3 } (Red Rising : 4, 2 ou 1 point par influence) ; `decale: true` :
//   des ex æquo occupent chacun une place, le suivant descend d'autant (Fire & Axe : deux premiers, pas de deuxième).
// Bornes facultatives : `max` et `min` (points de la ligne, avant `moins`).
// Même définition que regle.js (qui importe ce module) : pas d'import en boucle.
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);

export const RECETTES = ['fois', 'par', 'bareme', 'case', 'majorite', 'ecart', 'facteur', 'produit', 'bas', 'haut', 'retenue', 'majoritaire', 'rang'];
const EGALITES = ['partage', 'plein', 'serre', 'dessous', 'aucun'];

const borner = (pts, c) => {
  let p = pts;
  if (saisi(c.max)) p = Math.min(p, c.max);
  if (saisi(c.min)) p = Math.max(p, c.min);
  return p;
};
const signe = (ligne, pts) => (ligne.moins ? (pts === 0 ? 0 : -pts) : pts);

function primeDuRang(c, valeurs, id, ids) {
  const bas = c.ordre === 'bas';
  const tenants = ids
    .map((i) => ({ i, v: valeurs?.[i] }))
    .filter(({ v }) => saisi(v) && (bas || c.zero || v > 0))
    .sort((x, y) => (bas ? x.v - y.v : y.v - x.v));
  const points = c.selon?.[ids.length] ?? c.points ?? [];
  let rang = 0;
  for (let k = 0; k < tenants.length;) {
    const groupe = tenants.filter((t) => t.v === tenants[k].v);
    if (groupe.some((t) => t.i === id)) {
      const n = groupe.length;
      if (n > 1 && Array.isArray(c.exaequo)) return c.exaequo[rang] ?? 0;
      if (c.egalite === 'plein' || c.egalite === 'serre') return points[rang] ?? 0;
      if (c.egalite === 'dessous') return points[n > 1 ? rang + 1 : rang] ?? 0;
      if (c.egalite === 'aucun') return n > 1 ? 0 : points[rang] ?? 0;
      const somme = points.slice(rang, rang + n).reduce((s, p) => s + p, 0);
      return c.arrondi === 'haut' ? Math.ceil(somme / n) : Math.floor(somme / n);
    }
    rang += c.egalite === 'serre' ? 1 : groupe.length;
    k += groupe.length;
  }
  return 0;
}

// La prime du rang, moins ce que perd le dernier, plus la valeur propre des unités.
function majorite(c, valeurs, v, id, ids) {
  const tous = ids.map((i) => valeurs?.[i]).filter(saisi);
  const dernier = saisi(c.dernier) && ids.length > 2 && Math.max(...tous) > 0 && v === Math.min(...tous);
  return primeDuRang(c, valeurs, id, ids) - (dernier ? c.dernier : 0) + (c.unite ?? 0) * v;
}

function ecart(c, valeurs, v, ids) {
  const plancher = Math.min(...ids.map((i) => valeurs?.[i]).filter(saisi));
  const d = Math.max(0, v - plancher);
  if (Array.isArray(c.points)) return c.points[Math.min(d, c.points.length - 1)];
  return d * c.valeur;
}

// Le plus petit des totaux une fois les points jokers donnés un à un au plus faible.
function releve(totaux, jokers) {
  const t = [...totaux];
  for (let k = 0; k < Math.floor(jokers); k += 1) t[t.indexOf(Math.min(...t))] += 1;
  return Math.min(...t);
}

// Ce qu'ôtent n parts du total des lignes placées avant celle-ci (au centième, pour ne pas traîner de poussière de calcul).
function retenue(c, n, ligne, valeurs, id, ids, lignes) {
  const avant = lignes.slice(0, Math.max(0, lignes.findIndex((l) => l.id === ligne.id)));
  const total = avant.reduce((s, l) => s + (pointsLigne(l, valeurs, id, ids, lignes) ?? 0), 0);
  const ote = Math.round((Math.max(0, total) * Math.max(0, Math.min(n, c.parts)) * 100) / c.parts) / 100;
  return ote ? -ote : 0;
}

// Une majorité en nombre remplace la somme des valeurs par le nombre de cartes ; sans carte, rien à compter.
function majoritaire(c, nombres, n, id, ids, valeur) {
  if (n <= 0) return 0;
  const avance = c.avance?.[ids.length] ?? 0;
  const autres = ids.filter((i) => i !== id).map((i) => nombres?.[i]).filter(saisi);
  if (autres.every((x) => n >= x + avance)) return n;
  return saisi(valeur) ? valeur : undefined;
}

// Le nombre saisi × la valeur de son rang : on compte les nombres différents qui le dépassent, maison neutre comprise ;
// avec `decale`, on compte les joueurs qui le dépassent : deux premiers ex æquo ne laissent pas de deuxième.
function rang(c, nombres, n, ids) {
  const autres = [...ids.map((i) => nombres?.[i]), c.neutre?.[ids.length]].filter(saisi);
  const plusHauts = autres.filter((x) => x > n);
  const devant = c.decale ? plusHauts.length : new Set(plusHauts).size;
  return n * c.points[Math.min(devant, c.points.length - 1)];
}

// Ce que prend en plus le plus grand nombre de la tablée (recette « fois » à prime) ; pts : ses points avant la prime.
function prime(c, nombres, n, ids, pts) {
  if (!c.prime || n <= 0 || ids.length < 2) return 0;
  const tous = ids.map((i) => nombres?.[i]).filter(saisi);
  if (n < Math.max(...tous)) return 0;
  const [seul, egalite] = c.prime;
  if (tous.filter((x) => x === n).length > 1) return egalite;
  return seul === 'double' ? pts : seul;
}

// Valeur d'une ligne facteur pour un participant (undefined si rien n'est saisi).
function facteur(c, v) {
  if (!saisi(v)) return undefined;
  return Array.isArray(c?.points) ? c.points[Math.max(0, Math.min(v, c.points.length - 1))] : v;
}

// Le joueur a-t-il le plus grand nombre de la tablée, seul ou à égalité ?
const enTete = (nombres, n, ids) => n >= Math.max(...ids.map((i) => nombres?.[i]).filter(saisi));

// Points d'une ligne pour un participant. valeurs : { idLigne: { idParticipant: nombre } } ; ids : toute la tablée
// (une majorité compare les joueurs entre eux) ; lignes : toutes les lignes de la fiche, dans l'ordre (une retenue
// porte sur celles qui la précèdent). Rend undefined si rien n'est saisi pour ce participant.
export function pointsLigne(ligne, valeurs, id, ids, lignes = []) {
  const v = valeurs?.[ligne.id]?.[id];
  if (!saisi(v)) return undefined;
  const c = ligne.calcul;
  if (!c) return signe(ligne, v);
  let pts;
  switch (c.type) {
    case 'fois':
      pts = Math.round(v * c.valeur * 100) / 100; // au centième : pas de 0,30000000000000004
      pts += prime(c, valeurs[ligne.id], v, ids, pts);
      if (c.tete && !enTete(valeurs[ligne.id], v, ids)) pts = 0;
      break;
    case 'par': pts = (c.arrondi === 'haut' ? Math.ceil : Math.floor)(v / c.taille) * (c.valeur ?? 1); break;
    case 'bareme': {
      const points = c.selon?.[ids.length] ?? c.points;
      const der = points.length - 1;
      pts = points[Math.max(0, Math.min(v, der))] + (saisi(c.audela) && v > der ? (v - der) * c.audela : 0);
      break;
    }
    case 'case': pts = v ? c.valeur : 0; break;
    case 'majorite': pts = majorite(c, valeurs[ligne.id], v, id, ids); break;
    case 'ecart': pts = ecart(c, valeurs[ligne.id], v, ids); break;
    case 'rang': pts = rang(c, valeurs[ligne.id], v, ids); break;
    case 'facteur': return 0;
    case 'produit': {
      const f = facteur(c, valeurs?.[c.par]?.[id]);
      if (saisi(c.sans) && !f) { pts = v ? v * c.sans : 0; break; }
      if (f === undefined) return undefined;
      pts = c.arrondi === 'bas' ? Math.floor(v * f) : v * f;
      break;
    }
    case 'bas': {
      const autres = c.avec.map((a) => valeurs?.[a]?.[id]);
      if (!autres.every(saisi)) return undefined;
      pts = c.joker ? releve(autres, v) : Math.min(v, ...autres);
      break;
    }
    case 'haut': pts = Math.max(v, ...c.avec.map((a) => valeurs?.[a]?.[id]).filter(saisi)); break;
    case 'majoritaire': {
      pts = majoritaire(c, valeurs[ligne.id], v, id, ids, valeurs?.[c.par]?.[id]);
      if (pts === undefined) return undefined;
      break;
    }
    case 'retenue': return retenue(c, v, ligne, valeurs, id, ids, lignes);
    default: pts = v;
  }
  return signe(ligne, borner(pts, c));
}

// Points de chaque ligne pour chaque participant : { idLigne: { idParticipant: points } } (absent si rien saisi).
export function pointsParLigne(lignes, valeurs, ids) {
  return Object.fromEntries((lignes ?? []).map((l) => [l.id, Object.fromEntries(ids
    .map((id) => [id, pointsLigne(l, valeurs, id, ids, lignes)])
    .filter(([, p]) => p !== undefined))]));
}

export function controleCalcul(c) {
  if (!RECETTES.includes(c?.type)) return [`recette inconnue : ${c?.type}`];
  const soucis = [];
  if ((c.type === 'fois' || c.type === 'case') && !saisi(c.valeur)) soucis.push(`recette « ${c.type} » sans valeur`);
  if (c.prime !== undefined) {
    if (c.type !== 'fois') soucis.push('prime hors d’une recette « fois »');
    else if (!(Array.isArray(c.prime) && c.prime.length === 2 && (c.prime[0] === 'double' || saisi(c.prime[0])) && saisi(c.prime[1]))) soucis.push('recette « fois » : prime illisible');
  }
  if (c.sans !== undefined && !(c.type === 'produit' && saisi(c.sans))) soucis.push(`recette « ${c.type} » : repli illisible`);
  if (c.type === 'par' && !(saisi(c.taille) && c.taille > 0)) soucis.push('recette « par » sans taille');
  if (['bareme', 'majorite', 'rang'].includes(c.type) && !(Array.isArray(c.points) && c.points.length && c.points.every(saisi))) soucis.push(`recette « ${c.type} » sans points`);
  if (c.type === 'majorite' && c.egalite !== undefined && !EGALITES.includes(c.egalite)) soucis.push(`égalité inconnue : ${c.egalite}`);
  if (c.type === 'ecart' && !(Array.isArray(c.points) ? c.points.length && c.points.every(saisi) : saisi(c.valeur))) soucis.push('recette « ecart » sans points ni valeur');
  if (c.type === 'produit' && !c.par) soucis.push('recette « produit » sans ligne facteur');
  if (c.type === 'majoritaire' && !c.par) soucis.push('recette « majoritaire » sans ligne facteur');
  if (['bas', 'haut'].includes(c.type) && !(Array.isArray(c.avec) && c.avec.length)) soucis.push(`recette « ${c.type} » sans lignes à comparer`);
  if (c.type === 'retenue' && !(saisi(c.parts) && c.parts > 0)) soucis.push('recette « retenue » sans parts');
  for (const [n, primes] of Object.entries(c.selon ?? {})) {
    if (!(Array.isArray(primes) && primes.length && primes.every(saisi))) soucis.push(`recette « ${c.type} » : primes à ${n} joueurs manquantes`);
  }
  if (c.exaequo !== undefined && !(c.type === 'majorite' && Array.isArray(c.exaequo) && c.exaequo.every(saisi))) soucis.push(`recette « ${c.type} » : primes des ex æquo illisibles`);
  for (const reglage of ['dernier', 'unite', 'zero']) {
    if (c[reglage] === undefined) continue;
    if (c.type !== 'majorite') soucis.push(`recette « ${c.type} » : ${reglage} hors d’une majorité`);
    else if (reglage === 'zero' ? c.zero !== true : !saisi(c[reglage])) soucis.push(`recette « majorite » : ${reglage} illisible`);
  }
  if (c.joker && c.type !== 'bas') soucis.push('joker hors d’une recette « bas »');
  if (c.type === 'majorite' && c.ordre !== undefined && !['haut', 'bas'].includes(c.ordre)) soucis.push(`ordre inconnu : ${c.ordre}`);
  if (c.tete !== undefined && !(c.type === 'fois' && c.tete === true)) soucis.push('« tete » hors d’une recette « fois »');
  if (c.decale !== undefined && !(c.type === 'rang' && c.decale === true)) soucis.push('« decale » hors d’une recette « rang »');
  if (c.arrondi !== undefined && c.arrondi !== 'haut' && !(c.type === 'produit' && c.arrondi === 'bas')) soucis.push(`arrondi inconnu : ${c.arrondi}`);
  return soucis;
}

const virgule = (n) => String(n).replace('.', ',');

// Indice court, écrit à côté du nom de la ligne : ce qu'on saisit et ce que l'app en fait.
export function indiceCalcul(c) {
  if (!c) return '';
  switch (c.type) {
    case 'fois':
      if (c.tete) return 'si en tête';
      if (c.prime?.[0] === 'double') return '1er doublé';
      if (c.prime) return c.valeur === 1 ? '+ prime' : `×${virgule(c.valeur)} + prime`;
      return `×${virgule(c.valeur)}`;
    case 'par': { const v = c.valeur ?? 1; return `${virgule(v)} pt${v > 1 ? 's' : ''} par ${c.taille}`; }
    case 'bareme': return 'barème';
    case 'case': return '1 = oui';
    case 'majoritaire': return 'majorité';
    case 'majorite': return c.ordre === 'bas' ? 'minorité' : 'majorité';
    case 'ecart': return 'écart';
    case 'rang': return 'selon le rang';
    case 'facteur': return c.indice ?? 'facteur';
    case 'produit': return c.indice ?? '× facteur';
    case 'bas': return c.joker ? 'joker' : 'le plus bas';
    case 'haut': return 'le plus haut';
    case 'retenue': return `−${virgule(Math.round(1000 / c.parts) / 10)} %`;
    default: return '';
  }
}
