// Étape 12, famille 7 : trois formes singulières, décrites pour le socle des portefeuilles (js/jeux/portefeuille.js,
// réglages « bonus », « hors », « gagnants », « sort », « controle ») et jouées par l'écran js/ecrans/portefeuille.js.
// Tests : tests/singuliers.test.js. Règles relues sur rulespal.com le 1er janvier 2027 ; ce qui n'a pas pu être vérifié
// est listé dans le document du projet « non vérifié ».
//
// - QE : points des compagnies, mises à zéro, nationalisation, monopoles et diversification ; le moins dépensier
//   reçoit une prime, le plus dépensier est éliminé.
// - Cléopâtre et la Société des Architectes : les talents ; le plus corrompu est livré au crocodile.
// - New Angeles : on ne gagne pas au plus gros capital, mais en dépassant le rival de sa carte secrète ; plusieurs
//   joueurs gagnent, ou aucun si la menace atteint 25.
// - Fire in the Lake et Liberty or Death (série COIN) : on tape les valeurs du plateau, chacun prend sa ou ses
//   factions ; l'app calcule la marge de victoire de chaque faction par sa formule. Une faction sans joueur qui a la
//   meilleure marge fait perdre tout le monde. Tests : tests/coin.test.js.
import { portefeuille } from './portefeuille.js';

const somme = (liste) => liste.reduce((s, v) => s + v, 0);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Un très grand nombre, court (sur une tuile) : 12,5 k ; 3,2 M ; 1,5 Md ; au-delà, une puissance de dix (3,2e12).
// Tronqué, jamais arrondi au-dessus.
export function ecritGrand(n) {
  if (n < 10000) return String(n);
  const court = (v) => String(v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10).replace('.', ',');
  if (n >= 1e12) { const e = String(n).length - 1; return `${court(n / 10 ** e)}e${e}`; }
  const [palier, unite] = n >= 1e9 ? [1e9, 'Md'] : n >= 1e6 ? [1e6, 'M'] : [1e3, 'k'];
  return `${court(n / palier)} ${unite}`;
}
// Le même nombre en entier, par tranches de trois chiffres (espace insécable).
export const enClair = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

// --- QE ---
// À cinq joueurs, un secteur de plus (l'État) et d'autres barèmes.
const CINQ = (n) => n === 5;
const NATION = (n) => (CINQ(n) ? [0, 3, 6, 10] : [0, 1, 3, 6, 10]);
const MONOPOLE = (n) => (CINQ(n) ? [0, 0, 6, 10, 16] : [0, 0, 3, 6, 10]);
const DIVERS = (n) => (CINQ(n) ? { 3: 8, 4: 12, 5: 17 } : { 3: 4, 4: 8 });
const PRIME_MOINS = (n) => (CINQ(n) ? 7 : 6);
const auBareme = (bareme, n) => bareme[Math.min(n, bareme.length - 1)];

// Diversification : on range ses compagnies (jeton compris) en séries de secteurs tous différents ; chaque série
// marque selon sa taille. « comptes » : le nombre de compagnies par secteur ; on cherche la meilleure répartition.
export function diversification(comptes, bareme) {
  const tailles = Object.keys(bareme).map(Number).sort((a, b) => b - a);
  const vu = new Map();
  const meilleur = (reste) => {
    const cle = [...reste].sort((a, b) => b - a).join(',');
    if (vu.has(cle)) return vu.get(cle);
    const presents = reste.map((n, i) => (n > 0 ? i : -1)).filter((i) => i >= 0);
    let max = 0;
    for (const taille of tailles) {
      if (presents.length < taille) continue;
      for (const choix of combinaisons(presents, taille)) {
        const suite = reste.map((n, i) => (choix.includes(i) ? n - 1 : n));
        max = Math.max(max, bareme[taille] + meilleur(suite));
      }
    }
    vu.set(cle, max);
    return max;
  };
  return meilleur(comptes);
}
function combinaisons(liste, k) {
  if (k === 0) return [[]];
  if (liste.length < k) return [];
  const [tete, ...reste] = liste;
  return [...combinaisons(reste, k - 1).map((c) => [tete, ...c]), ...combinaisons(reste, k)];
}

