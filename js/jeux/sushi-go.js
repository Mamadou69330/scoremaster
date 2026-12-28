// Sushi Go!, Sushi Go Party! et Sushi Roll : logique de score. Fonctions pures, testées dans tests/lot-f.test.js et
// tests/etape-12.test.js ; l'écran est js/ecrans/sushi-go.js. Trois fiches du catalogue, un seul code : Sushi Go! est
// le « menu classique » à cartes fixes, Sushi Roll se joue avec des dés.
//
// Règles (vérifiées, voir le journal de bord ; choix de Yanis du 12 décembre 2026 : l'app calcule tout) : trois
// manches ; à chaque manche on compte ses cartes par sorte. Les desserts se gardent et ne se comptent qu'à la fin.
// Sushi Go! (2 à 5 joueurs) : makis, le plus d'icônes 6 points, le deuxième 3, les ex æquo se partagent les points ;
// flans, le plus 6, le moins -6, partagés eux aussi, pas de malus à deux. Départage : le plus de flans.
// Sushi Go Party! (2 à 8 joueurs) : un menu de sept tuiles en plus des sushis (un maki, trois hors-d'œuvre, deux
// suppléments, un dessert) ; les ex æquo marquent tous les points entiers. Départage : le plus de cartes dessert.
//
// Sushi Roll (étape 12 ; règle lue : https://rulespal.com/sushi-roll/rulebook), 2 à 5 joueurs, trois manches de dés.
// Makis : le plus d'icônes 6 points, le deuxième 3, en entier pour chaque ex æquo (une égalité en tête ne supprime pas
// la deuxième place). Nigiris comme à Sushi Go!. Raviolis 2, 4, 8 ; tempuras 1, 5, 10 ; sashimis 0, 6, 13 pour un, deux,
// trois dés, puis une nouvelle série commence. À la fin : puddings, le plus 6 points, le moins 6 de moins (zéro compris,
// pas de malus à deux), en entier pour chaque ex æquo ; jetons Menu et Baguettes restants, 1 point par deux.
// Égalité finale : le plus de puddings. Les jetons se saisissent à la dernière manche (case « derniere »).
//
// Détail enregistré : { menu: ['maki', 'tempura', …], menuFixe: true, donnes: [{ cartes: { p1: { maki: 5, tempura: 2 } } }, …] }.
// « cartes » : pour chaque joueur, le nombre de cartes de chaque sorte (pour les makis : le nombre d'icônes ; pour
// le california : les points de sa place, 8, 5 ou 2).
import { jeuDeDonnes, nombre } from './donnes.js';

