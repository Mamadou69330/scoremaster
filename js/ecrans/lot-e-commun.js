// Ce que partagent les écrans du lot E de l'étape 7 (Tarot, Belote / Coinche, Bridge, Tichu), jeux marqués donne
// par donne : l'atelier d'une partie (donne regardée, validation, fin au seuil, correction), la tête de scores,
// le titre de donne entre deux flèches, les jetons à toucher, le cartouche de résultat, la feuille de marque,
// le champ saisi au pavé et le détail d'une partie passée. Les règles communes sont dans js/jeux/donnes.js.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire, confirmer, barre } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { nombre, signe, moins } from '../jeux/donnes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { copie, conclure } from './lot-c-commun.js';
import { saisieAuPave } from './lot-d-commun.js';
import { teteDeFeuille } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

export { nombre, signe, moins };
const majuscule = (mot) => mot.charAt(0).toUpperCase() + mot.slice(1);
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// État et gestes d'une partie marquée donne par donne. « deuxTemps » : la donne se saisit en deux temps
// (le contrat, puis le décompte), comme au Tarot et à la Coinche.
export function atelierDeDonnes(idPartie, regles, { correction = false, deuxTemps = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...regles.depart(), ...copie(depart.detail) };
  if (!Array.isArray(detail.donnes) || !detail.donnes.length) detail.donnes = [regles.nouvelleDonne()];
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  // Nom d'un participant (joueur ou équipe), ou d'un joueur d'une équipe.
  const nom = (id) => (participant(id) ? depot.nomParticipant(participant(id)) : depot.joueur(id)?.nom ?? 'Joueur retiré');
  const mot = regles.mot;
  const seuil = regles.seuil(detail);
  const enCours = () => detail.donnes.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const tempsDe = (m) => (deuxTemps && (regles.vide(detail.donnes[m]) || regles.manqueContrat(detail.donnes[m], partie())) ? 1 : 2);
  const vue = { m: enCours(), temps: 2 };
  vue.temps = tempsDe(vue.m);
  let peindre = () => {};
  let surArrivee = () => {}; // l'écran remet sa saisie au pavé à zéro quand on change de donne

  const donne = () => detail.donnes[vue.m];
  function aller(m, temps = null) {
    vue.m = Math.max(0, Math.min(enCours(), m));
    vue.temps = temps ?? tempsDe(vue.m);
    surArrivee();
    peindre();
  }
  function passer(temps) { vue.temps = temps; surArrivee(); peindre(); }
  // Change la donne regardée (un objet de champs, ou une fonction qui la retouche), puis enregistre.
  async function changer(champs) {
    if (typeof champs === 'function') champs(donne()); else Object.assign(donne(), champs);
    peindre();
    await enregistrer();
  }
  const marque = (d = donne()) => (regles.manque(d, partie()) ? null : regles.marque(d, partie(), nom));
  // Ce qui manque à une donne, avec les noms des joueurs dans le message.
  const manqueA = (d = donne()) => regles.manque(d, partie(), nom);
  // Partie en un nombre fixe de manches (Sushi Go!) : la dernière se valide par « Terminer la partie ».
  // Il peut dépendre de la partie (une manche de plus tant que la tête est à égalité) : il se relit à chaque fois.
  const fixe = () => (regles.manches ? regles.manches(partie()) : nombre(regles.nbManches) ? regles.nbManches : null);
  const derniere = () => fixe() !== null && !correction && detail.donnes.length >= fixe();
  // Totaux affichés : les donnes validées (toutes pendant une correction) ; la donne en cours s'ajoute à sa validation.
  const totaux = () => regles.totaux(partie(), correction ? Infinity : enCours());
  const validees = () => (correction ? detail.donnes.length : enCours());

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    // La donne en cours, si elle est incomplète, n'est pas comptée ; une donne déjà validée doit rester complète.
    const abandonnee = !correction && !regles.vide(detail.donnes[enCours()]) && regles.manque(detail.donnes[enCours()], p) !== null;
    const gardees = regles.jouees(p).filter((d, m) => !(abandonnee && m === enCours()));
    const garde = { ...detail, donnes: gardees };
    const fige = { ...p, detail: garde };
    const manque = regles.blocage(fige, nom);
    if (manque) {
      dire(manque);
      const fautive = gardees.findIndex((d) => regles.manque(d, p));
      if (fautive >= 0) aller(fautive);
      return;
    }
    if (!correction) {
      const phrases = [`${pluriel(gardees.length, mot)} jouée${gardees.length > 1 ? 's' : ''}.`];
      if (abandonnee) phrases.push(`La ${mot} ${enCours() + 1}, incomplète, ne sera pas comptée.`);
      if (nombre(seuil) && !regles.finie(fige)) phrases.push(`Les ${seuil} points ne sont pas atteints.`);
      if (fixe() !== null && gardees.length < fixe()) phrases.push(`La partie se joue en ${fixe()} ${mot}s.`);
      if (!await confirmer({ titre: 'Terminer la partie ?', texte: phrases.join(' '), action: 'Terminer', danger: false })) return;
    }
    await conclure({ idPartie, detail: garde, resultat: regles.resultat(fige), correction });
  }

  async function valider() {
    preparerFete(jeu);
    if (correction) { await terminer(); return; }
    if (vue.m < enCours()) { aller(enCours()); return; }
    const manque = manqueA(detail.donnes[enCours()]);
    if (manque) { dire(manque); return; }
    if (derniere()) { await conclure({ idPartie, detail, resultat: regles.resultat(partie()), correction }); return; }
    if (regles.finie(partie())) {
      const sommes = regles.totaux(partie());
      const meneur = ids.reduce((a, b) => (sommes[b] > sommes[a] ? b : a));
      const regle = regles.sens === 'bas' ? `La partie s’arrête à ${seuil} points.` : `La partie se joue en ${seuil} points.`;
      if (await confirmer({ titre: 'Partie terminée ?', texte: `${nom(meneur)} : ${sommes[meneur]} points. ${regle}`, action: 'Terminer la partie', annuler: 'Continuer', danger: false })) {
        await conclure({ idPartie, detail, resultat: regles.resultat(partie()), correction });
        return;
      }
    }
    // La donne suivante s'affiche avant l'enregistrement : une touche tapée aussitôt ne doit pas tomber dans la donne validée.
    detail.donnes.push(regles.nouvelleDonne());
    aller(enCours());
    await depot.enregistrerSaisie(idPartie, detail);
  }

  // Le bouton principal : ce qu'il dit et ce qu'il fait, selon l'endroit où l'on est.
  function principal() {
    if (correction) return { libelle: 'Enregistrer la correction', attente: regles.blocage(partie()) !== null, action: terminer };
    if (vue.m < enCours()) return { libelle: `Revenir à la ${mot} ${enCours() + 1}`, attente: false, action: () => aller(enCours()) };
    if (deuxTemps && vue.temps === 1) {
      const manque = regles.manqueContrat(donne(), partie());
      return { libelle: 'Passer au décompte', attente: manque !== null, action: () => { if (manque) dire(manque); else passer(2); } };
    }
    return { libelle: derniere() ? 'Terminer la partie' : `Valider la ${mot}`, attente: regles.manque(donne(), partie()) !== null, action: valider };
  }

  return {
    depot, depart, jeu, ids, detail, partie, participant, nom, mot, seuil, correction, deuxTemps, vue, regles,
    enCours, donne, aller, passer, changer, marque, manqueA, totaux, validees, terminer, valider, principal,
    get fixe() { return fixe(); },
    brancher(fonction, arrivee = () => {}) { peindre = fonction; surArrivee = arrivee; },
    repeindre: () => peindre(),
  };
}

