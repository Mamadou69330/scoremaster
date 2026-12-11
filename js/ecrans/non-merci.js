// Non Merci ! – écran de comptage (maquette « Jetons rouges », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/non-merci.js. Pas de pavé : on touche les cartes prises par le joueur choisi
// sur une grille de 3 à 35 (l'app repère les suites), puis on règle ses jetons avec « - » et « + ».
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import { nonMerci, CARTES_NM } from '../jeux/non-merci.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { nombre, copie, couleurDe, enteteComptage, ongletsJoueurs, maintien, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const TOUTES = Array.from({ length: CARTES_NM.max - CARTES_NM.min + 1 }, (_, i) => CARTES_NM.min + i);
// Les cartes d'un joueur, suite par suite : seule la première de chaque suite compte.
const suitesEnCartes = (cartes) => nonMerci.suites(cartes).map((suite) => h('span', { class: 'nm-suite' }, suite.map((c, k) => h('span', { class: `nm-mini num${k ? '' : ' compte'}` }, String(c)))));

export function pageComptageNonMerci(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...nonMerci.depart(), ...copie(depart.detail) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const attendus = nonMerci.jetonsAttendus(depart);
  // Jetons proposés tant que rien n'est saisi : ce qui reste quand tous les autres sont comptés, sinon la dotation de départ.
  const proposes = (id) => {
    const autres = ids.filter((x) => x !== id);
    return autres.every((x) => nombre(detail.jetons[x])) ? Math.max(0, attendus - autres.reduce((n, x) => n + detail.jetons[x], 0)) : nonMerci.jetonsDepart(ids.length);
  };
  const jetonsDe = (id) => (nombre(detail.jetons[id]) ? detail.jetons[id] : proposes(id));

  let choix = ids.find((id) => !nombre(detail.jetons[id])) ?? ids[0];
  let frais = true; // au clavier, le premier chiffre remplace le nombre affiché
  let peindre = () => {};

  function choisir(id) { choix = id; frais = true; peindre(); }
  const suivant = () => choisir(ids[(ids.indexOf(choix) + 1) % ids.length]);
  async function toucher(carte) { nonMerci.donner(detail, choix, carte); peindre(); await enregistrer(); }
  async function regler(n) { detail.jetons[choix] = Math.max(0, Math.min(attendus, n)); peindre(); await enregistrer(); }
  // Clavier d'un ordinateur (et des vérifications automatiques) : les chiffres règlent les jetons du joueur choisi.
  async function taper(touche) {
    if (touche === 'effacer') { delete detail.jetons[choix]; frais = true; peindre(); await enregistrer(); return; }
    if (!/^[0-9]$/.test(touche)) return;
    const debut = frais || !nombre(detail.jetons[choix]) ? '' : String(detail.jetons[choix]);
    frais = false;
    await regler(Number(`${debut}${touche}`.slice(-2)));
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = nonMerci.blocage(p);
    if (manque) {
      const sans = nonMerci.sansJetons(p);
      if (nonMerci.placees(p) === CARTES_NM.enJeu && sans.length) {
        dire(`Jetons de ${nom(sans[0])} : touche le jeton pour confirmer, ou règle-le avec - et +.`);
        choisir(sans[0]);
      } else dire(manque);
      return;
    }
    await conclure({ idPartie, detail, resultat: nonMerci.resultat(p), correction });
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const onglets = h('div', { class: 'lc-onglets' });
      const titreMain = h('span', { class: 'nm-titre' });
      const calcul = h('span', { class: 'nm-calcul' });
      const suites = h('div', { class: 'nm-suites' });
      const consigne = h('span', {});
      const compteur = h('span', { class: 'num' });
      const grille = h('div', { class: 'nm-grille' });
      const titreJetons = h('div', { class: 'nm-titre' });
      const controle = h('div', { class: 'nm-controle' });
      const jeton = h('button', { class: 'nm-jeton num', type: 'button', onclick: () => regler(jetonsDe(choix)) });
      const moinsUn = maintien(h('button', { class: 'nm-pas', type: 'button', 'aria-label': 'Un jeton de moins' }, icone('moins')), () => regler(jetonsDe(choix) - 1));
      const plusUn = maintien(h('button', { class: 'nm-pas plein', type: 'button', 'aria-label': 'Un jeton de plus' }, icone('plus')), () => regler(jetonsDe(choix) + 1));
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = nonMerci.totaux(p);
        const placees = nonMerci.placees(p);
        const mini = Math.min(...Object.values(totaux));
        const main = nonMerci.main(detail, choix);
        const points = nonMerci.points(main);
        const aQui = nonMerci.proprietaires(detail);
        const confirme = nombre(detail.jetons[choix]);
        const n = jetonsDe(choix);

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: choix, texte: (id) => moins(totaux[id]), enTete: (id) => placees > 0 && totaux[id] === mini, surChoix: choisir }));
        onglets.classList.toggle('serre', ids.length > 5);

        titreMain.textContent = `Cartes de ${nom(choix)}`;
        calcul.replaceChildren(...(confirme ? [`${points} − ${pluriel(n, 'jeton')} = `, h('span', { class: 'num' }, moins(points - n))] : [`${points} point${points > 1 ? 's' : ''}`]));
        suites.replaceChildren(...(main.length ? suitesEnCartes(main) : [h('span', { class: 'nm-rien' }, 'Aucune carte pour l’instant.')]));

        consigne.textContent = `Touche les cartes prises par ${nom(choix)}`;
        compteur.textContent = `${placees} sur ${CARTES_NM.enJeu}`;
        compteur.classList.toggle('alerte', placees > CARTES_NM.enJeu);
        grille.replaceChildren(
          ...TOUTES.map((c) => {
            const q = aQui[c];
            if (!q) return h('button', { class: 'nm-carte num', type: 'button', 'aria-pressed': 'false', 'aria-label': `Carte ${c}`, onclick: () => toucher(c) }, String(c));
            if (q === choix) return h('button', { class: 'nm-carte num a-moi', type: 'button', 'aria-pressed': 'true', 'aria-label': `Carte ${c}, à ${nom(q)}`, style: { '--c': couleurDe(participant(q)) }, onclick: () => toucher(c) }, String(c));
            return h('button', { class: 'nm-carte num prise', type: 'button', 'aria-pressed': 'false', 'aria-label': `Carte ${c}, à ${nom(q)}`, onclick: () => toucher(c) }, String(c),
              h('span', { class: 'nm-point', 'aria-hidden': 'true', style: { background: couleurDe(participant(q)) } }));
          }),
          h('span', { class: 'nm-legende' }, h('span', { class: 'nm-point', 'aria-hidden': 'true' }), 'à un autre'));

        titreJetons.textContent = `Jetons de ${nom(choix)}`;
        const comptes = nonMerci.jetonsComptes(p);
        const tous = !nonMerci.sansJetons(p).length;
        controle.textContent = confirme ? `${comptes} sur ${attendus} jetons comptés` : 'À confirmer : touche le jeton';
        controle.classList.toggle('alerte', tous && comptes !== attendus);
        jeton.textContent = String(n);
        jeton.classList.toggle('a-confirmer', !confirme);
        jeton.setAttribute('aria-label', confirme ? `${pluriel(n, 'jeton')} pour ${nom(choix)}` : `Confirmer ${pluriel(n, 'jeton')} pour ${nom(choix)}`);

        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', nonMerci.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-nonmerci' },
        h('div', { class: 'nm-decor', 'aria-hidden': 'true' }, h('span', {}), h('span', {})),
        enteteComptage(jeu, idPartie, correction),
        h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, 'Décompte final'), h('span', {}, 'Le plus petit total gagne')),
        onglets,
        h('main', { class: 'nm-corps' },
          h('section', { class: 'nm-panneau' },
            h('div', { class: 'nm-tete' }, titreMain, calcul),
            suites,
            h('p', { class: 'nm-note' }, 'Une suite ne compte que pour sa plus petite carte.')),
          h('div', { class: 'nm-consigne' }, consigne, compteur),
          grille,
          h('section', { class: 'nm-jetons' },
            h('div', { class: 'nm-texte' }, titreJetons, controle),
            moinsUn, jeton, plusUn)),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Joueur suivant'),
          principal));
    },
  };
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Détail d'une partie passée : les cartes de chacun, suite par suite, et ses jetons, du premier au dernier.
export function detailNonMerci(partie) {
  const detail = { ...nonMerci.depart(), ...(partie.detail ?? {}) };
  const totaux = nonMerci.totaux({ ...partie, detail });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-nonmerci detail-lc detail-nm' },
    duPremierAuDernier(partie).map((p) => {
      const main = nonMerci.main(detail, p.id);
      const jetons = nombre(detail.jetons?.[p.id]) ? detail.jetons[p.id] : 0;
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, totaux[p.id]),
        h('div', { class: 'nm-suites' }, main.length ? suitesEnCartes(main) : h('span', { class: 'nm-rien' }, 'Aucune carte.')),
        h('p', { class: 'pied num' }, `Cartes : ${nonMerci.points(main)} · ${pluriel(jetons, 'jeton')} : −${jetons}`));
    }),
    h('p', { class: 'aide petit' }, 'Total d’un joueur : ses cartes, une suite ne comptant que pour sa plus petite carte, moins un point par jeton gardé. Le plus petit total gagne.'));
}
