// Recherche et filtres de la page Formations. Fonctions pures, sans DOM :
// utilisées à la construction (index), dans le navigateur et dans les tests.
import { normalise } from './format.ts';

export type TrancheDuree = 'courte' | 'moyenne' | 'longue';
export const TRANCHES: readonly TrancheDuree[] = ['courte', 'moyenne', 'longue'];
export const NIVEAUX = ['debutant', 'intermediaire', 'avance'] as const;

export interface FicheCherchable {
  id: string;
  pub?: string;
  name: string;
  pole: string;
  niv?: string | null;
  h?: number | null;
  outils?: string[];
  prog?: string[];
  deb?: string | null;
}

/** Une ligne de l'index : ce que le navigateur lit dans les attributs `data-` de chaque carte. */
export interface Entree {
  id: string;
  /** « p » particuliers, « e » entreprises. */
  pub: string;
  /** Nom, domaine, niveau, outils, programme et débouché, normalisés. */
  texte: string;
  domaine: string;
  niveau: string;
  duree: TrancheDuree | '';
}

export interface Criteres {
  pub: string;
  q: string;
  domaine: string;
  niveau: string;
  duree: string;
}

export const CRITERES_VIDES: Criteres = { pub: 'p', q: '', domaine: '', niveau: '', duree: '' };

/** Identifiant d'adresse : « Data & Intelligence artificielle » → « data-intelligence-artificielle ». */
export function cle(valeur: string): string {
  return normalise(valeur)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Tranches de data/textes-pages.json : moins de 25 h, de 25 à 40 h inclus, plus de 40 h. */
export function trancheDuree(h: number | null | undefined): TrancheDuree | '' {
  if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) return '';
  if (h < 25) return 'courte';
  if (h <= 40) return 'moyenne';
  return 'longue';
}

export function entree(f: FicheCherchable): Entree {
  return {
    id: f.id,
    pub: f.pub ?? 'p',
    texte: normalise(
      [f.name, f.pole, f.niv ?? '', ...(f.outils ?? []), ...(f.prog ?? []), f.deb ?? ''].join(' '),
    ),
    domaine: cle(f.pole),
    niveau: cle(f.niv ?? ''),
    duree: trancheDuree(f.h),
  };
}

/** Mots de la recherche : sans accents ni majuscules, apostrophes confondues. */
export function mots(q: string): string[] {
  return normalise(q).split(' ').filter(Boolean);
}

/** Tous les mots doivent être trouvés, et chaque filtre choisi doit correspondre. */
export function correspond(e: Entree, c: Criteres): boolean {
  if (e.pub !== c.pub) return false;
  if (c.domaine && e.domaine !== c.domaine) return false;
  if (c.niveau && e.niveau !== c.niveau) return false;
  if (c.duree && e.duree !== c.duree) return false;
  return mots(c.q).every((m) => e.texte.includes(m));
}

export function filtrer<T extends Entree>(liste: readonly T[], c: Criteres): T[] {
  return liste.filter((e) => correspond(e, c));
}

export function estVide(c: Criteres): boolean {
  return mots(c.q).length === 0 && !c.domaine && !c.niveau && !c.duree;
}

/** Lit les critères dans l'adresse (« ?q=…&domaine=… »). Toute valeur inconnue est ignorée. */
export function lireCriteres(recherche: string, domaines: readonly string[]): Criteres {
  const p = new URLSearchParams(recherche);
  const parmi = (v: string | null, liste: readonly string[]) => (v && liste.includes(v) ? v : '');
  return {
    pub: p.get('pour') === 'entreprises' ? 'e' : 'p',
    q: (p.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
    domaine: parmi(p.get('domaine'), domaines),
    niveau: parmi(p.get('niveau'), NIVEAUX),
    duree: parmi(p.get('duree'), TRANCHES),
  };
}

/** Écrit les critères dans l'adresse. Rien si tout est vide. */
export function ecrireCriteres(c: Criteres): string {
  const p = new URLSearchParams();
  if (c.pub === 'e') p.set('pour', 'entreprises');
  if (c.q.trim()) p.set('q', c.q.trim());
  if (c.domaine) p.set('domaine', c.domaine);
  if (c.niveau) p.set('niveau', c.niveau);
  if (c.duree) p.set('duree', c.duree);
  const s = p.toString();
  return s ? `?${s}` : '';
}
