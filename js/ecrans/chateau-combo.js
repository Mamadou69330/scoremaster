// Château Combo - écran de comptage (maquette « A · Onglets », ambiance « Parchemin ») et détail d'une partie.
// Chaque case est une carte ; les points saisis s'y affichent dans un sceau de cire rouge (retouche demandée par Yanis).
// La logique de score est dans js/jeux/chateau-combo.js ; cet écran ne fait qu'afficher et saisir.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastilles, dire, nomAffiche } from '../ui.js';
import { appuyer, valeur, versSaisie } from '../socle/pave.js';
import { classer, rangEcrit } from '../socle/classement.js';
import { chateauCombo } from '../jeux/chateau-combo.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, paveNumerique, clavierDeSaisie, ouvrirMenuJeu } from './commun-jeu.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

const CLES = 9; // dixième case d'un joueur : ses clés restantes
const nombre = (x) => typeof x === 'number';

// Ornement : six blasons aux couleurs du jeu, sous le titre.
// Sceau de cire : les points d'une carte, gravés dans la police du jeu. Sans valeur : l'empreinte vide du sceau.
const sceau = (texte, classe = '') => (texte === '-' || texte === null
  ? h('span', { class: `sceau empreinte ${classe}`.trim(), 'aria-hidden': 'true' })
  : h('span', { class: `sceau num ${classe}`.trim() }, h('span', {}, String(texte))));

const blasons = () => h('div', { class: 'blasons', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6].map((i) => h('span', { class: `blason-${i}` })));

