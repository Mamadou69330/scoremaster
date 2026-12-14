// Cadrer une photo à la main (étape 8, finition choisie par Yanis le 13 décembre 2026) : la photo choisie s'ouvre
// dans une fenêtre ; on la fait glisser du doigt, on zoome à deux doigts (ou à la réglette, ou à la molette), puis
// « Utiliser la photo ». Un rond montre ce que gardera la pastille d'un joueur ; un carré, la tuile d'un jeu.
// Le calcul est dans js/socle/cadrage.js. La fenêtre est une « voile-fenetre » : le geste « retour » s'y tait.
import { h } from './ui.js';
import { lireImage, imageCarree } from './socle/photo.js';
import { cadrageInitial, deplacer, zoomer, zoneSource } from './socle/cadrage.js';

// cadrerPhoto(fichier, { cote, rond, titre }) → promesse : l'image cadrée (« data:image/jpeg… »), ou null si l'on
// annule. Lève une erreur si le fichier n'est pas une image lisible.
export async function cadrerPhoto(fichier, { cote = 256, rond = false, titre = 'Cadrer la photo' } = {}) {
  const image = await lireImage(fichier);
  const L = image.width;
  const H = image.height;
  const largeur = Math.max(180, Math.min(300, window.innerWidth - 88)); // la toile tient dans la fenêtre
  const marge = Math.round(largeur * 0.08); // un peu de photo visible autour du cadre, voilée
  const C = largeur - 2 * marge;
  const min = cadrageInitial(L, H, C).echelle;
  let k = cadrageInitial(L, H, C);

  return new Promise((resoudre) => {
    const retourFocus = document.activeElement;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    const toile = h('canvas', { class: 'cadrage-toile', width: String(Math.round(largeur * ratio)), height: String(Math.round(largeur * ratio)),
      role: 'img', 'aria-label': rond ? 'La photo, et le rond de la pastille' : 'La photo, et le carré de la tuile', style: { width: `${largeur}px`, height: `${largeur}px` } });
    const crayon = toile.getContext('2d');
    const reglette = h('input', { class: 'cadrage-reglette', type: 'range', min: '1', max: '4', step: '0.01', value: '1', 'aria-label': 'Zoom' });
    const annuler = h('button', { class: 'bouton-contour', type: 'button', onclick: () => fermer(null) }, 'Annuler');
    const valider = h('button', { class: 'bouton-plein', type: 'button', onclick: () => fermer(imageCarree(image, zoneSource(k, L, H, C), cote)) }, 'Utiliser la photo');
    const fenetre = h('div', { class: 'fenetre cadrage-fenetre', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, tabindex: '-1' },
      h('h2', {}, titre),
      h('p', {}, 'Fais glisser la photo ; deux doigts pour zoomer.'),
      toile,
      h('div', { class: 'cadrage-zoom' }, h('span', { 'aria-hidden': 'true' }, '−'), reglette, h('span', { 'aria-hidden': 'true' }, '+')),
      h('div', { class: 'fenetre-choix' }, annuler, valider));
    const voile = h('div', { class: 'voile-fenetre cadrage' }, fenetre);

    function dessiner() {
      crayon.setTransform(ratio, 0, 0, ratio, 0, 0);
      crayon.clearRect(0, 0, largeur, largeur);
      const lw = L * k.echelle;
      const lh = H * k.echelle;
      crayon.imageSmoothingQuality = 'high';
      crayon.drawImage(image, largeur / 2 + k.x - lw / 2, largeur / 2 + k.y - lh / 2, lw, lh);
      const forme = () => {
        crayon.beginPath();
        if (rond) crayon.arc(largeur / 2, largeur / 2, C / 2, 0, Math.PI * 2);
        else crayon.rect(marge, marge, C, C);
      };
      crayon.save(); // hors du cadre, la photo est voilée
      forme();
      crayon.rect(0, 0, largeur, largeur);
      crayon.fillStyle = 'rgba(0, 0, 0, 0.6)';
      crayon.fill('evenodd');
      crayon.restore();
      forme();
      crayon.lineWidth = 2;
      crayon.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      crayon.stroke();
      reglette.value = String(Math.round((k.echelle / min) * 100) / 100);
    }

    // Un doigt fait glisser ; deux doigts zooment autour de leur milieu et glissent ensemble.
    const doigts = new Map();
    let avant = null;
    const geometrie = () => {
      const p = [...doigts.values()];
      if (!p.length) return null;
      return { n: p.length, x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length,
        d: p.length >= 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
    };
    const depuisLeCentre = (x, y) => { const r = toile.getBoundingClientRect(); return [x - (r.left + r.width / 2), y - (r.top + r.height / 2)]; };
    toile.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { toile.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché : rien à capturer */ }
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      avant = geometrie();
    });
    toile.addEventListener('pointermove', (e) => {
      if (!doigts.has(e.pointerId)) return;
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = geometrie();
      if (avant && g && g.n === avant.n) {
        if (g.n >= 2 && avant.d > 0) k = zoomer(k, g.d / avant.d, ...depuisLeCentre(avant.x, avant.y), L, H, C);
        k = deplacer(k, g.x - avant.x, g.y - avant.y, L, H, C);
        dessiner();
      }
      avant = g;
    });
    const lacher = (e) => { doigts.delete(e.pointerId); avant = geometrie(); };
    toile.addEventListener('pointerup', lacher);
    toile.addEventListener('pointercancel', lacher);
    toile.addEventListener('wheel', (e) => {
      e.preventDefault();
      k = zoomer(k, Math.exp(-e.deltaY / 300), ...depuisLeCentre(e.clientX, e.clientY), L, H, C);
      dessiner();
    }, { passive: false });
    reglette.addEventListener('input', () => {
      k = zoomer(k, (min * Number(reglette.value)) / k.echelle, 0, 0, L, H, C);
      dessiner();
    });

    // Clavier d'un ordinateur : flèches pour glisser, + et - pour zoomer, Entrée, Échap. Rien ne passe au-dessous.
    const clavier = (e) => {
      e.stopImmediatePropagation();
      const pas = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
      if (pas && e.target !== reglette) { e.preventDefault(); k = deplacer(k, ...pas, L, H, C); dessiner(); return; }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); k = zoomer(k, 1.15, 0, 0, L, H, C); dessiner(); return; }
      if (e.key === '-') { e.preventDefault(); k = zoomer(k, 1 / 1.15, 0, 0, L, H, C); dessiner(); return; }
      if (e.key === 'Escape') { e.preventDefault(); fermer(null); return; }
      if (e.key === 'Enter' && e.target !== annuler) { e.preventDefault(); valider.click(); return; }
      if (e.key === 'Tab') {
        const cibles = [toile, reglette, annuler, valider];
        const i = cibles.indexOf(document.activeElement);
        e.preventDefault();
        cibles[(i + (e.shiftKey ? cibles.length - 1 : 1) + cibles.length) % cibles.length].focus();
      }
    };
    toile.tabIndex = 0;

    let fini = false;
    function fermer(resultat) {
      if (fini) return;
      fini = true;
      document.removeEventListener('keydown', clavier, true);
      voile.remove();
      if (retourFocus && document.body.contains(retourFocus)) retourFocus.focus({ preventScroll: true });
      resoudre(resultat);
    }

    document.addEventListener('keydown', clavier, true);
    document.body.append(voile);
    dessiner();
    valider.focus({ preventScroll: true });
  });
}
