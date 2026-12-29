// Fleet : The Dice Game : logique de la feuille et du score. Fonctions pures, testées dans
// tests/fleet-the-dice-game.test.js ; l'écran est js/ecrans/fleet-the-dice-game.js.
//
// Règle lue le 29 décembre 2026 dans le livret de l'éditeur (Eagle-Gryphon Games, PDF anglais, pages 4 à 9). La feuille
// est relue sur la photo du bloc de la deuxième édition publiée par l'éditeur (fiche « Score Pad (2nd Edition) »,
// agrandie) : colonnes des flottes, port, quai, marché, piste des pièces. Points des bateaux et des licences de
// niveau 3 : lus sur l'adaptation officielle pour iPad (écran « Fishing Fleet ») et, pour les crevettes, le cabillaud
// et le crabe royal, sur la photo du bloc.
// La feuille entière est dans l'app, comme à Three Sisters : chaque joueur remplit la sienne.
// - Dix manches de quatre phases : bateaux (on coche d'après un dé), revenus, pêche (aux manches paires), ville.
// - Flottes : cinq espèces, une colonne de douze cases par espèce. Un rond L active une licence, un rond B lance un
//   bateau, un rond « L ou B » l'un ou l'autre : trois licences et trois bateaux au plus. La licence monte d'un niveau
//   à chaque fois (les niveaux ne se cumulent pas) ; la deuxième licence d'une espèce donne 2 pièces aussitôt.
//   Crevettes : le dé vaut l'espèce qu'on veut, puis une étoile en plus, puis deux cases et une étoile (rien à
//   compter). Cabillaud : 1, 2 ou 3 pièces à chaque bateau lancé, au port aussi. Homard : revenus en plus selon les
//   bateaux lancés. Espadon : après la pêche, 1 étoile, puis 1 étoile et 1 pièce, puis 2 étoiles. Huîtres : chaque
//   bateau prend 2 poissons, ou 1 poisson et 1 pièce ; 6, 8 puis 10 poissons par bateau.
// - Pêche : chaque bateau lancé prend 1 poisson s'il a de la place (4 poissons par bateau).
// - Port : crabe royal (une licence à 5 points avec un bonus de fin à choisir, un seul joueur par bonus, puis trois
//   bateaux), club du capitaine (trois pêches pour soi seul, sans la prime de l'espadon), deux navires de recherche,
//   la barge (au début de chaque pêche, 1 poisson par bateau plein), deux canoës inuits.
// - Quai : huit bâtiments qui servent une fois finis et valent des points.
// - Pièces : une étoile toutes les trois cases ; une étoile fait cocher la case suivante de n'importe quelle piste
//   (ni pièce, ni poisson, ni hexagone du buffet).
// - Fin : poissons + bateaux + licences + bâtiments + bonus du crabe royal (10 au plus). Égalité : le plus de poissons.
// L'app ne connaît ni les dés ni le tour de chacun : elle coche, donne ce que chaque case rapporte, paie les revenus,
// fait la pêche de tous, note les étoiles à jouer dans un carnet et compte. Le solo contre la capitaine Ruth (qui
// barre des cases) n'est pas dans l'app.
//
// Détail enregistré : { manche: 2, phase: 1, feuilles: { p1: { flottes: { crevette: { cases: 5, choix: ['L'],
//   poissons: [2, 0, 0] } }, port: { crabe: 7, club: 2 }, bonus: 'poissons', crabes: [1, 0, 0], inuits: [0, 0],
//   barge: 3 (poissons), quai: { casino: 2 }, hexagones: ['homard'], chantier: 1 (étoiles prises), pieces: 14,
//   huitres: 'poissons' ou 'piece', carnet: ['etoile'] } } }. « cases » : le nombre de cases cochées ; « choix » :
//   ce qu'on a pris aux ronds « L ou B », dans l'ordre.
import { classer } from '../socle/classement.js';

// --- La feuille ---

