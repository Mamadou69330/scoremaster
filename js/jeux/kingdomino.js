// Kingdomino et Kingdomino Origins : logique de score. Fonctions pures, testées dans tests/lot-d.test.js et
// tests/etape-12.test.js ; l'écran, commun aux deux boîtes, est js/ecrans/kingdomino.js.
//
// Règle de Kingdomino (vérifiée, voir le journal de bord) : 2 à 4 joueurs, un royaume de 5 × 5 cases, château compris.
// Un domaine est un groupe de cases du même terrain qui se touchent par un côté ; il vaut ses cases multipliées par
// ses couronnes (rien sans couronne). Six terrains : champs, forêts, lacs, prairies, marais, mines.
// Règles additionnelles, activées au lancement (décision de Yanis, 11 décembre 2026) : Harmonie (+5 si le royaume est
// complet), Empire du milieu (+10 si le château est au centre), Grand Duel (à 2 joueurs, royaume de 7 × 7).
// Égalité : le plus grand domaine, puis le plus de couronnes, sinon victoire partagée.
// On dessine le royaume case par case (décision de Yanis) ; l'app trouve les domaines.
//
// Kingdomino Origins (étape 12 ; règle lue : https://rulespal.com/kingdomino-origins/rulebook) : 2 à 4 joueurs, même
// territoire de 5 × 5, une hutte à la place du château, des feux à la place des couronnes. Cinq terrains (prairie, lac,
// jungle, carrière, désert) et le volcan, qui ne forme pas de région et ne porte pas de feu. Trois modes :
// - Découverte : les régions seules (cases × feux).
// - Totem : en plus, 1 point par ressource en bois restée sur ses dominos, et les totems que l'on tient à la fin
//   (mammouth 3, poisson 4, champignon 5, silex 6). Un totem n'a qu'un porteur : on le touche chez celui qui le tient.
// - Tribu : ni ressources ni totems ; les hommes des cavernes posés sur le territoire comptent ce qui se trouve sur
//   leurs 8 cases voisines : chasseur 3 par mammouth, enfant pêcheur 3 par poisson, cueilleuse 4 par champignon,
//   sculpteur 5 par silex, peintre 2 par ressource, dame du feu 1 par feu, chamane 2 par homme des cavernes. Seules les
//   ressources en bois comptent, une par case, de la sorte de son terrain. Les guerriers (forces 1, 2 et 3) forment des
//   groupes par les côtés : un groupe vaut son nombre de guerriers multiplié par la somme de leurs forces.
// Au choix, dans tous les modes : Empire du feu (+10, hutte au centre), Homo habilis (+5, territoire complet sans
// domino écarté), Néolithique (à 2 joueurs, territoire de 7 × 7). Égalité : la plus grande région, puis le plus de feux.
//
// Détail enregistré : { harmonie, milieu (booléens), taille: 5 | 7, royaumes: { p1: ['B0', 'F1', 'C', null, …] } }.
// Une case : null (vide), 'C' (le château ou la hutte), ou la lettre du terrain suivie du nombre de couronnes ('L2').
// Origins ajoute { mode, ressources: { p1: 4 }, totems: { silex: 'p1' } } et, sur une case, à la place du chiffre :
// 'r' (une ressource en bois) ou la lettre d'un homme des cavernes ('Ph' : un chasseur sur une prairie).
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const TERRAINS_KD = [
  { code: 'B', nom: 'Blé' }, { code: 'F', nom: 'Forêt' }, { code: 'L', nom: 'Lac' },
  { code: 'P', nom: 'Pré' }, { code: 'M', nom: 'Marais' }, { code: 'N', nom: 'Mine' },
];
// « ressource » : ce que produit le terrain ; « sterile » : ni région, ni feu (le volcan).
export const TERRAINS_ORIGINS = [
  { code: 'P', nom: 'Prairie', ressource: 'mammouth' }, { code: 'L', nom: 'Lac', ressource: 'poisson' }, { code: 'J', nom: 'Jungle', ressource: 'champignon' },
  { code: 'Q', nom: 'Carrière', ressource: 'silex' }, { code: 'D', nom: 'Désert' }, { code: 'V', nom: 'Volcan', sterile: true },
];
export const TOTEMS = [
  { id: 'mammouth', nom: 'Mammouth', points: 3 }, { id: 'poisson', nom: 'Poisson', points: 4 },
  { id: 'champignon', nom: 'Champignon', points: 5 }, { id: 'silex', nom: 'Silex', points: 6 },
];
// Les hommes des cavernes : « compte » dit ce qu'ils regardent autour d'eux, « vaut » ce que chaque élément rapporte ;
// un guerrier n'a qu'une « force ».
export const TRIBU = [
  { code: 'h', nom: 'Chasseur', court: 'Ch', vaut: 3, compte: 'mammouth' },
  { code: 'e', nom: 'Pêcheur', court: 'Pê', vaut: 3, compte: 'poisson' },
  { code: 'c', nom: 'Cueilleuse', court: 'Cu', vaut: 4, compte: 'champignon' },
  { code: 's', nom: 'Sculpteur', court: 'Sc', vaut: 5, compte: 'silex' },
  { code: 'a', nom: 'Peintre', court: 'Pe', vaut: 2, compte: 'ressource' },
  { code: 'f', nom: 'Dame du feu', court: 'Fe', vaut: 1, compte: 'feu' },
  { code: 'm', nom: 'Chamane', court: 'Sh', vaut: 2, compte: 'tribu' },
  { code: 'x', nom: 'Guerrier 1', court: 'G1', force: 1 },
  { code: 'y', nom: 'Guerrier 2', court: 'G2', force: 2 },
  { code: 'z', nom: 'Guerrier 3', court: 'G3', force: 3 },
];
export const COURONNES_MAX = 3;
const RESSOURCE = 'r';
const sorteDe = (code) => TRIBU.find((t) => t.code === code) ?? null;
const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';
const terrainDe = (c, terrains = TERRAINS_KD) => (typeof c === 'string' && c !== 'C' ? terrains.find((t) => t.code === c[0]) ?? null : null);
const couronnesDe = (c) => (typeof c === 'string' && c !== 'C' ? Math.max(0, Math.min(COURONNES_MAX, Number(c[1]) || 0)) : 0);
// Ce qui est posé sur une case d'Origins : la sorte de sa ressource en bois, ou son homme des cavernes.
const ressourceDe = (c) => (typeof c === 'string' && c[1] === RESSOURCE ? terrainDe(c, TERRAINS_ORIGINS)?.ressource ?? null : null);
const membreDe = (c) => (typeof c === 'string' && c !== 'C' && terrainDe(c, TERRAINS_ORIGINS) ? sorteDe(c[1]) : null);

