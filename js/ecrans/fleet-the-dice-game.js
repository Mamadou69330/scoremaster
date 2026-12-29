// Fleet : The Dice Game : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique
// est dans js/jeux/fleet-the-dice-game.js. La feuille entière est dans l'app, comme à Three Sisters dont elle reprend les
// cases, les pistes et le carnet (classes « sis- ») : chaque joueur remplit la sienne, le téléphone passe de main en
// main. Les deux demi-feuilles du jeu tiennent en quatre volets : les flottes (cinq colonnes, leurs licences, leurs
// bateaux), le port, le quai, les réserves (pièces, marché, revenus, score). Un toucher coche la case suivante d'une
// piste ; l'app donne ce que la case rapporte et note au carnet les étoiles à jouer. Sous la feuille, toujours
// visibles : le carnet, la manche et sa phase (le bouton passe à la phase suivante : revenus et pêche se font seuls,
// pour tous les joueurs), les pièces et les poissons.
import { app, jeuDe } from '../contexte.js';
import { h, dire, pluriel, ouvrirFeuille, action } from '../ui.js';
import {
  fleetDes as fd, ESPECES, COLONNE, PORT, QUAI, MARCHE, BONUS_CRABE, PIECES_MAX, PAS_ETOILE, MANCHES, PHASES, CAPACITE, CAPACITE_BARGE,
  CAPACITE_HUITRES, POINTS_CRABE, POINTS_RECHERCHE, ETOILES_CHANTIER, LICENCES_MAX, palierDuMarche,
} from '../jeux/fleet-the-dice-game.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const VOLETS = [['flottes', 'Flottes'], ['port', 'Port'], ['quai', 'Quai'], ['reserves', 'Réserves']];
const NOMS_PHASES = { bateaux: 'Bateaux', revenus: 'Revenus', peche: 'Pêche', ville: 'Ville' };
// Ce que donne la licence de chaque espèce, du niveau 1 au niveau 3.
const LICENCES = {
  crevette: ['le dé de crevettes vaut l’espèce qu’on veut', 'le dé de crevettes vaut l’espèce qu’on veut, et 1 étoile', 'le dé de crevettes vaut deux cases de l’espèce qu’on veut, et 1 étoile'],
  cabillaud: ['1 pièce par bateau lancé', '2 pièces par bateau lancé', '3 pièces par bateau lancé'],
  homard: ['revenus + 1 dès 2 bateaux, + 2 dès 8', 'revenus + 1 dès 2 bateaux, + 2 dès 5', 'revenus + 1 dès 2 bateaux, + 2 dès 5, + 3 dès 10'],
  espadon: ['1 étoile après la pêche', '1 étoile et 1 pièce après la pêche', '2 étoiles après la pêche'],
  huitre: ['6 poissons par bateau', '8 poissons par bateau', '10 poissons par bateau'],
};
const COURTS = { crevette: 'Crev.', cabillaud: 'Cab.', homard: 'Hom.', espadon: 'Esp.', huitre: 'Huît.' };
const EFFETS_QUAI = {
  casino: 'Relancer le dé qu’on choisit', banque: '2 points par case', buffet: 'Un dé d’espèce remplit son hexagone', chantier: 'Un dé pris comme une étoile, 3 fois',
  pub: 'Des points, s’il est plein', appats: 'Dé pris en pièce : 2 pièces', fumoir: 'Marché : + 2 pièces', conserverie: 'Revenus : + 1 par bateau plein',
};
const NOTES_PORT = { crabe: `licence : ${POINTS_CRABE.licence} pts`, club: 'P : une pêche', recherche: `${POINTS_RECHERCHE} pt chacun`, barge: null, inuit: null };
const points = (n) => pluriel(n, 'point');
const pts = (n) => `${n} pt${n > 1 ? 's' : ''}`;
const nomBonus = (id) => BONUS_CRABE.find((b) => b.id === id)?.nom ?? '';
const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

