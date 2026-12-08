// Dépôt : toutes les données de l'app (joueurs, parties, favoris, images de tuiles, réglages).
// Testé dans tests/depot.test.js.
//
// Les données vivent en mémoire et chaque changement est écrit aussitôt dans le magasin
// (stockage.js sur le téléphone, magasin-memoire.js dans les tests). Si une écriture échoue,
// le changement reste en mémoire et « surErreur » prévient l'écran : la saisie n'est pas perdue.
//
// Clés du magasin : « meta », « reglages », « favoris », « joueur/<id> », « partie/<id> », « image/<id du jeu> ».
// Les écrans et les modules de jeu ne touchent jamais au magasin : ils passent par ce dépôt.
import { normaliser } from '../tri.js';
import { COULEURS_JOUEURS } from './theme.js';
import { SCHEMA, ErreurSocle, migrer, versSauvegarde } from './sauvegarde.js';

const REGLAGES_DEPART = { son: true, derniereSauvegarde: null };

function idAuHasard() {
  try { return crypto.randomUUID(); } catch { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; }
}

function versEntrees(donnees) {
  return [
    ['meta', { schema: SCHEMA }],
    ['reglages', donnees.reglages],
    ['favoris', donnees.favoris],
    ...donnees.joueurs.map((j) => [`joueur/${j.id}`, j]),
    ...donnees.parties.map((p) => [`partie/${p.id}`, p]),
    ...Object.entries(donnees.images).map(([jeu, image]) => [`image/${jeu}`, image]),
  ];
}

