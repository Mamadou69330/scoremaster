// Étape 12, famille 6 : les jeux à manches et à barème, décrits pour le socle js/jeux/bareme.js et joués par l'écran
// js/ecrans/bareme.js. Fonctions pures, testées dans tests/baremes.test.js. Règles relues sur rulespal.com le
// 30 décembre 2026 (L.A.M.A., Gang of Four, Stick 'Em, Tumblin' Dice, Crescendo).
import { jeuABareme } from './bareme.js';
import { de, idsDe, moins } from './donnes.js';

const somme = (liste) => liste.reduce((n, v) => n + v, 0);
const suite = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const cartes = (n) => `${n} carte${n > 1 ? 's' : ''}`;
// Les joueurs qui ont fait la meilleure manche (« Camille », « Camille et Hugo »).
const meilleurs = (partie, nom, points) => {
  const ids = idsDe(partie);
  const max = Math.max(...ids.map((id) => points[id]));
  return ids.filter((id) => points[id] === max).map(nom).join(' et ');
};

// --- L.A.M.A. ---
// 2 à 6 joueurs. Les cartes restées en main, ou posées devant soi quand on a quitté la manche, comptent contre soi :
// chaque valeur une seule fois, les lamas 10 en tout. Qui pose toutes ses cartes peut rendre un jeton, de 1 ou de 10.
// La partie s'arrête quand un joueur a 40 points ou plus ; le plus petit total gagne, l'égalité se partage.
const LAMA = 'L';
const VALEUR_LAMA = 10;
const valeurLama = (v) => (v === LAMA ? VALEUR_LAMA : v);
const aToutPose = (main) => Array.isArray(main.reste) && main.reste.length === 0;

export const lama = jeuABareme({
  id: 'lama', nom: 'L.A.M.A.', joueurs: [2, 6], sens: 'bas',
  seuil: () => 40,
  texteDuSeuil: 'Fin à 40 points',
  champs: () => [
    { cle: 'reste', type: 'cartes', titre: (qui) => `Cartes qui restent à ${qui}`, aide: 'Une fois par valeur', fois: 1, rien: 'A posé toutes ses cartes',
      rangs: [{ cartes: [...suite(1, 6).map((v) => ({ valeur: v, face: String(v), nom: `un ${v}` })), { valeur: LAMA, face: 'Lama', nom: 'un lama, 10 points' }] }],
      manque: (qui) => `Touche les cartes restées chez ${qui}, ou « A posé toutes ses cartes ».` },
    { cle: 'rendu', type: 'jetons', titre: 'Jeton rendu', aide: 'Un seul, s’il en a', defaut: 0, si: aToutPose,
      choix: [{ valeur: 0, nom: 'Aucun' }, { valeur: 1, nom: 'Blanc', precision: '−1' }, { valeur: 10, nom: 'Noir', precision: '−10' }] },
  ],
  main(main) {
    if (aToutPose(main)) {
      const rendu = main.rendu ?? 0;
      return { points: rendu ? -rendu : 0, lignes: [rendu ? `A posé toutes ses cartes et rend un jeton ${rendu === 10 ? 'noir' : 'blanc'}` : 'A posé toutes ses cartes'] };
    }
    const valeurs = [...new Set(main.reste)];
    return { points: somme(valeurs.map(valeurLama)), lignes: [valeurs.map((v) => (v === LAMA ? `lamas ${VALEUR_LAMA}` : String(v))).join(' + ')] };
  },
  controle(donne, partie, { avant, nom }) {
    const sortis = idsDe(partie).filter((id) => aToutPose(donne.mains[id]));
    if (sortis.length > 1) return 'Un seul joueur peut avoir posé toutes ses cartes : la manche s’arrête aussitôt.';
    const rendu = donne.mains[sortis[0]]?.rendu ?? 0;
    if (rendu > avant[sortis[0]]) return `${nom(sortis[0])} n’a que ${avant[sortis[0]]} point${avant[sortis[0]] > 1 ? 's' : ''} : pas de jeton ${rendu === 10 ? 'noir' : 'blanc'} à rendre.`;
    return null;
  },
  court(donne, partie, nom) {
    const sorti = idsDe(partie).find((id) => aToutPose(donne.mains[id]));
    if (!sorti) return 'Tout le monde a quitté la manche';
    const rendu = donne.mains[sorti].rendu ?? 0;
    return `${nom(sorti)} pose tout${rendu ? ` et rend ${rendu}` : ''}`;
  },
  rappel: [
    'À la fin de chaque manche, touche les cartes qui restent à chacun, en main ou posées devant lui s’il a quitté la manche. L’app remplace les jetons.',
    'Chaque valeur ne compte qu’une fois : deux 4 font 4. Les lamas font 10 en tout, quel que soit leur nombre.',
    'Qui a posé toutes ses cartes peut rendre un jeton, blanc (1) ou noir (10), s’il a déjà des points.',
    'La partie s’arrête quand un joueur a 40 points ou plus. Le total le plus bas gagne ; à égalité, la victoire est partagée.',
  ],
});

