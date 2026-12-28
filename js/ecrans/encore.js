// Encore! : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique est dans
// js/jeux/encore.js. La feuille entière est dans l'app, comme à Qwixx et à Très Futé ! : chaque joueur coche la sienne,
// le téléphone passe de main en main. Quinze colonnes ne laissent pas des cases assez larges pour en faire des boutons :
// la grille est une seule surface, l'endroit touché donne la case (une croix se retire en la retouchant) ; il en va de
// même pour les points des colonnes, sous la grille, qu'on touche pour passer du nombre du haut à celui du bas.
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import { encore, GRILLE_ENCORE, LETTRES_ENCORE, COULEURS_ENCORE, POINTS_COLONNES, BONUS_COULEUR, JOKERS, LANCERS_SOLO } from '../jeux/encore.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const LARGEUR = LETTRES_ENCORE.length;
const HAUTEUR = GRILLE_ENCORE.length;
const etoile = () => dessin('<svg aria-hidden="true" class="en-etoile" viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>');
const points = (n) => `${n} point${n > 1 ? 's' : ''}`;
// Case touchée dans une surface découpée en colonnes et en rangs égaux.
function caseTouchee(evenement, rangs) {
  const cadre = evenement.currentTarget.getBoundingClientRect();
  if (evenement.detail === 0 || !cadre.width || !cadre.height) return null; // au clavier : pas d'endroit touché
  const col = Math.max(0, Math.min(LARGEUR - 1, Math.floor(((evenement.clientX - cadre.left) / cadre.width) * LARGEUR)));
  const rang = Math.max(0, Math.min(rangs - 1, Math.floor(((evenement.clientY - cadre.top) / cadre.height) * rangs)));
  return { col, rang };
}

// La feuille d'un joueur : lettres, grille, points des colonnes. « surGrille » et « surPied » : les deux surfaces deviennent
// des boutons (sinon lecture seule).
function feuilleDessinee(detail, idJoueur, { surGrille = null, surPied = null } = {}) {
  const f = encore.feuille(detail, idJoueur);
  const cases = Array.from({ length: LARGEUR * HAUTEUR }, (_, i) => {
    const cochee = f.croix.includes(i);
    return h('span', { class: `en-case${cochee ? ' cochee' : ''}`, 'data-couleur': encore.couleur(i), 'data-case': String(i) }, encore.etoile(i) ? etoile() : null, cochee ? croix(3.2) : null);
  });
  const pied = [0, 1].flatMap((ligne) => LETTRES_ENCORE.map((lettre, col) => {
    const prise = f.colonnes[lettre] ?? null;
    const mienne = prise === (ligne === 0 ? 'haut' : 'bas');
    const barree = ligne === 0 && prise !== 'haut' && encore.prisePar(detail, 'colonne', lettre, idJoueur);
    return h('span', { class: `en-points num${mienne ? ' prise' : ''}${barree ? ' barree' : ''}${lettre === 'H' ? ' depart' : ''}`, 'data-colonne': lettre }, String(POINTS_COLONNES[col][ligne]));
  }));
  const d = encore.decompte(detail, idJoueur);
  return h('div', { class: 'en-papier' },
    h('div', { class: 'en-lettres', 'aria-hidden': 'true' }, LETTRES_ENCORE.map((l) => h('span', { class: l === 'H' ? 'depart' : '' }, l))),
    surGrille ? h('button', { class: 'en-grille', type: 'button', 'aria-label': `Grille : ${f.croix.length} cases cochées, ${d.etoiles} étoiles à cocher`, onclick: surGrille }, cases)
      : h('div', { class: 'en-grille', role: 'img', 'aria-label': `Grille : ${f.croix.length} cases cochées` }, cases),
    surPied ? h('button', { class: 'en-pied', type: 'button', 'aria-label': `Points des colonnes : ${d.colonnes}`, onclick: surPied }, pied)
      : h('div', { class: 'en-pied', role: 'img', 'aria-label': `Points des colonnes : ${d.colonnes}` }, pied));
}

