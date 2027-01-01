// Portefeuilles : socle des jeux où la fortune de chacun est faite de parts multipliées par une valeur commune à la
// table (le cours d'une compagnie, le facteur de puissance d'une nation, les pièces visibles d'une station), plus des
// lignes propres à chacun (argent, compagnies privées, primes). Fonctions pures, testées dans tests/portefeuille.test.js ;
// les dix jeux de la famille sont décrits dans js/jeux/portefeuilles.js, l'écran commun est js/ecrans/portefeuille.js.
// Les jeux à valeur commune (famille 5) sont dans js/jeux/valeurs-communes.js ; « portefeuilleParManches », en bas de
// ce fichier, tient le même portefeuille manche par manche (Botswana).
//
// Ce que l'écran sur mesure apporte : la valeur commune se saisit une seule fois, dans l'onglet de la table ;
// chaque joueur ne saisit plus que ses parts.
//
// « regles » :
//   id, nom, joueurs [min, max], rappel ;
//   main : { titre (« Portefeuille »), manque (« le portefeuille ») } comment l'écran et les messages nomment ce qu'un
//     joueur saisit (« Figurines de Camille », « Il manque les figurines de Camille ») ;
//   cours : { nom, min (0 ; négatif : le pavé reçoit une touche de signe), max, manque (« un cours »),
//     somme (ce que les valeurs de tous les titres doivent faire en tout : toutes sont alors demandées),
//     facteur(v) facultatif : ce que vaut une unité pour la valeur saisie,
//     fixe : la valeur de tous les titres quand il n'y en a pas à saisir (l'écran n'a alors pas d'onglet de table) } ;
//   titres : [{ id, court, nom, couleur, signe }] (compagnies, nations ; signe -1 : un titre compté en moins) ;
//     ou « variantes » : une option de lancement qui les choisit ;
//   parts : { nom (« action »), max (au pavé), total (ce qu'un titre compte de parts : plafond contrôlé à la fin) } ;
//   sortes : [{ id, nom, poids, titres }] quand un titre se détient sous plusieurs formes (action fractionnée :
//     poids 2 ; jeton de brèche : poids -1) ; « titres » réserve une sorte à quelques titres ;
//   obligations : [{ id, nom, valeur, credit }] à la place des parts : des jetons en un seul exemplaire par titre ;
//   lignes : [{ id, nom, fois, par, arrondi, max, exige, manque }] un nombre au pavé (« par: 2 » : 1 point par 2, au
//     plancher, ou au-dessus avec arrondi « haut » ; « exige » : chaque joueur doit la saisir, zéro compris), ou [{ id, nom, jetons: [{ id, nom, valeur }], unique }], ou une carte d'appui
//     [{ id, nom, appui: 2 }] : ses jetons sont les titres, un seul par joueur, qui compte pour deux parts du titre ;
//     ou la place sur une piste [{ id, nom, ordre: true, manque }] : des jetons « 1er », « 2e »..., un seul par joueur
//     et un seul joueur par place ;
//   rangs : { ligne } au lieu de multiplier, chaque titre classe ses porteurs (le plus de parts, puis le mieux placé
//     sur la piste « ligne ») : le premier prend toute la valeur commune, chacun des suivants la moitié du précédent,
//     au plancher (les quartiers de Rialto) ; tous doivent alors avoir leur place sur la piste ;
//   partage(valeur, [{ id, unites }], { titre }) → { gains: { id: n }, reste } : ce qu'un titre rapporte à chacun quand
//     ce n'est ni une multiplication ni un classement (la prime d'un hors-la-loi, les jetons payés au plus gros
//     porteur) ; « bilan(partie, idTitre) » le rend, « gain » y lit la part d'un joueur ;
//   virtuel : { id, nom, court, si(n) } un joueur virtuel qui prend sa place dans les classements sans rien marquer ;
//   majorite : { seul, partage } prime au plus gros porteur de chaque titre ;
//   departage : { par: 'ligne', ligne } | { par: 'unites', titre } | { par: 'ordre', ligne } | { par: 'credits' }
//     | { par: 'calcul', critere(partie, id, jeu) } | { par: 'question', titre, question, gagne, manque } ; « puis » : la même question, posée quand le premier
//     critère laisse encore une égalité en tête.
//
// Formes singulières (famille 7 : QE, Cléopâtre, New Angeles ; js/jeux/singuliers.js) :
//   un titre « si(n) » n'existe qu'à certaines tablées : le détail garde alors « tablee », le nombre de participants
//     (« depart(options, n) ») ; « selonTablee: true » le garde sans titre conditionnel ;
//   une ligne « bareme » ([0, 1, 3, 6, 10], ou une fonction de la tablée qui le rend) : les points du nombre saisi ;
//   une ligne « muet: true » se saisit sans rien marquer (des amulettes, une carte Rival) ; « ecrit(n) » : comment la
//     tuile écrit un très grand nombre ; « aide(n) » : la consigne quand sa tuile est choisie ;
//   une ligne à jetons « seul: true » : un seul jeton par joueur ; avec « unique », un seul joueur par jeton ;
//     « exige » vaut aussi pour elle ; un jeton peut porter « court », ce que la tuile écrit en grand ; « chez: 'carte' » :
//     ce qu'un jeton pris écrit devant le nom de son porteur (« carte de Camille » au lieu de « chez Camille ») ;
//   cours.exige : toutes les valeurs communes sont demandées ; « sortes: [] » : aucun titre ne se détient ;
//   bonus(partie, id, jeu) → [{ nom, points }] : des primes calculées, ajoutées au total ;
//   hors(partie, jeu) → [id] : les joueurs éliminés ; ils ne gagnent pas et partagent la dernière place ;
//   gagnants(partie, jeu) → [id] : les vainqueurs quand le plus gros total ne suffit pas à le dire (plusieurs, ou aucun) ;
//   sort(partie, id, jeu) → une phrase sur le sort du joueur (« Éliminé : le plus dépensier »), ou null ;
//   controle(partie, jeu) → un message qui retient la fin de partie, ou null ;
//   un titre peut porter « max » (le plafond de sa valeur commune, à la place de cours.max : « maxCours ») et
//     « ecrit(v) » (ce que sa tuile écrit à la place du nombre : « Oui », « Non ») ;
//   tableau(partie, jeu) → [{ nom, points, id, note }] : ce que l'onglet de la table écrit sous ses tuiles (la marge
//     de chaque faction, le joueur qui la mène ou null, une note) ; le détail d'une partie le reprend ;
//   fin : { plusieurs, phrase } ce que la page de fin écrit : « plusieurs » annonce plusieurs vainqueurs sans parler
//     d'égalité (« Camille, Inès et Lou gagnent »), « phrase » remplace « le score le plus haut l'emporte ».
//
// Détail enregistré : { [option], cours: { prr: 126 }, mains: { p1: { lignes: { argent: 300 }, parts: { parts: { prr: 4 } },
//   jetons: { privees: ['sv'] } } }, departage: 'p2' | 'egal' }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const nb = (x) => (saisi(x) ? x : 0);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const somme = (liste) => liste.reduce((s, v) => s + v, 0);
const sans = (objet, cle) => Object.fromEntries(Object.entries(objet ?? {}).filter(([k]) => k !== cle));
// Écrit (ou retire, si « valeur » est null) une valeur au bout d'un chemin, sans toucher à l'objet d'origine.
function poser(objet, [cle, ...reste], valeur) {
  if (!reste.length) return valeur === null || valeur === undefined ? sans(objet, cle) : { ...(objet ?? {}), [cle]: valeur };
  return { ...(objet ?? {}), [cle]: poser(objet?.[cle], reste, valeur) };
}

