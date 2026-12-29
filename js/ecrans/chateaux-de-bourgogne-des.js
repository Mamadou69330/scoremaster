// Les Châteaux de Bourgogne : Le Jeu de Dés : écran de comptage et détail d'une partie (étape 12, famille des feuilles à
// cocher). La logique et le duché sont dans js/jeux/chateaux-de-bourgogne-des.js. La feuille entière est dans l'app, comme
// à Qwixx et à Next Station : chacun remplit son duché, le téléphone passe de main en main, et les points se comptent
// seuls. Le duché est une seule surface : l'endroit touché donne la case, le pavé des six faces donne le nombre (seules
// les faces qui entrent restent allumées). Le dé Sablier se touche à chaque manche : il coche les colonnes du temps, dit
// la phase en cours et, au double, vend les marchandises de toute la table.
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire, pluriel, confirmer } from '../ui.js';
import { chateauxDeBourgogneDes as cb, TERRAINS, BONUS, PRIMES_COULEUR } from '../jeux/chateaux-de-bourgogne-des.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, de, terminerAvantLaFin } from './lot-b-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const PHASES = ['I', 'II', 'III'];
const R = 10;
const L = Math.sqrt(3) * R;
const MARGE = 1.5;
const n2 = (v) => Math.round(v * 100) / 100;
const points = (n) => pluriel(n, 'point');
const terrainDe = (id) => TERRAINS.find((t) => t.id === id);
const bonusDe = (id) => BONUS.find((b) => b.id === id);
const centre = (c) => [n2(((c.x + 1) * L) / 2), R + 1.5 * R * c.rang];
// Hexagone pointe en haut, un peu plus petit que sa place : le fond fait le joint.
const hexagone = (cx, cy, r) => [[0, -1], [0.866, -0.5], [0.866, 0.5], [0, 1], [-0.866, 0.5], [-0.866, -0.5]].map(([dx, dy]) => `${n2(cx + dx * r)},${n2(cy + dy * r)}`).join(' ');
const SABLIER = '<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4.6 8 5.4 8 8.5s-8 3.9-8 8.5M16 3.5c0 4.6-8 5.4-8 8.5s8 3.9 8 8.5"/>';
const sablier = (taille = 20) => dessin(`<svg aria-hidden="true" class="bd-glyphe" width="${taille}" height="${taille}" viewBox="0 0 24 24">${SABLIER}</svg>`);
// Les créneaux d'un château, au-dessus du carré de son bonus.
const creneaux = (cx, cy) => `<path class="bd-creneaux" d="M${n2(cx - 4)} ${n2(cy - 2.6)}v-3.4h1.9v1.5h1.2v-1.5h1.8v1.5h1.2v-1.5h1.9v3.4Z"/>`;
const REFUS = {
  violet: 'Un monastère prend un 1 ou un 2.',
  gris: 'Une mine prend un 3 ou un 4.',
  bleu: 'Un fleuve prend un 5 ou un 6.',
  orange: 'Ce nombre est déjà dans cette ville.',
  jaune: 'Un pâturage porte partout le même nombre.',
  vert: 'Un château prend un nombre déjà inscrit dans une case voisine.',
};
const USAGES = {
  moine: 'Moine utilisé : un dé Couleur prend la couleur voulue.',
  argent: 'Argent utilisé : une deuxième case dans la manche.',
  ouvrier: 'Ouvrier utilisé : un dé prend le nombre voulu.',
};

