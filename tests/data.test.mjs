// Tests des données et des fonctions pures. Lancer : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formations,
  parcours,
  certifications,
  entreprises,
  resultats,
  formationsParPublic,
  formationsParPole,
  poles,
  formation,
  totalParcours,
  libelleCertification,
  attestationDe,
  suivanteDe,
  parcoursDe,
} from '../src/lib/data.ts';
import { DOMAINES, domaines, domaineDe } from '../src/lib/domaines.ts';
import { dureeLabel, normalise, whatsappLink, fill, filled, sansMentionInterne } from '../src/lib/format.ts';
import { P } from '../src/lib/textes.ts';

test('75 formations : 40 particuliers + 35 entreprises', () => {
  assert.equal(formationsParPublic('p').length, 40);
  assert.equal(formationsParPublic('e').length, 35);
  assert.equal(formations.length, 75);
});

test('identifiants uniques, utilisables dans une adresse', () => {
  const ids = formations.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('chaque fiche a un nom, un texte et un programme', () => {
  for (const f of formations) {
    assert.ok(filled(f.name), `${f.id} : nom`);
    assert.ok(filled(f.txt), `${f.id} : texte`);
    assert.ok(Array.isArray(f.prog) && f.prog.length > 0, `${f.id} : programme`);
    assert.ok(dureeLabel(f), `${f.id} : durée`);
  }
});

test('chaque « apres » mène à une formation qui existe', () => {
  for (const f of formations) {
    if (f.apres === undefined || f.apres === null) continue;
    assert.ok(formation(f.apres), `${f.id} → ${f.apres}`);
    assert.equal(suivanteDe(f).id, f.apres);
  }
});

test('parcours : formations connues, heures égales à la fiche, totaux 162, 126, 130, 161', () => {
  assert.deepEqual(
    parcours.map((p) => totalParcours(p)),
    [162, 126, 130, 161],
  );
  for (const p of parcours) {
    assert.equal(p.total, totalParcours(p), `${p.id} : total déclaré`);
    for (const x of p.formations) {
      const f = formation(x.id);
      assert.ok(f, `${p.id} → ${x.id}`);
      assert.equal(f.pub, 'p');
      assert.equal(f.h, x.h, `${p.id} → ${x.id} : heures`);
      assert.ok(parcoursDe(f).includes(p));
    }
  }
  assert.equal(new Set(parcours.map((p) => p.slug)).size, parcours.length);
});

test('certifications : chaque formation citée existe et prépare bien une certification', () => {
  for (const c of certifications) {
    if (filled(c.lien_officiel)) assert.match(c.lien_officiel, /^https:\/\//, c.id);
    for (const id of c.formations) {
      const f = formation(id);
      assert.ok(f, `${c.id} → ${id}`);
      assert.equal(f.cert, true, `${id} : cert`);
    }
  }
});

test('libellé de certification : toujours « Préparation », jamais de mention interne', () => {
  for (const f of formations) {
    const l = libelleCertification(f);
    if (!f.cert) {
      assert.equal(l, undefined, f.id);
      continue;
    }
    // Certification dont la fiche n'est pas publiable (publier: false) : aucun libellé.
    const fiche = certifications.find((c) => c.formations.includes(f.id));
    if (fiche?.publier === false) {
      assert.equal(l, undefined, `${f.id} : certification non publiable`);
      continue;
    }
    assert.ok(l, `${f.id} : libellé`);
    assert.match(l, /^Préparation /, f.id);
    assert.doesNotMatch(l, /CONFIRMER|délivr/i, f.id);
    assert.equal(attestationDe(f), 'Attestation de formation IT Open Academy');
  }
  assert.equal(sansMentionInterne('Green Belt [À CONFIRMER]'), 'Green Belt');
});

test('entreprises : 12 pôles, 35 formations, toutes connues', () => {
  assert.equal(entreprises.poles.length, 12);
  const ids = entreprises.poles.flatMap((p) => p.formations);
  assert.equal(ids.length, 35);
  assert.equal(new Set(ids).size, 35);
  for (const p of entreprises.poles) {
    for (const id of p.formations) {
      const f = formation(id);
      assert.ok(f, `${p.nom} → ${id}`);
      assert.equal(f.pub, 'e');
      assert.equal(f.pole, p.nom);
    }
  }
  for (const c of entreprises.combinaisons) {
    for (const id of c.formations) assert.ok(formation(id), `combinaison → ${id}`);
  }
  assert.deepEqual(poles('e'), entreprises.poles.map((p) => p.nom));
});

test('résultats : une phrase pour chacune des 40 formations particuliers', () => {
  for (const f of formationsParPublic('p')) assert.ok(filled(resultats[f.id]), f.id);
  for (const id of Object.keys(resultats)) assert.ok(formation(id), `résultat sans fiche : ${id}`);
});

test('domaines : chaque formation a le sien, et les totaux tombent juste', () => {
  for (const f of formations) assert.equal(domaineDe(f).pole, f.pole);
  assert.equal(domaines('p').length, 10);
  assert.equal(domaines('e').length, 12);
  for (const d of DOMAINES) assert.ok(formationsParPole(d.pub, d.pole).length > 0, d.pole);
  assert.equal(domaines('p').reduce((n, d) => n + formationsParPole('p', d.pole).length, 0), 40);
  assert.equal(domaines('e').reduce((n, d) => n + formationsParPole('e', d.pole).length, 0), 35);
});

test('durée : « h » d’abord, puis « duree », sinon rien', () => {
  assert.equal(dureeLabel({ h: 60 }), '60\u00A0h');
  assert.equal(dureeLabel({ h: 60, duree: '3 jours' }), '60\u00A0h');
  assert.equal(dureeLabel({ h: null, duree: '3 jours' }), '3 jours');
  assert.equal(dureeLabel({ duree: ' 1 à 2 jours ' }), '1 à 2 jours');
  assert.equal(dureeLabel({ h: null, duree: null }), '');
  assert.equal(dureeLabel({}), '');
  assert.equal(dureeLabel({ h: 0 }), '');
  assert.equal(dureeLabel(formation('frontend')), '60\u00A0h');
  assert.equal(dureeLabel(formation('e-iatf-16949-iso-9001')), '3 jours');
});

test('normalisation : accents, majuscules, deux types d’apostrophe, espaces', () => {
  assert.equal(normalise('Électricité'), 'electricite');
  assert.equal(normalise('Développement Web & Mobile'), 'developpement web & mobile');
  assert.equal(normalise('Relation client & centres d’appels'), "relation client & centres d'appels");
  assert.equal(normalise("centres d'appels"), normalise('centres d’appels'));
  assert.equal(normalise('  Cybersécurité\u00A0:  À  Ç  ï '), 'cybersecurite : a c i');
  assert.equal(normalise('Cœur'), 'coeur');
  assert.equal(normalise(''), '');
  const cible = formations.find((f) => f.name.includes('’'));
  assert.ok(cible, 'une formation contient une apostrophe courbe');
  assert.ok(normalise(cible.name).includes("'"));
  assert.ok(!normalise(cible.name).includes('’'));
});

test('lien WhatsApp : bon numéro, texte exact après décodage', () => {
  for (const f of formations) {
    const modele = f.pub === 'e' ? P.fiche.message_entreprise : P.fiche.message_particulier;
    const message = fill(modele, { nom: f.name });
    const lien = new URL(whatsappLink(message));
    assert.equal(lien.origin + lien.pathname, 'https://wa.me/212708081543');
    assert.equal(lien.searchParams.get('text'), message);
    assert.equal(decodeURIComponent(lien.search.slice('?text='.length)), message);
    assert.ok(message.includes(f.name));
  }
  const sansInsecable = (t) => t.replace(/[\u00A0\u202F]/g, ' ');
  const p = fill(P.fiche.message_particulier, { nom: 'React.js' });
  assert.equal(sansInsecable(p), 'Bonjour, je souhaite des informations sur la formation : React.js.');
  const e = fill(P.fiche.message_entreprise, { nom: 'HSE' });
  assert.equal(sansInsecable(e), 'Bonjour, je souhaite un devis pour former mon équipe : HSE.');
  assert.equal(whatsappLink(), 'https://wa.me/212708081543');
  assert.equal(whatsappLink('A & B ?'), 'https://wa.me/212708081543?text=A%20%26%20B%20%3F');
});

test('orientation : chaque choix mène à une vraie formation, et les 40 sont accessibles', () => {
  const vus = new Set();
  for (const b of P.orientation.besoins)
    for (const c of b.choix) {
      assert.ok(c.page || c.ids.length > 0, c.t);
      for (const id of c.ids ?? []) {
        assert.equal(formation(id)?.pub, 'p', id);
        vus.add(id);
      }
    }
  assert.deepEqual(formationsParPublic('p').map((f) => f.id).filter((id) => !vus.has(id)), []);
});
