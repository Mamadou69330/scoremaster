// Fête de fin de partie – l'affichage. Les règles (déclenchement, durée, scène de chaque jeu) sont dans js/socle/fete.js.
// Un calque au premier plan, qui ne capte aucun toucher, puis qui s'efface. Tous les dessins sont faits pour l'app.
import { h } from '../ui.js';
import { programmer } from '../socle/sons.js';
import { planFete, confettis, eclats, SALVES, MONTEE, VIE } from '../socle/fete.js';

const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const px = (n) => `${Math.round(n)}px`;
const s = (n) => `${n.toFixed(2)}s`;

// Couleurs des confettis et des étincelles, par scène.
const COULEURS = {
  confettis: ['#F0685A', '#FFD24A', '#63D48A', '#6FC3F0', '#B58BF0', '#FF9A4A'],
  liesse: ['#2F6FD0', '#8A4FC2', '#3E9C55', '#D2402F', '#EDB92E', '#E7812A'], // les six blasons de l'écran de Château Combo
  artifice: ['#FFD24A', '#8FD3F4', '#63D48A', '#F0685A', '#FFFFFF'],           // les cartes de Skyjo
};

function pluie(couleurs, nombre = 80) {
  return confettis(nombre).map((c) => h('span', {
    class: `confetti${c.large ? ' large' : ''}`,
    style: { left: `${c.x.toFixed(1)}%`, background: couleurs[c.couleur % couleurs.length], '--derive': px(c.derive), '--tours': `${c.tours.toFixed(2)}turn`, 'animation-delay': s(c.delai), 'animation-duration': s(c.duree) },
  }));
}

function feu() {
  return SALVES.flatMap((salve, i) => {
    const couleur = COULEURS.artifice[i % COULEURS.artifice.length];
    const eclat = salve.depart + MONTEE;
    const etincelles = (n, rayon, classe) => eclats(n, rayon).map((e) => h('i', { class: classe, style: { '--dx': px(e.dx), '--dy': px(e.dy), 'animation-delay': s(eclat), 'animation-duration': s(VIE) } }));
    return [
      h('span', { class: 'fusee', style: { left: `${salve.x}%`, top: `${salve.y}%`, color: couleur, 'animation-delay': s(salve.depart), 'animation-duration': s(MONTEE) } }),
      h('span', { class: 'bouquet', style: { left: `${salve.x}%`, top: `${salve.y}%`, color: couleur } },
        h('i', { class: 'lueur', style: { 'animation-delay': s(eclat) } }),
        etincelles(22, 98, 'etincelle'),
        etincelles(12, 54, 'etincelle petite'),
        etincelles(10, 132, 'etincelle fine')),
    ];
  });
}