// Tête de scores : une tuile par participant (équipe ou joueur), son total, et sa jauge vers le seuil.
// « etiquettes » : un mot au-dessus de chaque tuile (Nord-Sud, Est-Ouest) ; « signes » : totaux écrits avec + et -.
export function teteDeScores(atelier, { etiquettes = null, signes = false } = {}) {
  const tuiles = atelier.depart.participants.map((p, i) => {
    const total = h('span', { class: 'le-total num' });
    const jauge = nombre(atelier.seuil) ? h('span', { class: 'le-jauge' }) : null;
    const tuile = h('section', { class: 'le-tuile', 'aria-label': atelier.nom(p.id) },
      etiquettes ? h('span', { class: 'le-etiquette' }, etiquettes[i]) : null,
      h('span', { class: 'le-qui' }, pastilles(p, 22), h('span', { class: 'ell' }, atelier.nom(p.id))),
      total, jauge);
    return { id: p.id, tuile, total, jauge };
  });
  const bloc = h('div', { class: `le-tete${tuiles.length > 2 ? ' joueurs' : ''}`, style: { '--nb': String(tuiles.length) } }, tuiles.map((t) => t.tuile));
  return {
    bloc,
    peindre() {
      const sommes = atelier.totaux();
      const max = Math.max(...Object.values(sommes));
      const seul = Object.values(sommes).filter((v) => v === max).length === 1;
      for (const t of tuiles) {
        t.total.textContent = signes && sommes[t.id] ? signe(sommes[t.id]) : moins(sommes[t.id]);
        t.tuile.classList.toggle('en-tete', seul && sommes[t.id] === max);
        if (t.jauge) t.jauge.replaceChildren(barre(sommes[t.id] / atelier.seuil));
      }
    },
  };
}