// Les tuiles d'un menu, par famille. Noms de l'édition française.
export const TUILES = {
  maki: { nom: 'Makis', famille: 'rouleau' }, temaki: { nom: 'Temaki', famille: 'rouleau' }, california: { nom: 'California', famille: 'rouleau' },
  tempura: { nom: 'Tempura', famille: 'entree' }, sashimi: { nom: 'Sashimis', famille: 'entree' }, gyoza: { nom: 'Gyoza', famille: 'entree' },
  anguille: { nom: 'Anguille', famille: 'entree' }, tofu: { nom: 'Tofu', famille: 'entree' }, onigiri: { nom: 'Onigiri', famille: 'entree' },
  edamame: { nom: 'Edamame', famille: 'entree', mini: 3 }, miso: { nom: 'Soupe miso', famille: 'entree' },
  wasabi: { nom: 'Wasabi', famille: 'special' }, baguettes: { nom: 'Baguettes', famille: 'special' }, cuillere: { nom: 'Cuillère', famille: 'special', mini: 3 },
  menu: { nom: 'Menu', famille: 'special', maxi: 6 }, soja: { nom: 'Sauce soja', famille: 'special' }, the: { nom: 'Thé', famille: 'special' },
  commande: { nom: 'Commande', famille: 'special', maxi: 6 }, emporter: { nom: 'À emporter', famille: 'special' },
  flan: { nom: 'Flan', famille: 'dessert' }, glace: { nom: 'Glace matcha', famille: 'dessert' }, fruits: { nom: 'Fruits', famille: 'dessert' },
};
export const FAMILLES = { rouleau: { nom: 'Maki', nb: 1 }, entree: { nom: 'Hors-d’œuvre', nb: 3 }, special: { nom: 'Suppléments', nb: 2 }, dessert: { nom: 'Dessert', nb: 1 } };
export const MENU_CLASSIQUE = ['maki', 'tempura', 'sashimi', 'gyoza', 'baguettes', 'wasabi', 'flan'];
// Les huit menus conseillés par la règle de Sushi Go Party!.
export const MENUS = [
  { nom: 'Menu enfant', tuiles: ['maki', 'tempura', 'sashimi', 'miso', 'wasabi', 'the', 'glace'] },
  { nom: 'Menu classique', tuiles: MENU_CLASSIQUE },
  { nom: 'Menu découverte', tuiles: ['temaki', 'tempura', 'gyoza', 'tofu', 'wasabi', 'menu', 'glace'] },
  { nom: 'Menu gourmet', tuiles: ['temaki', 'onigiri', 'tofu', 'sashimi', 'cuillere', 'emporter', 'fruits'] },
  { nom: 'Plateau à points', tuiles: ['california', 'onigiri', 'gyoza', 'edamame', 'commande', 'the', 'glace'] },
  { nom: 'Coups bas', tuiles: ['temaki', 'anguille', 'tofu', 'miso', 'cuillere', 'soja', 'flan'] },
  { nom: 'Grand banquet', tuiles: ['maki', 'tempura', 'gyoza', 'anguille', 'cuillere', 'baguettes', 'glace'] },
  { nom: 'Dîner à deux', tuiles: ['california', 'onigiri', 'tofu', 'miso', 'menu', 'commande', 'fruits'] },
];

// Ce que l'on compte, case par case. « dessin » : le dessin de la case ; « fin » : compté à la fin de la partie ;
// « aide » : ce que la case compte quand ce ne sont pas des cartes.
const C = (cle, nom, famille, dessin, max = 12, suite = {}) => ({ cle, nom, famille, dessin, max, ...suite });
const NIGIRI = [C('omelette', 'Omelette', 'nigiri', 'omelette'), C('saumon', 'Saumon', 'nigiri', 'saumon'), C('calamar', 'Calamar', 'nigiri', 'calamar')];
const NIGIRI_WASABI = [C('omelette3', 'Omelette × 3', 'nigiri', 'omelette', 12, { wasabi: true }), C('saumon3', 'Saumon × 3', 'nigiri', 'saumon', 12, { wasabi: true }),
  C('calamar3', 'Calamar × 3', 'nigiri', 'calamar', 12, { wasabi: true })];
