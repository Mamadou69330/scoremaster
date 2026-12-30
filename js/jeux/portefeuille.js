// Portefeuilles : socle des jeux où la fortune de chacun est faite de parts multipliées par une valeur commune à la
// table (le cours d'une compagnie, le facteur de puissance d'une nation, les pièces visibles d'une station), plus des
// lignes propres à chacun (argent, compagnies privées, primes). Fonctions pures, testées dans tests/portefeuille.test.js ;
// les dix jeux de la famille sont décrits dans js/jeux/portefeuilles.js, l'écran commun est js/ecrans/portefeuille.js.
//
// Ce que l'écran sur mesure apporte : la valeur commune se saisit une seule fois, dans l'onglet de la table ;
// chaque joueur ne saisit plus que ses parts.
//
// « regles » :
//   id, nom, joueurs [min, max], rappel ;
//   cours : { nom, max, manque (« un cours »), facteur(v) facultatif : ce que vaut une unité pour la valeur saisie } ;
//   titres : [{ id, court, nom, couleur }] (compagnies, nations) ; ou « variantes » : une option de lancement qui les choisit ;
//   parts : { nom (« action »), max (au pavé), total (ce qu'un titre compte de parts : plafond contrôlé à la fin) } ;
//   sortes : [{ id, nom, poids }] quand un titre se détient sous plusieurs formes (action fractionnée : poids 2) ;
//   obligations : [{ id, nom, valeur, credit }] à la place des parts : des jetons en un seul exemplaire par titre ;
//   lignes : [{ id, nom, fois, max }] un nombre au pavé, ou [{ id, nom, jetons: [{ id, nom, valeur }], unique }] ;
//   majorite : { seul, partage } prime au plus gros porteur de chaque titre ;
//   departage : { par: 'ligne', ligne } | { par: 'credits' } | { par: 'question', titre, question, gagne, manque }.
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
  const coursRegle = { nom: 'Cours', max: 9999, manque: 'un cours', ...(regles.cours ?? {}) };
  const departage = regles.departage ?? null;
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

    options: variantes ? [{ id: variantes.id, nom: variantes.nom, defaut: variantes.defaut,
      choix: variantes.choix.map((c) => ({ valeur: c.valeur, nom: c.nom, ...(c.precision ? { precision: c.precision } : {}) })) }] : [],
    optionsDe: (detail) => (variantes ? { [variantes.id]: choixDe(detail).valeur } : {}),
    depart: (options = {}) => ({ ...(variantes ? { [variantes.id]: choixDe(options).valeur } : {}), cours: {}, mains: {} }),

    // Les titres de cette partie (ils peuvent dépendre d'une option de lancement).
    titres: (detail) => (variantes ? choixDe(detail).titres : regles.titres),
    main: (detail, id) => detail?.mains?.[id] ?? {},

    // La valeur commune d'un titre, telle qu'elle a été saisie, puis ce que vaut une unité.
    cours: (detail, idTitre) => (saisi(detail?.cours?.[idTitre]) ? detail.cours[idTitre] : null),
    facteur(detail, idTitre) {
      const v = this.cours(detail, idTitre);
      if (v === null) return 0;
      return coursRegle.facteur ? coursRegle.facteur(v) : v;
    },

    nombre(detail, id, idLigne) { const n = this.main(detail, id).lignes?.[idLigne]; return saisi(n) ? n : null; },
    parts(detail, id, idSorte, idTitre) { const n = this.main(detail, id).parts?.[idSorte]?.[idTitre]; return saisi(n) ? n : null; },
    jetons(detail, id, cle) { return this.main(detail, id).jetons?.[cle] ?? []; },
    // Les jetons d'une clé : ceux d'une ligne, ou les obligations d'un titre.
    jetonsDe(cle) { return lignes.find((l) => l.id === cle)?.jetons ?? obligations ?? []; },
    porteur(detail, ids, cle, idJeton) { return ids.find((id) => this.jetons(detail, id, cle).includes(idJeton)) ?? null; },

    // Ce qu'un joueur détient d'un titre, en unités : ses parts pondérées, ou l'intérêt de ses obligations.
    unites(detail, id, idTitre) {
      if (obligations) return somme(obligations.filter((o) => this.jetons(detail, id, idTitre).includes(o.id)).map((o) => o.valeur));
      return somme(sortes.map((s) => nb(this.parts(detail, id, s.id, idTitre)) * (s.poids ?? 1)));
    },
    credit(detail, id, idTitre) { return somme((obligations ?? []).filter((o) => this.jetons(detail, id, idTitre).includes(o.id)).map((o) => o.credit ?? 0)); },
    valeur(detail, id, idTitre) { return this.unites(detail, id, idTitre) * this.facteur(detail, idTitre); },
    pointsLigne(detail, id, idLigne) {
      const ligne = lignes.find((l) => l.id === idLigne);
      if (!ligne) return 0;
      if (ligne.jetons) return somme(ligne.jetons.filter((j) => this.jetons(detail, id, idLigne).includes(j.id)).map((j) => j.valeur));
      return nb(this.nombre(detail, id, idLigne)) * (ligne.fois ?? 1);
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
      const parTitre = Object.fromEntries(this.titres(d).map((t) => [t.id, this.valeur(d, id, t.id)]));
      const prime = this.prime(partie, id);
      return { lignes: parLigne, titres: parTitre, prime, total: somme(Object.values(parLigne)) + somme(Object.values(parTitre)) + prime };
    },
    total(partie, id) { return this.points(partie, id).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie, id)])); },

    saisi(detail, id) {
      const m = this.main(detail, id);
      return Object.values(m.lignes ?? {}).some(saisi) || Object.values(m.parts ?? {}).some((s) => Object.values(s ?? {}).some(saisi))
        || Object.values(m.jetons ?? {}).some((j) => j?.length > 0);
    },
    sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },
    detenu(partie, idTitre) { return idsDe(partie).some((id) => this.unites(partie.detail, id, idTitre) > 0); },
    // Titres cotés ou détenus : les seuls que l'écran montre dans le portefeuille d'un joueur quand la liste est longue.
    enJeu(partie) { return this.titres(partie.detail).filter((t) => this.cours(partie.detail, t.id) !== null || this.detenu(partie, t.id)); },
    sansCours(partie) { return this.titres(partie.detail).filter((t) => this.cours(partie.detail, t.id) === null && this.detenu(partie, t.id)); },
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
      const unique = obligations && !lignes.some((l) => l.id === cle) ? true : Boolean(lignes.find((l) => l.id === cle)?.unique);
      const miens = this.jetons(detail, id, cle);
      if (miens.includes(idJeton)) return { detail: poser(detail, ['mains', id, 'jetons', cle], miens.filter((j) => j !== idJeton)), repris: null };
      const ancien = unique ? this.porteur(detail, ids.filter((autre) => autre !== id), cle, idJeton) : null;
      let suite = detail;
      if (ancien) suite = poser(suite, ['mains', ancien, 'jetons', cle], this.jetons(suite, ancien, cle).filter((j) => j !== idJeton));
      const ordre = this.jetonsDe(cle).map((j) => j.id);
      const pris = [...miens, idJeton].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
      return { detail: poser(suite, ['mains', id, 'jetons', cle], pris), repris: ancien };
    },

    // Joueurs à égalité pour la première place, quand la règle demande de les départager par une question.
    aDepartager(partie) {
      if (departage?.par !== 'question' || this.sansSaisie(partie).length) return [];
      const scores = this.totaux(partie);
      const max = Math.max(...Object.values(scores));
      const premiers = idsDe(partie).filter((id) => scores[id] === max);
      return premiers.length > 1 ? premiers : [];
    },
    departageValable(partie) { const d = partie.detail.departage; return d === 'egal' || this.aDepartager(partie).includes(d); },
    // Le second nombre du classement, quand la règle départage sans rien demander.
    seconds(partie) {
      const d = partie.detail;
      const ids = idsDe(partie);
      if (departage?.par === 'ligne') return Object.fromEntries(ids.map((id) => [id, nb(this.nombre(d, id, departage.ligne))]));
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
      if (manque) return manque > 1 ? `Il manque le portefeuille de ${manque} joueurs.` : 'Il manque le portefeuille d’un joueur.';
      const [sansValeur] = this.sansCours(partie);
      if (sansValeur) return `Il manque ${coursRegle.manque} : ${sansValeur.nom}.`;
      const [trop] = this.enTrop(partie);
      if (trop) return `${trop.titre.court} : ${trop.somme} ${partsRegle.nom}s saisies, il n’en existe que ${partsRegle.total}.`;
      if (this.aDepartager(partie).length && !this.departageValable(partie)) return departage.manque;
      return null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', this.seconds(partie));
      return { scores, rangs, vainqueurs };
    },
  };
  return jeu;
}
