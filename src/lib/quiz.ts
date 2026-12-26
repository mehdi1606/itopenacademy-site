// Calcul du résultat du test « Trouver mon étage ».
// Règle : docs/formations-particuliers.md, partie 4. Fonctions pures, sans DOM.

export const PARCOURS_IDS = ['dev', 'media', 'data', 'it'] as const;
export type ParcoursId = (typeof PARCOURS_IDS)[number];
export const NB_QUESTIONS = 5;

export function estParcours(v: unknown): v is ParcoursId {
  return typeof v === 'string' && (PARCOURS_IDS as readonly string[]).includes(v);
}

/** Réponses en cours : un tableau de 0 à 5 identifiants connus. Sinon, rien. */
export function reponsesValides(v: unknown): ParcoursId[] | null {
  if (!Array.isArray(v) || v.length > NB_QUESTIONS) return null;
  return v.every(estParcours) ? [...v] : null;
}

export interface Resultat {
  gagnant: ParcoursId;
  /** L'autre parcours à égalité (répartition 2-2-1), sinon `null`. */
  egalite: ParcoursId | null;
}

/**
 * 1. compter ; 2. garder les premiers ; 3. un seul premier : c'est lui ;
 * 4. plusieurs : relire de la question 5 vers la question 1, la première réponse
 *    qui fait partie des premiers gagne ; 5. sécurité : ordre dev, media, data, it ;
 * 6. pas exactement 5 réponses valides : pas de résultat (le test repart à la question 1).
 */
export function resultat(rep: unknown): Resultat | null {
  const r = reponsesValides(rep);
  if (!r || r.length !== NB_QUESTIONS) return null;
  const compte = new Map<ParcoursId, number>(PARCOURS_IDS.map((id) => [id, 0]));
  for (const id of r) compte.set(id, compte.get(id)! + 1);
  const max = Math.max(...compte.values());
  const premiers = PARCOURS_IDS.filter((id) => compte.get(id) === max);
  if (premiers.length === 1) return { gagnant: premiers[0]!, egalite: null };
  let gagnant: ParcoursId | undefined;
  for (let i = r.length - 1; i >= 0 && !gagnant; i--) {
    if (premiers.includes(r[i]!)) gagnant = r[i];
  }
  gagnant ??= premiers[0]!;
  return { gagnant, egalite: premiers.find((id) => id !== gagnant) ?? null };
}
