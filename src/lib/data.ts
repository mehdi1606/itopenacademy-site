// Couche de données : tout vient des fichiers de data/. Aucun fait n'est écrit ici.
// Module sans dépendance à Astro, pour pouvoir être testé avec Node seul.
import formationsJson from '../../data/formations.json' with { type: 'json' };
import parcoursJson from '../../data/parcours.json' with { type: 'json' };
import certificationsJson from '../../data/certifications.json' with { type: 'json' };
import entreprisesJson from '../../data/entreprises.json' with { type: 'json' };
import resultatsJson from '../../data/resultats.json' with { type: 'json' };
import languesKidsJson from '../../data/langues-kids.json' with { type: 'json' };
import { dureeLabel, sansMentionInterne } from './format.ts';

export type Public = 'p' | 'e';

export interface Formation {
  id: string;
  pub: Public;
  pole: string;
  name: string;
  h?: number | null;
  duree?: string | null;
  niv?: string | null;
  cert: boolean;
  txt: string;
  prog: string[];
  outils: string[];
  pre?: string | null;
  cible?: string | null;
  deb?: string | null;
  apres?: string | null;
  certif?: string | null;
}

export interface Parcours {
  id: string;
  slug: string;
  nom: string;
  txt: string;
  sortie: string;
  etage: number;
  formations: { id: string; h: number }[];
  total: number;
  ordre_note?: string;
}

export interface Certification {
  id: string;
  nom_officiel: string;
  code_examen?: string;
  organisme: string;
  statut?: string;
  pour_qui?: string;
  prerequis_officiels?: string;
  lien_officiel: string;
  date_verification?: string;
  formations: string[];
  libelle: string;
  note?: string;
  /** Avertissement public : changement d'examen, avec ses dates. */
  alerte?: string;
  /** « partiel » : la page officielle n'a pas pu être lue en entier. */
  controle?: string;
  /** `false` : la certification n'est jamais montrée sur le site. */
  publier?: boolean;
}

export interface PoleEntreprise {
  nom: string;
  slug: string;
  probleme: string;
  apres: string;
  formations: string[];
  question: string;
}

export const formations = formationsJson as Formation[];
export const parcours = parcoursJson as Parcours[];
export const certifications = certificationsJson as Certification[];
export const entreprises = entreprisesJson as unknown as Omit<typeof entreprisesJson, 'poles'> & {
  poles: PoleEntreprise[];
};
export const resultats = resultatsJson as Record<string, string>;
export const languesKids = languesKidsJson;

const parId = new Map(formations.map((f) => [f.id, f]));

export function toutesLesFormations(): Formation[] {
  return formations;
}

export function formationsParPublic(pub: Public): Formation[] {
  return formations.filter((f) => f.pub === pub);
}

export function formation(id: string | null | undefined): Formation | undefined {
  return id ? parId.get(id) : undefined;
}

/** Pôles d'un public, dans l'ordre du fichier. */
export function poles(pub: Public): string[] {
  return [...new Set(formationsParPublic(pub).map((f) => f.pole))];
}

export function formationsParPole(pub: Public, pole: string): Formation[] {
  return formations.filter((f) => f.pub === pub && f.pole === pole);
}

export { dureeLabel };

/** Phrase de résultat (particuliers) : data/resultats.json. */
export function resultatDe(f: Formation): string | undefined {
  const r = resultats[f.id];
  return typeof r === 'string' && r.trim() ? r.trim() : undefined;
}

/** Certification préparée par une formation, si elle est listée dans data/certifications.json. */
export function certificationDe(f: Formation): Certification | undefined {
  return certifications.find((c) => c.formations.includes(f.id));
}

/**
 * Libellé public de la certification préparée.
 * Toujours « Préparation à… », jamais « délivre ». Rien si la formation n'en prépare pas.
 */
export function libelleCertification(f: Formation): string | undefined {
  if (!f.cert) return undefined;
  const c = certificationDe(f);
  // Fiche de certification non publiable : aucune mention de certification.
  if (c && c.publier === false) return undefined;
  if (c?.libelle?.trim()) return sansMentionInterne(c.libelle);
  // Secours : la partie du champ `certif` après le point médian.
  const reste = (f.certif ?? '').split('·').slice(1).join('·').trim();
  if (!reste) return undefined;
  return /^pr[ée]paration/i.test(reste) ? reste : `Préparation à la certification\u00A0: ${reste}`;
}

/** Certification préparée, seulement si sa fiche peut être publiée (`publier: true`). */
export function certificationPublieeDe(f: Formation): Certification | undefined {
  if (!f.cert) return undefined;
  const c = certificationDe(f);
  return c && c.publier !== false ? c : undefined;
}

/** Niveau visé écrit après le point médian du champ `certif` (ex. « Yellow Belt ou Green Belt »). */
export function niveauViseDe(f: Formation): string | undefined {
  return (f.certif ?? '').split('·').slice(1).join('·').trim() || undefined;
}

/** Le champ `deb` de ces fiches décrit une utilité, pas un métier. */
const SANS_METIER = new Set(['git-github', 'python-debutants', 'arduino-initiation']);
export const viseUnMetier = (f: Formation): boolean => !SANS_METIER.has(f.id);

/** Libellé de l'attestation : la première partie du champ `certif`. */
export function attestationDe(f: Formation): string | undefined {
  const a = (f.certif ?? '').split('·')[0]?.trim();
  return a || undefined;
}

/** Formation suivante (`apres`), si elle existe vraiment. */
export function suivanteDe(f: Formation): Formation | undefined {
  return formation(f.apres);
}

/** Parcours qui contiennent cette formation. */
export function parcoursDe(f: Formation): Parcours[] {
  return parcours.filter((p) => p.formations.some((x) => x.id === f.id));
}

export function totalParcours(p: Parcours): number {
  return p.formations.reduce((s, x) => s + x.h, 0);
}

export function poleEntreprise(nom: string): PoleEntreprise | undefined {
  return entreprises.poles.find((p) => p.nom === nom);
}