// Le duché d'un joueur. « choisie » : la case en attente d'un nombre ; « surPlan » : le duché devient un bouton.
function ducheDessine(detail, idJoueur, { choisie = null, surPlan = null } = {}) {
  const plan = cb.plan(cb.duche(detail));
  const f = cb.feuille(detail, idJoueur);
  const nombres = cb.nombres(detail, idJoueur);
  const marquees = cb.marquees(detail, idJoueur);
  const cases = plan.cases.map((c) => {
    const [cx, cy] = centre(c);
    const marquee = marquees.has(c.i);
    const ouverte = !marquee && f.depart !== null && plan.voisines[c.i].some((v) => marquees.has(v));
    const classes = ['bd-case', marquee ? 'marquee' : '', ouverte ? 'ouverte' : '', c.i === choisie ? 'choisie' : '', c.i === f.depart ? 'depart' : ''].filter(Boolean).join(' ');
    const contenu = c.terrain === 'vert'
      ? `${creneaux(cx, cy)}<rect class="bd-carre" data-bonus="${c.bonus}" x="${n2(cx - 3.6)}" y="${n2(cy - 1.4)}" width="7.2" height="7.2" rx="1.6"/>${
        marquee ? `<path class="bd-coche" d="M${n2(cx - 2.3)} ${n2(cy - 0.1)}l4.6 4.6M${n2(cx + 2.3)} ${n2(cy - 0.1)}l-4.6 4.6"/>` : ''}`
      : `<rect class="bd-blanc" x="${n2(cx - 4.6)}" y="${n2(cy - 4.1)}" width="9.2" height="9.2" rx="2.4"/>${
        nombres.has(c.i) ? `<text class="bd-nombre" x="${cx}" y="${n2(cy + 3.3)}" text-anchor="middle">${nombres.get(c.i)}</text>` : ''}`;
    return `<g class="${classes}" data-case="${c.i}" data-terrain="${c.terrain}"><polygon class="bd-hexa" points="${hexagone(cx, cy, R - 0.55)}"/>${contenu}${
      c.i === f.depart ? `<polygon class="bd-anneau" points="${hexagone(cx, cy, R - 1.9)}"/>` : ''}</g>`;
  }).join('');
  const [cx, cy] = choisie === null ? [0, 0] : centre(plan.cases[choisie]);
  const repere = choisie === null ? '' : `<polygon class="bd-repere" points="${hexagone(cx, cy, R - 0.55)}"/>`;
  const large = n2(plan.large * L + 2 * MARGE);
  const haut = n2(2 * R + 1.5 * R * (plan.cases.at(-1).rang) + 2 * MARGE);
  const svg = dessin(`<svg aria-hidden="true" viewBox="${-MARGE} ${-MARGE} ${large} ${haut}">${cases}${repere}</svg>`);
  const nb = f.coups.filter(([i]) => i >= 0).length;
  const libelle = `Duché ${plan.lettre} : ${pluriel(nb, 'case remplie', 'cases remplies')}${f.depart === null ? ', château de départ à choisir' : ''}`;
  const proportion = { style: { aspectRatio: `${large} / ${haut}` } };
  return surPlan ? h('button', { class: 'bd-duche', type: 'button', 'aria-label': libelle, onclick: surPlan, ...proportion }, svg)
    : h('div', { class: 'bd-duche', role: 'img', 'aria-label': libelle, ...proportion }, svg);
}

// Case touchée : la plus proche de l'endroit du toucher, s'il tombe dans un hexagone.
function caseTouchee(detail, evenement) {
  const plan = cb.plan(cb.duche(detail));
  const cadre = evenement.currentTarget.getBoundingClientRect();
  if (evenement.detail === 0 || !cadre.width || !cadre.height) return undefined;
  const large = plan.large * L + 2 * MARGE;
  const haut = 2 * R + 1.5 * R * plan.cases.at(-1).rang + 2 * MARGE;
  const px = ((evenement.clientX - cadre.left) / cadre.width) * large - MARGE;
  const py = ((evenement.clientY - cadre.top) / cadre.height) * haut - MARGE;
  let proche = null;
  for (const c of plan.cases) {
    const [cx, cy] = centre(c);
    const ecart = Math.hypot(px - cx, py - cy);
    if (ecart <= R * 0.93 && (!proche || ecart < proche.ecart)) proche = { i: c.i, ecart };
  }
  return proche ? proche.i : null;
}

// Les colonnes du temps de la table : trois rangs de sabliers, celui de la phase en cours mis en avant. Les toucher
// propose de retirer le dernier lancer.
function colonnesDuTemps(detail, solo, surToucher) {
  const t = cb.temps(detail, solo);
  const etat = t.fini ? 'Les trois phases sont jouées' : `Phase ${PHASES[t.phase]}, ${pluriel(t.colonnes[t.phase], 'sablier coché', 'sabliers cochés')} sur ${t.taille}`;
  return h('button', { class: 'bd-colonnes', type: 'button', 'aria-label': `${etat}. Retirer le dernier lancer`, onclick: surToucher },
    PHASES.map((nom, p) => h('div', { class: `bd-phase${!t.fini && p === t.phase ? ' en-jeu' : ''}${t.colonnes[p] >= t.taille ? ' pleine' : ''}` },
      h('span', { class: 'bd-chiffre' }, nom),
      Array.from({ length: t.taille }, (_, k) => h('span', { class: `bd-sablier${k < t.colonnes[p] ? ' coche' : ''}` })))));
}

