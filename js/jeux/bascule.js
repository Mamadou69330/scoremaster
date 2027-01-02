// La bascule : un seul marqueur de points entre deux camps. Fabrique commune à Twilight Struggle (étape 8) et aux
// sept jeux de l'extension qui se comptent de la même façon (étape 12, famille 2). Fonctions pures, testées dans
// tests/bascule.test.js et tests/etape-12.test.js ; l'écran, commun à tous, est js/ecrans/twilight-struggle.js.
//
// Un jeu se décrit par :
// - « ordre » : ses deux camps, celui de gauche puis celui de droite, et « camps » : leurs noms
//   ({ nom: court, pour les boutons ; le: avec l'article ; vers ; pluriel }) ;
// - « amplitude » : la demi-longueur de la piste, « pas » : l'écart entre deux graduations ;
// - « centre » : pour une piste graduée d'un bout à l'autre (0 à gauche), la valeur de la case du milieu ;
//   sans centre, la piste se lit en écart, de « amplitude » à gauche à « amplitude » à droite ;
// - « victoire » : l'écart qui fait gagner ; « immediat » : la partie s'arrête alors (plus aucun coup) ;
// - « ouverte » : le marqueur peut dépasser le bout de la piste ;
// - « auMarqueur(x, detail) » : le camp que désigne le marqueur à la fin (null : égalité), quand ce n'est pas
//   simplement le camp vers qui il penche ; « variantes(detail) » : plusieurs lectures du marqueur à proposer ;
// - « departage » : à égalité, une question tranche (carte d'initiative, lettre personnelle, dette) ;
//   « egalite » : le camp qui l'emporte à égalité si rien n'est dit ;
// - « fins » : les autres façons de finir, { type, issue: 'gagne' | 'perd' | 'nul', pour?: [camps], … } ;
// - « verdicts » : le marqueur ne suffit pas, on désigne le vainqueur ; « poser » : le menu sait poser le marqueur.
//
// Détail enregistré : { camps?: { usa: 'p1', urss: 'p2' }, coups: [{ c: 'urss', n: 3 }, …], fin?: { type, camp?, variante? } }
// et les réglages du jeu (scénario, année de fin). Position du marqueur : positive côté gauche, négative côté droit.
// Sans camps enregistrés, le premier participant tient le camp de gauche.
import { classer } from '../socle/classement.js';

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

// Qui tient quel camp, dans un jeu à deux camps (repris par js/jeux/1960.js). Sans camps enregistrés, le premier
// participant tient le camp de gauche.
export const deuxCamps = (gauche, droite) => ({
  // { gauche: id, droite: id }, sous les noms des camps du jeu.
  camps(partie) {
    const ids = partie.participants.map((p) => p.id);
    const c = partie.detail?.camps;
    if (c && ids.includes(c[gauche]) && ids.includes(c[droite]) && c[gauche] !== c[droite]) return { [gauche]: c[gauche], [droite]: c[droite] };
    return { [gauche]: ids[0], [droite]: ids[1] };
  },
  campDe(partie, idJoueur) {
    const c = this.camps(partie);
    return c[gauche] === idJoueur ? gauche : c[droite] === idJoueur ? droite : null;
  },
  // Les joueurs changent de camp ; ce que chaque camp a marqué reste au camp.
  echanger(detail, partie) {
    const c = this.camps({ ...partie, detail });
    return { ...detail, camps: { [gauche]: c[droite], [droite]: c[gauche] } };
  },
});