const CASES = {
  maki: [C('maki', 'Makis', 'rouleau', 'maki', 36, { aide: 'icônes' })],
  temaki: [C('temaki', 'Temaki', 'rouleau', 'temaki')],
  california: [C('california', 'California', 'rouleau', 'california', 8, { places: [0, 8, 5, 2] })],
  tempura: [C('tempura', 'Tempura', 'entree', 'tempura')], sashimi: [C('sashimi', 'Sashimis', 'entree', 'sashimi')], gyoza: [C('gyoza', 'Gyoza', 'entree', 'gyoza')],
  anguille: [C('anguille', 'Anguille', 'entree', 'anguille')], tofu: [C('tofu', 'Tofu', 'entree', 'tofu')],
  onigiri: [C('rond', 'Rond', 'entree', 'rond', 2, { aide: 'onigiri' }), C('triangle', 'Triangle', 'entree', 'triangle', 2, { aide: 'onigiri' }),
    C('carre', 'Carré', 'entree', 'carre', 2, { aide: 'onigiri' }), C('rectangle', 'Rectangle', 'entree', 'rectangle', 2, { aide: 'onigiri' })],
  edamame: [C('edamame', 'Edamame', 'entree', 'edamame')], miso: [C('miso', 'Soupe miso', 'entree', 'miso')],
  the: [C('the', 'Thé', 'special', 'the', 3), C('serie', 'Grande série', 'special', 'serie', 12, { aide: 'cartes' })],
  soja: [C('soja', 'Sauce soja', 'special', 'soja', 3), C('couleurs', 'Couleurs', 'special', 'couleurs', 9, { aide: 'différentes' })],
  emporter: [C('emporter', 'À emporter', 'special', 'emporter', 12, { aide: 'retournées' })],
  flan: [C('flan', 'Flans', 'dessert', 'flan', 12, { fin: true })], glace: [C('glace', 'Glace matcha', 'dessert', 'glace', 12, { fin: true })],
  fruits: [C('pasteque', 'Pastèque', 'dessert', 'pasteque', 12, { fin: true }), C('ananas', 'Ananas', 'dessert', 'ananas', 12, { fin: true }), C('orange', 'Orange', 'dessert', 'orange', 12, { fin: true })],
};
// Les cases de Sushi Roll, les mêmes à chaque partie. « indice » : le barème écrit sous la case ; « derniere » : une
// case qui ne se montre qu'à la dernière manche.
const SERIES = { ravioli: [0, 2, 4, 8], tempura: [0, 1, 5, 10], sashimi: [0, 0, 6, 13] };
const parSeries = (k, bareme) => Math.floor(k / 3) * bareme[3] + bareme[k % 3];
const CASES_ROLL = [...NIGIRI, ...NIGIRI_WASABI,
  C('maki', 'Makis', 'rouleau', 'maki', 36, { aide: 'icônes' }),
  C('ravioli', 'Raviolis', 'entree', 'gyoza', 12, { indice: '2, 4, 8' }),
  C('tempura', 'Tempuras', 'entree', 'tempura', 12, { indice: '1, 5, 10' }),
  C('sashimi', 'Sashimis', 'entree', 'sashimi', 12, { indice: '0, 6, 13' }),
  C('pudding', 'Puddings', 'dessert', 'flan', 24, { fin: true, aide: 'icônes', indice: 'à la fin' }),
  C('jetons', 'Jetons', 'special', 'jetons', 12, { fin: true, derniere: true, aide: 'restants', indice: '1 pt les deux' })];
const ORDRE = ['rouleau', 'entree', 'special', 'dessert'];
// Le menu d'une partie, rangé dans l'ordre des familles (et non dans l'ordre où il a été composé).
const menuDe = (detail) => (Array.isArray(detail?.menu) ? Object.keys(TUILES).filter((t) => detail.menu.includes(t)) : []);

// Les cases à compter pour un menu, dans l'ordre de l'écran : sushis, maki, hors-d'œuvre, suppléments, dessert.
export function casesDuMenu(menu) {
  const tuiles = ORDRE.flatMap((famille) => Object.keys(TUILES).filter((t) => menu.includes(t) && TUILES[t].famille === famille));
  const sushis = menu.includes('wasabi') ? [...NIGIRI, ...NIGIRI_WASABI] : NIGIRI;
  return [...sushis, ...tuiles.flatMap((t) => CASES[t] ?? [])];
}

// Message si le menu ne convient pas (une tuile de trop ou de moins, une carte interdite à cette tablée), sinon null.
export function menuRefuse(menu, nbJoueurs) {
  for (const [famille, { nom, nb }] of Object.entries(FAMILLES)) {
    const choisies = menu.filter((t) => TUILES[t]?.famille === famille).length;
    if (choisies !== nb) return `${nom} : ${nb > 1 ? `choisis-en ${nb}` : 'choisis-en un'} (${choisies} pour l’instant).`;
  }
  const interdite = menu.find((t) => (TUILES[t].mini && nbJoueurs < TUILES[t].mini) || (TUILES[t].maxi && nbJoueurs > TUILES[t].maxi));
  if (interdite) return TUILES[interdite].mini ? `« ${TUILES[interdite].nom} » ne se joue pas à deux.` : `« ${TUILES[interdite].nom} » ne se joue pas à plus de six.`;
  return null;
}

