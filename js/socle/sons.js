// Sons des outils de table : caractère « Bois », volume normal (choix de Yanis à l'étape 4).
// Tout est fabriqué par synthèse dans le téléphone : aucun fichier, aucune ressource tierce.
// Les sons respectent le mode silencieux de l'iPhone et l'interrupteur « Sons » de Réglages.
import { app } from '../contexte.js';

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

// Chaque son reçoit sa sortie et l'instant de départ. Durées : dés 0,6 s, pièce 0,75 s, tirage 1,6 s, fin 1,7 s.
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