// Titre de la donne entre deux flèches : elles servent à revenir sur une donne passée.
export function titreDeDonne(atelier, sousTitre) {
  const titre = h('span', { class: 'le-titre' });
  const sous = h('span', { class: 'le-sous' });
  const avant = h('button', { class: 'le-fleche', type: 'button', 'aria-label': `${majuscule(atelier.mot)} précédente`, onclick: () => atelier.aller(atelier.vue.m - 1) }, icone('retour', 20, 2.4));
  const apres = h('button', { class: 'le-fleche', type: 'button', 'aria-label': `${majuscule(atelier.mot)} suivante`, onclick: () => atelier.aller(atelier.vue.m + 1) }, icone('suite', 20, 2.4));
  return {
    bloc: h('div', { class: 'le-donne' }, avant, h('span', { class: 'le-ou' }, titre, sous), apres),
    peindre() {
      titre.replaceChildren(`${majuscule(atelier.mot)} `, h('span', { class: 'num' }, String(atelier.vue.m + 1)), atelier.fixe !== null ? ` sur ${atelier.fixe}` : '');
      sous.textContent = sousTitre();
      avant.disabled = atelier.vue.m <= 0;
      apres.disabled = atelier.vue.m >= atelier.enCours();
    },
  };
}
// Sous-titre habituel : le seuil de la partie, ou le nombre de donnes déjà jouées.
export const sousTitreDe = (atelier) => () => (nombre(atelier.seuil) ? `Partie en ${atelier.seuil} points`
  : `${pluriel(atelier.validees(), atelier.mot)} jouée${atelier.validees() > 1 ? 's' : ''}`);

// Bascule entre les deux temps d'une donne (« 1 Contrat / 2 Décompte »).
export function basculeDeTemps(atelier, libelles) {
  const boutons = libelles.map((libelle, i) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    const manque = i === 1 ? atelier.regles.manqueContrat(atelier.donne(), atelier.partie()) : null;
    if (manque) dire(manque); else atelier.passer(i + 1);
  } }, h('span', { class: 'num' }, String(i + 1)), libelle));
  return {
    bloc: h('div', { class: 'le-bascule', role: 'group', 'aria-label': libelles.join(' ou ') }, boutons),
    peindre() { boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(atelier.vue.temps === i + 1))); },
  };
}

// Un groupe de jetons à toucher, sous un titre. « choix » : [{ valeur, nom, precision, contenu, libelle }] ;
// « lire() » rend la valeur choisie ; « surChoix(valeur) » la change.
export function groupeDeJetons({ titre = null, note = null, choix, lire, surChoix, classe = '', colonnes = choix.length }) {
  const boutons = choix.map((c) => h('button', { class: 'le-jeton', type: 'button', 'aria-pressed': 'false', 'aria-label': c.libelle ?? null, onclick: () => surChoix(c.valeur) },
    c.contenu ?? h('span', { class: 'ell le-nom' }, c.nom), c.precision ? h('small', {}, c.precision) : null));
  const noteEl = h('span', { class: 'le-note' }, note ?? '');
  return {
    bloc: h('section', { class: `le-groupe ${classe}` },
      titre || note ? h('div', { class: 'le-legende' }, h('span', {}, titre ?? ''), noteEl) : null,
      h('div', { class: 'le-jetons', role: 'group', 'aria-label': titre, style: { '--colonnes': String(colonnes) } }, boutons)),
    boutons,
    peindre(texteNote = null) {
      const valeur = lire();
      boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(choix[i].valeur === valeur)));
      if (texteNote !== null) noteEl.textContent = texteNote;
    },
  };
}