// Les cases voisines de i : par les côtés, et par les coins si « coins ».
function voisins(i, taille, coins = false) {
  const x = i % taille;
  const y = Math.floor(i / taille);
  const liste = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if ((!dx && !dy) || (!coins && dx && dy)) continue;
      if (x + dx >= 0 && x + dx < taille && y + dy >= 0 && y + dy < taille) liste.push((y + dy) * taille + x + dx);
    }
  }
  return liste;
}

// Les groupes de cases qui se touchent par un côté et partagent la même clé (clé nulle : case ignorée).
function groupes(royaume, taille, cle) {
  const vus = new Set();
  const liste = [];
  for (let depart = 0; depart < taille * taille; depart += 1) {
    const k = cle(royaume?.[depart]);
    if (k === null || vus.has(depart)) continue;
    const pile = [depart];
    const cases = [];
    vus.add(depart);
    while (pile.length) {
      const i = pile.pop();
      cases.push(i);
      for (const v of voisins(i, taille)) if (!vus.has(v) && cle(royaume[v]) === k) { vus.add(v); pile.push(v); }
    }
    liste.push({ cle: k, cases });
  }
  return liste;
}

// Les domaines d'un royaume : [{ terrain, cases, couronnes, points }], dans l'ordre de lecture de la grille.
// Un terrain stérile (le volcan d'Origins) ne forme pas de domaine.
export function domainesDe(royaume, taille, terrains = TERRAINS_KD) {
  const cle = (c) => { const t = terrainDe(c, terrains); return t && !t.sterile ? t.code : null; };
  return groupes(royaume, taille, cle).map(({ cle: terrain, cases }) => {
    const couronnes = cases.reduce((s, i) => s + couronnesDe(royaume[i]), 0);
    return { terrain, cases: cases.length, couronnes, points: cases.length * couronnes };
  });
}

