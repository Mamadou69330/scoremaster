// Fête de fin de partie – l'affichage. Les règles (déclenchement, durée, scène de chaque jeu) sont dans js/socle/fete.js.
// Un calque au premier plan, qui ne capte aucun toucher, puis qui s'efface. Tous les dessins sont faits pour l'app.
import { h } from '../ui.js';
import { programmer, preparer } from '../socle/sons.js';
import { themeDuJeu } from '../jeux/themes.js';
import { planFete, confettis, eclats, semis, lacher, SALVES, MONTEE, VIE } from '../socle/fete.js';

const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const px = (n) => `${Math.round(n)}px`;
const s = (n) => `${n.toFixed(2)}s`;

// Couleurs des confettis et des étincelles, par scène.
const COULEURS = {
  confettis: ['#F0685A', '#FFD24A', '#63D48A', '#6FC3F0', '#B58BF0', '#FF9A4A'],
  liesse: ['#2F6FD0', '#8A4FC2', '#3E9C55', '#D2402F', '#EDB92E', '#E7812A'], // les six blasons de l'écran de Château Combo
  artifice: ['#FFD24A', '#8FD3F4', '#63D48A', '#F0685A', '#FFFFFF'],           // les cartes de Skyjo
};

function pluie(couleurs, nombre = 140) {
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

// Un dessin qui traverse l'écran de gauche à droite pendant toute la fête (sa durée suit --f-duree, posée sur le calque).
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
    const boite = h('span', { class: 'oiseau', style: { left: `${(i * 37) % 70 - 8}%`, top: `${58 + ((i * 23) % 34)}%`, color: teintes[i % teintes.length], '--taille': (0.9 + ((i * 7) % 5) * 0.22).toFixed(2), 'animation-delay': s((i % 8) * 0.15) } });
    boite.innerHTML = OISEAU;
    return boite;
  });
}

// Pluie d'objets : mêmes trajectoires que les confettis, autre forme.
const chute = (classe, couleurs, nombre) => pluie(couleurs, nombre).map((e) => { e.classList.add(classe); return e; });

// --- Scènes de la fin de l'étape 6 : bolide, fusée, soleil, bête, dragon, ver des sables, lanternes, neige ---
// Classes en « f- ». La bête et le dragon prennent la couleur vive du jeu (--f-teinte) ; un liseré ivoire les détache du fond.

// Un dessin posé dans une boîte (un bloc qui ne défile pas).
function pose(classe, svg, style = {}) {
  const boite = h('div', { class: classe, style });
  boite.innerHTML = svg;
  return boite;
}
const HEX = /^#[0-9a-f]{6}$/i;
const teinte = (theme, secours) => (HEX.test(theme?.accent ?? '') ? theme.accent : secours);

// Bolide : une voiture de course vue de profil, roues qui tournent, traits de vitesse.
const BOLIDE = `<svg viewBox="-70 0 310 86" width="310" height="86">
  <g stroke="#F4F1E8" stroke-width="4" stroke-linecap="round" opacity="0.8"><path d="M-62 34h44M-44 48h36M-66 60h50"/></g>
  <path d="M6 26h30v7H26l-3 12h-9l-2-12H6z" fill="#1F2A44" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/>
  <path d="M10 62Q8 46 28 43l42-5Q92 18 128 18h22q28 2 46 22l26 6q12 4 10 16z" fill="#D2402F" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/>
  <path d="M96 25l32-3h22q16 2 28 16H92z" fill="#BFE3F5"/><path d="M134 22v16" stroke="#D2402F" stroke-width="4"/>
  <path d="M18 50h206" stroke="#F2C230" stroke-width="5"/><circle cx="122" cy="50" r="10" fill="#F4F1E8"/>
  <path d="M222 48l9 3v5h-9z" fill="#FFE9A8"/>
  <g fill="#10182C" stroke="#F4F1E8" stroke-width="2"><circle cx="58" cy="66" r="15"/><circle cx="186" cy="66" r="15"/></g>
  <g class="f-jante" fill="none" stroke="#F2C230" stroke-width="5" stroke-dasharray="6 6.57"><circle cx="58" cy="66" r="8"/><circle cx="186" cy="66" r="8"/></g>
</svg>`;