export function portefeuille(regles) {
  const variantes = regles.variantes ?? null;
  const sortes = regles.sortes ?? [{ id: 'parts', nom: 'Parts', poids: 1 }];
  const obligations = regles.obligations ?? null;
  const lignes = regles.lignes ?? [];
  const partsRegle = { nom: 'part', max: 99, ...(regles.parts ?? {}) };
  const coursRegle = { nom: 'Cours', min: 0, max: 9999, manque: 'un cours', ...(regles.cours ?? {}) };
  const departage = regles.departage ?? null;
  // La question qui tranche une égalité en tête : la règle de départage elle-même, ou sa suite (« puis »).
  const question = departage?.par === 'question' ? departage : departage?.puis ?? null;
  const mainRegle = { titre: 'Portefeuille', manque: 'le portefeuille', ...(regles.main ?? {}) };
  const appuis = lignes.filter((l) => l.appui);
  const rangs = regles.rangs ?? null;
  const virtuel = regles.virtuel ?? null;
  const selonTablee = Boolean(regles.selonTablee) || (regles.titres ?? []).some((t) => t.si);
  const PLACES = Array.from({ length: 8 }, (_, i) => ({ id: `r${i + 1}`, nom: i ? `${i + 1}e` : '1er', valeur: 0 }));
  const arrondir = (ligne, x) => (ligne.arrondi === 'haut' ? Math.ceil(x) : Math.floor(x));
  const choixDe = (detail) => variantes?.choix.find((c) => c.valeur === detail?.[variantes.id]) ?? variantes?.choix.find((c) => c.valeur === variantes.defaut);

  const jeu = {
    id: regles.id,
    nom: regles.nom,
    joueurs: regles.joueurs,
    rappel: regles.rappel,
    regles,
    sortes,
    lignes,
    obligations,
    coursRegle,
    partsRegle,
    mainRegle,
    question,
    selonTablee,
    // Ce que la page de fin écrit : { plusieurs (plusieurs vainqueurs ne sont pas une égalité), phrase (la règle en bref) }.
    fin: regles.fin ?? null,

    options: variantes ? [{ id: variantes.id, nom: variantes.nom, defaut: variantes.defaut,
      choix: variantes.choix.map((c) => ({ valeur: c.valeur, nom: c.nom, ...(c.precision ? { precision: c.precision } : {}) })) }] : [],
    optionsDe: (detail) => (variantes ? { [variantes.id]: choixDe(detail).valeur } : {}),
    // « n » : le nombre de participants, gardé quand des titres ou un barème en dépendent.
    depart: (options = {}, n = null) => ({ ...(variantes ? { [variantes.id]: choixDe(options).valeur } : {}), ...(selonTablee && saisi(n) ? { tablee: n } : {}), cours: {}, mains: {} }),

    // Les titres de cette partie (ils peuvent dépendre d'une option de lancement).
    titres: (detail) => (variantes ? choixDe(detail).titres : selonTablee ? regles.titres.filter((t) => !t.si || t.si(detail?.tablee ?? 0)) : regles.titres),
    titre(detail, idTitre) { return this.titres(detail).find((t) => t.id === idTitre) ?? null; },
    signe(idTitre, detail) { return this.titre(detail, idTitre)?.signe ?? 1; },
    // Les sortes de parts sous lesquelles un titre se détient.
    sortesDe: (idTitre) => sortes.filter((s) => !s.titres || s.titres.includes(idTitre)),
    main: (detail, id) => detail?.mains?.[id] ?? {},

    // La valeur commune d'un titre, telle qu'elle a été saisie, puis ce que vaut une unité.
    cours: (detail, idTitre) => (saisi(coursRegle.fixe) ? coursRegle.fixe : saisi(detail?.cours?.[idTitre]) ? detail.cours[idTitre] : null),
    // Le plafond de la valeur commune d'un titre : le sien, sinon celui de tous.
    maxCours(detail, idTitre) { return this.titre(detail, idTitre)?.max ?? coursRegle.max; },
    facteur(detail, idTitre) {
      const v = this.cours(detail, idTitre);
      if (v === null) return 0;
      return coursRegle.facteur ? coursRegle.facteur(v) : v;
    },

    nombre(detail, id, idLigne) { const n = this.main(detail, id).lignes?.[idLigne]; return saisi(n) ? n : null; },
    parts(detail, id, idSorte, idTitre) { const n = this.main(detail, id).parts?.[idSorte]?.[idTitre]; return saisi(n) ? n : null; },
    jetons(detail, id, cle) { return this.main(detail, id).jetons?.[cle] ?? []; },
    // Les jetons d'une clé : ceux d'une ligne (les titres eux-mêmes pour une carte d'appui), ou les obligations d'un titre.
    jetonsDe(cle, detail, n = PLACES.length) {
      const ligne = lignes.find((l) => l.id === cle);
      if (ligne?.ordre) return PLACES.slice(0, n);
      if (ligne?.appui) return this.titres(detail).map((t) => ({ id: t.id, nom: t.court, long: t.nom, valeur: ligne.appui }));
      return ligne?.jetons ?? obligations ?? [];
    },
    porteur(detail, ids, cle, idJeton) { return ids.find((id) => this.jetons(detail, id, cle).includes(idJeton)) ?? null; },

    // Ce qu'un joueur détient d'un titre, en unités : ses parts pondérées, ou l'intérêt de ses obligations.
    unites(detail, id, idTitre) {
      if (obligations) return somme(obligations.filter((o) => this.jetons(detail, id, idTitre).includes(o.id)).map((o) => o.valeur));
      return somme(this.sortesDe(idTitre).map((s) => nb(this.parts(detail, id, s.id, idTitre)) * (s.poids ?? 1)))
        + somme(appuis.filter((l) => this.jetons(detail, id, l.id).includes(idTitre)).map((l) => l.appui));
    },
    credit(detail, id, idTitre) { return somme((obligations ?? []).filter((o) => this.jetons(detail, id, idTitre).includes(o.id)).map((o) => o.credit ?? 0)); },
    valeur(detail, id, idTitre) { return this.unites(detail, id, idTitre) * this.facteur(detail, idTitre) * this.signe(idTitre, detail); },
    // Ce que rapporte la carte d'appui d'un joueur (déjà compté dans la valeur de son titre).
    appui(detail, id, idLigne) {
      const ligne = appuis.find((l) => l.id === idLigne);
      return ligne ? somme(this.jetons(detail, id, idLigne).map((t) => ligne.appui * this.facteur(detail, t) * this.signe(t, detail))) : 0;
    },
    pointsLigne(detail, id, idLigne) {
      const ligne = lignes.find((l) => l.id === idLigne);
      if (!ligne) return 0;
      if (ligne.appui || ligne.ordre || ligne.muet) return 0; // comptée avec son titre, simple place sur une piste, ou ligne muette
      if (ligne.bareme) {
        const bareme = typeof ligne.bareme === 'function' ? ligne.bareme(detail?.tablee ?? 0) : ligne.bareme;
        return bareme[Math.min(nb(this.nombre(detail, id, idLigne)), bareme.length - 1)];
      }
      if (ligne.jetons) return somme(ligne.jetons.filter((j) => this.jetons(detail, id, idLigne).includes(j.id)).map((j) => j.valeur));
      const n = nb(this.nombre(detail, id, idLigne)) * (ligne.fois ?? 1);
      return ligne.par ? arrondir(ligne, n / ligne.par) : n;
    },

    // --- Classement par titre (« rangs ») ---
    // Ceux qui prennent place dans les classements : les joueurs, et le joueur virtuel quand la tablée l'appelle.
    rivaux(partie) { const ids = idsDe(partie); return virtuel?.si(ids.length) ? [...ids, virtuel.id] : ids; },
    // La place d'un joueur sur la piste qui départage (1 : le mieux placé), ou null.
    rang(detail, id) {
      if (!rangs) return null;
      const i = PLACES.findIndex((r) => r.id === this.jetons(detail, id, rangs.ligne)[0]);
      return i < 0 ? null : i + 1;
    },
    sansRang(partie) { return rangs ? this.rivaux(partie).filter((id) => this.rang(partie.detail, id) === null) : []; },
    // Place et points de chaque porteur d'un titre : { p1: { place: 1, points: 11 } }. Deux porteurs que la piste ne
    // départage pas encore partagent leur place.
    places(partie, idTitre) {
      const d = partie.detail;
      const piste = (id) => this.rang(d, id) ?? 99;
      const compare = (a, b) => this.unites(d, b, idTitre) - this.unites(d, a, idTitre) || piste(a) - piste(b);
      const tries = this.rivaux(partie).filter((id) => this.unites(d, id, idTitre) > 0).sort(compare);
      const valeur = this.facteur(d, idTitre);
      const table = {};
      tries.forEach((id, i) => {
        const place = i > 0 && compare(tries[i - 1], id) === 0 ? table[tries[i - 1]].place : i + 1;
        table[id] = { place, points: Math.floor(valeur / 2 ** (place - 1)) };
      });
      return table;
    },
    // --- Partage par titre (« partage ») ---
    // Ce que la règle du jeu fait de la valeur commune d'un titre : { gains: { p1: 5 }, reste }. Sans valeur saisie,
    // rien ne se partage (reste null) ; sans règle de partage, null.
    bilan(partie, idTitre) {
      if (!regles.partage) return null;
      const d = partie.detail;
      if (this.cours(d, idTitre) === null) return { gains: {}, reste: null };
      return regles.partage(this.facteur(d, idTitre), idsDe(partie).map((id) => ({ id, unites: this.unites(d, id, idTitre) })), { titre: this.titre(d, idTitre) });
    },
    // Ce qu'un titre rapporte à un joueur : sa part du partage ou du classement, ou ses parts fois la valeur commune.
    gain(partie, id, idTitre) {
      if (regles.partage) return this.bilan(partie, idTitre).gains[id] ?? 0;
      return rangs ? this.places(partie, idTitre)[id]?.points ?? 0 : this.valeur(partie.detail, id, idTitre);
    },

    // Prime au plus gros porteur de chaque titre : { a: { ids: ['p1'], prime: 10 } }. Rien pour un titre sans porteur.
    majorites(partie) {
      if (!regles.majorite) return {};
      const ids = idsDe(partie);
      const table = {};
      for (const t of this.titres(partie.detail)) {
        const max = Math.max(0, ...ids.map((id) => this.unites(partie.detail, id, t.id)));
        if (max <= 0) continue;
        const premiers = ids.filter((id) => this.unites(partie.detail, id, t.id) === max);
        table[t.id] = { ids: premiers, prime: premiers.length > 1 ? regles.majorite.partage : regles.majorite.seul };
      }
      return table;
    },
    prime(partie, id) { return somme(Object.values(this.majorites(partie)).filter((m) => m.ids.includes(id)).map((m) => m.prime)); },

    points(partie, id) {
      const d = partie.detail;
      const parLigne = Object.fromEntries(lignes.map((l) => [l.id, this.pointsLigne(d, id, l.id)]));
      const parTitre = Object.fromEntries(this.titres(d).map((t) => [t.id, this.gain(partie, id, t.id)]));
      const prime = this.prime(partie, id);
      const bonus = somme(this.bonus(partie, id).map((b) => b.points));
      return { lignes: parLigne, titres: parTitre, prime, ...(regles.bonus ? { bonus } : {}), total: somme(Object.values(parLigne)) + somme(Object.values(parTitre)) + prime + bonus };
    },
    // Primes calculées par la règle du jeu : [{ nom, points }].
    bonus(partie, id) { return regles.bonus ? regles.bonus(partie, id, this) : []; },
    // Joueurs éliminés, vainqueurs désignés par la règle (null : le plus gros total gagne), sort d'un joueur en une phrase.
    hors(partie) { return regles.hors ? regles.hors(partie, this) : []; },
    gagnants(partie) { return regles.gagnants ? regles.gagnants(partie, this) : null; },
    sort(partie, id) { return regles.sort ? regles.sort(partie, id, this) : null; },
    // Ce que l'onglet de la table écrit sous ses tuiles : [{ nom, points, id, note }].
    tableau(partie) { return regles.tableau ? regles.tableau(partie, this) : []; },
    // Ceux qui mènent : les vainqueurs désignés, sinon le plus gros total parmi les joueurs encore en course.
    enTete(partie) {
      const designes = this.gagnants(partie);
      if (designes) return designes;
      const hors = this.hors(partie);
      const libres = idsDe(partie).filter((id) => !hors.includes(id));
      const scores = this.totaux(partie);
      const max = Math.max(...libres.map((id) => scores[id]));
      return libres.filter((id) => scores[id] === max);
    },
    total(partie, id) { return this.points(partie, id).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie, id)])); },

    saisi(detail, id) {
      const m = this.main(detail, id);
      return Object.values(m.lignes ?? {}).some(saisi) || Object.values(m.parts ?? {}).some((s) => Object.values(s ?? {}).some(saisi))
        || Object.values(m.jetons ?? {}).some((j) => j?.length > 0);
    },
    sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },
    // Les lignes exigées qu'un joueur n'a pas saisies : [{ id, ligne }].
    sansLigne(partie) {
      const vide = (id, ligne) => (ligne.jetons ? this.jetons(partie.detail, id, ligne.id).length === 0 : this.nombre(partie.detail, id, ligne.id) === null);
      return idsDe(partie).flatMap((id) => lignes.filter((ligne) => ligne.exige && vide(id, ligne)).map((ligne) => ({ id, ligne })));
    },
    detenu(partie, idTitre) {
      const d = partie.detail;
      return idsDe(partie).some((id) => this.unites(d, id, idTitre) > 0 || this.sortesDe(idTitre).some((s) => nb(this.parts(d, id, s.id, idTitre)) !== 0));
    },
    // Titres cotés ou détenus : les seuls que l'écran montre dans le portefeuille d'un joueur quand la liste est longue.
    enJeu(partie) { return this.titres(partie.detail).filter((t) => this.cours(partie.detail, t.id) !== null || this.detenu(partie, t.id)); },
    // Les titres dont il manque la valeur : ceux que quelqu'un détient, ou tous quand leur somme est imposée.
    sansCours(partie) { return this.titres(partie.detail).filter((t) => this.cours(partie.detail, t.id) === null && (saisi(coursRegle.somme) || coursRegle.exige || this.detenu(partie, t.id))); },
    sommeCours(detail) { return somme(this.titres(detail).map((t) => nb(this.cours(detail, t.id)))); },
    enTrop(partie) {
      if (!partsRegle.total || obligations) return [];
      return this.titres(partie.detail).map((titre) => ({ titre, somme: somme(idsDe(partie).map((id) => this.unites(partie.detail, id, titre.id))) }))
        .filter((t) => t.somme > partsRegle.total);
    },

    // Écritures : elles rendent un nouveau détail. « n » null vide le champ.
    fixerCours: (detail, idTitre, n) => poser(detail, ['cours', idTitre], n),
    fixerLigne: (detail, id, idLigne, n) => poser(detail, ['mains', id, 'lignes', idLigne], n),
    fixerParts: (detail, id, idSorte, idTitre, n) => poser(detail, ['mains', id, 'parts', idSorte, idTitre], n),
    // Prendre ou rendre un jeton. Un jeton unique quitte alors son porteur : « repris » dit à qui.
    basculer(detail, ids, id, cle, idJeton) {
      const ligne = lignes.find((l) => l.id === cle);
      const unique = obligations && !ligne ? true : Boolean(ligne?.unique);
      const miens = this.jetons(detail, id, cle);
      if (miens.includes(idJeton)) return { detail: poser(detail, ['mains', id, 'jetons', cle], miens.filter((j) => j !== idJeton)), repris: null };
      // Une place sur une piste : elle quitte celui qui l'avait, et remplace celle que l'on avait.
      if (ligne?.ordre) {
        const ancien = this.porteur(detail, ids.filter((autre) => autre !== id), cle, idJeton);
        const suite = ancien ? poser(detail, ['mains', ancien, 'jetons', cle], []) : detail;
        return { detail: poser(suite, ['mains', id, 'jetons', cle], [idJeton]), repris: ancien };
      }
      // Une carte d'appui, un jeton seul : un seul par joueur, le nouveau remplace l'ancien ; unique, il quitte son porteur.
      if (ligne?.appui || ligne?.seul) {
        const porteur = ligne.unique ? this.porteur(detail, ids.filter((autre) => autre !== id), cle, idJeton) : null;
        const libre = porteur ? poser(detail, ['mains', porteur, 'jetons', cle], []) : detail;
        return { detail: poser(libre, ['mains', id, 'jetons', cle], [idJeton]), repris: porteur };
      }
      const ancien = unique ? this.porteur(detail, ids.filter((autre) => autre !== id), cle, idJeton) : null;
      let suite = detail;
      if (ancien) suite = poser(suite, ['mains', ancien, 'jetons', cle], this.jetons(suite, ancien, cle).filter((j) => j !== idJeton));
      const ordre = this.jetonsDe(cle, detail).map((j) => j.id);
      const pris = [...miens, idJeton].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
      return { detail: poser(suite, ['mains', id, 'jetons', cle], pris), repris: ancien };
    },

    // Le premier critère de départage, quand la règle le calcule : une ligne, ou les parts d'un titre.
    critere(partie, id) {
      if (departage?.par === 'ligne') return nb(this.nombre(partie.detail, id, departage.ligne));
      if (departage?.par === 'unites') return this.unites(partie.detail, id, departage.titre);
      if (departage?.par === 'ordre') return 100 - (this.rang(partie.detail, id) ?? 100);
      if (departage?.par === 'calcul') return departage.critere(partie, id, this);
      return 0;
    },
    // Joueurs encore à égalité pour la première place, quand la règle demande de les départager par une question.
    aDepartager(partie) {
      if (!question || this.sansSaisie(partie).length) return [];
      const scores = this.totaux(partie);
      // Un joueur éliminé n'entre pas dans l'égalité ; des vainqueurs désignés par la règle n'en laissent aucune.
      if (regles.gagnants) return [];
      const hors = this.hors(partie);
      const ids = idsDe(partie).filter((id) => !hors.includes(id));
      if (!ids.length) return [];
      const max = Math.max(...ids.map((id) => scores[id]));
      const enTete = ids.filter((id) => scores[id] === max);
      const mieux = Math.max(...enTete.map((id) => this.critere(partie, id)));
      const premiers = enTete.filter((id) => this.critere(partie, id) === mieux);
      return premiers.length > 1 ? premiers : [];
    },
    departageValable(partie) { const d = partie.detail.departage; return d === 'egal' || this.aDepartager(partie).includes(d); },
    // Le second nombre du classement, quand la règle départage sans rien demander.
    seconds(partie) {
      const d = partie.detail;
      const ids = idsDe(partie);
      if (['ligne', 'unites', 'ordre', 'calcul'].includes(departage?.par)) {
        // Avec une question à la suite, la réponse passe devant ceux qui restaient à égalité.
        const choisi = question && this.aDepartager(partie).includes(d.departage) ? d.departage : null;
        return Object.fromEntries(ids.map((id) => [id, this.critere(partie, id) * 2 + (id === choisi ? 1 : 0)]));
      }
      if (departage?.par === 'credits') {
        // Nation par nation, de la plus puissante à la moins puissante : le plus gros crédit passe devant.
        const titres = [...this.titres(d)].sort((a, b) => nb(this.cours(d, b.id)) - nb(this.cours(d, a.id)));
        const vecteur = (id) => titres.map((t) => this.credit(d, id, t.id));
        const compare = (a, b) => { const va = vecteur(a); const vb = vecteur(b); const i = va.findIndex((v, k) => v !== vb[k]); return i < 0 ? 0 : va[i] - vb[i]; };
        const tries = [...ids].sort(compare);
        const rang = {};
        tries.forEach((id, i) => { rang[id] = i > 0 && compare(tries[i - 1], id) === 0 ? rang[tries[i - 1]] : i + 1; });
        return rang;
      }
      if (departage?.par === 'question') { const egaux = this.aDepartager(partie); return egaux.includes(d.departage) ? { [d.departage]: 1 } : null; }
      return null;
    },

    blocage(partie) {
      const manque = this.sansSaisie(partie).length;
      if (manque) return manque > 1 ? `Il manque ${mainRegle.manque} de ${manque} joueurs.` : `Il manque ${mainRegle.manque} d’un joueur.`;
      const [sansLigne] = this.sansLigne(partie);
      if (sansLigne) return `Il manque ${sansLigne.ligne.manque ?? sansLigne.ligne.nom} d’un joueur.`;
      const [sansValeur] = this.sansCours(partie);
      if (sansValeur) return `Il manque ${coursRegle.manque} : ${sansValeur.nom}.`;
      if (saisi(coursRegle.somme) && this.sommeCours(partie.detail) !== coursRegle.somme) return `Les valeurs font ${this.sommeCours(partie.detail)} en tout : il en faut ${coursRegle.somme}.`;
      if (this.sansRang(partie).length) return `Il manque ${lignes.find((l) => l.id === rangs.ligne)?.manque ?? 'une place sur la piste'}.`;
      const [trop] = this.enTrop(partie);
      if (trop) return `${trop.titre.court} : ${trop.somme} ${partsRegle.nom}s saisies, il n’en existe que ${partsRegle.total}.`;
      const refus = regles.controle ? regles.controle(partie, this) : null;
      if (refus) return refus;
      if (this.aDepartager(partie).length && !this.departageValable(partie)) return question.manque;
      return null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      // Des vainqueurs désignés par la règle (un rival secret) : ils partagent la première place, les autres la suivante.
      const designes = this.gagnants(partie);
      if (designes) return { scores, rangs: Object.fromEntries(idsDe(partie).map((id) => [id, designes.includes(id) ? 1 : designes.length + 1])), vainqueurs: idsDe(partie).filter((id) => designes.includes(id)) };
      // Les joueurs éliminés sortent du classement : ils partagent la place qui suit le dernier joueur en course.
      const hors = this.hors(partie);
      const libres = partie.participants.filter((p) => !hors.includes(p.id));
      const { rangs, vainqueurs } = classer(libres, scores, 'haut', this.seconds(partie));
      for (const id of hors) rangs[id] = libres.length + 1;
      return { scores, rangs, vainqueurs };
    },
  };
  return jeu;
}

