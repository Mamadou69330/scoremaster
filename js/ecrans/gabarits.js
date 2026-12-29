// Écrans des compteurs génériques (étape 6), choisis par Yanis sur maquettes :
// manches cumulées (feuille de score), piste de score (pavé d'ajout, puis décompte final en tableau),
// course à un seuil (boutons + et −), feuille à catégories (tableau), score commun (grand score et barème).
// La logique de score est dans js/gabarits/ ; ces écrans ne font qu'afficher et saisir.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastilles, dire, nomAffiche, ouvrirFeuille, confirmer } from '../ui.js';
import { appuyer, valeur, versSaisie } from '../socle/pave.js';
import { rangEcrit } from '../socle/classement.js';
import { saisi } from '../gabarits/regle.js';
import { manches } from '../gabarits/manches.js';
import { piste } from '../gabarits/piste.js';
import { seuil } from '../gabarits/seuil.js';
import { categories } from '../gabarits/categories.js';
import { pointsLigne, indiceCalcul } from '../gabarits/recette.js';
import { commun } from '../gabarits/commun.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, paveNumerique, clavierDeSaisie, ouvrirMenuJeu } from './commun-jeu.js';
import { classementEnLignes } from './lignes.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

const moins = (texte) => String(texte).replace('-', '−').replace('.', ',');
const ptsEcrits = (pts) => `${moins(pts)} pt${Math.abs(pts) > 1 ? 's' : ''}`;
const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const SENS_COURT = { bas: 'le plus bas gagne', haut: 'le plus haut gagne', commun: 'tous ensemble' };
const PIONS_MAX = 20; // au-delà, une jauge remplace les pions

// --- Ce que partagent les cinq écrans ---

// Données d'une page de comptage : la partie, une copie de travail de son détail, l'enregistrement, la fin.
function atelier(idPartie, module, correction) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const detail = JSON.parse(JSON.stringify(depart.detail ?? module.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  return {
    depot, depart, detail, partie,
    jeu: jeuDe(depart.jeu),
    ids: depart.participants.map((p) => p.id),
    nom: (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id)),
    enregistrer: () => (correction ? null : depot.enregistrerSaisie(idPartie, detail)),
    // Termine la partie (ou enregistre la correction) ; « garde » est le détail à conserver.
    async conclure(garde = detail) {
      preparerFete(jeuDe(depart.jeu)); // ce toucher autorise le son de la fête et charge celui de ce jeu
      const finale = { ...partie(), detail: garde };
      const manque = module.blocage(finale);
      if (manque) { dire(manque); return; }
      const resultat = module.resultat(finale);
      if (correction) {
        await depot.corrigerPartie(idPartie, garde, resultat);
        dire('Correction enregistrée : le classement et les statistiques sont à jour.');
        nav.fermer();
      } else {
        await depot.enregistrerSaisie(idPartie, garde);
        await depot.terminerPartie(idPartie, resultat);
        nav.remplacer(pageFin(idPartie, { fete: true }));
      }
    },
  };
}

function entete(a, idPartie, correction, menu = {}) {
  const titre = nomAffiche(a.jeu.nom);
  return enteteJeu(correction
    ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre }
    : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre, menu: () => ouvrirMenuJeu(idPartie, menu) });
}

const sousTitre = (gauche, droite) => h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, gauche), droite);

const teteJoueurs = (participants, gagnants = []) => h('div', { class: 'g-rang g-tete' }, h('span', {}),
  participants.map((p) => h('span', { class: `g-joueur${gagnants.includes(p.id) ? ' gagne' : ''}` }, pastilles(p, 28), h('span', { class: 'ell' }, app.depot.nomParticipant(p)))));

const classeTable = (n, large) => `g-table${large ? ' g-large' : ''}${n > 4 ? ' serre' : ''}`;
const colonnes = (n) => ({ '--colonnes': String(n) });

