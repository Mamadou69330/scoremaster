// Dates telles que l'app les affiche. Fonctions pures, testées dans tests/dates.test.js.
// Les libellés sont écrits ici plutôt que demandés au téléphone : ils ne varient pas d'un appareil à l'autre.

const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const minuit = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

// « sam. 5 déc. », avec l'année si ce n'est pas l'année en cours.
export function jourCourt(iso, maintenant = new Date()) {
  const d = new Date(iso);
  const jour = d.getDate() === 1 ? '1er' : String(d.getDate());
  const annee = d.getFullYear() === maintenant.getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${JOURS[d.getDay()]} ${jour} ${MOIS_COURTS[d.getMonth()]}${annee}`;
}

// « Décembre 2026 » : intertitre du journal.
export function moisAnnee(iso) {
  const d = new Date(iso);
  return `${majuscule(MOIS[d.getMonth()])} ${d.getFullYear()}`;
}

// « 2026-12 » : pour regrouper les parties par mois.
export function cleMois(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// « aujourd’hui », « hier », « il y a 3 jours », « il y a 2 mois », « il y a plus d’un an ».
export function ilYA(iso, maintenant = new Date()) {
  const jours = Math.round((minuit(maintenant) - minuit(new Date(iso))) / 86400000);
  if (jours <= 0) return 'aujourd’hui';
  if (jours === 1) return 'hier';
  if (jours < 60) return `il y a ${jours} jours`;
  if (jours < 365) return `il y a ${Math.floor(jours / 30)} mois`;
  return 'il y a plus d’un an';
}

// « 47 min », « 1 h 05 », « 2 h ».
export function duree(debutIso, finIso) {
  const minutes = Math.floor((new Date(finIso) - new Date(debutIso)) / 60000);
  if (minutes < 1) return 'moins d’une minute';
  if (minutes < 60) return `${minutes} min`;
  const reste = minutes % 60;
  return reste ? `${Math.floor(minutes / 60)} h ${String(reste).padStart(2, '0')}` : `${minutes / 60} h`;
}

// « mars 2026 ».
export function depuis(iso) {
  const d = new Date(iso);
  return `${MOIS[d.getMonth()]} ${d.getFullYear()}`;
}

// Version d'une livraison (« scoremaster-2026-12-14-1 », celle de sw.js) en toutes lettres : « version du 14 décembre 2026 » ;
// le numéro ne s'écrit qu'à partir de la deuxième livraison du jour.
export function versionLisible(version) {
  const m = /(\d{4})-(\d{2})-(\d{2})-(\d+)$/.exec(String(version));
  if (!m) return String(version);
  const [, annee, mois, jour, numero] = m.map(Number);
  return `version du ${jour === 1 ? '1er' : jour} ${MOIS[mois - 1]} ${annee}${numero > 1 ? `, n° ${numero}` : ''}`;
}