const SECTEURS = [
  { id: 'agriculture', court: 'Agricole', nom: 'Agriculture', couleur: '#6FA84A' },
  { id: 'logement', court: 'Logement', nom: 'Logement', couleur: '#D9873A' },
  { id: 'finance', court: 'Finance', nom: 'Finance', couleur: '#E8C24A' },
  { id: 'industrie', court: 'Industrie', nom: 'Industrie', couleur: '#5F86B8' },
  { id: 'etat', court: 'État', nom: 'État', couleur: '#B8B8C8', si: CINQ },
];
const depenseDe = (partie, id, jeu) => jeu.nombre(partie.detail, id, 'depense');
// Les dépenses de tous, ou null tant qu'il en manque une : ni prime ni élimination avant.
function depenses(partie, jeu) {
  const table = idsDe(partie).map((id) => [id, depenseDe(partie, id, jeu)]);
  return table.some(([, n]) => n === null) ? null : table;
}
const aLExtreme = (partie, jeu, choisir) => {
  const table = depenses(partie, jeu);
  if (!table) return [];
  const borne = choisir(...table.map(([, n]) => n));
  return table.filter(([, n]) => n === borne).map(([id]) => id);
};

export const qe = portefeuille({
  id: 'qe', nom: 'QE', joueurs: [3, 5],
  cours: { fixe: 1 },
  parts: { nom: 'compagnie', max: 4 },
  main: { titre: 'Bilan', manque: 'le bilan' },
  colonnes: 4,
  colonnesLignes: 3,
  titres: SECTEURS,
  // Monopoles : par secteur, 2, 3 ou 4 compagnies (jeton compris) marquent selon le barème de la tablée.
  partage: (valeur, portes) => ({ gains: Object.fromEntries(portes.map((p) => [p.id, auBareme(MONOPOLE(portes.length), p.unites)])), reste: 0 }),
  lignes: [
    { id: 'compagnies', nom: 'Compagnies', regle: 'Points imprimés', max: 99 },
    { id: 'zeros', nom: 'Mises à zéro', regle: '2 points chacune', fois: 2, max: 5 },
    { id: 'nation', nom: 'Sa nation', regle: 'Ses tuiles', bareme: NATION, max: 4 },
    { id: 'jeton', nom: 'Jeton', regle: 'Secteur caché', appui: 1, titre: 'Son jeton Secteur' },
    { id: 'depense', nom: 'Dépensé', regle: 'Ses enchères', muet: true, exige: true, max: 999999999999999, manque: 'le total dépensé',
      ecrit: ecritGrand, clair: enClair, aide: (n) => (n === null ? 'Total des enchères gagnées' : enClair(n)) },
  ],
  bonus(partie, id, jeu) {
    const n = partie.participants.length;
    const d = partie.detail;
    const divers = diversification(jeu.titres(d).map((t) => jeu.unites(d, id, t.id)), DIVERS(n));
    return [
      divers ? { nom: 'Diversification', points: divers } : null,
      aLExtreme(partie, jeu, Math.min).includes(id) ? { nom: 'Le moins dépensé', points: PRIME_MOINS(n) } : null,
    ].filter(Boolean);
  },
  fin: { phrase: 'le plus dépensier est éliminé' },
  hors: (partie, jeu) => aLExtreme(partie, jeu, Math.max),
  sort: (partie, id, jeu) => (jeu.hors(partie).includes(id) ? 'Éliminé : a le plus dépensé' : null),
  // Égalité de points : le moins dépensé l'emporte.
  departage: { par: 'calcul', critere: (partie, id, jeu) => -(depenseDe(partie, id, jeu) ?? 0) },
  textes: { aideMain: 'Points, secteurs, dépenses', parts: 'Compagnies par secteur', sansPrix: '', prix: () => '' },
  rappel: [
    'Pour chaque joueur : les points imprimés sur ses compagnies, ses mises à zéro (2 points chacune, une par manche au plus), ses tuiles de sa propre nation, son jeton Secteur, ses compagnies par secteur, et le total de ses enchères gagnées. L’app fait le reste.',
    'Nationalisation : 1, 3, 6 ou 10 points pour 1 à 4 tuiles de sa nation. Monopoles : 3, 6 ou 10 points pour 2, 3 ou 4 compagnies d’un même secteur. Diversification : 4 points par série de 3 secteurs différents, 8 par série de 4. Le jeton Secteur compte comme une compagnie de plus pour les monopoles et la diversification.',
    'À cinq joueurs, un secteur de plus (l’État) et d’autres barèmes : nationalisation 3, 6 et 10 ; monopoles 6, 10 et 16 ; diversification 8, 12 et 17 pour 3, 4 et 5 secteurs.',
    'Un total trop long pour le pavé (plus de quinze chiffres) ? Retire les mêmes zéros à tout le monde : seul l’ordre compte.',
    'Le moins dépensé reçoit 6 points (7 à cinq joueurs), chacun à égalité. Le plus dépensé est éliminé, quel que soit son score, tous les ex æquo avec lui. Égalité de points : le moins dépensé gagne.',
  ],
});

