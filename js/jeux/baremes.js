// Étape 12, famille 6 : les jeux à manches et à barème, décrits pour le socle js/jeux/bareme.js et joués par l'écran
// js/ecrans/bareme.js. Fonctions pures, testées dans tests/baremes.test.js. Règles relues sur rulespal.com le
// 30 décembre 2026 (L.A.M.A., Gang of Four, Stick 'Em, Tumblin' Dice, Crescendo, puis Nokosu Dice, Haggis,
// When I Dream et Blueprints) et le 31 décembre (Tussie Mussie).
// Colosseum (étape 12, famille 7, règle relue le 1er janvier 2027) est décrit ici aussi ; ses tests sont dans
// tests/colosseum.test.js.
import { jeuABareme } from './bareme.js';
import { de, idsDe, moins, nombre } from './donnes.js';

const somme = (liste) => liste.reduce((n, v) => n + v, 0);
const suite = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const cartes = (n) => `${n} carte${n > 1 ? 's' : ''}`;
const points = (n) => `${n} point${n > 1 ? 's' : ''}`;
// « Camille », « Camille et Hugo », « Camille, Hugo et Inès ».
const enumerer = (noms) => (noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : noms[0] ?? '');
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
      { cle: 'maudites', type: 'cartes', titre: (qui) => `Couleur maudite ${de(qui)}`, aide: 'Début compris', fois: 1, colonnes: 7,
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

// --- Nokosu Dice ---
// 3 ou 4 joueurs, quatre manches de plis (14 plis à quatre, 12 à trois). 1 point par pli. Le pari de chacun est le
// nombre de son dernier dé, ou zéro s'il l'a annoncé avant de jouer. Prime à qui fait juste autant de plis, selon le
// nombre de paris tenus ; 10 points de plus pour un zéro tenu.
const PLIS_NOKOSU = { 3: 12, 4: 14 };
const PRIMES_NOKOSU = { 3: { 1: 20, 2: 10 }, 4: { 1: 30, 2: 20, 3: 10 } };
const PRIME_DU_ZERO = 10;
const AVEC_NOKOSU = ['', 'seul', 'comme un autre joueur', 'comme deux autres joueurs'];
const tientNokosu = (main) => main.plis === main.pari;
const tenusNokosu = (donne, partie) => idsDe(partie).filter((id) => tientNokosu(donne.mains[id]));

export const nokosuDice = jeuABareme({
  id: 'nokosu-dice', nom: 'Nokosu Dice', joueurs: [3, 4],
  nbManches: 4,
  champs: (partie) => {
    const plis = PLIS_NOKOSU[partie.participants.length] ?? 14;
    return [
      { cle: 'pari', type: 'puces', titre: (qui) => `Dernier dé ${de(qui)}`, aide: '0 : zéro annoncé', min: 0, max: 6, colonnes: 7,
        manque: (qui) => `Indique le pari ${de(qui)} : son dernier dé, ou 0 s’il a annoncé zéro.` },
      { cle: 'plis', type: 'puces', titre: (qui) => `Plis ${de(qui)}`, aide: `${plis} en tout`, min: 0, max: plis, colonnes: plis === 12 ? 7 : 5, avance: true,
        manque: (qui) => `Indique le nombre de plis ${de(qui)}.` },
    ];
  },
  compter(donne, partie) {
    const ids = idsDe(partie);
    const tenus = tenusNokosu(donne, partie);
    const prime = PRIMES_NOKOSU[ids.length]?.[tenus.length] ?? 0;
    const compte = { points: {}, lignes: {} };
    for (const id of ids) {
      const { pari, plis } = donne.mains[id];
      const tenu = tenus.includes(id);
      const lignes = [plis ? `${plis} pli${plis > 1 ? 's' : ''} : ${plis}` : 'Aucun pli'];
      const quoi = pari === 0 ? 'Zéro' : `Pari de ${pari}`;
      if (!tenu) lignes.push(pari === 0 ? 'Zéro annoncé, manqué' : `Pari de ${pari} manqué`);
      else if (tenus.length === ids.length) lignes.push(`${quoi} tenu, comme tous : pas de prime`);
      else lignes.push(`${quoi} tenu, ${AVEC_NOKOSU[tenus.length]} : ${prime}`);
      const zero = tenu && pari === 0 ? PRIME_DU_ZERO : 0;
      if (zero) lignes.push(`Prime du zéro : ${PRIME_DU_ZERO}`);
      compte.points[id] = plis + (tenu ? prime : 0) + zero;
      compte.lignes[id] = lignes;
    }
    return compte;
  },
  controle(donne, partie) {
    const ids = idsDe(partie);
    const attendus = PLIS_NOKOSU[ids.length];
    const comptes = somme(ids.map((id) => donne.mains[id].plis));
    return comptes === attendus ? null : `Une manche compte ${attendus} plis à ${ids.length === 3 ? 'trois' : 'quatre'} joueurs : ${comptes} sont comptés.`;
  },
  court(donne, partie, nom) {
    const tenus = tenusNokosu(donne, partie);
    return tenus.length ? `Pari${tenus.length > 1 ? 's' : ''} tenu${tenus.length > 1 ? 's' : ''} : ${enumerer(tenus.map(nom))}` : 'Aucun pari tenu';
  },
  rappel: [
    'Quatre manches de plis. À la fin de chacune, indique le pari de chacun, c’est le nombre de son dernier dé, ou 0 s’il a annoncé zéro, puis le nombre de ses plis.',
    '1 point par pli. Une prime à qui tient son pari : autant de plis que son dernier dé, ou aucun pli s’il a annoncé zéro.',
    'La prime dépend du nombre de paris tenus. À quatre : 30 points pour un seul, 20 chacun à deux, 10 chacun à trois, rien si tous le tiennent. À trois : 20 pour un seul, 10 chacun à deux, rien à trois.',
    'Un zéro annoncé et tenu rapporte 10 points de plus. L’app vérifie le total des plis : 14 à quatre joueurs, 12 à trois.',
    'Le plus haut total gagne ; à égalité, la victoire est partagée.',
  ],
});

// --- Haggis ---
// 2 ou 3 joueurs. Qui sort marque 5 points par carte restée chez l'adversaire (à trois : le premier sorti compte
// l'adversaire le plus chargé à ce moment-là, le deuxième sorti les cartes du dernier). Cartes prises : 3, 5, 7 et 9
// valent 1 point, valet 2, dame 3, roi 5 ; le premier sorti prend le haggis et les cartes du dernier : 36 points en
// tout à deux, 50 à trois. Paris de 5, 15 ou 30 d'être le premier sorti : tenu, on le marque ; manqué, il va au
// premier sorti et à qui n'avait pas parié. Partie en 250 ou 350 points ; à égalité en tête, on continue.
const CARTES_HAGGIS = { 2: 36, 3: 50 };
const PARIS_HAGGIS = [5, 15, 30];
const MAIN_HAGGIS = 17;
const seuilHaggis = (seuil) => (seuil === 350 ? 350 : 250);
const restees = (n) => `${cartes(n)} restée${n > 1 ? 's' : ''}`;

export const haggis = jeuABareme({
  id: 'haggis', nom: 'Haggis', joueurs: [2, 3],
  options: [{ id: 'seuil', nom: 'Partie', defaut: 250, choix: [{ valeur: 250, nom: '250 points' }, { valeur: 350, nom: '350 points' }] }],
  optionsDe: (detail) => ({ seuil: seuilHaggis(detail?.seuil) }),
  reglage: ({ seuil } = {}) => ({ seuil: seuilHaggis(seuil) }),
  seuil: (detail) => seuilHaggis(detail?.seuil),
  table: (partie) => {
    const choix = partie.participants.map((p) => ({ valeur: p.id }));
    const deux = partie.participants.length === 2;
    const premier = { cle: 'premier', type: 'jetons', titre: deux ? 'Qui est sorti ?' : 'Qui est sorti le premier ?', choix, manque: 'Indique qui est sorti le premier.' };
    return deux ? [premier] : [premier, { cle: 'deuxieme', type: 'jetons', titre: 'Et le deuxième ?', choix, manque: 'Indique qui est sorti le deuxième.' }];
  },
  champs: (partie) => {
    const deux = partie.participants.length === 2;
    const total = CARTES_HAGGIS[partie.participants.length] ?? 50;
    return [
      { cle: 'pari', type: 'jetons', titre: 'Son pari', aide: 'Sortir le premier', defaut: 0, choix: [{ valeur: 0, nom: 'Aucun' }, ...PARIS_HAGGIS.map((v) => ({ valeur: v, nom: String(v) }))] },
      { cle: 'adverse', type: 'puces', titre: () => (deux ? 'Cartes de l’adversaire' : 'Cartes du plus chargé'), aide: '5 points chacune', min: 1, max: MAIN_HAGGIS, ruban: true,
        si: (main, donne, id) => donne.table?.premier === id,
        manque: (qui) => (deux ? `Indique combien de cartes restaient à l’adversaire ${de(qui)} à sa sortie.` : `Indique combien de cartes avait l’adversaire le plus chargé à la sortie ${de(qui)}.`) },
      { cle: 'dernier', type: 'puces', titre: () => 'Cartes du dernier joueur', aide: '5 points chacune', min: 1, max: MAIN_HAGGIS, ruban: true,
        si: (main, donne, id) => !deux && donne.table?.deuxieme === id && donne.table?.premier !== id,
        manque: (qui) => `Indique combien de cartes restaient au dernier joueur à la sortie ${de(qui)}.` },
      { cle: 'cartes', type: 'pave', titre: (qui) => `Cartes prises par ${qui}`, precision: `En points, sur ${total}`, max: total,
        manque: (qui) => `Tape les points des cartes prises par ${qui}.` },
    ];
  },
  compter(donne, partie, { nom }) {
    const ids = idsDe(partie);
    const { premier, deuxieme } = donne.table;
    const pariDe = (id) => donne.mains[id].pari ?? 0;
    const compte = { points: {}, lignes: {} };
    for (const id of ids) {
      const main = donne.mains[id];
      const lignes = [`Cartes prises : ${main.cartes}`];
      let total = main.cartes;
      if (id === premier) {
        lignes.push(ids.length === 2 ? `${restees(main.adverse)} à ${nom(ids.find((autre) => autre !== id))} × 5 = ${5 * main.adverse}` : `${cartes(main.adverse)} chez l’adversaire le plus chargé × 5 = ${5 * main.adverse}`);
        total += 5 * main.adverse;
      } else if (ids.length === 3 && id === deuxieme) {
        lignes.push(`${restees(main.dernier)} au dernier × 5 = ${5 * main.dernier}`);
        total += 5 * main.dernier;
      }
      const pari = pariDe(id);
      if (pari && id === premier) { lignes.push(`Pari de ${pari} tenu : ${pari}`); total += pari; }
      // Le pari manqué d'un autre joueur va au premier sorti et à qui n'avait pas parié.
      for (const autre of ids) {
        if (autre === id || autre === premier || !pariDe(autre) || (id !== premier && pari)) continue;
        lignes.push(`Pari manqué ${de(nom(autre))} : ${pariDe(autre)}`);
        total += pariDe(autre);
      }
      if (pari && id !== premier) lignes.push(`Pari de ${pari} manqué`);
      compte.points[id] = total;
      compte.lignes[id] = lignes;
    }
    return compte;
  },
  controle(donne, partie) {
    const ids = idsDe(partie);
    if (ids.length === 3 && donne.table.deuxieme === donne.table.premier) return 'Le deuxième sorti ne peut pas être le premier : touche un autre joueur.';
    const total = CARTES_HAGGIS[ids.length];
    const comptes = somme(ids.map((id) => donne.mains[id].cartes));
    return comptes === total ? null : `Les cartes valent ${total} points à ${ids.length === 2 ? 'deux' : 'trois'} joueurs : ${comptes} sont comptés.`;
  },
  court: (donne, partie, nom) => `${nom(donne.table.premier)} sort${partie.participants.length === 3 ? `, puis ${nom(donne.table.deuxieme)}` : ''}`,
  rappel: [
    'À la fin de chaque manche, indique qui est sorti (à trois : le premier, puis le deuxième), le pari de chacun, puis tape les points de ses cartes prises.',
    'Cartes prises : les 3, 5, 7 et 9 valent 1 point, le valet 2, la dame 3, le roi 5. Le premier sorti prend aussi le haggis et les cartes restées au dernier joueur. L’app vérifie le total : 36 points à deux joueurs, 50 à trois.',
    'Qui sort marque 5 points par carte restée chez l’adversaire. À trois, le premier sorti compte l’adversaire qui a le plus de cartes à ce moment-là, le deuxième sorti les cartes du dernier.',
    'Paris de 5, 15 ou 30 points d’être le premier sorti : tenu, on le marque ; manqué, il va au premier sorti et, à trois, à l’adversaire qui n’avait pas parié.',
    'On joue jusqu’à 250 points, ou 350 pour une partie longue. À égalité en tête, on joue une manche de plus.',
  ],
});
// À égalité en tête, la partie continue : le seuil ne suffit pas.
const auSeuilHaggis = haggis.finie;
haggis.finie = function finie(partie) {
  if (!auSeuilHaggis.call(this, partie)) return false;
  const totaux = Object.values(this.totaux(partie));
  return totaux.filter((t) => t === Math.max(...totaux)).length === 1;
};

// --- When I Dream ---
// 4 à 10 joueurs, une manche par joueur : chacun rêve une fois. Fée : 1 point par carte jaune (mot trouvé).
// Croque-mitaine : 1 par carte bleue (mot raté ou passé). Rêveur : 1 par carte jaune, 2 de plus s'il cite tous les
// mots jaunes. Marchand de sable : à égalité des deux côtés, les jaunes plus 2 ; à une carte d'écart, le plus grand
// côté ; au-delà, le plus petit. Une carte de pénalité coûte 1 point à la fin ; égalité : le moins de pénalités.
// Rôles du jeu selon la tablée (fées, croque-mitaines, marchands de sable) ; une carte reste de côté à chaque manche.
const ROLES_DU_REVE = { 4: [1, 1, 2], 5: [2, 1, 2], 6: [3, 2, 1], 7: [3, 2, 2], 8: [4, 3, 1], 9: [4, 3, 2], 10: [5, 4, 1] };
const ROLES_REVE = [
  { valeur: 'reveur', nom: 'Rêveur' },
  { valeur: 'fee', nom: 'Fée', un: 'une seule fée', des: 'fées' },
  { valeur: 'croque', nom: 'Croque-mitaine', un: 'un seul croque-mitaine', des: 'croque-mitaines' },
  { valeur: 'marchand', nom: 'Marchand de sable', un: 'un seul marchand de sable', des: 'marchands de sable' },
];
export const marchandDeSable = (jaunes, bleues) => {
  const ecart = Math.abs(jaunes - bleues);
  return ecart === 0 ? jaunes + 2 : ecart === 1 ? Math.max(jaunes, bleues) : Math.min(jaunes, bleues);
};
const cotes = (donne) => ({ jaunes: donne.table?.jaunes ?? 0, bleues: donne.table?.bleues ?? 0 });
const cartesDeCouleur = (n, couleur) => `${cartes(n)} ${couleur}${n > 1 ? 's' : ''}`;
const penalitesDuReve = (partie) => {
  const jouees = whenIDream.jouees(partie);
  return Object.fromEntries(idsDe(partie).map((id) => [id, somme(jouees.map((donne) => donne.mains?.[id]?.penalites ?? 0))]));
};

export const whenIDream = jeuABareme({
  id: 'when-i-dream', nom: 'When I Dream', joueurs: [4, 10],
  nbManches: (partie) => partie.participants.length,
  table: () => [
    { cle: 'jaunes', type: 'pas', titre: 'Côté jaune', precision: 'Mots trouvés', min: 0, max: 30, forme: 'jaune' },
    { cle: 'bleues', type: 'pas', titre: 'Côté bleu', precision: 'Mots ratés ou passés', min: 0, max: 30, forme: 'bleu' },
    { cle: 'recit', type: 'coche', titre: 'Le rêveur cite tous les mots jaunes', precision: '+2' },
  ],
  champs: () => [
    { cle: 'role', type: 'jetons', titre: 'Son rôle', colonnes: 2, avance: true, choix: ROLES_REVE.map(({ valeur, nom }) => ({ valeur, nom })), manque: (qui) => `Indique le rôle ${de(qui)}.` },
    { cle: 'penalites', type: 'pas', titre: 'Cartes de pénalité', precision: '1 point de moins à la fin', min: 0, max: 9 },
  ],
  main(main, { donne }) {
    const { jaunes, bleues } = cotes(donne);
    const penalites = main.penalites ? [`${cartes(main.penalites)} de pénalité, à ôter à la fin`] : [];
    if (main.role === 'reveur') {
      const recit = Boolean(donne.table?.recit);
      return { points: jaunes + (recit ? 2 : 0), lignes: [`Rêveur : ${cartesDeCouleur(jaunes, 'jaune')}`, ...(recit ? ['Tous les mots cités : 2'] : []), ...penalites] };
    }
    if (main.role === 'fee') return { points: jaunes, lignes: [`Fée : ${cartesDeCouleur(jaunes, 'jaune')}`, ...penalites] };
    if (main.role === 'croque') return { points: bleues, lignes: [`Croque-mitaine : ${cartesDeCouleur(bleues, 'bleue')}`, ...penalites] };
    const ecart = Math.abs(jaunes - bleues);
    const gain = marchandDeSable(jaunes, bleues);
    const comment = ecart === 0 ? `égalité des deux côtés, ${jaunes} + 2` : ecart === 1 ? `une carte d’écart, le plus grand côté, ${gain}` : `${ecart} cartes d’écart, le plus petit côté, ${gain}`;
    return { points: gain, lignes: [`Marchand de sable : ${comment}`, ...penalites] };
  },
  controle(donne, partie, { nom }) {
    const ids = idsDe(partie);
    const ceux = (role) => ids.filter((id) => donne.mains[id].role === role);
    const reveurs = ceux('reveur');
    if (!reveurs.length) return 'Personne ne rêve : touche « Rêveur » pour celui qui portait le masque.';
    if (reveurs.length > 1) return 'Un seul rêveur par manche : les autres ont reçu une carte de rôle.';
    const jeu = ROLES_DU_REVE[ids.length];
    for (const [i, role] of ROLES_REVE.slice(1).entries()) {
      if (jeu && ceux(role.valeur).length > jeu[i]) return jeu[i] === 1 ? `Il n’y a qu’${role.un} à ${ids.length} joueurs.` : `Il n’y a que ${jeu[i]} ${role.des} à ${ids.length} joueurs.`;
    }
    const { jaunes, bleues } = cotes(donne);
    if (!(jaunes + bleues)) return 'Compte les cartes des deux côtés du plateau, le jaune et le bleu.';
    const donnes = partie.detail?.donnes ?? [];
    const m = donnes.indexOf(donne);
    const deja = donnes.findIndex((autre, i) => autre !== donne && (m < 0 || i < m) && autre.mains?.[reveurs[0]]?.role === 'reveur');
    return deja >= 0 ? `${nom(reveurs[0])} a déjà rêvé à la manche ${deja + 1} : chacun rêve une seule fois.` : null;
  },
  court(donne, partie, nom) {
    const { jaunes, bleues } = cotes(donne);
    return `${nom(idsDe(partie).find((id) => donne.mains[id].role === 'reveur'))} rêve : ${jaunes} jaune${jaunes > 1 ? 's' : ''}, ${bleues} bleue${bleues > 1 ? 's' : ''}`;
  },
  libelleFinal: 'Cartes de pénalité',
  final: (partie) => Object.fromEntries(Object.entries(penalitesDuReve(partie)).map(([id, n]) => [id, n ? -n : 0])),
  departage: (partie) => Object.fromEntries(Object.entries(penalitesDuReve(partie)).map(([id, n]) => [id, n ? -n : 0])),
  rappel: [
    'Autant de manches que de joueurs : chacun rêve une fois. À la fin de la manche, compte les cartes du côté jaune (mots trouvés) et du côté bleu (mots ratés ou passés), puis touche le rôle de chacun.',
    'Fée : 1 point par carte jaune. Croque-mitaine : 1 point par carte bleue. Rêveur : 1 point par carte jaune, et 2 de plus s’il cite tous les mots jaunes en racontant son rêve.',
    'Marchand de sable : à égalité des deux côtés, 1 point par carte jaune et 2 de plus ; à une carte d’écart, le plus grand des deux nombres ; au-delà, le plus petit. Exemple : 3 jaunes et 2 bleues donnent 3 aux fées, 2 aux croque-mitaines, 3 au marchand de sable, 5 au rêveur qui a tout cité.',
    'Un indice interdit vaut une carte de pénalité : note-la chez le fautif, elle coûte 1 point à la fin. Égalité : le moins de pénalités, sinon la victoire est partagée.',
  ],
});

// --- Blueprints ---
// 2 à 4 joueurs, trois manches. Le score d'un bâtiment (dés et plan) ne sert qu'à classer : le meilleur prend la
// médaille d'or (3 points), le deuxième l'argent (2), le troisième le bronze (1) ; à trois, pas de bronze ; à deux,
// l'argent seul, au meilleur. Quatre prix à 2 points, chacun à un seul bâtiment par manche. Égalité de bâtiments :
// les matériaux demandés (l'app demande le rang des ex æquo). Égalité finale : prix, puis or, argent, bronze.
const MEDAILLES = { 2: ['argent'], 3: ['or', 'argent'], 4: ['or', 'argent', 'bronze'] };
const VALEUR_MEDAILLE = { or: 3, argent: 2, bronze: 1 };
const NOM_MEDAILLE = { or: 'médaille d’or', argent: 'médaille d’argent', bronze: 'médaille de bronze' };
const PLACES_BLUEPRINTS = ['le meilleur', 'le deuxième', 'le troisième'];
const VALEUR_PRIX = 2;
const PRIX_BLUEPRINTS = [
  { valeur: 'gratte-ciel', face: 'Gratte-ciel', nom: 'Prix du gratte-ciel : cinq étages ou plus', court: 'gratte-ciel', du: 'du gratte-ciel' },
  { valeur: 'integrite', face: 'Intégrité', nom: 'Prix de l’intégrité : quatre dés de même valeur', court: 'intégrité', du: 'de l’intégrité' },
  { valeur: 'geometre', face: 'Géomètre', nom: 'Prix du géomètre : les valeurs de 1 à 6', court: 'géomètre', du: 'du géomètre' },
  { valeur: 'materiaux', face: 'Matériaux', nom: 'Prix des matériaux : cinq dés d’une couleur', court: 'matériaux', du: 'des matériaux' },
];
const EN_LETTRES = ['', 'Un', 'Deux', 'Trois', 'Quatre'];
// Les bâtiments d'une manche, du meilleur au moins bon : le score, puis le rang donné aux ex æquo.
const classementBlueprints = (donne, ids) => [...ids].sort((a, b) => donne.mains[b].batiment - donne.mains[a].batiment || (donne.mains[a].rang ?? 0) - (donne.mains[b].rang ?? 0));
const prixDe = (main) => PRIX_BLUEPRINTS.filter((prix) => (main.prix ?? []).includes(prix.valeur));

export const blueprints = jeuABareme({
  id: 'blueprints', nom: 'Blueprints', joueurs: [2, 4],
  nbManches: 3,
  champs: (partie) => [
    { cle: 'batiment', type: 'pave', titre: (qui) => `Bâtiment ${de(qui)}`, precision: 'Dés et plan', max: 99,
      manque: (qui) => `Tape le score du bâtiment ${de(qui)}.` },
    { cle: 'rang', type: 'jetons', titre: 'Égalité : son rang', aide: 'Matériaux demandés', choix: partie.participants.map((p, i) => ({ valeur: i + 1, nom: i ? `${i + 1}e` : '1er' })),
      si: (main, donne, id, p) => nombre(main.batiment) && idsDe(p).some((autre) => autre !== id && donne.mains?.[autre]?.batiment === main.batiment),
      manque: (qui) => `${qui} est à égalité : indique son rang parmi les ex æquo, aux matériaux demandés.` },
    { cle: 'prix', type: 'cartes', facultatif: true, titre: (qui) => `Prix ${de(qui)}`, aide: '2 points chacun', fois: 1, colonnes: 4,
      rangs: [{ cartes: PRIX_BLUEPRINTS.map(({ valeur, face, nom }) => ({ valeur, face, nom })) }] },
  ],
  compter(donne, partie) {
    const ids = idsDe(partie);
    const compte = { points: {}, lignes: {} };
    classementBlueprints(donne, ids).forEach((id, i) => {
      const main = donne.mains[id];
      const medaille = MEDAILLES[ids.length]?.[i];
      const prix = prixDe(main);
      const lignes = [medaille ? `Bâtiment à ${points(main.batiment)}, ${PLACES_BLUEPRINTS[i]} : ${NOM_MEDAILLE[medaille]}, ${VALEUR_MEDAILLE[medaille]}` : `Bâtiment à ${points(main.batiment)} : pas de médaille`];
      if (prix.length === 1) lignes.push(`Prix ${prix[0].du} : ${VALEUR_PRIX}`);
      else if (prix.length) lignes.push(`${EN_LETTRES[prix.length]} prix (${prix.map((x) => x.court).join(', ')}) : ${VALEUR_PRIX * prix.length}`);
      compte.points[id] = (medaille ? VALEUR_MEDAILLE[medaille] : 0) + VALEUR_PRIX * prix.length;
      compte.lignes[id] = lignes;
    });
    return compte;
  },
  controle(donne, partie, { nom }) {
    const ids = idsDe(partie);
    for (const prix of PRIX_BLUEPRINTS) {
      if (ids.filter((id) => (donne.mains[id].prix ?? []).includes(prix.valeur)).length > 1) return `Le prix ${prix.du} ne va qu’à un seul bâtiment par manche.`;
    }
    for (const id of ids) {
      const egaux = ids.filter((autre) => donne.mains[autre].batiment === donne.mains[id].batiment);
      if (new Set(egaux.map((autre) => donne.mains[autre].rang)).size < egaux.length) return `${enumerer(egaux.map(nom))} ont ${points(donne.mains[id].batiment)} : donne-leur des rangs différents.`;
    }
    return null;
  },
  court: (donne, partie, nom) => `${partie.participants.length === 2 ? 'Argent' : 'Or'} : ${nom(classementBlueprints(donne, idsDe(partie))[0])}`,
  // Égalité finale : le plus de prix, puis de médailles d'or, d'argent, de bronze.
  departage(partie) {
    const ids = idsDe(partie);
    const compte = Object.fromEntries(ids.map((id) => [id, { prix: 0, or: 0, argent: 0, bronze: 0 }]));
    for (const donne of blueprints.jouees(partie).filter((d) => !blueprints.manque(d, partie))) {
      classementBlueprints(donne, ids).forEach((id, i) => {
        const medaille = MEDAILLES[ids.length]?.[i];
        if (medaille) compte[id][medaille] += 1;
        compte[id].prix += prixDe(donne.mains[id]).length;
      });
    }
    return Object.fromEntries(ids.map((id) => [id, compte[id].prix * 1e6 + compte[id].or * 1e4 + compte[id].argent * 100 + compte[id].bronze]));
  },
  rappel: [
    'Trois manches. À la fin de chacune, tape le score du bâtiment de chacun : l’app classe les bâtiments et donne les médailles.',
    'Score d’un bâtiment : 6 points si le plan est suivi à la lettre ; bois, 2 par dé orange voisin de chaque dé orange ; recyclé, 2, 5, 10, 15, 20 ou 30 de un à six dés verts ; pierre, 2, 3, 5 ou 8 par dé noir selon l’étage ; verre, la face visible de chaque dé transparent.',
    'Médailles : or 3 points, argent 2, bronze 1. À trois, pas de bronze ; à deux, l’argent seul, au meilleur bâtiment. À égalité, les matériaux demandés tranchent : l’app demande le rang de chaque ex æquo.',
    'Prix, 2 points chacun, un seul bâtiment par prix et par manche : gratte-ciel (cinq étages ou plus), intégrité (quatre dés de même valeur), géomètre (les valeurs de 1 à 6), matériaux (cinq dés d’une couleur).',
    'Égalité à la fin : le plus de prix, puis de médailles d’or, d’argent, de bronze.',
  ],
});

// --- Tussie Mussie ---
// 2 à 4 joueurs, trois manches. Chacun finit la manche avec quatre fleurs rangées de gauche à droite, au bouquet (face
// visible) ou en souvenir (face cachée, révélée au décompte). 1 point par cœur, plus l'effet de chaque fleur ; les
// effets « avant le décompte » (pied-d'alouette, gueule de loup, souci) se jouent sur la table, l'app compte ce qui
// reste. Le souci fait défausser une autre fleur : il en reste trois, et ses deux voisines se touchent.
// Noms français : chèvrefeuille, gueule de loup et hyacinthe sont lus (édition Iello), les autres sont de Claude.
// « coupe » : le nom avec une césure douce, pour les cartes étroites.
export const FLEURS = [
  { id: 'camelia', nom: 'Camélia', couleur: 'rouge', coeurs: 1 },
  { id: 'rose-rouge', nom: 'Rose rouge', couleur: 'rouge', coeurs: 0 },
  { id: 'tulipe-rouge', nom: 'Tulipe rouge', couleur: 'rouge', coeurs: 0 },
  { id: 'amaryllis', nom: 'Amaryllis', coupe: 'Ama\u00ADryllis', couleur: 'rouge', coeurs: 0 },
  { id: 'pivoine', nom: 'Pivoine', couleur: 'rose', coeurs: 1 },
  { id: 'phlox', nom: 'Phlox', couleur: 'rose', coeurs: 2 },
  { id: 'rose-rose', nom: 'Rose rose', couleur: 'rose', coeurs: 0 },
  { id: 'pied-d-alouette', nom: 'Pied-d’alouette', couleur: 'rose', coeurs: 0 },
  { id: 'myosotis', nom: 'Myosotis', couleur: 'violet', coeurs: 1 },
  { id: 'hyacinthe', nom: 'Hyacinthe', coupe: 'Hya\u00ADcinthe', couleur: 'violet', coeurs: 0 },
  { id: 'violette', nom: 'Violette', couleur: 'violet', coeurs: 0 },
  { id: 'gueule-de-loup', nom: 'Gueule de loup', couleur: 'violet', coeurs: 1 },
  { id: 'gardenia', nom: 'Gardénia', couleur: 'blanc', coeurs: 0 },
  { id: 'marguerite', nom: 'Marguerite', coupe: 'Margue\u00ADrite', couleur: 'blanc', coeurs: 0 },
  { id: 'orchidee', nom: 'Orchidée', couleur: 'blanc', coeurs: 1 },
  { id: 'chevrefeuille', nom: 'Chèvrefeuille', coupe: 'Chèvre\u00ADfeuille', couleur: 'jaune', coeurs: 1 },
  { id: 'oeillet', nom: 'Œillet', couleur: 'jaune', coeurs: 0 },
  { id: 'souci', nom: 'Souci', couleur: 'jaune', coeurs: 2 },
];
const COULEURS_DES_FLEURS = ['rouge', 'rose', 'violet', 'blanc', 'jaune'];
const FLEUR = Object.fromEntries(FLEURS.map((f) => [f.id, f]));
const coeursDe = (n) => `${n} cœur${n > 1 ? 's' : ''}`;

// Ce que chaque fleur ajoute à ses cœurs : [points, pourquoi]. « e » : le bouquet entier, « i » : sa place dans la rangée.
const EFFETS_DES_FLEURS = {
  'rose-rouge': (e) => [e.coeurs, 'un par cœur'],
  'tulipe-rouge': (e) => [e.deCouleur('rouge'), 'fleurs rouges'],
  amaryllis: (e) => [e.auBouquet, 'fleurs du bouquet'],
  pivoine: (e) => [e.auBouquet === 2 ? 2 : 0, 'deux fleurs au bouquet'],
  'rose-rose': (e) => [e.deCouleur('rose'), 'fleurs roses'],
  myosotis(e, i) { const n = somme(e.voisines(i).map((c) => c.coeurs)); return [n, `${coeursDe(n)} voisin${n > 1 ? 's' : ''}`]; },
  hyacinthe: (e) => [e.coeurs === 0 ? 3 : 0, 'aucun cœur'],
  violette: (e) => [e.deCouleur('violet'), 'fleurs violettes'],
  gardenia: (e) => [e.enSouvenir, 'souvenirs'],
  marguerite: (e, i) => [e.cartes.filter((c, j) => j !== i && c.coeurs === 0).length, 'autres fleurs sans cœur'],
  chevrefeuille(e, i) { const n = e.voisines(i).filter((c) => !c.souvenir).length; return [n, `${n} voisine${n > 1 ? 's' : ''} au bouquet`]; },
  oeillet: (e) => [e.couleurs, 'couleurs'],
};

function compterFleursEn(ordre, souvenirs, couleurOrchidee) {
  const cartes = ordre.map((id) => ({ ...FLEUR[id], couleur: id === 'orchidee' ? couleurOrchidee : FLEUR[id].couleur, souvenir: souvenirs.includes(id) }));
  const e = {
    cartes,
    coeurs: somme(cartes.map((c) => c.coeurs)),
    auBouquet: cartes.filter((c) => !c.souvenir).length,
    enSouvenir: cartes.filter((c) => c.souvenir).length,
    couleurs: new Set(cartes.map((c) => c.couleur)).size,
    deCouleur: (couleur) => cartes.filter((c) => c.couleur === couleur).length,
    voisines: (i) => [cartes[i - 1], cartes[i + 1]].filter(Boolean),
  };
  const detail = cartes.map((c, i) => {
    const [plus, pourquoi] = EFFETS_DES_FLEURS[c.id]?.(e, i) ?? [0, ''];
    return { id: c.id, points: c.coeurs + plus, pourquoi: plus ? pourquoi : '' };
  });
  return { points: somme(detail.map((d) => d.points)), cartes: detail };
}

// Le score d'une rangée de fleurs, de gauche à droite ; « souvenirs » : celles qui sont face cachée. L'orchidée prend
// la couleur qui rapporte le plus (« orchidee » : cette couleur, ou null si elle reste blanche).
export function compterFleurs(ordre, souvenirs = []) {
  let meilleur = { ...compterFleursEn(ordre, souvenirs, 'blanc'), orchidee: null };
  if (!ordre.includes('orchidee')) return meilleur;
  for (const couleur of COULEURS_DES_FLEURS.filter((c) => c !== 'blanc')) {
    const essai = compterFleursEn(ordre, souvenirs, couleur);
    if (essai.points > meilleur.points) meilleur = { ...essai, orchidee: couleur };
  }
  return meilleur;
}

// Quatre fleurs, ou trois avec le souci. Trois sans lui : le pied-d'alouette a remplacé le souci après sa défausse.
const assezDeFleurs = (posees) => posees.length === (posees.includes('souci') ? 3 : 4) || (posees.length === 3 && posees.includes('pied-d-alouette'));

export const tussieMussie = jeuABareme({
  id: 'tussie-mussie', nom: 'Tussie Mussie', joueurs: [2, 4],
  nbManches: 3,
  champs: () => [
    { cle: 'souvenirs', type: 'faces', de: 'fleurs', titre: (qui) => `Fleurs ${de(qui)}`, aide: 'Touche pour retourner', haut: 'bouquet', bas: 'souvenir', places: 4,
      vide: 'Touche d’abord une fleur, plus bas.', absente: 'Cette fleur n’est pas dans la rangée.' },
    { cle: 'fleurs', type: 'cartes', titre: 'De gauche à droite', aide: '♥ : un cœur', fois: 1, total: 4, ordonnees: true, assez: assezDeFleurs,
      trop: 'Quatre fleurs au plus : touche une fleur choisie pour la reprendre.',
      rangs: COULEURS_DES_FLEURS.map((couleur) => ({ forme: couleur, cartes: FLEURS.filter((f) => f.couleur === couleur)
        .map((f) => ({ valeur: f.id, face: f.coupe ?? f.nom, nom: `${f.nom}${f.coeurs ? `, ${coeursDe(f.coeurs)}` : ''}`, note: '♥'.repeat(f.coeurs) })) })),
      manque(qui, posees) {
        const n = posees?.length ?? 0;
        if (!n) return `Touche les fleurs ${de(qui)}, de gauche à droite.`;
        if (posees.includes('souci') && n > 3) return `Avec le Souci, ${qui} ne garde que trois fleurs : reprends la fleur défaussée.`;
        return `${qui} a ${n} fleur${n > 1 ? 's' : ''} : il en faut ${posees.includes('souci') ? 3 : 4}.`;
      } },
  ],
  main(main) {
    const compte = compterFleurs(main.fleurs, main.souvenirs ?? []);
    return {
      points: compte.points,
      lignes: compte.cartes.map((c) => {
        const pourquoi = c.id === 'orchidee' && compte.orchidee ? `comptée en ${compte.orchidee}` : c.pourquoi;
        return `${FLEUR[c.id].nom} : ${c.points}${pourquoi ? ` (${pourquoi})` : ''}`;
      }),
    };
  },
  controle(donne, partie, { nom }) {
    const ids = idsDe(partie);
    for (const fleur of FLEURS) {
      const chez = ids.filter((id) => donne.mains[id].fleurs.includes(fleur.id));
      if (chez.length > 1) return `${fleur.nom} est chez ${nom(chez[0])} et chez ${nom(chez[1])} : chaque fleur n’existe qu’une fois.`;
    }
    return null;
  },
  court: (donne, partie, nom, marques) => `Meilleur bouquet : ${meilleurs(partie, nom, marques)}`,
  rappel: [
    'Trois manches. À la fin de chacune, on révèle ses souvenirs et on joue les effets « avant le décompte » : le Pied-d’alouette (piocher deux fleurs, en échanger une), la Gueule de loup (retourner jusqu’à deux fleurs), le Souci (défausser une autre fleur). Puis touche les fleurs de chacun, de gauche à droite, et retourne ses souvenirs : l’app compte.',
    '1 point par cœur, au bouquet comme en souvenir. Rose rouge : 1 par cœur. Tulipe rouge, Rose rose, Violette : 1 par fleur de leur couleur, elles comprises. Œillet : 1 par couleur différente. L’Orchidée prend la couleur qui rapporte le plus.',
    'Amaryllis : 1 par fleur du bouquet. Gardénia : 1 par souvenir. Pivoine : 2 si le bouquet compte exactement deux fleurs. Marguerite : 1 par autre fleur sans cœur. Hyacinthe : 3 si l’on n’a aucun cœur.',
    'Myosotis : 1 par cœur de ses voisines. Chèvrefeuille : 1 par voisine qui est au bouquet. Avec le Souci il reste trois fleurs, et les deux voisines de la fleur défaussée se touchent.',
    'Le plus haut total l’emporte. À égalité, on compare les fleurs de la dernière manche : le nom qui vient le premier dans l’alphabet, tel qu’imprimé, gagne ; l’app laisse la victoire partagée.',
  ],
});

// --- Colosseum ---
// 3 à 5 joueurs, cinq tours (les « manches » de l'app). À chaque tour, chacun donne au plus un spectacle : le nombre de spectateurs du programme
// (déjà réduit s'il manque des éléments), plus ce qui attire la foule. Le score d'un joueur n'est pas une somme : c'est
// son meilleur spectacle (« cumul: max »). À la fin de chaque tour sauf le dernier, celui dont le meilleur spectacle
// depuis le début est le plus grand reçoit un podium, qui ajoute 3 à ses spectacles suivants : l'app le donne seule ;
// à égalité il va au plus riche, et les ex æquo ont une coche au tour suivant.
const TOURS_COLOSSEUM = 5;
const PROGRAMME_MAX = 200;
const PODIUM = 3;
const JETONS_COLOSSEUM = [
  { valeur: 'ancien', face: 'Ancien', nom: 'Ancien programme, déjà joué', note: '+5', points: 5, fois: 4, tropDeFois: 'Quatre anciens programmes au plus.' },
  { valeur: 'abonne', face: 'Abonné', nom: 'Abonnement', note: '+5', points: 5, fois: 10, tropDeFois: 'Dix abonnements au plus.' },
  { valeur: 'vedette', face: 'Vedette', nom: 'Récompense de vedette, son élément en scène', note: '+4', points: 4, fois: 7, tropDeFois: 'Sept récompenses de vedette au plus.' },
  { valeur: 'medaille', face: 'Médaille', nom: 'Médaille de l’Empereur rendue', note: '+3', points: 3, fois: 9, tropDeFois: 'Neuf médailles au plus.' },
  { valeur: 'empereur', face: 'Empereur', nom: 'L’Empereur dans son arène', note: '+7', points: 7, fois: 1 },
  { valeur: 'consul', face: 'Consul', nom: 'Un Consul dans son arène', note: '+5', points: 5, fois: 2, tropDeFois: 'Deux Consuls au plus.' },
  { valeur: 'senateur', face: 'Sénateur', nom: 'Un Sénateur dans son arène', note: '+3', points: 3, fois: 3, tropDeFois: 'Trois Sénateurs au plus.' },
];
const NOBLES_COLOSSEUM = [['consul', 2, 'Consuls'], ['senateur', 3, 'Sénateurs']];
const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

// Les spectateurs d'un spectacle : { points, lignes }. « atouts » : les jetons touchés ; « podiums » : ceux que le
// joueur a déjà gagnés.
export function spectateursColosseum(programme, atouts = [], podiums = 0) {
  if (!programme) return { points: 0, lignes: ['Pas de spectacle à cette manche'] };
  const gain = (jeton) => atouts.filter((a) => a === jeton).length * JETONS_COLOSSEUM.find((j) => j.valeur === jeton).points;
  const groupe = (parts) => { const dits = parts.filter(([, n]) => n > 0).map(([mot, n]) => `${mot} +${n}`); return dits.length ? majuscule(dits.join(', ')) : null; };
  const lignes = [
    groupe([['anciens', gain('ancien')], ['abonnés', gain('abonne')], ['vedettes', gain('vedette')]]),
    groupe([['Empereur', gain('empereur')], ['Consuls', gain('consul')], ['Sénateurs', gain('senateur')]]),
    groupe([['podiums', PODIUM * podiums], ['médailles', gain('medaille')]]),
  ].filter(Boolean);
  return { points: programme + somme(JETONS_COLOSSEUM.map((j) => gain(j.valeur))) + PODIUM * podiums, lignes: [`Programme : ${programme}`, ...lignes] };
}

// Ce qui ne tient pas debout dans un tour complet : les nobles n'existent qu'en un, deux et trois exemplaires, et un
// podium disputé à égalité (« egaux ») se coche chez un seul joueur. « tour » : le numéro du tour qui a fini à égalité.
function souciColosseum(donne, ids, egaux, tour, nom = (id) => id) {
  const jetons = (id) => donne.mains?.[id]?.atouts ?? [];
  const chez = (liste) => enumerer(liste.map((id) => `chez ${nom(id)}`));
  const empereurs = ids.filter((id) => jetons(id).includes('empereur'));
  if (empereurs.length > 1) return `Il n’y a qu’un Empereur : il est compté ${chez(empereurs)}.`;
  for (const [jeton, max, mot] of NOBLES_COLOSSEUM) {
    const n = somme(ids.map((id) => jetons(id).filter((a) => a === jeton).length));
    if (n > max) return `Il n’y a que ${max} ${mot} : ${n} sont comptés.`;
  }
  if (egaux.length > 1) {
    const coches = egaux.filter((id) => donne.mains?.[id]?.podium);
    if (!coches.length) return `Égalité à la manche ${tour} : coche le podium chez le plus riche, ${egaux.map(nom).join(' ou ')}.`;
    if (coches.length > 1) return `Un seul podium pour la manche ${tour} : il est coché ${chez(coches)}.`;
  }
  return null;
}

// La partie déroulée tour après tour, sans passer par le module (qui s'en sert pour compter) : pour chaque tour,
// { egaux (les ex æquo du tour d'avant, qui se disputent son podium), podiums (ceux de chacun avant ce tour),
// points, meilleur (le meilleur spectacle de chacun, ce tour compris), meneurs (ceux qui mènent après ce tour) }.
// Un tour incomplet, ou qui ne tient pas debout, ne marque rien.
function derouleColosseum(partie, donnes = partie.detail?.donnes ?? []) {
  const ids = idsDe(partie);
  const meilleur = Object.fromEntries(ids.map((id) => [id, 0]));
  const podiums = Object.fromEntries(ids.map((id) => [id, 0]));
  let meneurs = [];
  return donnes.map((donne, m) => {
    const mains = donne.mains ?? {};
    const egaux = meneurs.length > 1 ? meneurs : [];
    if (meneurs.length === 1) podiums[meneurs[0]] += 1;
    else for (const id of egaux) if (mains[id]?.podium) podiums[id] += 1;
    const avant = { ...podiums };
    const complet = ids.every((id) => Number.isInteger(mains[id]?.programme) && mains[id].programme >= 0 && mains[id].programme <= PROGRAMME_MAX);
    const valable = complet && !souciColosseum(donne, ids, egaux, m);
    const points = Object.fromEntries(ids.map((id) => [id, valable ? spectateursColosseum(mains[id].programme, mains[id].atouts ?? [], avant[id]).points : 0]));
    for (const id of ids) meilleur[id] = Math.max(meilleur[id], points[id]);
    const max = Math.max(...ids.map((id) => meilleur[id]));
    meneurs = ids.filter((id) => meilleur[id] === max);
    return { tour: m, egaux, podiums: avant, points, meilleur: { ...meilleur }, meneurs };
  });
}
// L'état d'un tour ; un tour qui n'est pas encore rangé dans la partie vient après tous les autres.
function etatColosseum(partie, donne) {
  const donnes = partie.detail?.donnes ?? [];
  const m = donnes.indexOf(donne);
  return m >= 0 ? derouleColosseum(partie)[m] : derouleColosseum(partie, [...donnes, donne]).at(-1);
}

export const colosseum = jeuABareme({
  id: 'colosseum', nom: 'Colosseum', joueurs: [3, 5],
  nbManches: TOURS_COLOSSEUM,
  cumul: 'max',
  fin: { phrase: 'le meilleur spectacle l’emporte' },
  libelleTotal: 'Meilleur',
  champs: () => [
    { cle: 'programme', type: 'pave', titre: (qui) => `Programme ${de(qui)}`, precision: '0 sans spectacle', max: PROGRAMME_MAX,
      manque: (qui) => `Il manque le programme ${de(qui)}.` },
    { cle: 'atouts', type: 'cartes', facultatif: true, titre: 'Ce qui attire la foule', aide: 'Un toucher par jeton', fois: 10, colonnes: 4,
      rangs: [{ cartes: JETONS_COLOSSEUM.slice(0, 4) }, { cartes: JETONS_COLOSSEUM.slice(4) }] },
    { cle: 'podium', type: 'coche', titre: 'Podium à l’égalité', precision: 'Le plus riche le reçoit',
      si: (main, donne, id, partie) => etatColosseum(partie, donne).egaux.includes(id) },
  ],
  main: (main, { id, donne, partie }) => spectateursColosseum(main.programme, main.atouts ?? [], etatColosseum(partie, donne).podiums[id] ?? 0),
  controle(donne, partie, { nom }) {
    const etat = etatColosseum(partie, donne);
    return souciColosseum(donne, idsDe(partie), etat.egaux, etat.tour, nom);
  },
  // Le résumé d'un tour : à qui va son podium ; au dernier tour, le meilleur spectacle de la partie.
  court(donne, partie, nom) {
    const etat = etatColosseum(partie, donne);
    if (etat.tour >= TOURS_COLOSSEUM - 1) return `Meilleur spectacle : ${enumerer(etat.meneurs.map(nom))} (${etat.meilleur[etat.meneurs[0]]})`;
    return etat.meneurs.length > 1 ? `Podium : ${etat.meneurs.map(nom).join(' ou ')}, au plus riche` : `Podium : ${nom(etat.meneurs[0])}`;
  },
  rappel: [
    'Cinq tours de jeu, que l’app appelle des manches. À chaque tour, pour chaque joueur : tape le nombre de spectateurs du programme qu’il joue, déjà réduit s’il lui manque des éléments (0 s’il ne donne pas de spectacle), puis touche ce qui attire la foule, un toucher par jeton.',
    'Chaque ancien programme déjà joué et chaque abonnement : 5. Chaque récompense de vedette dont l’élément est en scène : 4. Dans son arène : l’Empereur 7, un Consul 5, un Sénateur 3. Chaque médaille de l’Empereur rendue : 3.',
    'Podiums : à la fin de chaque tour sauf le dernier, le joueur dont le meilleur spectacle depuis le début est le plus grand reçoit un podium, qui ajoute 3 à chacun de ses spectacles suivants. L’app le donne seule ; à égalité il va au plus riche, et l’app demande chez qui à la manche suivante.',
    'Le score n’est pas une somme : seul compte le meilleur spectacle de chacun, et le plus grand gagne. Égalité : le plus riche, puis le plus de récompenses de vedette ; l’app partage la victoire.',
  ],
});

export const BAREMES = [lama, gangOfFour, stickEm, tumblinDice, crescendo, nokosuDice, haggis, whenIDream, blueprints, tussieMussie, colosseum];
