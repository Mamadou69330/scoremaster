// Kingdomino : logique de score. Fonctions pures, testées dans tests/lot-d.test.js ; l'écran est js/ecrans/kingdomino.js.
//
// Règle (vérifiée, voir le journal de bord) : 2 à 4 joueurs, un royaume de 5 × 5 cases, château compris.
// Un domaine est un groupe de cases du même terrain qui se touchent par un côté ; il vaut ses cases multipliées par
// ses couronnes (rien sans couronne). Six terrains : champs, forêts, lacs, prairies, marais, mines.
// Règles additionnelles, activées au lancement (décision de Yanis, 11 décembre 2026) : Harmonie (+5 si le royaume est
// complet), Empire du milieu (+10 si le château est au centre), Grand Duel (à 2 joueurs, royaume de 7 × 7).
// Égalité : le plus grand domaine, puis le plus de couronnes, sinon victoire partagée.
// On dessine le royaume case par case (décision de Yanis) ; l'app trouve les domaines.
//
// Détail enregistré : { harmonie, milieu (booléens), taille: 5 | 7, royaumes: { p1: ['B0', 'F1', 'C', null, …] } }.
// Une case : null (vide), 'C' (le château), ou la lettre du terrain suivie du nombre de couronnes ('L2').
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const TERRAINS_KD = [
  { code: 'B', nom: 'Blé' }, { code: 'F', nom: 'Forêt' }, { code: 'L', nom: 'Lac' },
  { code: 'P', nom: 'Pré' }, { code: 'M', nom: 'Marais' }, { code: 'N', nom: 'Mine' },
];
export const COURONNES_MAX = 3;
const CODES = TERRAINS_KD.map((t) => t.code);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';
const terrainDe = (c) => (typeof c === 'string' && CODES.includes(c[0]) ? c[0] : null);
const couronnesDe = (c) => (terrainDe(c) ? Math.max(0, Math.min(COURONNES_MAX, Number(c[1]) || 0)) : 0);

// Les domaines d'un royaume : [{ terrain, cases, couronnes, points }], dans l'ordre de lecture de la grille.
export function domainesDe(royaume, taille) {
  const vus = new Set();
  const domaines = [];
  for (let depart = 0; depart < taille * taille; depart += 1) {
    const terrain = terrainDe(royaume?.[depart]);
    if (!terrain || vus.has(depart)) continue;
    const pile = [depart];
    vus.add(depart);
    let cases = 0;
    let couronnes = 0;
    while (pile.length) {
      const i = pile.pop();
      cases += 1;
      couronnes += couronnesDe(royaume[i]);
      const x = i % taille;
      const voisins = [i - taille, i + taille, x > 0 ? i - 1 : -1, x < taille - 1 ? i + 1 : -1];
      for (const v of voisins) {
        if (v >= 0 && v < taille * taille && !vus.has(v) && terrainDe(royaume[v]) === terrain) { vus.add(v); pile.push(v); }
      }
    }
    domaines.push({ terrain, cases, couronnes, points: cases * couronnes });
  }
  return domaines;
}

// Un coup de pinceau sur la case i : rend un nouveau royaume.
// { outil: 'terrain', terrain: 'L' } | { outil: 'couronne' } | { outil: 'chateau' } | { outil: 'gomme' }
export function peindreCase(royaume, i, pinceau) {
  const r = [...royaume];
  if (pinceau.outil === 'gomme') r[i] = null;
  else if (pinceau.outil === 'chateau') { for (let k = 0; k < r.length; k += 1) if (r[k] === 'C') r[k] = null; r[i] = 'C'; }
  else if (pinceau.outil === 'terrain' && CODES.includes(pinceau.terrain)) r[i] = terrainDe(r[i]) === pinceau.terrain ? r[i] : `${pinceau.terrain}0`;
  else if (pinceau.outil === 'couronne' && terrainDe(r[i])) r[i] = `${r[i][0]}${(couronnesDe(r[i]) + 1) % (COURONNES_MAX + 1)}`;
  return r;
}

const option = (id, nom, precision) => ({ id, nom, defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision }] });