// Fusée : pointe en haut dans son dessin ; la boîte la couche dans le sens du vol.
const NAVETTE = `<svg viewBox="0 0 80 192" width="80" height="192">
  <g class="f-flamme"><path d="M26 126Q40 196 54 126z" fill="#FFB23E"/><path d="M33 126Q40 168 47 126z" fill="#FFF1B8"/></g>
  <g fill="#E0483A" stroke="#F4F1E8" stroke-width="2" stroke-linejoin="round" paint-order="stroke"><path d="M22 94L4 134l20-8z"/><path d="M58 94l18 40-20-8z"/></g>
  <path d="M40 4Q64 38 60 128H20Q16 38 40 4z" fill="#F4F1E8" stroke="#1F2A44" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M40 4q13 16 17 38H23Q27 20 40 4z" fill="#E0483A"/><path d="M20.4 104h39.2v9H20.2z" fill="#E0483A"/>
  <circle cx="40" cy="68" r="10.5" fill="#6FC3F0" stroke="#1F2A44" stroke-width="3.5"/><path d="M37 100h6v30h-6z" fill="#B5302C"/>
</svg>`;
const PLANETE = `<svg viewBox="0 0 110 70" width="110" height="70">
  <ellipse cx="55" cy="35" rx="50" ry="13" fill="none" stroke="#F4D9A0" stroke-width="5" transform="rotate(-16 55 35)"/>
  <circle cx="55" cy="35" r="24" fill="#E8894A"/><path d="M33 27q22 9 45-3M32 40q24 8 46 0" fill="none" stroke="#C96A30" stroke-width="5" stroke-linecap="round"/>
  <path d="M7.5 48.5q46 3 95.5-27" fill="none" stroke="#F4D9A0" stroke-width="5" stroke-linecap="round"/>
</svg>`;
const OR_ETOILES = ['#FFFFFF', '#FFFFFF', '#FFE9A8', '#BFE3F5'];
const ciel = (nombre = 60) => semis(nombre).map((e, i) => h('span', {
  class: 'f-etoile',
  style: { left: `${e.x.toFixed(1)}%`, top: `${e.y.toFixed(1)}%`, width: px(e.taille), height: px(e.taille), color: OR_ETOILES[i % OR_ETOILES.length], 'animation-delay': s(e.delai), 'animation-duration': s(e.periode) },
}));

// Soleil : douze rayons qui tournent autour du disque ; il se lève derrière les dunes.
const rayons = Array.from({ length: 12 }, (_, i) => `<path d="M150 6l13 58h-26z" transform="rotate(${i * 30} 150 150)"/>`).join('');
const ASTRE = `<svg viewBox="0 0 300 300" width="300" height="300">
  <g class="f-rayons" fill="#F7C948">${rayons}</g>
  <circle cx="150" cy="150" r="74" fill="#F2A93B"/><circle cx="150" cy="150" r="64" fill="#FFD86B"/><circle cx="132" cy="130" r="22" fill="#FFE9A8" opacity="0.7"/>
</svg>`;
const DUNES = `<svg viewBox="0 0 390 120" preserveAspectRatio="none" width="100%" height="100%">
  <path d="M0 56Q90 6 200 46t190-22v96H0z" fill="#D9A04A"/><path d="M0 92Q120 40 240 80t150-14v54H0z" fill="#B97A2E"/>
</svg>`;
const dunes = () => pose('f-dunes', DUNES);

