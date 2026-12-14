// Rajas of the Ganges : écran du marqueur à bascule (finition de l'étape 8, choisie par Yanis le 13 décembre 2026)
// et détail d'une partie. La logique est dans js/jeux/rajas-of-the-ganges.js. Une ligne par joueur : ses deux
// marqueurs (gloire et argent) qui se rapprochent, se rejoignent puis se croisent, et l'écart qui en résulte.
// Pour le joueur choisi : « Pas encore croisés » ou « Croisés », puis l'écart compté sur le plateau, au pavé.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire, ouvrirFeuille, action } from '../ui.js';
import { rajasOfTheGanges as regles } from '../jeux/rajas-of-the-ganges.js';
import { de, moins } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, couleurDe, dessin, enteteComptage, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { terminerAvantLaFin } from './lot-b-commun.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { preparerFete } from './fete.js';

const ETOILE = 'M0-5.6l1.4 3.4 3.7.3-2.8 2.4.9 3.6L0 2.2-3.2 4.1l.9-3.6-2.8-2.4 3.7-.3z';

// Les deux marqueurs d'un joueur sur un bout de piste : la gloire part de la gauche, l'argent de la droite ;
// ils se rejoignent au milieu (écart 0), puis se croisent (écart positif). Hors saisie, ils restent aux deux bouts.
export function bascule(valeur, classe = 'rj-bascule') {
  const milieu = 60;
  const pas = 10; // unités de dessin par point d'écart : chaque marqueur s'écarte du milieu de la moitié
  const decale = valeur === null ? 48 : Math.min(48, (Math.abs(valeur) * pas) / 2);
  const croises = valeur !== null && valeur >= 0;
  const gloire = croises ? milieu + decale : milieu - decale;
  const argent = croises ? milieu - decale : milieu + decale;
  return dessin(`<svg aria-hidden="true" class="${classe}${valeur === null ? ' attente' : croises ? ' croises' : ''}" viewBox="0 0 120 28">
    <path class="rj-rail" d="M6 14H114"/><path class="rj-milieu" d="M60 6V22"/>
    <g transform="translate(${argent} 14)"><circle class="rj-argent" r="8.5"/><circle class="rj-argent-creux" r="4.6"/></g>
    <g transform="translate(${gloire} 14)"><circle class="rj-gloire" r="8.5"/><path class="rj-gloire-etoile" d="${ETOILE}"/></g></svg>`);
}

// Ce que dit la ligne d'un joueur.
function etat({ croise, ecart }) {
  if (croise === null) return 'À saisir';
  if (croise) return ecart === null ? 'Croisés : écart ?' : ecart === 0 ? 'Rejoints' : `Croisés de ${ecart}`;
  return ecart === null ? 'Pas encore croisés : écart ?' : ecart === 0 ? 'Pas encore croisés : au moins 1' : `À ${ecart} de se croiser`;
}
const valeurEcrite = (v) => (v === null ? '?' : v > 0 ? `+${v}` : moins(v));