// Une case de la feuille : carrée ou ronde, cochée ou non, avec sa lettre.
function boite({ rond = false, cochee = false, texte = '', genre = '' } = {}) {
  return h('span', { class: `sis-boite${rond ? ' rond' : ''}${cochee ? ' cochee' : ''}${genre ? ` ${genre}` : ''}` }, texte ? h('span', { class: 'sis-dans' }, texte) : null, cochee ? croix(2.6) : null);
}
// Une piste (colonne d'une flotte, navire du port) : son nom, ses cases de gauche à droite. La rangée entière est le
// bouton qui coche la case suivante. Un rond « L ou B » montre « ? », puis ce qu'on y a pris.
function pisteDessinee({ id, nom, lettres, niveau, choix = [], note = null, colonnes = lettres.length, agir }) {
  let k = 0;
  const cases = lettres.map((c, i) => {
    const pris = c === '?' ? choix[k++] : null;
    const lettre = c === '?' ? (i < niveau ? pris : '?') : c;
    return h('span', { class: 'sis-case' }, boite({ rond: c !== '', cochee: i < niveau, texte: lettre, genre: lettre === 'L' ? 'p' : lettre === 'P' ? 'm' : '' }));
  });
  const pleine = niveau >= lettres.length;
  const libelle = `${nom} : ${niveau} case${niveau > 1 ? 's' : ''} sur ${lettres.length}${pleine ? ', pleine' : ''}`;
  return h('button', { class: `sis-piste${pleine ? ' pleine' : ''}`, type: 'button', 'data-piste': id, 'aria-label': libelle, onclick: agir },
    h('span', { class: 'sis-nom' }, h('b', {}, nom), note ? h('span', {}, note) : null),
    h('span', { class: 'sis-cases', style: { '--n': String(colonnes) } }, cases));
}
// Un bateau et ses poissons. « ouvertes » : les places qu'ouvre la licence (bateaux d'huîtres).
function bateauDessine({ nom, lance, poissons, capacite, ouvertes = capacite, vaut = null }) {
  const plein = lance && poissons >= ouvertes;
  const libelle = `${nom} : ${lance ? `${pluriel(poissons, 'poisson')} sur ${ouvertes}${plein ? ', plein' : ''}` : 'pas encore lancé'}`;
  return h('span', { class: `fl-bateau${lance ? '' : ' a-quai'}${plein ? ' plein' : ''}`, role: 'img', 'aria-label': libelle },
    h('span', { class: 'fl-poissons', style: { '--n': String(Math.min(5, capacite)) } }, Array.from({ length: capacite }, (_, k) => h('span', { class: `fl-poisson${k < poissons ? ' pris' : ''}${k >= ouvertes ? ' ferme' : ''}` }))),
    vaut !== null ? h('span', { class: 'fl-vaut num' }, vaut) : null);
}