// --- Cléopâtre et la Société des Architectes ---
// Corruption finale : les amulettes de sa pyramide, une de plus par carte corrompue restée en main, une de moins par
// case de ses sanctuaires (celle de la statue comprise). Jamais moins que zéro.
const corruption = (detail, id, jeu) => Math.max(0, (jeu.nombre(detail, id, 'amulettes') ?? 0) + (jeu.nombre(detail, id, 'cartes') ?? 0) - (jeu.nombre(detail, id, 'sanctuaires') ?? 0));
function crocodile(partie, jeu) {
  const table = idsDe(partie).map((id) => [id, corruption(partie.detail, id, jeu)]);
  const max = Math.max(0, ...table.map(([, n]) => n));
  return max > 0 ? table.filter(([, n]) => n === max).map(([id]) => id) : [];
}

export const cleopatre = portefeuille({
  id: 'cleopatre-et-la-societe-des-architectes', nom: 'Cléopâtre et la Société des Architectes', joueurs: [3, 5],
  cours: { fixe: 1 },
  sortes: [],
  titres: [],
  main: { titre: 'Trésor', manque: 'le trésor' },
  colonnesLignes: 3,
  corruption,
  lignes: [
    { id: 'talents', nom: 'Talents', regle: '1 point chacun', max: 999, exige: true, manque: 'les talents' },
    { id: 'marchands', nom: 'Marchands', regle: '3 points chacun', fois: 3, max: 9 },
    { id: 'amulettes', nom: 'Amulettes', regle: 'Sa pyramide', muet: true, max: 99, aide: () => 'Cachées sous sa pyramide' },
    { id: 'cartes', nom: 'Cartes', regle: 'Corrompues', muet: true, max: 20, aide: () => 'En main : + 1 amulette' },
    { id: 'sanctuaires', nom: 'Sanctuaires', regle: 'Statue comprise', muet: true, max: 30, aide: () => '− 1 amulette par case' },
  ],
  fin: { phrase: 'le plus corrompu est éliminé' },
  hors: crocodile,
  sort(partie, id, jeu) {
    const n = corruption(partie.detail, id, jeu);
    if (!n) return null;
    return jeu.hors(partie).includes(id) ? `Livré au crocodile : ${pluriel(n, 'amulette')}` : `Corruption : ${pluriel(n, 'amulette')}`;
  },
  // Égalité de talents : le moins d'amulettes restantes.
  departage: { par: 'calcul', critere: (partie, id, jeu) => -corruption(partie.detail, id, jeu) },
  textes: { aideMain: 'Talents, puis corruption', sansPrix: '', prix: () => '' },
  rappel: [
    'La partie s’arrête quand cinq des six catégories d’éléments du palais sont entièrement bâties. Chacun défausse sa main, puis révèle les amulettes cachées sous sa pyramide.',
    'Pour chaque joueur : ses talents, ses marchands du Nil gardés (3 points chacun), ses amulettes, ses cartes corrompues restées en main (une amulette de plus chacune) et les cases de ses sanctuaires, celle de la statue comprise (une amulette de moins chacune).',
    'Le crocodile : qui garde le plus d’amulettes est éliminé, quel que soit son trésor, tous les ex æquo avec lui ; personne si nul n’en garde.',
    'Parmi les autres, le plus de talents gagne. Égalité : le moins d’amulettes restantes.',
  ],
});