// Villageois et châtelains : petits personnages originaux (aucun personnage du jeu), bras levés.
const PEAUX = ['#F3CBA5', '#D9A066', '#8D5A3B'];
const COIFFES = {
  bonnet: (c) => `<path d="M14.5 20Q15 9 25 10.5Q34 12 33.5 20Z" fill="${c}"/>`,
  coiffe: () => '<path d="M13.5 26Q12.5 10.5 24 10.5Q35.5 10.5 34.5 26Q32 19.5 24 19.5Q16 19.5 13.5 26Z" fill="#FFF8E6"/>',
  couronne: () => '<path d="M15 18V8.5l4.5 4L24 6l4.5 6.5 4.5-4V18Z" fill="#EDB92E" stroke="#B9851A" stroke-width="1"/>',
  hennin: (c) => `<path d="M16.5 19L28 -4l4.5 22Z" fill="${c}"/><path d="M28 -4q9 6 8 20" fill="none" stroke="#FFF8E6" stroke-width="2.4" stroke-linecap="round"/>`,
};
function personnage({ coiffe, habit, accent = habit, peau = 0, robe = false, cape = null, taille = 1 }) {
  const corps = robe ? 'M11 66L18 35Q24 31 30 35L37 66Z' : 'M14.5 62L18 35Q24 31 30 35L33.5 62Z';
  const svg = `<svg viewBox="0 -6 48 78" width="${Math.round(60 * taille)}" height="${Math.round(97 * taille)}" aria-hidden="true">
    ${cape ? `<path d="M9 62L16 36Q24 30 32 36L39 62Z" fill="${cape}"/>` : ''}
    ${robe ? '' : '<path d="M18.5 60v8M29.5 60v8" stroke="#2A1A10" stroke-width="5" stroke-linecap="round"/>'}
    <path d="M18.5 38L8.5 22M29.5 38L39.5 22" stroke="${habit}" stroke-width="5.5" stroke-linecap="round"/>
    <circle cx="8" cy="20.5" r="3.4" fill="${PEAUX[peau]}"/><circle cx="40" cy="20.5" r="3.4" fill="${PEAUX[peau]}"/>
    <path d="${corps}" fill="${habit}"/>
    <path d="M16.6 47h14.8" stroke="${accent}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="9.2" fill="${PEAUX[peau]}"/>
    ${COIFFES[coiffe](accent)}
    <path d="M19.3 23.4q1.7-2.2 3.4 0M25.3 23.4q1.7-2.2 3.4 0" fill="none" stroke="#2A1A10" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M20 26.8q4 5.2 8 0Z" fill="#7C1414"/>
  </svg>`;
  const boite = h('span', { class: 'personnage' });
  boite.innerHTML = svg;
  return boite;
}
const COUR = [
  { coiffe: 'bonnet', habit: '#3E9C55', accent: '#8A5A2B', peau: 1 },
  { coiffe: 'hennin', habit: '#2F6FD0', accent: '#D8607A', peau: 0, robe: true },
  { coiffe: 'bonnet', habit: '#E7812A', accent: '#D2402F', peau: 2, taille: 0.74 },
  { coiffe: 'couronne', habit: '#D2402F', accent: '#EDB92E', peau: 0, cape: '#8A4FC2', taille: 1.08 },
  { coiffe: 'coiffe', habit: '#8A4FC2', accent: '#EDB92E', peau: 2, robe: true },
  { coiffe: 'bonnet', habit: '#8A5A2B', accent: '#2F6FD0', peau: 0, taille: 0.92 },
];
const foule = () => h('div', { class: 'cour' }, COUR.map((p, i) => {
  const e = personnage(p);
  e.style.setProperty('--rang', String(i));
  return e;
}));

// ——— Familles de scènes de l'étape 6 : des dessins originaux, simples, en aplats ———

// Un dessin qui traverse l'écran de gauche à droite pendant toute la fête.
function defile(classe, svg) {
  const boite = h('div', { class: `defile ${classe}` });
  boite.innerHTML = svg;
  return boite;
}

const LOCOMOTIVE = `<svg viewBox="0 0 330 96" width="330" height="96">
  <g class="fumee" fill="#F4F1E8"><circle cx="262" cy="14" r="9"/><circle cx="244" cy="8" r="7"/><circle cx="228" cy="12" r="5"/></g>
  <g fill="#B5302C" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"><rect x="6" y="38" width="82" height="34" rx="5"/><rect x="100" y="38" width="82" height="34" rx="5"/></g>
  <g fill="#FFE9A8"><rect x="16" y="46" width="14" height="12" rx="2"/><rect x="38" y="46" width="14" height="12" rx="2"/><rect x="60" y="46" width="14" height="12" rx="2"/><rect x="110" y="46" width="14" height="12" rx="2"/><rect x="132" y="46" width="14" height="12" rx="2"/><rect x="154" y="46" width="14" height="12" rx="2"/></g>
  <rect x="254" y="22" width="14" height="22" rx="2" fill="#2F6FD0" stroke="#F4F1E8" stroke-width="2.5" paint-order="stroke"/><path d="M194 72V28h34v14h58a14 14 0 0114 14v16z" fill="#2F6FD0" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/><rect x="250" y="18" width="22" height="7" rx="3" fill="#EDB92E"/>
  <rect x="202" y="34" width="18" height="14" rx="2" fill="#FFE9A8"/><path d="M300 72l22 8h-22z" fill="#EDB92E"/><rect x="88" y="58" width="12" height="5" fill="#1F2A44"/><rect x="182" y="58" width="12" height="5" fill="#1F2A44"/>
  <g fill="#10182C" stroke="#EDB92E" stroke-width="3"><circle cx="26" cy="76" r="9"/><circle cx="68" cy="76" r="9"/><circle cx="120" cy="76" r="9"/><circle cx="162" cy="76" r="9"/><circle cx="214" cy="74" r="12"/><circle cx="250" cy="76" r="9"/><circle cx="282" cy="76" r="9"/></g>
</svg>`;