export function pageComptageChateau(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...chateauCombo.depart(), ...JSON.parse(JSON.stringify(depart.detail ?? {})) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));

  const lire = (id, i) => (i === CLES ? (nombre(detail.cles[id]) ? detail.cles[id] : null) : chateauCombo.cases(detail, id)[i]);
  const premiereVide = (id) => { for (let i = 0; i <= CLES; i += 1) if (lire(id, i) === null) return i; return null; };
  const debut = ids.find((id) => premiereVide(id) !== null) ?? ids[0];

  let mode = 'grilles'; // ou « or » : départage des premiers à égalité
  let choix = { id: debut, i: premiereVide(debut) ?? 0 };
  let saisie = versSaisie(lire(choix.id, choix.i));
  let frais = true; // le premier chiffre tapé remplace la valeur affichée
  let peindre = () => {};
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const courante = () => (mode === 'or' ? (nombre(detail.or[choix.id]) ? detail.or[choix.id] : null) : lire(choix.id, choix.i));

  function choisir(id, i = choix.i) {
    choix = { id, i };
    saisie = versSaisie(courante());
    frais = true;
    peindre();
  }

  async function taper(touche) {
    if (mode === 'or' && touche === '-') return; // l'or restant n'est jamais négatif
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    const v = valeur(saisie);
    if (mode === 'or') { if (v === null) delete detail.or[choix.id]; else detail.or[choix.id] = v; }
    else if (choix.i === CLES) { if (v === null) delete detail.cles[choix.id]; else detail.cles[choix.id] = Math.abs(v); }
    else { detail.grilles[choix.id] = chateauCombo.cases(detail, choix.id); detail.grilles[choix.id][choix.i] = v; }
    peindre();
    await enregistrer();
  }

  function suivant() {
    if (mode === 'or') { const egaux = chateauCombo.aDepartager(partie()); choisir(egaux[(egaux.indexOf(choix.id) + 1) % egaux.length]); return; }
    if (choix.i < CLES) choisir(choix.id, choix.i + 1);
    else { const autre = ids[(ids.indexOf(choix.id) + 1) % ids.length]; choisir(autre, premiereVide(autre) ?? 0); }
  }

  function ouvrirGrilles(id = choix.id) { mode = 'grilles'; choisir(id, premiereVide(id) ?? 0); }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const manque = chateauCombo.manquants(partie());
    if (manque) {
      dire(manque > 1 ? `Encore ${manque} saisies avant de terminer.` : 'Encore une saisie avant de terminer.');
      const incomplet = ids.find((id) => premiereVide(id) !== null);
      mode = 'grilles'; choisir(incomplet, premiereVide(incomplet));
      return;
    }
    const sansOr = chateauCombo.orManquant(partie());
    if (sansOr.length) {
      if (mode === 'or') dire(sansOr.length > 1 ? `Encore ${sansOr.length} joueurs sans or saisi.` : `Il manque l’or de ${nom(sansOr[0])}.`);
      mode = 'or'; choisir(sansOr[0]);
      return;
    }
    const resultat = chateauCombo.resultat(partie());
    if (correction) {
      await depot.corrigerPartie(idPartie, detail, resultat);
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else {
      await depot.enregistrerSaisie(idPartie, detail);
      await depot.terminerPartie(idPartie, resultat);
      nav.remplacer(pageFin(idPartie, { fete: true }));
    }
  }

  const clavier = clavierDeSaisie(taper, suivant);
  const affiche = (actif, v) => (actif && !frais ? (saisie === '' ? '-' : saisie) : v === null ? '-' : String(v));

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const corps = h('main', { class: 'corps-cc' });
      const secondaire = h('button', { class: 'bouton-contour grand', type: 'button' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = chateauCombo.totaux(p);
        if (mode === 'or') {
          const egaux = chateauCombo.aDepartager(p);
          if (!egaux.length) { mode = 'grilles'; choix = { id: ids[0], i: 0 }; saisie = versSaisie(courante()); frais = true; peindre(); return; }
          if (!egaux.includes(choix.id)) { choix = { id: egaux[0], i: 0 }; saisie = versSaisie(courante()); frais = true; }
          corps.replaceChildren(
            h('div', { class: 'tete-or' },
              h('h2', { class: 'titre-jeu' }, `Égalité à ${totaux[egaux[0]]} points`),
              h('p', {}, 'Celui qui a le plus d’or restant l’emporte. Saisis l’or de chacun ; si l’égalité persiste, la victoire est partagée.')),
            h('div', { class: 'scores scores-or' }, egaux.map((id) => {
              const actif = id === choix.id;
              const v = nombre(detail.or[id]) ? detail.or[id] : null;
              return h('button', { class: `score-ligne${actif ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif), onclick: () => choisir(id) },
                pastilles(depart.participants.find((x) => x.id === id), 40),
                h('span', { class: 'nom' }, h('span', { class: 'ell' }, nom(id)), h('small', {}, 'Or restant')),
                h('span', { class: `valeur num${v === null && !(actif && saisie) ? ' vide' : ''}` }, affiche(actif, v)));
            })));
          secondaire.textContent = 'Grilles';
          secondaire.onclick = () => ouvrirGrilles(ids[0]);
          principal.textContent = correction ? 'Enregistrer la correction' : 'Départager';
          principal.classList.toggle('en-attente', chateauCombo.orManquant(p).length > 0);
          return;
        }
        const { rangs } = classer(depart.participants, totaux, 'haut');
        corps.replaceChildren(
          h('div', { class: 'onglets-cc' }, depart.participants.map((x) => {
            const on = x.id === choix.id;
            // À cinq joueurs, l'onglet est trop étroit pour le rang et le nom : il garde le nom, le rang passe dans son libellé.
            const rang = rangEcrit(rangs[x.id]);
            const nomJoueur = depot.nomParticipant(x);
            return h('button', { class: 'onglet-cc', type: 'button', 'aria-pressed': String(on), 'aria-label': `${nomJoueur}, ${rang}, ${totaux[x.id]} points`, onclick: () => choisir(x.id, premiereVide(x.id) ?? 0) },
              h('span', { class: 'haut' }, pastilles(x, 24), h('span', { class: 'num' }, String(totaux[x.id]))),
              h('span', { class: 'ell bas' }, depart.participants.length >= 5 ? nomJoueur : `${rang} · ${nomJoueur}`));
          })),
          h('div', { class: 'plateau-cc' },
            h('div', { class: 'grille-cc' }, chateauCombo.cases(detail, choix.id).map((v, i) => {
              const actif = i === choix.i;
              const texte = affiche(actif, v);
              return h('button', { class: `case-cc${texte === '-' ? ' sans-valeur' : ''}`, type: 'button', 'aria-pressed': String(actif), 'aria-label': `Carte ${i + 1} de ${nom(choix.id)}`, onclick: () => choisir(choix.id, i) },
                sceau(texte, actif && !frais ? 'frappe' : ''));
            })),
            h('div', { class: 'cote-cc' },
              h('div', { class: 'total-cc' },
                h('small', {}, 'Total'),
                sceau(totaux[choix.id], 'sceau-total'),
                h('span', { class: 'ell nom' }, nom(choix.id))),
              (() => {
                const actif = choix.i === CLES;
                const v = lire(choix.id, CLES);
                return h('button', { class: 'cles-cc', type: 'button', 'aria-pressed': String(actif), onclick: () => choisir(choix.id, CLES) },
                  icone('cle', 22, 2),
                  h('span', { class: 'texte' }, h('span', {}, 'Clés restantes'), h('small', {}, 'avec celles posées sur des cartes')),
                  h('span', { class: `num valeur${affiche(actif, v) === '-' ? ' sans-valeur' : ''}` }, affiche(actif, v)));
              })())));
        secondaire.textContent = 'Suivant';
        secondaire.onclick = suivant;
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', chateauCombo.manquants(p) > 0);
        corps.querySelector('.grille-cc [aria-pressed="true"], .cles-cc[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-chateau' },
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        blasons(),
        corps,
        h('div', { class: 'double-filet', 'aria-hidden': 'true' }),
        paveNumerique(taper),
        h('footer', { class: 'barre-action' }, secondaire, principal));
    },
  };
}

// Détail d'une partie passée : la grille de chaque joueur, en lecture seule, du premier au dernier.
export function detailChateau(partie) {
  const depot = app.depot;
  const detail = { ...chateauCombo.depart(), ...(partie.detail ?? {}) };
  const totaux = chateauCombo.totaux({ ...partie, detail });
  const rangs = partie.resultat?.rangs ?? {};
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const departages = partie.resultat ? chateauCombo.aDepartager({ ...partie, detail }) : [];
  const ordre = [...partie.participants].sort((a, b) => (rangs[a.id] ?? 0) - (rangs[b.id] ?? 0) || totaux[b.id] - totaux[a.id]);
  return h('div', { class: 'jeu-chateau detail-cc' },
    h('div', { class: 'grilles-cc' }, ordre.map((p) => {
      const gagne = gagnants.includes(p.id);
      const cles = nombre(detail.cles[p.id]) ? detail.cles[p.id] : '-';
      return h('div', { class: `mini-cc${gagne ? ' gagne' : ''}` },
        h('div', { class: 'tete' }, pastilles(p, 22), h('span', { class: 'ell nom' }, depot.nomParticipant(p)),
          rangs[p.id] ? h('span', { class: 'rang' }, rangEcrit(rangs[p.id])) : null,
          h('span', { class: 'num total' }, String(totaux[p.id]))),
        h('div', { class: 'cases' }, chateauCombo.cases(detail, p.id).map((v) => h('span', { class: 'carte-mini' }, sceau(v)))),
        h('p', { class: 'pied' }, icone('cle', 16, 2), h('span', { class: 'num' }, `Clés restantes : ${cles}`)),
        departages.includes(p.id) && nombre(detail.or[p.id]) ? h('p', { class: 'pied' }, `Or restant : ${detail.or[p.id]}`) : null);
    })),
    h('p', { class: 'aide petit' }, departages.length
      ? 'Égalité en tête, départagée par l’or restant. Total d’un joueur : les points de ses neuf cartes, plus 1 point par clé restante.'
      : 'Total d’un joueur : les points de ses neuf cartes, plus 1 point par clé restante.'));
}