export async function ouvrirDepot(magasin, options = {}) {
  const { maintenant = () => new Date(), creerId = idAuHasard, surErreur = () => {} } = options;
  const joueurs = new Map();
  const parties = new Map();
  const images = new Map();
  let favoris = [];
  let reglages = { ...REGLAGES_DEPART };

  const erreur = (code, message) => new ErreurSocle(code, message);
  const instant = () => maintenant().toISOString();

  async function ecrire(cle, valeur) {
    try { await magasin.ecrire(cle, valeur); } catch (e) { surErreur(e); }
  }
  async function supprimer(cle) {
    try { await magasin.supprimer(cle); } catch (e) { surErreur(e); }
  }

  function charger(entrees) {
    joueurs.clear(); parties.clear(); images.clear();
    favoris = []; reglages = { ...REGLAGES_DEPART };
    let meta = null;
    for (const [cle, valeur] of entrees) {
      if (cle === 'meta') meta = valeur;
      else if (cle === 'reglages') reglages = { ...REGLAGES_DEPART, ...valeur };
      else if (cle === 'favoris') favoris = [...valeur];
      else if (cle.startsWith('joueur/')) joueurs.set(valeur.id, valeur);
      else if (cle.startsWith('partie/')) parties.set(valeur.id, valeur);
      else if (cle.startsWith('image/')) images.set(cle.slice(6), valeur);
    }
    return meta;
  }

  const parDate = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const donnees = () => ({
    joueurs: [...joueurs.values()].sort((a, b) => parDate(a.creeLe, b.creeLe) || parDate(a.id, b.id)),
    parties: [...parties.values()].sort((a, b) => parDate(a.debut, b.debut) || parDate(a.id, b.id)),
    favoris: [...favoris],
    images: Object.fromEntries([...images].sort((a, b) => parDate(a[0], b[0]))),
    reglages: { ...reglages },
  });

  const meta = charger(await magasin.tout());
  if (meta && meta.schema > SCHEMA) throw erreur('version-trop-recente', 'Les données viennent d’une version plus récente de ScoreMaster.');
  if (!meta) await ecrire('meta', { schema: SCHEMA });
  else if (meta.schema < SCHEMA) {
    const entrees = versEntrees(migrer(donnees(), meta.schema, SCHEMA));
    await magasin.remplacer(entrees);
    charger(entrees);
  }

  // ——— Joueurs ———

  const actifs = () => [...joueurs.values()].filter((j) => !j.archiveLe);
  const parNom = (a, b) => parDate(normaliser(a.nom), normaliser(b.nom)) || parDate(a.id, b.id);

  function nomValide(nom, saufId = null) {
    const propre = String(nom ?? '').trim().replace(/\s+/g, ' ');
    if (!propre) throw erreur('nom-vide', 'Il faut un nom.');
    const cle = normaliser(propre);
    if (actifs().some((j) => j.id !== saufId && normaliser(j.nom) === cle)) throw erreur('nom-pris', `Un joueur s’appelle déjà ${propre}.`);
    return propre;
  }

  function couleurLibre() {
    const prises = new Set(actifs().map((j) => j.couleur));
    return COULEURS_JOUEURS.find((c) => !prises.has(c)) ?? COULEURS_JOUEURS[actifs().length % COULEURS_JOUEURS.length];
  }

  async function poserJoueur(joueur) {
    joueurs.set(joueur.id, joueur);
    await ecrire(`joueur/${joueur.id}`, joueur);
    return joueur;
  }

  function joueurConnu(id) {
    const joueur = joueurs.get(id);
    if (!joueur) throw erreur('joueur-inconnu', 'Ce joueur n’existe pas.');
    return joueur;
  }

  // ——— Parties ———

  function partieConnue(id) {
    const partie = parties.get(id);
    if (!partie) throw erreur('partie-inconnue', 'Cette partie n’existe pas.');
    return partie;
  }

  async function poserPartie(partie) {
    parties.set(partie.id, partie);
    await ecrire(`partie/${partie.id}`, partie);
    return partie;
  }

  const partieEnCours = (jeu) => [...parties.values()].find((p) => p.jeu === jeu && p.etat === 'en-cours') ?? null;
  const dateDe = (p) => p.fin ?? p.debut;

  return {
    genre: magasin.genre,

    joueurs: () => actifs().sort(parNom),
    joueursArchives: () => [...joueurs.values()].filter((j) => j.archiveLe).sort(parNom),
    joueur: (id) => joueurs.get(id) ?? null,
    couleurLibre,

    async creerJoueur({ nom, couleur = null, photo = null }) {
      return poserJoueur({ id: creerId(), nom: nomValide(nom), couleur: couleur ?? couleurLibre(), photo, creeLe: instant(), archiveLe: null });
    },
    async modifierJoueur(id, changements) {
      const joueur = joueurConnu(id);
      const suite = { ...joueur };
      if ('nom' in changements) suite.nom = nomValide(changements.nom, id);
      if ('couleur' in changements) suite.couleur = changements.couleur;
      if ('photo' in changements) suite.photo = changements.photo;
      return poserJoueur(suite);
    },
    async archiverJoueur(id) {
      return poserJoueur({ ...joueurConnu(id), archiveLe: instant() });
    },
    async retablirJoueur(id) {
      const joueur = joueurConnu(id);
      nomValide(joueur.nom, id);
      return poserJoueur({ ...joueur, archiveLe: null });
    },

    // « Camille », « Camille et Hugo », « Camille, Hugo et Inès », ou le nom donné à l'équipe.
    nomParticipant(participant) {
      if (participant.nom) return participant.nom;
      const noms = participant.joueurs.map((id) => joueurs.get(id)?.nom ?? 'Joueur retiré');
      if (noms.length <= 1) return noms[0] ?? 'Joueur retiré';
      return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
    },

    parties: () => [...parties.values()].sort((a, b) => parDate(dateDe(b), dateDe(a)) || parDate(b.debut, a.debut)),
    partie: (id) => parties.get(id) ?? null,
    partieEnCours,
    partiesEnCours: () => [...parties.values()].filter((p) => p.etat === 'en-cours'),

    async lancerPartie({ jeu, sens, module, participants, detail = {} }) {
      if (partieEnCours(jeu)) throw erreur('partie-en-cours', 'Une partie est déjà en cours sur ce jeu.');
      if (!participants.length || participants.some((p) => !p.joueurs.length)) throw erreur('sans-participant', 'Il faut au moins un joueur.');
      participants.forEach((p) => p.joueurs.forEach(joueurConnu));
      return poserPartie({
        id: creerId(), jeu, sens, module, etat: 'en-cours', debut: instant(), fin: null,
        participants: participants.map((p, i) => ({ id: `p${i + 1}`, joueurs: [...p.joueurs], ...(p.nom ? { nom: p.nom } : {}) })),
        detail, resultat: null, note: '',
      });
    },
    async enregistrerSaisie(id, detail) {
      return poserPartie({ ...partieConnue(id), detail });
    },
    async terminerPartie(id, resultat) {
      const partie = partieConnue(id);
      if (partie.etat !== 'en-cours') throw erreur('partie-close', 'Cette partie est déjà close.');
      return poserPartie({ ...partie, etat: 'terminee', fin: instant(), resultat });
    },
    async abandonnerPartie(id) {
      const partie = partieConnue(id);
      if (partie.etat !== 'en-cours') throw erreur('partie-close', 'Cette partie est déjà close.');
      return poserPartie({ ...partie, etat: 'abandonnee', fin: instant(), resultat: null });
    },
    async corrigerPartie(id, detail, resultat) {
      const partie = partieConnue(id);
      if (partie.etat !== 'terminee') throw erreur('partie-ouverte', 'Seule une partie terminée se corrige.');
      return poserPartie({ ...partie, detail, resultat });
    },
    async noter(id, note) {
      return poserPartie({ ...partieConnue(id), note: String(note ?? '').trim() });
    },
    async supprimerPartie(id) {
      partieConnue(id);
      parties.delete(id);
      await supprimer(`partie/${id}`);
    },

    // Participants de la dernière partie de ce jeu, dans l'ordre de table, sans les joueurs archivés.
    derniereTablee(jeu) {
      const derniere = [...parties.values()].filter((p) => p.jeu === jeu).sort((a, b) => parDate(b.debut, a.debut))[0];
      if (!derniere) return null;
      const tablee = derniere.participants
        .map((p) => ({ joueurs: p.joueurs.filter((id) => joueurs.get(id) && !joueurs.get(id).archiveLe), ...(p.nom ? { nom: p.nom } : {}) }))
        .filter((p) => p.joueurs.length);
      return tablee.length ? tablee : null;
    },

    favoris: () => [...favoris],
    async basculerFavori(jeu) {
      const ajoute = !favoris.includes(jeu);
      favoris = ajoute ? [...favoris, jeu] : favoris.filter((id) => id !== jeu);
      await ecrire('favoris', favoris);
      return ajoute;
    },

    image: (jeu) => images.get(jeu) ?? null,
    async definirImage(jeu, image) {
      if (image) { images.set(jeu, image); await ecrire(`image/${jeu}`, image); }
      else { images.delete(jeu); await supprimer(`image/${jeu}`); }
    },

    reglages: () => ({ ...reglages }),
    async regler(changements) {
      reglages = { ...reglages, ...changements };
      await ecrire('reglages', reglages);
    },

    // Date de la plus ancienne donnée : sert au rappel de sauvegarde.
    premiereDonnee() {
      const dates = [...[...joueurs.values()].map((j) => j.creeLe), ...[...parties.values()].map((p) => p.debut)].filter(Boolean).sort();
      return dates[0] ?? null;
    },

    exporter: () => versSauvegarde(donnees(), maintenant()),
    // Remplacement complet par des données déjà contrôlées (lireSauvegarde). Rejette si l'écriture échoue : rien n'est alors changé.
    async importer(nouvelles) {
      const entrees = versEntrees(nouvelles);
      await magasin.remplacer(entrees);
      charger(JSON.parse(JSON.stringify(entrees)));
    },
  };
}