// --- Gang of Four ---
// 3 ou 4 joueurs, 16 cartes chacun. Celui qui pose sa dernière carte ne marque rien ; les autres marquent selon le
// nombre de cartes qui leur restent : 1 point par carte jusqu'à 7, 2 de 8 à 10, 3 de 11 à 13, 4 à 14 ou 15, et 80
// points pour les 16 cartes. Dernière carte non annoncée : 1 point de plus. Fin à 100 points, le plus petit total gagne.
const multiplicateurGang = (n) => (n >= 16 ? 5 : n >= 14 ? 4 : n >= 11 ? 3 : n >= 8 ? 2 : 1);
export const penaliteGang = (n) => n * multiplicateurGang(n);

export const gangOfFour = jeuABareme({
  id: 'gang-of-four', nom: 'Gang of Four', joueurs: [3, 4], sens: 'bas',
  seuil: () => 100,
  texteDuSeuil: 'Fin à 100 points',
  champs: () => [
    { cle: 'cartes', type: 'puces', titre: (qui) => `Cartes restées à ${qui}`, aide: 'Dessous : les points', min: 0, max: 16, colonnes: 6, avance: true,
      note: (n) => (n ? String(penaliteGang(n)) : 'sorti'),
      manque: (qui) => `Indique combien de cartes restent à ${qui} : 0 s’il a tout posé.` },
    { cle: 'oubli', type: 'coche', titre: 'Dernière carte non annoncée', precision: '+1', si: (main) => main.cartes >= 1 },
  ],
  main(main) {
    const n = main.cartes;
    if (n === 0) return { points: 0, lignes: ['A posé toutes ses cartes'] };
    const lignes = [`${cartes(n)} × ${multiplicateurGang(n)} = ${penaliteGang(n)}`];
    if (main.oubli) lignes.push('Dernière carte non annoncée : 1');
    return { points: penaliteGang(n) + (main.oubli ? 1 : 0), lignes };
  },
  controle(donne, partie) {
    const sortis = idsDe(partie).filter((id) => donne.mains[id].cartes === 0).length;
    if (sortis === 0) return 'Un joueur a posé toutes ses cartes : touche 0 pour lui.';
    return sortis > 1 ? 'Un seul joueur pose toutes ses cartes : la manche s’arrête aussitôt.' : null;
  },
  court: (donne, partie, nom) => `${nom(idsDe(partie).find((id) => donne.mains[id].cartes === 0))} pose tout`,
  rappel: [
    'À la fin de chaque manche, touche le nombre de cartes restées dans la main de chacun : l’app applique le barème.',
    '1 point par carte d’une à sept cartes, 2 par carte de huit à dix, 3 de onze à treize, 4 à quatorze ou quinze, et 80 points pour les seize cartes.',
    'Celui qui pose sa dernière carte ne marque rien. Avant de finir sur une carte seule, il faut l’annoncer : qui l’oublie ne peut pas gagner la manche et marque 1 point de plus.',
    'La partie s’arrête quand un joueur atteint 100 points. Le total le plus bas gagne ; la règle lue ne départage pas une égalité, la victoire est partagée.',
    'À trois, une main morte de seize cartes est mise de côté à chaque manche.',
  ],
});

