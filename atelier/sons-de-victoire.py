# Atelier des sons de victoire (fête de fin de partie). Ne fait pas partie de l'app.
# Recoupe les enregistrements d'origine à la durée de la fête : mêmes départs et mêmes niveaux que les sons de 2,35 s
# validés par Yanis, une seconde de plus (demande du 11 décembre 2026, quand la fête est passée de 2 à 3 secondes).
#
# Usage : python3 atelier/sons-de-victoire.py DOSSIER_DES_SOURCES DOSSIER_DE_SORTIE
#   DOSSIER_DES_SOURCES : les enregistrements d'origine (fichiers du projet), passés en mono 44 100 Hz et nommés comme
#   dans SOURCES ci-dessous (ffmpeg -i origine -ac 1 -ar 44100 -c:a pcm_f32le nom.wav).
# Il faut ffmpeg, numpy et scipy. Les passages et les dosages sont notés dans sons/LICENCES.txt.
# Deux sons ne sont pas refaits ici : artifice (la source « Fireworks » n'est pas dans le projet) et carillon
# (l'enregistrement ne dure que 2,6 s : il est déjà pris presque en entier).
import subprocess, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 44100
DUREE = 3.35      # secondes : la fête dure 3 s, puis 0,45 s de fondu
ENTREE = 0.02     # fondu d'entrée
SORTIE = 0.45     # fondu de sortie
PLAFOND = 0.80    # crête visée pour le son une fois décodé, comme pour les sons de 2,35 s
MP3 = 0.95        # l'encodage MP3 (libmp3lame, 96 kbit/s) rend le son à 95 % de son niveau : on compense avant d'encoder
# Les gains des recettes sont ceux mesurés sur les sons de 2,35 s une fois décodés (niveau du fichier livré / niveau de la source).

# nom du fichier de source (sans .wav) → enregistrement d'origine
SOURCES = {
    'applause': 'Applause from 40 people 2 (3518)', 'cheers': 'storegraphic-crowd-cheers-314919', 'train': 'Hiss of steam train 1 (0227)',
    'coins': 'Coins 1 (0193)', 'rowing': 'Rowing slowly (1514)', 'forest': 'Forest (0100)', 'birds': 'Awakening birds (0222)',
    'cobra': 'Ac cobra engine (0534)', 'skid': 'Screeching tires 1 (2368)', 'rocket': 'jci21-rocket-launch-sfx-253937', 'gong': 'Gong very strong (1485)',
    'lion': 'pwlpl-powerful-lion-roar-...-444190', 'elephant': 'freesound_community-elephant-trumpets-growls-6047',
    'dragonroar': 'dragon-studio-epic-dragon-roar-364481', 'blowtorch': 'Blowtorch (0930)', 'thunder': 'Thunder 2 (3113)', 'bells': 'Bells of santa claus (0585)',
}