// La tribu d'un territoire d'Origins : { membres: [{ i, sorte, points }], guerriers: [{ nombre, force, points }], total }.
export function tribuDe(royaume, taille) {
  const membres = [];
  for (let i = 0; i < taille * taille; i += 1) {
    const m = membreDe(royaume?.[i]);
    if (!m || m.force) continue;
    const autour = voisins(i, taille, true).map((v) => royaume[v]);
    const n = autour.reduce((s, c) => {
      if (m.compte === 'feu') return s + (terrainDe(c, TERRAINS_ORIGINS)?.sterile ? 0 : couronnesDe(c));
      if (m.compte === 'tribu') return s + (membreDe(c) ? 1 : 0);
      const r = ressourceDe(c);
      return s + (r && (m.compte === 'ressource' || m.compte === r) ? 1 : 0);
    }, 0);
    membres.push({ i, sorte: m.code, points: n * m.vaut });
  }
  const guerriers = groupes(royaume, taille, (c) => (membreDe(c)?.force ? 'g' : null)).map(({ cases }) => {
    const force = cases.reduce((s, i) => s + membreDe(royaume[i]).force, 0);
    return { nombre: cases.length, force, points: cases.length * force };
  });
  return { membres, guerriers, total: membres.reduce((s, m) => s + m.points, 0) + guerriers.reduce((s, g) => s + g.points, 0) };
}

// Un coup de pinceau sur la case i : rend un nouveau royaume.
// { outil: 'terrain', terrain: 'L' } | { outil: 'couronne' } | { outil: 'chateau' } | { outil: 'gomme' }
// Origins : { outil: 'ressource' } pose ou retire une ressource en bois (sur un terrain qui en produit),
// { outil: 'tribu', sorte: 'h' } pose ou retire un homme des cavernes ; un feu chasse l'un comme l'autre.
export function peindreCase(royaume, i, pinceau, terrains = TERRAINS_KD) {
  const r = [...royaume];
  const terrain = terrainDe(r[i], terrains);
  if (pinceau.outil === 'gomme') r[i] = null;
  else if (pinceau.outil === 'chateau') { for (let k = 0; k < r.length; k += 1) if (r[k] === 'C') r[k] = null; r[i] = 'C'; }
  else if (pinceau.outil === 'terrain' && terrains.some((t) => t.code === pinceau.terrain)) r[i] = terrain?.code === pinceau.terrain ? r[i] : `${pinceau.terrain}0`;
  else if (pinceau.outil === 'couronne' && terrain && !terrain.sterile) r[i] = `${terrain.code}${(couronnesDe(r[i]) + 1) % (COURONNES_MAX + 1)}`;
  else if (pinceau.outil === 'ressource' && terrain?.ressource) r[i] = `${terrain.code}${r[i][1] === RESSOURCE ? 0 : RESSOURCE}`;
  else if (pinceau.outil === 'tribu' && terrain && terrains === TERRAINS_ORIGINS && sorteDe(pinceau.sorte)) r[i] = `${terrain.code}${r[i][1] === pinceau.sorte ? 0 : pinceau.sorte}`;
  return r;
}