// --- Stick 'Em (Sticheln) ---
// 3 à 8 joueurs, cinq manches. Chacun pose au début une carte de sa couleur maudite. À la fin de la manche : 1 point
// par carte prise des autres couleurs, moins la valeur de chaque carte de sa couleur maudite, celle du début comprise.
// Valeurs du jeu selon la tablée : 0 à 8 à trois, 0 à 11 à quatre, 0 à 14 à cinq et six, 0 à 17 à sept, 0 à 18 à huit.
const PLUS_HAUTE_STICK = { 3: 8, 4: 11, 5: 14, 6: 14, 7: 17, 8: 18 };
// Toutes les cartes distribuées finissent chez quelqu'un : 15 par joueur, 14 à huit.
export const cartesStickEm = (nb) => nb * (nb === 8 ? 14 : 15);

export const stickEm = jeuABareme({
  id: 'stick-em', nom: 'Stick ’Em', joueurs: [3, 8],
  nbManches: 5,
  champs: (partie) => {
    const nb = partie.participants.length;
    return [
      { cle: 'maudites', type: 'cartes', titre: (qui) => `Couleur maudite ${de(qui)}`, aide: 'Carte du début comprise', fois: 1, colonnes: 7,
        rangs: [{ cartes: suite(0, PLUS_HAUTE_STICK[nb] ?? 18).map((v) => ({ valeur: v, face: String(v), nom: `le ${v}` })) }],
        manque: (qui) => `Touche les cartes de la couleur maudite ${de(qui)} : celle du début en fait partie.` },
      { cle: 'autres', type: 'pave', titre: (qui) => `Autres cartes ${de(qui)}`, precision: '1 point chacune', max: cartesStickEm(nb),
        manque: (qui) => `Tape le nombre de cartes des autres couleurs prises par ${qui}.` },
    ];
  },
  main(main) {
    const moinsValeurs = somme(main.maudites);
    return {
      points: main.autres - moinsValeurs,
      lignes: [`${cartes(main.autres)} des autres couleurs`, `Couleur maudite : ${main.maudites.length > 1 ? `${main.maudites.join(' + ')} = ` : ''}${moins(-moinsValeurs)}`],
    };
  },
  controle(donne, partie) {
    const ids = idsDe(partie);
    const attendues = cartesStickEm(ids.length);
    const comptees = somme(ids.map((id) => donne.mains[id].autres + donne.mains[id].maudites.length));
    return comptees === attendues ? null : `Le jeu compte ${attendues} cartes à ${ids.length} joueurs, celles du début comprises : ${comptees} sont comptées.`;
  },
  court: (donne, partie, nom, points) => `Meilleure manche : ${meilleurs(partie, nom, points)}`,
  rappel: [
    'Cinq manches. Au début de chacune, chaque joueur pose face cachée une carte de sa couleur maudite ; elle comptera contre lui.',
    'À la fin de la manche, touche les cartes de sa couleur maudite que chacun a devant lui, celle du début comprise, puis tape le nombre de ses autres cartes.',
    'Chaque carte des autres couleurs vaut 1 point, quelle que soit sa valeur. Chaque carte de sa couleur maudite coûte sa valeur. Exemple : un 4 annoncé, un 2 et un 5 pris, et 14 autres cartes font 14 - 11 = 3.',
    'L’app vérifie que toutes les cartes du jeu sont comptées : 15 par joueur, 14 à huit.',
    'Le plus haut total gagne, même négatif. La règle lue ne départage pas une égalité : la victoire est partagée.',
  ],
});

// --- Tumblin' Dice ---
// 2 à 6 joueurs. Chaque dé resté sur le plateau vaut son chiffre fois le niveau où il s'arrête : -1, 1, 2, 3 ou 4.
// Un dé tombé du plateau ne vaut rien. Quatre manches, puis une de plus entre les ex æquo ; les règles françaises
// jouent jusqu'à 301 points.
const NIVEAUX_TUMBLIN = [4, 3, 2, 1, -1];
const MANCHES_TUMBLIN = 4;
const SEUIL_TUMBLIN = 301;
const deTumblin = (valeur) => { const [niveau, face] = String(valeur).split(':').map(Number); return { niveau, face }; };
const desDuJoueur = (nb) => (nb === 2 ? 6 : 4);
const enLettres = { 4: 'quatre', 6: 'six' };
const finTumblin = (fin) => (fin === 'points' ? 'points' : 'manches');

