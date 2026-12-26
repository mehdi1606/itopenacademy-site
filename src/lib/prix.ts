// Prix affichés : data/prix.json, seul endroit où un prix est écrit.
import prixJson from '../../data/prix.json' with { type: 'json' };

const PRIX: Readonly<Record<string, number>> = prixJson.particuliers;

/** Prix d'une formation, ou undefined s'il n'est pas fixé. */
export const prixDe = (id: string): number | undefined => PRIX[id];

/** Prix de plusieurs formations : seulement si chacune a le sien. */
export function prixTotal(ids: readonly string[]): number | undefined {
  const v = ids.map(prixDe);
  return v.every((x) => x !== undefined) ? v.reduce<number>((s, x) => s + x!, 0) : undefined;
}

/** « 2 200 », avec une espace insécable. */
export const nombre = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00A0');
