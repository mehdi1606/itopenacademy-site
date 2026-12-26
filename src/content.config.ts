// Collections de contenu générées depuis data/. Le schéma arrête la construction
// si une fiche est mal formée (champ manquant, mauvais type).
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const texte = z.string().trim().min(1);
const texteOuVide = z.string().nullable().optional();

const formations = defineCollection({
  loader: file('data/formations.json'),
  schema: z.object({
    id: texte,
    pub: z.enum(['p', 'e']),
    pole: texte,
    name: texte,
    h: z.number().positive().nullable().optional(),
    duree: texteOuVide,
    niv: texteOuVide,
    cert: z.boolean(),
    txt: texte,
    prog: z.array(z.string()),
    outils: z.array(z.string()),
    pre: texteOuVide,
    cible: texteOuVide,
    deb: texteOuVide,
    apres: texteOuVide,
    certif: texteOuVide,
  }),
});

const parcours = defineCollection({
  loader: file('data/parcours.json'),
  schema: z.object({
    id: texte,
    slug: texte,
    nom: texte,
    txt: texte,
    sortie: texte,
    etage: z.number().int().min(0).max(9),
    formations: z.array(z.object({ id: texte, h: z.number().positive() })).min(1),
    total: z.number().positive(),
    ordre_note: z.string().optional(),
  }),
});

const certifications = defineCollection({
  loader: file('data/certifications.json'),
  schema: z.object({
    id: texte,
    nom_officiel: texte,
    code_examen: z.string().optional(),
    organisme: texte,
    statut: z.string().optional(),
    pour_qui: z.string().optional(),
    prerequis_officiels: z.string().optional(),
    lien_officiel: z.string().nullable().optional(),
    date_verification: z.string().optional(),
    formations: z.array(texte),
    libelle: texte,
    note: z.string().optional(),
  }),
});

export const collections = { formations, parcours, certifications };
