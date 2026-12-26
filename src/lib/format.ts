// Fonctions pures, sans dépendance : utilisées par les pages et par les tests.

export const WHATSAPP_NUMBER = '212708081543';

/** Lien WhatsApp avec un message prêt à envoyer. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  const text = (message ?? '').trim();
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Remplace {cle} par sa valeur dans un modèle de texte. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) =>
    key in values ? String(values[key]) : all,
  );
}

/**
 * Texte comparable pour la recherche : minuscules, sans accents,
 * apostrophes droites et courbes confondues, espaces simples.
 */
export function normalise(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Durée lisible : `h` → « 60 h », sinon `duree`, sinon rien. */
export function dureeLabel(course: { h?: number | null; duree?: string | null }): string {
  if (typeof course.h === 'number' && Number.isFinite(course.h) && course.h > 0) {
    return `${course.h}\u00A0h`;
  }
  const d = typeof course.duree === 'string' ? course.duree.trim() : '';
  return d;
}

/** Vrai si la valeur contient quelque chose d'affichable. */
export function filled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(filled);
  return true;
}

/** Retire les mentions internes « [À CONFIRMER] » d'un texte public. */
export function sansMentionInterne(value: string): string {
  return value.replace(/\s*\[À CONFIRMER\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
}