// Tableau de saisie : une colonne par participant, une ligne par « rang » (manche ou catégorie).
// rangs() rend [{ libelle, courant?, fige?: (id) => nombre, lire?: (id) => nombre|undefined, ecrire?: (id, nombre|null) }].
function tableDeSaisie({ a, rangs, boucle, depart, apres }) {
  const corps = h('div', { class: 'g-rangs' });
  let choix = depart;
  let saisie = '';
  let frais = true; // le premier chiffre tapé remplace le nombre affiché
  const editables = () => rangs().map((r, i) => (r.ecrire ? i : -1)).filter((i) => i >= 0);

  function choisir(r, id) {
    choix = { r, id };
    saisie = versSaisie(rangs()[r]?.lire?.(id));
    frais = true;
    apres();
  }

  async function taper(touche) {
    const rang = rangs()[choix.r];
    if (!rang?.ecrire) return;
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    rang.ecrire(choix.id, valeur(saisie));
    apres();
    await a.enregistrer();
  }

  function suivant() {
    const i = a.ids.indexOf(choix.id);
    if (i + 1 < a.ids.length) return choisir(choix.r, a.ids[i + 1]);
    if (boucle === 'rang') return choisir(choix.r, a.ids[0]);
    const lignes = editables();
    return choisir(lignes[(lignes.indexOf(choix.r) + 1) % lignes.length], a.ids[0]);
  }

  function peindre() {
    corps.replaceChildren(...rangs().map((rang, r) => h('div', { class: `g-rang${rang.courant ? ' g-courant' : ''}` },
      h('span', { class: 'g-libelle' }, rang.libelle),
      a.ids.map((id) => {
        if (rang.fige) return h('span', { class: 'g-case g-fige num' }, moins(rang.fige(id)));
        const actif = r === choix.r && id === choix.id;
        const v = rang.lire(id);
        const texte = actif && !frais ? (saisie === '' ? '-' : saisie) : saisi(v) ? String(v) : '';
        const pts = texte !== '' && rang.sous ? rang.sous(id) : undefined;
        return h('button', { class: `g-case num${texte === '' ? ' g-vide' : ''}`, type: 'button', 'aria-pressed': String(actif), 'aria-label': `${rang.libelle}, ${a.nom(id)}`, onclick: () => choisir(r, id) },
          moins(texte), saisi(pts) ? h('small', { class: 'g-pts' }, ptsEcrits(pts)) : null);
      }))));
    corps.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  return { corps, peindre, taper, suivant, choisir };
}

// Ligne des totaux : le total de chacun, une précision dessous (« sur 66 », « en tête »), les meilleurs en couleur.
const ligneTotaux = (ids, totaux, { devant = [], precision = null } = {}) => h('div', { class: 'g-rang g-totaux' },
  h('span', { class: 'g-libelle' }, 'Total'),
  ids.map((id) => h('span', { class: `g-total num${devant.includes(id) ? ' devant' : ''}` }, moins(totaux[id]), precision ? h('small', {}, precision(id)) : null)));

// Tableau en lecture seule, pour le détail d'une partie passée.
function tableLue(partie, rangs, totaux) {
  const ids = partie.participants.map((p) => p.id);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const places = partie.resultat?.rangs ?? {};
  const large = rangs.some((r) => r.libelle.length > 3);
  return h('div', { class: `${classeTable(ids.length, large)} g-detail`, style: colonnes(ids.length) },
    teteJoueurs(partie.participants, gagnants),
    h('div', { class: 'g-rangs' }, rangs.map((r) => h('div', { class: 'g-rang' }, h('span', { class: 'g-libelle' }, r.libelle),
      ids.map((id) => {
        const v = r.lire(id);
        const pts = saisi(v) && r.sous ? r.sous(id) : undefined;
        return h('span', { class: `g-case num${saisi(v) ? '' : ' g-vide'}` }, saisi(v) ? moins(v) : '', saisi(pts) ? h('small', { class: 'g-pts' }, ptsEcrits(pts)) : null);
      })))),
    ligneTotaux(ids, totaux, { devant: gagnants }),
    Object.keys(places).length ? h('div', { class: 'g-rang g-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(places[id])))) : null);
}

// Changer le seuil ou le nombre de manches d'une partie en cours (« modifier ») : un nombre saisi au pavé.
const REGLAGES = {
  seuil: { titre: 'Changer le seuil', aide: 'Le nouveau seuil vaut pour cette partie seulement.', unite: 'points', bouton: 'Enregistrer le seuil', refus: (min) => `Saisis un seuil d’au moins ${min} point${min > 1 ? 's' : ''}.` },
  nbManches: { titre: 'Changer le nombre de manches', aide: 'Le nouveau nombre vaut pour cette partie seulement.', unite: 'manches', bouton: 'Enregistrer', refus: (min) => (min > 1 ? `${min} manches sont déjà jouées : saisis ${min} au moins.` : 'Saisis au moins 1 manche.') },
};

function modifierRegle(a, apres, champ = 'seuil', min = 1) {
  const textes = REGLAGES[champ];
  let saisie = versSaisie(a.detail.regle?.[champ]);
  let frais = true;
  const nombre = h('span', { class: 'g-seuil-saisi num' }, saisie || '-');
  const taper = (touche) => {
    if (touche === '-') return;
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    nombre.textContent = saisie || '-';
  };
  const feuille = ouvrirFeuille({
    titre: textes.titre, fermer: 'Annuler',
    contenu: [
      h('p', { class: 'aide' }, textes.aide),
      h('div', { class: 'g-seuil-champ' }, nombre, h('span', {}, textes.unite)),
      paveNumerique(taper),
      h('button', { class: 'bouton-plein large', type: 'button', onclick: async () => {
        const v = valeur(saisie);
        if (!v || v < min) { dire(textes.refus(min)); return; }
        a.detail.regle = { ...a.detail.regle, [champ]: v };
        feuille.fermer();
        apres();
        await a.enregistrer();
      } }, textes.bouton),
    ],
  });
}

const boutonRegle = (texte, libelle, ouvrir) => h('button', { class: 'g-modifiable', type: 'button', 'aria-label': `${texte} : ${libelle}`, onclick: ouvrir }, texte, h('small', {}, 'modifier'));
const boutonSeuil = (texte, a, apres) => boutonRegle(texte, 'changer le seuil', () => modifierRegle(a, apres));

// Bandeau « … atteint N points : la partie peut se terminer ».
function bandeauSeuil(a, ids, n) {
  const noms = ids.map((id) => a.nom(id));
  const qui = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]} atteignent` : `${noms[0]} atteint`;
  return h('p', { class: 'g-bandeau', role: 'status' }, icone('couronne', 22), h('span', {}, `${qui} ${n} points : la partie peut se terminer.`));
}

// Bouton « Terminer la partie » qui ouvre une fenêtre de confirmation tant que la règle ne dit pas que c'est fini.
function boutonTerminer(executer, correction) {
  const bouton = h('button', { class: 'bouton-plein grand', type: 'button' }, correction ? 'Enregistrer la correction' : 'Terminer la partie');
  let sur = true;
  bouton.addEventListener('click', async () => {
    if (sur) { executer(); return; }
    const oui = await confirmer({ titre: 'Terminer maintenant ?', texte: 'La règle ne dit pas encore que la partie est finie. Le classement se fera sur les scores actuels.', action: 'Terminer', danger: false });
    if (oui) executer();
  });
  // fini : la règle dit que la partie peut se terminer ; bloque : il manque de quoi la terminer (le toucher dit quoi).
  return { bouton, regler(fini, bloque) {
    sur = fini || bloque || correction;
    bouton.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
    bouton.classList.toggle('en-attente', !fini && !correction);
  } };
}

// --- Manches cumulées : feuille de score ---

export function pageManches(idPartie, { correction = false } = {}) {
  const a = atelier(idPartie, manches, correction);
  const { detail, ids } = a;
  if (!detail.manches?.length) detail.manches = [{ scores: {} }];
  const derniere = () => detail.manches.length - 1;
  const premiereVide = (m) => ids.find((id) => !saisi(detail.manches[m].scores[id])) ?? ids[0];
  const garde = () => ({ ...detail, manches: manches.jouees(a.partie()) });
  const libre = () => !saisi(detail.regle?.seuil) && !saisi(detail.regle?.nbManches);
  let peindre = () => {};

  const table = tableDeSaisie({
    a, boucle: 'rang', depart: { r: derniere(), id: premiereVide(derniere()) }, apres: () => peindre(),
    rangs: () => detail.manches.map((manche, m) => ({
      libelle: `M${m + 1}`, courant: m === derniere() && !correction,
      lire: (id) => manche.scores[id],
      ecrire: (id, v) => { if (v === null) delete manche.scores[id]; else manche.scores[id] = v; },
    })),
  });

  // Vrai si la manche en cours est vide alors que d'autres sont jouées : on peut terminer là.
  const entreDeux = () => manches.jouees(a.partie()).length === derniere() && derniere() > 0;

  async function valider() {
    if (correction) return a.conclure(garde());
    const p = a.partie();
    if (entreDeux()) {
      // Entre deux manches : on termine si rien ne fixe la fin, ou si la règle changée en cours de route dit que c'est fini.
      if (libre() || manches.finAtteinte(p)) return a.conclure(garde());
      dire(`Saisis d’abord les scores de la manche ${derniere() + 1}.`);
      return null;
    }
    const manque = manches.blocage(p);
    if (manque) { dire(manque); return null; }
    if (manches.finAtteinte(p)) return a.conclure(garde());
    detail.manches.push({ scores: {} });
    await a.enregistrer();
    return table.choisir(derniere(), ids[0]);
  }

  const clavier = clavierDeSaisie(table.taper, table.suivant);
  const fin = () => {
    const { seuil: s, nbManches: n, depasse } = detail.regle ?? {};
    return [saisi(s) ? (depasse ? `Fin après ${s}` : `Fin à ${s}`) : saisi(n) ? `${n} manches` : null, SENS_COURT[a.depart.sens]].filter(Boolean).join(' · ');
  };

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const titre = h('span', { class: 'titre-jeu' });
      const droite = h('span', {});
      const totaux = h('div', { class: 'g-pied' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = a.partie();
        table.peindre();
        const sommes = manches.totaux(p);
        const tete = manches.enTete(p);
        const s = detail.regle?.seuil;
        totaux.replaceChildren(ligneTotaux(ids, sommes, { devant: tete, precision: (id) => (tete.includes(id) ? 'en tête' : saisi(s) ? `sur ${s}` : '') }));
        // Le numéro s'écrit dans la police commune : le 1 de certaines polices de titre se lit comme un I.
        titre.replaceChildren(...(correction ? ['Correction'] : ['Manche ', h('span', { class: 'num' }, String(derniere() + 1))]));
        const n = detail.regle?.nbManches;
        droite.replaceChildren(correction ? fin()
          : saisi(s) ? boutonSeuil(fin(), a, peindre)
          : saisi(n) ? boutonRegle(fin(), 'changer le nombre de manches', () => modifierRegle(a, peindre, 'nbManches', manches.minManches(p)))
          : fin());
        const fini = manches.finAtteinte(p) || (entreDeux() && libre());
        principal.textContent = correction ? 'Enregistrer la correction' : fini ? 'Terminer la partie' : `Valider la manche ${derniere() + 1}`;
        principal.classList.toggle('en-attente', !fini && (manches.blocage(p) !== null || entreDeux()));
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-gabarit' },
        entete(a, idPartie, correction, { terminer: () => a.conclure(garde()) }),
        h('div', { class: 'sous-titre-jeu' }, titre, droite),
        h('main', { class: classeTable(ids.length, false), style: colonnes(ids.length) }, teteJoueurs(a.depart.participants), table.corps, totaux),
        paveNumerique(table.taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: table.suivant }, 'Suivant'),
          principal));
    },
  };
}

export function detailManches(partie) {
  const jouees = manches.jouees(partie);
  return tableLue(partie, jouees.map((m, i) => ({ libelle: `M${i + 1}`, lire: (id) => m.scores?.[id] })), manches.totaux(partie));
}

// --- Feuille à catégories : tableau ---
// Une ligne à recette (`calcul`) se saisit en quantité comptée sur la table : son indice suit le nom (« ×5 »),
// et chaque case montre dessous les points que l'app en tire (js/gabarits/recette.js), sauf une ligne facteur,
// qui ne rapporte rien seule.

const nomLigne = (l) => [l.nom, l.calcul ? `· ${indiceCalcul(l.calcul)}` : '', l.moins ? '(−)' : ''].filter(Boolean).join(' ');
const sousLigne = (l, partie) => (l.calcul && l.calcul.type !== 'facteur' ? (id) => pointsLigne(l, partie().detail.cases, id, partie().participants.map((p) => p.id), partie().detail.regle?.lignes) : undefined);

// Un jeu sur mesure peut reprendre cette feuille avec son module (`module` : ses lignes, son départage ; `module.sousTitre(detail)` et
// `module.titre(detail)` : l'aventure jouée à Welcome to the Moon, sous le titre et au-dessus du détail). Voir js/ecrans/partie.js.
export function pageCategories(idPartie, { correction = false, module = categories } = {}) {
  const a = atelier(idPartie, module, correction);
  const { detail, ids } = a;
  const lignes = detail.regle?.lignes ?? [];
  detail.cases ??= {};
  let peindre = () => {};

  const table = tableDeSaisie({
    a, boucle: 'table', depart: { r: 0, id: ids[0] }, apres: () => peindre(),
    rangs: () => lignes.map((l) => ({
      libelle: nomLigne(l),
      sous: sousLigne(l, () => a.partie()),
      lire: (id) => detail.cases[l.id]?.[id],
      ecrire: (id, v) => { detail.cases[l.id] ??= {}; if (v === null) delete detail.cases[l.id][id]; else detail.cases[l.id][id] = v; },
    })),
  });
  const clavier = clavierDeSaisie(table.taper, table.suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const totaux = h('div', { class: 'g-pied' });
      const terminer = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => a.conclure() }, correction ? 'Enregistrer la correction' : 'Terminer la partie');
      peindre = () => {
        const p = a.partie();
        table.peindre();
        const sommes = module.totaux(p);
        const bloque = module.blocage(p) !== null;
        const meilleur = bloque ? [] : module.resultat(p).vainqueurs;
        totaux.replaceChildren(ligneTotaux(ids, sommes, { devant: meilleur }));
        terminer.classList.toggle('en-attente', bloque);
      };
      peindre();
      return h('div', { class: 'ecran-fixe jeu-gabarit' },
        entete(a, idPartie, correction),
        sousTitre(correction ? 'Correction' : module.sousTitre?.(detail) ?? 'Décompte', SENS_COURT[a.depart.sens]),
        h('main', { class: classeTable(ids.length, true), style: colonnes(ids.length) }, teteJoueurs(a.depart.participants), table.corps, totaux),
        paveNumerique(table.taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: table.suivant }, 'Suivant'),
          terminer));
    },
  };
}

export function detailCategories(partie, module = categories) {
  const lignes = partie.detail.regle?.lignes ?? [];
  const table = tableLue(partie, lignes.map((l) => ({ libelle: nomLigne(l), sous: sousLigne(l, () => partie), lire: (id) => partie.detail.cases?.[l.id]?.[id] })), module.totaux(partie));
  const titre = module.titre?.(partie.detail);
  return titre ? [h('p', { class: 'g-titre-detail' }, titre), table] : table;
}

// --- Piste de score : pavé d'ajout, puis décompte final ---

export function pagePiste(idPartie, { correction = false } = {}) {
  const a = atelier(idPartie, piste, correction);
  const { detail, ids } = a;
  const lignes = detail.regle?.lignes ?? [];
  detail.ajouts ??= [];
  detail.final ??= {};
  // Une correction s'ouvre sur le décompte final quand le jeu en a un.
  let final = lignes.length > 0 && (correction || detail.phase === 'final');
  let choisi = ids[0];
  let saisie = '';
  let vu = false; // bandeau du seuil écarté par « Continuer »
  let peindre = () => {};
  let redessiner = () => {};

  const table = tableDeSaisie({
    a, boucle: 'table', depart: { r: 1, id: ids[0] }, apres: () => peindre(),
    rangs: () => [
      { libelle: 'Pendant la partie', fige: (id) => piste.courant(a.partie())[id] },
      ...lignes.map((l) => ({
        libelle: l.moins ? `${l.nom} (−)` : l.nom,
        lire: (id) => detail.final[l.id]?.[id],
        ecrire: (id, v) => { detail.final[l.id] ??= {}; if (v === null) delete detail.final[l.id][id]; else detail.final[l.id][id] = v; },
      })),
    ],
  });

  async function taper(touche) {
    if (final) return table.taper(touche);
    saisie = appuyer(saisie, touche);
    return peindre();
  }
  const suivant = () => (final ? table.suivant() : (choisi = ids[(ids.indexOf(choisi) + 1) % ids.length], peindre()));

  async function ajouter() {
    const n = valeur(saisie);
    if (!n) { dire('Tape d’abord un montant.'); return; }
    detail.ajouts.push({ p: choisi, n });
    saisie = '';
    vu = false;
    peindre();
    await a.enregistrer();
  }

  async function annuler() {
    const dernier = detail.ajouts.pop();
    if (!dernier) return;
    dire(`Ajout annulé : ${signe(dernier.n)} pour ${a.nom(dernier.p)}.`);
    peindre();
    await a.enregistrer();
  }

  async function changerPhase(versFinal) {
    final = versFinal;
    if (versFinal) detail.phase = 'final'; else delete detail.phase;
    redessiner();
    await a.enregistrer();
  }

  const clavier = clavierDeSaisie(taper, suivant);

  function ecranFinal() {
    const totaux = h('div', { class: 'g-pied' });
    peindre = () => {
      table.peindre();
      const p = a.partie();
      totaux.replaceChildren(ligneTotaux(ids, piste.totaux(p), { devant: piste.blocage(p) ? [] : piste.resultat(p).vainqueurs }));
    };
    peindre();
    return [
      h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, correction ? 'Correction' : 'Décompte final'),
        h('button', { class: 'g-modifiable', type: 'button', onclick: () => changerPhase(false) }, 'Points de la partie', h('small', {}, 'revenir'))),
      h('main', { class: classeTable(ids.length, true), style: colonnes(ids.length) }, teteJoueurs(a.depart.participants), table.corps, totaux),
      paveNumerique(taper),
      h('footer', { class: 'barre-action' },
        h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
        h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => a.conclure() }, correction ? 'Enregistrer la correction' : 'Terminer la partie')),
    ];
  }

  function ecranCours() {
    const cartes = h('div', { class: 'g-cartes' });
    const derniers = h('div', { class: 'g-derniers' });
    const annonce = h('div', {});
    const droite = h('span', {});
    const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: ajouter });
    const second = h('button', { class: 'bouton-contour grand', type: 'button' });
    const cible = () => detail.regle?.seuil;

    peindre = () => {
      const p = a.partie();
      const courant = piste.courant(p);
      const n = valeur(saisie);
      const arrives = piste.auSeuil(p);
      cartes.replaceChildren(...a.depart.participants.map((x) => {
        const actif = x.id === choisi;
        const dernier = piste.dernier(p, x.id);
        return h('button', { class: `g-carte${actif ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif), onclick: () => { choisi = x.id; peindre(); } },
          pastilles(x, 40),
          h('span', { class: 'g-qui' }, h('span', { class: 'ell nom' }, a.nom(x.id)),
            saisi(cible()) ? jauge(courant[x.id], cible()) : h('small', {}, dernier === null ? 'aucun ajout' : `dernier ajout : ${signe(dernier)}`)),
          actif && n ? h('span', { class: 'g-bulle num' }, signe(n)) : null,
          h('span', { class: `g-score num${arrives.includes(x.id) ? ' devant' : ''}` }, moins(courant[x.id])));
      }));
      const recents = detail.ajouts.slice(-4).reverse();
      derniers.replaceChildren(
        h('div', { class: 'g-derniers-tete' }, h('span', {}, 'Derniers ajouts'),
          recents.length ? h('button', { class: 'g-annuler', type: 'button', onclick: annuler }, 'Annuler le dernier') : null),
        h('div', { class: 'g-puces' }, recents.length
          ? recents.map((x) => h('span', { class: 'g-puce' }, pastilles(a.depart.participants.find((y) => y.id === x.p), 20), h('span', { class: 'ell' }, a.nom(x.p)), h('b', { class: 'num' }, signe(x.n))))
          : h('span', { class: 'g-rien' }, 'Touche un joueur, tape le montant, puis ajoute.')));
      annonce.replaceChildren(arrives.length && !vu && !correction ? bandeauSeuil(a, arrives, cible()) : '');
      droite.replaceChildren(saisi(cible()) ? (correction ? `Premier à ${cible()}` : boutonSeuil(`Premier à ${cible()}`, a, peindre)) : lignes.length ? 'Décompte final à la fin' : SENS_COURT[a.depart.sens]);
      principal.textContent = n ? `${n < 0 ? 'Retirer' : 'Ajouter'} ${Math.abs(n)} à ${a.nom(choisi)}` : `Ajouter à ${a.nom(choisi)}`;
      principal.classList.toggle('en-attente', !n);
      second.textContent = lignes.length ? 'Décompte final' : correction ? 'Enregistrer' : 'Terminer';
      second.onclick = () => (lignes.length ? changerPhase(true) : a.conclure());
      cartes.querySelector('.actif')?.scrollIntoView({ block: 'nearest' });
    };
    peindre();
    return [
      h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, correction ? 'Correction' : 'En cours de partie'), droite),
      h('main', { class: 'g-corps' }, cartes, derniers),
      annonce,
      paveNumerique(taper),
      h('footer', { class: 'barre-action' }, second, principal),
    ];
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const racine = h('div', { class: 'ecran-fixe jeu-gabarit' });
      redessiner = () => racine.replaceChildren(entete(a, idPartie, correction), ...(final ? ecranFinal() : ecranCours()));
      redessiner();
      return racine;
    },
  };
}

