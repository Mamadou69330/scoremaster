// Qwinto : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique est dans
// js/jeux/qwinto.js. La feuille entière est dans l'app, comme à Qwixx et à Très Futé ! : chaque joueur remplit la sienne,
// le téléphone passe de main en main. La feuille garde ses trois rangées décalées, parce que ce sont les colonnes qui
// font le jeu (pas deux fois le même nombre, bonus des colonnes de trois cases). Douze colonnes ne laissent pas des
// cases assez larges pour le doigt : la rangée entière est le bouton, l'endroit touché choisit la case, deux flèches la
// corrigent, et rien n'est écrit avant qu'on ait touché un nombre du pavé (seuls ceux qui entrent sont allumés).
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import { qwinto, RANGEES_QWINTO, COLONNES_BONUS, RATES_MAX, SOMME_MAX } from '../jeux/qwinto.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const PLACES = 10; // neuf cases et la case manquante : une rangée occupe dix colonnes de la feuille
// Les deux formes de la feuille, dessinées pour l'app : la case ronde et le pentagone des colonnes à bonus.
const ROND = '<ellipse cx="16" cy="18" rx="13.5" ry="15"/>';
const PENTAGONE = '<path d="M16 2.5L30 14l-5 19.5H7L2 14Z"/>';
const forme = (bonus) => dessin(`<svg aria-hidden="true" class="qw-forme" viewBox="0 0 32 36">${bonus ? PENTAGONE : ROND}</svg>`);
const points = (n) => `${n} point${n > 1 ? 's' : ''}`;

// La feuille d'un joueur. « choisie » : { rangee, colonne } ; « surRangee » : la rangée devient un bouton (sinon lecture seule).
function feuilleDessinee(detail, idJoueur, { choisie = null, surRangee = null } = {}) {
  const d = qwinto.decompte(detail, idJoueur);
  return h('div', { class: 'qw-feuille' }, RANGEES_QWINTO.map((r, i) => {
    const premiere = r.colonnes[0];
    const cases = Array.from({ length: PLACES }, (_, k) => {
      const colonne = premiere + k;
      if (!r.colonnes.includes(colonne)) return h('span', { class: 'qw-trou' });
      const n = qwinto.nombre(detail, idJoueur, r.id, colonne);
      const bonus = qwinto.bonusDe(r.id, colonne);
      const classes = ['qw-case', bonus ? 'bonus' : '', n !== null ? 'remplie' : '', n === null && qwinto.perdue(detail, idJoueur, r.id, colonne) ? 'perdue' : '',
        choisie?.rangee === r.id && choisie.colonne === colonne ? 'choisie' : ''].filter(Boolean).join(' ');
      return h('span', { class: classes, 'data-rangee': r.id, 'data-colonne': String(colonne) }, forme(bonus), n !== null ? h('span', { class: 'num' }, String(n)) : null);
    });
    const libelle = `Rangée ${r.feminin} : ${points(d[r.id])}${qwinto.complete(detail, idJoueur, r.id) ? ', pleine' : ''}`;
    const place = { 'grid-column': `${premiere} / span ${PLACES}`, 'grid-row': String(i + 1) };
    return surRangee
      ? h('button', { class: 'qw-rangee', type: 'button', 'data-rangee': r.id, style: place, 'aria-label': libelle, onclick: (e) => surRangee(r, e) }, cases)
      : h('div', { class: 'qw-rangee', 'data-rangee': r.id, style: place, role: 'img', 'aria-label': libelle }, cases);
  }));
}

