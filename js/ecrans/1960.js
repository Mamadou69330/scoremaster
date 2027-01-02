// 1960 : Kennedy contre Nixon : la carte électorale (étape 12, famille 7). On choisit un candidat (ou « À personne »)
// en haut, puis on touche ses États sur la carte en carreaux ; l'app additionne les grands électeurs et montre la
// course à 269. Règles pures : js/jeux/1960.js. Préfixe « kn- ».
import { app, jeuDe } from '../contexte.js';
import { h, pastilles, dire, ouvrirFeuille, action, pluriel } from '../ui.js';
import { kennedyNixon as jeu1960, ETATS, GRANDS_ELECTEURS, MAJORITE, CANDIDATS } from '../jeux/1960.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, enteteComptage, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const NOMS = { kennedy: 'Kennedy', nixon: 'Nixon' };
const A_QUI = { kennedy: 'à Kennedy', nixon: 'à Nixon', personne: 'à personne' };
const sort = (a) => (a ? A_QUI[a] : 'à donner');
const place = (e) => ({ 'grid-column': String(e.col + 1), 'grid-row': String(e.rang + 1) });
const carreau = (e) => [h('span', { class: 'kn-code' }, e.code), h('span', { class: 'kn-ge num' }, String(e.ge))];

// La course : Kennedy part de la gauche, Nixon de la droite, le repère du milieu est la majorité.
function course() {
  const parts = Object.fromEntries(CANDIDATS.map((a) => [a, h('span', { class: `kn-part ${a}` })]));
  const texte = h('span', { class: 'kn-majorite' });
  const etats = Object.fromEntries(CANDIDATS.map((a) => [a, h('span', { class: `kn-etats ${a}` })]));
  const bloc = h('div', { class: 'kn-course' },
    h('div', { class: 'kn-rail', 'aria-hidden': 'true' }, parts.kennedy, parts.nixon, h('span', { class: 'kn-repere' })),
    h('div', { class: 'kn-legende' }, etats.kennedy, texte, etats.nixon));
  return {
    bloc,
    peindre(voix) {
      for (const a of CANDIDATS) {
        parts[a].style.width = `${(voix[a].ge * 100) / GRANDS_ELECTEURS}%`;
        etats[a].textContent = pluriel(voix[a].etats, 'État');
      }
      const elu = CANDIDATS.find((a) => voix[a].ge >= MAJORITE);
      texte.textContent = elu ? `${NOMS[elu]} a la majorité` : `${MAJORITE} pour gagner`;
      bloc.dataset.elu = elu ?? '';
    },
  };
}