export function bascule({ id, nom, ordre, camps, amplitude, pas, centre = null, victoire = null, immediat = false, ouverte = false,
  auMarqueur = null, variantes = null, departage = null, egalite = null, fins = [], verdicts = false, poser = false,
  options = [], reglage = () => ({}), optionsDe = () => ({}), couleurs = null, mots = {}, rappel }) {
  const [gauche, droite] = ordre;
  const estCamp = (camp) => camp === gauche || camp === droite;
  const autre = (camp) => (camp === gauche ? droite : gauche);
  const coupMax = ouverte ? 99 : 2 * amplitude;
  const coupsDe = (detail) => (Array.isArray(detail?.coups) ? detail.coups.filter((k) => estCamp(k?.c) && Number.isInteger(k?.n) && k.n > 0) : []);
  const borne = (x) => (ouverte ? x : Math.max(-amplitude, Math.min(amplitude, x)));

  return {
    id, nom, ordre, amplitude, pas, centre, victoire, immediat, ouverte, departage, egalite, fins, verdicts, couleurs, mots, options, rappel, coupMax,
    lesCamps: camps,
    joueurs: [2, 2],
    autre,
    Le: (camp) => majuscule(camps[camp].le),
    gagne: (camp) => (camps[camp].pluriel ? 'gagnent' : 'gagne'),
    peutPoser: poser,

    depart: (choix = {}) => ({ coups: [], ...reglage(choix) }),
    optionsDe,

    ...deuxCamps(gauche, droite),

    // Position du marqueur après tous les coups, arrêtée au bout de la piste si elle n'est pas ouverte.
    position(detail) {
      let x = 0;
      for (const k of coupsDe(detail)) x = borne(x + (k.c === gauche ? k.n : -k.n));
      return x;
    },
    // Ce que montre la piste : la case du marqueur (piste graduée d'un bout à l'autre) ou son écart au centre.
    valeurDe: (x) => (centre === null ? Math.abs(x) : centre - x),
    valeur(detail) { return this.valeurDe(this.position(detail)); },
    atteinte(detail) { return victoire !== null && Math.abs(this.position(detail)) >= victoire; },
    finie(detail) { return immediat && this.atteinte(detail); },

    // « n » points pour un camp. Rend le nouveau détail, ou null si le coup n'est pas permis (partie finie).
    ajouter(detail, camp, n) {
      if (!estCamp(camp) || !Number.isInteger(n) || n < 1 || n > coupMax || this.finie(detail)) return null;
      return { ...detail, coups: [...coupsDe(detail), { c: camp, n }] };
    },
    annuler(detail) {
      const coups = coupsDe(detail);
      return coups.length ? { ...detail, coups: coups.slice(0, -1) } : null;
    },
    // Pose le marqueur à « n » du côté d'un camp : un coup de la bonne longueur. Null s'il y est déjà.
    poser(detail, camp, n) {
      if (!estCamp(camp) || !Number.isInteger(n) || n < 0) return null;
      const ecart = borne(camp === gauche ? n : -n) - this.position(detail);
      return ecart ? { ...detail, coups: [...coupsDe(detail), { c: ecart > 0 ? gauche : droite, n: Math.abs(ecart) }] } : null;
    },

    // Les lectures du marqueur à proposer en fin de partie : [{ id, libelle? }].
    variantes: (detail) => variantes?.(detail) ?? [{ id: null }],
    // Le camp que désigne le marqueur, ou null à égalité.
    verdict(detail) {
      const x = this.position(detail);
      if (this.atteinte(detail)) return x > 0 ? gauche : droite;
      if (auMarqueur) return auMarqueur(x, detail ?? {});
      return x > 0 ? gauche : x < 0 ? droite : null;
    },

    // Camp gagnant (les deux pour une partie nulle) et raison : 'piste' (victoire immédiate), le type d'une fin
    // particulière, 'victoire' (vainqueur désigné), 'departage' ou 'marqueur'.
    issue(partie) {
      const detail = partie.detail ?? {};
      if (this.finie(detail)) return { gagnants: [this.position(detail) > 0 ? gauche : droite], raison: 'piste' };
      const fin = detail.fin;
      const speciale = fins.find((f) => f.type === fin?.type);
      if (speciale?.issue === 'nul') return { gagnants: [gauche, droite], raison: speciale.type };
      if (speciale && estCamp(fin.camp) && (speciale.pour ?? ordre).includes(fin.camp)) return { gagnants: [speciale.issue === 'perd' ? autre(fin.camp) : fin.camp], raison: speciale.type };
      if (verdicts && fin?.type === 'victoire' && estCamp(fin.camp)) return { gagnants: [fin.camp], raison: 'victoire' };
      const camp = this.verdict(detail);
      if (camp) return { gagnants: [camp], raison: 'marqueur' };
      if (departage && fin?.type === 'departage' && estCamp(fin.camp)) return { gagnants: [fin.camp], raison: 'departage' };
      return { gagnants: egalite ? [egalite] : [gauche, droite], raison: 'marqueur' };
    },

    blocage: () => null,

    // Chacun garde la position du marqueur vue de son camp (+4 pour le camp qui mène, −4 pour l'autre) ;
    // le classement suit l'issue de la partie, qui peut contredire le marqueur.
    resultat(partie) {
      const c = this.camps(partie);
      const x = this.position(partie.detail);
      const scores = { [c[gauche]]: x, [c[droite]]: -x || 0 }; // jamais « -0 »
      const { gagnants } = this.issue(partie);
      const cle = { [c[gauche]]: gagnants.includes(gauche) ? 1 : 0, [c[droite]]: gagnants.includes(droite) ? 1 : 0 };
      const { rangs, vainqueurs } = classer(partie.participants, cle, 'haut');
      return { scores, rangs, vainqueurs };
    },
  };
}