const option = (id, nom, precision) => ({ id, nom, defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision }] });
const MODES = [
  { valeur: 'decouverte', nom: 'Découverte', precision: 'Les régions seules' },
  { valeur: 'totem', nom: 'Totem', precision: 'Ressources et totems' },
  { valeur: 'tribu', nom: 'Tribu', precision: 'Hommes des cavernes' },
];

// Une boîte : ses terrains, ses mots, ses options. « origines » ouvre les modes Totem et Tribu.
// « mots » : { royaume: [nom, article défini élidé ou non, « d’un » ou « d’une »], … } pour les messages.
function boite({ id, nom, terrains, options, mots, rappel, origines = false }) {
  const modeDe = (detail) => (origines && MODES.some((m) => m.valeur === detail?.mode) ? detail.mode : (origines ? 'decouverte' : null));
  return {
    id, nom, terrains, mots, options, rappel, origines,
    joueurs: [2, 4],

    optionsDe: (detail) => ({
      ...(origines ? { mode: modeDe(detail) } : {}),
      ...Object.fromEntries(options.filter((o) => o.id === 'harmonie' || o.id === 'milieu').map((o) => [o.id, oui(detail?.[o.id]) ? 'oui' : 'non'])),
      duel: detail?.taille === 7 ? 'oui' : 'non',
    }),
    depart: ({ harmonie, milieu, duel, mode } = {}) => ({
      ...(origines ? { mode: modeDe({ mode }) } : {}),
      harmonie: oui(harmonie), milieu: oui(milieu), taille: oui(duel) ? 7 : 5, royaumes: {},
      ...(origines ? { ressources: {}, totems: {} } : {}),
    }),
    taille: (detail) => (detail?.taille === 7 ? 7 : 5),
    mode: modeDe,

    royaume(detail, idJoueur) {
      const n = this.taille(detail) ** 2;
      const r = Array.isArray(detail.royaumes?.[idJoueur]) ? detail.royaumes[idJoueur] : [];
      return Array.from({ length: n }, (_, i) => r[i] ?? null);
    },
    saisi(detail, idJoueur) { return this.royaume(detail, idJoueur).some((c) => c !== null); },
    aUnChateau(detail, idJoueur) { return this.royaume(detail, idJoueur).includes('C'); },
    domaines(detail, idJoueur) { return domainesDe(this.royaume(detail, idJoueur), this.taille(detail), terrains); },
    tribu(detail, idJoueur) { return tribuDe(this.royaume(detail, idJoueur), this.taille(detail)); },

    // Royaume complet : toutes les cases sont remplies, château compris.
    complet(detail, idJoueur) { return this.aUnChateau(detail, idJoueur) && this.royaume(detail, idJoueur).every((c) => c !== null); },
    // Château au centre : aucune case du royaume n'est à plus d'une demi-grille de lui, où qu'on ait dessiné le royaume.
    auMilieu(detail, idJoueur) {
      const taille = this.taille(detail);
      const r = this.royaume(detail, idJoueur);
      const chateau = r.indexOf('C');
      if (chateau < 0) return false;
      const portee = (taille - 1) / 2;
      return r.every((c, i) => c === null || (Math.abs((i % taille) - (chateau % taille)) <= portee && Math.abs(Math.floor(i / taille) - Math.floor(chateau / taille)) <= portee));
    },

    // Origins, mode Totem : les ressources en bois restées sur le territoire (de 0 au nombre de cases), les totems tenus.
    ressources(detail, idJoueur) { const n = detail.ressources?.[idJoueur]; return Number.isFinite(n) ? Math.max(0, Math.min(this.taille(detail) ** 2, n)) : 0; },
    changerRessources(detail, idJoueur, delta) {
      const n = Math.max(0, Math.min(this.taille(detail) ** 2, this.ressources(detail, idJoueur) + delta));
      (detail.ressources ??= {})[idJoueur] = n;
      return n;
    },
    porteur: (detail, idTotem) => detail.totems?.[idTotem] ?? null,
    // Donne le totem au joueur, ou le lui reprend s'il le tient déjà : rend le porteur.
    donnerTotem(detail, idTotem, idJoueur) {
      if (!TOTEMS.some((t) => t.id === idTotem)) return null;
      detail.totems ??= {};
      if (detail.totems[idTotem] === idJoueur) delete detail.totems[idTotem];
      else detail.totems[idTotem] = idJoueur;
      return this.porteur(detail, idTotem);
    },
    pointsTotems(detail, idJoueur) { return TOTEMS.reduce((s, t) => s + (this.porteur(detail, t.id) === idJoueur ? t.points : 0), 0); },

    // { domaines, harmonie, milieu, total, plusGrand (cases du plus grand domaine), couronnes } ;
    // Origins y ajoute { ressources, totems, tribu }, à zéro hors de leur mode.
    decompte(detail, idJoueur) {
      const liste = this.domaines(detail, idJoueur);
      const domaines = liste.reduce((s, d) => s + d.points, 0);
      const harmonie = oui(detail.harmonie) && this.complet(detail, idJoueur) ? 5 : 0;
      const milieu = oui(detail.milieu) && this.auMilieu(detail, idJoueur) ? 10 : 0;
      const mode = modeDe(detail);
      const plus = origines ? {
        ressources: mode === 'totem' ? this.ressources(detail, idJoueur) : 0,
        totems: mode === 'totem' ? this.pointsTotems(detail, idJoueur) : 0,
        tribu: mode === 'tribu' ? this.tribu(detail, idJoueur).total : 0,
      } : {};
      const total = domaines + harmonie + milieu + Object.values(plus).reduce((s, v) => s + v, 0);
      return { domaines, ...plus, harmonie, milieu, total, plusGrand: Math.max(0, ...liste.map((d) => d.cases)), couronnes: liste.reduce((s, d) => s + d.couronnes, 0) };
    },
    total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },
    sansSaisie(partie) { return idsDe(partie).filter((idJoueur) => !this.saisi(partie.detail, idJoueur)); },
    sansChateau(partie) { return idsDe(partie).filter((idJoueur) => this.saisi(partie.detail, idJoueur) && !this.aUnChateau(partie.detail, idJoueur)); },

    // Vrai si la grille de 7 × 7 est lancée à plus de deux joueurs.
    duelRefuse(partie) { return this.taille(partie.detail) === 7 && partie.participants.length !== 2; },
    blocage(partie) {
      if (this.duelRefuse(partie)) return `${mots.duel} se joue à 2 joueurs.`;
      const sans = this.sansSaisie(partie).length;
      if (sans) return sans > 1 ? `Il manque ${mots.leRoyaume} de ${sans} joueurs.` : `Il manque ${mots.leRoyaume} d’un joueur.`;
      const chateaux = this.sansChateau(partie).length;
      if (chateaux) return chateaux > 1 ? `Il manque ${mots.leChateau} de ${chateaux} ${mots.royaumes}.` : `Il manque ${mots.leChateau} d’un ${mots.royaume}.`;
      return null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      // Départage : le plus grand domaine, puis le plus de couronnes (un royaume de 7 × 7 a moins de 1 000 couronnes).
      const departage = Object.fromEntries(idsDe(partie).map((idJoueur) => { const d = this.decompte(partie.detail, idJoueur); return [idJoueur, d.plusGrand * 1000 + d.couronnes]; }));
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
      return { scores, rangs, vainqueurs };
    },
  };
}

