// Geste « retour » de l'iPhone, branché sur l'écran (la logique est dans js/socle/geste.js) : glisser du bord gauche
// vers la droite fait ce que fait le bouton de retour de la page ouverte (retour, quitter la partie en cours, fermer).
// Rien ne se passe sur un onglet, ni quand une feuille ou une fenêtre est ouverte, ni sur une zone qu'on peint au doigt.
import { nav } from './navigation.js';
import { h, icone } from './ui.js';
import { gesteRetour } from './socle/geste.js';

const REPOS = { suivi: false, avance: 0, pret: false };

export function brancherGesteRetour() {
  const geste = gesteRetour();
  const temoin = h('div', { class: 'geste-retour', 'aria-hidden': 'true' }, icone('retour', 22, 2.4));
  document.body.append(temoin);

  // Le bouton de retour de la page du dessus, s'il y en a une et que rien ne la recouvre.
  const cible = () => (nav.profondeur() && !document.querySelector('.voile, .voile-fenetre')
    ? [...document.querySelectorAll('#page [data-retour]')].at(-1) ?? null : null);
  // Une zone qui suit le doigt (bande à glisser, grille à peindre) garde ses gestes.
  const libre = (element) => {
    for (let e = element; e instanceof Element; e = e.parentElement) if (getComputedStyle(e).touchAction === 'none') return false;
    return true;
  };
  const peindre = (etat) => {
    temoin.style.setProperty('--avance', String(etat.avance));
    temoin.classList.toggle('suivi', etat.suivi && etat.avance > 0);
    temoin.classList.toggle('pret', etat.pret);
  };

  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || !cible() || !libre(e.target)) { geste.annule(); peindre(REPOS); return; }
    peindre(geste.debut(e.touches[0].clientX, e.touches[0].clientY));
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) { geste.annule(); peindre(REPOS); return; }
    peindre(geste.bouge(e.touches[0].clientX, e.touches[0].clientY));
  }, { passive: true });
  document.addEventListener('touchend', () => {
    const valide = geste.fin();
    peindre(REPOS);
    if (valide) cible()?.click();
  });
  document.addEventListener('touchcancel', () => { geste.annule(); peindre(REPOS); });
}
