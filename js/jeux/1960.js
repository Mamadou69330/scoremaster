// 1960 : Kennedy contre Nixon (étape 12, famille 7). Le jour de l'élection, chaque État va à un candidat (ou à
// personne) et l'app additionne les grands électeurs. Fonctions pures, testées dans tests/1960.test.js ; l'écran est
// js/ecrans/1960.js. Règle : rulespal.com/1960-making-of-the-president/rulebook.
//
// Détail enregistré : { camps?: { kennedy: 'p1', nixon: 'p2' }, etats: { NY: 'kennedy' | 'nixon' | 'personne' },
// soutien?: 'kennedy' | 'nixon' }. Un État absent de « etats » reste à donner ; « soutien » ne sert qu'à égalité de
// grands électeurs et d'États (le camp qui a le plus de cubes).
import { classer } from '../socle/classement.js';
import { deuxCamps } from './bascule.js';

// Les cinquante États : code postal, nom, grands électeurs de 1960, puis sa case (colonne, rang) sur une carte en
// carreaux où chacun garde à peu près ses voisins.
export const ETATS = [
  ['AL', 'Alabama', 11, 6, 6], ['AK', 'Alaska', 3, 0, 0], ['AZ', 'Arizona', 4, 1, 5], ['AR', 'Arkansas', 8, 4, 5],
  ['CA', 'Californie', 32, 0, 4], ['CO', 'Colorado', 6, 2, 4], ['CT', 'Connecticut', 8, 9, 3], ['DE', 'Delaware', 3, 9, 4],
  ['FL', 'Floride', 10, 8, 7], ['GA', 'Géorgie', 12, 7, 6], ['HI', 'Hawaï', 3, 0, 7], ['ID', 'Idaho', 4, 1, 2],
  ['IL', 'Illinois', 27, 5, 2], ['IN', 'Indiana', 13, 5, 3], ['IA', 'Iowa', 10, 4, 3], ['KS', 'Kansas', 8, 3, 5],
  ['KY', 'Kentucky', 10, 5, 4], ['LA', 'Louisiane', 10, 4, 6], ['ME', 'Maine', 5, 10, 0], ['MD', 'Maryland', 9, 8, 4],
  ['MA', 'Massachusetts', 16, 9, 2], ['MI', 'Michigan', 20, 6, 2], ['MN', 'Minnesota', 11, 4, 2], ['MS', 'Mississippi', 8, 5, 6],
  ['MO', 'Missouri', 13, 4, 4], ['MT', 'Montana', 4, 2, 2], ['NE', 'Nebraska', 6, 3, 4], ['NV', 'Nevada', 3, 1, 3],
  ['NH', 'New Hampshire', 4, 10, 1], ['NJ', 'New Jersey', 16, 8, 3], ['NM', 'Nouveau-Mexique', 4, 2, 5], ['NY', 'New York', 45, 8, 2],
  ['NC', 'Caroline du Nord', 14, 6, 5], ['ND', 'Dakota du Nord', 4, 3, 2], ['OH', 'Ohio', 25, 6, 3], ['OK', 'Oklahoma', 8, 3, 6],
  ['OR', 'Oregon', 6, 0, 3], ['PA', 'Pennsylvanie', 32, 7, 3], ['RI', 'Rhode Island', 4, 10, 3], ['SC', 'Caroline du Sud', 8, 7, 5],
  ['SD', 'Dakota du Sud', 4, 3, 3], ['TN', 'Tennessee', 11, 5, 5], ['TX', 'Texas', 24, 3, 7], ['UT', 'Utah', 4, 1, 4],
  ['VT', 'Vermont', 3, 9, 1], ['VA', 'Virginie', 12, 7, 4], ['WA', 'Washington', 9, 0, 2], ['WV', 'Virginie-Occidentale', 8, 6, 4],
  ['WI', 'Wisconsin', 12, 5, 1], ['WY', 'Wyoming', 3, 2, 3],
].map(([code, nom, ge, col, rang]) => ({ code, nom, ge, col, rang }));

export const GRANDS_ELECTEURS = ETATS.reduce((n, e) => n + e.ge, 0);
export const MAJORITE = Math.floor(GRANDS_ELECTEURS / 2) + 1;
export const CANDIDATS = ['kennedy', 'nixon'];
const A_QUI = [...CANDIDATS, 'personne'];
const PAR_CODE = new Map(ETATS.map((e) => [e.code, e]));

