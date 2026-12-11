// Jeux de plis à paris (Skull King, Wizard) : ce que leurs deux écrans partagent. La logique de score est dans
// js/jeux/plis.js ; ici, la saisie en deux temps (« 1 Paris », puis « 2 Plis »), le pavé sans signe, la bascule
// entre les deux temps, et la feuille « une case par joueur et par manche » (comptage de Wizard, détail des deux jeux).
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastilles, dire } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

export const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
export const moins = (n) => String(n).replace('-', '−');
const nombre = (x) => typeof x === 'number';

// État et gestes de la saisie d'une partie. « toucheDix » : le pavé a une touche « 10 », chaque touche est donc
// un nombre entier (Skull King, dix cartes au plus). Sinon un nombre à deux chiffres se tape chiffre après chiffre.
export function atelierPlis(idPartie, module, { correction = false, toucheDix = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = JSON.parse(JSON.stringify(depart.detail?.manches?.length ? depart.detail : module.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const nbManches = module.nbManches(depart);
  const enCours = () => detail.manches.length - 1;
  const table = (m, phase) => (detail.manches[m][phase] ??= {});
  const sans = (m, phase) => ids.filter((id) => !nombre(detail.manches[m][phase]?.[id]));
  const phaseDe = (m) => (sans(m, 'paris').length ? 'paris' : 'plis');
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  const vue = { m: enCours(), phase: phaseDe(enCours()), id: ids[0] };
  vue.id = sans(vue.m, vue.phase)[0] ?? ids[0];
  let saisie = '';
  let frais = true; // le prochain chiffre remplace la valeur affichée
  let peindre = () => {};

  function choisir(m, phase, id) {
    Object.assign(vue, { m, phase, id });
    saisie = ''; frais = true;
    peindre();
  }
  const allerA = (m) => choisir(m, phaseDe(m), sans(m, phaseDe(m))[0] ?? ids[0]);
  const basculer = (phase) => choisir(vue.m, phase, sans(vue.m, phase)[0] ?? ids[0]);
  const suivant = () => choisir(vue.m, vue.phase, ids[(ids.indexOf(vue.id) + 1) % ids.length]);

  // Passe au prochain joueur dont la case est vide, s'il y en a un ; sinon on reste où l'on est.
  function avancer() {
    const apres = [...ids.slice(ids.indexOf(vue.id) + 1), ...ids.slice(0, ids.indexOf(vue.id))];
    const vides = sans(vue.m, vue.phase);
    const prochain = apres.find((id) => vides.includes(id));
    if (prochain) vue.id = prochain;
    saisie = ''; frais = true;
  }

  async function taper(touche) {
    const max = module.cartes(vue.m);
    const cases = table(vue.m, vue.phase);
    if (touche === 'effacer') {
      delete cases[vue.id];
      saisie = ''; frais = true;
      peindre();
      await enregistrer();
      return;
    }
    if (touche !== '10' && !/^[0-9]$/.test(touche)) return;
    let v = Number(touche);
    let fini = true;
    if (!toucheDix && touche !== '10') {
      const suite = !frais && /^[1-9]$/.test(saisie) ? Number(saisie + touche) : null;
      if (suite !== null && suite <= max) v = suite;
      else {
        if (suite !== null) avancer(); // « 1 » puis « 8 » quand 18 est impossible : le 8 est pour le joueur suivant
        fini = v === 0 || v * 10 > max; // « 1 » peut encore devenir « 12 » : on attend la suite, ou « Suivant »
      }
    }
    if (v > max) { dire(max > 1 ? `La manche ${vue.m + 1} se joue à ${max} cartes.` : 'La première manche se joue à une seule carte.'); peindre(); return; }
    table(vue.m, vue.phase)[vue.id] = v;
    if (fini) avancer(); else { saisie = String(v); frais = false; }
    peindre();
    await enregistrer();
  }

  // Montre la première case qui manque à la manche m, pour que le message « il manque… » se lise à l'écran.
  function montrerManque(m) {
    const phase = phaseDe(m);
    choisir(m, phase, sans(m, phase)[0] ?? vue.id);
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    if (!correction) {
      const manque = module.blocageManche(detail.manches[enCours()], ids, enCours());
      if (manque) { dire(manque); montrerManque(enCours()); return; }
    }
    const jouees = module.jouees(p);
    const fautive = jouees.findIndex((manche, m) => module.blocageManche(manche, ids, m));
    if (!jouees.length || fautive >= 0) {
      dire(module.blocage(p));
      montrerManque(fautive >= 0 ? fautive : enCours());
      return;
    }
    if (correction) {
      const garde = { ...detail, manches: jouees };
      await depot.corrigerPartie(idPartie, garde, module.resultat({ ...p, detail: garde }));
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else if (jouees.length >= nbManches) {
      await depot.enregistrerSaisie(idPartie, detail);
      await depot.terminerPartie(idPartie, module.resultat(p));
      nav.remplacer(pageFin(idPartie, { fete: true }));
    } else {
      // La manche suivante s'affiche avant l'enregistrement : une touche tapée aussitôt ne doit pas tomber dans la manche validée.
      if (jouees.length === detail.manches.length) detail.manches.push(module.nouvelleManche());
      allerA(enCours());
      await depot.enregistrerSaisie(idPartie, detail);
    }
  }

  // Le bouton principal : ce qu'il dit et ce qu'il fait, selon l'endroit où l'on est.
  function principal() {
    const n = enCours() + 1;
    if (correction) return { libelle: 'Enregistrer la correction', attente: module.blocage(partie()) !== null, action: valider };
    if (vue.m < enCours()) return { libelle: `Revenir à la manche ${n}`, attente: false, action: () => allerA(enCours()) };
    if (vue.phase === 'paris') {
      const manque = sans(vue.m, 'paris').length;
      return { libelle: 'Passer aux plis', attente: manque > 0, action: () => {
        if (manque) { dire(manque > 1 ? `Il manque encore ${manque} paris.` : `Il manque le pari de ${nom(sans(vue.m, 'paris')[0])}.`); montrerManque(vue.m); } else basculer('plis');
      } };
    }
    const bloque = module.blocageManche(detail.manches[vue.m], ids, vue.m) !== null;
    return { libelle: n >= nbManches ? 'Terminer la partie' : `Valider la manche ${n}`, attente: bloque, action: valider };
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    depot, depart, jeu, ids, detail, partie, participant, nom, nbManches, enCours, vue, correction, clavier,
    sans, choisir, allerA, basculer, suivant, taper, principal, enregistrer,
    estChoisie: (m, phase, id) => vue.m === m && vue.phase === phase && vue.id === id,
    brancher(fonction) { peindre = fonction; },
    repeindre: () => peindre(),
  };
}

// Pavé des jeux de plis : pas de signe. « dix » : une touche « 10 » à la place du grand zéro.
export function pavePlis(taper, { dix = false } = {}) {
  const touche = (t, classe = '') => h('button', { type: 'button', class: classe, onclick: () => taper(t) }, t);
  return h('div', { class: 'pave pave-plis' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => touche(c)),
    dix ? [touche('10'), touche('0')] : touche('0', 'double'),
    h('button', { type: 'button', class: 'outil-pave', 'aria-label': 'Effacer', onclick: () => taper('effacer') }, icone('effacer', 26, 1.8)));
}

// Bascule « 1 Paris / 2 Plis » : où l'on en est dans la manche, et le moyen de revenir aux paris.
export function basculePhase(surChoix) {
  const bouton = (phase, numero, libelle) => h('button', { type: 'button', 'data-phase': phase, 'aria-pressed': 'false', onclick: () => surChoix(phase) }, h('span', { class: 'num' }, numero), libelle);
  const boutons = [bouton('paris', '1', 'Paris'), bouton('plis', '2', 'Plis')];
  const bloc = h('span', { class: 'pp-bascule', role: 'group', 'aria-label': 'Paris ou plis' }, boutons);
  return { bloc, regler(phase) { for (const b of boutons) b.setAttribute('aria-pressed', String(b.dataset.phase === phase)); } };
}

// En-tête de la feuille : une colonne par joueur.
export function teteDeFeuille(partie, gagnants = []) {
  return h('div', { class: 'fs-rang fs-tete' }, h('span', {}),
    partie.participants.map((p) => h('span', { class: `fs-joueur${gagnants.includes(p.id) ? ' gagne' : ''}` }, pastilles(p, 30), h('span', { class: 'ell' }, app.depot.nomParticipant(p)))));
}

// Les rangs de la feuille : une case par joueur et par manche, avec le pari (rond), les plis (carte) et les points.
// « atelier » : la feuille se touche (comptage) ; sans lui, elle se lit (détail d'une partie).
export function rangsDeFeuille({ module, manches, ids, atelier = null, nom = () => '' }) {
  return manches.map((manche, m) => {
    const calcul = module.manche(manche, ids, module.cartes(m));
    const enCours = atelier && !atelier.correction && m === atelier.enCours();
    return h('div', { class: `fs-rang${enCours ? ' manche-en-cours' : ''}` },
      h('span', { class: 'fs-num num' }, String(m + 1)),
      ids.map((id) => {
        const jeton = (phase) => {
          const v = manche[phase]?.[id];
          return h('span', { class: `pp-${phase === 'paris' ? 'pari' : 'pli'}${nombre(v) ? '' : ' vide'}${atelier?.estChoisie(m, phase, id) ? ' actif' : ''}` }, nombre(v) ? String(v) : '');
        };
        const points = calcul.points[id];
        const contenu = [
          h('span', { class: 'pp-duo' }, jeton('paris'), jeton('plis')),
          nombre(points) ? h('span', { class: `pp-points num${points < 0 ? ' moins' : ''}${module.bonus && calcul.tenus[id] && module.bonus(manche.bonus?.[id]) ? ' avec-bonus' : ''}` }, signe(points)) : h('span', { class: 'pp-points attente' }, '·'),
        ];
        if (!atelier) return h('span', { class: 'fs-case pp-case' }, contenu);
        const actif = atelier.vue.m === m && atelier.vue.id === id;
        return h('button', { class: 'fs-case pp-case', type: 'button', 'aria-pressed': String(actif), 'aria-label': `Manche ${m + 1}, ${nom(id)}`,
          onclick: () => atelier.choisir(m, atelier.vue.phase, id) }, contenu); // pari ou plis : ce que dit la bascule
      }));
  });
}

// Détail d'une partie passée de Skull King ou de Wizard : la feuille complète, en lecture seule.
export function detailDePlis(partie, module, classe) {
  const ids = partie.participants.map((p) => p.id);
  const manches = module.jouees(partie);
  const sommes = module.totaux({ ...partie, detail: { manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  const avecBonus = Boolean(module.bonus) && manches.some((manche, m) => ids.some((id) => module.manche(manche, ids, module.cartes(m)).tenus[id] && module.bonus(manche.bonus?.[id])));
  return h('div', { class: `${classe} detail-plis${ids.length > 4 ? ' serre' : ''}`, style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, rangsDeFeuille({ module, manches, ids })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'pp-legende' },
      h('span', {}, h('span', { class: 'pp-pari', 'aria-hidden': 'true' }), 'le pari'),
      h('span', {}, h('span', { class: 'pp-pli', 'aria-hidden': 'true' }), 'les plis gagnés'),
      avecBonus ? h('span', {}, h('span', { class: 'pp-points avec-bonus', 'aria-hidden': 'true' }, '+'), 'avec un bonus') : null));
}