export const tumblinDice = jeuABareme({
  id: 'tumblin-dice', nom: 'Tumblin’ Dice', joueurs: [2, 6],
  options: [{ id: 'fin', nom: 'Fin de partie', defaut: 'manches', choix: [{ valeur: 'manches', nom: 'Quatre manches' }, { valeur: 'points', nom: '301 points' }] }],
  optionsDe: (detail) => ({ fin: finTumblin(detail?.fin) }),
  reglage: ({ fin } = {}) => ({ fin: finTumblin(fin) }),
  seuil: (detail) => (finTumblin(detail?.fin) === 'points' ? SEUIL_TUMBLIN : null),
  // Quatre manches ; tant que la tête est à égalité après la dernière, une manche de plus.
  nbManches(partie) {
    if (finTumblin(partie.detail?.fin) === 'points') return null;
    const jouees = tumblinDice.jouees(partie).filter((donne) => !tumblinDice.manque(donne, partie));
    if (jouees.length < MANCHES_TUMBLIN) return MANCHES_TUMBLIN;
    const totaux = Object.values(tumblinDice.totaux({ ...partie, detail: { ...partie.detail, donnes: jouees } }));
    const tete = Math.max(...totaux);
    return jouees.length + (totaux.filter((t) => t === tete).length > 1 ? 1 : 0);
  },
  // La cinquième manche et les suivantes ne se jouent qu'entre ex æquo.
  sousTitre: (partie, m) => (finTumblin(partie.detail?.fin) === 'manches' && m >= MANCHES_TUMBLIN ? 'Prolongation : égalité en tête' : null),
  champs: (partie) => {
    const max = desDuJoueur(partie.participants.length);
    return [{
      cle: 'des', type: 'cartes', titre: (qui) => `Dés ${de(qui)} sur le plateau`, aide: `${max} dés au plus`, fois: max, total: max, rien: 'Aucun dé sur le plateau', avanceSurRien: true, forme: 'des',
      rangs: NIVEAUX_TUMBLIN.map((niveau) => ({
        titre: niveau > 0 ? `× ${niveau}` : '− 1',
        cartes: suite(1, 6).map((face) => ({ valeur: `${niveau}:${face}`, face: String(face), nom: `un ${face} au niveau ${moins(niveau)}` })),
      })),
      trop: `Pas plus de ${enLettres[max]} dés par joueur.`, tropDeFois: `Pas plus de ${enLettres[max]} dés par joueur.`,
      manque: (qui) => `Touche les dés ${de(qui)} restés sur le plateau, ou « Aucun dé sur le plateau ».`,
    }];
  },
  main(main) {
    if (!main.des.length) return { points: 0, lignes: ['Aucun dé sur le plateau'] };
    const des = main.des.map(deTumblin);
    return { points: somme(des.map((d) => d.face * d.niveau)), lignes: des.map((d) => `${d.face} × ${moins(d.niveau)} = ${moins(d.face * d.niveau)}`) };
  },
  court: (donne, partie, nom, points) => `Meilleure manche : ${meilleurs(partie, nom, points)}`,
  rappel: [
    'À la fin de chaque manche, touche les dés de chacun restés sur le plateau, dans le rang du niveau où ils se sont arrêtés.',
    'Un dé vaut son chiffre fois son niveau : -1, 1, 2, 3 ou 4, soit de -6 à 24 points. Un dé tombé du plateau ne vaut rien : ne le touche pas.',
    'Quatre dés par joueur ; à deux joueurs, cinq dés et un dé de bonus si vous le jouez.',
    'Quatre manches. Égalité en tête après la quatrième : l’app ouvre une manche de plus, que seuls les ex æquo jouent ; les autres touchent « Aucun dé sur le plateau ».',
    'Autre façon de jouer, celle des règles françaises : jusqu’à 301 points. Si plusieurs joueurs les atteignent à la même manche, le plus haut total gagne.',
  ],
});