export const kingdomino = {
  id: 'kingdomino',
  nom: 'Kingdomino',
  joueurs: [2, 4],

  options: [option('harmonie', 'Harmonie', '+5, royaume complet'), option('milieu', 'Empire du milieu', '+10, château au centre'), option('duel', 'Grand Duel', 'À 2, royaume de 7 × 7')],
  optionsDe: (detail) => ({ harmonie: oui(detail?.harmonie) ? 'oui' : 'non', milieu: oui(detail?.milieu) ? 'oui' : 'non', duel: detail?.taille === 7 ? 'oui' : 'non' }),
  depart: ({ harmonie, milieu, duel } = {}) => ({ harmonie: oui(harmonie), milieu: oui(milieu), taille: oui(duel) ? 7 : 5, royaumes: {} }),
  taille: (detail) => (detail?.taille === 7 ? 7 : 5),

  royaume(detail, id) {
    const n = this.taille(detail) ** 2;
    const r = Array.isArray(detail.royaumes?.[id]) ? detail.royaumes[id] : [];
    return Array.from({ length: n }, (_, i) => r[i] ?? null);
  },
  saisi(detail, id) { return this.royaume(detail, id).some((c) => c !== null); },
  aUnChateau(detail, id) { return this.royaume(detail, id).includes('C'); },

  // Royaume complet : toutes les cases sont remplies, château compris.
  complet(detail, id) { return this.aUnChateau(detail, id) && this.royaume(detail, id).every((c) => c !== null); },
  // Château au centre : aucune case du royaume n'est à plus d'une demi-grille de lui, où qu'on ait dessiné le royaume.
  auMilieu(detail, id) {
    const taille = this.taille(detail);
    const r = this.royaume(detail, id);
    const chateau = r.indexOf('C');
    if (chateau < 0) return false;
    const portee = (taille - 1) / 2;
    return r.every((c, i) => c === null || (Math.abs((i % taille) - (chateau % taille)) <= portee && Math.abs(Math.floor(i / taille) - Math.floor(chateau / taille)) <= portee));
  },

  // { domaines, harmonie, milieu, total, plusGrand (cases du plus grand domaine), couronnes }
  decompte(detail, id) {
    const liste = domainesDe(this.royaume(detail, id), this.taille(detail));
    const domaines = liste.reduce((s, d) => s + d.points, 0);
    const harmonie = oui(detail.harmonie) && this.complet(detail, id) ? 5 : 0;
    const milieu = oui(detail.milieu) && this.auMilieu(detail, id) ? 10 : 0;
    return { domaines, harmonie, milieu, total: domaines + harmonie + milieu, plusGrand: Math.max(0, ...liste.map((d) => d.cases)), couronnes: liste.reduce((s, d) => s + d.couronnes, 0) };
  },
  total(detail, id) { return this.decompte(detail, id).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },
  sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },
  sansChateau(partie) { return idsDe(partie).filter((id) => this.saisi(partie.detail, id) && !this.aUnChateau(partie.detail, id)); },

  blocage(partie) {
    if (this.taille(partie.detail) === 7 && partie.participants.length !== 2) return 'Le Grand Duel se joue à 2 joueurs.';
    const sans = this.sansSaisie(partie).length;
    if (sans) return sans > 1 ? `Il manque le royaume de ${sans} joueurs.` : 'Il manque le royaume d’un joueur.';
    const chateaux = this.sansChateau(partie).length;
    if (chateaux) return chateaux > 1 ? `Il manque le château de ${chateaux} royaumes.` : 'Il manque le château d’un royaume.';
    return null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    // Départage : le plus grand domaine, puis le plus de couronnes (un royaume de 7 × 7 a moins de 1 000 couronnes).
    const departage = Object.fromEntries(idsDe(partie).map((id) => { const d = this.decompte(partie.detail, id); return [id, d.plusGrand * 1000 + d.couronnes]; }));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Un domaine est un groupe de cases du même terrain qui se touchent par un côté. Il vaut son nombre de cases multiplié par son nombre de couronnes : sans couronne, il ne vaut rien.',
    'Dessine ton royaume case par case : l’app trouve les domaines et fait le calcul.',
    'Harmonie : 5 points si le royaume est complet, sans case vide. Empire du milieu : 10 points si le château est au centre. Ces deux règles s’activent au lancement.',
    'Grand Duel, à 2 joueurs : un royaume de 7 cases sur 7.',
    'Le plus grand total gagne. À égalité, le plus grand domaine l’emporte, puis le plus de couronnes ; sinon la victoire est partagée.',
  ],
};