// --- New Angeles ---
const SOCIETES = [
  { id: 'jinteki', nom: 'Jinteki', court: 'JIN' },
  { id: 'haas', nom: 'Haas-Bioroid', court: 'HB' },
  { id: 'melange', nom: 'Melange Mining', court: 'MM' },
  { id: 'weyland', nom: 'Weyland', court: 'WEY' },
  { id: 'globalsec', nom: 'Globalsec', court: 'GS' },
  { id: 'nbn', nom: 'NBN', court: 'NBN' },
];
const FEDERALISTE = { id: 'federaliste', nom: 'Fédéraliste', court: 'FÉD' };
const MENACE = 25;
const nomSociete = (id) => SOCIETES.find((s) => s.id === id)?.nom ?? '';
// Ce que l'on sait d'un joueur : son capital, sa société, la société de sa carte Rival.
function dossier(partie, id, jeu) {
  const d = partie.detail;
  return { capital: jeu.nombre(d, id, 'capital'), societe: jeu.jetons(d, id, 'societe')[0] ?? null, rival: jeu.jetons(d, id, 'rival')[0] ?? null };
}
// Son sort, ou null tant qu'il manque de quoi le dire : { gagne, motif }.
function verdict(partie, id, jeu) {
  const ids = idsDe(partie);
  const menace = jeu.cours(partie.detail, 'menace');
  const moi = dossier(partie, id, jeu);
  if (menace === null || moi.capital === null || !moi.rival) return null;
  if (menace >= MENACE) {
    if (moi.rival !== FEDERALISTE.id) return { gagne: false, motif: `la menace est à ${MENACE}` };
    return moi.capital >= MENACE ? { gagne: true, motif: `fédéraliste, la menace est à ${MENACE}` } : { gagne: false, motif: `fédéraliste, mais moins de ${MENACE} de capital` };
  }
  if (moi.rival === FEDERALISTE.id) return { gagne: false, motif: `fédéraliste, la menace n’a pas atteint ${MENACE}` };
  const autres = ids.filter((autre) => autre !== id).map((autre) => dossier(partie, autre, jeu));
  if (moi.rival === moi.societe) {
    // Sa propre société : plus de capital que trois autres joueurs au moins, deux dans une partie à quatre.
    if (autres.some((a) => a.capital === null)) return null;
    const battus = autres.filter((a) => a.capital < moi.capital).length;
    const requis = ids.length === 4 ? 2 : 3;
    return battus >= requis ? { gagne: true, motif: `sa propre société, plus de capital que ${pluriel(battus, 'joueur')}` }
      : { gagne: false, motif: `sa propre société, plus de capital que ${pluriel(battus, 'joueur')}, il en fallait ${requis}` };
  }
  const cible = autres.find((a) => a.societe === moi.rival);
  if (!cible || cible.capital === null) return null;
  const compare = `${nomSociete(moi.rival)} (${moi.capital} contre ${cible.capital})`;
  return moi.capital > cible.capital ? { gagne: true, motif: `plus de capital que ${compare}` } : { gagne: false, motif: `pas plus de capital que ${compare}` };
}

