// Les domaines du catalogue : nom court et photo. L'ordre est celui de l'affichage.
import type { Public } from './data.ts';
import { cle } from './recherche.ts';

export interface Domaine {
  pub: Public;
  /** Nom exact du champ `pole` de data/formations.json. */
  pole: string;
  court: string;
  photo: string;
  cle: string;
}
const D = (pub: Public, pole: string, court: string, photo: string): Domaine => ({ pub, pole, court, photo, cle: cle(pole) });

export const DOMAINES: readonly Domaine[] = [
  D('p', 'Développement Web & Mobile', 'Développement web & mobile', 'code'),
  D('p', 'Data & Intelligence artificielle', 'Data & intelligence artificielle', 'tabletteGraphiques'),
  D('p', 'Systèmes, Réseaux & Cybersécurité', 'Réseaux & cybersécurité', 'reseau'),
  D('p', 'Design graphique & Vidéo', 'Design & vidéo', 'design'),
  D('p', 'Marketing digital & E-commerce', 'Marketing & e-commerce', 'tournage'),
  D('p', 'ServiceNow & ITIL', 'ServiceNow & ITIL', 'triTickets'),
  D('p', 'CRM & Relation client', 'CRM & relation client', 'appel'),
  D('p', 'Bureautique', 'Bureautique', 'bureautique'),
  D('p', 'ERP', 'ERP : Odoo et SAP', 'graphiquesImprimes'),
  D('p', 'Robotique & Systèmes embarqués', 'Robotique & embarqué', 'carte'),
  D('e', 'Qualité & HSE', 'Qualité & HSE', 'mesureQualite'),
  D('e', 'Lean & Amélioration continue', 'Lean & amélioration continue', 'ligneRobots'),
  D('e', 'Maintenance & Automatisme', 'Maintenance & automatisme', 'armoire'),
  D('e', 'Câblage & Production', 'Câblage & production', 'usine'),
  D('e', 'Logistique & Supply chain', 'Logistique & supply chain', 'colis'),
  D('e', 'ERP', 'ERP : SAP et Odoo', 'graphiquesImprimes'),
  D('e', 'Bureautique & Data', 'Bureautique & data', 'graphique'),
  D('e', 'Réseaux & Cybersécurité', 'Réseaux & cybersécurité', 'cleSecurite'),
  D('e', 'ServiceNow & ITIL', 'ServiceNow & ITIL', 'triTickets'),
  D('e', 'CRM & Relation client', 'CRM & relation client', 'casque'),
  D('e', 'IA en entreprise', 'IA en entreprise', 'tabletteGraphiques'),
  D('e', 'Management & Langues', 'Management & langues', 'conversation'),
];

export const domaines = (pub: Public): Domaine[] => DOMAINES.filter((d) => d.pub === pub);

export function domaineDe(f: { pub: Public; pole: string }): Domaine {
  const d = DOMAINES.find((x) => x.pub === f.pub && x.pole === f.pole);
  if (!d) throw new Error(`Domaine inconnu : ${f.pub} ${f.pole}`);
  return d;
}

/** Quelques fiches ont une photo plus juste que celle de leur domaine. */
const PHOTO_FICHE: Readonly<Record<string, string>> = {
  'helpdesk-it': 'reparationPc',
  'cybersecurity-ethical-hacking': 'cleSecurite',
  'reseaux-cisco-ccna': 'cables',
  'robotique-systemes-embarques': 'robotRoues',
  'ui-ux-figma': 'maquetteMobile',
  'montage-video': 'montage',
  wordpress: 'croquis',
  flutter: 'codeTelephone',
  'react-native': 'codeTelephone',
  'ecommerce-shopify': 'colis',
  woocommerce: 'colis',
  'data-visualisation': 'graphique',
  'arduino-initiation': 'soudure',
  'e-robotique-industrielle': 'robotProgramme',
  'e-industrie-5-0': 'brasRobot',
  'e-electricite-industrielle': 'tableauElectrique',
  'e-chef-de-ligne': 'salle',
};
export const photoDe = (f: { id: string; pub: Public; pole: string }): string => PHOTO_FICHE[f.id] ?? domaineDe(f).photo;