export function detailPiste(partie) {
  const lignes = partie.detail.regle?.lignes ?? [];
  const courant = piste.courant(partie);
  const n = (partie.detail.ajouts ?? []).length;
  return [
    tableLue(partie, [
      { libelle: 'Pendant la partie', lire: (id) => courant[id] },
      ...lignes.map((l) => ({ libelle: l.moins ? `${l.nom} (−)` : l.nom, lire: (id) => partie.detail.final?.[l.id]?.[id] })),
    ], piste.totaux(partie)),
    h('p', { class: 'aide petit centre' }, n > 1 ? `${n} ajouts pendant la partie.` : n === 1 ? 'Un ajout pendant la partie.' : 'Aucun ajout pendant la partie.'),
  ];
}

// --- Course à un seuil : boutons + et − ---

// Pions jusqu'au seuil, ou jauge quand le seuil est grand.
function jauge(points, cible) {
  if (cible <= PIONS_MAX) return h('span', { class: 'g-pions', role: 'img', 'aria-label': `${points} sur ${cible}` }, Array.from({ length: cible }, (_, i) => h('i', { class: i < points ? 'plein' : '' })));
  return h('span', { class: 'g-jauge', role: 'img', 'aria-label': `${points} sur ${cible}` }, h('i', { style: { width: `${Math.max(0, Math.min(100, (points / cible) * 100))}%` } }));
}

