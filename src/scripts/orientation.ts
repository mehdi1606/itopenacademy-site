// Page Orientation : une question à la fois. Les réponses restent en mémoire, le temps de la page.
import { resultat, type ParcoursId } from '../lib/quiz.ts';

interface Fiche {
  nom: string;
  txt: string;
  faits: string[];
  pre?: string;
  i?: string;
  url: string;
  wa: string;
}
interface Donnees {
  besoins: { n: number; q: string; choix: { t: string; ids?: string[]; page?: string }[] }[];
  fiches: Record<string, Fiche>;
  quiz: { q: string; r: { t: string; p: ParcoursId }[] }[];
  parcours: Record<ParcoursId, Fiche>;
}
type Etape =
  | { e: 'debut' }
  | { e: 'envies' }
  | { e: 'besoin'; n: number }
  | { e: 'fiches'; ids: string[] }
  | { e: 'quiz'; rep: ParcoursId[] }
  | { e: 'metier'; rep: ParcoursId[] };

const D: Donnees = JSON.parse(document.getElementById('d-guide')!.textContent!);
const guide = document.getElementById('guide')!;
const scene = document.getElementById('scene')!;
const retour = guide.querySelector<HTMLButtonElement>('[data-retour]')!;
const debut = [...scene.childNodes];
const pile: Etape[] = [{ e: 'debut' }];

type Enfant = Node | string;
function h(nom: string, attrs: Record<string, string> = {}, ...enfants: Enfant[]): HTMLElement {
  const x = document.createElement(nom);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
  x.append(...enfants);
  return x;
}
function icone(nom: string, taille = 28): SVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', String(taille));
  s.setAttribute('height', String(taille));
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', `/icones.svg#${nom}`);
  s.append(u);
  return s;
}
const bouton = (t: string, faire: () => void) => {
  const b = h('button', { type: 'button' }, h('span', {}, h('b', {}, t)));
  b.addEventListener('click', faire);
  return h('li', {}, b);
};
const reponse = (f: Fiche, voir: string) =>
  h(
    'div',
    { class: 'reponse' },
    h('h3', {}, f.nom),
    h('p', { class: 'chapo' }, f.txt),
    h('ul', { class: 'faits' }, ...f.faits.map((x) => h('li', {}, x))),
    ...(f.pre ? [h('p', { class: 'doux' }, `À savoir avant : ${f.pre}`)] : []),
    h(
      'p',
      { class: 'rang' },
      h('a', { class: 'bouton bouton--large', href: f.url }, voir, icone('fleche', 20)),
      h('a', { class: 'bouton bouton--vide bouton--large', href: f.wa, target: '_blank', rel: 'noopener' }, 'En parler sur WhatsApp'),
    ),
  );
const lienFiche = (f: Fiche) =>
  h('li', {}, h('a', { href: f.url }, icone(f.i ?? 'route'), h('span', {}, h('b', {}, f.nom), h('small', {}, f.faits.join(', ')))));

function vue(x: Etape): { noeuds: Enfant[]; p: number } {
  switch (x.e) {
    case 'debut':
      return { noeuds: debut, p: 0.04 };
    case 'envies':
      return { noeuds: [(document.getElementById('t-envies') as HTMLTemplateElement).content.cloneNode(true)], p: 0.33 };
    case 'besoin': {
      const b = D.besoins.find((y) => y.n === x.n)!;
      return {
        p: 0.66,
        noeuds: [
          h('h2', {}, b.q),
          h(
            'ul',
            { class: 'choix' },
            ...b.choix.map((c) =>
              c.page
                ? h('li', {}, h('a', { href: c.page }, h('span', {}, h('b', {}, c.t))))
                : bouton(c.t, () => aller({ e: 'fiches', ids: c.ids! })),
            ),
          ),
        ],
      };
    }
    case 'fiches': {
      const [une, ...autres] = x.ids.map((id) => D.fiches[id]!);
      return {
        p: 1,
        noeuds: [
          h('h2', {}, 'Nous vous proposons'),
          reponse(une!, 'Voir la formation'),
          ...(autres.length ? [h('h4', {}, 'À regarder aussi'), h('ul', { class: 'choix' }, ...autres.map(lienFiche))] : []),
        ],
      };
    }
    case 'quiz': {
      const i = x.rep.length;
      const q = D.quiz[i]!;
      return {
        p: (i + 1) / (D.quiz.length + 1),
        noeuds: [
          h('div', { class: 'pile' }, h('p', { class: 'doux' }, `Question ${i + 1} sur ${D.quiz.length}`), h('h2', {}, q.q)),
          h(
            'ul',
            { class: 'choix' },
            ...q.r.map((r) =>
              bouton(r.t, () => {
                const rep = [...x.rep, r.p];
                aller(rep.length === D.quiz.length ? { e: 'metier', rep } : { e: 'quiz', rep });
              }),
            ),
          ),
        ],
      };
    }
    case 'metier': {
      const r = resultat(x.rep)!;
      return {
        p: 1,
        noeuds: [
          h('h2', {}, 'Ce parcours vous ressemble'),
          reponse(D.parcours[r.gagnant], 'Voir le parcours'),
          ...(r.egalite
            ? [h('h4', {}, 'Vos réponses mènent aussi ici'), h('ul', { class: 'choix' }, lienFiche(D.parcours[r.egalite]))]
            : []),
        ],
      };
    }
  }
}

function montrer(sens: 'avant' | 'arriere') {
  const { noeuds, p } = vue(pile.at(-1)!);
  scene.replaceChildren(...noeuds);
  guide.style.setProperty('--p', String(p));
  retour.hidden = pile.length === 1;
  scene.removeAttribute('data-entre');
  void scene.offsetWidth;
  scene.setAttribute('data-entre', sens);
  scene.focus({ preventScroll: true });
  const haut = guide.getBoundingClientRect().top;
  if (haut < 0 || haut > innerHeight * 0.4) guide.scrollIntoView({ block: 'start' });
}
function aller(x: Etape) {
  pile.push(x);
  montrer('avant');
}

retour.addEventListener('click', () => {
  if (pile.length < 2) return;
  pile.pop();
  montrer('arriere');
});
scene.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (b?.dataset.mode === 'besoin') aller({ e: 'envies' });
  else if (b?.dataset.mode === 'metier') aller({ e: 'quiz', rep: [] });
  else if (b?.dataset.besoin) aller({ e: 'besoin', n: Number(b.dataset.besoin) });
});