// La zone de score d'un joueur, remplie par l'app : les trois sous-totaux, le total, les primes de couleur.
function zoneDeScore(detail, idJoueur, ids) {
  const solo = ids.length === 1;
  const d = cb.decompte(detail, idJoueur, ids);
  const primes = cb.primes(detail, ids);
  const phase = cb.temps(detail, solo).phase;
  const marquees = cb.marquees(detail, idJoueur);
  const sousTotaux = h('div', { class: 'bd-totaux' },
    PHASES.map((nom, p) => h('span', { class: 'bd-sous-total', 'aria-label': `Phase ${nom} : ${points(d.phases[p])}` }, h('span', { class: 'bd-chiffre' }, nom), h('span', { class: 'num' }, String(d.phases[p])))),
    h('span', { class: 'bd-sous-total total', 'aria-label': `Total : ${points(d.total)}` }, h('span', { class: 'bd-chiffre' }, 'Total'), h('span', { class: 'num' }, moins(d.total))));
  const couleurs = h('div', { class: 'bd-primes' }, TERRAINS.map((t) => {
    const cases = cb.cases(cb.duche(detail)).filter((c) => c.terrain === t.id);
    const faites = cases.filter((c) => marquees.has(c.i)).length;
    const mienne = primes[t.id][idJoueur] ?? 0;
    const prises = Object.values(primes[t.id]);
    // La grande prime n'est plus à prendre quand quelqu'un l'a eue (en solo : quand la phase III a commencé).
    const perdue = (rang) => (solo ? rang === 1 && phase === 2 : prises.includes(rang));
    const etat = (rang) => (mienne === rang ? ' gagnee' : (mienne || perdue(rang) ? ' partie' : ''));
    const dit = mienne ? `prime de ${points(PRIMES_COULEUR[t.id][mienne - 1])}` : `primes de ${PRIMES_COULEUR[t.id][0]} puis ${PRIMES_COULEUR[t.id][1]} points`;
    return h('span', { class: `bd-prime${faites === cases.length ? ' finie' : ''}`, 'data-terrain': t.id, 'aria-label': `${t.nom} : ${faites} sur ${cases.length}, ${dit}` },
      h('span', { class: 'bd-pastille num' }, `${faites}/${cases.length}`),
      h('span', { class: `bd-valeur num${etat(1)}` }, String(PRIMES_COULEUR[t.id][0])),
      h('span', { class: `bd-valeur num${etat(2)}` }, String(PRIMES_COULEUR[t.id][1])));
  }));
  const ligne = h('p', { class: 'bd-ligne num' }, `Départ ${d.depart} · Régions ${d.sommeRegions} · Ventes ${d.sommeVentes} · Primes ${d.sommeCouleurs}`);
  return h('div', { class: 'bd-score' }, sousTotaux, couleurs, ligne);
}