export function pageComptageQwinto(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...qwinto.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], choisie: null }; // « choisie » : la case où ira le prochain nombre, { rangee, colonne }
  let peindre = () => {};

  function choisir(id) { Object.assign(vue, { id, choisie: null }); peindre(); }

  async function appliquer(suite) {
    const avant = partie();
    coups.noter(detail);
    detail = suite;
    peindre();
    const fin = qwinto.fin(partie());
    if (fin && !qwinto.fin(avant)) dire(fin === 'rangees' ? 'Deux rangées pleines : la partie est finie.' : 'Quatrième lancer raté : la partie est finie.');
    await enregistrer();
    return fin && !qwinto.fin(avant);
  }

  // Choisit une case (ou referme le pavé si c'est déjà elle).
  function prendre(rangee, colonne) {
    const meme = vue.choisie?.rangee === rangee && vue.choisie.colonne === colonne;
    vue.choisie = meme ? null : { rangee, colonne };
    peindre();
    if (!meme && qwinto.perdue(detail, vue.id, rangee, colonne)) dire('Plus aucun nombre n’entre dans cette case.');
  }
  // La rangée entière est le bouton : l'endroit touché donne la case ; sur la case manquante, sa voisine la plus proche.
  function toucherRangee(r, evenement) {
    const cadre = evenement.currentTarget.getBoundingClientRect();
    const premiere = r.colonnes[0];
    let colonne;
    if (evenement.detail === 0 || !cadre.width) {
      // Au clavier ou au lecteur d'écran : la première case encore ouverte de la rangée.
      colonne = r.colonnes.find((c) => qwinto.nombre(detail, vue.id, r.id, c) === null && !qwinto.perdue(detail, vue.id, r.id, c)) ?? premiere;
    } else {
      const position = Math.max(0, Math.min(PLACES - 0.001, ((evenement.clientX - cadre.left) / cadre.width) * PLACES));
      colonne = premiere + Math.floor(position);
      if (!r.colonnes.includes(colonne)) colonne += position % 1 < 0.5 ? -1 : 1;
    }
    prendre(r.id, colonne);
  }
  function deplacer(pas) {
    const r = RANGEES_QWINTO.find((x) => x.id === vue.choisie.rangee);
    const suivante = r.colonnes[r.colonnes.indexOf(vue.choisie.colonne) + pas];
    if (suivante === undefined) return;
    vue.choisie = { rangee: r.id, colonne: suivante };
    peindre();
  }

  async function inscrire(n) {
    const { rangee, colonne } = vue.choisie;
    const motif = qwinto.motif(detail, vue.id, rangee, colonne, n);
    if (motif === 'colonne') { dire(`Le ${n} est déjà dans cette colonne.`); return; }
    if (motif) { dire('Dans une rangée, les nombres montent de gauche à droite.'); return; }
    const r = RANGEES_QWINTO.find((x) => x.id === rangee);
    const avant = qwinto.decompte(detail, vue.id);
    const pleineAvant = qwinto.complete(detail, vue.id, rangee);
    vue.choisie = null;
    const finie = await appliquer(qwinto.inscrire(detail, vue.id, rangee, colonne, n));
    if (finie) return;
    const apres = qwinto.decompte(detail, vue.id);
    const k = apres.bonus.findIndex((v, i) => v && !avant.bonus[i]);
    if (!pleineAvant && qwinto.complete(detail, vue.id, rangee)) dire(`Rangée ${r.feminin} pleine : elle vaut ${points(apres[rangee])}.`);
    else if (k >= 0) dire(`Colonne pleine : ${points(apres.bonus[k])} de bonus.`);
  }
  function effacer() {
    const suite = qwinto.effacer(detail, vue.id, vue.choisie.rangee, vue.choisie.colonne);
    if (!suite) return;
    vue.choisie = null;
    appliquer(suite);
  }
  // Les cases des lancers ratés se remplissent de gauche à droite : toucher la dernière cochée la retire.
  function rater(i) {
    const n = qwinto.rates(detail, vue.id);
    appliquer(qwinto.rater(detail, vue.id, i < n ? i : i + 1));
  }

  async function annuler() {
    const avant = coups.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    vue.choisie = null;
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    if (!correction && !qwinto.fin(p) && !await terminerAvantLaFin('La partie s’arrête normalement quand un joueur a deux rangées pleines, ou à son quatrième lancer raté.')) return;
    await conclure({ idPartie, detail, resultat: qwinto.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const papier = h('div', { class: 'qw-papier' });
      const saisie = h('div', { class: 'qw-saisie' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = qwinto.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const d = qwinto.decompte(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(totaux[id]), enTete: (id) => maxi > 0 && totaux[id] === maxi, surChoix: choisir }));

        const n = qwinto.rates(detail, vue.id);
        const rates = h('div', { class: 'qw-rates' },
          h('span', { class: 'qw-rates-texte' }, h('b', {}, 'Lancers ratés'), h('span', {}, '5 points de moins chacun')),
          Array.from({ length: RATES_MAX }, (_, i) => h('button', { class: `qw-rate${i < n ? ' cochee' : ''}`, type: 'button', 'aria-pressed': String(i < n), 'aria-label': `Lancer raté ${i + 1}`, onclick: () => rater(i) }, i < n ? croix() : null)));
        // Le bas de la feuille : les trois rangées, les cinq pentagones de bonus, les lancers ratés, le total.
        const boite = (valeur, classe, rangee = null) => h('span', { class: `qw-boite num ${classe}`, 'data-rangee': rangee }, String(valeur));
        const signe = (s) => h('span', { class: 'qw-signe', 'aria-hidden': 'true' }, s);
        const calcul = h('div', { class: 'qw-calcul', 'aria-label': `Total de ${nom(vue.id)} : ${d.total}` },
          RANGEES_QWINTO.map((r) => boite(d[r.id], 'rangee', r.id)), signe('+'),
          COLONNES_BONUS.map((_, i) => h('span', { class: `qw-penta${d.bonus[i] ? ' gagne' : ''}` }, forme(true), h('span', { class: 'num' }, d.bonus[i] ? String(d.bonus[i]) : ''))),
          signe('-'), boite(d.rates, 'perdu'), signe('='), boite(moins(d.total), 'total'));
        papier.replaceChildren(feuilleDessinee(detail, vue.id, { choisie: vue.choisie, surRangee: toucherRangee }), rates, calcul);

        // Bandeau du bas : la case choisie et le pavé des sommes, sinon une invite.
        if (vue.choisie) {
          const { rangee, colonne } = vue.choisie;
          const r = RANGEES_QWINTO.find((x) => x.id === rangee);
          const rang = r.colonnes.indexOf(colonne);
          const actuel = qwinto.nombre(detail, vue.id, rangee, colonne);
          const permis = qwinto.permis(detail, vue.id, rangee, colonne);
          saisie.dataset.rangee = rangee;
          saisie.replaceChildren(
            h('div', { class: 'qw-tete' },
              h('button', { class: 'qw-fleche', type: 'button', disabled: rang === 0, 'aria-label': 'Case précédente', onclick: () => deplacer(-1) }, icone('retour', 22, 2.2)),
              h('span', { class: 'qw-quoi' }, h('b', {}, r.nom), h('span', { class: 'num' }, `case ${rang + 1} sur ${r.colonnes.length}${qwinto.bonusDe(rangee, colonne) ? ', pentagone' : ''}`)),
              h('button', { class: 'qw-fleche', type: 'button', disabled: rang === r.colonnes.length - 1, 'aria-label': 'Case suivante', onclick: () => deplacer(1) }, icone('suite', 22, 2.2)),
              h('button', { class: 'qw-effacer', type: 'button', disabled: actuel === null, 'aria-label': 'Effacer ce nombre', onclick: effacer }, icone('effacer', 24, 1.8))),
            h('div', { class: 'qw-pave' }, Array.from({ length: SOMME_MAX }, (_, i) => {
              const v = i + 1;
              return h('button', { class: `num${permis.includes(v) ? '' : ' refuse'}${v === actuel ? ' actuel' : ''}`, type: 'button', 'aria-pressed': v === actuel ? 'true' : null, onclick: () => inscrire(v) }, String(v));
            })));
        } else {
          delete saisie.dataset.rangee;
          saisie.replaceChildren(h('p', { class: 'qw-invite' }, 'Touche une case de ta feuille, puis la somme des dés.'));
        }

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && qwinto.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-qwinto' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'qw-corps' }, papier),
        saisie,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : la feuille de chacun, ses bonus et ses lancers ratés, du premier au dernier.
export function detailQwinto(partie) {
  const detail = { ...qwinto.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-qwinto detail-lc detail-qw' },
    duPremierAuDernier(partie).map((p) => {
      const d = qwinto.decompte(detail, p.id);
      const n = qwinto.rates(detail, p.id);
      const bonus = d.bonus.filter(Boolean);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'qw-papier' }, feuilleDessinee(detail, p.id)),
        h('p', { class: 'pied num' }, `Rangées : ${RANGEES_QWINTO.map((r) => `${r.feminin} ${d[r.id]}`).join(', ')}`),
        bonus.length ? h('p', { class: 'pied num' }, `Bonus des colonnes : ${bonus.join(' + ')}`) : null,
        n ? h('p', { class: 'pied num' }, `${n} lancer${n > 1 ? 's' : ''} raté${n > 1 ? 's' : ''} : ${moins(-d.rates)}`) : null);
    }),
    h('p', { class: 'aide petit' }, 'Rangée incomplète : 1 point par nombre. Rangée pleine : son nombre de droite. Colonne de trois cases pleine : le nombre de son pentagone.'));
}