export function pageSeuil(idPartie, { correction = false } = {}) {
  const a = atelier(idPartie, seuil, correction);
  const { detail, ids } = a;
  detail.points ??= {};
  let touche = null; // dernier joueur touché
  let vu = false;    // bandeau écarté par « Continuer »
  let peindre = () => {};
  const cible = () => detail.regle?.seuil;

  async function pas(id, delta) {
    detail.points[id] = seuil.apres(a.partie(), id, delta);
    touche = id;
    vu = false;
    peindre();
    await a.enregistrer();
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    rendre() {
      const cartes = h('div', { class: 'g-cartes' });
      const annonce = h('div', {});
      const droite = h('span', {});
      const continuer = h('button', { class: 'bouton-contour grand', type: 'button', onclick: () => { vu = true; peindre(); } }, 'Continuer');
      const fin = boutonTerminer(() => a.conclure(), correction);

      peindre = () => {
        const p = a.partie();
        const points = seuil.points(p);
        const arrives = seuil.atteint(p);
        cartes.replaceChildren(...a.depart.participants.map((x) => h('div', { class: `g-carte g-course${x.id === touche ? ' actif' : ''}` },
          pastilles(x, 40),
          h('span', { class: 'g-qui' }, h('span', { class: 'ell nom' }, a.nom(x.id)), saisi(cible()) ? jauge(points[x.id], cible()) : null),
          h('span', { class: `g-score num${arrives.includes(x.id) ? ' devant' : ''}` }, String(points[x.id])),
          h('button', { class: 'g-pas', type: 'button', 'aria-label': `Retirer un point à ${a.nom(x.id)}`, onclick: () => pas(x.id, -1) }, '−'),
          h('button', { class: 'g-pas plus', type: 'button', 'aria-label': `Ajouter un point à ${a.nom(x.id)}`, onclick: () => pas(x.id, 1) }, '+'))));
        const montre = arrives.length > 0 && !vu && !correction;
        annonce.replaceChildren(montre ? bandeauSeuil(a, arrives, cible()) : '');
        continuer.hidden = !montre;
        fin.regler(arrives.length > 0, seuil.blocage(p) !== null);
        const texte = saisi(cible()) ? `Premier à ${cible()} points` : SENS_COURT[a.depart.sens];
        droite.replaceChildren(saisi(cible()) && !correction ? boutonSeuil(texte, a, peindre) : texte);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-gabarit' },
        entete(a, idPartie, correction),
        h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'titre-jeu' }, correction ? 'Correction' : 'Course aux points'), droite),
        h('main', { class: 'g-corps' }, cartes),
        annonce,
        h('footer', { class: 'barre-action' }, continuer, fin.bouton));
    },
  };
}