// Bête : une grande créature à long cou qui surgit du bas de l'écran ; des empreintes traversent l'écran.
const COU = 'M150 330Q152 210 122 146Q102 100 80 86';
const BETE = `<svg viewBox="0 0 220 330" width="220" height="330">
  <g fill="#F4F1E8" stroke="#F4F1E8" stroke-width="7" stroke-linejoin="round"><path d="${COU}" fill="none" stroke-width="64" stroke-linecap="round"/><ellipse cx="66" cy="78" rx="40" ry="29"/><ellipse cx="40" cy="88" rx="27" ry="19"/></g>
  <g fill="#F2B33D" stroke="#F4F1E8" stroke-width="2.5" stroke-linejoin="round"><path d="M118 96l28-12-10 28z"/><path d="M142 150l30-6-14 28z"/><path d="M160 212l30 0-18 26z"/><path d="M170 276l30 4-20 24z"/></g>
  <g fill="var(--f-teinte)" stroke="var(--f-teinte)"><path d="${COU}" fill="none" stroke-width="57" stroke-linecap="round"/><ellipse cx="66" cy="78" rx="40" ry="29" stroke="none"/><ellipse cx="40" cy="88" rx="27" ry="19" stroke="none"/></g>
  <path d="M128 330Q132 222 104 160Q92 132 76 118" fill="none" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="16" stroke-linecap="round"/>
  <g fill="#10182C" opacity="0.28"><circle cx="150" cy="236" r="9"/><circle cx="160" cy="290" r="7"/><circle cx="136" cy="186" r="7"/><circle cx="92" cy="62" r="5"/></g>
  <circle cx="62" cy="68" r="10" fill="#FFFFFF"/><circle cx="58.5" cy="69" r="5" fill="#10182C"/><circle cx="22" cy="84" r="2.6" fill="#10182C"/>
  <path d="M20 96q20 10 44 2" fill="none" stroke="#10182C" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;
const EMPREINTE = '<svg viewBox="0 0 44 48" width="44" height="48"><ellipse cx="22" cy="32" rx="13" ry="11.5"/><ellipse cx="7" cy="16" rx="5" ry="6.5" transform="rotate(-22 7 16)"/><ellipse cx="17" cy="8" rx="5" ry="6.8"/><ellipse cx="28" cy="8" rx="5" ry="6.8"/><ellipse cx="38" cy="16" rx="5" ry="6.5" transform="rotate(22 38 16)"/></svg>';
// Huit pas, du bas à gauche vers le haut à droite, pied gauche puis pied droit.
const piste = () => Array.from({ length: 8 }, (_, i) => pose('f-empreinte', EMPREINTE, {
  left: `${6 + i * 8.5 + (i % 2 ? 9 : 0)}%`, top: `${80 - i * 8.6}%`, '--f-tour': `${i % 2 ? 34 : 14}deg`, 'animation-delay': s(0.05 + i * 0.3),
}));

// Dragon : vu de profil, il traverse le ciel ; l'aile bat, la gueule crache.
const QUEUE = 'M24 98Q56 70 98 98';
const ENCOLURE = 'M168 94Q198 74 224 64';
const DRAGON = `<svg viewBox="0 -22 360 198" width="360" height="198">
  <path class="f-aile f-aile-loin" d="M150 92L128 2q30 22 54 14q16 22 44 22q-22 30-52 54z"/>
  <g class="f-souffle"><path d="M284 62q36-14 72 6q-36 14-72 4z" fill="#FFB23E"/><path d="M286 64q22-6 44 3q-22 7-44 1z" fill="#FFF1B8"/></g>
  <g fill="#F4F1E8" stroke="#F4F1E8" stroke-width="6" stroke-linejoin="round"><path d="${QUEUE}" fill="none" stroke-width="20" stroke-linecap="round"/><path d="${ENCOLURE}" fill="none" stroke-width="27" stroke-linecap="round"/>
    <ellipse cx="130" cy="102" rx="52" ry="27"/><path d="M214 48q26-8 48 6l20 6q5 6-2 10l-30 7q-24 4-36-6z"/><path d="M26 90L2 84l14 22z"/><path d="M110 120l-8 22h13l5-16zM152 120l-6 22h13l5-16z"/></g>
  <g fill="#F4F1E8"><path d="M222 48l-14-24 26 18z"/><path d="M96 80l6-16 10 13zM122 74l8-16 8 15zM150 76l9-15 6 17z"/></g>
  <g fill="var(--f-teinte)" stroke="var(--f-teinte)"><path d="${QUEUE}" fill="none" stroke-width="14" stroke-linecap="round"/><path d="${ENCOLURE}" fill="none" stroke-width="21" stroke-linecap="round"/>
    <ellipse cx="130" cy="102" rx="52" ry="27" stroke="none"/><path d="M214 48q26-8 48 6l20 6q5 6-2 10l-30 7q-24 4-36-6z" stroke="none"/><path d="M26 90L2 84l14 22z" stroke="none"/><path d="M110 120l-8 22h13l5-16zM152 120l-6 22h13l5-16z" stroke="none"/></g>
  <ellipse cx="132" cy="114" rx="40" ry="11" fill="#FFFFFF" opacity="0.34"/>
  <circle cx="247" cy="57" r="5.2" fill="#FFFFFF"/><circle cx="248.5" cy="57.5" r="2.6" fill="#10182C"/><path d="M256 70l22-5" stroke="#10182C" stroke-width="2.6" stroke-linecap="round"/>
  <path class="f-aile" d="M128 96L72 -14q44 24 74 8q28 26 66 14q-22 50-58 88z" stroke="#F4F1E8" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>