export const newAngeles = portefeuille({
  id: 'new-angeles', nom: 'New Angeles', joueurs: [4, 6],
  cours: { nom: 'Menace', max: MENACE, exige: true, manque: 'la menace' },
  sortes: [],
  titres: [{ id: 'menace', court: 'Menace', nom: 'Menace', regle: 'Défaite à 25' }],
  main: { titre: 'Dossier', manque: 'le dossier' },
  colonnesLignes: 3,
  colonnesTable: 3,
  lignes: [
    { id: 'capital', nom: 'Capital', regle: 'Sur la piste', max: 999, exige: true, manque: 'le capital' },
    { id: 'societe', nom: 'Société', regle: 'Celle qu’il joue', seul: true, unique: true, exige: true, muet: true, jetons: SOCIETES, manque: 'la société', titre: 'La société qu’il joue' },
    { id: 'rival', nom: 'Rival', regle: 'Sa carte secrète', seul: true, unique: true, exige: true, muet: true, jetons: [...SOCIETES, FEDERALISTE], manque: 'la carte Rival', titre: 'Sa carte Rival montre', chez: 'carte' },
  ],
  fin: { plusieurs: true, phrase: 'chacun contre son rival' },
  gagnants: (partie, jeu) => idsDe(partie).filter((id) => verdict(partie, id, jeu)?.gagne),
  sort(partie, id, jeu) { const v = verdict(partie, id, jeu); return v ? `${v.gagne ? 'Gagne' : 'Perd'} : ${v.motif}` : null; },
  // Une carte Rival désigne toujours une société en jeu (les autres cartes restent dans la boîte).
  controle(partie, jeu) {
    const jouees = idsDe(partie).map((id) => dossier(partie, id, jeu).societe);
    const orpheline = idsDe(partie).map((id) => dossier(partie, id, jeu).rival).find((r) => r && r !== FEDERALISTE.id && !jouees.includes(r));
    return orpheline ? `Une carte Rival montre ${nomSociete(orpheline)}, que personne ne joue.` : null;
  },
  textes: { table: 'Ville', titreTable: 'La menace sur la ville', aideTable: 'De 0 à 25', aideMain: 'Capital, société, rival',
    sansPrix: '', prix: () => '', jeton: (j) => j.court, sousJeton: (j) => j.nom },
  rappel: [
    'La partie s’arrête au troisième tour de demande, une fois la demande payée ; chacun révèle alors sa carte Rival. Dans l’onglet Ville, tape où en est la menace ; puis, pour chaque joueur, son capital, sa société et ce que montre sa carte Rival.',
    'On ne gagne pas en ayant le plus de capital : chacun gagne s’il en a plus que la société de sa carte Rival. Une égalité ne suffit pas. Plusieurs joueurs peuvent donc gagner, et un au moins perd.',
    'Si la carte montre sa propre société, il faut avoir plus de capital que trois autres joueurs au moins (deux dans une partie à quatre).',
    'Si la menace atteint 25, tout s’arrête : tous perdent, sauf le Fédéraliste s’il a au moins 25 de capital. Sans cela, le Fédéraliste ne gagne pas.',
  ],
});

// --- Fire in the Lake et Liberty or Death (série COIN) ---
// Chaque faction a sa marge de victoire, calculée par sa propre formule à partir des valeurs lues sur le plateau.
// « valeurs » : { soutien: 30, ... } ; une marge reste null tant qu'une de ses valeurs manque.
const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const marge = (valeurs, calcul) => (valeurs.every((x) => typeof x === 'number' && Number.isFinite(x)) ? calcul(...valeurs) : null);

export const margesFire = (v) => ({
  us: marge([v.soutien, v.dispo], (soutien, dispo) => soutien + dispo - 50),
  arvn: marge([v.coin, v.patronage], (coin, patronage) => coin + patronage - 50),
  nva: marge([v.nva, v.basesNva], (controle, bases) => controle + bases - 18),
  vc: marge([v.opposition, v.basesVc], (opposition, bases) => opposition + bases - 35),
});
// La marge des Français attend aussi de savoir si le traité d'alliance est signé : sans lui, ils finissent derniers.
export const margesLiberty = (v) => ({
  britanniques: marge([v.soutien, v.opposition, v.pertesBrit, v.pertesReb], (s, o, brit, reb) => s - o + reb - brit),
  patriotes: marge([v.soutien, v.opposition, v.forts, v.villages], (s, o, forts, villages) => o - s + forts + 3 - villages),
  francais: marge([v.soutien, v.opposition, v.pertesBrit, v.pertesReb, v.traite], (s, o, brit, reb) => o - s + brit - reb),
  indiens: marge([v.soutien, v.opposition, v.forts, v.villages], (s, o, forts, villages) => s - o + villages - 3 - forts),
});