export function detailSeuil(partie) {
  const n = partie.detail.regle?.seuil;
  return [
    classementEnLignes(partie, partie.resultat?.scores ?? seuil.points(partie)),
    saisi(n) ? h('p', { class: 'aide petit centre' }, `Course à ${n} points.`) : null,
  ];
}

// --- Score commun : grand score et barème ---

function bareme(regle, rang) {
  const paliers = regle?.paliers ?? [];
  if (!paliers.length) return null;
  const bornes = commun.bornes(regle);
  return h('div', { class: 'g-bareme' }, paliers.map((p, i) => h('div', { class: `g-palier${i === rang ? ' atteint' : ''}` }, h('span', { class: 'num' }, bornes[i]), h('span', {}, p.nom))));
}

const tablee = (participants) => h('p', { class: 'g-tablee' },
  h('span', { class: 'pastilles' }, participants.slice(0, 6).map((p) => pastilles(p, 22))),
  h('span', { class: 'ell' }, participants.map((p) => app.depot.nomParticipant(p)).join(', ')));

export function pageCommun(idPartie, { correction = false } = {}) {
  const a = atelier(idPartie, commun, correction);
  const { detail } = a;
  let saisie = versSaisie(detail.score);
  let frais = true;
  let peindre = () => {};

  async function taper(touche) {
    if (touche === '-') return;
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    detail.score = valeur(saisie);
    peindre();
    await a.enregistrer();
  }
  const clavier = clavierDeSaisie(taper, () => {});

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const score = h('div', { class: 'g-grand-score' });
      const paliers = h('div', { class: 'g-bareme-zone' });
      const terminer = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => a.conclure() }, correction ? 'Enregistrer la correction' : 'Terminer la partie');
      peindre = () => {
        const p = a.partie();
        const max = detail.regle?.max;
        score.replaceChildren(h('span', { class: `num valeur${saisi(detail.score) ? '' : ' g-vide'}` }, saisi(detail.score) ? String(detail.score) : '-'), ...(saisi(max) ? [h('span', { class: 'num sur' }, `/ ${max}`)] : []));
        paliers.replaceChildren(bareme(detail.regle, commun.palier(p)) ?? '');
        terminer.classList.toggle('en-attente', commun.blocage(p) !== null);
      };
      peindre();
      return h('div', { class: 'ecran-fixe jeu-gabarit' },
        entete(a, idPartie, correction),
        sousTitre(correction ? 'Correction' : 'Score commun', SENS_COURT.commun),
        h('main', { class: 'g-corps g-commun' }, score, tablee(a.depart.participants), paliers),
        paveNumerique(taper),
        h('footer', { class: 'barre-action' }, terminer));
    },
  };
}

export function detailCommun(partie) {
  const max = partie.detail.regle?.max;
  return h('div', { class: 'g-commun g-detail' },
    h('div', { class: 'g-grand-score' }, h('span', { class: 'num valeur' }, String(partie.detail.score ?? '-')), saisi(max) ? h('span', { class: 'num sur' }, `/ ${max}`) : null),
    tablee(partie.participants),
    bareme(partie.detail.regle, commun.palier(partie)));
}

// Écrans par module de partie : aiguillage de js/ecrans/partie.js.
export const ECRANS_GABARITS = {
  manches: { comptage: pageManches, detail: detailManches },
  piste: { comptage: pagePiste, detail: detailPiste },
  seuil: { comptage: pageSeuil, detail: detailSeuil },
  categories: { comptage: pageCategories, detail: detailCategories },
  commun: { comptage: pageCommun, detail: detailCommun },
};
