// Statistiques, recalculées à partir de l'historique et jamais stockées. Fonctions pures,
// testées dans tests/statistiques.test.js.
//
// Décisions de Yanis : une partie abandonnée compte comme jouée, sans vainqueur ni record ;
// la victoire d'une équipe est créditée à chacun de ses membres. La partie en cours ne compte nulle part.

const jouee = (p) => p.etat === 'terminee' || p.etat === 'abandonnee';
const terminee = (p) => p.etat === 'terminee';
const dateDe = (p) => p.fin ?? p.debut;
const ordre = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const participantDe = (partie, joueur) => partie.participants.find((x) => x.joueurs.includes(joueur)) ?? null;
const gagne = (partie, participant) => terminee(partie) && partie.resultat.vainqueurs.includes(participant.id);

// Parties de l'historique (terminées ou abandonnées), filtrées par jeu et par joueur.
export function filtrerParties(parties, { jeu = null, joueur = null } = {}) {
  return parties.filter((p) => jouee(p) && (!jeu || p.jeu === jeu) && (!joueur || participantDe(p, joueur)));
}

export function bilanJoueur(parties, joueur) {
  const siennes = filtrerParties(parties, { joueur });
  const parJeu = new Map();
  let victoires = 0;
  for (const p of siennes) {
    const ligne = parJeu.get(p.jeu) ?? { jeu: p.jeu, parties: 0, victoires: 0 };
    ligne.parties += 1;
    if (gagne(p, participantDe(p, joueur))) { ligne.victoires += 1; victoires += 1; }
    parJeu.set(p.jeu, ligne);
  }
  return {
    parties: siennes.length,
    victoires,
    taux: siennes.length ? victoires / siennes.length : null,
    depuis: siennes.map((p) => p.debut).sort()[0] ?? null,
    parJeu: [...parJeu.values()].sort((a, b) => b.victoires - a.victoires || b.parties - a.parties || ordre(a.jeu, b.jeu)),
  };
}

// Bilan d'un joueur contre chacun des autres : parties terminées où ils jouaient l'un contre l'autre
// (pas dans la même équipe, pas en coopératif). Une victoire partagée donne un point à chacun.
export function faceAFace(parties, joueur, jeu = null) {
  const bilans = new Map();
  for (const p of filtrerParties(parties, { jeu, joueur })) {
    if (!terminee(p) || p.sens === 'commun') continue;
    const mien = participantDe(p, joueur);
    for (const autre of p.participants) {
      if (autre.id === mien.id) continue;
      for (const adversaire of autre.joueurs) {
        const b = bilans.get(adversaire) ?? { adversaire, moi: 0, lui: 0, ensemble: 0 };
        b.ensemble += 1;
        if (gagne(p, mien)) b.moi += 1;
        if (gagne(p, autre)) b.lui += 1;
        bilans.set(adversaire, b);
      }
    }
  }
  return [...bilans.values()].sort((a, b) => b.ensemble - a.ensemble || ordre(a.adversaire, b.adversaire));
}

// Records d'un jeu et classement de ceux qui y gagnent le plus. « sens » est celui du jeu.
export function recordsJeu(parties, jeu, sens) {
  const jouees = filtrerParties(parties, { jeu }).sort((a, b) => ordre(dateDe(a), dateDe(b)));
  const finies = jouees.filter(terminee);
  const lignes = []; // un score par participant, ou un seul par partie coopérative
  for (const p of finies) {
    if (p.sens === 'commun') {
      lignes.push({ score: p.resultat.scores[p.participants[0].id], joueurs: p.participants.flatMap((x) => x.joueurs), partie: p.id, date: dateDe(p) });
    } else {
      for (const x of p.participants) lignes.push({ score: p.resultat.scores[x.id], joueurs: [...x.joueurs], partie: p.id, date: dateDe(p) });
    }
  }
  const mieux = (a, b) => (sens === 'bas' ? a.score < b.score : a.score > b.score);
  let meilleur = null;
  let pire = null;
  for (const l of lignes) {
    if (!meilleur || mieux(l, meilleur)) meilleur = l;
    if (!pire || mieux(pire, l)) pire = l;
  }
  const gagnants = new Map();
  for (const p of jouees) {
    for (const x of p.participants) {
      for (const joueur of x.joueurs) {
        const g = gagnants.get(joueur) ?? { joueur, victoires: 0, parties: 0 };
        g.parties += 1;
        if (gagne(p, x)) g.victoires += 1;
        gagnants.set(joueur, g);
      }
    }
  }
  return {
    parties: jouees.length,
    terminees: finies.length,
    meilleur,
    pire,
    moyenne: lignes.length ? lignes.reduce((s, l) => s + l.score, 0) / lignes.length : null,
    gagnants: [...gagnants.values()].sort((a, b) => b.victoires - a.victoires || a.parties - b.parties || ordre(a.joueur, b.joueur)),
  };
}

// Jeux les plus joués, avec la date de la dernière partie de chacun.
export function frequence(parties) {
  const parJeu = new Map();
  for (const p of filtrerParties(parties)) {
    const f = parJeu.get(p.jeu) ?? { jeu: p.jeu, parties: 0, derniere: dateDe(p) };
    f.parties += 1;
    if (dateDe(p) > f.derniere) f.derniere = dateDe(p);
    parJeu.set(p.jeu, f);
  }
  return [...parJeu.values()].sort((a, b) => b.parties - a.parties || ordre(b.derniere, a.derniere) || ordre(a.jeu, b.jeu));
}