export const kingdomino = boite({
  id: 'kingdomino',
  nom: 'Kingdomino',
  terrains: TERRAINS_KD,
  options: [option('harmonie', 'Harmonie', '+5, royaume complet'), option('milieu', 'Empire du milieu', '+10, château au centre'), option('duel', 'Grand Duel', 'À 2, royaume de 7 × 7')],
  mots: {
    royaume: 'royaume', royaumes: 'royaumes', leRoyaume: 'le royaume', Royaume: 'Royaume', chateau: 'château', leChateau: 'le château', Chateau: 'Château',
    couronne: 'couronne', couronnes: 'couronnes', Couronne: 'Couronne', Domaines: 'Domaines', duel: 'Le Grand Duel',
    harmonie: 'Harmonie', harmonieManque: 'royaume incomplet', milieu: 'Empire du milieu', milieuManque: 'château excentré',
    aide: 'Un domaine vaut ses cases multipliées par ses couronnes. À égalité : le plus grand domaine, puis le plus de couronnes.',
  },
  rappel: [
    'Un domaine est un groupe de cases du même terrain qui se touchent par un côté. Il vaut son nombre de cases multiplié par son nombre de couronnes : sans couronne, il ne vaut rien.',
    'Dessine ton royaume case par case : l’app trouve les domaines et fait le calcul.',
    'Harmonie : 5 points si le royaume est complet, sans case vide. Empire du milieu : 10 points si le château est au centre. Ces deux règles s’activent au lancement.',
    'Grand Duel, à 2 joueurs : un royaume de 7 cases sur 7.',
    'Le plus grand total gagne. À égalité, le plus grand domaine l’emporte, puis le plus de couronnes ; sinon la victoire est partagée.',
  ],
});