const VOILIER = `<svg viewBox="0 0 200 170" width="200" height="170">
  <path d="M96 12v112" stroke="#5A3A1E" stroke-width="5" stroke-linecap="round"/>
  <path d="M102 18c34 22 54 54 60 96h-60z" fill="#FFF5D6"/><path d="M90 30C66 52 50 82 44 114h46z" fill="#F0685A"/><path d="M96 12l22 7-22 7z" fill="#EDB92E"/>
  <path d="M22 124h156l-18 30H44z" fill="#8A5A2B" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/><path d="M22 124h156l-4 8H27z" fill="#5A3A1E"/>
</svg>`;
const houle = () => h('div', { class: 'houle' }, h('i', {}), h('i', {}));

const OISEAU = '<svg viewBox="0 0 48 30" width="48" height="30"><path d="M2 14C9 1 19 1 24 12 29 1 39 1 46 14 37 10 30 12 27 20l6 6-9-3-9 3 6-6C18 12 11 10 2 14z" fill="currentColor"/></svg>';
function nuee() {
  const teintes = ['#F4F1E8', '#8FD3F4', '#FFD24A', '#F0685A', '#63D48A'];
  return Array.from({ length: 15 }, (_, i) => {
    const boite = h('span', { class: 'oiseau', style: { left: `${(i * 37) % 70 - 8}%`, top: `${58 + ((i * 23) % 34)}%`, color: teintes[i % teintes.length], '--taille': (0.9 + ((i * 7) % 5) * 0.22).toFixed(2), 'animation-delay': s((i % 8) * 0.12) } });
    boite.innerHTML = OISEAU;
    return boite;
  });
}

// Pluie d'objets : mêmes trajectoires que les confettis, autre forme.
const chute = (classe, couleurs, nombre) => pluie(couleurs, nombre).map((e) => { e.classList.add(classe); return e; });

const DESSINS = {
  confettis: () => pluie(COULEURS.confettis),
  artifice: () => feu(),
  liesse: () => [pluie(COULEURS.liesse, 70), foule()],
  train: () => [pluie(COULEURS.confettis, 36), h('div', { class: 'voie' }), defile('convoi', LOCOMOTIVE)],
  navire: () => [pluie(['#FFF5D6', '#8FD3F4', '#F0685A', '#EDB92E'], 30), defile('bateau', VOILIER), houle()],
  envol: () => [pluie(['#FFD24A', '#63D48A', '#F4F1E8'], 24), nuee()],
  pieces: () => chute('piece', ['#F2C14E', '#FFD86B', '#E0A82E'], 54),
  feuilles: () => chute('feuille', ['#63D48A', '#3E9C55', '#EDB92E', '#E7812A', '#B5302C'], 54),
};

let enCours = null;

// Arrête la fête tout de suite (on quitte l'écran de fin).
export function arreterFete() {
  if (!enCours) return;
  clearTimeout(enCours.fondre); clearTimeout(enCours.oter);
  enCours.son.annuler();
  enCours.calque?.remove();
  enCours = null;
}

// Lance la fête du jeu dont voici le thème : le son d'abord, puis le calque, retiré après la durée commune et le fondu.
export function lancerFete(theme) {
  arreterFete();
  const plan = planFete(theme?.fete);
  const son = programmer(plan.son, 0);
  if (calme()) { enCours = { son, calque: null }; return; }
  const calque = h('div', { class: `fete fete-${plan.scene}`, 'aria-hidden': 'true', style: { '--fondu': `${plan.fondu}ms` } }, DESSINS[plan.scene]());
  document.body.append(calque);
  enCours = {
    son, calque,
    fondre: setTimeout(() => calque.classList.add('fondu'), plan.duree),
    oter: setTimeout(() => { calque.remove(); if (enCours?.calque === calque) enCours = null; }, plan.duree + plan.fondu),
  };
}