export function pageComptageRajas(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...regles.depart(), ...copie(depart.detail) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const incomplet = () => ids.find((id) => regles.valeur(detail, id) === null) ?? null;
  let qui = incomplet() ?? ids[0];
  let frais = true; // le premier chiffre tapé remplace l'écart affiché
  let peindre = () => {};

  function choisir(id) { qui = id; frais = true; peindre(); }
  function suivant() { choisir(ids[(ids.indexOf(qui) + 1) % ids.length]); }

  async function croiser(croise) {
    detail = regles.croiser(detail, qui, croise);
    peindre();
    await enregistrer();
  }

  async function taper(touche) {
    const { croise, ecart } = regles.saisie(detail, qui);
    if (croise === null) { dire(`Dis d’abord si les marqueurs ${de(nom(qui))} se sont croisés.`); return; }
    const avant = ecart === null ? '' : String(ecart);
    let texte;
    if (touche === 'effacer') texte = avant.slice(0, -1);
    else if (/^[0-9]$/.test(touche)) {
      const base = frais || avant === '0' ? '' : avant;
      texte = base.length >= 3 ? base : base + touche;
    } else return;
    frais = false;
    detail = regles.ecrire(detail, qui, texte === '' ? null : Number(texte));
    peindre();
    await enregistrer();
  }

  async function finir(premier = null) {
    detail = { ...detail, premier };
    await conclure({ idPartie, detail, resultat: regles.resultat(partie()), correction });
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = regles.blocage(p, nom);
    if (manque) {
      dire(manque);
      choisir(ids.find((id) => regles.valeur(detail, id) === null) ?? qui);
      return;
    }
    if (!correction && !regles.finie(p) && !await terminerAvantLaFin('Personne n’a encore croisé ses marqueurs : le plus petit écart l’emporte.')) return;
    const egaux = regles.aDepartager(p);
    if (!egaux.length) { await finir(); return; }
    const feuille = ouvrirFeuille({
      titre: 'Qui a croisé en premier ?', fermer: 'Annuler',
      contenu: [
        h('p', { class: 'aide' }, `Même écart en tête : ${egaux.map(nom).join(' et ')}. La règle donne la victoire au premier qui a croisé ses marqueurs.`),
        ...egaux.map((id) => action('drapeau', nom(id), { precision: 'A croisé ses marqueurs le premier', onclick: () => { feuille.fermer(); finir(id); } })),
        action('couronne', 'Partager la victoire', { precision: 'Personne ne s’en souvient', onclick: () => { feuille.fermer(); finir(); } }),
      ],
    });
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const lignes = depart.participants.map((p) => {
        const etatTexte = h('span', { class: 'rj-etat' });
        const dessinZone = h('span', { class: 'rj-dessin' });
        const valeur = h('span', { class: 'rj-valeur num' });
        const ligne = h('button', { class: 'rj-ligne', type: 'button', onclick: () => choisir(p.id) },
          h('span', { class: 'rj-lisere', 'aria-hidden': 'true', style: { background: couleurDe(p) } }),
          pastilles(p, 28),
          h('span', { class: 'rj-qui' }, h('span', { class: 'ell rj-nom' }, nom(p.id)), etatTexte),
          dessinZone, valeur);
        return { id: p.id, ligne, etatTexte, dessinZone, valeur };
      });
      const legende = h('span', { class: 'ell' });
      const sens = [false, true].map((croise) => h('button', { class: 'rj-sens', type: 'button', onclick: () => croiser(croise) }, croise ? 'Croisés' : 'Pas encore croisés'));
      const ecran = h('span', { class: 'rj-saisie num', 'aria-live': 'polite' });
      const touche = (t) => h('button', { type: 'button', onclick: () => taper(t) }, t);
      const pave = h('div', { class: 'pave rj-pave' },
        ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(touche),
        h('span', { class: 'rj-ecran' }, ecran, h('span', { class: 'rj-unite' }, 'd’écart')),
        touche('0'),
        h('button', { type: 'button', class: 'outil-pave', 'aria-label': 'Effacer le dernier chiffre', onclick: () => taper('effacer') }, icone('effacer', 26, 1.8)));
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        for (const l of lignes) {
          const s = regles.saisie(detail, l.id);
          const v = regles.valeur(detail, l.id);
          l.etatTexte.textContent = etat(s);
          l.dessinZone.replaceChildren(bascule(v));
          l.valeur.textContent = valeurEcrite(v);
          l.ligne.setAttribute('aria-pressed', String(l.id === qui));
          l.ligne.classList.toggle('croises', s.croise === true);
          l.ligne.setAttribute('aria-label', `${nom(l.id)} : ${etat(s)}`);
          if (l.id === qui && l.ligne.isConnected) l.ligne.scrollIntoView({ block: 'nearest' });
        }
        const s = regles.saisie(detail, qui);
        legende.textContent = `Marqueurs ${de(nom(qui))}`;
        sens.forEach((b, i) => b.setAttribute('aria-pressed', String(s.croise === (i === 1))));
        ecran.textContent = s.ecart === null ? '' : String(s.ecart);
        pave.classList.toggle('eteint', s.croise === null);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && !regles.finie(partie()));
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-rajas' },
        enteteComptage(jeu, idPartie, correction),
        h('main', { class: 'rj-corps' },
          h('p', { class: 'rj-regle' }, 'Écart entre les deux marqueurs de chacun, compté en points de gloire.'),
          h('div', { class: 'rj-lignes' }, lignes.map((l) => l.ligne))),
        h('section', { class: 'rj-choix', 'aria-label': 'Saisie du joueur choisi' },
          h('div', { class: 'rj-legende' }, legende, h('span', { class: 'rj-note' }, 'en points de gloire')),
          h('div', { class: 'rj-deux', role: 'group', 'aria-label': 'Marqueurs croisés ou non' }, sens)),
        pave,
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : du premier au dernier, l'écart de chacun et ses deux marqueurs.
export function detailRajas(partie) {
  const nom = (id) => app.depot.nomParticipant(partie.participants.find((p) => p.id === id));
  const premier = partie.detail?.premier;
  const departage = premier && partie.resultat?.vainqueurs?.length === 1 && partie.resultat.vainqueurs[0] === premier;
  return h('div', { class: 'jeu-rajas detail-lc detail-rj' },
    duPremierAuDernier(partie).map((p) => {
      const s = regles.saisie(partie.detail, p.id);
      const v = regles.valeur(partie.detail, p.id);
      return h('div', { class: `lc-fiche${partie.resultat?.vainqueurs?.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, v ?? 0),
        h('div', { class: 'rj-pied' }, bascule(v, 'rj-bascule petit'), h('span', { class: 'pied' }, s.croise ? etat(s) : `Pas encore croisés : à ${s.ecart ?? '?'}`)));
    }),
    departage ? h('p', { class: 'aide' }, `Même écart en tête : ${nom(premier)} a croisé en premier.`) : null,
    h('p', { class: 'aide petit' }, 'Le plus grand écart parmi ceux qui ont croisé leurs marqueurs l’emporte.'));
}
