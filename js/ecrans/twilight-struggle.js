// Twilight Struggle : écran du marqueur à bascule (finition de l'étape 8, choisie par Yanis le 13 décembre 2026)
// et détail d'une partie. Un seul marqueur de points de victoire, de 20 côté USA (à gauche, à l'ouest comme sur la
// carte) à 20 côté URSS (à droite). On tape les points, puis on touche le camp qui les gagne : les deux boutons de
// camp encadrent le pavé, chacun de son côté de la piste.
// L'écran sert aussi aux sept autres bascules de l'extension (étape 12, js/jeux/bascule.js) : chaque jeu apporte ses
// camps, ses couleurs, sa piste (en écart, ou graduée d'un bout à l'autre), ses façons de finir.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire, ouvrirFeuille, action } from '../ui.js';
import { twilightStruggle } from '../jeux/twilight-struggle.js';
import { BASCULES } from '../jeux/bascule.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { boutonAnnuler } from './lot-b-commun.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { preparerFete } from './fete.js';

// Les deux côtés de la piste, gauche puis droite : leurs classes gardent les noms des camps du premier jeu.
const COTES = ['usa', 'urss'];
const TOUTES = [twilightStruggle, ...BASCULES];
const reglesDe = (module) => TOUTES.find((b) => b.id === module) ?? twilightStruggle;
// Position du pion sur la piste, en pour cent de sa largeur : le bout gauche à 0 %, le bout droit à 100 %.
export const gaucheDuPion = (x, amplitude = 20) => Math.max(0, Math.min(100, 50 - (x / amplitude) * 50));
const ECHANGE = '<svg aria-hidden="true" class="trace" width="20" height="20" viewBox="0 0 24 24" stroke-width="2"><path d="M4 8h15 M15 4l4 4-4 4 M20 16H5 M9 12l-4 4 4 4"/></svg>';
const ETOILE = '<svg aria-hidden="true" class="ts-etoile" viewBox="0 0 24 24"><path d="M12 2.6l2.7 6 6.5.6-4.9 4.4 1.4 6.5L12 16.8l-5.7 3.3 1.4-6.5-4.9-4.4 6.5-.6z"/></svg>';
const coteDe = (regles, camp) => COTES[regles.ordre.indexOf(camp)];
const campVers = (regles, x) => regles.ordre[x > 0 ? 0 : 1];
const lecture = (regles, x) => (x === 0 ? (regles.centre === null ? 'Égalité' : 'Équilibre') : regles.lesCamps[campVers(regles, x)].vers);
const coupEcrit = (regles, k) => `${regles.lesCamps[k.c].nom} +${k.n}`;
// Couleurs des deux camps, pour les jeux qui n'ont pas celles de Twilight Struggle.
const couleursDe = (regles) => (regles.couleurs ? Object.fromEntries(regles.ordre.flatMap((camp, i) => [[`--ts-${COTES[i]}`, regles.couleurs[camp][0]], [`--ts-${COTES[i]}-clair`, regles.couleurs[camp][1]]])) : {});
// Un nom de camp long s'écrit plus petit sur son bouton ; au-delà, les deux boutons s'élargissent.
const tailleDuNom = (texte) => (texte.length >= 10 ? ' ts-nom-10' : texte.length >= 7 ? ' ts-nom-7' : '');
const classesDe = (regles) => `jeu-twilight${regles.ordre.some((camp) => regles.lesCamps[camp].nom.length >= 9) ? ' ts-large' : ''}`;