export const kingdominoOrigins = boite({
  id: 'kingdomino-origins',
  nom: 'Kingdomino Origins',
  terrains: TERRAINS_ORIGINS,
  origines: true,
  options: [
    { id: 'mode', nom: 'Mode de jeu', defaut: 'decouverte', choix: MODES },
    option('milieu', 'Empire du feu', '+10, hutte au centre'), option('harmonie', 'Homo habilis', '+5, territoire complet'), option('duel', 'Néolithique', 'À 2, territoire de 7 × 7'),
  ],
  mots: {
    royaume: 'territoire', royaumes: 'territoires', leRoyaume: 'le territoire', Royaume: 'Territoire', chateau: 'hutte', leChateau: 'la hutte', Chateau: 'Hutte',
    couronne: 'feu', couronnes: 'feux', Couronne: 'Feu', Domaines: 'Régions', duel: 'Le Néolithique',
    harmonie: 'Homo habilis', harmonieManque: 'territoire incomplet', milieu: 'Empire du feu', milieuManque: 'hutte excentrée',
    aide: 'Une région vaut ses cases multipliées par ses feux. À égalité : la plus grande région, puis le plus de feux.',
  },
  rappel: [
    'Une région est un groupe de cases du même terrain qui se touchent par un côté. Elle vaut son nombre de cases multiplié par son nombre de feux : sans feu, elle ne vaut rien. Les volcans ne comptent pas.',
    'Dessine ton territoire case par case, avec la hutte et les feux : l’app trouve les régions et fait le calcul.',
    'Mode Totem : 1 point par ressource en bois restée sur tes dominos, et les totems que tu tiens à la fin : mammouth 3, poisson 4, champignon 5, silex 6.',
    'Mode Tribu : ni ressources ni totems. Pose sur le dessin les ressources restantes et tes hommes des cavernes. Chacun compte ses 8 cases voisines : chasseur 3 par mammouth, pêcheur 3 par poisson, cueilleuse 4 par champignon, sculpteur 5 par silex, peintre 2 par ressource, dame du feu 1 par feu, chamane 2 par homme des cavernes.',
    'Guerriers : chaque groupe de guerriers qui se touchent par un côté vaut leur nombre multiplié par la somme de leurs forces.',
    'Au choix, au lancement : Empire du feu, 10 points si la hutte est au centre ; Homo habilis, 5 points si le territoire est complet, sans domino écarté ; Néolithique, à 2 joueurs, un territoire de 7 cases sur 7.',
    'Le plus grand total gagne. À égalité, la plus grande région l’emporte, puis le plus de feux ; sinon la victoire est partagée.',
  ],
});

export const BOITES_KINGDOMINO = [kingdomino, kingdominoOrigins];