// Cartouche de résultat : le calcul de la donne, écrit en toutes lettres ; tant qu'il manque quelque chose, ce qui manque.
export function cartoucheDeResultat(atelier) {
  const titre = h('p', { class: 'le-resultat-titre' });
  const lignes = h('div', { class: 'le-resultat-lignes' });
  const bloc = h('section', { class: 'le-resultat', 'aria-live': 'polite' }, titre, lignes);
  return {
    bloc,
    peindre() {
      const m = atelier.marque();
      bloc.classList.toggle('attente', !m);
      titre.textContent = m ? m.titre : atelier.manqueA();
      lignes.replaceChildren(...(m ? m.lignes.map((l) => h('p', {}, l)) : []));
    },
  };
}

// Feuille de marque : les donnes déjà jouées, la plus récente en haut. « colonnes » : l'en-tête de chaque participant.
export function feuilleDeMarque(atelier, { colonnes, signes = false }) {
  const rangs = h('div', { class: 'le-feuille-rangs' });
  const bloc = h('section', { class: 'le-feuille', style: { '--colonnes': String(atelier.ids.length) } },
    h('div', { class: 'le-feuille-rang le-feuille-tete' }, h('span', {}), h('span', {}, 'Feuille de marque'), colonnes.map((c) => h('span', { class: 'le-col' }, c))),
    rangs);
  return {
    bloc,
    peindre() {
      const p = atelier.partie();
      const faites = atelier.detail.donnes.map((d, m) => ({ d, m })).filter(({ d, m }) => (atelier.correction || m < atelier.enCours()) && !atelier.regles.manque(d, p)).reverse();
      rangs.replaceChildren(...(faites.length ? faites.map(({ d, m }) => {
        const marque = atelier.regles.marque(d, p, atelier.nom);
        return h('button', { class: `le-feuille-rang${m === atelier.vue.m ? ' vue' : ''}`, type: 'button', 'aria-label': `Revoir la ${atelier.mot} ${m + 1}`, onclick: () => atelier.aller(m) },
          h('span', { class: 'le-num num' }, String(m + 1)), h('span', { class: 'ell le-court' }, marque.court),
          atelier.ids.map((id) => h('span', { class: 'le-col num' }, signes ? signe(marque.points[id] ?? 0) : String(marque.points[id] ?? 0))));
      }) : [h('p', { class: 'le-feuille-vide' }, `Les ${atelier.mot}s validées s’inscriront ici.`)]));
    },
  };
}

// Champ saisi au pavé : un libellé, une précision dessous, la valeur en grand. Un seul champ par écran : il est
// toujours prêt, la première touche tapée après un changement de donne remplace la valeur.
export function champAuPave(atelier, { libelle, champ, max, demi = false, actif = () => true }) {
  const saisie = saisieAuPave();
  const valeur = h('span', { class: 'le-champ-valeur num' });
  const precision = h('span', { class: 'le-champ-precision' });
  const bloc = h('div', { class: 'le-champ', role: 'status' }, h('span', { class: 'le-champ-texte' }, h('span', { class: 'le-champ-libelle' }, libelle), precision), valeur);
  async function taper(touche) {
    if (!actif()) return;
    const d = atelier.donne();
    if (touche === 'demi') {
      if (!demi || !nombre(d[champ])) return;
      const entier = Math.floor(d[champ]);
      if (entier >= max) return;
      await atelier.changer({ [champ]: Number.isInteger(d[champ]) ? entier + 0.5 : entier });
      return;
    }
    if (touche === '-') return;
    const n = saisie.taper(touche, { max });
    if (n === undefined) { dire(`Pas plus de ${max}.`); return; }
    await atelier.changer({ [champ]: n });
  }
  const clavier = clavierDeSaisie(taper, () => {});
  return {
    bloc, taper, clavier,
    commencer: () => saisie.commencer(),
    peindre(texte, { eteint = false } = {}) {
      const v = atelier.donne()[champ];
      valeur.textContent = nombre(v) ? String(v).replace('.5', ' ½') : '·';
      valeur.classList.toggle('attente', !nombre(v));
      precision.textContent = texte;
      bloc.classList.toggle('eteint', eteint);
    },
  };
}