// Les deux camps de la guerre froide (Twilight Struggle, 13 Days), et leurs couleurs.
export const USA_URSS = {
  usa: { nom: 'USA', le: 'les USA', de: 'des USA', vers: 'vers les USA', pluriel: true },
  urss: { nom: 'URSS', le: 'l’URSS', de: 'de l’URSS', vers: 'vers l’URSS' },
};
const BLEU = ['#3466CC', '#9DBAF5'];
const ROUGE = ['#C8102E', '#FF9AA3'];
const GRIS = ['#8794A3', '#CBD5E0'];
const VERT = ['#5E7F3A', '#B9D68F'];
const TAPER = 'Tape les points gagnés, puis le camp qui les gagne : le marqueur avance d’autant vers lui.';
const choix = (valeur, nomChoix, precision) => ({ valeur, nom: nomChoix, ...(precision ? { precision } : {}) });

// --- Paths of Glory (règle : rulespal.com/paths-of-glory/rulebook, 4.1.1, 5.2 à 5.5) ---
// Marqueur parti de 10, qui peut dépasser 20 ou passer sous 0. Seuils de fin : [Empires centraux à ce nombre ou plus,
// Alliés à ce nombre ou moins] ; entre les deux, partie nulle.
const SEUILS_POG = { introduction: [14, 10], limitee: [17, 12], campagne: [13, 9], brest: [11, 9] };
const scenarioPog = (detail) => (Object.hasOwn(SEUILS_POG, detail?.scenario) && detail.scenario !== 'brest' ? detail.scenario : 'campagne');
export const pathsOfGlory = bascule({
  id: 'paths-of-glory', nom: 'Paths of Glory', ordre: ['allies', 'centraux'],
  camps: {
    allies: { nom: 'Alliés', le: 'les Alliés', vers: 'vers les Alliés', pluriel: true },
    centraux: { nom: 'Centraux', le: 'les Empires centraux', vers: 'vers les Empires centraux', pluriel: true },
  },
  couleurs: { allies: BLEU, centraux: GRIS },
  centre: 10, amplitude: 10, pas: 5, victoire: 10, ouverte: true,
  options: [{ id: 'scenario', nom: 'Scénario', defaut: 'campagne', choix: [choix('introduction', 'Introduction', '3 tours'), choix('limitee', 'Guerre limitée', '10 tours'), choix('campagne', 'Campagne', '20 tours')] }],
  reglage: ({ scenario } = {}) => ({ scenario: scenarioPog({ scenario }) }),
  optionsDe: (detail) => ({ scenario: scenarioPog(detail) }),
  variantes: (detail) => (scenarioPog(detail) === 'campagne' ? [{ id: null }, { id: 'brest', libelle: 'Fin au marqueur, Brest-Litovsk joué' }] : [{ id: null }]),
  auMarqueur(x, detail) {
    const scenario = scenarioPog(detail);
    const [haut, bas] = SEUILS_POG[scenario === 'campagne' && detail.fin?.variante === 'brest' ? 'brest' : scenario];
    return 10 - x >= haut ? 'centraux' : 10 - x <= bas ? 'allies' : null;
  },
  mots: { finMarqueur: 'Selon les seuils du scénario.', nulle: 'le marqueur finit entre les deux seuils du scénario' },
  rappel: [
    'Un seul marqueur de points de victoire, parti de 10 : les Empires centraux le font monter, les Alliés descendre.',
    'Tape les points gagnés, puis le camp qui les gagne : le marqueur bouge d’autant.',
    'Victoire automatique à la phase de statut de guerre : 20 ou plus pour les Empires centraux, 0 ou moins pour les Alliés.',
    'Fin du scénario d’introduction (3 tours) : les Empires centraux gagnent à 14 ou plus, les Alliés à 10 ou moins ; entre les deux, partie nulle. Guerre limitée : 17 ou plus, 12 ou moins.',
    'Campagne : 13 ou plus, 9 ou moins ; si le traité de Brest-Litovsk a été joué, 11 ou plus, 9 ou moins. Le scénario se choisit au lancement.',
  ],
});