// Les cinq espèces, de gauche à droite : points d'un bateau lancé, points de la licence de niveau 3.
export const ESPECES = [
  { id: 'crevette', nom: 'Crevettes', bateau: 2, licence: 5 },
  { id: 'cabillaud', nom: 'Cabillaud', bateau: 1, licence: 6 },
  { id: 'homard', nom: 'Homard', bateau: 1, licence: 7 },
  { id: 'espadon', nom: 'Espadon', bateau: 2, licence: 4 },
  { id: 'huitre', nom: 'Huîtres', bateau: 1, licence: 3 },
];
// La colonne d'une espèce, de haut en bas : case carrée, rond L (licence), rond B (bateau), rond ? (L ou B).
export const COLONNE = ['', 'L', 'B', '', '?', '', 'B', '', '?', '', '', '?'];
export const LICENCES_MAX = 3;
export const BATEAUX_MAX = 3;
export const CAPACITE = 4;
export const CAPACITE_HUITRES = [6, 6, 8, 10]; // selon le niveau de la licence
export const PIECES_DEUXIEME_LICENCE = 2;
// Revenus de la licence de homard, par niveau : [bateaux lancés, pièces].
export const HOMARD = [[], [[2, 1], [8, 2]], [[2, 1], [5, 2]], [[2, 1], [5, 2], [10, 3]]];
export const REVENU_MAX = 10;

// Le port : P est une pêche pour soi seul.
export const PORT = [
  { id: 'crabe', nom: 'Crabe royal', cases: ['', '', '', '', 'L', '', 'B', '', 'B', '', 'B'] },
  { id: 'club', nom: 'Club du capitaine', cases: ['', 'P', '', '', 'P', '', '', 'P'] },
  { id: 'recherche', nom: 'Navire de recherche', cases: ['B', 'B'] },
  { id: 'barge', nom: 'Barge', cases: ['', '', 'B'] },
  { id: 'inuit', nom: 'Canoës inuits', cases: ['B', '', 'B'] },
];
export const POINTS_CRABE = { licence: 5, bateau: 3 };
export const POINTS_RECHERCHE = 1;
export const CAPACITE_BARGE = 10;
export const BONUS_CRABE = [
  { id: 'batiments', nom: '2 points par bâtiment fini' },
  { id: 'poissons', nom: '1 point par 6 poissons' },
  { id: 'licences', nom: '1 point par licence' },
  { id: 'pieces', nom: '1 point par 10 pièces' },
];
export const BONUS_MAX = 10;

// Le quai : nombre de cases, points une fois fini (« parCase » : points de chaque case cochée).
export const QUAI = [
  { id: 'casino', nom: 'Casino', cases: 2, points: 2 },
  { id: 'banque', nom: 'Banque d’Ama', cases: 3, parCase: 2 },
  { id: 'buffet', nom: 'Buffet de la mer', cases: 1 },
  { id: 'chantier', nom: 'Chantier de récupération', cases: 2, points: 2 },
  { id: 'pub', nom: 'Pub du pêcheur', cases: 4, points: 10 },
  { id: 'appats', nom: 'Magasin d’appâts', cases: 2, points: 2 },
  { id: 'fumoir', nom: 'Fumoir', cases: 2, points: 3 },
  { id: 'conserverie', nom: 'Conserverie', cases: 1, points: 1 },
];
export const POINTS_BUFFET = [0, 1, 3, 6, 10, 15];
export const ETOILES_CHANTIER = 3;
export const PIECES_APPATS = 2;
export const PRIME_FUMOIR = 2;

// Le marché : pièces gagnées selon les poissons pêchés.
export const MARCHE = [{ seuil: 0, pieces: 2 }, { seuil: 5, pieces: 3 }, { seuil: 12, pieces: 4 }, { seuil: 20, pieces: 5 }, { seuil: 30, pieces: 6 }, { seuil: 40, pieces: 7 }];
export const palierDuMarche = (poissons) => MARCHE.findLast((p) => poissons >= p.seuil);
export const PIECES_MAX = 120;
export const PAS_ETOILE = 3; // une étoile toutes les trois pièces

export const MANCHES = 10;
export const PHASES = ['bateaux', 'revenus', 'peche', 'ville'];

const navire = (id) => PORT.find((x) => x.id === id) ?? null;
const batiment = (id) => QUAI.find((x) => x.id === id) ?? null;
const espece = (id) => ESPECES.find((x) => x.id === id) ?? null;

// --- La feuille d'un joueur ---

