// Ce que partagent les deux suites de Très Futé ! faites à l'étape 12 : Vraiment Très Futé ! et Clever Cubed.
// Fonctions pures, testées dans tests/vraiment-tres-fute.test.js et tests/clever-cubed.test.js.
// Le cadre est le même d'une feuille à l'autre : des manches qui donnent une prime à chacun, trois pistes d'actions
// (un rond par action gagnée, le dernier rond donne une prime de plus), des primes qui s'enchaînent d'une zone à
// l'autre, des renards qui valent la zone la plus faible. Chaque jeu apporte ses zones (js/jeux/<jeu>.js).
// Très Futé ! lui-même garde son module (js/jeux/tres-fute.js), validé par Yanis à l'étape 7.
//
// Genres de primes : « relance », « retour », « joker », « plus » (un dé en plus) : des actions, comptées sur leur
// piste ; « renard » ; « ?jaune », « ?bleu »… : une marque à placer dans cette zone ; « ?noir » : dans la zone de son
// choix. Une prime « ? » demande toujours un choix (quelle case, quel nombre) : elle attend dans « primes » que le
// joueur la place ; la marque suivante dans sa zone l'honore (à défaut, un « ? » noir).
//
// Détail enregistré : { manche: 2, feuilles: { p1: { …zones du jeu…, relances: 1, plus: 0, primes: ['?bleu'] } } }.
// Le nom d'une piste (« relances », « retours », « jokers », « plus ») est aussi le champ qui compte ses actions jouées.
import { classer } from '../socle/classement.js';

export const nbManches = (nbJoueurs) => (nbJoueurs >= 4 ? 4 : nbJoueurs === 3 ? 5 : 6);
export const liste = (x) => (Array.isArray(x) ? x : []);
export const entier = (x, max) => (Number.isInteger(x) ? Math.max(0, Math.min(max, x)) : 0);
export const face = (x) => Number.isInteger(x) && x >= 1 && x <= 6;
export const somme = (nombres) => nombres.reduce((s, v) => s + v, 0);

const idsDe = (partie) => partie.participants.map((p) => p.id);