// --- Combat Commander (règle : rulespal.com/combat-commander-europe/rulebook, 4.1.1, 6.3) ---
export const combatCommander = bascule({
  id: 'combat-commander', nom: 'Combat Commander : Europe', ordre: ['axe', 'allies'],
  camps: { axe: { nom: 'Axe', le: 'l’Axe', vers: 'vers l’Axe' }, allies: { nom: 'Alliés', le: 'les Alliés', vers: 'vers les Alliés', pluriel: true } },
  couleurs: { axe: GRIS, allies: VERT },
  amplitude: 40, pas: 10, ouverte: true, poser: true,
  departage: { libelle: (Le) => `${Le} détient la carte d’initiative`, raison: 'carte d’initiative' },
  fins: [{ type: 'reddition', issue: 'perd', icone: 'fermer', libelle: (camp, c) => `Reddition ou dernière unité perdue : ${c[camp].le}`, raison: (gagnant, perdant, c) => `reddition ou dernière unité perdue pour ${c[perdant].le}` }],
  mots: { finMarqueur: 'Une fois révélés les pions d’objectif secrets.', nulle: 'marqueur à 0' },
  rappel: [
    'Un seul marqueur de points de victoire, poussé vers l’un ou l’autre camp par les pertes infligées, les sorties et les objectifs. Le menu du jeu permet de le poser à la valeur de départ du scénario.',
    TAPER,
    'Un camp perd aussitôt s’il atteint son seuil de reddition sur la piste des pertes, ou s’il perd sa dernière unité sur la carte.',
    'À la mort subite ou à la sortie de la dernière unité, on révèle les pions d’objectif secrets, dont les points s’ajoutent ; le camp vers lequel le marqueur penche gagne. À 0, le détenteur de la carte d’initiative l’emporte.',
  ],
});

// --- Imperial Struggle (règle : rulespal.com/imperial-struggle/rulebook) ---
export const imperialStruggle = bascule({
  id: 'imperial-struggle', nom: 'Imperial Struggle', ordre: ['gb', 'france'],
  camps: { gb: { nom: 'G.-Bretagne', le: 'la Grande-Bretagne', vers: 'vers la Grande-Bretagne' }, france: { nom: 'France', le: 'la France', vers: 'vers la France' } },
  couleurs: { gb: ['#C0352B', '#FF9E94'], france: ['#4C7BD9', '#A9C4FF'] },
  centre: 15, amplitude: 15, pas: 5, victoire: 15, egalite: 'gb',
  departage: { libelle: (Le) => `${Le} a la plus grande dette disponible`, raison: 'plus grande dette disponible', defaut: 'À égalité de dette aussi' },
  mots: { finMarqueur: 'Après le décompte final du tour 6.', nulle: '' },
  rappel: [
    'Un seul total de points, parti de 15 : la France le fait monter vers 30, la Grande-Bretagne descendre vers 0. Un point gagné par l’un est perdu par l’autre.',
    'Tape les points gagnés, puis le camp qui les gagne : le total bouge d’autant.',
    'Victoire automatique à la vérification d’un tour de paix : 30 ou plus pour la France, 0 ou moins pour la Grande-Bretagne.',
    'Après le décompte final du tour 6 : la France gagne à 16 ou plus, la Grande-Bretagne à 14 ou moins. À 15 tout juste, la plus grande dette disponible l’emporte, sinon la Grande-Bretagne.',
  ],
});

// --- 1989 : L'Aube de la Liberté (règle : rulespal.com/1989-dawn-of-freedom/rulebook) ---
export const aube1989 = bascule({
  id: '1989-l-aube-de-la-liberte', nom: '1989 : L’Aube de la Liberté', ordre: ['democrate', 'communiste'],
  camps: { democrate: { nom: 'Démocrate', le: 'le Démocrate', vers: 'vers le Démocrate' }, communiste: { nom: 'Communiste', le: 'le Communiste', vers: 'vers le Communiste' } },
  couleurs: { democrate: BLEU, communiste: ROUGE },
  amplitude: 20, pas: 5, victoire: 20, immediat: true,
  fins: [
    { type: 'decompte', issue: 'perd', icone: 'fermer', libelle: (camp, c) => `Carte Décompte gardée par ${c[camp].le}`, raison: (gagnant, perdant, c) => `${c[perdant].le} a gardé une carte Décompte en main` },
    { type: 'decompte-deux', issue: 'nul', icone: 'fermer', libelle: 'Les deux ont gardé une carte Décompte', precision: 'Partie nulle', raison: 'les deux joueurs ont gardé une carte Décompte en main' },
  ],
  mots: { finMarqueur: 'Décompte final après le dixième tour.', nulle: 'marqueur à 0 après le décompte final' },
  rappel: [
    'Un seul marqueur de points, parti de 0 : de 20 côté Démocrate à 20 côté Communiste. Dix tours.',
    TAPER,
    'Victoire immédiate à 20 points de son côté, une fois résolue toute la lutte de pouvoir en cours. Garder une carte Décompte en main à la vérification fait perdre ; si les deux en gardent une, partie nulle.',
    'Décompte final après le tour 10 : chaque pays est compté sans lutte de pouvoir, puis le Communiste gagne 4, 8, 12, 16, 20 ou 24 points pour 1 à 6 pays où il tient encore le pouvoir. Le camp vers qui penche le marqueur gagne ; à 0, partie nulle.',
  ],
});