// La piste : ses graduations, deux moitiés aux couleurs des camps, le pion à sa place.
function piste(regles) {
  const { amplitude, pas, centre, ordre, lesCamps: camps } = regles;
  const n = (2 * amplitude) / pas;
  const pion = h('span', { class: 'ts-pion' }, dessin(ETOILE));
  const valeur = h('span', { class: 'ts-valeur num' });
  const sens = h('span', { class: 'ts-sens' });
  const victoire = h('span', { class: 'ts-victoire', hidden: true }, 'Victoire');
  const crans = Array.from({ length: n + 1 }, (_, i) => h('span', { class: `ts-cran${i === n / 2 ? ' zero' : ''}`, style: { left: `${(i * 100) / n}%` } }));
  const nombres = Array.from({ length: n + 1 }, (_, i) => (centre === null ? Math.abs(amplitude - i * pas) : centre - amplitude + i * pas));
  const graduations = h('div', { class: 'ts-graduations num', 'aria-hidden': 'true' }, nombres.map((v, i) => h('span', { style: { left: `${(i * 100) / n}%` } }, String(v))));
  const bloc = h('div', { class: 'ts-piste', role: 'img' },
    h('div', { class: 'ts-lecture' }, valeur, sens, victoire),
    h('div', { class: 'ts-rail' }, h('span', { class: 'ts-moitie usa' }), h('span', { class: 'ts-moitie urss' }), crans, pion),
    graduations,
    h('div', { class: 'ts-bouts', 'aria-hidden': 'true' }, ordre.map((camp, i) => h('span', { class: COTES[i] }, camps[camp].nom))));
  return {
    bloc,
    peindre(x) {
      const atteinte = regles.victoire !== null && Math.abs(x) >= regles.victoire;
      valeur.textContent = String(regles.valeurDe(x));
      sens.textContent = lecture(regles, x);
      victoire.hidden = !atteinte;
      bloc.dataset.camp = x > 0 ? COTES[0] : x < 0 ? COTES[1] : '';
      pion.style.left = `${gaucheDuPion(x, amplitude)}%`;
      bloc.setAttribute('aria-label', x === 0 ? `Marqueur à ${regles.valeurDe(0)} : ${lecture(regles, 0).toLowerCase()}` : `Marqueur à ${regles.valeurDe(x)} ${lecture(regles, x)}${atteinte ? ' : victoire' : ''}`);
    },
  };
}

