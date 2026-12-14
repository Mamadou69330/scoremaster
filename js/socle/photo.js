// Photo choisie sur le téléphone (joueur, boîte de jeu) : lue, ramenée à une taille raisonnable, puis enregistrée
// en carré, allégée, pour ménager le stockage. Le carré se choisit à la main (js/cadrage.js, étape 8) ; il était
// avant celui du centre de l'image. Rend une image « data:image/jpeg… » prête à enregistrer.

const TRAVAIL_MAX = 1600; // pixels sur le grand côté : de quoi zoomer quatre fois et garder une photo nette

// Lit une image choisie et la ramène à TRAVAIL_MAX pixels au plus : rend une toile (canvas) qu'on peut dessiner.
export async function lireImage(fichier) {
  if (!fichier || !/^image\//.test(fichier.type)) throw new Error('Ce fichier n’est pas une image.');
  const image = await chargerImage(fichier);
  const r = Math.min(1, TRAVAIL_MAX / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(image.width * r));
  toile.height = Math.max(1, Math.round(image.height * r));
  const dessin = toile.getContext('2d');
  dessin.imageSmoothingQuality = 'high';
  dessin.drawImage(image, 0, 0, toile.width, toile.height);
  image.close?.();
  return toile;
}

// Le carré « zone » ({ sx, sy, cote }, en pixels de l'image lue), enregistré en JPEG de cote × cote.
export function imageCarree(image, zone, cote = 256, qualite = 0.82) {
  const toile = document.createElement('canvas');
  toile.width = cote;
  toile.height = cote;
  const dessin = toile.getContext('2d');
  dessin.fillStyle = '#FFFFFF';
  dessin.fillRect(0, 0, cote, cote);
  dessin.imageSmoothingQuality = 'high';
  dessin.drawImage(image, zone.sx, zone.sy, zone.cote, zone.cote, 0, 0, cote, cote);
  return toile.toDataURL('image/jpeg', qualite);
}

async function chargerImage(fichier) {
  try {
    return await createImageBitmap(fichier, { imageOrientation: 'from-image' }); // respecte le sens de la prise de vue
  } catch {
    const adresse = URL.createObjectURL(fichier);
    try {
      const img = new Image();
      img.src = adresse;
      await img.decode();
      return img;
    } finally { URL.revokeObjectURL(adresse); }
  }
}

// Ouvre le choix d'une image (appareil photo ou photothèque sur iPhone) et rend le fichier choisi, ou null.
export function choisirFichier(accept) {
  return new Promise((resoudre) => {
    const champ = document.createElement('input');
    champ.type = 'file';
    champ.accept = accept;
    champ.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.append(champ);
    const fin = (fichier) => { champ.remove(); resoudre(fichier ?? null); };
    champ.addEventListener('change', () => fin(champ.files?.[0]), { once: true });
    champ.addEventListener('cancel', () => fin(null), { once: true });
    champ.click();
  });
}
