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

const DESSINS = {
  confettis: () => pluie(COULEURS.confettis),
  artifice: () => feu(),
  liesse: () => [pluie(COULEURS.liesse, 70), foule()],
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