// « regles » : { id, nom, zones: ['jaune', …], pistes: { relances: { genre, ronds, fin } }, primesManches: { 1: 'relance' },
//   zonesDe(brut) : les zones d'une feuille remises en forme ; primes(f) : { clé: genre } gagnées dans les zones ;
//   marquer(f, coup), retirer(f, coup) : changent la feuille et rendent vrai, ou rendent faux ;
//   points(f) : { zone: points } ; ecrits(f, zone) (facultatif) ; rappel }.
export function feuilleFutee(regles) {
  const genresPlaces = [...regles.zones.map((z) => `?${z}`), '?noir'];
  const nomsPistes = Object.keys(regles.pistes);

  function feuilleDe(detail, idJoueur) {
    const brut = detail?.feuilles?.[idJoueur] ?? {};
    const f = regles.zonesDe(brut);
    for (const nom of nomsPistes) f[nom] = entier(brut[nom], regles.pistes[nom].ronds);
    f.primes = liste(brut.primes).filter((g) => genresPlaces.includes(g));
    return f;
  }

  // Toutes les primes gagnées par une feuille à la manche donnée : zones, manches, puis le dernier rond des pistes.
  function primesGagnees(f, manche = 1) {
    const p = { ...regles.primes(f) };
    for (const [n, genre] of Object.entries(regles.primesManches)) if (manche >= Number(n)) p[`manche:${n}`] = genre;
    const actions = Object.values(p);
    for (const [nom, piste] of Object.entries(regles.pistes)) if (actions.filter((g) => g === piste.genre).length >= piste.ronds) p[`piste:${nom}`] = piste.fin;
    return p;
  }
  const compte = (f, manche, genre) => Object.values(primesGagnees(f, manche)).filter((g) => g === genre).length;

  // Les primes nouvellement gagnées : les « ? » se mettent en attente. « connues » : celles d'avant le coup.
  function enchainer(f, manche, connues) {
    const gagnees = Object.entries(primesGagnees(f, manche)).filter(([cle]) => !(cle in connues)).map(([, genre]) => genre);
    f.primes.push(...gagnees.filter((g) => g[0] === '?'));
    return gagnees;
  }
  const avec = (detail, idJoueur, f) => ({ ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: f } });

  return {
    id: regles.id,
    nom: regles.nom,
    joueurs: [1, 4],
    zones: regles.zones,
    pistes: regles.pistes,
    primesManches: regles.primesManches,

    depart: () => ({ manche: 1, feuilles: {} }),
    manche: (detail) => (Number.isInteger(detail?.manche) && detail.manche >= 1 ? Math.min(6, detail.manche) : 1),
    feuille: feuilleDe,
    primesGagnees,

    // Inscrit une marque. Rend { detail, primes } (les genres gagnés par ce coup), ou null si la marque est impossible.
    marquer(detail, idJoueur, coup) {
      const manche = this.manche(detail);
      const f = feuilleDe(detail, idJoueur);
      const connues = primesGagnees(f, manche);
      if (!regles.zones.includes(coup?.zone) || !regles.marquer(f, coup)) return null;
      // La marque honore une prime en attente : celle de sa zone d'abord, sinon un « ? » noir.
      const i = f.primes.includes(`?${coup.zone}`) ? f.primes.indexOf(`?${coup.zone}`) : f.primes.indexOf('?noir');
      if (i >= 0) f.primes.splice(i, 1);
      const primes = enchainer(f, manche, connues);
      return { detail: avec({ ...detail, manche }, idJoueur, f), primes };
    },
    // Retire une marque. Les primes déjà annoncées restent.
    retirer(detail, idJoueur, coup) {
      const f = feuilleDe(detail, idJoueur);
      if (!regles.zones.includes(coup?.zone) || !regles.retirer(f, coup)) return null;
      return avec(detail, idJoueur, f);
    },
    // Abandonne une prime en attente (le joueur l'a placée autrement, ou n'en veut pas).
    oublierPrime(detail, idJoueur, position) {
      const f = feuilleDe(detail, idJoueur);
      if (!Number.isInteger(position) || position < 0 || position >= f.primes.length) return null;
      f.primes.splice(position, 1);
      return avec(detail, idJoueur, f);
    },
    // Les nombres écrits dans une rangée (ce qu'on lirait sur la feuille).
    ecrits(detail, idJoueur, zone) { return regles.ecrits(feuilleDe(detail, idJoueur), zone); },

    // Une piste d'actions : { gagnes, utilises, restants }.
    piste(detail, idJoueur, nom) {
      const f = feuilleDe(detail, idJoueur);
      const gagnes = Math.min(regles.pistes[nom].ronds, compte(f, this.manche(detail), regles.pistes[nom].genre));
      const utilises = Math.min(gagnes, f[nom]);
      return { gagnes, utilises, restants: gagnes - utilises };
    },
    // Joue une action (delta = 1), ou la rend (delta = -1). Rend null si c'est impossible.
    utiliser(detail, idJoueur, nom, delta = 1) {
      if (!nomsPistes.includes(nom)) return null;
      const { gagnes, utilises } = this.piste(detail, idJoueur, nom);
      const n = utilises + delta;
      if (n < 0 || n > gagnes) return null;
      return avec(detail, idJoueur, { ...feuilleDe(detail, idJoueur), [nom]: n });
    },

    nbManches: (partie) => nbManches(partie.participants.length),
    derniereManche(partie) { return this.manche(partie.detail) >= this.nbManches(partie); },
    // Passe à la manche suivante : chacun reçoit la prime de la manche. Rend { detail, prime }, ou null à la dernière.
    mancheSuivante(partie) {
      if (this.derniereManche(partie)) return null;
      const avant = this.manche(partie.detail);
      const manche = avant + 1;
      const feuilles = { ...(partie.detail.feuilles ?? {}) };
      for (const idJoueur of idsDe(partie)) {
        const f = feuilleDe(partie.detail, idJoueur);
        enchainer(f, manche, primesGagnees(f, avant));
        feuilles[idJoueur] = f;
      }
      return { detail: { ...partie.detail, manche, feuilles }, prime: regles.primesManches[manche] ?? null };
    },

    // { …une ligne par zone…, renards (nombre), renard (leurs points), total }
    decompte(detail, idJoueur) {
      const f = feuilleDe(detail, idJoueur);
      const d = regles.points(f);
      d.renards = compte(f, this.manche(detail), 'renard');
      // Un renard vaut la zone la plus faible ; si elle est à zéro ou en dessous, il ne vaut rien.
      d.renard = d.renards * Math.max(0, Math.min(...regles.zones.map((z) => d[z])));
      d.total = somme(regles.zones.map((z) => d[z])) + d.renard;
      return d;
    },
    total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },
    blocage: () => null,

    resultat(partie) {
      const scores = this.totaux(partie);
      // Égalité : le meilleur score sur une seule zone.
      const meilleure = Object.fromEntries(idsDe(partie).map((idJoueur) => { const d = this.decompte(partie.detail, idJoueur); return [idJoueur, Math.max(...regles.zones.map((z) => d[z]))]; }));
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', meilleure);
      return { scores, rangs, vainqueurs };
    },

    rappel: regles.rappel,
  };
}