const n = (cartes, cle) => (nombre(cartes?.[cle]) ? cartes[cle] : 0);
const GYOZA = [0, 1, 3, 6, 10, 15];
const FRUIT = [-2, 0, 1, 3, 6, 10];
const ONIGIRI = [0, 1, 4, 9, 16];
// Points d'une majorité. « partage » (Sushi Go!) : les ex æquo se partagent les points d'une place, et une égalité
// en tête supprime la deuxième place. Sinon (Party) : chaque ex æquo marque les points entiers, les places suivent.
function majorite(valeurs, paliers, partage) {
  const points = Object.fromEntries(Object.keys(valeurs).map((id) => [id, 0]));
  const niveaux = [...new Set(Object.values(valeurs).filter((v) => v > 0))].sort((a, b) => b - a);
  let place = 0;
  for (const niveau of niveaux) {
    if (place >= paliers.length) break;
    const ex = Object.keys(valeurs).filter((id) => valeurs[id] === niveau);
    for (const id of ex) points[id] = partage ? Math.floor(paliers[place] / ex.length) : paliers[place];
    place += partage ? ex.length : 1;
  }
  return points;
}
// Le plus et le moins (temaki, flan) : +points au plus, -points au moins (personne à deux joueurs).
function plusEtMoins(valeurs, points, partage) {
  const ids = Object.keys(valeurs);
  const res = Object.fromEntries(ids.map((id) => [id, 0]));
  const maxi = Math.max(...ids.map((id) => valeurs[id]));
  const mini = Math.min(...ids.map((id) => valeurs[id]));
  if (maxi === mini) return res; // tout le monde à égalité (ou personne n'en a) : personne ne marque
  const premiers = ids.filter((id) => valeurs[id] === maxi);
  const derniers = ids.filter((id) => valeurs[id] === mini);
  for (const id of premiers) res[id] += partage ? Math.floor(points / premiers.length) : points;
  if (ids.length > 2) for (const id of derniers) res[id] -= partage ? Math.floor(points / derniers.length) : points;
  return res;
}