def lire(chemin):
    brut = subprocess.run(['ffmpeg', '-v', 'error', '-i', chemin, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(brut, dtype=np.float32).astype(np.float64)

def passage(x, debut, duree):
    a = int(round(debut * SR)); n = int(round(duree * SR))
    y = np.zeros(n); morceau = x[max(a, 0):max(a + n, 0)]; d = max(-a, 0); y[d:d + len(morceau)] = morceau
    return y

def fondus(x, entree=0.0, sortie=0.0):
    y = x.copy()
    if entree: n = int(entree * SR); y[:n] *= np.linspace(0, 1, n)
    if sortie: n = int(sortie * SR); y[-n:] *= np.linspace(1, 0, n)
    return y

def poser(piste, morceau, a):
    i = int(round(a * SR)); n = min(len(morceau), len(piste) - i)
    if n > 0: piste[i:i + n] += morceau[:n]

def limiter(x, plafond, tenue=0.02, lissage=0.08):
    """Limiteur sans retard : baisse le niveau autour des crêtes qui dépassent le plafond (réduction tenue, puis lissée)."""
    besoin = np.maximum(np.abs(x) / plafond, 1.0)
    autour = maximum_filter1d(besoin, size=2 * int(tenue * SR) + 1)
    return x / np.maximum(uniform_filter1d(autour, size=int(lissage * SR)), 1.0)

# Réglage du limiteur le plus proche du son de 2,35 s (mesuré) : les applaudissements gardent des crêtes plus vives.
TENUES = {'applaudissements': 0.005, 'foule': 0.005}

def recettes(s):
    """Chaque recette rend la liste de ses morceaux : (signal, instant de pose en secondes)."""
    L = DUREE
    return {
        'applaudissements': [(1.737 * passage(s['applause'], 1.75, L), 0)],
        'foule': [(0.338 * passage(s['cheers'], 1.35, L), 0), (0.7606 * passage(s['applause'], 1.75, L), 0)],
        # Le coup de sifflet ne dure qu'une seconde, puis retombe : deux coups pour tenir la durée.
        'train': [(0.534 * fondus(passage(s['train'], 0, 1.45), sortie=0.25), 0), (0.534 * fondus(passage(s['train'], 0, 2.0), entree=0.02), 1.35)],
        # Les deux coups de rame du son de 2,35 s, puis un troisième pris plus tôt dans l'enregistrement.
        'rames': [(1.310 * fondus(passage(s['rowing'], 57.09803, 2.45), sortie=0.2), 0), (1.0 * fondus(passage(s['rowing'], 51.0, 1.15), entree=0.15), 2.2)],
        'foret': [(3.359 * passage(s['forest'], 27.99803, L), 0)],
        'oiseaux': [(1.077 * passage(s['birds'], 24.59803, L), 0)],
        # La chute de pièces du son de 2,35 s (elle dure 1,9 s), puis une autre longue chute du même enregistrement.
        'pieces': [(7.766 * passage(s['coins'], 7.19803, 1.97), 0), (7.766 * fondus(passage(s['coins'], 11.95, 1.50), entree=0.03), 1.85)],
        # Moteur plus long ; le crissement part quand le bolide a passé le drapeau (vers 1,5 s dans la fête de 3 s).
        'bolide': [(0.2473 * fondus(passage(s['cobra'], 0.5, 2.2), sortie=0.6), 0), (0.345 * passage(s['skid'], 0, 2.15), 1.45)],
        'fusee': [(0.405 * passage(s['rocket'], 0, L), 0)],
        'gong': [(0.482 * passage(s['gong'], 0.05, L), 0)],
        # Le rugissement et le barrissement du son de 2,35 s, puis le grondement qui termine l'enregistrement du lion, remonté de 9 dB.
        'rugissement': [(0.1873 * fondus(passage(s['lion'], 0, 1.50), sortie=0.1), 0), (0.592 * fondus(passage(s['elephant'], 0.08, 1.05), entree=0.02, sortie=0.05), 1.28),
                        (0.53 * fondus(passage(s['lion'], 1.55, 1.14), entree=0.15, sortie=0.3), 2.2)],
        'dragon': [(0.192 * passage(s['dragonroar'], 0.10, L), 0), (0.854 * passage(s['blowtorch'], 2.75, L), 0)],
        'grelots': [(0.808 * passage(s['bells'], 0, L), 0)],
        'tonnerre': [(1.078 * passage(s['thunder'], 1.00, L), 0)],
    }

# Sortie en fondu plus longue pour le tonnerre : un second éclat arrive à 3 s, il ne doit pas claquer pendant que l'image s'efface.
SORTIES = {'tonnerre': 0.85}

def fabriquer(sources, sortie_dossier):
    s = {nom: lire(f'{sources}/{nom}.wav') for nom in SOURCES}
    for nom, morceaux in recettes(s).items():
        piste = np.zeros(int(DUREE * SR))
        for signal, instant in morceaux: poser(piste, signal, instant)
        piste = fondus(piste, entree=ENTREE, sortie=SORTIES.get(nom, SORTIE)) / MP3
        avant = np.abs(piste).max() * MP3
        piste = limiter(piste, PLAFOND / MP3, tenue=TENUES.get(nom, 0.02))
        piste = np.clip(limiter(piste, 0.86 / MP3, tenue=0.001, lissage=0.002), -0.92, 0.92)   # seconde passe, très brève : les dépassements qui restent
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f'{sortie_dossier}/{nom}.mp3'], input=piste.astype(np.float32).tobytes(), check=True)
        print(f'{nom}: crête {avant:.2f} avant le limiteur, {np.abs(piste).max() * MP3:.2f} après')

if __name__ == '__main__':
    fabriquer(sys.argv[1], sys.argv[2])