// --- 13 Days (règle : rulespal.com/13-days-the-cuban-missile-crisis/rulebook) ---
export const treizeJours = bascule({
  id: '13-days', nom: '13 Days : The Cuban Missile Crisis', ordre: ['usa', 'urss'], camps: USA_URSS,
  couleurs: { usa: BLEU, urss: ROUGE },
  amplitude: 5, pas: 1,
  departage: { libelle: (Le, camp) => `${Le} ${camp === 'usa' ? 'tiennent' : 'tient'} la lettre personnelle`, raison: 'lettre personnelle' },
  fins: [
    { type: 'nucleaire', issue: 'perd', icone: 'fermer', libelle: (camp, c) => `Guerre nucléaire déclenchée par ${c[camp].le}`, raison: (gagnant, perdant, c) => `${c[perdant].le} ${perdant === 'usa' ? 'ont' : 'a'} déclenché la guerre nucléaire` },
    { type: 'nucleaire-deux', issue: 'nul', icone: 'fermer', libelle: 'Guerre nucléaire des deux côtés', precision: 'Les deux camps perdent', raison: 'guerre nucléaire, les deux camps perdent' },
  ],
  mots: { finMarqueur: 'Après l’épilogue.', nulle: 'marqueur à 0', points: 'prestige' },
  rappel: [
    'Un seul marqueur de prestige, parti de 0 : personne ne peut mener de plus de 5. Trois manches.',
    'Tape le prestige gagné, puis le camp qui le gagne : le marqueur avance d’autant vers lui.',
    'Fin de manche, les deux objectifs choisis se comptent ensemble. Zone d’influence : l’écart en cubes, plus la prime de la zone. Piste DEFCON : l’écart en cases, plus 1. Lettre personnelle : 2 à qui la tient. À égalité, rien.',
    'Guerre nucléaire : perd aussitôt qui a un marqueur en DEFCON 1, ou ses trois marqueurs en DEFCON 2. Si les deux y sont dans la même manche, les deux perdent.',
    'Épilogue : on compte les cubes des cartes américaines et soviétiques mises de côté ; 2 de prestige au plus grand nombre. Le camp vers qui penche le marqueur gagne ; à 0, la lettre personnelle départage.',
  ],
});