export function pageComptage1960(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const memoire = memoireDesCoups();
  let detail = { ...jeu1960.depart(), ...copie(depart.detail) };
  let crayon = 'kennedy';
  let dernier = '';
  let peindre = () => {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  async function changer(suite, texte) {
    memoire.noter(detail);
    detail = suite;
    dernier = texte;
    peindre();
    await enregistrer();
  }

  function toucher(e) {
    const suite = jeu1960.attribuer(detail, e.code, crayon);
    changer(suite, `${e.nom} (${e.ge}) ${sort(jeu1960.de(suite, e.code))}`);
  }

  function donnerLeReste() {
    const n = jeu1960.voix(detail).reste.etats;
    const suite = jeu1960.resteA(detail, crayon);
    if (!suite) { dire('Tous les États sont déjà donnés.'); return; }
    changer(suite, `${pluriel(n, 'État')} de plus ${A_QUI[crayon]}`);
  }

  async function annuler() {
    const avant = memoire.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    dernier = 'Dernier coup annulé';
    peindre();
    await enregistrer();
  }

  function echanger() {
    const suite = jeu1960.echanger(detail, partie());
    const c = jeu1960.camps({ ...partie(), detail: suite });
    changer(suite, 'Candidats échangés');
    dire(`${nom(c.kennedy)} joue maintenant Kennedy, ${nom(c.nixon)} joue Nixon.`);
  }

  const finir = () => conclure({ idPartie, detail, resultat: jeu1960.resultat(partie()), correction });

  // Égalité parfaite : l'app ne connaît pas les cubes de soutien, elle demande.
  function trancher() {
    const c = jeu1960.camps(partie());
    const choix = (soutien, icone, libelle, precision) => action(icone, libelle, { precision, onclick: () => {
      feuille.fermer();
      const { soutien: _, ...reste } = detail;
      detail = soutien ? { ...reste, soutien } : reste;
      finir();
    } });
    const feuille = ouvrirFeuille({ titre: 'Égalité : qui a le plus de cubes de soutien ?', fermer: 'Annuler', contenu: [
      ...CANDIDATS.map((a) => choix(a, 'couronne', NOMS[a], `${nom(c[a])} gagne`)),
      choix(null, 'drapeau', 'Autant l’un que l’autre', 'La victoire se partage'),
    ] });
  }

  function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const manque = jeu1960.blocage(partie());
    if (manque) { dire(manque); return; }
    if (jeu1960.aTrancher(detail)) trancher(); else finir();
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const cartes = Object.fromEntries(['kennedy', 'nixon', 'personne'].map((a) => {
        const qui = h('span', { class: 'kn-qui' });
        const ge = h('span', { class: 'kn-total num' });
        const etats = a === 'personne' ? h('span', { class: 'kn-etats personne' }) : null;
        const bouton = h('button', { class: `kn-camp ${a}`, type: 'button', onclick: () => { crayon = a; peindre(); } },
          h('span', { class: 'kn-nom' }, NOMS[a] ?? 'Personne'), ge, etats ?? qui);
        return [a, { bouton, qui, ge, etats }];
      }));
      const laCourse = course();
      const resteGe = h('span', { class: 'kn-reste-ge num' });
      const resteEtats = h('span', { class: 'kn-reste-etats' });
      const etats = new Map(ETATS.map((e) => [e.code, h('button', { class: 'kn-etat', type: 'button', style: place(e), 'data-etat': e.code, onclick: () => toucher(e) }, carreau(e))]));
      const carte = h('div', { class: 'kn-carte', role: 'group', 'aria-label': 'Carte des États' }, h('div', { class: 'kn-reste' }, resteGe, resteEtats), [...etats.values()]);
      const dit = h('span', { class: 'kn-dit', 'aria-live': 'polite' });
      const resteB = h('button', { class: 'kn-tout', type: 'button', onclick: donnerLeReste });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer }, correction ? 'Enregistrer la correction' : 'Terminer la partie');

      peindre = () => {
        const p = partie();
        const c = jeu1960.camps(p);
        const voix = jeu1960.voix(detail);
        for (const a of ['kennedy', 'nixon', 'personne']) {
          const { bouton, qui, ge, etats: nb } = cartes[a];
          if (a !== 'personne') qui.replaceChildren(pastilles(depart.participants.find((q) => q.id === c[a]), 20), h('span', { class: 'ell' }, nom(c[a])));
          ge.textContent = String(voix[a].ge);
          if (nb) nb.textContent = pluriel(voix[a].etats, 'État');
          bouton.setAttribute('aria-pressed', String(a === crayon));
          bouton.setAttribute('aria-label', `${NOMS[a] ? `${NOMS[a]} (${nom(c[a])})` : 'À personne'} : ${pluriel(voix[a].ge, 'grand électeur', 'grands électeurs')}, ${pluriel(voix[a].etats, 'État')}`);
        }
        laCourse.peindre(voix);
        for (const e of ETATS) {
          const a = jeu1960.de(detail, e.code);
          const bouton = etats.get(e.code);
          bouton.dataset.a = a ?? '';
          bouton.setAttribute('aria-label', `${e.nom}, ${pluriel(e.ge, 'grand électeur', 'grands électeurs')}, ${sort(a)}`);
        }
        resteGe.textContent = String(voix.reste.ge);
        resteEtats.textContent = voix.reste.etats ? `à donner, ${pluriel(voix.reste.etats, 'État')}` : 'tout est donné';
        dit.textContent = dernier || (voix.reste.etats === 50 ? 'Choisis un candidat, touche ses États.' : '');
        resteB.textContent = `Le reste ${A_QUI[crayon]}`;
        resteB.disabled = !voix.reste.etats;
        annulerB.classList.toggle('en-attente', memoire.vide);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-1960' },
        enteteComptage(jeu, idPartie, correction, { actions: [{ icone: 'rejouer', libelle: 'Échanger les candidats', precision: 'Les États restent à leur candidat', agir: echanger }] }),
        h('div', { class: 'kn-camps', role: 'group', 'aria-label': 'À qui va l’État touché' }, Object.values(cartes).map((x) => x.bouton)),
        h('main', { class: 'kn-corps' }, laCourse.bloc, carte, h('div', { class: 'kn-pied' }, dit, resteB)),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Phrase de l'issue : qui gagne, et à quoi.
export function issue1960(partie, nom) {
  const c = jeu1960.camps(partie);
  const voix = jeu1960.voix(partie.detail);
  const { gagnants, raison } = jeu1960.issue(partie);
  if (gagnants.length > 1) return `Victoire partagée : ${voix.kennedy.ge} grands électeurs et ${pluriel(voix.kennedy.etats, 'État')} chacun.`;
  const [a] = gagnants;
  const b = a === 'kennedy' ? 'nixon' : 'kennedy';
  const qui = `${nom(c[a])} (${NOMS[a]}) gagne`;
  if (raison === 'electeurs') return `${qui} : ${voix[a].ge} grands électeurs contre ${voix[b].ge}.`;
  if (raison === 'etats') return `${qui} à ${voix[a].ge} partout : ${pluriel(voix[a].etats, 'État')} contre ${voix[b].etats}.`;
  return `${qui} à ${voix[a].ge} partout : plus de cubes de soutien.`;
}

// Détail d'une partie passée : les deux candidats, l'issue, la course et la carte telle qu'elle a fini.
export function detail1960(partie) {
  const nom = (id) => app.depot.nomParticipant(partie.participants.find((p) => p.id === id));
  const voix = jeu1960.voix(partie.detail);
  const laCourse = course();
  laCourse.peindre(voix);
  const sans = ETATS.filter((e) => jeu1960.de(partie.detail, e.code) === 'personne').map((e) => `${e.nom} (${e.ge})`);
  return h('div', { class: 'jeu-1960 detail-lc detail-kn' },
    duPremierAuDernier(partie).map((p) => {
      const a = jeu1960.campDe(partie, p.id) ?? 'kennedy';
      return h('div', { class: `lc-fiche${partie.resultat?.vainqueurs?.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, voix[a].ge), h('p', { class: 'pied' }, `${NOMS[a]}, ${pluriel(voix[a].etats, 'État')}`));
    }),
    h('p', { class: 'ts-issue' }, issue1960(partie, nom)),
    laCourse.bloc,
    h('div', { class: 'kn-carte', role: 'img', 'aria-label': 'Carte des États à la fin de la partie' },
      ETATS.map((e) => h('span', { class: 'kn-etat', style: place(e), 'data-etat': e.code, 'data-a': jeu1960.de(partie.detail, e.code) ?? '' }, carreau(e)))),
    sans.length ? h('p', { class: 'aide petit' }, `À personne : ${sans.join(', ')}.`) : null);
}