export function pageComptageEncore(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const solo = ids.length === 1;
  let detail = { ...encore.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0] };
  let peindre = () => {};

  function choisir(id) { vue.id = id; peindre(); }

  // Applique un coup ; rend vrai s'il vient de finir la partie (le message de fin est alors déjà dit).
  async function appliquer(suite) {
    const avant = encore.fin(partie());
    coups.noter(detail);
    detail = suite;
    peindre();
    const fin = encore.fin(partie());
    const finie = Boolean(fin) && !avant;
    if (finie) dire(fin === 'couleurs' ? 'Deuxième couleur finie : on termine ce lancer, puis la partie est finie.' : 'Trentième lancer : la partie est finie.');
    await enregistrer();
    return finie;
  }

  function toucherGrille(evenement) {
    const touchee = caseTouchee(evenement, HAUTEUR);
    if (!touchee) { dire('Touche une case de la grille pour la cocher.'); return; }
    const i = LARGEUR * touchee.rang + touchee.col;
    const etat = encore.etat(detail, vue.id, i);
    if (etat === 'cochee') { appliquer(encore.decocher(detail, vue.id, i)); return; }
    if (etat === 'loin') { dire('Une croix part de la colonne H ou touche une case déjà cochée.'); return; }
    const suite = encore.cocher(detail, vue.id, i);
    appliquer(suite.detail).then((finie) => {
      if (finie || !suite.gains.length) return;
      const g = suite.gains.find((x) => x.genre === 'couleur') ?? suite.gains[0];
      if (g.genre === 'couleur') dire(`Toutes les cases ${COULEURS_ENCORE.find((c) => c.id === g.cle).feminin} sont cochées : ${points(g.points)}.`);
      else dire(`Colonne ${g.cle} finie : ${points(g.points)}.${g.rang === 'bas' ? ' Un autre joueur l’avait finie avant.' : ''}`);
    });
  }
  // Les points d'une colonne finie passent du nombre du haut à celui du bas (deux joueurs servis au même lancer).
  function toucherPied(evenement) {
    const touchee = caseTouchee(evenement, 2);
    if (!touchee) { dire('Touche les points d’une colonne finie pour passer du nombre du haut à celui du bas.'); return; }
    basculer('colonne', LETTRES_ENCORE[touchee.col], `La colonne ${LETTRES_ENCORE[touchee.col]} n’est pas finie.`, (pts) => `Colonne ${LETTRES_ENCORE[touchee.col]} : ${points(pts)}.`);
  }
  function basculer(genre, cle, pasFinie, dit) {
    const suite = encore.basculer(detail, vue.id, genre, cle);
    if (!suite) { dire(pasFinie); return; }
    const rang = encore.prise(suite, vue.id, genre, cle) === 'haut' ? 0 : 1;
    appliquer(suite);
    dire(dit(genre === 'colonne' ? POINTS_COLONNES[LETTRES_ENCORE.indexOf(cle)][rang] : BONUS_COULEUR[rang]));
  }
  function toucherCouleur(c) {
    const reste = encore.reste(detail, vue.id, c.id);
    basculer('couleur', c.id, `Il reste ${reste} case${reste > 1 ? 's' : ''} ${c.feminin}.`, (pts) => `${c.nom} : ${points(pts)}.`);
  }
  function joker(delta) {
    const utilises = encore.feuille(detail, vue.id).jokers;
    if (delta > 0 && utilises >= JOKERS) { dire('Plus de joker.'); return; }
    if (delta < 0 && utilises <= 0) { dire('Aucun joker utilisé.'); return; }
    appliquer(encore.joker(detail, vue.id, utilises + delta));
  }
  function lancer(delta) {
    const n = encore.lancers(detail);
    if ((delta > 0 && n >= LANCERS_SOLO) || (delta < 0 && n <= 0)) return;
    appliquer(encore.lancer(detail, delta));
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
    const texte = solo ? 'Seul, la partie compte trente lancers.' : 'La partie s’arrête normalement quand un joueur a fini deux couleurs.';
    if (!correction && !encore.fin(p) && !await terminerAvantLaFin(texte)) return;
    await conclure({ idPartie, detail, resultat: encore.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const corps = h('main', { class: 'en-corps' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = encore.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const f = encore.feuille(detail, vue.id);
        const d = encore.decompte(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(totaux[id]), enTete: (id) => ids.length > 1 && totaux[id] === maxi && ids.some((x) => totaux[x] !== maxi), surChoix: choisir }));

        // Bonus de couleur : 5 pour le premier, 3 ensuite ; le nombre gagné est entouré, le 5 pris par un autre est barré.
        const couleurs = h('div', { class: 'en-couleurs' }, COULEURS_ENCORE.map((c) => {
          const prise = f.couleurs[c.id] ?? null;
          const reste = encore.reste(detail, vue.id, c.id);
          const barre = prise !== 'haut' && encore.prisePar(detail, 'couleur', c.id, vue.id);
          return h('button', { class: `en-couleur${prise ? ' finie' : ''}`, type: 'button', 'data-couleur': c.id, 'aria-label': `${c.nom} : ${prise ? points(BONUS_COULEUR[prise === 'haut' ? 0 : 1]) : `${reste} cases à cocher`}`, onclick: () => toucherCouleur(c) },
            h('span', { class: 'en-bonus num' }, h('b', { class: `${prise === 'haut' ? 'prise' : ''}${barre ? ' barree' : ''}` }, String(BONUS_COULEUR[0])), h('b', { class: prise === 'bas' ? 'prise' : '' }, String(BONUS_COULEUR[1]))),
            h('span', { class: 'en-reste num' }, prise ? 'finie' : `reste ${reste}`));
        }));
        // Jokers : toucher la rangée en utilise un ; le bouton de droite en rend un.
        const jokers = h('div', { class: 'en-jokers' },
          h('button', { class: 'en-utiliser', type: 'button', 'aria-label': `Utiliser un joker : il en reste ${d.jokers}`, onclick: () => joker(1) },
            h('span', { class: 'en-titre' }, 'Jokers'),
            h('span', { class: 'en-marques', 'aria-hidden': 'true' }, Array.from({ length: JOKERS }, (_, i) => h('span', { class: `en-joker${i < f.jokers ? ' utilise' : ''}` }, '!', i < f.jokers ? croix(4) : null)))),
          h('button', { class: 'en-rendre', type: 'button', 'aria-label': 'Rendre un joker', onclick: () => joker(-1) }, icone('retour', 20, 2.2)));
        const lancers = solo ? h('div', { class: 'en-lancers' },
          h('span', { class: 'en-titre' }, 'Lancers'),
          h('button', { class: 'en-pas', type: 'button', 'aria-label': 'Un lancer de moins', onclick: () => lancer(-1) }, icone('moins', 20, 2.4)),
          h('span', { class: 'en-compte num' }, `${encore.lancers(detail)} sur ${LANCERS_SOLO}`),
          h('button', { class: 'en-pas', type: 'button', 'aria-label': 'Un lancer de plus', onclick: () => lancer(1) }, icone('plus', 20, 2.4))) : null;
        const terme = (libelle, valeur) => h('span', { class: 'en-terme' }, h('span', { class: 'num' }, String(valeur)), h('span', {}, libelle));
        const signe = (s) => h('span', { class: 'en-signe', 'aria-hidden': 'true' }, s);
        const calcul = h('div', { class: 'en-calcul', 'aria-label': `Total de ${nom(vue.id)} : ${d.total}` },
          terme('colonnes', d.colonnes), signe('+'), terme('couleurs', d.couleurs), signe('+'), terme('jokers', d.jokers), signe('-'), terme('étoiles', d.perdu), signe('='),
          h('span', { class: 'en-terme total' }, h('span', { class: 'num' }, moins(d.total)), h('span', {}, 'total')));
        const haut = corps.scrollTop;
        corps.replaceChildren(...[feuilleDessinee(detail, vue.id, { surGrille: toucherGrille, surPied: toucherPied }), couleurs, jokers, lancers, calcul].filter(Boolean));
        corps.scrollTop = haut;

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && encore.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-encore' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        corps,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : la feuille de chacun et son décompte, du premier au dernier.
export function detailEncore(partie) {
  const detail = { ...encore.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-encore detail-lc detail-en' },
    duPremierAuDernier(partie).map((p) => {
      const d = encore.decompte(detail, p.id);
      const f = encore.feuille(detail, p.id);
      const finies = COULEURS_ENCORE.filter((c) => f.couleurs[c.id]).map((c) => `${c.nom.toLowerCase()} ${BONUS_COULEUR[f.couleurs[c.id] === 'haut' ? 0 : 1]}`);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        feuilleDessinee(detail, p.id),
        h('p', { class: 'pied num' }, `Colonnes ${d.colonnes}, couleurs ${d.couleurs}${finies.length ? ` (${finies.join(', ')})` : ''}, jokers restants ${d.jokers}`),
        h('p', { class: 'pied num' }, d.etoiles ? `${d.etoiles} étoile${d.etoiles > 1 ? 's' : ''} non cochée${d.etoiles > 1 ? 's' : ''} : ${moins(-d.perdu)}` : 'Toutes les étoiles sont cochées'));
    }),
    partie.participants.length === 1 ? h('p', { class: 'aide petit' }, `Partie en solo : ${encore.lancers(detail)} lancers comptés sur ${LANCERS_SOLO}.`) : null,
    h('p', { class: 'aide petit' }, 'Colonne finie : le nombre du haut pour le premier, celui du bas ensuite. Couleur finie : 5 puis 3. Joker restant : 1 point. Étoile non cochée : 2 points de moins.'));
}
