// Packs : data/packs.json dit quelles formations vont ensemble, data/formations.json dit combien elles durent.
// Module sans dépendance à Astro, pour pouvoir être testé avec Node seul.
import packsJson from '../../data/packs.json' with { type: 'json' };
import { formation, type Formation } from './data.ts';

const fiche = (id: string, pub: 'p' | 'e'): Formation => {
  const f = formation(id);
  if (!f || f.pub !== pub) throw new Error(`Pack : formation inconnue « ${id} »`);
  return f;
};
const heures = (f: Formation): number => {
  if (typeof f.h !== 'number') throw new Error(`Pack : « ${f.id} » n'a pas de durée en heures`);
  return f.h;
};

export interface Pack {
  id: string;
  nom: string;
  pour: string;
  accueil: boolean;
  fiches: Formation[];
  total: number;
}
export const courtes = packsJson.courtes
  .map((id) => fiche(id, 'p'))
  .sort((a, b) => heures(a) - heures(b));

export const miniPacks: Pack[] = packsJson.mini
  .map((m) => {
    const fiches = m.formations.map((id) => fiche(id, 'p'));
    return {
      id: m.id,
      nom: m.nom,
      pour: m.pour,
      accueil: 'accueil' in m && m.accueil === true,
      fiches,
      total: fiches.reduce((s, f) => s + heures(f), 0),
    };
  })
  .sort((a, b) => a.total - b.total);

export interface PackEntreprise {
  id: string;
  nom: string;
  pour: string;
  lignes: { fiche: Formation; jours: number; fois: number }[];
  total: number;
}
export const packsEntreprises: PackEntreprise[] = packsJson.entreprises.map((m) => {
  const lignes = m.formations.map((x) => ({
    fiche: fiche(x.id, 'e'),
    jours: x.j,
    fois: 'fois' in x && typeof x.fois === 'number' ? x.fois : 1,
  }));
  return { id: m.id, nom: m.nom, pour: m.pour, lignes, total: lignes.reduce((s, l) => s + l.jours * l.fois, 0) };
});

/** Plus petite et plus grande valeur d'une liste. */
export const bornes = (v: number[]) => ({ min: Math.min(...v), max: Math.max(...v) });
