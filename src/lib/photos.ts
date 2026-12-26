// Toutes les photos du site : un seul endroit pour le fichier, le texte alternatif et l'origine.
// Deux origines (voir IMAGES.md) :
//   - sans `credit` : image créée avec Gemini ;
//   - avec `credit` : vraie photo, licence Unsplash. L'auteur est cité dans les mentions légales, pas sous la photo.
import type { ImageMetadata } from 'astro';
import { P } from './textes.ts';

export interface Credit {
  auteur: string;
  /** Identifiant de la photo sur unsplash.com. */
  id: string;
}
export interface PhotoIllustration {
  src: ImageMetadata;
  alt: string;
  credit?: Credit;
}

const fichiers = import.meta.glob<{ default: ImageMetadata }>('../assets/**/*.jpg', { eager: true });
const A = P.images;
const photo = (nom: string, alt: keyof typeof A, credit?: Credit): PhotoIllustration => {
  const f = fichiers[`../assets/${nom}.jpg`];
  if (!f) throw new Error(`Photo absente : ${nom}.jpg`);
  return { src: f.default, alt: A[alt], ...(credit ? { credit } : {}) };
};
const web = (nom: string, alt: keyof typeof A, auteur: string, id: string) =>
  photo(`web/${nom}`, alt, { auteur, id });

const TOUTES = {
  // Images créées avec Gemini
  groupe: photo('groupe', 'groupe'),
  reseau: photo('reseau', 'reseau'),
  usine: photo('usine', 'usine'),
  baie: photo('baie', 'baie'),
  bureautique: photo('etage-1', 'bureautique'),
  appel: photo('etage-2', 'appel'),
  design: photo('etage-3', 'design'),
  colis: photo('etage-4', 'colis'),
  code: photo('etage-5', 'code'),
  graphique: photo('etage-6', 'graphique'),
  carte: photo('etage-8', 'carte'),
  tournage: photo('parcours-media', 'tournage'),
  armoire: photo('armoire-electrique', 'armoire'),
  salle: photo('salle-entreprise', 'salle'),
  robotProgramme: photo('robot-programme', 'robotProgramme'),
  robotRoues: photo('robot-roues', 'robotRoues'),
  reparationPc: photo('reparation-pc', 'reparationPc'),
  cleSecurite: photo('cle-securite', 'cleSecurite'),
  triTickets: photo('tri-tickets', 'triTickets'),
  mesureQualite: photo('mesure-qualite', 'mesureQualite'),
  // Vraies photos (Unsplash)
  tangerPlace: web('tanger-place', 'tangerPlace', 'Linda Gerbec', 'fNtAFyRi7es'),
  tangerNuit: web('tanger-nuit', 'tangerNuit', 'Raúl Cacho Oses', 'atwIEcpyeSM'),
  phare: web('phare', 'phare', 'Haitam Elkadiri', 'hFQuy3cyvT4'),
  graphiquesImprimes: web('graphiques-imprimes', 'graphiquesImprimes', 'Jakub Żerdzicki', '9PwLeZA-RGc'),
  casque: web('casque', 'casque', 'Petr Macháček', 'BeVGrXEktIk'),
  conversation: web('conversation', 'conversation', 'Sarah B', 'BJqzjxwQhK8'),
  croquis: web('croquis', 'croquis', 'Danae Paparis', 'x1EXurcH9gs'),
  montage: web('montage', 'montage', 'Adrian Hernandez', '7BcHkouw6Uc'),
  tabletteGraphiques: web('tablette-graphiques', 'tabletteGraphiques', 'Jakub Żerdzicki', 'ykgLX_CwtDw'),
  maquetteMobile: web('maquette-mobile', 'maquetteMobile', 'Glen Carrie', 'LHH6wkNBznk'),
  codeTelephone: web('code-telephone', 'codeTelephone', 'Andrey Matveev', 'CmodNbBxFXc'),
  cables: web('cables', 'cables', 'Albert Stoynov', 'yhJVLxcquEY'),
  soudure: web('soudure', 'soudure', 'Mariana B', 'MCKz5KGAmdQ'),
  brasRobot: web('bras-robot', 'brasRobot', 'Maria Teneva', 'xk9htrFBeAw'),
  tableauElectrique: web('tableau-electrique', 'tableauElectrique', 'Toolmash Expo', 'PkHf7BUWbtk'),
  ligneRobots: web('ligne-robots', 'ligneRobots', 'Simon Kadula', '8gr6bObQLOI'),
};
export type PhotoId = keyof typeof TOUTES;
export const PHOTOS: Readonly<Record<PhotoId, PhotoIllustration>> = TOUTES;

/** Les vraies photos, pour la page des crédits. */
export const PHOTOS_WEB = Object.values(PHOTOS).filter((p) => p.credit);

export function photoPar(id: string): PhotoIllustration {
  const p = PHOTOS[id as PhotoId];
  if (!p) throw new Error(`Photo inconnue : ${id}`);
  return p;
}
