// Manches à barème (étape 12, famille 6) : des jeux marqués manche par manche où chacun dit ce qu'il lui reste,
// ce qu'il a pris ou ce qu'il a posé, et où l'app applique le barème. Un socle commun, réglé par jeu : les jeux
// sont décrits dans js/jeux/baremes.js, l'écran est js/ecrans/bareme.js. Fonctions pures, testées dans
// tests/bareme.test.js. Le socle des donnes (js/jeux/donnes.js) apporte les totaux, la fin et le classement.
//
// Détail enregistré : { …réglages, donnes: [{ table: { cle: valeur }, mains: { p1: { cle: valeur } } }, …] }.
// « table » : ce qui se dit une fois pour la tablée (jetons, puces, coche ou pas à pas) ; « mains » : ce que chaque
// joueur saisit.
//
// « regle » : ce que demande jeuDeDonnes (id, nom, joueurs, mot, sens, seuil, nbManches, reglage, departage, rappel), et
//   table(partie) → champs de la tablée, champs(partie) → champs de chaque joueur (une liste, ou une fonction),
//   main(main, { id, donne, partie, nb, avant, nom }) → { points, lignes } pour un joueur, ou null tant que cela ne se
//     calcule pas (« main » ne porte que les champs montrés ; « avant » : les totaux avant cette manche),
//   compter(donne, partie, contexte) → { points: { id }, lignes: { id: [texte] } } quand les joueurs dépendent les uns
//     des autres (à la place de « main »),
//   controle(donne, partie, { avant, nom }) → message si la manche, complète, ne tient pas debout, sinon null,
//   court(donne, partie, nom, points) → la manche en quelques mots (feuille de marque, détail d'une partie).
//
// Un champ : { cle, type, titre, aide (quelques mots à droite du titre), precision (sous le libellé d'une coche, d'un
//   pas à pas ou d'un nombre au pavé), manque (texte, ou fonction du nom du joueur), si(main, donne, id, partie) }.
//   « manque » reçoit aussi ce qui est déjà saisi dans le champ : (nom du joueur, valeur).
//   « jetons » : un choix parmi « choix: [{ valeur, nom, precision }] » (« defaut » : la valeur prise sans toucher,
//                « colonnes » : en combien de colonnes les ranger) ;
//   « puces »  : un nombre de « min » à « max », une puce par nombre (« note(n) » écrit sous la puce ; « ruban » : une
//                seule rangée qui défile) ;
//   « pave »   : un nombre de 0 à « max », tapé au pavé ;
//   « cartes » : des cartes à toucher, « rangs: [{ titre, cartes: [{ valeur, face, nom }] }] » ; « fois » : combien de
//                fois la même (1 : le toucher la pose, puis la reprend), « total » : combien en tout, « rien » : le
//                libellé du jeton qui dit « aucune » (sans lui, il faut au moins une carte), « facultatif » : jamais
//                exigées (des prix que l'on a, ou pas), « assez(posées) » : vrai quand le compte y est (d'ici là la
//                main reste à saisir) ; une carte peut porter une « note » (écrite dessous), un rang une « forme »
//                (classe bm-forme-<forme>), et « ordonnees » numérote les cartes dans l'ordre où on les touche ;
//                une carte peut aussi avoir son propre maximum (« fois » de la carte, lu par « foisDe » ; à 1, un
//                second toucher la reprend) et son propre refus (« tropDeFois ») ;
//   « coche »  : oui ou non, jamais exigé ; « pas » : un petit nombre au pas à pas, 0 par défaut, jamais exigé ;
//   « faces »  : les cartes choisies dans le champ « de » (sa clé), rangées dans l'ordre où elles ont été touchées,
//                chacune à l'endroit ou retournée ; le champ porte la liste des cartes retournées, jamais exigée
//                (« places » : combien de places montrer, « haut » et « bas » : le mot de chaque état, « vide » :
//                ce que dit une place vide qu'on touche, « absente » : le refus d'une carte non choisie).
//                Une carte reprise perd ce qu'elle portait.
import { jeuDeDonnes, idsDe, moins, signe } from './donnes.js';

const liste = (x, ...args) => (typeof x === 'function' ? x(...args) : x) ?? [];
const points = (n) => `${moins(n)} point${Math.abs(n) > 1 ? 's' : ''}`;
export const cartesDe = (champ) => champ.rangs.flatMap((rang) => rang.cartes);
const exige = (champ) => !champ.facultatif && (['puces', 'pave', 'cartes'].includes(champ.type) || (champ.type === 'jetons' && champ.defaut === undefined));

