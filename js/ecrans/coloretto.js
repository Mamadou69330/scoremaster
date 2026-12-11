// Coloretto – écran de comptage (maquette « Caméléon », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/coloretto.js. Une carte par couleur : on la touche, on tape le nombre de cartes
// de cette couleur, et l'on passe à la suivante. L'app place les jokers et choisit les trois couleurs au mieux.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { coloretto, COULEURS_COLORETTO, CHAMPS_COLORETTO, BAREMES_COLORETTO } from '../jeux/coloretto.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { nombre, copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { pavePlis, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const DERNIER = CHAMPS_COLORETTO.length - 1;
const NOMS_BAREMES = { classique: 'Barème classique', gris: 'Barème de la face grise' };
const tranche = () => h('div', { class: 'tranche co-tranche', 'aria-hidden': 'true' }, COULEURS_COLORETTO.map((c) => h('span', { 'data-couleur': c.id })));
const pointsEcrits = (c) => (c.positif ? signe(c.points) : `−${c.points}`);
const plus = (n) => (n ? signe(n) : '0');
const enMoins = (n) => (n ? `−${n}` : '0');
// Pastille « +1 » d'une couleur qui reçoit un joker : un point multicolore, puis le nombre de jokers.
const pastilleJoker = (n) => h('span', { class: 'co-joker' }, h('span', { class: 'co-arc', 'aria-hidden': 'true' }), `+${n}`);

