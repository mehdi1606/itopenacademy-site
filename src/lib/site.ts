// Coordonnées du centre (PROMPT.md section 2). Un seul endroit pour tout le site.
import { SITE_URL } from '../../site.config.mjs';
import { WHATSAPP_NUMBER } from './format.ts';

export const SITE = {
  url: SITE_URL,
  nom: 'IT Open Academy',
  ville: 'Tanger',
  pays: 'MA',
  adresse: {
    immeuble: 'Immeuble Atento Mabrouk',
    rue: '23, rue Carnot',
    etage: '9e étage, unité 1',
  },
  horaires: {
    jours: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    ouvre: '09:30',
    ferme: '19:30',
  },
  whatsapp: { numero: WHATSAPP_NUMBER, affiche: '+212 708 081 543' },
  telephone: { affiche: '+212 531 082 801', tel: '+212531082801' },
  email: 'ioacademy22@gmail.com',
  instagram: { nom: 'ioacademy22', url: 'https://www.instagram.com/ioacademy22/' },
  partenaire: 'GT2S',
  ogImage: '/og.png',
} as const;