// Pavé du lot E : chiffres, effacement, et une touche « ½ » quand le jeu compte des demi-points.
export function paveDeDonnes(taper, { demi = false } = {}) {
  const touche = (t, contenu = t, classe = '', libelle = null) => h('button', { type: 'button', class: classe, 'aria-label': libelle, onclick: () => taper(t) }, contenu);
  return h('div', { class: 'pave le-pave' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => touche(c)),
    demi ? touche('demi', '½', 'outil-pave', 'Un demi-point de plus') : h('span', { 'aria-hidden': 'true' }),
    touche('0'),
    touche('effacer', icone('effacer', 26, 1.8), 'outil-pave', 'Effacer'));
}

// Sigle d'une équipe : les initiales de ses joueurs (« C et H », ou « C. et H. » avec des points).
export function sigle(participant, points = false) {
  const lettres = participant.joueurs.map((id) => (app.depot.joueur(id)?.nom ?? '?').trim().charAt(0).toUpperCase() + (points ? '.' : ''));
  return lettres.join(' et ');
}

// Barre du bas : « Terminer », et le bouton principal de l'atelier.
export function barreDeDonnes(atelier) {
  const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => atelier.principal().action() });
  const fin = atelier.correction ? null : h('button', { class: 'bouton-contour grand', type: 'button', onclick: atelier.terminer }, 'Terminer');
  return {
    bloc: h('footer', { class: 'barre-action' }, fin, bouton),
    peindre() {
      const p = atelier.principal();
      bouton.textContent = p.libelle;
      bouton.classList.toggle('en-attente', p.attente);
    },
  };
}

// Détail d'une partie passée : une ligne par donne (ce qui s'est joué), les points de chacun, les totaux.
export function detailDeDonnes(partie, regles, { classe, signes = false, totauxSignes = false }) {
  const depot = app.depot;
  const ids = partie.participants.map((p) => p.id);
  const nom = (id) => { const p = partie.participants.find((x) => x.id === id); return p ? depot.nomParticipant(p) : depot.joueur(id)?.nom ?? 'Joueur retiré'; };
  const donnes = regles.jouees(partie).filter((d) => !regles.manque(d, partie));
  const fige = { ...partie, detail: { ...partie.detail, donnes } };
  const fin = regles.final ? regles.final(fige) : null;
  const sommes = regles.scores(fige);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  const ecrire = (n) => (signes ? signe(n) : moins(n));
  return h('div', { class: `${classe} detail-donnes`, style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, donnes.map((d, m) => {
      const marque = regles.marque(d, partie, nom);
      return h('div', { class: 'le-detail-donne' },
        h('p', { class: 'le-detail-court' }, h('span', { class: 'num' }, String(m + 1)), marque.court),
        h('div', { class: 'fs-rang' }, h('span', {}), ids.map((id) => h('span', { class: `fs-case num le-detail-points${(marque.points[id] ?? 0) < 0 ? ' moins' : ''}` }, ecrire(marque.points[id] ?? 0)))));
    })),
    fin ? h('div', { class: 'le-detail-donne' }, h('p', { class: 'le-detail-court' }, regles.libelleFinal ?? 'Comptés à la fin'),
      h('div', { class: 'fs-rang' }, h('span', {}), ids.map((id) => h('span', { class: `fs-case num le-detail-points${(fin[id] ?? 0) < 0 ? ' moins' : ''}` }, signe(fin[id] ?? 0))))) : null,
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, regles.libelleTotal ?? 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, totauxSignes ? signe(sommes[id]) : moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null);
}