// Un jeu de la série. « regles » : id, nom, titres (les valeurs du plateau), factions [{ id, nom, court, le }] dans
// l'ordre du plateau, marges(valeurs), egalite (les factions dans l'ordre où elles l'emportent à égalité),
// derniers(valeurs) (les factions classées dernières quelle que soit leur marge), dernier et noteDernier (comment le
// dire), « long » d'une faction (son nom entier, sous son jeton), notes(valeurs, marges) → { faction: note } (ce qui se vérifie en cours de partie), textes, rappel.
function jeuCoin(regles) {
  const { factions, egalite } = regles;
  const faction = (id) => factions.find((f) => f.id === id);
  const priorite = (id) => egalite.length - egalite.indexOf(id);
  const camp = (partie, id, jeu) => jeu.jetons(partie.detail, id, 'factions');
  function lecture(partie, jeu) {
    const v = Object.fromEntries(jeu.titres(partie.detail).map((t) => [t.id, jeu.cours(partie.detail, t.id)]));
    return { v, m: regles.marges(v), bas: regles.derniers ? regles.derniers(v) : [],
      porteur: (f) => idsDe(partie).find((id) => camp(partie, id, jeu).includes(f)) ?? null };
  }
  // La faction qui compte pour un joueur : la plus faible de ses marges (une faction classée dernière d'office passe
  // sous toutes les autres) ; à marges égales, celle qui l'emporte à égalité. Null tant qu'une de ses marges manque.
  function compte(partie, id, jeu) {
    const { m, bas } = lecture(partie, jeu);
    const miennes = camp(partie, id, jeu);
    if (!miennes.length || miennes.some((f) => m[f] === null)) return null;
    const poids = (f) => (bas.includes(f) ? -Infinity : m[f]);
    const rangees = [...miennes].sort((a, b) => (poids(a) === poids(b) ? priorite(b) - priorite(a) : poids(a) - poids(b)));
    return { faction: rangees[0], marge: m[rangees[0]], dernier: bas.includes(rangees[0]), autre: rangees.length > 1 ? rangees.at(-1) : null };
  }
  // La faction sans joueur qui l'emporte (à égalité avec un joueur, elle passe devant), ou null.
  function intrus(partie, jeu) {
    const { m, bas, porteur } = lecture(partie, jeu);
    const comptes = idsDe(partie).map((id) => compte(partie, id, jeu));
    if (comptes.some((c) => c === null) || Object.values(m).some((x) => x === null)) return null;
    const libres = factions.filter((f) => porteur(f.id) === null && !bas.includes(f.id));
    if (!libres.length) return null;
    const meilleure = libres.reduce((a, b) => (m[b.id] > m[a.id] || (m[b.id] === m[a.id] && priorite(b.id) > priorite(a.id)) ? b : a));
    const joueurs = Math.max(-Infinity, ...comptes.filter((c) => !c.dernier).map((c) => c.marge));
    return m[meilleure.id] >= joueurs ? meilleure : null;
  }

  return portefeuille({
    id: regles.id, nom: regles.nom, joueurs: [1, 4],
    cours: { nom: 'Valeur', max: 99, exige: true, manque: 'une valeur du plateau' },
    sortes: [],
    titres: regles.titres,
    main: { titre: 'Faction', manque: 'la faction' },
    colonnesLignes: 1,
    colonnesTable: 4,
    lignes: [
      { id: 'factions', nom: 'Factions', regle: 'Une, ou deux', unique: true, exige: true, muet: true, manque: 'la faction', titre: 'Sa faction, ou ses deux',
        jetons: factions.map((f) => ({ id: f.id, nom: f.nom, court: f.court, long: f.long ?? f.nom })) },
    ],
    bonus(partie, id, jeu) { const c = compte(partie, id, jeu); return c ? [{ nom: `Marge : ${faction(c.faction).nom}`, points: c.marge }] : []; },
    hors: (partie, jeu) => idsDe(partie).filter((id) => compte(partie, id, jeu)?.dernier),
    gagnants: (partie, jeu) => (intrus(partie, jeu) ? [] : null),
    sort(partie, id, jeu) {
      const c = compte(partie, id, jeu);
      if (!c) return null;
      if (c.dernier) return regles.dernier;
      const devant = intrus(partie, jeu);
      if (devant) return `Battu par ${devant.le} (sans joueur)`;
      return c.autre ? `Compte la plus faible (${faction(c.autre).nom} ${signe(lecture(partie, jeu).m[c.autre])})` : null;
    },
    tableau(partie, jeu) {
      const { v, m, bas, porteur } = lecture(partie, jeu);
      const notes = regles.notes(v, m);
      return factions.filter((f) => m[f.id] !== null)
        .map((f) => ({ nom: f.nom, points: m[f.id], id: porteur(f.id), note: bas.includes(f.id) ? regles.noteDernier : notes[f.id] ?? null }));
    },
    fin: { phrase: 'la plus grande marge l’emporte' },
    // Égalité de marges : l'ordre de la règle.
    departage: { par: 'calcul', critere: (partie, id, jeu) => { const c = compte(partie, id, jeu); return c ? priorite(c.faction) : 0; } },
    textes: { table: 'Plateau', titreTable: 'Valeurs du plateau', aideTable: regles.aideTable, aideMain: 'Touche sa faction',
      sansPrix: '', prix: () => '', jeton: (j) => j.court, sousJeton: (j) => j.long },
    rappel: regles.rappel,
  });
}

