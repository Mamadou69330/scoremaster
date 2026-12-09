// Sons des outils de table : caractère « Bois », volume normal (choix de Yanis à l'étape 4).
// Tout est fabriqué par synthèse dans le téléphone : aucun fichier, aucune ressource tierce.
// Les sons respectent le mode silencieux de l'iPhone et l'interrupteur « Sons » de Réglages.
import { app } from '../contexte.js';
import { SALVES, MONTEE } from './fete.js';

const VOLUME = 0.65;

let ctx = null;
let sortie = null;
let tampon = null;

const actif = () => app.depot?.reglages().son !== false;

// À appeler depuis un toucher : c'est lui qui autorise le son sur iPhone.
function contexte() {
  if (!ctx) {
    const Contexte = window.AudioContext ?? window.webkitAudioContext;
    if (!Contexte) return null;
    try {
      ctx = new Contexte();
      sortie = ctx.createGain();
      sortie.gain.value = VOLUME;
      const limite = ctx.createDynamicsCompressor();
      sortie.connect(limite);
      limite.connect(ctx.destination);
    } catch { ctx = null; return null; }
  }
  if (ctx.state !== 'running') ctx.resume?.().catch(() => {});
  return ctx;
}

function note(vers, f, t, d, forme, g) {
  const o = ctx.createOscillator();
  const a = ctx.createGain();
  o.type = forme;
  o.frequency.setValueAtTime(f, t);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(g, t + 0.008);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a); a.connect(vers);
  o.start(t); o.stop(t + d + 0.05);
}

function bruit(vers, t, d, f, q, g) {
  if (!tampon) {
    tampon = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const x = tampon.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  const filtre = ctx.createBiquadFilter();
  const a = ctx.createGain();
  s.buffer = tampon;
  filtre.type = 'bandpass'; filtre.frequency.value = f; filtre.Q.value = q;
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(filtre); filtre.connect(a); a.connect(vers);
  s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02);
}

// Note qui glisse d'une hauteur à une autre (sifflement d'une fusée, coup sourd qui retombe).
function glisse(vers, f1, f2, t, d, forme, g) {
  const o = ctx.createOscillator();
  const a = ctx.createGain();
  o.type = forme;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + d);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(g, t + 0.02);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a); a.connect(vers);
  o.start(t); o.stop(t + d + 0.05);
}

// Souffle tenu, qui monte puis retombe : la clameur d'une foule, autour de la hauteur f.
function clameur(vers, t, d, f1, f2, q, g) {
  bruit(vers, t, 0.01, f1, q, 0.0001); // fabrique le tampon de bruit s'il manque
  const s = ctx.createBufferSource();
  const filtre = ctx.createBiquadFilter();
  const a = ctx.createGain();
  s.buffer = tampon; s.loop = true;
  filtre.type = 'bandpass'; filtre.Q.value = q;
  filtre.frequency.setValueAtTime(f1, t);
  filtre.frequency.linearRampToValueAtTime(f2, t + d * 0.45);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(g, t + 0.3);
  a.gain.setValueAtTime(g, t + d * 0.5);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(filtre); filtre.connect(a); a.connect(vers);
  s.start(t, Math.random() * 0.3); s.stop(t + d + 0.05);
}

// Applaudissements : des dizaines de petits claquements, nourris au début puis qui s'éteignent.
function applaudir(vers, t, d, force) {
  const n = Math.round(d * 80);
  for (let i = 0; i < n; i++) {
    const x = Math.max(0, (i / n) * d + (Math.random() - 0.5) * 0.03);
    const enveloppe = Math.min(1, x / 0.2) * Math.min(1, (d - x) / 0.7);
    bruit(vers, t + x, 0.016 + Math.random() * 0.022, 900 + Math.random() * 1900, 1.2 + Math.random(), force * (0.2 + 0.8 * enveloppe) * (0.5 + Math.random() * 0.5));
  }
}

