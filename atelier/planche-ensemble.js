// Planche d'ensemble de l'étape 6 (planche.html) : une page de contrôle, hors de l'app, que Yanis survole avant la mise en ligne.
// Les 300 tuiles, les deux couleurs, le compteur et la scène de fête de chaque jeu ; la fête jouée est celle de l'app
// (js/ecrans/fete.js), dans le thème calculé par l'app (js/jeux/themes.js). Rien n'est enregistré.
import { svgDeVignette } from '../js/jeux/vignettes.js';
import { themeDuJeu } from '../js/jeux/themes.js';
import { planFete, FAMILLES_FETE } from '../js/socle/fete.js';
import { lancerFete, arreterFete } from '../js/ecrans/fete.js';
import { preparer } from '../js/socle/sons.js';

const SCENES = {
  confettis: 'Confettis', artifice: 'Feu d’artifice', liesse: 'Foule en liesse', train: 'Train', vehicule: 'Bolide', vaisseau: 'Fusée',
  soleil: 'Lever de soleil', creature: 'Grande bête', dragon: 'Dragon', ver: 'Ver des sables', navire: 'Voilier', envol: 'Envol d’oiseaux',
  pieces: 'Pluie de pièces', feuilles: 'Chute de feuilles', lanternes: 'Lanternes', neige: 'Neige',
};
const COMPTEURS = {
  manches: 'Feuille de score, manche par manche', piste: 'Pavé d’ajout au fil de la partie', seuil: 'Boutons + et −, course à un seuil',
  categories: 'Tableau à lignes de score', commun: 'Score commun (coopératif)', total: 'Total de fin de partie',
};
const FAITS = ['skyjo', 'chateau-combo', 'skull-king', 'wizard', 'le-renard-des-bois', 'cat-in-the-box', 'non-merci', 'coloretto', 'scout', 'phase-10', 'les-cites-perdues',
  '7-wonders', 'kingdomino', 'les-aventuriers-du-rail', 'les-aventuriers-du-rail-europe', 'les-aventuriers-du-rail-scandinavie', 'citadelles', 'dominion',
  'yam-s-yahtzee', 'qwixx', 'tres-fute', 'king-of-tokyo', 'king-of-new-york', 'tarot', 'belote-coinche', 'bridge', 'tichu',
  'mille-bornes', 'rummikub', 'sushi-go', 'sushi-go-party'];
// Jeux signalés dans les deux listes du haut de la page (tuile moins réussie ou fiche plus fragile) : ils portent un point doré.
const A_REGARDER = ['Obsession', 'Pax Pamir', 'Lisboa', 'Hegemony',
  'Scythe', 'Glass Road', 'Forêt Mixte', 'Nidavellir', 'Teotihuacan', 'Terraforming Mars', 'Architectes du Royaume de l’Ouest', 'Alchimistes', 'Lorenzo', 'Paladins',
  'Pillards de la Mer du Nord', 'Champions of Midgard', 'On Mars', 'Revive', 'Darwin’s Journey', 'Hansa Teutonica', 'San Juan', 'The Gallerist', 'Notre Dame', 'My City',
  'Galaxy Trucker', 'Deep Sea Adventure', 'Small World', 'Canvas', 'Coimbra', 'SETI', 'Wyrmspan', 'Calico', 'Agricola : Terres d’Élevage', 'Charterstone',
  'Castles of Mad King Ludwig', 'Flamecraft', 'Dinosaur Island', 'Western Legends', 'Ascension', 'Quarriors', 'Project L', 'Marco Polo', 'Roll for the Galaxy',
  'Thurn und Taxis', 'Go', 'Biblios', 'Cascadia', 'Quadropolis', 'Twilight Struggle', 'Kemet', 'Crokinole', 'Guillotine', 'Arboretum', 'Ingenious', 'Gloom'];

