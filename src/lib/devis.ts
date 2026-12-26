// Message WhatsApp du monte-charge. Règles : data/entreprises.json, clé « message ».
// Fonctions pures, sans DOM : utilisées dans le navigateur et dans les tests.
import { fill, whatsappLink } from './format.ts';

export interface ReglesMessage {
  intro: string;
  /** Quatre modèles, dans l'ordre : entreprise, besoins, nombre, lieu. */
  lignes: readonly string[];
  lieux: readonly string[];
}

export interface Demande {
  entreprise?: string | null;
  besoins?: readonly string[];
  nombre?: unknown;
  lieu?: string | null;
}

/** Nombre de personnes : un entier écrit en chiffres, plus grand que zéro. Sinon `null` (ignoré). */
export function nombrePersonnes(v: unknown): number | null {
  if (typeof v === 'number') return Number.isInteger(v) && v > 0 ? v : null;
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
}

/**
 * Le message commence toujours par la phrase d'introduction. Puis une ligne par valeur,
 * dans l'ordre entreprise, besoins, nombre, lieu ; une ligne vide est omise.
 */
export function messageDevis(regles: ReglesMessage, d: Demande): string {
  const propre = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
  const besoins = (d.besoins ?? []).map(propre).filter(Boolean);
  const nombre = nombrePersonnes(d.nombre);
  const lieu = propre(d.lieu);
  const valeurs: Record<string, string> = {
    entreprise: propre(d.entreprise),
    besoins: [...new Set(besoins)].join(', '),
    nombre: nombre === null ? '' : String(nombre),
    lieu: regles.lieux.includes(lieu) ? lieu : '',
  };
  const lignes = regles.lignes.filter((modele) => {
    const cle = modele.match(/\{(\w+)\}/)?.[1];
    return cle ? Boolean(valeurs[cle]) : true;
  });
  return [regles.intro, ...lignes.map((l) => fill(l, valeurs))].join('\n');
}

export function lienDevis(regles: ReglesMessage, d: Demande): string {
  return whatsappLink(messageDevis(regles, d));
}
