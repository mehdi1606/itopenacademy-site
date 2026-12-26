// Index de la recherche globale, fabriqué à la construction depuis data/.
import type { APIRoute } from 'astro';
import { certifications, dureeLabel, formations, languesKids, parcours } from '../lib/data.ts';
import { iconeDe } from '../lib/icones.ts';
import { normalise } from '../lib/format.ts';
import { PAGES } from '../lib/liens.ts';

const ligne = (n: string, u: string, t: string, d: string, i: string, x: string[] = []) => ({
  n,
  u,
  t,
  d,
  i,
  x: normalise([n, t, ...x].join(' ')),
});
const lignes = [
  ...parcours.map((p) =>
    ligne(p.nom, `${PAGES.parcours}${p.slug}/`, 'Parcours métier', `${p.total}\u00a0h`, 'route', [p.txt]),
  ),
  ...formations.map((f) =>
    ligne(
      f.name,
      `${PAGES.formations}${f.id}/`,
      f.pub === 'e' ? `Pour les entreprises, ${f.pole}` : f.pole,
      dureeLabel(f),
      iconeDe(f),
      [f.txt, ...f.outils, ...f.prog, f.deb ?? ''],
    ),
  ),
  ...languesKids.langues.items.map((l) =>
    ligne(l.nom, PAGES.langues, 'Cours de langue, tous les niveaux', '', 'languages', ['langues']),
  ),
  ligne('Kids Club', PAGES.kids, 'Pour les enfants', '', 'smile', ['enfant enfants']),
  ...certifications
    .filter((c) => c.publier === true)
    .map((c) =>
      ligne(c.nom_officiel.split(' — ')[0]!, `${PAGES.certifications}#${c.id}`, 'Certification à préparer', '', 'award', [
        c.libelle,
        c.organisme,
      ]),
    ),
  ligne('Formations courtes et packs', PAGES.packs, 'Page', '', 'package', ['prix tarif pack court']),
  ligne('Le centre', PAGES.centre, 'Page', '', 'map-pin', ['adresse horaires acces visite']),
  ligne('Contact', PAGES.contact, 'Page', '', 'message-circle', ['telephone email whatsapp instagram']),
];

export const GET: APIRoute = () =>
  new Response(JSON.stringify(lignes), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