const simple = (texte) => String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const $ = (id) => document.getElementById(id);
function h(balise, attributs = {}, ...enfants) {
  const e = document.createElement(balise);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (cle === 'style') Object.assign(e.style, valeur);
    else if (cle.startsWith('on')) e.addEventListener(cle.slice(2), valeur);
    else if (valeur !== false && valeur != null) e.setAttribute(cle, valeur === true ? '' : valeur);
  }
  e.append(...enfants.flat().filter((x) => x != null && x !== false));
  return e;
}

const [jeux, dessins] = await Promise.all(['donnees/catalogue.json', 'donnees/vignettes.json'].map((u) => fetch(u).then((r) => r.json())));
const marques = A_REGARDER.map(simple);
const introuvables = new Set(marques);
for (const jeu of jeux) {
  jeu.theme2 = themeDuJeu(jeu);
  jeu.scene = planFete(jeu.theme2.fete).scene;
  const nom = simple(jeu.nom);
  const marque = nom === 'terraforming mars expedition ares' ? null : marques.find((m) => nom === m || nom.startsWith(`${m} `));
  if (marque) { jeu.aRegarder = true; introuvables.delete(marque); }
  jeu.surMesure = !jeu.source;
}
if (introuvables.size) console.warn('Planche : jeux signalés introuvables dans le catalogue :', [...introuvables].join(', '));

// --- Filtres ---
let filtre = 'tous';
const FILTRES = [
  { id: 'tous', nom: 'Tous', test: () => true },
  { id: 'a-regarder', nom: 'À regarder', test: (j) => j.aRegarder },
  { id: 'sur-mesure', nom: 'Écrans sur mesure', test: (j) => j.surMesure },
  ...FAMILLES_FETE.map((f) => ({ id: `scene-${f}`, nom: SCENES[f], test: (j) => j.scene === f })),
];
function poserFiltres() {
  $('pl-filtres').replaceChildren(...FILTRES.map((f) => h('button', {
    class: 'pl-puce', type: 'button', 'aria-pressed': String(f.id === filtre),
    onclick: () => { filtre = f.id; poserFiltres(); poserGrille(); window.scrollTo({ top: $('pl-filtres').parentElement.offsetTop, behavior: 'instant' }); },
  }, f.nom, h('small', {}, String(jeux.filter(f.test).length)))));
}

// --- Grille ---
function tuile(jeu) {
  const fiche = jeu.theme ?? {};
  const b = h('button', { class: 'pl-tuile', type: 'button', 'data-id': jeu.id, 'aria-label': `${jeu.nom}, fête : ${SCENES[jeu.scene]}`, onclick: () => ouvrir(jeu) });
  b.innerHTML = svgDeVignette(dessins[jeu.id]);
  b.append(
    ...(jeu.aRegarder ? [h('span', { class: 'pl-point', title: 'À regarder' })] : []),
    h('span', { class: 'pl-nom' }, jeu.nom),
    h('span', { class: 'pl-bas' }, h('i', { style: { background: fiche.fond ?? jeu.couleur } }), h('i', { style: { background: fiche.accent ?? '#F2C14E' } }), h('span', {}, SCENES[jeu.scene])),
  );
  return b;
}
function poserGrille() {
  const choisis = jeux.filter(FILTRES.find((f) => f.id === filtre).test);
  $('pl-grille').replaceChildren(...choisis.map(tuile));
  $('pl-compte').textContent = choisis.length === jeux.length ? `${jeux.length} jeux, de A à Z.` : `${choisis.length} jeux sur ${jeux.length}.`;
}

