// Ajuste l'en-tête d'un jeu à son titre, une fois la page posée (appelé par js/app.js) : un titre trop long pour sa
// ligne passe sur deux lignes plus petites, et le motif de droite s'efface là où le titre vient (js/socle/entete.js).
import { motifCache } from '../socle/entete.js';

function mesurer() {
  const entete = document.querySelector('.entete-jeu');
  const titre = entete?.querySelector('.titre');
  if (!titre || entete.offsetParent === null) return;
  titre.classList.remove('deux-lignes');
  if (titre.scrollWidth > titre.clientWidth + 1) titre.classList.add('deux-lignes');
  const texte = document.createRange();
  texte.selectNodeContents(titre);
  const droite = Math.max(0, ...[...texte.getClientRects()].map((r) => r.right));
  entete.style.setProperty('--motif-cache', `${motifCache(droite, document.documentElement.clientWidth)}px`);
}

// La police du jeu peut arriver après la page : on mesure aussitôt, puis quand elle est là.
export function ajusterEntete() {
  mesurer();
  if (document.fonts?.status === 'loading') document.fonts.ready.then(mesurer);
}
