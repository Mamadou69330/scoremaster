// Citadelles : écran de comptage (maquette « Cité », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/citadelles.js. On saisit la cité quartier par quartier : sa couleur, puis son
// coût. L'app voit seule le bonus des cinq couleurs et les cités complètes ; la première se désigne à la main.
import { app, jeuDe } from '../contexte.js';
import { h, dire, confirmer } from '../ui.js';
import { citadelles, TYPES_QUARTIERS, COUTS_QUARTIERS, QUARTIERS_MAX } from '../jeux/citadelles.js';
import { themeDuJeu } from '../jeux/themes.js';
import { nombre, copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { pasAPas } from './lot-d-commun.js';
import { signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const MERVEILLES_MAX = 30;
const nomType = (id) => TYPES_QUARTIERS.find((t) => t.id === id).nom;
const piece = (n, classe = '') => h('span', { class: `ci-piece num ${classe}` }, String(n));
const carte = ([type, cout]) => h('span', { class: 'ci-carte', 'data-type': type }, piece(cout));

export function pageComptageCitadelles(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...citadelles.depart(), ...copie(depart.detail) };
  detail.cites ??= {};
  const taille = citadelles.taille(detail);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const cite = (id) => (detail.cites[id] ??= { quartiers: [] });

  const vue = { id: citadelles.sansQuartier({ participants: depart.participants, detail })[0] ?? ids[0], type: 'noble' };
  let peindre = () => {};

  function choisir(id) { vue.id = id; peindre(); }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }

  async function ajouter(cout) {
    const c = cite(vue.id);
    c.quartiers = citadelles.quartiers(detail, vue.id);
    if (c.quartiers.length >= QUARTIERS_MAX) { dire(`Pas plus de ${QUARTIERS_MAX} quartiers.`); return; }
    c.quartiers.push([vue.type, cout]);
    peindre();
    await enregistrer();
  }
  async function retirer(i) {
    const c = cite(vue.id);
    c.quartiers = citadelles.quartiers(detail, vue.id).filter((_, k) => k !== i);
    if (!citadelles.estComplete(detail, vue.id)) c.premiere = false; // une cité redevenue incomplète n'est plus la première
    peindre();
    await enregistrer();
  }
  async function designer(premiere) {
    if (premiere) citadelles.designerPremiere(detail, vue.id); else cite(vue.id).premiere = false;
    peindre();
    await enregistrer();
  }
  async function reglerMerveilles(delta) {
    const c = cite(vue.id);
    c.merveilles = Math.max(0, Math.min(MERVEILLES_MAX, (nombre(c.merveilles) ? c.merveilles : 0) + delta));
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = citadelles.blocage(p);
    if (manque) {
      dire(manque);
      const complete = ids.find((id) => citadelles.estComplete(detail, id));
      if (manque.startsWith('Indique') && complete) choisir(complete);
      return;
    }
    const sans = citadelles.sansQuartier(p);
    if (sans.length) {
      const qui = sans.length === 1 ? `${nom(sans[0])} n’a aucun quartier` : `${sans.length} joueurs n’ont aucun quartier`;
      if (!await confirmer({ titre: `${qui}.`, texte: 'Terminer la partie quand même ?', action: 'Terminer', danger: false })) { choisir(sans[0]); return; }
    }
    await conclure({ idPartie, detail, resultat: citadelles.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 5 ? ' serre' : ''}` });
      const titre = h('span', { class: 'ld-titre' });
      const compte = h('span', {});
      const cartes = h('div', { class: 'ci-cite' });
      const types = h('div', { class: 'ci-types' });
      const couts = h('div', { class: 'ci-couts' }, COUTS_QUARTIERS.map((n) => h('button', { class: 'ci-cout', type: 'button', 'aria-label': `Coût ${n}`, onclick: () => ajouter(n) }, piece(n, 'grande'))));
      const couleurs = h('span', { class: 'ci-bonus num' });
      const sousComplete = h('span', { class: 'ld-sous' });
      const choixComplete = h('span', { class: 'ci-segments' });
      const merveilles = pasAPas({ nom: 'un point de merveille', lire: () => (nombre(detail.cites[vue.id]?.merveilles) ? detail.cites[vue.id].merveilles : 0), changer: reglerMerveilles, ecrire: (n) => (n ? signe(n) : '0') });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = citadelles.totaux(p);
        const quartiers = citadelles.quartiers(detail, vue.id);
        const d = citadelles.decompte(detail, vue.id);
        const saisis = ids.filter((id) => citadelles.quartiers(detail, id).length > 0);
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;
        const complete = citadelles.estComplete(detail, vue.id);

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (saisis.includes(id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: choisir }));
        titre.textContent = `Cité de ${nom(vue.id)}`;
        compte.textContent = `${quartiers.length} quartier${quartiers.length > 1 ? 's' : ''} sur ${taille} : ${d.couts} pièce${d.couts > 1 ? 's' : ''}`;
        const vides = Math.max(0, taille - quartiers.length);
        cartes.replaceChildren(
          ...quartiers.map(([type, cout], i) => h('button', { class: 'ci-carte', type: 'button', 'data-type': type, 'aria-label': `Quartier ${nomType(type).toLowerCase()} de coût ${cout} : toucher pour le retirer`, onclick: () => retirer(i) }, piece(cout))),
          ...Array.from({ length: vides }, () => h('span', { class: 'ci-carte vide-ci', 'aria-hidden': 'true' })));
        types.replaceChildren(...TYPES_QUARTIERS.map((t) => h('button', { class: 'ci-type', type: 'button', 'data-type': t.id, 'aria-pressed': String(vue.type === t.id), onclick: () => { vue.type = t.id; peindre(); } },
          h('span', { class: 'ci-pastille', 'aria-hidden': 'true' }), h('span', {}, t.nom))));
        couleurs.textContent = d.couleurs ? signe(d.couleurs) : '0';
        couleurs.classList.toggle('acquis', d.couleurs > 0);
        sousComplete.textContent = complete ? 'La première vaut 4, les autres 2' : `Il faut ${taille} quartiers`;
        choixComplete.replaceChildren(...(complete
          ? [h('button', { type: 'button', 'aria-pressed': String(d.complete === 4), onclick: () => designer(true) }, '1re +4'), h('button', { type: 'button', 'aria-pressed': String(d.complete === 2), onclick: () => designer(false) }, '+2')]
          : [h('span', { class: 'ci-bonus num' }, '0')]));
        merveilles.actualiser();
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', citadelles.blocage(p) !== null);
      };
      peindre();

      const rang = (nomRang, sous, droite) => h('div', { class: 'ld-rang' }, h('span', { class: 'ld-libelle' }, h('span', {}, nomRang), typeof sous === 'string' ? h('span', { class: 'ld-sous' }, sous) : sous), droite);
      return h('div', { class: 'ecran-fixe jeu-citadelles' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'ld-corps ci-corps' },
          h('div', { class: 'ld-consigne' }, titre, compte),
          cartes,
          h('div', { class: 'ld-consigne' }, h('span', { class: 'ld-titre' }, 'Ajouter un quartier'), h('span', {}, 'Sa couleur, puis son coût')),
          types, couts,
          h('div', { class: 'ci-rangs' },
            rang('Cinq couleurs', 'Trouvé par l’app', couleurs),
            rang('Cité complète', sousComplete, choixComplete),
            rang('Bonus des merveilles', 'Ce que disent tes cartes violettes', merveilles))),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : la cité de chacun, carte par carte, et ses bonus, du premier au dernier.
export function detailCitadelles(partie) {
  const detail = { ...citadelles.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-citadelles detail-lc detail-ci' },
    duPremierAuDernier(partie).map((p) => {
      const d = citadelles.decompte(detail, p.id);
      const bonus = [d.couleurs ? `cinq couleurs ${signe(d.couleurs)}` : null, d.complete === 4 ? 'première cité complète +4' : d.complete === 2 ? 'cité complète +2' : null, d.merveilles ? `merveilles ${signe(d.merveilles)}` : null].filter(Boolean);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'ci-cite mini' }, citadelles.quartiers(detail, p.id).map(carte)),
        h('p', { class: 'pied num' }, `Quartiers : ${d.couts}${bonus.length ? ` · ${bonus.join(' · ')}` : ''}`));
    }),
    h('p', { class: 'aide petit' }, `Cité complète à ${citadelles.taille(detail)} quartiers. À égalité, la victoire est partagée.`));
}