// --- Fiche d'un jeu, dans son thème ---
const carte = (titre, ...contenu) => h('div', { class: 'pl-carte' }, h('h3', {}, titre), ...contenu);
function compteur(jeu) {
  if (FAITS.includes(jeu.id)) return 'Écran sur mesure, déjà fait.';
  if (jeu.surMesure) return 'Écran sur mesure prévu à l’étape 7. En attendant : total de fin de partie, thème provisoire.';
  const seuil = jeu.seuil == null ? '' : typeof jeu.seuil === 'object'
    ? ` Seuil selon la tablée : ${Object.entries(jeu.seuil).map(([n, v]) => `${v} ${n === 'defaut' ? 'sinon' : `à ${n}`}`).join(', ')}.`
    : ` Seuil : ${jeu.seuil}.`;
  const manches = jeu.nbManches ? ` ${jeu.nbManches} manches.` : '';
  return `${COMPTEURS[jeu.gabarit ?? 'total']}.${seuil}${manches}${jeu.sens === 'bas' ? ' Le score le plus bas gagne.' : ''}`;
}
let ouvert = null;
function ouvrir(jeu) {
  const t = jeu.theme2;
  const fiche = $('pl-fiche');
  const variables = { '--f-fond': t.fond, '--f-surface': t.surface, '--f-filet': t.filet, '--f-texte': t.texte, '--f-second': t.second, '--f-accent': t.accent ?? t.or ?? '#F2C14E', '--f-plein': t.plein ?? t.or ?? '#F2C14E', '--f-sur-plein': t.surPlein ?? '#1A1407' };
  for (const [cle, valeur] of Object.entries(variables)) fiche.style.setProperty(cle, valeur);
  $('pl-fiche-tete').style.backgroundImage = t.motif ?? 'none';
  const titre = $('pl-fiche-titre');
  titre.textContent = jeu.nom;
  titre.style.fontFamily = t.titre ?? '';
  titre.style.fontWeight = t.graisse ?? '700';
  const tablee = Array.isArray(jeu.joueurs) ? (jeu.joueurs[0] === jeu.joueurs[1] ? `${jeu.joueurs[0]} joueurs` : `${jeu.joueurs[0]} à ${jeu.joueurs[1]} joueurs`) : null;
  $('pl-fiche-sous').textContent = [jeu.categorie, jeu.annee, tablee, jeu.equipes ? 'par équipes' : null].filter(Boolean).join(' · ');
  const f = jeu.theme ?? {};
  $('pl-corps').replaceChildren(...[
    h('button', { class: 'pl-feter', type: 'button', onclick: () => { preparer({ victoire: planFete(t.fete).son }); lancerFete(t); } }, `Rejouer la fête : ${SCENES[jeu.scene]}`),
    jeu.aRegarder ? h('div', { class: 'pl-carte pl-fragile' }, h('h3', {}, 'À regarder'), h('p', {}, 'Ce jeu figure dans une des deux listes du haut de la planche (tuile moins réussie ou fiche plus fragile).')) : null,
    carte('Compteur', h('p', {}, compteur(jeu))),
    Array.isArray(jeu.lignes) && jeu.lignes.length ? carte(`Lignes de score (${jeu.lignes.length})`, h('p', {}, jeu.lignes.map((l) => l.nom).join(' · '))) : null,
    Array.isArray(jeu.rappel) && jeu.rappel.length ? carte('Rappel du décompte', h('ul', {}, jeu.rappel.map((l) => h('li', {}, l)))) : (jeu.decompte ? carte('Aide-mémoire (non vérifié)', h('p', {}, jeu.decompte)) : null),
    carte('Couleurs du jeu', h('div', { class: 'pl-couleurs' },
      h('span', {}, h('i', { style: { background: f.fond ?? jeu.couleur } }), `dominante ${f.fond ?? jeu.couleur}`),
      f.accent ? h('span', {}, h('i', { style: { background: f.accent } }), `vive ${f.accent}`) : h('span', {}, 'couleur vive : à choisir à l’étape 7')),
    h('p', { style: { marginTop: '8px' } }, `Fond ${t.clair ? 'clair' : 'sombre'} ; police de titre « ${f.police ?? 'bricolage'} »${f.motif ? ` ; motif « ${f.motif} »` : ''}.`)),
  ].filter(Boolean));
  fiche.classList.add('ouverte');
  fiche.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  ouvert = document.activeElement;
  $('pl-fermer').focus();
}
function fermer() {
  arreterFete();
  $('pl-fiche').classList.remove('ouverte');
  document.body.style.overflow = '';
  ouvert?.focus?.();
}
$('pl-fermer').addEventListener('click', fermer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });

poserFiltres();
poserGrille();