export function pageComptageFleetDes(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...fd.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], volet: 'flottes' };
  let peindre = () => {};

  // Dit ce que le coup a rapporté au joueur affiché : pièces, poissons, étoiles à jouer.
  function annoncer(avant, apres, tete = null) {
    const e = fd.effets(avant, apres, vue.id);
    const morceaux = [tete,
      e.poissons > 0 ? `+ ${pluriel(e.poissons, 'poisson')}` : null,
      e.pieces > 0 ? `+ ${pluriel(e.pieces, 'pièce')}` : null,
      e.etoiles ? (e.etoiles > 1 ? `${e.etoiles} étoiles : ${e.etoiles} cases à cocher où tu veux` : 'Une étoile : une case à cocher où tu veux') : null].filter(Boolean);
    if (morceaux.length) dire(`${morceaux.join(' · ')}.`);
  }
  async function appliquer(suite, tete = null) {
    const avant = detail;
    coups.noter(detail);
    detail = suite;
    peindre();
    annoncer(avant, suite, tete);
    await enregistrer();
  }
  // Un geste : s'il est refusé, on dit pourquoi.
  function geste(suite, refus, tete = null) { if (suite) appliquer(suite, tete); else if (refus) dire(refus); }

  // Coche la case suivante d'une piste. Un rond « L ou B » où les deux se peuvent, et la licence du crabe royal,
  // ouvrent une feuille de choix.
  function cocher(section, piste, option = null) {
    const motif = fd.motif(detail, vue.id, section, piste.id, option);
    if (motif === 'pleine') { dire(section === 'quai' ? `${piste.nom} : bâtiment fini.` : `${piste.nom} : plus de case à cocher.`); return; }
    if (motif === 'choix') { demanderLicenceOuBateau(piste); return; }
    if (motif === 'bonus') { demanderBonus(piste); return; }
    if (motif) return;
    const lettre = fd.suivante(detail, vue.id, section, piste.id);
    const suite = fd.cocher(detail, vue.id, section, piste.id, option);
    let tete = null;
    if (section === 'flottes') {
      const [a, b] = [fd.etat(detail, vue.id), fd.etat(suite, vue.id)];
      if (b.licences[piste.id] > a.licences[piste.id]) tete = `${piste.nom}, licence ${b.licences[piste.id]} : ${LICENCES[piste.id][b.licences[piste.id] - 1]}`;
      else if (b.bateaux[piste.id] > a.bateaux[piste.id]) tete = `${piste.nom} : bateau lancé`;
    } else if (section === 'port') {
      tete = { L: `Crabe royal : ${nomBonus(option)}`, B: `${piste.nom} : lancé`, P: 'Club du capitaine : pêche pour toi seul' }[lettre] ?? null;
    } else if (fd.batimentFini(suite, vue.id, piste.id)) {
      tete = `${piste.nom} : bâtiment fini`;
    }
    appliquer(suite, tete);
  }
  function demanderLicenceOuBateau(x) {
    const niveau = fd.etat(detail, vue.id).licences[x.id] + 1;
    const feuille = ouvrirFeuille({
      titre: `${x.nom} : licence ou bateau ?`,
      contenu: [
        action('regle', `Licence ${niveau}`, { precision: `${majuscule(LICENCES[x.id][niveau - 1])}${niveau === LICENCES_MAX ? ` ; ${points(x.licence)} à la fin` : ''}${niveau === 2 ? ' ; 2 pièces tout de suite' : ''}`, onclick: () => { feuille.fermer(); cocher('flottes', x, 'L'); } }),
        action('drapeau', 'Bateau', { precision: `Un bateau de plus à la pêche ; ${points(x.bateau)} à la fin`, onclick: () => { feuille.fermer(); cocher('flottes', x, 'B'); } }),
      ],
      fermer: 'Annuler',
    });
  }
  function demanderBonus(crabe) {
    const libres = fd.bonusLibres(detail, vue.id);
    const preneur = (idBonus) => ids.find((id) => id !== vue.id && fd.feuille(detail, id).bonus === idBonus);
    const feuille = ouvrirFeuille({
      titre: 'Crabe royal : ton bonus de fin',
      contenu: BONUS_CRABE.map((b) => action('couronne', b.nom, {
        precision: libres.includes(b.id) ? '10 points au plus' : `Déjà pris par ${nom(preneur(b.id))}`, desactive: !libres.includes(b.id),
        onclick: () => { feuille.fermer(); cocher('port', crabe, b.id); },
      })),
      fermer: 'Annuler',
    });
  }

  // Passe à la phase suivante : l'app paie les revenus de tous, ou fait pêcher tous les bateaux.
  async function phaseSuivante() {
    const suite = fd.avancer(detail, ids);
    if (!suite) return;
    const avant = detail;
    const m = fd.manche(suite);
    const phase = PHASES[fd.phase(suite)];
    const gains = (cle) => ids.map((id) => `${nom(id)} + ${fd.effets(avant, suite, id)[cle]}`).join(', ');
    const texte = phase === 'revenus' ? `Manche ${m}, revenus : ${gains('pieces')}.`
      : phase === 'peche' ? `Manche ${m}, pêche : ${gains('poissons')}.`
        : phase === 'ville' ? `Manche ${m} : la ville.` : `Manche ${m} sur ${MANCHES} : les bateaux.`;
    coups.noter(detail);
    detail = suite;
    peindre();
    dire(texte);
    await enregistrer();
  }
  async function annuler() {
    const avant = coups.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    peindre();
    await enregistrer();
  }
  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    if (!correction && !fd.fin(p) && !await terminerAvantLaFin(`La partie dure dix manches : vous en êtes à la manche ${fd.manche(detail)}, phase « ${NOMS_PHASES[PHASES[fd.phase(detail)]]} ».`)) return;
    await conclure({ idPartie, detail, resultat: fd.resultat(p), correction });
  }

  // --- Les quatre volets de la feuille du joueur affiché ---
  const bouton = (texte, agir, classe = '') => h('button', { class: `sis-geste${classe ? ` ${classe}` : ''}`, type: 'button', onclick: agir }, texte);
  function voletFlottes(f, e) {
    return [...ESPECES.map((x) => {
      const col = f.flottes[x.id];
      const licence = e.licences[x.id];
      const ouvertes = x.id === 'huitre' ? e.capaciteHuitres : CAPACITE;
      return h('section', { class: 'fl-flotte', 'data-espece': x.id },
        pisteDessinee({ id: x.id, nom: x.nom, lettres: COLONNE, niveau: col.cases, choix: col.choix, note: `${licence} lic. · ${e.bateaux[x.id]} bat.`, agir: () => cocher('flottes', x) }),
        h('p', { class: 'fl-licence' }, h('b', {}, licence ? `Licence ${licence} : ` : 'Licence 1, à venir : '), LICENCES[x.id][Math.max(1, licence) - 1], '. ',
          h('span', { class: 'fl-n3 num' }, licence === LICENCES_MAX ? points(x.licence) : `Niveau 3 : ${pts(x.licence)}`)),
        h('div', { class: 'fl-bateaux' }, [0, 1, 2].map((k) => bateauDessine({ nom: `Bateau ${k + 1}`, lance: k < e.bateaux[x.id], poissons: col.poissons[k],
          capacite: x.id === 'huitre' ? CAPACITE_HUITRES[LICENCES_MAX] : CAPACITE, ouvertes, vaut: pts(x.bateau) }))),
        x.id === 'huitre' ? h('div', { class: 'sis-gestes fl-huitres', role: 'group', 'aria-label': 'Ce que prennent les bateaux d’huîtres à la pêche' },
          ...[['poissons', '2 poissons'], ['piece', '1 poisson et 1 pièce']].map(([choix, texte]) => h('button', { class: 'sis-geste fl-choix', type: 'button', 'aria-pressed': String(f.huitres === choix),
            onclick: () => { const suite = fd.preferer(detail, vue.id, choix); if (suite) appliquer(suite, `Huîtres à la pêche : ${texte} par bateau`); } }, texte))) : null);
    }), h('p', { class: 'sis-aide' }, 'Touche une colonne pour cocher sa case suivante. Rond L : une licence ; rond B : un bateau lancé ; rond « ? » : l’un ou l’autre. Les poissons se remplissent seuls à la pêche.')];
  }
  function voletPort(f, e, d) {
    const piste = (idNavire) => { const x = PORT.find((n) => n.id === idNavire); return pisteDessinee({ id: x.id, nom: x.nom, lettres: x.cases, niveau: f.port[x.id], note: NOTES_PORT[x.id], colonnes: 11, agir: () => cocher('port', x) }); };
    return [
      h('section', { class: 'fl-flotte port', 'data-espece': 'crabe' }, piste('crabe'),
        h('p', { class: 'fl-licence' }, f.bonus ? [h('b', {}, 'Bonus de fin : '), `${nomBonus(f.bonus)}. `, h('span', { class: 'fl-n3 num' }, points(d.bonus))] : 'Le rond L est la licence : elle fait choisir un bonus de fin, un seul joueur par bonus.'),
        h('div', { class: 'fl-bateaux' }, [0, 1, 2].map((k) => bateauDessine({ nom: `Bateau de crabe ${k + 1}`, lance: k < e.bateaux.crabe, poissons: f.crabes[k], capacite: CAPACITE, vaut: pts(POINTS_CRABE.bateau) })))),
      h('section', { class: 'fl-flotte port', 'data-espece': 'port' }, piste('club'),
        h('p', { class: 'fl-licence' }, 'Chaque rond P est une pêche pour toi seul, tout de suite, sans la prime de l’espadon.')),
      h('section', { class: 'fl-flotte port', 'data-espece': 'port' }, piste('recherche'),
        h('p', { class: 'fl-licence' }, 'Un navire de recherche ne pêche pas : il compte comme un bateau lancé. ', h('span', { class: 'fl-n3 num' }, points(POINTS_RECHERCHE * e.recherche)))),
      h('section', { class: 'fl-flotte port', 'data-espece': 'port' }, piste('barge'),
        h('p', { class: 'fl-licence' }, 'Au début de chaque pêche, la barge prend 1 poisson par bateau plein.'),
        h('div', { class: 'fl-bateaux seul' }, bateauDessine({ nom: 'Barge', lance: e.barge, poissons: f.barge, capacite: CAPACITE_BARGE }))),
      h('section', { class: 'fl-flotte port', 'data-espece': 'port' }, piste('inuit'),
        h('div', { class: 'fl-bateaux' }, [0, 1].map((k) => bateauDessine({ nom: `Canoë ${k + 1}`, lance: k < e.canoes, poissons: f.inuits[k], capacite: CAPACITE, vaut: '0 pt' })))),
    ];
  }
  function voletQuai(f, d) {
    const cartes = QUAI.map((x) => {
      const niveau = f.quai[x.id];
      const fini = niveau === x.cases;
      const vaut = x.parCase ? (niveau ? String(d.points.quai[x.id]) : `${x.parCase} par case`) : x.id === 'buffet' ? (fini ? String(d.points.quai.buffet) : '1 à 15') : String(x.points);
      return h('button', { class: `sis-outil${fini ? ' fini' : ''}`, type: 'button', 'data-outil': x.id,
        'aria-label': `${x.nom} : ${niveau} case${niveau > 1 ? 's' : ''} sur ${x.cases}${fini ? ', fini' : ''}, ${points(d.points.quai[x.id])}`, onclick: () => cocher('quai', x) },
      h('b', {}, x.nom), h('span', { class: 'sis-effet' }, EFFETS_QUAI[x.id]),
      h('span', { class: 'sis-pied-outil' }, h('span', { class: 'sis-cases-outil' }, Array.from({ length: x.cases }, (_, k) => boite({ rond: Boolean(x.parCase) || k === x.cases - 1, cochee: k < niveau }))),
        h('span', { class: 'sis-vaut num' }, vaut)));
    });
    const buffet = fd.batimentFini(detail, vue.id, 'buffet');
    const chantier = fd.batimentFini(detail, vue.id, 'chantier');
    return [
      h('div', { class: 'fl-quai' }, cartes),
      h('h3', { class: 'sis-titre' }, 'Hexagones du buffet', h('span', { class: 'num' }, buffet ? points(d.points.quai.buffet) : 'après sa case')),
      h('div', { class: 'fl-hexagones' }, ESPECES.map((x) => h('button', { class: 'fl-hexagone', type: 'button', 'data-espece': x.id, disabled: !buffet, 'aria-pressed': String(f.hexagones.includes(x.id)), 'aria-label': `Hexagone ${x.nom}`,
        onclick: () => geste(fd.hexagone(detail, vue.id, x.id), 'Hexagone déjà rempli.', `Buffet : ${x.nom.toLowerCase()}`) }, COURTS[x.id]))),
      chantier ? h('div', { class: 'sis-gestes' }, bouton(`Étoile du chantier : ${f.chantier < ETOILES_CHANTIER ? `reste ${ETOILES_CHANTIER - f.chantier}` : 'plus aucune'}`,
        () => geste(fd.etoileChantier(detail, vue.id), 'Les trois étoiles du chantier sont prises.', 'Chantier : un dé pris comme une étoile'), 'etire')) : null,
      h('p', { class: 'sis-aide' }, 'Un bâtiment ne sert et ne compte qu’une fois fini. En bleu : ses points. Un hexagone se remplit avec un dé de son espèce, pas avec une étoile.'),
    ];
  }
  function voletReserves(f, e, d) {
    const palier = palierDuMarche(e.poissons);
    const pieces = h('div', { class: 'sis-grille fl-pieces', role: 'img', 'aria-label': `${pluriel(f.pieces, 'pièce')} sur ${PIECES_MAX}` },
      Array.from({ length: PIECES_MAX }, (_, k) => {
        const etoile = (k + 1) % PAS_ETOILE === 0;
        return h('span', { class: `sis-grain${etoile ? ' etoile' : ''}${k < f.pieces ? ' plein' : ''}` }, (k + 1) % 20 === 10 ? h('span', { class: 'num' }, String(k + 1)) : null);
      }));
    const appats = fd.batimentFini(detail, vue.id, 'appats');
    return [
      h('h3', { class: 'sis-titre' }, 'Pièces', h('span', { class: 'num' }, `${f.pieces} sur ${PIECES_MAX}`)),
      pieces,
      h('div', { class: 'sis-gestes' },
        bouton('+ 1', () => geste(fd.pieces(detail, vue.id, 1), 'La piste des pièces est pleine.')),
        bouton('− 1', () => geste(fd.pieces(detail, vue.id, -1), 'Aucune pièce à retirer.')),
        bouton('Dé « trois pièces »', () => geste(fd.pieces(detail, vue.id, 3), 'La piste des pièces est pleine.'), 'etire'),
        bouton(`Dé pris en pièce : + ${appats ? 2 : 1}`, () => geste(fd.deEnPiece(detail, vue.id), 'La piste des pièces est pleine.'), 'etire')),
      h('h3', { class: 'sis-titre' }, 'Marché', h('span', {}, `${pluriel(e.poissons, 'poisson')} pêché${e.poissons > 1 ? 's' : ''}`)),
      h('ol', { class: 'sis-marche' }, MARCHE.map((p, k) => h('li', { class: p === palier ? 'atteint' : '', 'aria-current': p === palier ? 'true' : null },
        h('span', { class: 'num' }, k < MARCHE.length - 1 ? `${p.seuil} à ${MARCHE[k + 1].seuil - 1}` : `${p.seuil} et plus`), h('span', {}, pluriel(p.pieces, 'pièce'))))),
      h('div', { class: 'sis-gestes' }, bouton(`Dé Marché : + ${pluriel(e.marche, 'pièce')}`, () => geste(fd.marche(detail, vue.id), 'La piste des pièces est pleine.', 'Marché'), 'etire')),
      h('h3', { class: 'sis-titre' }, 'Revenus de la manche', h('span', { class: 'num' }, pluriel(e.revenu, 'pièce'))),
      h('p', { class: 'sis-aide' }, `${pluriel(e.lances, 'bateau lancé', 'bateaux lancés')}, ${pluriel(e.pleins, 'bateau plein', 'bateaux pleins')}. L’app paie les revenus quand on passe à la phase « Revenus ».`),
      h('h3', { class: 'sis-titre' }, 'Score', h('span', { class: 'num' }, points(d.total))),
      decompteDessine(d),
    ];
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const volets = h('div', { class: 'sis-volets', role: 'group', 'aria-label': 'Partie de la feuille' });
      const papier = h('div', { class: 'sis-papier' });
      const corps = h('main', { class: 'sis-corps' }, papier);
      const carnet = h('div', { class: 'sis-carnet' });
      const etat = h('div', { class: 'sis-etat' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      let voletPeint = null;

      peindre = () => {
        const p = partie();
        const totaux = fd.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const f = fd.feuille(detail, vue.id);
        const e = fd.etat(detail, vue.id);
        const d = fd.decompte(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(totaux[id]), enTete: (id) => maxi > 0 && totaux[id] === maxi, surChoix: (id) => { vue.id = id; peindre(); } }));
        volets.replaceChildren(...VOLETS.map(([id, texte]) => h('button', { class: 'sis-volet', type: 'button', 'aria-pressed': String(id === vue.volet), onclick: () => { vue.volet = id; peindre(); } }, texte)));
        papier.dataset.volet = vue.volet;
        const contenu = vue.volet === 'flottes' ? voletFlottes(f, e) : vue.volet === 'port' ? voletPort(f, e, d) : vue.volet === 'quai' ? voletQuai(f, d) : voletReserves(f, e, d);
        papier.replaceChildren(...contenu.filter(Boolean));
        if (voletPeint !== `${vue.volet} ${vue.id}`) { corps.scrollTop = 0; voletPeint = `${vue.volet} ${vue.id}`; }

        // Le carnet : les étoiles à jouer ; un toucher raye celle qu'on ne jouera pas.
        carnet.replaceChildren(h('span', { class: 'sis-carnet-titre' }, 'À jouer'), f.carnet.length
          ? h('span', { class: 'sis-puces' }, f.carnet.map((_, k) => h('button', { class: 'sis-puce etoile', type: 'button', 'aria-label': 'Étoile : rayer cette action', onclick: () => appliquer(fd.rayer(detail, vue.id, k)) }, 'Étoile')))
          : h('span', { class: 'sis-rien' }, 'rien pour l’instant'));
        const manche = fd.manche(detail);
        const phase = NOMS_PHASES[PHASES[fd.phase(detail)]];
        const suite = fd.prochaine(detail);
        const puis = !suite ? 'dernière phase' : suite.manche !== manche ? `puis manche ${suite.manche}` : `puis ${NOMS_PHASES[PHASES[suite.phase]]}`;
        etat.replaceChildren(
          h('button', { class: 'sis-manche', type: 'button', disabled: correction || !suite, 'aria-label': `Manche ${manche} sur ${MANCHES}, phase ${phase}. Passer à la suite : ${puis}`, onclick: phaseSuivante },
            h('b', { class: 'num' }, `Manche ${manche} · ${phase}`), h('span', {}, puis)),
          h('button', { class: 'sis-compteurs', type: 'button', 'aria-label': `${pluriel(f.pieces, 'pièce')}, ${pluriel(e.poissons, 'poisson')} : ouvrir les réserves`, onclick: () => { vue.volet = 'reserves'; peindre(); } },
            h('span', { class: 'm' }, h('b', { class: 'num' }, String(f.pieces)), 'pièces'), h('span', { class: 'c' }, h('b', { class: 'num' }, String(e.poissons)), 'poissons')));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && fd.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-fleet-des' },
        enteteComptage(jeu, idPartie, correction),
        onglets, volets, corps,
        h('div', { class: 'sis-bandeau' }, carnet, etat),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Le cadre « score final » de la feuille : les cinq sous-totaux et le total.
function decompteDessine(d) {
  const lignes = [['Poissons', d.poissons], ['Bateaux', d.bateaux], ['Licences', d.licences], ['Bâtiments', d.batiments], ['Bonus du crabe royal', d.bonus]];
  return h('dl', { class: 'sis-score' }, lignes.flatMap(([nom, n]) => [h('dt', {}, nom), h('dd', { class: 'num' }, String(n))]), h('dt', { class: 'total' }, 'Total'), h('dd', { class: 'num total' }, String(d.total)));
}

// Détail d'une partie passée : pour chacun, du premier au dernier, le score final de sa feuille et ce qu'il a bâti.
export function detailFleetDes(partie) {
  const detail = { ...fd.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const liste = (noms, vide) => (noms.length ? noms.join(', ') : vide);
  return h('div', { class: 'jeu-fleet-des detail-lc detail-sis' },
    duPremierAuDernier(partie).map((p) => {
      const d = fd.decompte(detail, p.id);
      const f = fd.feuille(detail, p.id);
      const e = fd.etat(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'sis-papier' }, decompteDessine(d)),
        h('p', { class: 'pied num' }, `${pluriel(e.lances, 'bateau lancé', 'bateaux lancés')}, ${pluriel(e.pleins, 'plein')}. ${pluriel(f.pieces, 'pièce')}.`),
        h('p', { class: 'pied num' }, `Licences : ${liste(ESPECES.filter((x) => e.licences[x.id]).map((x) => `${x.nom.toLowerCase()} ${e.licences[x.id]}`), 'aucune')}${e.licences.crabe ? ` ; crabe royal (${nomBonus(f.bonus)})` : ''}.`),
        h('p', { class: 'pied' }, `Bâtiments finis : ${liste(QUAI.filter((x) => f.quai[x.id] === x.cases).map((x) => x.nom.toLowerCase()), 'aucun')}.`));
    }),
    h('p', { class: 'aide petit' }, '1 point par poisson. Une licence compte au niveau 3, un bâtiment une fois fini. Le bonus du crabe royal est plafonné à 10. À égalité, le plus de poissons l’emporte.'));
}