</svg>`;

// Ver des sables : un grand ver annelé jaillit des dunes, gueule ronde bordée de dents.
const CORPS_VER = 'M100 340Q94 230 104 156Q110 104 100 66';
const dents = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const x = 100 + Math.cos(a) * 37;
  const y = 60 + Math.sin(a) * 21;
  return `<path d="M-5 0h10L0 13z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2((60 - y) * 3, 100 - x) * 180 / Math.PI - 90).toFixed(0)})"/>`;
}).join('');
const anneaux = [112, 150, 190, 232, 276, 318].map((y, i) => `<path d="M${61 - (i < 3 ? i : 0)} ${y}q42 18 84 0"/>`).join('');
const VER = `<svg viewBox="0 0 200 340" width="200" height="340">
  <path d="${CORPS_VER}" fill="none" stroke="#3A2010" stroke-width="94"/><path d="${CORPS_VER}" fill="none" stroke="#DDAA62" stroke-width="86"/>
  <path d="M74 340Q70 232 80 158Q86 112 80 84" fill="none" stroke="#F4D7A0" stroke-opacity="0.55" stroke-width="16"/>
  <g fill="none" stroke="#A8743A" stroke-width="4.5" stroke-linecap="round">${anneaux}</g>
  <ellipse cx="100" cy="60" rx="46" ry="29" fill="#F0CF96" stroke="#3A2010" stroke-width="4"/><ellipse cx="100" cy="60" rx="38" ry="22" fill="#3A1410"/><ellipse cx="100" cy="63" rx="20" ry="10" fill="#8A1C14"/>
  <g fill="#FFF8E6">${dents}</g>