// Les États déjà donnés, débarrassés de ce qui n'est ni un État ni un camp.
const donnes = (detail) => Object.fromEntries(Object.entries(detail?.etats ?? {}).filter(([code, a]) => PAR_CODE.has(code) && A_QUI.includes(a)));

export const kennedyNixon = {
  id: '1960', nom: '1960 : Kennedy contre Nixon', joueurs: [2, 2],
  rappel: [
    'Le jour de l’élection, chaque État va au candidat qui y a le plus de cubes de soutien. Un État sans cube va à celui qui a un jeton de ralliement dans sa région, sinon au camp imprimé sur la carte (bord bleu : Kennedy ; rouge : Nixon).',
    'Choisis un candidat en haut de l’écran, puis touche ses États sur la carte : l’app additionne les grands électeurs. « À personne » sert aux États que la carte « Unpledged Electors » retire du compte.',
    'Il y a 537 grands électeurs en tout : 269 suffisent pour gagner. Si personne n’y arrive, le plus haut total l’emporte.',
    'Égalité : le plus d’États remportés, puis le plus de cubes de soutien.',
  ],

  fin: { phrase: 'en grands électeurs' }, // ce que la page de fin écrit sous le nom du vainqueur

  depart: () => ({ etats: {} }),
  ...deuxCamps(...CANDIDATS),

  // À qui va un État : 'kennedy', 'nixon', 'personne', ou null s'il reste à donner.
  de: (detail, code) => donnes(detail)[code] ?? null,

  // Donne un État ; redonné au même, il redevient libre. Null si l'État ou le camp n'existe pas.
  attribuer(detail, code, a) {
    if (!PAR_CODE.has(code) || !A_QUI.includes(a)) return null;
    const etats = donnes(detail);
    if (etats[code] === a) delete etats[code]; else etats[code] = a;
    return { ...detail, etats };
  },
  // Donne d'un coup tous les États encore libres. Null s'il n'en reste pas.
  resteA(detail, a) {
    const etats = donnes(detail);
    const libres = ETATS.filter((e) => !etats[e.code]);
    if (!libres.length || !A_QUI.includes(a)) return null;
    return { ...detail, etats: { ...etats, ...Object.fromEntries(libres.map((e) => [e.code, a])) } };
  },

  // Grands électeurs et États de chacun, à personne, et ce qui reste à donner.
  voix(detail) {
    const etats = donnes(detail);
    const voix = Object.fromEntries([...A_QUI, 'reste'].map((a) => [a, { ge: 0, etats: 0 }]));
    for (const e of ETATS) {
      const v = voix[etats[e.code] ?? 'reste'];
      v.ge += e.ge;
      v.etats += 1;
    }
    return voix;
  },

  // Tout est donné et rien ne sépare les deux candidats : il faut compter les cubes de soutien.
  aTrancher(detail) {
    const { kennedy, nixon, reste } = this.voix(detail);
    return reste.etats === 0 && kennedy.ge === nixon.ge && kennedy.etats === nixon.etats;
  },

  blocage(partie) {
    const n = this.voix(partie.detail).reste.etats;
    return n ? `Il reste ${n} État${n > 1 ? 's' : ''} à donner.` : null;
  },

  // Candidat élu (les deux à égalité parfaite) et raison : 'electeurs', 'etats', 'soutien' ou 'egalite'.
  issue(partie) {
    const { kennedy, nixon } = this.voix(partie.detail);
    const meneur = (a, b) => (a > b ? ['kennedy'] : ['nixon']);
    if (kennedy.ge !== nixon.ge) return { gagnants: meneur(kennedy.ge, nixon.ge), raison: 'electeurs' };
    if (kennedy.etats !== nixon.etats) return { gagnants: meneur(kennedy.etats, nixon.etats), raison: 'etats' };
    if (CANDIDATS.includes(partie.detail?.soutien)) return { gagnants: [partie.detail.soutien], raison: 'soutien' };
    return { gagnants: [...CANDIDATS], raison: 'egalite' };
  },

  resultat(partie) {
    const c = this.camps(partie);
    const voix = this.voix(partie.detail);
    const { gagnants } = this.issue(partie);
    const scores = Object.fromEntries(CANDIDATS.map((a) => [c[a], voix[a].ge]));
    const cle = Object.fromEntries(CANDIDATS.map((a) => [c[a], gagnants.includes(a) ? 1 : 0]));
    const { rangs, vainqueurs } = classer(partie.participants, cle, 'haut');
    return { scores, rangs, vainqueurs };
  },
};
