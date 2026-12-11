// Skull King – écran de comptage (maquette « Pavillon noir », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/skull-king.js ; la saisie en deux temps est partagée avec Wizard (plis-a-paris.js).
// Une manche à l'écran : un rang par joueur, son pari sur un doublon, ses plis sur une carte. La piste de dix doublons
// montre les manches et permet de revenir sur l'une d'elles.
import { nav } from '../navigation.js';
import { h, pastilles, nomAffiche } from '../ui.js';
import { skullKing, BONUS_SKULL } from '../jeux/skull-king.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, ouvrirMenuJeu } from './commun-jeu.js';
import { atelierPlis, pavePlis, basculePhase, detailDePlis, signe, moins } from './plis-a-paris.js';

const SVG = 'http://www.w3.org/2000/svg';
function dessin(traces, cadre = '0 0 24 24') {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [a, v] of Object.entries({ 'aria-hidden': 'true', width: 24, height: 24, viewBox: cadre, 'stroke-width': 1.7, class: 'trace' })) svg.setAttribute(a, v);
  for (const d of traces) { const c = document.createElementNS(SVG, 'path'); c.setAttribute('d', d); svg.append(c); }
  return svg;
}
// Pictogrammes des bonus, dessinés pour l'app : une sirène (queue de poisson), deux sabres croisés, un crâne couronné.
const PICTOS = {
  c14: () => h('span', { class: 'sk-carte14' }, '14'),
  n14: () => h('span', { class: 'sk-carte14 noir' }, '14'),
  sirene: () => dessin(['M12 3.5C14.8 7 14.8 11 12 14.5 9.2 11 9.2 7 12 3.5Z M12 14.5c-.6 2.8-2.6 4.8-6 6 .9-2.4.9-4.6 0-6.6 2.4-.2 4.4 0 6 .6Z M12 14.5c.6 2.8 2.6 4.8 6 6-.9-2.4-.9-4.6 0-6.6-2.4-.2-4.4 0-6 .6Z']),
  pirate: () => dessin(['M4.5 19.5 18.5 5 M19.5 19.5 5.5 5 M4 15.5 8 19.5 M20 15.5l-4 4']),
  skull: () => dessin(['M7 8 6 3.5l3.2 2.2L12 3l2.8 2.7L18 3.5 17 8', 'M6 15a6 6 0 1 1 12 0c0 1.9-.9 3.1-2 3.9V22H8v-3.1c-1.1-.8-2-2-2-3.9Z', 'M9.8 13.9a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2Z M14.2 13.9a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2Z', 'M10.6 22v-1.6 M13.4 22v-1.6'], '0 0 24 24.5'),
};

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export function pageComptageSkull(idPartie, { correction = false } = {}) {
  const a = atelierPlis(idPartie, skullKing, { correction, toucheDix: true });
  const { ids, detail, vue } = a;

  async function compter(bonus) {
    const prises = ((detail.manches[vue.m].bonus ??= {})[vue.id] ??= {});
    prises[bonus.id] = ((prises[bonus.id] ?? 0) + 1) % (bonus.max + 1);
    a.repeindre();
    await a.enregistrer();
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { a.clavier.debrancher(); },
    rendre() {
      a.clavier.brancher();
      const piste = h('div', { class: 'sk-piste' });
      const titreManche = h('span', { class: 'titre-jeu' });
      const bascule = basculePhase((phase) => a.basculer(phase));
      const rangs = h('div', { class: 'sk-rangs' });
      const controle = h('div', { class: 'sk-controle' });
      const titreBonus = h('span', { class: 'sk-bonus-titre' });
      const totalBonus = h('span', { class: 'sk-bonus-total num' });
      const jetons = h('div', { class: 'sk-jetons' });
      const zoneBonus = h('section', { class: 'sk-bonus' }, h('div', { class: 'sk-bonus-tete' }, titreBonus, totalBonus), jetons);
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => a.principal().action() });

      a.brancher(() => {
        const enCours = a.enCours();
        const manche = detail.manches[vue.m];
        const cartes = skullKing.cartes(vue.m);
        const calcul = skullKing.manche(manche, ids, cartes);
        const totaux = skullKing.totaux(a.partie());

        piste.replaceChildren(...Array.from({ length: a.nbManches }, (_, m) => h('button', {
          type: 'button', class: `sk-doublon${m < enCours || (correction && m <= enCours) ? ' jouee' : ''}${m === vue.m ? ' vue' : ''}`,
          disabled: m > enCours, 'aria-label': `Manche ${m + 1}`, 'aria-current': m === vue.m ? 'true' : null, onclick: () => a.allerA(m),
        }, h('span', { class: 'num' }, String(m + 1)))));
        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)));
        bascule.regler(vue.phase);

        rangs.replaceChildren(...ids.map((id) => {
          const pari = manche.paris?.[id];
          const plis = manche.plis?.[id];
          const points = calcul.points[id];
          const bonus = skullKing.bonus(manche.bonus?.[id]);
          const precision = !bonus ? null : calcul.tenus[id] && plis > 0 ? `bonus ${signe(bonus)}` : id in calcul.tenus ? 'bonus perdu' : `bonus ${signe(bonus)} si le pari est tenu`;
          const jeton = (phase, classe, v) => h('button', {
            type: 'button', class: `sk-jeton${a.estChoisie(vue.m, phase, id) ? ' actif' : ''}`, 'aria-pressed': String(a.estChoisie(vue.m, phase, id)),
            'aria-label': `${phase === 'paris' ? 'Pari' : 'Plis'} de ${a.nom(id)}`, onclick: () => a.choisir(vue.m, phase, id),
          }, h('span', { class: `${classe} num${typeof v === 'number' ? '' : ' vide'}` }, typeof v === 'number' ? String(v) : ''));
          return h('div', { class: `sk-rang${id === vue.id ? ' actif' : ''}` },
            h('button', { type: 'button', class: 'sk-joueur', 'aria-label': a.nom(id), onclick: () => a.choisir(vue.m, vue.phase, id) },
              pastilles(a.participant(id), 32),
              h('span', { class: 'sk-nom' }, h('span', { class: 'ell' }, a.nom(id)), precision ? h('span', { class: `sk-precision${precision === 'bonus perdu' ? ' perdu' : ''}` }, precision) : null)),
            jeton('paris', 'sk-pari', pari),
            jeton('plis', 'sk-pli', plis),
            typeof points === 'number' ? h('span', { class: `sk-points num${points < 0 ? ' moins' : ''}` }, signe(points)) : h('span', { class: 'sk-points attente' }, '·'),
            h('span', { class: 'sk-total num' }, moins(totaux[id])));
        }));

        const etat = skullKing.etatManche(manche, ids, cartes);
        const restants = a.sans(vue.m, vue.phase);
        const reste = !restants.length ? '' : restants.length === 1 ? `Il reste ${a.nom(restants[0])}` : `Il reste ${restants.length} joueurs`;
        const gauche = vue.phase === 'paris'
          ? `Paris : ${skullKing.annonces(manche, ids)} pour ${pluriel(cartes, 'pli')}`
          : `Plis saisis : ${etat.pris} sur ${cartes}`;
        controle.replaceChildren(h('span', { class: vue.phase === 'plis' && (etat.pris > cartes || etat.ecart) ? 'alerte' : '' }, gauche), h('span', {}, reste));

        const prises = manche.bonus?.[vue.id] ?? {};
        const bonus = skullKing.bonus(prises);
        const plisChoisi = manche.plis?.[vue.id];
        const perdu = vue.id in calcul.tenus && !(calcul.tenus[vue.id] && plisChoisi > 0);
        zoneBonus.classList.toggle('en-retrait', vue.phase === 'paris');
        titreBonus.textContent = vue.phase === 'paris' ? 'Bonus : à noter avec les plis' : `Bonus de ${a.nom(vue.id)} dans ses plis`;
        totalBonus.textContent = !bonus ? '' : perdu ? 'perdu' : signe(bonus);
        totalBonus.classList.toggle('perdu', Boolean(bonus) && perdu);
        jetons.replaceChildren(...BONUS_SKULL.map((b) => {
          const n = prises[b.id] ?? 0;
          return h('button', { type: 'button', class: `sk-prise${n ? ' prise' : ''}`, disabled: vue.phase === 'paris', 'aria-label': `${b.nom}, ${b.points} points, compté ${n} fois`, onclick: () => compter(b) },
            PICTOS[b.id](), h('span', { class: 'sk-prise-nom' }, b.nom), h('span', { class: 'sk-prise-points num' }, `+${b.points}`),
            n ? h('span', { class: 'sk-fois num' }, `×${n}`) : null);
        }));

        const principal = a.principal();
        bouton.textContent = principal.libelle;
        bouton.classList.toggle('en-attente', principal.attente);
        rangs.querySelector('.sk-rang.actif')?.scrollIntoView({ block: 'nearest' });
        piste.querySelector('.vue')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
      a.repeindre();

      return h('div', { class: `ecran-fixe jeu-skull${ids.length > 4 ? ' serre' : ''}` },
        h('div', { class: 'sk-pavillon', 'aria-hidden': 'true' }, h('span', {}), h('span', {})),
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(a.jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(a.jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        piste,
        h('div', { class: 'sous-titre-jeu' }, titreManche, correction ? h('span', {}, 'Correction') : null, bascule.bloc),
        h('main', { class: 'sk-table' },
          h('div', { class: 'sk-colonnes' }, h('span', {}), h('span', {}, 'Pari'), h('span', {}, 'Plis'), h('span', {}, 'Manche'), h('span', {}, 'Total')),
          rangs, controle),
        zoneBonus,
        pavePlis(a.taper, { dix: true }),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: a.suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : la feuille des dix manches, en lecture seule.
export const detailSkull = (partie) => detailDePlis(partie, skullKing, 'jeu-skull');