// --- Crescendo ---
// 2 à 6 joueurs, trois manches. Celui qui annonce « Crescendo » marque 6 points si toutes ses cartes sont dans
// l'ordre ; sinon 3 de moins, et 1 de moins par carte mal placée. Les autres : 3 points pour une suite juste, sinon
// 1 de moins par carte mal placée ; 1 point de plus à qui a passé à son dernier tour. Tous : 1 point par carte de
// leur défausse. Égalité : les points gagnés en annonçant, puis la dernière manche.
const annonceCrescendo = (fautes) => (fautes === 0 ? 6 : -3 - fautes);
const pointsCrescendo = (main, annonceur) => (annonceur ? annonceCrescendo(main.fautes) : (main.fautes === 0 ? 3 : -main.fautes) + (main.passe ? 1 : 0)) + (main.defausse ?? 0);

export const crescendo = jeuABareme({
  id: 'crescendo', nom: 'Crescendo', joueurs: [2, 6],
  nbManches: 3,
  table: (partie) => [{ cle: 'annonce', type: 'jetons', titre: 'Qui a annoncé « Crescendo » ?', choix: partie.participants.map((p) => ({ valeur: p.id })), manque: 'Indique qui a annoncé « Crescendo ».' }],
  champs: (partie) => [
    { cle: 'fautes', type: 'puces', titre: (qui) => `Cartes mal placées ${de(qui)}`, aide: '0 : suite juste', min: 0, max: partie.participants.length >= 5 ? 7 : 8, colonnes: 5,
      manque: (qui) => `Indique combien de cartes ${de(qui)} sont mal placées : 0 si sa suite est juste.` },
    { cle: 'passe', type: 'coche', titre: 'A passé à son dernier tour', precision: '+1', si: (main, donne, id) => donne.table?.annonce !== id },
    { cle: 'defausse', type: 'pas', titre: 'Cartes de sa défausse', precision: '1 point chacune', min: 0, max: 30 },
  ],
  main(main, { id, donne }) {
    const annonce = donne.table?.annonce;
    if (!annonce) return null;
    const lignes = [];
    if (annonce === id) lignes.push(main.fautes === 0 ? 'Annonce réussie : 6' : 'Annonce ratée : −3');
    else if (main.fautes === 0) lignes.push('Suite juste : 3');
    if (main.fautes > 0) lignes.push(`${cartes(main.fautes)} mal placée${main.fautes > 1 ? 's' : ''} : ${moins(-main.fautes)}`);
    if (annonce !== id && main.passe) lignes.push('A passé à son dernier tour : 1');
    if (main.defausse) lignes.push(`Défausse : ${main.defausse}`);
    return { points: pointsCrescendo(main, annonce === id), lignes };
  },
  court: (donne, partie, nom) => `${nom(donne.table.annonce)} annonce et ${donne.mains[donne.table.annonce].fautes === 0 ? 'réussit' : 'se trompe'}`,
  // Égalité : le plus de points gagnés en annonçant, puis le meilleur total de la dernière manche.
  departage(partie) {
    const jouees = crescendo.jouees(partie).filter((donne) => !crescendo.manque(donne, partie));
    const derniere = jouees.length ? crescendo.points(jouees[jouees.length - 1], partie) : {};
    return Object.fromEntries(idsDe(partie).map((id) => {
      const annonces = somme(jouees.filter((donne) => donne.table.annonce === id).map((donne) => annonceCrescendo(donne.mains[id].fautes)));
      return [id, annonces * 1000 + (derniere[id] ?? 0)];
    }));
  },
  rappel: [
    'Trois manches. À la fin de chacune, indique qui a annoncé « Crescendo », puis, pour chacun, le nombre de cartes mal placées dans sa suite.',
    'Celui qui annonce : 6 points si toutes ses cartes sont dans le bon ordre ; sinon 3 de moins, et encore 1 de moins par carte mal placée.',
    'Les autres : 3 points pour une suite entièrement juste, sinon 1 de moins par carte mal placée ; 1 point de plus à qui a passé à son dernier tour.',
    'Tous : 1 point par carte de sa propre défausse. Un joker révélé part à la défausse commune et ne compte pas comme une carte mal placée.',
    'Égalité : le plus de points gagnés en annonçant, puis le meilleur total de la dernière manche, sinon victoire partagée.',
  ],
});

export const BAREMES = [lama, gangOfFour, stickEm, tumblinDice, crescendo];
