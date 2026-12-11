// Sons des outils de table : caractère « Bois », volume normal (choix de Yanis à l'étape 4),
// fabriqués par synthèse dans le téléphone, sans fichier.
// Sons de victoire de la fête de fin de partie : de vrais enregistrements (dossier sons/), choisis par Yanis
// après avoir jugé les bruits fabriqués « pas convaincants ». Origine et licence de chacun : sons/LICENCES.txt.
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
// Les sons de victoire de la fête de fin de partie ne sont pas fabriqués : ce sont des enregistrements (plus bas).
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

// Enregistrements : un fichier par son de victoire, coupé à 2,35 s (la durée de la fête quand ils ont été coupés ; elle dure 3 s depuis le 11 décembre 2026, les sons n'ont pas été rallongés), mono, déjà mis au bon niveau.
const ENREGISTRES = {
  applaudissements: 'sons/applaudissements.mp3',
  foule: 'sons/foule.mp3',
  artifice: 'sons/artifice.mp3',
  train: 'sons/train.mp3',
  rames: 'sons/rames.mp3',
  oiseaux: 'sons/oiseaux.mp3',
  pieces: 'sons/pieces.mp3',
  foret: 'sons/foret.mp3',
  bolide: 'sons/bolide.mp3',
  fusee: 'sons/fusee.mp3',
  gong: 'sons/gong.mp3',
  rugissement: 'sons/rugissement.mp3',
  dragon: 'sons/dragon.mp3',
  tonnerre: 'sons/tonnerre.mp3',
  carillon: 'sons/carillon.mp3',
  grelots: 'sons/grelots.mp3',
};
const decodes = new Map(); // nom → promesse du son décodé (ou de null si le fichier manque : la fête reste alors muette)

function charger(nom) {
  if (!decodes.has(nom)) {
    decodes.set(nom, fetch(ENREGISTRES[nom])
      .then((reponse) => { if (!reponse.ok) throw new Error(`son ${nom} introuvable`); return reponse.arrayBuffer(); })
      .then((octets) => new Promise((ok, non) => { ctx.decodeAudioData(octets, ok, non)?.catch?.(() => {}); }))
      .catch(() => { decodes.delete(nom); return null; }));
  }
  return decodes.get(nom);
}

// Joue un enregistrement à l'instant « vise » de l'horloge du son. S'il finit de se charger après, il entre en cours
// de route : le son se termine toujours avec l'animation. Rend { annuler() }.
function jouerEnregistre(nom, vise) {
  const groupe = ctx.createGain();
  groupe.connect(sortie);
  let annule = false;
  let source = null;
  charger(nom).then((tampon) => {
    if (annule || !tampon) return;
    const retard = Math.max(0, ctx.currentTime - vise);
    if (retard > tampon.duration - 0.2) return;
    source = ctx.createBufferSource();
    source.buffer = tampon;
    source.connect(groupe);
    source.start(Math.max(vise, ctx.currentTime), retard);
  }).catch(() => { /* le son est un plus : jamais bloquant */ });
  return { annuler() { annule = true; try { source?.stop(); groupe.disconnect(); } catch { /* déjà coupé */ } } };
}

// Promesse tenue quand l'enregistrement est prêt à jouer (vérifications).
export const sonPret = (nom) => (ENREGISTRES[nom] && contexte() ? charger(nom) : Promise.resolve(null));

// Écarts, en secondes, entre les douze tics du tirage : l'écran s'en sert pour suivre le son.
export const PAS_TIRAGE = Array.from({ length: 12 }, (_, i) => 0.05 * 1.11 ** i);

// Joue un son tout de suite. Sans effet si les sons sont coupés ou si le téléphone ne sait pas en produire.
export function jouer(nom) {
  if (!actif() || !(SONS[nom] || ENREGISTRES[nom]) || !contexte()) return;
  try {
    if (ENREGISTRES[nom]) jouerEnregistre(nom, ctx.currentTime + 0.02);
    else SONS[nom](sortie, ctx.currentTime + 0.02);
  } catch { /* le son est un plus : jamais bloquant */ }
}

// Prépare le son pendant un toucher, pour qu'un son puisse être joué plus tard sans toucher (fin du minuteur).
// « victoire » : nom du son de victoire du jeu (planFete(...).son). Lui seul est chargé, pour qu'il parte sans retard
// à la fin de la partie : le téléphone ne décode pas les seize enregistrements pour en jouer un.
export function preparer({ victoire = null } = {}) {
  if (!actif() || !contexte()) return;
  if (victoire && ENREGISTRES[victoire]) charger(victoire);
}

// Programme un son dans « delai » secondes sur l'horloge du son elle-même : il part même si l'écran est occupé.
// Rend { annuler() }.
export function programmer(nom, delai) {
  if (!actif() || !(SONS[nom] || ENREGISTRES[nom]) || !contexte()) return { annuler() {} };
  try {
    if (ENREGISTRES[nom]) return jouerEnregistre(nom, ctx.currentTime + Math.max(0.02, delai));
    const groupe = ctx.createGain();
    groupe.connect(sortie);
    SONS[nom](groupe, ctx.currentTime + Math.max(0.02, delai));
    return { annuler() { try { groupe.gain.value = 0; groupe.disconnect(); } catch { /* déjà coupé */ } } };
  } catch {
    return { annuler() {} };
  }
}