const idsDe = (partie) => partie.participants.map((p) => p.id);
const entier = (x, max, min = 0) => (Number.isInteger(x) ? Math.max(min, Math.min(max, x)) : min);
const mancheDe = (detail) => entier(detail?.manche, MANCHES, 1);
const phaseDe = (detail) => entier(detail?.phase, PHASES.length - 1);

// Ce qu'on peut prendre au rond « L ou B » de rang i : pas plus de trois licences ni de trois bateaux, en gardant une
// place au rond B qui vient encore plus bas.
function permis(i, licences, bateaux) {
  const aVenir = COLONNE.slice(i + 1).filter((c) => c === 'B').length;
  return [licences < LICENCES_MAX ? 'L' : null, bateaux + aVenir < BATEAUX_MAX ? 'B' : null].filter(Boolean);
}
// Lit une colonne : licences et bateaux après « cases » cases, les choix redressés s'ils étaient impossibles.
function lire(cases, voulus) {
  let licences = 0;
  let bateaux = 0;
  const choix = [];
  for (let i = 0; i < cases; i++) {
    let c = COLONNE[i];
    if (c === '?') {
      const possibles = permis(i, licences, bateaux);
      const voulu = voulus[choix.length];
      c = possibles.includes(voulu) ? voulu : possibles[0];
      choix.push(c);
    }
    if (c === 'L') licences += 1;
    if (c === 'B') bateaux += 1;
  }
  return { licences, bateaux, choix };
}
// Nombre de ronds d'une lettre parmi les cases cochées d'un navire du port.
const ronds = (id, niveau, lettre) => navire(id).cases.slice(0, niveau).filter((c) => c === lettre).length;
const capaciteDe = (idEspece, licences) => (idEspece === 'huitre' ? CAPACITE_HUITRES[licences] : CAPACITE);
const fini = (f, idBatiment) => f.quai[idBatiment] === batiment(idBatiment).cases;

// Feuille remise en forme : chaque piste ramenée dans ses bornes. C'est toujours une copie.
function feuilleDe(detail, idJoueur) {
  const s = detail?.feuilles?.[idJoueur] ?? {};
  const flottes = Object.fromEntries(ESPECES.map((x) => {
    const brut = s.flottes?.[x.id] ?? {};
    const cases = entier(brut.cases, COLONNE.length);
    const { licences, bateaux, choix } = lire(cases, Array.isArray(brut.choix) ? brut.choix : []);
    const poissons = [0, 1, 2].map((k) => (k < bateaux ? entier(brut.poissons?.[k], capaciteDe(x.id, licences)) : 0));
    return [x.id, { cases, choix, poissons }];
  }));
  const port = Object.fromEntries(PORT.map((x) => [x.id, entier(s.port?.[x.id], x.cases.length)]));
  const quai = Object.fromEntries(QUAI.map((x) => [x.id, entier(s.quai?.[x.id], x.cases)]));
  const lances = (id, n) => Array.from({ length: n }, (_, k) => (k < ronds(id, port[id], 'B') ? entier(s[id === 'crabe' ? 'crabes' : 'inuits']?.[k], CAPACITE) : 0));
  const hexagones = quai.buffet === 1 && Array.isArray(s.hexagones) ? ESPECES.map((x) => x.id).filter((id) => s.hexagones.includes(id)) : [];
  return {
    flottes, port, quai,
    bonus: ronds('crabe', port.crabe, 'L') && BONUS_CRABE.some((b) => b.id === s.bonus) ? s.bonus : null,
    crabes: lances('crabe', 3),
    inuits: lances('inuit', 2),
    barge: ronds('barge', port.barge, 'B') ? entier(s.barge, CAPACITE_BARGE) : 0,
    hexagones,
    chantier: quai.chantier === batiment('chantier').cases ? entier(s.chantier, ETOILES_CHANTIER) : 0,
    pieces: entier(s.pieces, PIECES_MAX),
    huitres: s.huitres === 'piece' ? 'piece' : 'poissons',
    carnet: Array.isArray(s.carnet) ? s.carnet.filter((a) => a === 'etoile') : [],
  };
}
const avec = (detail, idJoueur, f) => ({ ...detail, manche: mancheDe(detail), phase: phaseDe(detail), feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });

// Ce que la feuille donne à lire : licences et bateaux par espèce (et « crabe »), bateaux lancés, bateaux pleins,
// poissons, revenus de la manche, pièces du marché.
function etatDe(f) {
  const licences = {};
  const bateaux = {};
  let pleins = 0;
  let poissons = 0;
  for (const x of ESPECES) {
    const col = f.flottes[x.id];
    const lu = lire(col.cases, col.choix);
    licences[x.id] = lu.licences;
    bateaux[x.id] = lu.bateaux;
    const capacite = capaciteDe(x.id, lu.licences);
    for (let k = 0; k < lu.bateaux; k++) { poissons += col.poissons[k]; if (col.poissons[k] >= capacite) pleins += 1; }
  }
  licences.crabe = ronds('crabe', f.port.crabe, 'L');
  bateaux.crabe = ronds('crabe', f.port.crabe, 'B');
  const canoes = ronds('inuit', f.port.inuit, 'B');
  const recherche = ronds('recherche', f.port.recherche, 'B');
  const barge = ronds('barge', f.port.barge, 'B');
  for (const n of [...f.crabes.slice(0, bateaux.crabe), ...f.inuits.slice(0, canoes)]) { poissons += n; if (n >= CAPACITE) pleins += 1; }
  poissons += f.barge;
  if (barge && f.barge >= CAPACITE_BARGE) pleins += 1;
  const lances = ESPECES.reduce((s, x) => s + bateaux[x.id], 0) + bateaux.crabe + canoes + recherche + barge;
  const homard = HOMARD[licences.homard].reduce((pieces, [seuil, n]) => (lances >= seuil ? n : pieces), 0);
  return {
    licences, bateaux, canoes, recherche, barge: Boolean(barge), lances, pleins, poissons,
    capaciteHuitres: CAPACITE_HUITRES[licences.huitre],
    revenu: Math.min(REVENU_MAX, 1 + homard + (fini(f, 'conserverie') ? pleins : 0)),
    marche: palierDuMarche(poissons).pieces + (fini(f, 'fumoir') ? PRIME_FUMOIR : 0),
  };
}

// Les gestes qui changent une feuille (ils la modifient sur place : la feuille est une copie).
function gagner(f, n) {
  const avant = f.pieces;
  f.pieces = Math.min(PIECES_MAX, avant + n);
  for (let k = Math.floor(avant / PAS_ETOILE); k < Math.floor(f.pieces / PAS_ETOILE); k++) f.carnet.push('etoile');
}
// Un bateau lancé, dans une flotte ou au port : la licence de cabillaud paie.
function lancer(f) {
  const niveau = lire(f.flottes.cabillaud.cases, f.flottes.cabillaud.choix).licences;
  if (niveau) gagner(f, niveau);
}
// Une pêche : la barge d'abord (1 poisson par bateau plein), puis chaque bateau lancé qui a de la place. La pêche de
// la manche finit par la prime de l'espadon ; une pêche du club du capitaine (« personnelle ») ne la donne pas.
function pecher(f, personnelle = false) {
  const e = etatDe(f);
  if (e.barge) f.barge = Math.min(CAPACITE_BARGE, f.barge + e.pleins);
  let pieces = 0;
  for (const x of ESPECES) {
    const col = f.flottes[x.id];
    const capacite = capaciteDe(x.id, e.licences[x.id]);
    for (let k = 0; k < e.bateaux[x.id]; k++) {
      if (col.poissons[k] >= capacite) continue;
      if (x.id !== 'huitre') col.poissons[k] += 1;
      else if (f.huitres === 'piece') { col.poissons[k] += 1; pieces += 1; } else col.poissons[k] = Math.min(capacite, col.poissons[k] + 2);
    }
  }
  for (let k = 0; k < e.bateaux.crabe; k++) if (f.crabes[k] < CAPACITE) f.crabes[k] += 1;
  for (let k = 0; k < e.canoes; k++) if (f.inuits[k] < CAPACITE) f.inuits[k] += 1;
  if (!personnelle) {
    const espadon = e.licences.espadon;
    if (espadon >= 1) f.carnet.push('etoile');
    if (espadon === 2) pieces += 1;
    if (espadon === 3) f.carnet.push('etoile');
  }
  if (pieces) gagner(f, pieces);
}
// Raye une étoile du carnet : une case cochée est une étoile jouée, s'il y en avait une.
function jouer(f) {
  const k = f.carnet.indexOf('etoile');
  if (k >= 0) f.carnet.splice(k, 1);
}
// Les bonus du crabe royal que les autres joueurs n'ont pas pris.
function bonusLibresDe(detail, idJoueur) {
  const pris = Object.keys(detail?.feuilles ?? {}).filter((id) => id !== idJoueur).map((id) => feuilleDe(detail, id).bonus);
  return BONUS_CRABE.map((b) => b.id).filter((id) => !pris.includes(id));
}