// Couleurs des factions, prises de mémoire (non vérifiées). Noms courts des valeurs : neuf caractères au plus, ligne de
// règle de douze au plus, pour tenir sur quatre colonnes à 320 points.
const VERT_US = '#7E9A52';
const JAUNE_ARVN = '#E8C24A';
const ROUGE_NVA = '#C8453A';
const BLEU_VC = '#4A9BD9';
export const fireInTheLake = jeuCoin({
  id: 'fire-in-the-lake', nom: 'Fire in the Lake',
  titres: [
    { id: 'soutien', court: 'Soutien', nom: 'Soutien total', regle: 'Total', couleur: VERT_US },
    { id: 'dispo', court: 'Dispo. US', nom: 'Troupes et bases américaines disponibles', regle: 'Avec bases', couleur: VERT_US },
    { id: 'coin', court: 'COIN', nom: 'Population contrôlée par le COIN', regle: 'Population', couleur: JAUNE_ARVN },
    { id: 'patronage', court: 'Patronage', nom: 'Patronage', regle: 'De 0 à 75', couleur: JAUNE_ARVN, max: 75 },
    { id: 'nva', court: 'NVA', nom: 'Population contrôlée par la NVA', regle: 'Population', couleur: ROUGE_NVA },
    { id: 'basesNva', court: 'Bases NVA', nom: 'Bases NVA sur la carte', regle: 'Sur carte', couleur: ROUGE_NVA, max: 20 },
    { id: 'opposition', court: 'Oppos.', nom: 'Opposition totale', regle: 'Totale', couleur: BLEU_VC },
    { id: 'basesVc', court: 'Bases VC', nom: 'Bases VC sur la carte', regle: 'Sur carte', couleur: BLEU_VC, max: 20 },
  ],
  factions: [
    { id: 'us', nom: 'États-Unis', court: 'US', le: 'les États-Unis' },
    { id: 'arvn', nom: 'ARVN', court: 'ARVN', long: 'Sud-Vietnam', le: 'l’ARVN' },
    { id: 'nva', nom: 'NVA', court: 'NVA', long: 'Nord-Vietnam', le: 'la NVA' },
    { id: 'vc', nom: 'VC', court: 'VC', long: 'Viêt-cong', le: 'le VC' },
  ],
  marges: margesFire,
  egalite: ['vc', 'arvn', 'nva', 'us'],
  // À chaque Coup Round, une marge au-dessus de zéro arrête la partie.
  notes: (v, m) => Object.fromEntries(Object.entries(m).map(([f, n]) => [f, n > 0 ? 'seuil dépassé' : null])),
  aideTable: 'Lues sur la carte',
  rappel: [
    'Dans l’onglet Plateau, tape les huit valeurs lues sur la carte ; puis touche, pour chaque joueur, la faction qu’il mène (deux s’il en mène deux). L’app calcule la marge de victoire de chaque faction.',
    'États-Unis : soutien total + troupes et bases américaines disponibles − 50. ARVN : population contrôlée par le COIN + patronage − 50. NVA : population contrôlée par la NVA + bases NVA sur la carte − 18. VC : opposition totale + bases VC sur la carte − 35. Le soutien et l’opposition actifs comptent double : c’est déjà fait dans les totaux de la piste.',
    'Pendant la partie, à chaque Coup Round : si une marge dépasse zéro, la partie s’arrête (l’onglet Plateau écrit « seuil dépassé »). Sinon, après le dernier Coup Round, on compare les marges telles qu’elles sont, même négatives.',
    'La plus grande marge l’emporte. Qui mène deux factions ne compte que la plus faible de ses deux marges. Égalité : une faction sans joueur d’abord, puis le VC, l’ARVN, la NVA. Si une faction sans joueur l’emporte, tous les joueurs perdent.',
  ],
});