export function pageComptageTwilight(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const regles = reglesDe(depart.module);
  const { ordre, lesCamps: camps, mots } = regles;
  const points = mots.points ?? 'points';
  let detail = { ...regles.depart(), ...copie(depart.detail) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  let saisie = '';
  let peindre = () => {};

  function taper(touche) {
    if (touche === 'effacer') saisie = saisie.slice(0, -1);
    else if (/^[0-9]$/.test(touche)) saisie = saisie === '0' ? touche : saisie.length >= 2 ? saisie : saisie + touche;
    else return;
    peindre();
  }

  async function marquer(camp) {
    const n = saisie === '' ? null : Number(saisie);
    if (!n) { dire('Tape d’abord le nombre de points, puis le camp qui les gagne.'); return; }
    if (regles.finie(detail)) { dire(`La partie est finie : ${regles.victoire} points. Termine-la, ou annule le dernier coup.`); saisie = ''; peindre(); return; }
    if (n > regles.coupMax) { dire(`${regles.coupMax} points au plus d’un coup.`); return; }
    detail = regles.ajouter(detail, camp, n);
    saisie = '';
    peindre();
    if (regles.finie(detail)) dire(`${regles.victoire} points : ${camps[camp].le} ${regles.gagne(camp)}.`);
    await enregistrer();
  }

  async function annuler() {
    const avant = regles.annuler(detail);
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    peindre();
    await enregistrer();
  }

  async function echanger() {
    detail = regles.echanger(detail, partie());
    const c = regles.camps(partie());
    dire(`${nom(c[ordre[0]])} tient maintenant ${camps[ordre[0]].le}, ${nom(c[ordre[1]])} ${camps[ordre[1]].le}.`);
    peindre();
    await enregistrer();
  }

  // Poser le marqueur sur une case (valeur de départ d'un scénario, initiative qui change de camp).
  function poserMarqueur() {
    if (saisie === '') { dire('Tape d’abord la case où poser le marqueur, puis rouvre ce menu.'); return; }
    const n = Number(saisie);
    const poser = async (camp) => {
      const suite = regles.poser(detail, camp, n);
      saisie = '';
      if (suite) detail = suite;
      peindre();
      await enregistrer();
    };
    if (n === 0) { poser(ordre[0]); return; }
    const feuille = ouvrirFeuille({
      titre: 'Où poser le marqueur ?', fermer: 'Annuler',
      contenu: ordre.map((camp) => action('drapeau', `À ${n}, côté ${camps[camp].nom}`, { precision: `Le marqueur penche ${camps[camp].vers}`, onclick: () => { feuille.fermer(); poser(camp); } })),
    });
  }

  async function finir(fin) {
    detail = { ...detail, fin };
    await conclure({ idPartie, detail, resultat: regles.resultat(partie()), correction });
  }

  // « Terminer » : une victoire immédiate a déjà fini la partie ; sinon on dit comment elle finit, ce qui désigne le gagnant.
  function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (regles.finie(detail)) { finir({ type: 'marqueur' }); return; }
    const c = regles.camps(partie());
    const x = regles.position(detail);
    const gagne = (camp) => `${nom(c[camp])} gagne`;
    const ou = regles.centre === null ? `${Math.abs(x)} ${lecture(regles, x)}` : `marqueur à ${regles.valeurDe(x)}`;
    const choix = (icone_, libelle, precision, fin) => action(icone_, libelle, { precision, onclick: () => { feuille.fermer(); finir(fin); } });
    // Le marqueur, lu selon chaque variante ; à égalité, la question qui départage.
    const auMarqueur = regles.verdicts ? [] : regles.variantes(detail).flatMap((v) => {
      const fin = { type: 'marqueur', ...(v.id ? { variante: v.id } : {}) };
      const camp = regles.verdict({ ...detail, fin });
      if (!camp && regles.departage && !v.id) {
        return ordre.map((k) => choix('drapeau', regles.departage.libelle(regles.Le(k), k), `${gagne(k)}${regles.egalite === k && regles.departage.defaut ? `. ${regles.departage.defaut}` : ''}`, { type: 'departage', camp: k }));
      }
      const verdict = camp ? `${gagne(camp)} : ${ou}` : (regles.centre === null && x === 0 ? 'Marqueur à 0 : partie nulle' : `Partie nulle : ${ou}`);
      return [choix('drapeau', v.libelle ?? 'Fin au marqueur', `${verdict}. ${mots.finMarqueur}`, fin)];
    });
    const designes = regles.verdicts ? ordre.map((camp) => choix('couronne', `${regles.Le(camp)} ${regles.gagne(camp)}`, `${gagne(camp)}. ${mots.verdicts[camp]}`, { type: 'victoire', camp })) : [];
    const autres = regles.fins.flatMap((f) => (f.issue === 'nul'
      ? [choix(f.icone, f.libelle, f.precision, { type: f.type })]
      : (f.pour ?? ordre).map((camp) => choix(f.icone, f.libelle(camp, camps),
        f.issue === 'perd' ? `${nom(c[camp])} perd : ${gagne(regles.autre(camp))}` : `${gagne(camp)}${f.suite ?? ''}`, { type: f.type, camp }))));
    const feuille = ouvrirFeuille({ titre: 'Comment finit la partie ?', fermer: 'Annuler', contenu: [...auMarqueur, ...designes, ...autres] });
  }

  const clavier = clavierDeSaisie(taper, () => dire('Touche le camp qui gagne ces points.'));
  const menu = regles.peutPoser && !correction ? { actions: [{ icone: 'drapeau', libelle: 'Poser le marqueur', precision: 'Tape d’abord sa case : départ d’un scénario, initiative qui change', agir: poserMarqueur }] } : {};

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const cartes = Object.fromEntries(ordre.map((camp) => [camp, {
        nom: h('span', { class: 'ell ts-nom' }),
        pastille: h('span', { class: 'ts-pastille' }),
      }]));
      const lesCamps = h('div', { class: 'ts-camps' },
        ordre.map((camp, i) => h('div', { class: `ts-camp ts-camp-${COTES[i]}` },
          i === 0 ? cartes[camp].pastille : null,
          h('span', { class: 'ts-qui' }, h('span', { class: 'ts-etiquette' }, camps[camp].nom), cartes[camp].nom),
          i === 1 ? cartes[camp].pastille : null)),
        h('button', { class: 'ts-echanger', type: 'button', 'aria-label': 'Échanger les camps', onclick: echanger }, dessin(ECHANGE)));
      const laPiste = piste(regles);
      const liste = h('div', { class: 'ts-coups', 'aria-label': 'Coups marqués' });
      const ecran = h('span', { class: 'ts-saisie num', 'aria-live': 'polite' });
      const pour = Object.fromEntries(ordre.map((camp, i) => {
        const plus = h('span', { class: 'ts-plus num' });
        const bouton = h('button', { class: `ts-pour ts-pour-${COTES[i]}`, type: 'button', onclick: () => marquer(camp) },
          h('span', { class: 'ts-fleche', 'aria-hidden': 'true' }, i === 0 ? '←' : '→'),
          h('span', { class: `ts-pour-nom${tailleDuNom(camps[camp].nom)}` }, camps[camp].nom), plus);
        return [camp, { bouton, plus }];
      }));
      const touche = (t) => h('button', { type: 'button', class: 'ts-chiffre', onclick: () => taper(t) }, t);
      const pave = h('div', { class: 'pave ts-pave' },
        pour[ordre[0]].bouton,
        ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(touche),
        h('span', { class: 'ts-ecran' }, ecran),
        touche('0'),
        h('button', { type: 'button', class: 'outil-pave', 'aria-label': 'Effacer le dernier chiffre', onclick: () => taper('effacer') }, icone('effacer', 26, 1.8)),
        pour[ordre[1]].bouton);
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const c = regles.camps(p);
        const x = regles.position(detail);
        for (const camp of ordre) {
          const participant = depart.participants.find((q) => q.id === c[camp]);
          cartes[camp].nom.textContent = nom(c[camp]);
          cartes[camp].pastille.replaceChildren(pastilles(participant, 30));
          pour[camp].plus.textContent = saisie ? `+${saisie}` : '';
          pour[camp].bouton.setAttribute('aria-label', saisie ? `${saisie} point${Number(saisie) > 1 ? 's' : ''} pour ${camps[camp].le}` : `Points pour ${camps[camp].le}`);
        }
        laPiste.peindre(x);
        const coups = detail.coups ?? [];
        liste.replaceChildren(...(coups.length ? coups.map((k) => h('span', { class: `ts-coup ${coteDe(regles, k.c)}` }, coupEcrit(regles, k))) : [h('span', { class: 'ts-aucun' }, 'Aucun point marqué')]));
        liste.scrollLeft = liste.scrollWidth;
        ecran.textContent = saisie;
        ecran.dataset.vide = points;
        annulerB.classList.toggle('en-attente', !coups.length);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
      };
      peindre();

      return h('div', { class: `ecran-fixe ${classesDe(regles)}`, style: couleursDe(regles) },
        enteteComptage(jeu, idPartie, correction, menu),
        h('main', { class: 'ts-corps' }, lesCamps, laPiste.bloc, liste),
        pave,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Phrase de l'issue d'une partie : qui gagne, et comment.
export function issueEcrite(partie, nom) {
  const regles = reglesDe(partie.module);
  const { lesCamps: camps, mots } = regles;
  const c = regles.camps(partie);
  const x = regles.position(partie.detail);
  const { gagnants, raison } = regles.issue(partie);
  const fin = regles.fins.find((f) => f.type === raison);
  if (gagnants.length > 1) return `Partie nulle : ${fin ? fin.raison : mots.nulle}.`;
  const [camp] = gagnants;
  const qui = `${nom(c[camp])} (${camps[camp].nom}) gagne`;
  if (raison === 'piste') return `${qui} : le marqueur atteint ${regles.valeurDe(x)}.`;
  if (fin) return `${qui} : ${fin.raison(camp, regles.autre(camp), camps)}.`;
  if (raison === 'victoire') return `${qui}.`;
  if (raison === 'departage') return `${qui} : ${regles.departage.raison}.`;
  return regles.centre === null ? `${qui} au marqueur : ${Math.abs(x)} ${lecture(regles, x)}.` : `${qui} : marqueur à ${regles.valeurDe(x)}.`;
}

// Détail d'une partie passée : la piste avec le marqueur final, les camps, l'issue, puis les coups dans l'ordre.
export function detailTwilight(partie) {
  const regles = reglesDe(partie.module);
  const nom = (id) => app.depot.nomParticipant(partie.participants.find((p) => p.id === id));
  const laPiste = piste(regles);
  laPiste.peindre(regles.position(partie.detail));
  const coups = partie.detail?.coups ?? [];
  return h('div', { class: `${classesDe(regles)} detail-lc detail-ts`, style: couleursDe(regles) },
    duPremierAuDernier(partie).map((p) => h('div', { class: `lc-fiche${partie.resultat?.vainqueurs?.includes(p.id) ? ' gagne' : ''}` },
      teteDeJoueur(partie, p, partie.resultat?.scores?.[p.id] ?? 0),
      h('p', { class: 'pied' }, `Tenait ${regles.lesCamps[regles.campDe(partie, p.id) ?? regles.ordre[0]].le}`))),
    laPiste.bloc,
    h('p', { class: 'ts-issue' }, issueEcrite(partie, nom)),
    h('p', { class: 'aide petit' }, coups.length ? `${coups.length} coup${coups.length > 1 ? 's' : ''} : ${coups.map((k) => coupEcrit(regles, k)).join(', ')}` : 'Aucun point marqué.'));
}
