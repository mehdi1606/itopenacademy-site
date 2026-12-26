// Textes partagés : data/textes.json (FAQ, étapes, test) et data/textes-pages.json (messages, fiches, pages légales).
import textesJson from '../../data/textes.json' with { type: 'json' };
import pagesJson from '../../data/textes-pages.json' with { type: 'json' };

export const T = textesJson;
export const P = pagesJson;