// --- Wilderness War (règle : rulespal.com/wilderness-war/rulebook, 13.11 à 13.14) ---
const anneeWw = (detail) => (detail?.annee === '1762' ? '1762' : '1759');
export const wildernessWar = bascule({
  id: 'wilderness-war', nom: 'Wilderness War', ordre: ['francais', 'britanniques'],
  camps: {
    francais: { nom: 'Français', le: 'les Français', vers: 'vers les Français', pluriel: true },
    britanniques: { nom: 'Britanniques', le: 'les Britanniques', vers: 'vers les Britanniques', pluriel: true },
  },
  couleurs: { francais: ['#4C7BD9', '#A9C4FF'], britanniques: ['#C0352B', '#FF9E94'] },
  amplitude: 20, pas: 5, victoire: 11, ouverte: true, poser: true,
  options: [{ id: 'annee', nom: 'Fin du scénario', defaut: '1759', choix: [choix('1759', '1759'), choix('1762', '1762')] }],
  reglage: ({ annee } = {}) => ({ annee: anneeWw({ annee }) }),
  optionsDe: (detail) => ({ annee: anneeWw(detail) }),
  // Fin en 1759 : qui a au moins 1 point. Fin en 1762 : les Français avec 1 point, les Britanniques avec 5.
  auMarqueur: (x, detail) => (x >= 1 ? 'francais' : x <= (anneeWw(detail) === '1762' ? -5 : -1) ? 'britanniques' : null),
  fins: [
    { type: 'forteresses', issue: 'gagne', icone: 'couronne', pour: ['britanniques'], libelle: () => 'Les Britanniques tiennent les forteresses',
      suite: ' : toutes les forteresses, Niagara et Ohio Forks ; en 1759, leurs forteresses et deux lieux sur quatre', raison: () => 'forteresses tenues' },
    { type: 'seuil', issue: 'gagne', icone: 'couronne', pour: ['francais'], libelle: () => 'Les Français atteignent le seuil de l’année',
      suite: ' : 8 points en 1760, 5 en 1761', raison: () => 'seuil de l’année atteint' },
  ],
  mots: { finMarqueur: 'À la fin du scénario.', nulle: 'aucun camp n’a les points qu’il lui faut' },
  rappel: [
    'Un seul marqueur de points de victoire, entre Français et Britanniques. Le menu du jeu permet de le poser sur la case de départ du scénario.',
    TAPER,
    'Gains : 1 point pour une bataille contre des réguliers ou plus de quatre unités, 1 par palissade prise, 2 par fort et 3 par forteresse pris d’assaut, 1 pour Niagara ou Ohio Forks, un demi par raid réussi, arrondi au-dessus.',
    'À chaque vérification : 11 points ou plus font gagner aussitôt. Les Britanniques gagnent aussi en tenant toutes les forteresses, Niagara et Ohio Forks ; les Français avec 8 points en 1760 ou 5 en 1761.',
    'Fin en 1759 : les Britanniques gagnent s’ils tiennent leurs forteresses et deux des quatre lieux Québec, Montréal, Niagara, Ohio Forks ; sinon, qui a au moins 1 point. Fin en 1762 : les Français avec 1 point, les Britanniques avec 5. Autrement, partie nulle. L’année de fin se choisit au lancement.',
  ],
});

// --- No Retreat! (règle : rulespal.com/no-retreat-the-russian-front/rulebook, 12.2 à 12.10) ---
export const noRetreat = bascule({
  id: 'no-retreat', nom: 'No Retreat!', ordre: ['axe', 'sovietiques'],
  camps: { axe: { nom: 'Axe', le: 'l’Axe', vers: 'vers l’Axe' }, sovietiques: { nom: 'Soviétiques', le: 'les Soviétiques', vers: 'vers les Soviétiques', pluriel: true } },
  couleurs: { axe: GRIS, sovietiques: ROUGE },
  amplitude: 40, pas: 10, ouverte: true, verdicts: true, poser: true,
  mots: {
    verdicts: { axe: 'Mort subite, objectifs, marqueur « High Tide » plus haut au tour 23, ou fin du tour 28', sovietiques: 'Mort subite, 34 points, objectifs, ou garnison de Berlin' },
  },
  rappel: [
    'Le marqueur suit les points du camp qui a l’initiative : l’Axe d’abord, les Soviétiques à partir du tour 12. Les gains de l’autre camp le font reculer.',
    'Tape les points, puis le camp qui les gagne. Quand l’initiative passe aux Soviétiques, le menu du jeu permet de poser le marqueur de leur côté, à leur score.',
    'Gains, jusqu’au tour 22 : 1 point par ville ou champ pétrolifère tenu, 1 pour la Finlande, 1 par unité adverse qui se rend ; une reddition dans son propre camp en retire 1. Les points d’événements ne dépassent pas 6.',
    'Mort subite : aux tours marqués d’un crâne, le camp qui a l’initiative gagne s’il dépasse le nombre inscrit. Les Soviétiques gagnent aussi avec 34 points, trois de leurs quatre objectifs, ou la garnison de Berlin ; l’Axe avec trois objectifs sur cinq, quatre une fois l’initiative perdue.',
    'Au début du tour 23, on compare les marqueurs « High Tide » et « Na Berlin! » : l’Axe gagne si le sien est plus haut, sinon on joue 1945. Passé le tour 28, l’Axe gagne. À la fin, désigne le vainqueur.',
  ],
});

// Les sept bascules de l'extension, dans l'ordre du registre.
export const BASCULES = [pathsOfGlory, combatCommander, imperialStruggle, aube1989, treizeJours, wildernessWar, noRetreat];