</svg>`;

// Lanternes de papier : elles montent en se balançant, trois teintes.
const PAPIERS = [['#FFE9A8', '#F2933D', '#D8433A'], ['#FFF1C4', '#F2B33D', '#E0702A'], ['#FFD9C2', '#F0685A', '#B5302C']];
const lanternes = (nombre = 14) => lacher(nombre).map((l, i) => {
  const [coeur, papier, bord] = PAPIERS[i % PAPIERS.length];
  return h('span', { class: 'f-lanterne', style: { left: `${l.x.toFixed(1)}%`, '--f-taille': l.taille.toFixed(2), '--f-balance': px(l.balance), 'animation-delay': s(l.delai), 'animation-duration': s(l.duree) } },
    h('i', { style: { '--f-coeur': coeur, '--f-papier': papier, '--f-bord': bord, 'animation-delay': s(-l.delai) } }));
});

// Neige : des flocons ronds, quelques cristaux à six branches, et la neige qui s'amasse en bas.
const CRISTAL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.4 3.6L12 6l2.6-2.4M9.4 20.4L12 18l2.6 2.4M2.6 10.4l3.4-.9-.9-3.4M21.4 13.6l-3.4.9.9 3.4M2.6 13.6l3.4.9-.9 3.4M21.4 10.4l-3.4-.9.9-3.4"/></svg>';
// Il neige déjà quand la fête commence (délais négatifs : des flocons sont en cours de chute) et il neige encore au fondu.
const BLANCS = ['#FFFFFF', '#EAF4FF', '#D6E9FA'];
const neige = (nombre, cristal) => confettis(nombre).map((c, i) => {
  const boite = h('span', {
    class: `confetti ${cristal ? 'f-cristal' : `f-flocon${c.large ? ' large' : ''}`}`,
    style: { left: `${c.x.toFixed(1)}%`, background: cristal ? 'none' : BLANCS[i % BLANCS.length], '--derive': px(c.derive * 0.7), '--tours': `${(c.tours / 3).toFixed(2)}turn`, 'animation-delay': s(c.delai * 0.9 - 1.1), 'animation-duration': s(c.duree * 1.4) },
  });
  if (cristal) boite.innerHTML = CRISTAL;
  return boite;
});

const DESSINS = {
  confettis: () => pluie(COULEURS.confettis),
  artifice: () => feu(),
  liesse: () => [pluie(COULEURS.liesse, 122), foule()],
  train: () => [pluie(COULEURS.confettis, 64), h('div', { class: 'voie' }), defile('convoi', LOCOMOTIVE)],
  navire: () => [pluie(['#FFF5D6', '#8FD3F4', '#F0685A', '#EDB92E'], 52), defile('bateau', VOILIER), houle()],
  envol: () => [pluie(['#FFD24A', '#63D48A', '#F4F1E8'], 42), nuee()],
  pieces: () => chute('piece', ['#F2C14E', '#FFD86B', '#E0A82E'], 94),
  feuilles: () => chute('feuille', ['#63D48A', '#3E9C55', '#EDB92E', '#E7812A', '#B5302C'], 94),
  vehicule: () => [pluie(COULEURS.confettis, 52), h('div', { class: 'f-route' }), h('div', { class: 'f-damier' }), defile('f-bolide', BOLIDE)],
  vaisseau: () => [ciel(), pose('f-planete', PLANETE), pose('f-navette', NAVETTE)],
  soleil: () => [chute('f-paillette', ['#FFD86B', '#F7C948', '#FFE9A8'], 60), pose('f-astre', ASTRE), dunes()],
  creature: (theme) => [piste(), pose('f-bete', BETE, { '--f-teinte': teinte(theme, '#63D48A') })],
  dragon: (theme) => [chute('f-braise', ['#FFB23E', '#FF7A3A', '#FFE08A'], 60), pose('defile f-dragon', DRAGON, { '--f-teinte': teinte(theme, '#E0483A') })],
  ver: () => [chute('f-grain', ['#E8C080', '#D9A04A', '#F4D7A0'], 80), pose('f-ver', VER), dunes()],
  lanternes: () => lanternes(),
  neige: () => [neige(70, false), neige(10, true), h('div', { class: 'f-congere' }, h('i', {}), h('i', {}))],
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

// À appeler dans le toucher qui termine une partie : il autorise le son sur iPhone et charge le son de victoire de ce jeu, lui seul.
export function preparerFete(jeu) {
  preparer({ victoire: planFete(themeDuJeu(jeu)?.fete).son });
}

// Lance la fête du jeu dont voici le thème (sa couleur vive teinte la bête et le dragon) : le son d'abord, puis le calque, retiré après la durée commune et le fondu.
export function lancerFete(theme) {
  arreterFete();
  const plan = planFete(theme?.fete);
  const son = programmer(plan.son, 0);
  if (calme()) { enCours = { son, calque: null }; return; }
  const calque = h('div', { class: `fete fete-${plan.scene}`, 'aria-hidden': 'true', style: { '--fondu': `${plan.fondu}ms`, '--f-duree': `${plan.duree}ms` } }, DESSINS[plan.scene](theme));
  document.body.append(calque);
  enCours = {
    son, calque,
    fondre: setTimeout(() => calque.classList.add('fondu'), plan.duree),
    oter: setTimeout(() => { calque.remove(); if (enCours?.calque === calque) enCours = null; }, plan.duree + plan.fondu),
  };
}
