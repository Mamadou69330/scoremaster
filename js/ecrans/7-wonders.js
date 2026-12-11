// 7 Wonders : écran de comptage (maquette « Carnet antique », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/7-wonders.js. Le carnet : un cartouche par ligne, qu'on touche pour le remplir.
// La ligne Science ouvre quatre compteurs à la place du pavé ; l'app place le symbole au choix au mieux.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { septMerveilles, scienceAuMieux, SYMBOLES_7W } from '../jeux/7-wonders.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie, paveNumerique } from './commun-jeu.js';
import { nombre, copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { trace, pasAPas, saisieAuPave } from './lot-d-commun.js';
import { pavePlis, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

// Pictogrammes des lignes du carnet et des symboles scientifiques, dessinés pour l'app.
const TRACES = {
  militaire: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  tresor: 'M12 4a8 8 0 100 16 8 8 0 000-16z M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  merveille: 'M12 4L3 20h18z M12 4l3 16',
  civil: 'M3 9l9-5 9 5z M6 10v8 M10 10v8 M14 10v8 M18 10v8 M3 20h18',
  commerce: 'M9 3h6 M10 3v3c-3 2-4 5-4 8 0 4 3 7 6 7s6-3 6-7c0-3-1-6-4-8V3 M6 11h12',
  science: 'M12 3v4 M12 7L6 21 M12 7l6 14 M8.5 15h7',
  guildes: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1L12 16.6 6.6 19.6l1.2-6.1L3.3 9.3l6.1-.7z',
  leaders: 'M12 4a4 4 0 100 8 4 4 0 000-8z M4 21c0-4 4-6 8-6s8 2 8 6',
  cities: 'M4 21V9l2-2 2 2v3h3V5l2-2 2 2v7h3V9l2 2v10z',
  armada: 'M12 3v12 M12 4l6 9h-6 M12 6L7 13h5 M3 17h18l-3 4H6z',
  compas: 'M12 3v4 M12 7L6 21 M12 7l6 14 M8.5 15h7',
  tablettes: 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
  rouages: 'M12 8a4 4 0 100 8 4 4 0 000-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.2 2.2 M16.9 16.9l2.2 2.2 M4.9 19.1l2.2-2.2 M16.9 7.1l2.2-2.2',
  choix: 'M12 5v14 M5 12h14',
};
const MAX = { pieces: 99, dettes: 30, science: 9 };
const NOMS_SYMBOLES = { compas: ['compas', 'compas'], tablettes: ['tablette', 'tablettes'], rouages: ['rouage', 'rouages'] };
const pastille = (ligne) => h('span', { class: 'sw-pastille', 'data-ligne': ligne, 'aria-hidden': 'true' }, trace(TRACES[ligne]));

// La phrase qui explique le calcul des cartes vertes.
function calculScience(feuille) {
  const s = scienceAuMieux(feuille);
  const carres = SYMBOLES_7W.map((sym) => s.carres[sym.id] ** 2);
  const phrases = [];
  if (s.points) phrases.push(`${carres.join(' + ')}${s.series ? `, et ${s.series} série${s.series > 1 ? 's' : ''} de 7 points` : ''}.`);
  const places = SYMBOLES_7W.filter((sym) => s.places[sym.id] > 0);
  const nbChoix = places.reduce((n, sym) => n + s.places[sym.id], 0);
  if (nbChoix === 1) phrases.push(`Symbole au choix compté en ${NOMS_SYMBOLES[places[0].id][0]}.`);
  else if (nbChoix > 1) phrases.push(`Symboles au choix comptés : ${places.map((sym) => `${s.places[sym.id]} ${NOMS_SYMBOLES[sym.id][s.places[sym.id] > 1 ? 1 : 0]}`).join(', ')}.`);
  return { points: s.points, phrases };
}

// Ce qui s'écrit sous le nom d'une ligne : sa précision, ou ce qui est saisi pour le trésor et la science.
function precision(ligne, feuille, detail) {
  if (ligne.id === 'tresor' && (nombre(feuille.pieces) || nombre(feuille.dettes))) {
    const pieces = `${feuille.pieces ?? 0} pièce${(feuille.pieces ?? 0) > 1 ? 's' : ''}`;
    const dettes = detail.cities && feuille.dettes ? `${feuille.dettes} dette${feuille.dettes > 1 ? 's' : ''}` : null;
    return dettes ? (feuille.pieces ? `${pieces}, ${dettes}` : dettes) : pieces;
  }
  return ligne.precision;
}

export function pageComptage7Wonders(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...septMerveilles.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const lignes = septMerveilles.lignes(detail);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const remplie = (id, ligne) => ligne.champs.some((c) => nombre(detail.feuilles[id]?.[c]));
  const premiereVide = (id) => Math.max(0, lignes.findIndex((l) => !remplie(id, l)));

  const debut = ids.find((id) => !septMerveilles.saisi(detail, id)) ?? ids[0];
  // « champ » : le champ en cours de saisie au pavé (le trésor en a deux avec Cities : pièces et dettes).
  const vue = { id: debut, i: premiereVide(debut), champ: null };
  const pave = saisieAuPave();
  let peindre = () => {};

  const champsAuPave = (ligne) => (ligne.id === 'tresor' ? (detail.cities ? ['pieces', 'dettes'] : ['pieces']) : ligne.id === 'science' ? [] : ligne.champs);
  vue.champ = champsAuPave(lignes[vue.i])[0] ?? null; // la ligne ouverte à l'arrivée se remplit tout de suite
  function choisir(id, i = premiereVide(id), champ = null) {
    Object.assign(vue, { id, i, champ: champ ?? champsAuPave(lignes[i])[0] ?? null });
    pave.commencer();
    peindre();
  }
  // « Suivant » (touche Entrée) : le champ d'après, la ligne d'après, puis le joueur d'après.
  function suivant() {
    const champs = champsAuPave(lignes[vue.i]);
    const k = champs.indexOf(vue.champ);
    if (k >= 0 && k < champs.length - 1) choisir(vue.id, vue.i, champs[k + 1]);
    else if (vue.i < lignes.length - 1) choisir(vue.id, vue.i + 1);
    else joueurSuivant();
  }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }

  async function taper(touche) {
    const ligne = lignes[vue.i];
    if (!vue.champ) return; // la science se règle avec ses compteurs
    const max = MAX[vue.champ] ?? 99;
    const n = pave.taper(touche, { max, signe: Boolean(ligne.signe) });
    if (n === undefined) { if (/^[0-9]$/.test(touche)) dire(`Pas plus de ${max}.`); return; }
    const feuille = (detail.feuilles[vue.id] ??= {});
    if (n === null) delete feuille[vue.champ]; else feuille[vue.champ] = n;
    peindre();
    await enregistrer();
  }

  async function reglerSymbole(champ, delta) {
    const feuille = (detail.feuilles[vue.id] ??= {});
    const avant = nombre(feuille[champ]) ? feuille[champ] : 0;
    const n = Math.max(0, Math.min(MAX.science, avant + delta));
    if (n === avant) return; // aux bornes, rien ne change (et « - » sur un carnet vide ne le marque pas comme rempli)
    feuille[champ] = n;
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = septMerveilles.blocage(p);
    if (manque) {
      const sans = septMerveilles.sansSaisie(p);
      dire(sans.length === 1 ? `Il manque le carnet de ${nom(sans[0])}.` : manque);
      if (sans.length) choisir(sans[0], 0);
      return;
    }
    await conclure({ idPartie, detail, resultat: septMerveilles.resultat(p), correction });
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const onglets = h('div', { class: `lc-onglets${ids.length > 5 ? ' serre' : ''}` });
      const titre = h('span', { class: 'ld-titre' });
      const carnet = h('div', { class: 'sw-carnet', style: { '--rangs': String(Math.ceil(lignes.length / 2)) } });
      const zone = h('div', { class: 'sw-zone' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      const paveSimple = pavePlis(taper);
      const paveSigne = paveNumerique(taper);
      paveSigne.classList.add('pave-plis');
      // Les quatre compteurs de la science sont créés une fois : un bouton tenu ne doit pas être remplacé pendant l'appui.
      const valeurDe = (champ) => { const f = septMerveilles.feuille(detail, vue.id); return nombre(f[champ]) ? f[champ] : 0; };
      const compteurs = [...SYMBOLES_7W, { id: 'choix', nom: 'Symbole au choix' }].map((sym) => ({ sym, pas: pasAPas({ nom: sym.nom, lire: () => valeurDe(sym.id), changer: (delta) => reglerSymbole(sym.id, delta) }) }));
      const phraseScience = h('span', {});
      const totalScience = h('span', { class: 'sw-total-science num' });
      const science = h('div', { class: 'sw-science' },
        compteurs.map(({ sym, pas }) => h('div', { class: 'sw-symbole' },
          h('span', { class: 'sw-pastille', 'data-ligne': 'science', 'aria-hidden': 'true' }, trace(TRACES[sym.id], 21)),
          h('span', { class: 'sw-nom-symbole' }, sym.nom), pas)),
        h('div', { class: 'sw-calcul' }, phraseScience, totalScience));

      peindre = () => {
        const p = partie();
        const totaux = septMerveilles.totaux(p);
        const feuille = septMerveilles.feuille(detail, vue.id);
        const points = septMerveilles.points(detail, vue.id);
        const saisis = ids.filter((id) => septMerveilles.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;
        const ligne = lignes[vue.i];

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (septMerveilles.saisi(detail, id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: (id) => choisir(id) }));
        titre.textContent = `Carnet de ${nom(vue.id)}`;
        carnet.replaceChildren(...lignes.map((l, i) => h('button', { class: `sw-ligne${vue.i === i ? ' actif' : ''}${remplie(vue.id, l) ? '' : ' vide-7w'}`, type: 'button', 'aria-pressed': String(vue.i === i), 'aria-label': `${l.nom} : ${points[l.id]}`, onclick: () => choisir(vue.id, i) },
          pastille(l.id),
          h('span', { class: 'sw-texte' }, h('span', { class: 'sw-nom' }, l.nom), h('span', { class: 'sw-precision ell' }, precision(l, feuille, detail))),
          h('span', { class: 'sw-valeur num' }, remplie(vue.id, l) ? moins(points[l.id]) : '·'))));

        if (ligne.id === 'science') {
          const calcul = calculScience(feuille);
          for (const { pas } of compteurs) pas.actualiser();
          phraseScience.replaceChildren(...(calcul.phrases.length ? calcul.phrases.flatMap((ph, k) => (k ? [h('br', {}), ph] : [ph])) : ['Compte tes symboles : l’app fait le calcul.']));
          totalScience.textContent = String(calcul.points);
          if (zone.firstChild !== science) zone.replaceChildren(science);
        } else {
          const champs = champsAuPave(ligne);
          const libelles = { pieces: 'Pièces', dettes: 'Dettes' };
          zone.replaceChildren(
            champs.length > 1 ? h('div', { class: 'sw-champs' }, champs.map((c) => h('button', { class: `sw-champ${vue.champ === c ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(vue.champ === c), onclick: () => choisir(vue.id, vue.i, c) },
              h('span', {}, libelles[c]), h('span', { class: 'num' }, String(feuille[c] ?? 0))))) : h('p', { class: 'sw-aide' }, ligne.id === 'tresor' ? 'Tape ton nombre de pièces : 1 point par 3 pièces.' : ligne.signe ? 'Tape le total de la ligne ; +/− pour un total négatif.' : 'Tape les points de la ligne.'),
            ligne.signe ? paveSigne : paveSimple);
        }
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', septMerveilles.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-7w' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'ld-corps sw-corps' },
          h('div', { class: 'ld-consigne' }, titre, h('span', {}, 'Touche une ligne pour la remplir')),
          carnet),
        zone,
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : le carnet de chacun, ligne par ligne, du premier au dernier.
export function detail7Wonders(partie) {
  const detail = { ...septMerveilles.depart(), ...(partie.detail ?? {}) };
  const lignes = septMerveilles.lignes(detail);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-7w detail-lc detail-sw' },
    duPremierAuDernier(partie).map((p) => {
      const points = septMerveilles.points(detail, p.id);
      const feuille = septMerveilles.feuille(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, septMerveilles.total(detail, p.id)),
        h('div', { class: 'sw-lignes-detail' }, lignes.map((l) => h('div', {}, pastille(l.id), h('span', { class: 'sw-nom' }, l.nom), h('span', { class: 'num' }, moins(points[l.id]))))),
        h('p', { class: 'pied num' }, `${feuille.pieces ?? 0} pièce${(feuille.pieces ?? 0) > 1 ? 's' : ''} · symboles : ${SYMBOLES_7W.map((s) => feuille[s.id] ?? 0).join(', ')}${feuille.choix ? `, ${feuille.choix} au choix` : ''}`));
    }),
    h('p', { class: 'aide petit' }, 'À égalité, le plus de pièces l’emporte. Les symboles au choix sont placés au mieux.'));
}