// Le même portefeuille, manche par manche (Botswana) : une feuille par manche, les totaux s'additionnent.
// Détail enregistré : { manches: [{ cours, mains }, ...], departage }. « feuille » est le portefeuille d'une manche :
// l'écran lui confie la feuille en cours ; ce module-ci tient le compte de la partie. Une feuille vide ne compte pas.
// « seuil » : la partie s'arrête après une manche où un total l'atteint, au lieu d'un nombre de manches prévu
// (Wyatt Earp) ; « duel » : { titre, question, gagne, manque }, la question qui tranche l'égalité finale
// (« departage » : le joueur désigné, ou « egal »).
export function portefeuilleParManches(regles) {
  const feuille = portefeuille(regles);
  const jeu = {
    id: regles.id,
    nom: regles.nom,
    joueurs: regles.joueurs,
    rappel: regles.rappel,
    regles,
    options: feuille.options,
    optionsDe: (detail) => feuille.optionsDe(detail?.manches?.[0]),
    manches: true,
    feuille,
    seuil: saisi(regles.seuil) ? regles.seuil : null,
    question: regles.duel ?? null,

    depart: (options = {}) => ({ manches: [feuille.depart(options)] }),
    feuilles: (detail) => (detail?.manches?.length ? detail.manches : [feuille.depart()]),
    // Autant de manches que de joueurs (on peut convenir d'un autre nombre : l'écran laisse finir avant ou continuer).
    nbManches: (partie) => partie.participants.length,
    // Le nombre de manches prévu, ou null quand la partie s'arrête à un seuil.
    prevues(partie) { return this.seuil === null ? this.nbManches(partie) : null; },
    atteint(partie) { return this.seuil !== null && Math.max(...Object.values(this.totaux(partie))) >= this.seuil; },
    vide: (f) => !Object.values(f?.cours ?? {}).some(saisi) && !Object.keys(f?.mains ?? {}).some((id) => feuille.saisi(f, id)),
    jouees(detail) { return this.feuilles(detail).map((f, m) => m).filter((m) => !this.vide(this.feuilles(detail)[m])); },
    // La partie vue d'une manche, pour le portefeuille de cette manche.
    manche(partie, m) { return { ...partie, detail: this.feuilles(partie.detail)[m] ?? feuille.depart() }; },

    ecrire(detail, m, f) { const manches = [...this.feuilles(detail)]; manches[m] = f; return { ...detail, manches }; },
    ouvrir(detail) {
      const manches = this.feuilles(detail);
      return this.vide(manches.at(-1)) ? detail : { ...detail, manches: [...manches, feuille.depart(feuille.optionsDe(manches[0]))] };
    },

    totalManche(partie, m, id) { return m < this.feuilles(partie.detail).length ? feuille.total(this.manche(partie, m), id) : 0; },
    total(partie, id) { return somme(this.feuilles(partie.detail).map((f, m) => this.totalManche(partie, m, id))); },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie, id)])); },
    enTete(partie) {
      const scores = this.totaux(partie);
      const max = Math.max(...Object.values(scores));
      return idsDe(partie).filter((id) => scores[id] === max);
    },

    blocageManche(partie, m) { return feuille.blocage(this.manche(partie, m)); },
    blocage(partie) {
      const jouees = this.jouees(partie.detail);
      if (!jouees.length) return 'Aucune manche n’est saisie.';
      for (const m of jouees) {
        const manque = this.blocageManche(partie, m);
        if (manque) return `Manche ${m + 1} : ${manque}`;
      }
      return null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      // La réponse à la question du duel ne compte que si elle désigne un ex æquo de tête.
      const enTete = this.enTete(partie);
      const choisi = this.question && enTete.length > 1 && enTete.includes(partie.detail?.departage) ? partie.detail.departage : null;
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', choisi ? { [choisi]: 1 } : null);
      return { scores, rangs, vainqueurs };
    },
  };
  return jeu;
}
