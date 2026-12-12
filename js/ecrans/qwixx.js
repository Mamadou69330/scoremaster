// Qwixx : écran de comptage (maquette « Quatre rangs », acceptée par Yanis le 12 décembre 2026) et détail d'une partie.
// La logique est dans js/jeux/qwixx.js. La feuille entière est dans l'app (décision de Yanis) : chaque joueur coche
// ses cases, le téléphone passe de main en main. Chaque rang tient sur deux lignes de six cases, pour des cases
// faciles à toucher. Pas de pavé.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { qwixx, RANGS_QWIXX, MANQUES_MAX, CROIX_POUR_FERMER } from '../jeux/qwixx.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const cadenas = (taille = 22) => dessin(`<svg aria-hidden="true" class="trace" width="${taille}" height="${taille}" viewBox="0 0 24 24" stroke-width="2.2"><path d="M7 11V8a5 5 0 0 1 10 0v3 M6 11h12v9H6z"/></svg>`);
const croixEcrites = (n) => `${n} croix`;

export function pageComptageQwixx(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...qwixx.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0] };
  let peindre = () => {};

  function choisir(id) { vue.id = id; peindre(); }

  async function appliquer(suite) {
    const avant = partie();
    coups.noter(detail);
    detail = suite;
    peindre();
    const fin = qwixx.fin(partie());
    if (fin && !qwixx.fin(avant)) dire(fin === 'rangs' ? 'Deux rangs sont fermés : la partie est finie.' : 'Quatrième coup manqué : la partie est finie.');
    await enregistrer();
  }

  function toucher(rang, n) {
    const etat = qwixx.etat(detail, vue.id, rang.id, n);
    if (etat === 'cochee') {
      const suite = qwixx.decocher(detail, vue.id, rang.id, n);
      if (suite) appliquer(suite); else dire('Seule la dernière croix du rang se retire.');
    } else if (etat === 'libre') {
      const ferme = n === rang.nombres.at(-1);
      appliquer(qwixx.cocher(detail, vue.id, rang.id, n));
      if (ferme && qwixx.fin(partie()) === null) dire(`Rang ${rang.nom.toLowerCase()} fermé pour tout le monde.`);
    } else if (etat === 'passee') dire('Ce nombre est passé : on coche de gauche à droite.');
    else if (etat === 'trop-tot') dire(`Il faut ${CROIX_POUR_FERMER} croix dans le rang pour cocher son dernier nombre.`);
    else if (etat === 'ferme') dire(`Le rang ${rang.nom.toLowerCase()} est fermé.`);
  }

  // Les cases des coups manqués se remplissent de gauche à droite : toucher la dernière cochée la retire.
  function manquer(i) {
    const n = qwixx.manques(detail, vue.id);
    appliquer(qwixx.manquer(detail, vue.id, i < n ? i : i + 1));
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
    if (!correction && !qwixx.fin(p) && !await terminerAvantLaFin('La partie s’arrête normalement à deux rangs fermés, ou au quatrième coup manqué d’un joueur.')) return;
    await conclure({ idPartie, detail, resultat: qwixx.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' cinq' : ''}` }); // à cinq, le nom sans la pastille
      const feuille = h('div', { class: 'qx-feuille' });
      const manques = h('div', { class: 'qx-manques' });
      const calcul = h('div', { class: 'qx-calcul' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = qwixx.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const decompte = qwixx.decompte(detail, vue.id);
        const fermes = qwixx.fermes(detail);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(totaux[id]), enTete: (id) => maxi > 0 && totaux[id] === maxi, surChoix: choisir }));

        feuille.replaceChildren(...RANGS_QWIXX.map((rang) => {
          const ferme = fermes.includes(rang.id);
          const mien = qwixx.aLeCadenas(detail, vue.id, rang.id);
          const cases = rang.nombres.map((n) => {
            const etat = qwixx.etat(detail, vue.id, rang.id, n);
            const cochee = etat === 'cochee';
            return h('button', { class: `qx-case${cochee ? ' cochee' : etat === 'passee' || etat === 'ferme' || (etat === 'trop-tot' && ferme) ? ' passee' : ''}`, type: 'button', 'aria-pressed': String(cochee),
              'aria-label': `${rang.nom} ${n}${cochee ? ', coché' : etat === 'passee' ? ', passé' : ''}`, onclick: () => toucher(rang, n) },
            h('span', { class: 'num' }, String(n)), cochee ? croix() : null);
          });
          return h('section', { class: `qx-rang${ferme ? ' ferme' : ''}`, 'data-rang': rang.id, 'aria-label': `Rang ${rang.nom.toLowerCase()}` },
            h('div', { class: 'qx-marge' },
              h('span', { class: 'qx-points num' }, String(decompte[rang.id])),
              h('span', { class: 'qx-croix num' }, croixEcrites(qwixx.croix(detail, vue.id, rang.id))),
              ferme ? h('span', { class: 'qx-ferme' }, 'fermé') : null),
            h('div', { class: 'qx-cases' }, cases,
              h('span', { class: `qx-cadenas${mien ? ' cochee' : ''}`, 'aria-label': mien ? 'Cadenas coché' : `Cadenas : à partir de ${CROIX_POUR_FERMER} croix` }, cadenas(), mien ? croix() : null)));
        }));

        const n = qwixx.manques(detail, vue.id);
        manques.replaceChildren(
          h('span', { class: 'qx-manques-texte' }, h('span', { class: 'ld-titre' }, 'Coups manqués'), h('span', {}, '5 points de moins chacun')),
          ...Array.from({ length: MANQUES_MAX }, (_, i) => h('button', { class: `qx-manque${i < n ? ' cochee' : ''}`, type: 'button', 'aria-pressed': String(i < n), 'aria-label': `Coup manqué ${i + 1}`, onclick: () => manquer(i) }, i < n ? croix() : null)));

        const boite = (valeur, classe, rang = null) => h('span', { class: `qx-boite num ${classe}`, 'data-rang': rang }, String(valeur));
        const signe = (s) => h('span', { class: 'qx-signe', 'aria-hidden': 'true' }, s);
        calcul.setAttribute('aria-label', `Total de ${nom(vue.id)} : ${decompte.total}`);
        calcul.replaceChildren(...RANGS_QWIXX.flatMap((rang, i) => [i ? signe('+') : null, boite(decompte[rang.id], 'rang', rang.id)]).filter(Boolean),
          signe('-'), boite(decompte.manques, 'perdu'), signe('='), boite(moins(decompte.total), 'total'));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && qwixx.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-qwixx' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'qx-corps' }, feuille, manques, calcul),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : les croix et les points de chaque rang, du premier au dernier.
export function detailQwixx(partie) {
  const detail = { ...qwixx.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-qwixx detail-lc detail-qx' },
    duPremierAuDernier(partie).map((p) => {
      const d = qwixx.decompte(detail, p.id);
      const n = qwixx.manques(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'qx-lignes' }, RANGS_QWIXX.map((rang) => h('div', {},
          h('span', { class: 'qx-pastille', 'data-rang': rang.id, 'aria-hidden': 'true' }),
          h('span', { class: 'qx-nom' }, `${rang.nom} : ${croixEcrites(qwixx.croix(detail, p.id, rang.id))}${qwixx.aLeCadenas(detail, p.id, rang.id) ? ', cadenas compris' : ''}`),
          h('span', { class: 'num' }, String(d[rang.id]))))),
        n ? h('p', { class: 'pied num' }, `${n} coup${n > 1 ? 's' : ''} manqué${n > 1 ? 's' : ''} : ${moins(-d.manques)}`) : null);
    }),
    h('p', { class: 'aide petit' }, 'Points d’un rang selon ses croix : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78.'));
}