const ROUGE_BRIT = '#C8453A';
const BLEU_PATRIOTE = '#4F7FC8';
const BLANC_FRANCAIS = '#ECE6D6';
const OCRE_INDIEN = '#B88A54';
// Condition de victoire d'un hiver : un écart politique de plus de 10, et une condition de guerre.
const HIVER = 10;
export const libertyOrDeath = jeuCoin({
  id: 'liberty-or-death', nom: 'Liberty or Death',
  titres: [
    { id: 'soutien', court: 'Soutien', nom: 'Soutien total', regle: 'Total', couleur: ROUGE_BRIT },
    { id: 'opposition', court: 'Oppos.', nom: 'Opposition totale', regle: 'Totale', couleur: BLEU_PATRIOTE },
    { id: 'pertesBrit', court: 'CBC', nom: 'Pertes britanniques cumulées', regle: 'Pertes brit.', couleur: ROUGE_BRIT },
    { id: 'pertesReb', court: 'CRC', nom: 'Pertes rebelles cumulées', regle: 'Pertes reb.', couleur: BLEU_PATRIOTE },
    { id: 'forts', court: 'Forts', nom: 'Forts patriotes', regle: 'Patriotes', couleur: BLEU_PATRIOTE, max: 30 },
    { id: 'villages', court: 'Villages', nom: 'Villages indiens', regle: 'Indiens', couleur: OCRE_INDIEN, max: 30 },
    { id: 'traite', court: 'Traité', nom: 'Traité d’alliance', regle: '1 = signé', couleur: BLANC_FRANCAIS, max: 1, ecrit: (v) => (v ? 'Oui' : 'Non') },
  ],
  factions: [
    { id: 'britanniques', nom: 'Britanniques', court: 'BRI', le: 'les Britanniques' },
    { id: 'patriotes', nom: 'Patriotes', court: 'PAT', le: 'les Patriotes' },
    { id: 'francais', nom: 'Français', court: 'FRA', le: 'les Français' },
    { id: 'indiens', nom: 'Indiens', court: 'IND', le: 'les Indiens' },
  ],
  marges: margesLiberty,
  egalite: ['patriotes', 'britanniques', 'francais', 'indiens'],
  derniers: (v) => (v.traite === 0 ? ['francais'] : []),
  dernier: 'Dernier : traité d’alliance non signé',
  noteDernier: 'sans traité : derniers',
  notes(v) {
    const pour = v.soutien - v.opposition;
    const oui = (ok) => (ok ? 'conditions remplies' : null);
    return {
      britanniques: oui(pour > HIVER && v.pertesReb > v.pertesBrit),
      patriotes: oui(-pour > HIVER && v.forts + 3 > v.villages),
      francais: oui(v.traite === 1 && -pour > HIVER && v.pertesBrit > v.pertesReb),
      indiens: oui(pour > HIVER && v.villages - 3 > v.forts),
    };
  },
  aideTable: 'Lues sur la carte',
  rappel: [
    'Dans l’onglet Plateau, tape les sept valeurs lues sur la carte (traité d’alliance : 1 s’il est signé, 0 sinon) ; puis touche, pour chaque joueur, la faction qu’il mène (deux s’il en mène deux). L’app calcule la marge de victoire de chaque faction.',
    'Britanniques : soutien − opposition + pertes rebelles (CRC) − pertes britanniques (CBC). Patriotes : opposition − soutien + forts patriotes + 3 − villages. Français : opposition − soutien + pertes britanniques − pertes rebelles. Indiens : soutien − opposition + villages − 3 − forts patriotes.',
    'Pendant la partie, à chaque hiver : une faction gagne si l’écart politique en sa faveur dépasse 10 et si sa condition de guerre est remplie (l’onglet Plateau écrit « conditions remplies ») ; les Français ne le peuvent qu’une fois le traité signé. Sinon, au dernier hiver, on compare les marges, même négatives.',
    'La plus grande marge l’emporte. Sans traité d’alliance, les Français finissent derniers. Qui mène deux factions ne compte que la plus faible de ses deux marges. Égalité : une faction sans joueur d’abord, puis les Patriotes, les Britanniques, les Français, les Indiens. Si une faction sans joueur l’emporte, tous les joueurs perdent.',
  ],
});

export const SINGULIERS = [qe, cleopatre, newAngeles, fireInTheLake, libertyOrDeath];
