// Bridge : logique de score. Fonctions pures, testées dans tests/lot-e.test.js ; l'écran est js/ecrans/bridge.js.
//
// Règle (marque du duplicate, vérifiée, voir le journal de bord ; choix de Yanis du 12 décembre 2026 : marque donne
// par donne, ni robre ni Chicago) : deux camps, Nord-Sud et Est-Ouest. Le déclarant demande un contrat : un niveau de
// 1 à 7 (6 levées plus le niveau) et une couleur, ou sans-atout.
// Contrat réussi : chaque levée demandée vaut 20 en trèfle ou carreau, 30 en cœur ou pique ; à sans-atout, 40 pour
// la première puis 30 (doublé si le contrat est contré, quadruplé s'il est surcontré). S'y ajoutent : 50 de
// partielle, ou la prime de manche dès 100 points de levées demandées (300, ou 500 vulnérable) ; 500 ou 750 pour un
// petit chelem, 1000 ou 1500 pour un grand ; 50 pour un contrat contré réussi, 100 s'il est surcontré ; les levées
// de mieux (leur valeur ; contrées 100 ou 200 chacune ; surcontrées 200 ou 400).
// Contrat chuté : la défense marque 50 par levée (100 vulnérable). Contré, non vulnérable : 100, 300, 500, puis 300
// de plus par levée ; vulnérable : 200, puis 300 de plus par levée. Surcontré : le double.
//
// Détail enregistré : { donnes: [{ declarant: 'p1', vulnerable: true, niveau: 4, couleur: 'P', contre: 0, ecart: 1 }, …] }.
// « declarant » : le camp du déclarant (premier participant : Nord-Sud ; second : Est-Ouest) ; « couleur » : T, K, C, P
// ou SA ; « contre » : 0, 1 (contré) ou 2 (surcontré) ; « ecart » : levées de mieux (positif) ou de chute (négatif).
import { jeuDeDonnes, nombre, adversaire } from './donnes.js';

export const COULEURS_DU_BRIDGE = ['T', 'K', 'C', 'P', 'SA'];
const NOMS = { T: ['trèfle', 'trèfles'], K: ['carreau', 'carreaux'], C: ['cœur', 'cœurs'], P: ['pique', 'piques'], SA: ['SA', 'SA'] };
export const CAMPS_BRIDGE = [{ nom: 'Nord-Sud', court: 'N-S' }, { nom: 'Est-Ouest', court: 'E-O' }];
const MOTS_CONTRE = ['', ' contré', ' surcontré'];
const niveauOk = (n) => Number.isInteger(n) && n >= 1 && n <= 7;
const enLettres = (n) => (n === 1 ? 'une' : String(n));

export const nomContrat = (niveau, couleur) => `${niveau} ${NOMS[couleur][niveau > 1 ? 1 : 0]}`;

// Marque d'un contrat joué : { reussi, total, parts: [[points, libellé], …] }. Le total va au camp du déclarant
// si le contrat est réussi, à la défense sinon.
export function marqueBridge({ niveau, couleur, contre = 0, vulnerable = false, ecart = 0 }) {
  const fois = [1, 2, 4][contre] ?? 1;
  if (ecart < 0) {
    const chute = -ecart;
    let total;
    if (fois === 1) total = chute * (vulnerable ? 100 : 50);
    else {
      const contree = vulnerable ? 200 + 300 * (chute - 1) : [100, 300, 500][chute - 1] ?? 500 + 300 * (chute - 3);
      total = contree * (fois / 2);
    }
    return { reussi: false, total, parts: [[total, `de chute${MOTS_CONTRE[contre]}${vulnerable ? ', vulnérable' : ''}`]] };
  }
  const parLevee = couleur === 'T' || couleur === 'K' ? 20 : 30;
  const demandees = (parLevee * niveau + (couleur === 'SA' ? 10 : 0)) * fois;
  const mieux = ecart * (fois === 1 ? parLevee : (vulnerable ? 200 : 100) * (fois / 2));
  const manche = demandees >= 100;
  const parts = fois === 1 ? [[demandees + mieux, 'de levées']] : [[demandees, `de levées${MOTS_CONTRE[contre] === ' contré' ? ' contrées' : ' surcontrées'}`]];
  if (fois > 1 && mieux) parts.push([mieux, 'de levées de mieux']);
  parts.push(manche ? [vulnerable ? 500 : 300, `de manche${vulnerable ? ' vulnérable' : ''}`] : [50, 'de partielle']);
  if (niveau === 6) parts.push([vulnerable ? 750 : 500, `de petit chelem${vulnerable ? ' vulnérable' : ''}`]);
  if (niveau === 7) parts.push([vulnerable ? 1500 : 1000, `de grand chelem${vulnerable ? ' vulnérable' : ''}`]);
  if (fois > 1) parts.push([fois === 2 ? 50 : 100, `de contrat${MOTS_CONTRE[contre]} réussi`]);
  return { reussi: true, total: parts.reduce((n, [v]) => n + v, 0), parts };
}