// Une valeur est-elle saisie, et permise par le champ ?
function saisie(champ, v) {
  if (champ.type === 'jetons') return champ.choix.some((c) => c.valeur === v);
  if (champ.type === 'puces' || champ.type === 'pave') return Number.isInteger(v) && v >= (champ.min ?? 0) && v <= champ.max;
  if (champ.type === 'cartes') return Array.isArray(v) && (v.length > 0 || Boolean(champ.rien)) && v.every((x) => cartesDe(champ).some((c) => c.valeur === x)) && (!champ.assez || champ.assez(v));
  return true;
}

export function jeuABareme(regle) {
  const tableDe = (partie) => liste(regle.table, partie);
  const mainDe = (donne, id) => donne.mains?.[id] ?? {};
  const champsDe = (partie, donne, id) => liste(regle.champs, partie).filter((c) => !c.si || c.si(mainDe(donne, id), donne, id, partie));
  // La main d'un joueur, réduite aux champs qui se montrent.
  const montree = (partie, donne, id) => Object.fromEntries(champsDe(partie, donne, id).filter((c) => c.cle in mainDe(donne, id)).map((c) => [c.cle, mainDe(donne, id)[c.cle]]));
  const complete = (donne, partie, id) => champsDe(partie, donne, id).every((c) => !exige(c) || saisie(c, mainDe(donne, id)[c.cle]));
  const tableComplete = (donne, partie) => tableDe(partie).every((c) => !exige(c) || saisie(c, donne.table?.[c.cle]));
  let module = null;
  // Totaux avant cette manche (ceux de toute la partie si la manche n'en fait pas partie).
  const contexte = (donne, partie, nom, id = null) => ({
    id, donne, partie, nom, nb: partie.participants.length,
    get avant() { const m = (partie.detail?.donnes ?? []).indexOf(donne); return module.totaux(partie, m >= 0 ? m : Infinity); },
  });
  const calcul = (donne, partie, id, nom) => regle.main(montree(partie, donne, id), contexte(donne, partie, nom, id));
  const elaguer = (partie, donne, id) => {
    const main = donne.mains?.[id];
    if (!main) return;
    const montres = new Set(champsDe(partie, donne, id).map((c) => c.cle));
    for (const cle of Object.keys(main)) if (!montres.has(cle)) delete main[cle];
    // Un champ « faces » ne garde que les cartes encore choisies.
    for (const champ of liste(regle.champs, partie)) {
      if (champ.type !== 'faces' || !(champ.cle in main)) continue;
      const reste = main[champ.cle].filter((v) => (main[champ.de] ?? []).includes(v));
      if (reste.length) main[champ.cle] = reste; else delete main[champ.cle];
    }
  };

  module = jeuDeDonnes({
    mot: 'manche',
    ...regle,
    tableDe, champsDe, complete, cartesDe,
    // Tous les champs d'un joueur, montrés ou non : l'écran les bâtit une fois, puis cache ceux qui ne se montrent pas.
    tousLesChamps: (partie) => liste(regle.champs, partie),

    nouvelleDonne: () => ({ table: {}, mains: {} }),
    vide: (donne) => !Object.keys(donne.table ?? {}).length && !Object.values(donne.mains ?? {}).some((main) => Object.keys(main).length),

    // Écrit un champ de la tablée (id nul) ou d'un joueur ; rien, faux ou nul l'efface. Ce qui ne se montre plus s'efface avec.
    poser(partie, donne, id, cle, valeur) {
      const cible = id === null ? (donne.table ??= {}) : ((donne.mains ??= {})[id] ??= {});
      if (valeur === undefined || valeur === null || valeur === false) delete cible[cle]; else cible[cle] = valeur;
      for (const autre of id === null ? Object.keys(donne.mains ?? {}) : [id]) elaguer(partie, donne, autre);
    },

    // Touche une carte d'un champ « cartes ». Rend un message si elle est refusée, sinon null.
    // Combien de fois une carte peut être posée : son propre maximum, sinon celui du champ.
    foisDe: (champ, valeur) => cartesDe(champ).find((c) => c.valeur === valeur)?.fois ?? champ.fois ?? 1,

    toucher(partie, donne, id, champ, valeur) {
      const posees = [...(mainDe(donne, id)[champ.cle] ?? [])];
      const fois = this.foisDe(champ, valeur);
      const deja = posees.filter((v) => v === valeur).length;
      if (fois === 1 && deja) {
        const reste = posees.filter((v) => v !== valeur);
        this.poser(partie, donne, id, champ.cle, reste.length ? reste : null);
        return null;
      }
      if (deja >= fois) return cartesDe(champ).find((c) => c.valeur === valeur)?.tropDeFois ?? champ.tropDeFois ?? `Pas plus de ${fois} fois la même.`;
      if (Number.isInteger(champ.total) && posees.length >= champ.total) return champ.trop ?? `Pas plus de ${champ.total} en tout.`;
      this.poser(partie, donne, id, champ.cle, [...posees, valeur]);
      return null;
    },
    // Reprend la dernière carte touchée ; la dernière reprise, le champ redevient « à saisir ».
    retirer(partie, donne, id, champ) {
      const posees = (mainDe(donne, id)[champ.cle] ?? []).slice(0, -1);
      this.poser(partie, donne, id, champ.cle, posees.length ? posees : null);
    },

    // Retourne une carte choisie (champ « faces »), ou la remet à l'endroit. Rend un message si elle n'est pas choisie, sinon null.
    retourner(partie, donne, id, champ, valeur) {
      if (!(mainDe(donne, id)[champ.de] ?? []).includes(valeur)) return champ.absente ?? 'Cette carte n’est pas choisie.';
      const retournees = mainDe(donne, id)[champ.cle] ?? [];
      const suite = retournees.includes(valeur) ? retournees.filter((v) => v !== valeur) : [...retournees, valeur];
      this.poser(partie, donne, id, champ.cle, suite.length ? suite : null);
      return null;
    },

    manque(donne, partie, nom = (id) => id) {
      const dire = (champ, qui, valeur) => (typeof champ.manque === 'function' ? champ.manque(qui, valeur) : champ.manque) ?? `Il manque : ${champ.titre}.`;
      for (const champ of tableDe(partie)) if (exige(champ) && !saisie(champ, donne.table?.[champ.cle])) return dire(champ, null, donne.table?.[champ.cle]);
      for (const id of idsDe(partie)) {
        for (const champ of champsDe(partie, donne, id)) if (exige(champ) && !saisie(champ, mainDe(donne, id)[champ.cle])) return dire(champ, nom(id), mainDe(donne, id)[champ.cle]);
      }
      return regle.controle?.(donne, partie, contexte(donne, partie, nom)) ?? null;
    },

    // Ce que marque un joueur dont la main est complète, même si la manche ne l'est pas encore ; sinon null.
    // Quand les joueurs dépendent les uns des autres (« compter »), il faut la manche entière, et qu'elle tienne debout.
    apercu(donne, partie, id, nom = (x) => x) {
      if (regle.compter) {
        if (this.manque(donne, partie, nom)) return null;
        const compte = regle.compter(donne, partie, contexte(donne, partie, nom));
        return { points: compte.points[id], lignes: compte.lignes?.[id] ?? [] };
      }
      if (!regle.main || !complete(donne, partie, id)) return null;
      return calcul(donne, partie, id, nom);
    },

    marque(donne, partie, nom = (id) => id) {
      const ids = idsDe(partie);
      const compte = regle.compter
        ? regle.compter(donne, partie, contexte(donne, partie, nom))
        : (() => { const parts = ids.map((id) => [id, calcul(donne, partie, id, nom)]); return { points: Object.fromEntries(parts.map(([id, c]) => [id, c.points])), lignes: Object.fromEntries(parts.map(([id, c]) => [id, c.lignes ?? []])) }; })();
      const court = regle.court?.(donne, partie, nom, compte.points) ?? '';
      return {
        points: compte.points, court, titre: court,
        lignes: [ids.map((id) => `${nom(id)} ${signe(compte.points[id])}`).join(', ')],
        parJoueur: Object.fromEntries(ids.map((id) => [id, { titre: `${nom(id)} : ${points(compte.points[id])}`, lignes: compte.lignes?.[id] ?? [] }])),
      };
    },
  });
  // tableComplete sert à l'écran : la tablée d'abord, puis les joueurs.
  module.tableComplete = tableComplete;
  return module;
}