export const fleetDes = {
  id: 'fleet-the-dice-game',
  nom: 'Fleet : The Dice Game',
  joueurs: [2, 4],

  depart: () => ({ manche: 1, phase: 0, feuilles: {} }),
  feuille: feuilleDe,
  etat(detail, idJoueur) { return etatDe(feuilleDe(detail, idJoueur)); },
  batimentFini(detail, idJoueur, idBatiment) { return Boolean(batiment(idBatiment)) && fini(feuilleDe(detail, idJoueur), idBatiment); },

  // --- Les manches et leurs phases ---
  manche: mancheDe,
  phase: phaseDe,
  // La phase qui suit : { manche, phase }, ou null après la ville de la dernière manche.
  prochaine(detail) {
    const m = mancheDe(detail);
    const p = phaseDe(detail);
    if (p === 3) return m < MANCHES ? { manche: m + 1, phase: 0 } : null;
    return { manche: m, phase: p === 1 && m % 2 === 1 ? 3 : p + 1 };
  },
  // Passe à la phase suivante. Entrer dans les revenus paie tous les joueurs ; entrer dans la pêche fait pêcher tous
  // les bateaux lancés. Rend null quand la partie est finie.
  avancer(detail, ids) {
    const suite = this.prochaine(detail);
    if (!suite) return null;
    let d = { ...detail, feuilles: { ...(detail?.feuilles ?? {}) } };
    if (PHASES[suite.phase] === 'revenus' || PHASES[suite.phase] === 'peche') {
      for (const id of ids) {
        const f = feuilleDe(d, id);
        if (PHASES[suite.phase] === 'revenus') gagner(f, etatDe(f).revenu); else pecher(f);
        d = avec(d, id, f);
      }
    }
    return { ...d, manche: suite.manche, phase: suite.phase };
  },
  // La partie peut finir : on joue la ville de la dixième manche.
  fin(partie) { return mancheDe(partie.detail) >= MANCHES && phaseDe(partie.detail) === PHASES.length - 1 ? 'manches' : null; },
  blocage: () => null,

  // --- Les pistes : flottes, port, quai ---
  // La case qui vient sur une piste : '', 'L', 'B', '?', 'P' ; null si la piste est pleine ou n'existe pas.
  suivante(detail, idJoueur, section, idPiste) {
    const f = feuilleDe(detail, idJoueur);
    if (section === 'flottes') return espece(idPiste) ? COLONNE[f.flottes[idPiste].cases] ?? null : null;
    if (section === 'port') return navire(idPiste)?.cases[f.port[idPiste]] ?? null;
    if (section === 'quai') return batiment(idPiste) && !fini(f, idPiste) ? '' : null;
    return null;
  },
  // Ce qu'on peut prendre au rond « L ou B » qui vient ([] si la case suivante n'en est pas un).
  choixPossibles(detail, idJoueur, idEspece) {
    if (!espece(idEspece)) return [];
    const col = feuilleDe(detail, idJoueur).flottes[idEspece];
    if (COLONNE[col.cases] !== '?') return [];
    const lu = lire(col.cases, col.choix);
    return permis(col.cases, lu.licences, lu.bateaux);
  },
  bonusLibres: bonusLibresDe,
  // Pourquoi on ne peut pas cocher la case suivante : 'piste' (elle n'existe pas), 'pleine', 'choix' (le rond attend
  // qu'on dise L ou B), 'bonus' (la licence du crabe royal attend un bonus libre) ; null si on peut.
  motif(detail, idJoueur, section, idPiste, option = null) {
    const c = this.suivante(detail, idJoueur, section, idPiste);
    if (c === null) return (section === 'flottes' ? espece(idPiste) : section === 'port' ? navire(idPiste) : section === 'quai' ? batiment(idPiste) : null) ? 'pleine' : 'piste';
    if (section === 'flottes' && c === '?') {
      const possibles = this.choixPossibles(detail, idJoueur, idPiste);
      if (possibles.length > 1 && !possibles.includes(option)) return 'choix';
    }
    if (section === 'port' && c === 'L' && !bonusLibresDe(detail, idJoueur).includes(option)) return 'bonus';
    return null;
  },
  // Coche la case suivante d'une piste et donne ce qu'elle rapporte. « option » : 'L' ou 'B' à un rond « L ou B »,
  // le bonus choisi à la licence du crabe royal. Une étoile du carnet est rayée : c'est elle qu'on vient de jouer.
  cocher(detail, idJoueur, section, idPiste, option = null) {
    if (this.motif(detail, idJoueur, section, idPiste, option) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    jouer(f);
    if (section === 'flottes') {
      const col = f.flottes[idPiste];
      const avant = lire(col.cases, col.choix);
      let c = COLONNE[col.cases];
      if (c === '?') {
        const possibles = permis(col.cases, avant.licences, avant.bateaux);
        c = possibles.length === 1 ? possibles[0] : option;
        col.choix.push(c);
      }
      col.cases += 1;
      if (c === 'L' && avant.licences === 1) gagner(f, PIECES_DEUXIEME_LICENCE);
      if (c === 'B') lancer(f);
    } else if (section === 'port') {
      const c = navire(idPiste).cases[f.port[idPiste]];
      f.port[idPiste] += 1;
      if (c === 'L') f.bonus = option;
      if (c === 'B') lancer(f);
      if (c === 'P') pecher(f, true);
    } else {
      f.quai[idPiste] += 1;
    }
    return avec(detail, idJoueur, f);
  },
  // Remplit un hexagone du buffet de la mer (avec un dé de cette espèce : une étoile n'y suffit pas).
  hexagone(detail, idJoueur, idEspece) {
    const f = feuilleDe(detail, idJoueur);
    if (!espece(idEspece) || !fini(f, 'buffet') || f.hexagones.includes(idEspece)) return null;
    f.hexagones = ESPECES.map((x) => x.id).filter((id) => id === idEspece || f.hexagones.includes(id));
    return avec(detail, idJoueur, f);
  },
  // Le chantier de récupération fini : un dé pris comme une étoile, trois fois dans la partie.
  etoileChantier(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (!fini(f, 'chantier') || f.chantier >= ETOILES_CHANTIER) return null;
    f.chantier += 1;
    f.carnet.push('etoile');
    return avec(detail, idJoueur, f);
  },

  // --- Les pièces ---
  // Ajoute des pièces (ou en retire, pour une correction : une étoile gagnée n'est pas reprise).
  pieces(detail, idJoueur, n) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(n) || n === 0 || f.pieces + n < 0 || (n > 0 && f.pieces >= PIECES_MAX)) return null;
    if (n > 0) gagner(f, n); else f.pieces += n;
    return avec(detail, idJoueur, f);
  },
  // Un dé pris comme une pièce : 2 pièces avec le magasin d'appâts fini.
  deEnPiece(detail, idJoueur) { return this.pieces(detail, idJoueur, fini(feuilleDe(detail, idJoueur), 'appats') ? PIECES_APPATS : 1); },
  // Le dé Marché : les pièces de la ligne atteinte, 2 de plus avec le fumoir fini.
  marche(detail, idJoueur) { return this.pieces(detail, idJoueur, etatDe(feuilleDe(detail, idJoueur)).marche); },
  // Ce que prennent les bateaux d'huîtres à la pêche : 'poissons' (2 poissons) ou 'piece' (1 poisson et 1 pièce).
  preferer(detail, idJoueur, choix) {
    const f = feuilleDe(detail, idJoueur);
    if (!['poissons', 'piece'].includes(choix) || f.huitres === choix) return null;
    f.huitres = choix;
    return avec(detail, idJoueur, f);
  },
  // Raye à la main une étoile du carnet (celle qu'on ne jouera pas).
  rayer(detail, idJoueur, k) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(k) || k < 0 || k >= f.carnet.length) return null;
    f.carnet.splice(k, 1);
    return avec(detail, idJoueur, f);
  },

  // Ce qu'un coup a rapporté : { pieces, poissons, etoiles }.
  effets(avant, apres, idJoueur) {
    const a = feuilleDe(avant, idJoueur);
    const b = feuilleDe(apres, idJoueur);
    const parPieces = Math.max(0, Math.floor(b.pieces / PAS_ETOILE) - Math.floor(a.pieces / PAS_ETOILE));
    return { pieces: b.pieces - a.pieces, poissons: etatDe(b).poissons - etatDe(a).poissons, etoiles: Math.max(parPieces, b.carnet.length - a.carnet.length) };
  },

  // --- Le décompte ---
  // { poissons, bateaux, licences, batiments, bonus, total, nbBatiments, nbLicences, points: { quai: { id: points } } }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const e = etatDe(f);
    const quai = Object.fromEntries(QUAI.map((x) => [x.id, x.parCase ? x.parCase * f.quai[x.id] : !fini(f, x.id) ? 0 : x.id === 'buffet' ? POINTS_BUFFET[f.hexagones.length] : x.points]));
    const nbBatiments = QUAI.filter((x) => fini(f, x.id)).length;
    const nbLicences = ESPECES.reduce((s, x) => s + e.licences[x.id], 0) + e.licences.crabe;
    const brut = { batiments: 2 * nbBatiments, poissons: Math.floor(e.poissons / 6), licences: nbLicences, pieces: Math.floor(f.pieces / 10) };
    const d = {
      poissons: e.poissons,
      bateaux: ESPECES.reduce((s, x) => s + x.bateau * e.bateaux[x.id], 0) + POINTS_CRABE.bateau * e.bateaux.crabe + POINTS_RECHERCHE * e.recherche,
      licences: POINTS_CRABE.licence * e.licences.crabe + ESPECES.reduce((s, x) => s + (e.licences[x.id] === LICENCES_MAX ? x.licence : 0), 0),
      batiments: Object.values(quai).reduce((s, n) => s + n, 0),
      bonus: f.bonus ? Math.min(BONUS_MAX, brut[f.bonus]) : 0,
      nbBatiments, nbLicences, points: { quai },
    };
    d.total = d.poissons + d.bateaux + d.licences + d.batiments + d.bonus;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  resultat(partie) {
    const scores = this.totaux(partie);
    const poissons = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.decompte(partie.detail, idJoueur).poissons]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', poissons);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur remplit sa propre feuille : le téléphone passe de main en main. Dix manches de quatre phases : bateaux, revenus, pêche (aux manches paires seulement), ville. Le bouton de la manche fait passer à la phase suivante : l’app paie alors les revenus de tous, ou fait pêcher tous les bateaux.',
    'Une piste se coche case après case, de haut en bas. Dans une flotte, un rond L active une licence, un rond B lance un bateau, un rond « L ou B » l’un des deux : trois licences et trois bateaux au plus par espèce. Pour le bonus de départ, coche les trois premières cases de l’espèce tirée au dé.',
    'L’app ajoute seule les pièces gagnées : 2 à la deuxième licence d’une espèce, celles du cabillaud à chaque bateau lancé, celle de l’espadon et des huîtres à la pêche. Une étoile toutes les trois pièces : elle fait cocher la case suivante de la piste qu’on veut. Les étoiles à jouer sont notées au carnet et s’effacent quand on coche une case.',
    'À la pêche, chaque bateau lancé prend 1 poisson (4 par bateau) ; un bateau d’huîtres en prend 2, ou 1 et une pièce, jusqu’à 6, 8 ou 10 selon sa licence. La barge prend 1 poisson par bateau plein. Un rond du club du capitaine est une pêche pour soi seul.',
    'Fin : 1 point par poisson ; bateaux lancés : crevettes et espadon 2, cabillaud, homard et huîtres 1, crabe royal 3, navire de recherche 1 ; licences de niveau 3 : crevettes 5, cabillaud 6, homard 7, espadon 4, huîtres 3 ; licence du crabe royal 5.',
    'Bâtiments finis : casino, chantier et appâts 2, fumoir 3, conserverie 1, pub 10 ; banque 2 par case ; buffet 1, 3, 6, 10 ou 15 points pour 1 à 5 hexagones. Le bonus du crabe royal est plafonné à 10.',
    'Le plus grand total gagne. Égalité : le plus de poissons, sinon victoire partagée. Le solo contre la capitaine Ruth n’est pas dans l’app.',
  ],
};