export const bridge = jeuDeDonnes({
  id: 'bridge',
  nom: 'Bridge',
  joueurs: [4, 4],
  enEquipes: true,

  nouvelleDonne: () => ({ declarant: null, vulnerable: false, niveau: null, couleur: null, contre: 0, ecart: 0 }),
  vide: (donne) => !donne.declarant && !donne.niveau && !donne.couleur,

  manque(donne, partie) {
    if (!partie.participants.some((p) => p.id === donne.declarant)) return 'Indique le camp du déclarant.';
    if (!niveauOk(donne.niveau) || !COULEURS_DU_BRIDGE.includes(donne.couleur)) return 'Indique le contrat : son niveau et sa couleur.';
    const [min, max] = this.bornesEcart(donne.niveau);
    if (!Number.isInteger(donne.ecart ?? 0) || donne.ecart < min || donne.ecart > max) return 'Le déclarant fait de 0 à 13 levées.';
    return null;
  },

  // Levées de chute et de mieux possibles pour un niveau : de 0 à 13 levées en tout.
  bornesEcart: (niveau) => [-(6 + niveau), 7 - niveau],
  levees: (donne) => (niveauOk(donne.niveau) ? 6 + donne.niveau + (nombre(donne.ecart) ? donne.ecart : 0) : null),
  // Camp d'un participant : le premier est Nord-Sud, le second Est-Ouest.
  camp: (partie, id) => CAMPS_BRIDGE[partie.participants.findIndex((p) => p.id === id)] ?? CAMPS_BRIDGE[0],

  marque(donne, partie) {
    const defense = adversaire(partie, donne.declarant);
    const ecart = donne.ecart ?? 0;
    const m = marqueBridge({ ...donne, ecart });
    const gagnant = m.reussi ? donne.declarant : defense;
    const contrat = `${nomContrat(donne.niveau, donne.couleur)}${MOTS_CONTRE[donne.contre] ?? ''}`;
    const issue = ecart > 0 ? `${enLettres(ecart)} de mieux` : ecart < 0 ? `chute de ${-ecart}` : 'juste fait';
    const lignes = m.reussi
      ? [m.parts.map(([v, libelle], i) => `${v} ${libelle}${i === 0 ? ` (${contrat}${ecart > 0 ? ` et ${issue}` : ''})` : ''}`).join(' + ')]
      : [`${contrat}, ${issue}${donne.vulnerable ? ', vulnérable' : ''}`];
    return {
      points: { [donne.declarant]: m.reussi ? m.total : 0, [defense]: m.reussi ? 0 : m.total },
      reussi: m.reussi,
      titre: `${m.total} points pour ${this.camp(partie, gagnant).nom}`,
      lignes,
      court: `${this.camp(partie, donne.declarant).court} : ${contrat} ${issue}${donne.vulnerable ? ', vulnérable' : ''}`,
    };
  },

  rappel: [
    'Marque donne par donne, comme en duplicate. Le premier camp de la table est Nord-Sud, le second Est-Ouest. Le contrat demande 6 levées plus son niveau.',
    'Contrat réussi : 20 points par levée demandée en trèfle ou carreau, 30 en cœur ou pique ; à sans-atout, 40 pour la première puis 30. Ces points doublent si le contrat est contré, quadruplent s’il est surcontré.',
    'Primes : 50 pour une partielle ; 300 pour une manche (100 points de levées demandées), 500 si le camp est vulnérable ; petit chelem 500 ou 750 ; grand chelem 1000 ou 1500 ; 50 pour un contrat contré réussi, 100 s’il est surcontré.',
    'Levées de mieux : leur valeur ; contrées, 100 chacune (200 vulnérable) ; surcontrées, le double.',
    'Chute : 50 points par levée pour la défense, 100 si le déclarant est vulnérable. Contrée, non vulnérable : 100, 300, 500, puis 300 de plus par levée ; vulnérable : 200, puis 300 de plus par levée. Surcontrée : le double.',
    'Pas de fin fixée : touche « Terminer » quand vous arrêtez. Le camp qui a le plus de points gagne.',
  ],
});