export function pageComptageBourgogneDes(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const solo = ids.length === 1;
  let detail = { ...cb.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  // Par joueur : la case touchée, en attente de son nombre.
  const vue = { id: ids[0], choisies: {} };
  let peindre = () => {};

  const choisie = () => {
    const i = vue.choisies[vue.id] ?? null;
    return i !== null && cb.valeurs(detail, vue.id, i).length ? i : null;
  };
  function choisir(id) { vue.id = id; peindre(); }

  async function appliquer(suite) {
    coups.noter(detail);
    detail = suite;
    peindre();
    await enregistrer();
  }

  function lancer(n) {
    const suite = cb.lancer(detail, n, solo);
    if (!suite) { dire('Les trois phases sont jouées : la partie peut se terminer.'); return; }
    const avant = cb.temps(detail, solo);
    const t = cb.temps(suite, solo);
    const vendues = n === 2 ? ids.reduce((s, id) => s + cb.bonus(suite, id, solo).marchandise.vendues - cb.bonus(detail, id, solo).marchandise.vendues, 0) : 0;
    appliquer(suite);
    const fin = t.fini ? ' Dernière manche de la partie.' : (t.phase !== avant.phase ? ` Dernière manche de la phase ${PHASES[avant.phase]}.` : '');
    const vente = n === 2 ? (vendues ? ` Double : ${pluriel(vendues, 'marchandise vendue', 'marchandises vendues')}.` : ' Double : aucune marchandise à vendre.') : '';
    dire(`Manche ${t.manche}, phase ${PHASES[avant.phase]}.${vente}${fin}`);
  }

  async function retirerLancer() {
    if (!cb.temps(detail, solo).manche) { dire('Aucun lancer à retirer : touche « Manche » ou « Vente » à chaque lancer du dé Sablier.'); return; }
    if (!await confirmer({ titre: 'Retirer le dernier lancer ?', texte: 'Le dernier lancer du dé Sablier est effacé des colonnes du temps, avec la vente qu’il a pu déclencher.', action: 'Retirer', danger: false })) return;
    const suite = cb.retirerLancer(detail);
    if (suite) appliquer(suite);
  }

  function toucherDuche(evenement) {
    const i = caseTouchee(detail, evenement);
    if (i === undefined) { dire('Touche une case du duché, puis le nombre à y inscrire.'); return; }
    if (i === null) return;
    const plan = cb.plan(cb.duche(detail));
    const f = cb.feuille(detail, vue.id);
    const c = plan.cases[i];
    if (!f.coups.length && c.terrain === 'vert') {
      if (f.depart === i) return;
      vue.choisies[vue.id] = null;
      appliquer(cb.choisirDepart(detail, vue.id, i));
      dire(`Château de départ marqué : 1 point et un bonus (${bonusDe(c.bonus).nom.toLowerCase()}).`);
      return;
    }
    if (f.depart === null) { dire('Marque d’abord ton château de départ : touche un des quatre châteaux.'); return; }
    if (cb.marquees(detail, vue.id).has(i)) { dire('Case déjà remplie : la gomme retire le dernier coup.'); return; }
    if (!cb.valeurs(detail, vue.id, i).length) {
      dire(cb.motif(detail, vue.id, i, 0) === 'voisin' ? 'Cette case ne touche encore aucune case marquée.' : REFUS[c.terrain]);
      return;
    }
    vue.choisies[vue.id] = vue.choisies[vue.id] === i ? null : i;
    peindre();
  }

  function inscrire(n) {
    const i = choisie();
    if (i === null) { dire(cb.feuille(detail, vue.id).depart === null ? 'Marque d’abord ton château de départ : touche un des quatre châteaux.' : 'Touche d’abord la case à remplir.'); return; }
    const c = cb.plan(cb.duche(detail)).cases[i];
    const suite = cb.remplir(detail, vue.id, i, n);
    if (!suite) { dire(REFUS[c.terrain]); return; }
    const [avant, apres] = [cb.decompte(detail, vue.id, ids), cb.decompte(suite, vue.id, ids)];
    vue.choisies[vue.id] = null;
    appliquer(suite);
    const region = apres.regions.find((r) => r.cases.includes(i));
    const prime = apres.couleurs.find((p) => !avant.couleurs.some((q) => q.terrain === p.terrain));
    const t = terrainDe(c.terrain);
    const gain = c.terrain === 'vert' ? bonusDe(c.bonus).nom.toLowerCase() : (t.bonus ? bonusDe(t.bonus).nom.toLowerCase() : null);
    const messages = [];
    if (region) messages.push(`${t.un[0].toUpperCase()}${t.un.slice(1)} ${c.terrain === 'jaune' ? 'fini, compté double' : (['ville', 'mine'].includes(t.un) ? 'finie' : 'fini')} : ${points(region.points)}${gain ? `, bonus ${gain}` : ''}.`);
    if (prime) messages.push(`${terrainDe(prime.terrain).nom} : couleur finie, prime de ${points(prime.points)}.`);
    if (messages.length) dire(messages.join(' '));
  }

  function gommer() {
    const suite = cb.effacer(detail, vue.id);
    if (!suite) { dire('Rien à effacer sur ce duché.'); return; }
    vue.choisies[vue.id] = null;
    appliquer(suite);
  }
  function utiliser(b) {
    if (b.id === 'marchandise') { dire('Les marchandises se vendent seules au double sablier : 2 points et un argent chacune.'); return; }
    const suite = cb.utiliser(detail, vue.id, b.id);
    if (!suite) { dire(`Pas de bonus ${b.nom.toLowerCase()} à utiliser.`); return; }
    appliquer(suite);
    dire(USAGES[b.id]);
  }
  function prendreOuvrier() {
    const suite = cb.ouvrier(detail, vue.id);
    if (!suite) { dire(cb.feuille(detail, vue.id).depart === null ? 'Marque d’abord ton château de départ.' : 'Plus de cercle d’ouvrier libre sur la feuille.'); return; }
    appliquer(suite);
    dire('Rien à remplir : un ouvrier entouré.');
  }

  async function annuler() {
    const avant = coups.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    if (!correction && !cb.fin(p) && !await terminerAvantLaFin('La partie dure trois phases : elle finit quand les trois colonnes de sabliers sont cochées.')) return;
    await conclure({ idPartie, detail, resultat: cb.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const corps = h('main', { class: 'bd-corps' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = cb.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(totaux[id]), enTete: (id) => ids.length > 1 && totaux[id] === maxi && ids.some((i) => totaux[i] !== maxi), surChoix: choisir }));

        const fini = cb.temps(detail, solo).fini;
        const temps = h('div', { class: 'bd-temps' },
          colonnesDuTemps(detail, solo, retirerLancer),
          h('button', { class: `bd-lancer${fini ? ' eteint' : ''}`, type: 'button', 'aria-label': 'Un sablier : manche suivante', onclick: () => lancer(1) }, sablier(22), h('span', {}, 'Manche')),
          h('button', { class: `bd-lancer double${fini ? ' eteint' : ''}`, type: 'button', 'aria-label': 'Double sablier : manche suivante et vente des marchandises', onclick: () => lancer(2) }, h('span', { class: 'bd-deux' }, sablier(22), sablier(22)), h('span', {}, 'Vente')));

        const i = choisie();
        const permis = i === null ? [] : cb.valeurs(detail, vue.id, i);
        const pave = h('div', { class: 'bd-pave' },
          [1, 2, 3, 4, 5, 6].map((n) => h('button', { class: `bd-face${permis.includes(n) ? '' : ' eteint'}`, type: 'button', 'aria-label': `Inscrire ${n}`, onclick: () => inscrire(n) }, de(n, 30))));

        const b = cb.bonus(detail, vue.id, solo);
        const libres = cb.ouvriersLibres(detail, vue.id);
        const bonus = h('div', { class: 'bd-bonus' },
          BONUS.map((x) => h('button', { class: `bd-jeton${b[x.id].restants ? '' : ' vide'}`, type: 'button', 'data-bonus': x.id,
            'aria-label': `${x.pluriel} : ${b[x.id].restants} à utiliser, ${b[x.id].gagnes} gagné${b[x.id].gagnes > 1 ? 's' : ''}`, onclick: () => utiliser(x) },
          h('span', { class: 'bd-nb num' }, String(b[x.id].restants)), h('span', { class: 'bd-nom' }, x.pluriel))));
        const secours = h('div', { class: 'bd-secours' },
          h('button', { class: `bd-rien${libres > 0 ? '' : ' eteint'}`, type: 'button', 'aria-label': 'Rien à remplir : entourer un ouvrier', onclick: prendreOuvrier }, 'Rien à remplir : + 1 ouvrier'),
          h('button', { class: 'bd-gomme', type: 'button', 'aria-label': 'Effacer le dernier coup de ce duché', onclick: gommer }, icone('effacer', 24, 1.8)));

        const haut = corps.scrollTop;
        corps.replaceChildren(temps, ducheDessine(detail, vue.id, { choisie: i, surPlan: toucherDuche }), pave, secours, bonus, zoneDeScore(detail, vue.id, ids));
        corps.scrollTop = haut;

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && cb.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-bourgogne-des' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        corps,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : le duché de chacun et son décompte, du premier au dernier.
export function detailBourgogneDes(partie) {
  const detail = { ...cb.depart(), ...(partie.detail ?? {}) };
  const ids = partie.participants.map((p) => p.id);
  const solo = ids.length === 1;
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-bourgogne-des detail-lc detail-bd' },
    duPremierAuDernier(partie).map((p) => {
      const d = cb.decompte(detail, p.id, ids);
      const b = cb.bonus(detail, p.id, solo);
      const restes = BONUS.filter((x) => b[x.id].restants).map((x) => `${b[x.id].restants} ${(b[x.id].restants > 1 ? x.pluriel : x.nom).toLowerCase()}`);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        ducheDessine(detail, p.id),
        h('p', { class: 'pied num' }, `Phases : ${PHASES.map((nom, k) => `${nom} ${d.phases[k]}`).join(', ')}.`),
        h('p', { class: 'pied num' }, `Château de départ ${d.depart}, régions ${d.sommeRegions}, ventes ${d.sommeVentes}, primes de couleur ${d.sommeCouleurs}${d.couleurs.length ? ` (${d.couleurs.map((c) => `${terrainDe(c.terrain).nom.toLowerCase()} ${c.points}`).join(', ')})` : ''}.`),
        h('p', { class: 'pied num' }, `Bonus non utilisés : ${restes.length ? restes.join(', ') : 'aucun'}.`));
    }),
    h('p', { class: 'aide petit' }, 'Région finie : 1 point pour une case ; 4, 3 ou 2 pour deux cases selon la phase ; 8, 6 ou 4 pour trois ; 13, 10 ou 7 pour quatre ; double pour un pâturage. Marchandise vendue : 2 points.'));
}