export function pageComptageColoretto(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...coloretto.depart(), ...copie(depart.detail) };
  detail.cartes ??= {};
  const bareme = coloretto.bareme(detail);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const premierVide = (id) => Math.max(0, CHAMPS_COLORETTO.findIndex((c) => !nombre(detail.cartes[id]?.[c.id])));

  const debut = ids.find((id) => !coloretto.saisi(detail, id)) ?? ids[0];
  const vue = { id: debut, i: premierVide(debut) };
  let attente = false; // un « 1 » tapé sur les cartes « +2 » : un « 0 » en ferait 10
  let peindre = () => {};

  function choisir(id, i = premierVide(id)) { Object.assign(vue, { id, i }); attente = false; peindre(); }
  function suivant() {
    if (vue.i < DERNIER) choisir(vue.id, vue.i + 1);
    else choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]);
  }

  async function taper(touche) {
    const champ = CHAMPS_COLORETTO[vue.i];
    const main = (detail.cartes[vue.id] ??= {});
    if (touche === 'effacer') { delete main[champ.id]; attente = false; }
    else if (!/^[0-9]$/.test(touche)) return;
    else {
      const n = attente && champ.id === 'plus2' && main.plus2 === 1 && touche === '0' ? 10 : Number(touche);
      if (n > champ.max) { dire(champ.id === 'jokers' ? `Le jeu ne compte que ${champ.max} jokers.` : `Le jeu ne compte que ${champ.max} cartes de chaque couleur.`); return; }
      main[champ.id] = n;
      attente = champ.id === 'plus2' && n === 1;
      if (vue.i < DERNIER) vue.i += 1; // après les cartes « +2 », on reste : « Suivant » passe au joueur d'après
    }
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = coloretto.blocage(p);
    if (manque) {
      const sans = coloretto.sansSaisie(p);
      dire(sans.length === 1 ? `Il manque les cartes de ${nom(sans[0])}.` : manque);
      if (sans.length) choisir(sans[0], 0);
      return;
    }
    await conclure({ idPartie, detail, resultat: coloretto.resultat(p), correction });
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const onglets = h('div', { class: 'lc-onglets' });
      const titreMain = h('span', { class: 'co-titre' });
      const cartes = h('div', { class: 'co-cartes' });
      const rang2 = h('div', { class: 'co-rang2' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = coloretto.totaux(p);
        const main = coloretto.main(detail, vue.id);
        const d = coloretto.decompte(main, bareme);
        const saisis = ids.filter((id) => coloretto.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;
        const actif = (id) => CHAMPS_COLORETTO[vue.i].id === id;

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (coloretto.saisi(detail, id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: (id) => choisir(id) }));
        titreMain.textContent = `Cartes de ${nom(vue.id)}`;

        cartes.replaceChildren(...COULEURS_COLORETTO.map((c, i) => {
          const calcul = d.couleurs[c.id];
          const rien = calcul.cartes + calcul.jokers === 0;
          return h('button', { class: `co-carte${rien ? ' sans-carte' : ''}${actif(c.id) ? ' actif' : ''}`, type: 'button', 'data-couleur': c.id, 'aria-pressed': String(actif(c.id)), 'aria-label': `${c.nom} : ${calcul.cartes}`, onclick: () => choisir(vue.id, i) },
            h('span', { class: 'co-nombre num' }, String(calcul.cartes)),
            calcul.points ? h('span', { class: `co-points num${calcul.positif ? '' : ' moins'}` }, pointsEcrits(calcul)) : h('span', { class: 'co-points rien' }),
            calcul.jokers ? pastilleJoker(calcul.jokers) : null);
        }));

        const nomsJokers = d.jokers.map((id) => COULEURS_COLORETTO.find((c) => c.id === id).nom.toLowerCase());
        rang2.replaceChildren(
          h('button', { class: `co-carte2${actif('jokers') ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif('jokers')), 'aria-label': `Jokers : ${main.jokers}`, onclick: () => choisir(vue.id, DERNIER - 1) },
            h('span', { class: 'co-lib' }, 'Jokers'), h('span', { class: 'co-nombre num' }, String(main.jokers)),
            h('span', { class: 'co-pois', 'aria-hidden': 'true' }, COULEURS_COLORETTO.map((c) => h('span', { 'data-couleur': c.id })))),
          h('button', { class: `co-carte2${actif('plus2') ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif('plus2')), 'aria-label': `Cartes +2 : ${main.plus2}`, onclick: () => choisir(vue.id, DERNIER) },
            h('span', { class: 'co-lib' }, 'Les +2'), h('span', { class: 'co-nombre num' }, String(main.plus2)),
            d.plus2 ? h('span', { class: 'co-points num' }, signe(d.plus2)) : h('span', { class: 'co-points rien' })),
          h('div', { class: 'co-calcul' },
            h('div', {}, h('span', {}, '3 meilleures couleurs'), h('span', { class: 'num' }, plus(d.plus))),
            h('div', {}, h('span', {}, 'Autres couleurs'), h('span', { class: 'num' }, enMoins(d.moins))),
            h('div', {}, h('span', {}, 'Cartes +2'), h('span', { class: 'num' }, plus(d.plus2))),
            h('p', {}, ...(nomsJokers.length ? [`Joker${nomsJokers.length > 1 ? 's placés' : ' placé'} au mieux : ${nomsJokers.join(', ')}`] : ['Total : ', h('span', { class: 'num' }, moins(d.total))]))));

        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', coloretto.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-coloretto' },
        enteteComptage(jeu, idPartie, correction),
        tranche(),
        h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, 'Décompte final'), h('span', { class: 'co-bareme' }, bareme === 'gris' ? 'Face grise' : 'Barème classique')),
        onglets,
        h('main', { class: 'co-corps' },
          h('div', { class: 'co-consigne' }, titreMain, h('span', {}, 'Touche une carte, tape le nombre')),
          cartes, rang2,
          h('div', { class: 'co-baremes' },
            h('p', {}, 'Cartes d’une couleur : points'),
            h('div', {}, BAREMES_COLORETTO[bareme].slice(1).map((pts, i) => h('span', {}, h('span', {}, `${i + 1}${i === 5 ? '+' : ''} :`), h('span', { class: 'num' }, String(pts))))))),
        pavePlis(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : les cartes de chacun par couleur, avec les points et les jokers placés, du premier au dernier.
export function detailColoretto(partie) {
  const detail = { ...coloretto.depart(), ...(partie.detail ?? {}) };
  const bareme = coloretto.bareme(detail);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-coloretto detail-lc detail-co' },
    duPremierAuDernier(partie).map((p) => {
      const main = coloretto.main(detail, p.id);
      const d = coloretto.decompte(main, bareme);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'co-cartes mini' }, COULEURS_COLORETTO.map((c) => {
          const calcul = d.couleurs[c.id];
          return h('span', { class: `co-carte${calcul.cartes + calcul.jokers === 0 ? ' sans-carte' : ''}`, 'data-couleur': c.id },
            h('span', { class: 'co-nombre num' }, String(calcul.cartes)),
            calcul.points ? h('span', { class: `co-points num${calcul.positif ? '' : ' moins'}` }, pointsEcrits(calcul)) : h('span', { class: 'co-points rien' }),
            calcul.jokers ? pastilleJoker(calcul.jokers) : null);
        })),
        h('p', { class: 'pied num' }, `Jokers : ${main.jokers} · Cartes +2 : ${main.plus2} (${plus(d.plus2)})`));
    }),
    h('p', { class: 'aide petit' }, `${NOMS_BAREMES[bareme]}. Trois couleurs comptent en plus, les autres en moins ; les jokers sont placés au mieux.`));
}