function sushi({ id, nom, joueurs, party, des = false }) {
  // Les cases à compter : celles du menu, ou celles, fixes, de Sushi Roll.
  const casesDe = (detail) => (des ? CASES_ROLL : casesDuMenu(menuDe(detail)));
  const regle = {
    id, nom, joueurs, mot: 'manche', nbManches: 3, party, des,
    libelleFinal: des ? 'Puddings et jetons, comptés à la fin' : party ? 'Desserts, comptés à la fin' : 'Flans, comptés à la fin',
    optionsDe: (detail) => (party ? { menu: menuDe(detail) } : {}),
    // Sushi Go! : le menu classique, fixé. Party : le menu de la dernière partie est proposé, à confirmer sur l'écran du menu.
    reglage: ({ menu } = {}) => (des ? {} : party ? { menu: Array.isArray(menu) ? menu.filter((t) => Object.hasOwn(TUILES, t)) : [], menuFixe: false } : { menu: MENU_CLASSIQUE, menuFixe: true }),
    menu: menuDe,
    cases: casesDe,

    nouvelleDonne: () => ({ cartes: {} }),
    vide: (donne) => !Object.values(donne.cartes ?? {}).some((c) => Object.values(c ?? {}).some((v) => nombre(v) && v > 0)),

    manque(donne, partie, nomDe = (x) => x) {
      const ids = partie.participants.map((p) => p.id);
      if (party && !partie.detail?.menuFixe) return 'Choisis d’abord le menu de la partie.';
      const cases = casesDe(partie.detail);
      for (const pid of ids) {
        const cartes = donne.cartes?.[pid] ?? {};
        const trop = cases.find((c) => n(cartes, c.cle) > c.max || n(cartes, c.cle) < 0 || !Number.isInteger(n(cartes, c.cle)));
        if (trop) return `${trop.nom} : ${trop.max} au plus pour ${nomDe(pid)}.`;
        if (!cases.some((c) => n(cartes, c.cle) > 0)) return `Compte les ${des ? 'dés' : 'cartes'} de ${nomDe(pid)}.`;
        if (n(cartes, 'the') > 0 && n(cartes, 'serie') < n(cartes, 'the')) return `Thé : indique la plus grande série de ${nomDe(pid)} (ses cartes Thé comptent).`;
      }
      if (ids.some((pid) => n(donne.cartes?.[pid], 'soja') > 0) && ids.some((pid) => n(donne.cartes?.[pid], 'couleurs') < 1)) return 'Sauce soja : compte les couleurs de chaque joueur.';
      return null;
    },

    // Points d'une manche, joueur par joueur : { total, parts: [[libellé, points, précision], …] }. Ne plante pas sur une manche incomplète.
    comptes(donne, partie) {
      const ids = partie.participants.map((p) => p.id);
      const menu = menuDe(partie.detail);
      // Seules les cases du menu comptent : une carte saisie avant un changement de menu est ignorée.
      const cles = new Set(casesDe(partie.detail).map((c) => c.cle));
      const cartes = (pid) => Object.fromEntries(Object.entries(donne.cartes?.[pid] ?? {}).filter(([cle]) => cles.has(cle)));
      const de = (cle) => Object.fromEntries(ids.map((pid) => [pid, n(cartes(pid), cle)]));
      const makis = des ? majorite(de('maki'), [6, 3], false) : menu.includes('maki') ? majorite(de('maki'), party && ids.length >= 6 ? [6, 4, 2] : [6, 3], !party) : null;
      const temakis = menu.includes('temaki') ? plusEtMoins(de('temaki'), 4, false) : null;
      const avecEdamame = ids.filter((pid) => n(cartes(pid), 'edamame') > 0);
      const couleurs = de('couleurs');
      const plusDeCouleurs = Math.max(...Object.values(couleurs));
      const res = {};
      for (const pid of ids) {
        const c = cartes(pid);
        const parts = [];
        const ajouter = (libelle, points, precision = null) => { parts.push([libelle, points, precision]); };
        const nigiri = n(c, 'omelette') + 2 * n(c, 'saumon') + 3 * n(c, 'calamar') + 3 * n(c, 'omelette3') + 6 * n(c, 'saumon3') + 9 * n(c, 'calamar3');
        if (nigiri) ajouter('sushis', nigiri);
        if (makis && n(c, 'maki')) ajouter('makis', makis[pid], makis[pid] === 6 ? 'le plus d’icônes' : makis[pid] ? null : 'pas assez d’icônes');
        if (temakis && (temakis[pid] || n(c, 'temaki'))) ajouter('temaki', temakis[pid], temakis[pid] > 0 ? 'le plus' : temakis[pid] < 0 ? 'le moins' : null);
        if (n(c, 'california')) ajouter('california', n(c, 'california'));
        if (des) {
          // Sushi Roll : des séries de trois dés, le reste ouvre une nouvelle série.
          if (n(c, 'ravioli')) ajouter('raviolis', parSeries(n(c, 'ravioli'), SERIES.ravioli));
          if (n(c, 'tempura')) ajouter('tempura', parSeries(n(c, 'tempura'), SERIES.tempura));
          if (n(c, 'sashimi')) ajouter('sashimis', parSeries(n(c, 'sashimi'), SERIES.sashimi), n(c, 'sashimi') < 2 ? 'il en faut 2' : null);
          res[pid] = { total: parts.reduce((s, [, v]) => s + v, 0), parts };
          continue;
        }
        if (n(c, 'tempura')) ajouter('tempura', Math.floor(n(c, 'tempura') / 2) * 5, n(c, 'tempura') < 2 ? 'il en faut 2' : null);
        if (n(c, 'sashimi')) ajouter('sashimis', Math.floor(n(c, 'sashimi') / 3) * 10, n(c, 'sashimi') < 3 ? 'il en faut 3' : null);
        if (n(c, 'gyoza')) ajouter('gyoza', GYOZA[Math.min(5, n(c, 'gyoza'))]);
        if (n(c, 'anguille')) ajouter('anguille', n(c, 'anguille') === 1 ? -3 : 7);
        if (n(c, 'tofu')) ajouter('tofu', [0, 2, 6][n(c, 'tofu')] ?? 0, n(c, 'tofu') > 2 ? 'trois, c’est trop' : null);
        const formes = ['rond', 'triangle', 'carre', 'rectangle'].map((f) => n(c, f));
        if (formes.some((v) => v)) {
          let points = 0;
          for (let k = 1; k <= Math.max(...formes); k += 1) points += ONIGIRI[formes.filter((v) => v >= k).length];
          ajouter('onigiri', points);
        }
        if (n(c, 'edamame')) {
          const autres = Math.min(4, avecEdamame.filter((x) => x !== pid).length);
          ajouter('edamame', n(c, 'edamame') * autres, `${autres} adversaire${autres > 1 ? 's' : ''} en ${autres > 1 ? 'ont' : 'a'}`);
        }
        if (n(c, 'miso')) ajouter('soupe miso', 3 * n(c, 'miso'));
        if (n(c, 'the')) ajouter('thé', n(c, 'the') * n(c, 'serie'));
        if (n(c, 'soja')) ajouter('sauce soja', couleurs[pid] === plusDeCouleurs && plusDeCouleurs > 0 ? 4 * n(c, 'soja') : 0, couleurs[pid] === plusDeCouleurs && plusDeCouleurs > 0 ? 'le plus de couleurs' : 'pas le plus de couleurs');
        if (n(c, 'emporter')) ajouter('à emporter', 2 * n(c, 'emporter'));
        res[pid] = { total: parts.reduce((s, [, v]) => s + v, 0), parts };
      }
      return res;
    },

    marque(donne, partie, nomDe = (x) => x) {
      const comptes = this.comptes(donne, partie);
      const ids = partie.participants.map((p) => p.id);
      return {
        points: Object.fromEntries(ids.map((pid) => [pid, comptes[pid].total])),
        comptes,
        titre: ids.map((pid) => `${nomDe(pid)} ${comptes[pid].total}`).join(', '),
        lignes: ids.map((pid) => `${nomDe(pid)} : ${comptes[pid].parts.map(([libelle, v]) => `${libelle} ${String(v).replace('-', '−')}`).join(', ') || 'rien'}`),
        court: des ? 'Dés de la manche' : 'Cartes de la manche',
      };
    },

    // Desserts gardés par chacun sur les manches jouées : { pid: { flan, glace, pasteque, ananas, orange } }.
    // Sushi Roll : { pid: { pudding, jetons } } ; les jetons sont ceux de la dernière manche jouée.
    desserts(partie) {
      const ids = partie.participants.map((p) => p.id);
      if (des) {
        const jouees = (partie.detail?.donnes ?? []).filter((donne) => !regle.vide(donne));
        const derniere = jouees[jouees.length - 1];
        return Object.fromEntries(ids.map((pid) => [pid, { pudding: jouees.reduce((s, donne) => s + n(donne.cartes?.[pid], 'pudding'), 0), jetons: n(derniere?.cartes?.[pid], 'jetons') }]));
      }
      const cles = ['flan', 'glace', 'pasteque', 'ananas', 'orange'];
      const res = Object.fromEntries(ids.map((pid) => [pid, Object.fromEntries(cles.map((cle) => [cle, 0]))]));
      const auMenu = new Set(casesDuMenu(menuDe(partie.detail)).map((c) => c.cle));
      for (const donne of partie.detail?.donnes ?? []) for (const pid of ids) for (const cle of cles) if (auMenu.has(cle)) res[pid][cle] += n(donne.cartes?.[pid], cle);
      return res;
    },
    // Points des desserts, comptés une seule fois, à la fin.
    final(partie) {
      const ids = partie.participants.map((p) => p.id);
      const menu = menuDe(partie.detail);
      const desserts = this.desserts(partie);
      const points = Object.fromEntries(ids.map((pid) => [pid, 0]));
      if (des) {
        const puddings = plusEtMoins(Object.fromEntries(ids.map((pid) => [pid, desserts[pid].pudding])), 6, false);
        for (const pid of ids) points[pid] += puddings[pid] + Math.floor(desserts[pid].jetons / 2);
        return points;
      }
      if (menu.includes('flan')) {
        const flans = plusEtMoins(Object.fromEntries(ids.map((pid) => [pid, desserts[pid].flan])), 6, !party);
        for (const pid of ids) points[pid] += flans[pid];
      }
      if (menu.includes('glace')) for (const pid of ids) points[pid] += Math.floor(desserts[pid].glace / 4) * 12;
      if (menu.includes('fruits')) for (const pid of ids) for (const sorte of ['pasteque', 'ananas', 'orange']) points[pid] += FRUIT[Math.min(5, desserts[pid][sorte])];
      return points;
    },
    // Départage : le plus de cartes dessert (pour les fruits, on ne connaît que les icônes : elles en tiennent lieu).
    departage(partie) {
      const desserts = this.desserts(partie);
      if (des) return Object.fromEntries(Object.entries(desserts).map(([pid, d]) => [pid, d.pudding]));
      return Object.fromEntries(Object.entries(desserts).map(([pid, d]) => [pid, d.flan + d.glace + d.pasteque + d.ananas + d.orange]));
    },

    rappel: des ? [
      'Trois manches. À chaque manche, compte tes dés par sorte : l’app applique les barèmes.',
      'Makis : compte les icônes. Le plus d’icônes marque 6 points, le deuxième 3 ; chaque ex æquo marque les points entiers, et une égalité en tête laisse la deuxième place.',
      'Nigiris : omelette 1, saumon 2, calamar 3 ; le triple sur un wasabi. Un wasabi seul ne vaut rien.',
      'Raviolis 2, 4, 8 ; tempuras 1, 5, 10 ; sashimis 0, 6, 13 pour un, deux, trois dés, puis une nouvelle série commence. Exemple : 4 tempuras et 2 sashimis font 17.',
      'Puddings, à la fin : compte les icônes à chaque manche. Le plus de puddings gagne 6 points, le moins en perd 6, zéro compris (pas de malus à deux joueurs) ; chaque ex æquo marque ou perd les points entiers.',
      'Jetons Menu et Baguettes restants, à la dernière manche : 1 point par deux jetons. Égalité finale : le plus de puddings.',
    ] : party ? [
      'Trois manches. À chaque manche, compte tes cartes par sorte : l’app applique les barèmes. Les ex æquo marquent tous les points entiers.',
      'Sushis : omelette 1, saumon 2, calamar 3 ; le triple sur un wasabi. Makis : le plus d’icônes 6 points, le deuxième 3 (à 6 joueurs et plus : 6, 4 et 2). Temaki : le plus 4 points, le moins 4 de moins (pas de malus à deux). California : 8, 5 ou 2 points selon sa place.',
      'Tempura : 5 par paire. Sashimis : 10 par trio. Gyoza : 1, 3, 6, 10, 15. Anguille : une seule 3 de moins, deux et plus 7. Tofu : un 2, deux 6, trois et plus 0. Onigiri : 1, 4, 9 ou 16 selon le nombre de formes différentes. Edamame : 1 point par adversaire qui en a. Soupe miso : 3.',
      'Thé : 1 point par carte de ta plus grande série de même couleur. Sauce soja : 4 points si tu as le plus de couleurs différentes. Boîte à emporter : 2 points par carte retournée. Une commande spéciale se compte comme la carte copiée.',
      'Desserts, à la fin : flan, le plus 6 points, le moins 6 de moins ; glace matcha, 12 par quatre ; fruits, par sorte : aucun 2 de moins, un 0, deux 1, trois 3, quatre 6, cinq et plus 10. Égalité finale : le plus de cartes dessert.',
    ] : [
      'Trois manches. À chaque manche, compte tes cartes par sorte : l’app applique les barèmes.',
      'Makis : compte les icônes. Le plus d’icônes marque 6 points, le deuxième 3 ; les ex æquo se partagent les points, et une égalité en tête supprime la deuxième place.',
      'Tempura : 5 points par paire. Sashimis : 10 par trio. Gyoza : 1, 3, 6, 10, 15 points pour 1 à 5 et plus.',
      'Sushis : omelette 1, saumon 2, calamar 3 ; le triple quand il est posé sur un wasabi. Un wasabi seul et les baguettes ne valent rien.',
      'Flans, à la fin : le plus de flans gagne 6 points, le moins en perd 6 (pas de malus à deux joueurs) ; les ex æquo se partagent les points. Égalité finale : le plus de flans.',
    ],
  };
  return jeuDeDonnes(regle);
}

export const sushiGo = sushi({ id: 'sushi-go', nom: 'Sushi Go!', joueurs: [2, 5], party: false });
export const sushiGoParty = sushi({ id: 'sushi-go-party', nom: 'Sushi Go Party!', joueurs: [2, 8], party: true });
export const sushiRoll = sushi({ id: 'sushi-roll', nom: 'Sushi Roll', joueurs: [2, 5], party: false, des: true });