// Chaque son reçoit sa sortie et l'instant de départ. Durées : dés 0,6 s, pièce 0,75 s, tirage 1,6 s, fin 1,7 s.
// Sons de victoire (fête de fin de partie, js/socle/fete.js) : 2,4 s au plus, comme l'animation.
const SONS = {
  // Dés qui roulent sur une table : petits chocs de plus en plus espacés.
  des(vers, t) {
    [0, 0.07, 0.15, 0.21, 0.3, 0.42, 0.56].forEach((x, i) => {
      bruit(vers, t + x, 0.05, 1500 + Math.random() * 1500, 3, 0.9 - i * 0.07);
      note(vers, 150 + Math.random() * 70, t + x, 0.06, 'sine', 0.45);
    });
  },
  // Pièce lancée d'une pichenette, qui tourne puis retombe.
  piece(vers, t) {
    note(vers, 1400, t, 0.09, 'triangle', 0.5);
    for (let x = 0.09; x < 0.5; x += 0.06) bruit(vers, t + x, 0.02, 3200, 6, 0.3);
    note(vers, 210, t + 0.6, 0.13, 'sine', 0.8);
    bruit(vers, t + 0.6, 0.06, 900, 2, 0.7);
  },
  // Roue qui ralentit (douze tics), puis deux notes pour le résultat.
  tirage(vers, t) {
    let x = 0;
    for (const pas of PAS_TIRAGE) { note(vers, 700, t + x, 0.04, 'triangle', 0.4); bruit(vers, t + x, 0.02, 2400, 5, 0.25); x += pas; }
    note(vers, 523.25, t + x + 0.08, 0.22, 'triangle', 0.7);
    note(vers, 783.99, t + x + 0.24, 0.4, 'triangle', 0.7);
  },
  // Victoire, scène par défaut : une salle qui applaudit.
  applaudissements(vers, t) {
    applaudir(vers, t, 2.3, 1.3);
  },
  // Victoire en liesse : une foule joyeuse (clameur qui monte) et ses applaudissements.
  foule(vers, t) {
    clameur(vers, t, 2.3, 650, 950, 2.2, 0.55);
    clameur(vers, t + 0.05, 2.2, 1300, 1900, 3, 0.3);
    applaudir(vers, t, 2.3, 0.8);
  },
  // Feu d'artifice : chaque fusée siffle en montant, éclate d'un coup sourd puis crépite ; quelques applaudissements dessous.
  artifice(vers, t) {
    for (const salve of SALVES) {
      const depart = t + salve.depart;
      const eclat = depart + MONTEE;
      glisse(vers, 520, 1500, depart, MONTEE, 'sine', 0.1);
      glisse(vers, 120, 42, eclat, 0.42, 'sine', 0.55);
      bruit(vers, eclat, 0.3, 190, 0.7, 0.5);
      for (let k = 0; k < 20; k++) bruit(vers, eclat + 0.06 + Math.random() * 0.55, 0.012, 3500 + Math.random() * 3000, 5, 0.22);
    }
    applaudir(vers, t + 0.2, 2.1, 0.4);
  },
  // Trois fois trois coups secs.
  fin(vers, t) {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
      note(vers, 988, t + r * 0.62 + k * 0.13, 0.09, 'triangle', 0.8);
      bruit(vers, t + r * 0.62 + k * 0.13, 0.03, 2000, 4, 0.4);
    }
  },
};

// Écarts, en secondes, entre les douze tics du tirage : l'écran s'en sert pour suivre le son.
export const PAS_TIRAGE = Array.from({ length: 12 }, (_, i) => 0.05 * 1.11 ** i);

// Joue un son tout de suite. Sans effet si les sons sont coupés ou si le téléphone ne sait pas en produire.
export function jouer(nom) {
  if (!actif() || !SONS[nom] || !contexte()) return;
  try { SONS[nom](sortie, ctx.currentTime + 0.02); } catch { /* le son est un plus : jamais bloquant */ }
}

// Prépare le son pendant un toucher, pour qu'un son puisse être joué plus tard sans toucher (fin du minuteur).
export function preparer() {
  if (actif()) contexte();
}

// Programme un son dans « delai » secondes sur l'horloge du son elle-même : il part même si l'écran est occupé.
// Rend { annuler() }.
export function programmer(nom, delai) {
  if (!actif() || !SONS[nom] || !contexte()) return { annuler() {} };
  try {
    const groupe = ctx.createGain();
    groupe.connect(sortie);
    SONS[nom](groupe, ctx.currentTime + Math.max(0.02, delai));
    return { annuler() { try { groupe.gain.value = 0; groupe.disconnect(); } catch { /* déjà coupé */ } } };
  } catch {
    return { annuler() {} };
  }
}
