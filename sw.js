// Service worker de ScoreMaster : met tous les fichiers de l'app en cache pour qu'elle s'ouvre sans réseau.
//
// À CHAQUE LIVRAISON : changer VERSION (date du jour, puis un numéro), ici et dans js/ecrans/reglages.js (la version
// affichée ; tests/dates.test.js vérifie qu'elles sont égales). C'est ce changement qui fait proposer la mise à jour sur
// le téléphone (« Une nouvelle version est prête »).
// FICHIERS doit lister tous les fichiers de l'app : tests/hors-ligne.test.js le vérifie.
// Tous les chemins sont relatifs : sur GitHub Pages, l'app vit dans le sous-dossier /scoremaster/.
const VERSION = 'scoremaster-2026-12-14-1';
const FICHIERS = [
  './',
  'index.html',
  'manifest.json',
  'css/coquille.css',
  'css/jeux.css',
  'css/outils.css',
  'css/socle.css',
  'donnees/catalogue.json',
  'donnees/vignettes.json',
  'img/icone-180.png',
  'img/icone-192.png',
  'img/icone-512.png',
  'js/app.js',
  'js/cadrage.js',
  'js/contexte.js',
  'js/geste-retour.js',
  'js/navigation.js',
  'js/tri.js',
  'js/ui.js',
  'js/ecrans/chateau-combo.js',
  'js/ecrans/chateaux-de-bourgogne-des.js',
  'js/ecrans/commun-jeu.js',
  'js/ecrans/encore.js',
  'js/ecrans/fete.js',
  'js/ecrans/historique.js',
  'js/ecrans/jeu.js',
  'js/ecrans/joueurs.js',
  'js/ecrans/lignes.js',
  'js/ecrans/outils.js',
  'js/ecrans/paper-dungeons.js',
  'js/ecrans/partie.js',
  'js/ecrans/reglages.js',
  'js/ecrans/skyjo.js',
  'js/ecrans/plis-a-paris.js',
  'js/ecrans/skull-king.js',
  'js/ecrans/three-sisters.js',
  'js/ecrans/twilight-inscription.js',
  'js/ecrans/fute-commun.js',
  'js/ecrans/vraiment-tres-fute.js',
  'js/ecrans/clever-cubed.js',
  'js/ecrans/portefeuille.js',
  'js/ecrans/bareme.js',
  'js/ecrans/fleet-the-dice-game.js',
  'js/ecrans/fliptown.js',
  'js/ecrans/wizard.js',
  'js/ecrans/renard-des-bois.js',
  'js/ecrans/cat-in-the-box.js',
  'js/ecrans/lot-c-commun.js',
  'js/ecrans/non-merci.js',
  'js/ecrans/coloretto.js',
  'js/ecrans/7-wonders.js',
  'js/ecrans/aventuriers-du-rail.js',
  'js/ecrans/belote-coinche.js',
  'js/ecrans/bridge.js',
  'js/ecrans/citadelles.js',
  'js/ecrans/dominion.js',
  'js/ecrans/kingdomino.js',
  'js/ecrans/lot-d-commun.js',
  'js/ecrans/scout.js',
  'js/ecrans/phase-10.js',
  'js/ecrans/les-cites-perdues.js',
  'js/ecrans/lot-b-commun.js',
  'js/ecrans/king-of-tokyo.js',
  'js/ecrans/yams.js',
  'js/ecrans/qwinto.js',
  'js/ecrans/qwixx.js',
  'js/ecrans/tres-fute.js',
  'js/gabarits/total.js',
  'js/gabarits/regle.js',
  'js/gabarits/manches.js',
  'js/gabarits/piste.js',
  'js/gabarits/seuil.js',
  'js/gabarits/categories.js',
  'js/gabarits/recette.js',
  'js/gabarits/commun.js',
  'js/ecrans/gabarits.js',
  'js/ecrans/lot-e-commun.js',
  'js/ecrans/lot-f-commun.js',
  'js/ecrans/mille-bornes.js',
  'js/ecrans/next-station-london.js',
  'js/ecrans/rummikub.js',
  'js/ecrans/sushi-go.js',
  'js/ecrans/tarot.js',
  'js/ecrans/tichu.js',
  'js/ecrans/twilight-struggle.js',
  'js/ecrans/rajas-of-the-ganges.js',
  'js/jeux/chateau-combo.js',
  'js/jeux/chateaux-de-bourgogne-des.js',
  'js/jeux/three-sisters.js',
  'js/jeux/fleet-the-dice-game.js',
  'js/jeux/fliptown.js',
  'js/jeux/welcome-to-the-moon.js',
  'js/jeux/encore.js',
  'js/jeux/index.js',
  'js/jeux/vignettes.js',
  'js/jeux/motifs.js',
  'js/jeux/skyjo.js',
  'js/jeux/themes.js',
  'js/jeux/plis.js',
  'js/jeux/skull-king.js',
  'js/jeux/wizard.js',
  'js/jeux/renard-des-bois.js',
  'js/jeux/cat-in-the-box.js',
  'js/jeux/non-merci.js',
  'js/jeux/coloretto.js',
  'js/jeux/7-wonders.js',
  'js/jeux/aventuriers-du-rail.js',
  'js/jeux/bascule.js',
  'js/jeux/belote-coinche.js',
  'js/jeux/bridge.js',
  'js/jeux/citadelles.js',
  'js/jeux/dominion.js',
  'js/jeux/donnes.js',
  'js/jeux/kingdomino.js',
  'js/jeux/scout.js',
  'js/jeux/paper-dungeons.js',
  'js/jeux/twilight-inscription.js',
  'js/jeux/fute-commun.js',
  'js/jeux/vraiment-tres-fute.js',
  'js/jeux/clever-cubed.js',
  'js/jeux/portefeuille.js',
  'js/jeux/portefeuilles.js',
  'js/jeux/valeurs-communes.js',
  'js/jeux/bareme.js',
  'js/jeux/baremes.js',
  'js/jeux/partages.js',
  'js/jeux/singuliers.js',
  'js/jeux/phase-10.js',
  'js/jeux/les-cites-perdues.js',
  'js/jeux/king-of-tokyo.js',
  'js/jeux/mille-bornes.js',
  'js/jeux/next-station-london.js',
  'js/jeux/yams.js',
  'js/jeux/qwinto.js',
  'js/jeux/qwixx.js',
  'js/jeux/rajas-of-the-ganges.js',
  'js/jeux/rummikub.js',
  'js/jeux/sushi-go.js',
  'js/jeux/tarot.js',
  'js/jeux/tichu.js',
  'js/jeux/tres-fute.js',
  'js/jeux/twilight-struggle.js',
  'js/socle/cadrage.js',
  'js/socle/classement.js',
  'js/socle/dates.js',
  'js/socle/depot.js',
  'js/socle/fete.js',
  'js/socle/geste.js',
  'js/socle/hasard.js',
  'js/socle/magasin-memoire.js',
  'js/socle/minuteur.js',
  'js/socle/pave.js',
  'js/socle/photo.js',
  'js/socle/sauvegarde.js',
  'js/socle/sons.js',
  'js/socle/statistiques.js',
  'js/socle/stockage.js',
  'js/socle/theme.js',
  'polices/alfa-slab-one-latin-400-normal.woff2',
  'polices/almendra-latin-700-normal.woff2',
  'polices/bricolage-grotesque-latin-700-normal.woff2',
  'polices/grandstander-latin-800-normal.woff2',
  'polices/grenze-gotisch-latin-700-normal.woff2',
  'polices/instrument-sans-latin-wdth-normal.woff2',
  'polices/kaisei-decol-latin-700-normal.woff2',
  'polices/orbitron-latin-700-normal.woff2',
  'polices/pirata-one-latin-400-normal.woff2',
  'polices/playfair-display-latin-700-normal.woff2',
  'sons/applaudissements.mp3',
  'sons/artifice.mp3',
  'sons/bolide.mp3',
  'sons/carillon.mp3',
  'sons/dragon.mp3',
  'sons/foret.mp3',
  'sons/foule.mp3',
  'sons/fusee.mp3',
  'sons/gong.mp3',
  'sons/grelots.mp3',
  'sons/oiseaux.mp3',
  'sons/pieces.mp3',
  'sons/rames.mp3',
  'sons/rugissement.mp3',
  'sons/tonnerre.mp3',
  'sons/train.mp3',
];

// Installation : tout est téléchargé d'un coup, sans passer par le cache du navigateur.
self.addEventListener('install', (evenement) => {
  evenement.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))));
});

// Activation : les caches des versions précédentes sont effacés.
self.addEventListener('activate', (evenement) => {
  evenement.waitUntil((async () => {
    for (const nom of await caches.keys()) if (nom.startsWith('scoremaster-') && nom !== VERSION) await caches.delete(nom);
    await self.clients.claim();
  })());
});

// Une nouvelle version attend que Yanis touche « Mettre à jour ».
self.addEventListener('message', (evenement) => {
  if (evenement.data?.type === 'appliquer') self.skipWaiting();
});

// Lecture : le cache d'abord, le réseau seulement pour ce qui n'y est pas.
self.addEventListener('fetch', (evenement) => {
  const requete = evenement.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== self.location.origin) return;
  evenement.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const garde = await cache.match(requete, { ignoreSearch: true });
    if (garde) return garde;
    try {
      return await fetch(requete);
    } catch (erreur) {
      if (requete.mode === 'navigate') return (await cache.match('index.html')) ?? Response.error();
      throw erreur;
    }
  })());
});
