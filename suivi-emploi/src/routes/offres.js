// Une offre que je vise : analyse, enregistrement, liste, ajout au pense-bête.
const express = require('express');
const db = require('../db');
const assistant = require('../assistant');
const C = require('../candidatures');
const { lireJson } = require('./profil');
const { exigerBeneficiaire } = require('../securite');

const r = express.Router();
r.use('/offres', exigerBeneficiaire);
const t = (v, max) => String(v ?? '').slice(0, max).trim();

function entreeDepuis(body = {}) {
  const v = body.villeOffre && typeof body.villeOffre === 'object' && Number.isFinite(Number(body.villeOffre.lat))
    ? { libelle: t(body.villeOffre.libelle, 120), nom: t(body.villeOffre.nom || body.villeOffre.libelle, 120), lat: Number(body.villeOffre.lat), lon: Number(body.villeOffre.lon) } : null;
  return {
    texte: t(body.texte, 20000), poste: t(body.poste, 150), entreprise: t(body.entreprise, 150),
    villeOffre: v, distanceSaisie: body.distanceSaisie === '' || body.distanceSaisie == null ? null : Number(body.distanceSaisie),
  };
}
async function analyser(id, entree) {
  return assistant.analyserOffre(entree, lireJson('profils', id), lireJson('competences', id));
}

// Analyse sans enregistrer (aperçu).
r.post('/offres/analyser', async (req, res) => {
  const entree = entreeDepuis(req.body);
  if (!entree.texte && !entree.poste) return res.status(400).json({ erreur: 'Collez le texte de l’offre ou écrivez au moins le poste.' });
  res.json(await analyser(req.beneficiaireId, entree));
});

r.get('/offres', (req, res) => {
  const lignes = db.prepare('SELECT id, poste, entreprise, ville, analyse, cree_le FROM offres WHERE beneficiaire_id = ? ORDER BY id DESC').all(req.beneficiaireId);
  res.json(lignes.map((o) => { const a = JSON.parse(o.analyse || '{}'); return { id: o.id, poste: o.poste, entreprise: o.entreprise, ville: o.ville, cree_le: o.cree_le, niveau: a.adequation?.libelle, km: a.distance?.km }; }));
});

function enregistrerDonnees(entree, a) {
  return {
    poste: entree.poste, entreprise: entree.entreprise, ville: a.ville ? a.ville.libelle || a.ville.nom : '',
    texte: JSON.stringify({ texte: entree.texte, villeOffre: entree.villeOffre || a.ville || null, distanceSaisie: entree.distanceSaisie }),
    mots_cles: JSON.stringify(a.motsCles.map((m) => ({ nom: m.nom, categorie: m.categorie, exige: m.exige, souhaite: m.souhaite }))),
    analyse: JSON.stringify(a),
  };
}

r.post('/offres', async (req, res) => {
  const entree = entreeDepuis(req.body);
  if (!entree.texte && !entree.poste) return res.status(400).json({ erreur: 'Collez le texte de l’offre ou écrivez au moins le poste.' });
  const a = await analyser(req.beneficiaireId, entree);
  const d = enregistrerDonnees(entree, a);
  const id = db.prepare(`INSERT INTO offres (beneficiaire_id, poste, entreprise, ville, texte, mots_cles, analyse, cree_le)
    VALUES (?,?,?,?,?,?,?,?)`).run(req.beneficiaireId, d.poste, d.entreprise, d.ville, d.texte, d.mots_cles, d.analyse, new Date().toISOString()).lastInsertRowid;
  res.status(201).json({ id, ...a });
});

function lireOffre(req) {
  const o = db.prepare('SELECT * FROM offres WHERE id = ? AND beneficiaire_id = ?').get(Number(req.params.id), req.beneficiaireId);
  if (!o) throw Object.assign(new Error('Offre introuvable.'), { statut: 404 });
  const brut = JSON.parse(o.texte || '{}');
  return { o, entree: { texte: brut.texte || '', poste: o.poste, entreprise: o.entreprise, villeOffre: brut.villeOffre || null, distanceSaisie: brut.distanceSaisie ?? null } };
}

// Revoir une offre : on refait l'analyse avec le profil d'aujourd'hui (il a pu s'enrichir).
r.get('/offres/:id', async (req, res) => {
  const { o, entree } = lireOffre(req);
  const a = await analyser(req.beneficiaireId, entree);
  db.prepare('UPDATE offres SET analyse = ? WHERE id = ?').run(JSON.stringify(a), o.id);
  res.json({ id: o.id, ...entree, cree_le: o.cree_le, analyse: a });
});

r.put('/offres/:id', async (req, res) => {
  const { o } = lireOffre(req);
  const entree = entreeDepuis(req.body);
  const a = await analyser(req.beneficiaireId, entree);
  const d = enregistrerDonnees(entree, a);
  db.prepare('UPDATE offres SET poste=?, entreprise=?, ville=?, texte=?, mots_cles=?, analyse=? WHERE id=?')
    .run(d.poste, d.entreprise, d.ville, d.texte, d.mots_cles, d.analyse, o.id);
  res.json({ id: o.id, ...a });
});

r.delete('/offres/:id', (req, res) => {
  const { o } = lireOffre(req);
  db.prepare('DELETE FROM offres WHERE id = ?').run(o.id);
  res.json({ ok: true });
});

// Ajouter l'offre au pense-bête (statut « À faire »).
r.post('/offres/:id/candidature', async (req, res) => {
  const { o, entree } = lireOffre(req);
  const a = await analyser(req.beneficiaireId, entree);
  const profil = lireJson('profils', req.beneficiaireId);
  const c = C.preparer({
    entreprise: o.entreprise, poste: o.poste, ville: a.ville ? a.ville.libelle || a.ville.nom : '',
    distance_km: a.distance.km ?? '', distance_estimee: a.distance.estimation !== false,
    statut: 'a_faire', notes: `Offre analysée le ${new Date().toLocaleDateString('fr-FR')} : ${a.adequation.libelle}.`,
  }, profil);
  const tt = new Date().toISOString();
  const id = db.prepare(`INSERT INTO candidatures (beneficiaire_id, entreprise, poste, ville, distance_km, distance_estimee, date_envoi, moyen, statut, date_relance, lien, notes, cree_le, maj_le)
    VALUES (@b,@entreprise,@poste,@ville,@distance_km,@distance_estimee,@date_envoi,@moyen,@statut,@date_relance,@lien,@notes,@t,@t)`).run({ ...c, b: req.beneficiaireId, t: tt }).lastInsertRowid;
  res.status(201).json({ id });
});

module.exports = { router: r };
