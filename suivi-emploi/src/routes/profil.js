// Mon profil et Mes compétences.
const express = require('express');
const db = require('../db');
const geo = require('../geo');
const assistant = require('../assistant');
const { exigerBeneficiaire } = require('../securite');

const r = express.Router();
r.use(['/profil', '/communes', '/competences'], exigerBeneficiaire);

const txt = (v, max = 300) => (v == null ? '' : String(v).slice(0, max).trim());
const liste = (v, max = 60, long = 120) => (Array.isArray(v) ? v.map((x) => txt(x, long)).filter(Boolean).slice(0, max) : []);

function lireJson(table, id) {
  const l = db.prepare(`SELECT donnees FROM ${table} WHERE beneficiaire_id = ?`).get(id);
  return l ? JSON.parse(l.donnees) : {};
}
function ecrireJson(table, id, donnees) {
  db.prepare(`INSERT INTO ${table} (beneficiaire_id, donnees, maj_le) VALUES (?,?,?)
    ON CONFLICT(beneficiaire_id) DO UPDATE SET donnees = excluded.donnees, maj_le = excluded.maj_le`)
    .run(id, JSON.stringify(donnees), new Date().toISOString());
}

// Nettoie le profil reçu : on ne garde que les champs prévus.
function nettoyerProfil(p = {}) {
  const ville = p.ville && typeof p.ville === 'object' ? p.ville : null;
  return {
    metier: txt(p.metier, 120),
    ville: ville ? { libelle: txt(ville.libelle, 120), lat: Number(ville.lat) || null, lon: Number(ville.lon) || null } : null,
    rayonKm: p.rayonKm === '' || p.rayonKm == null ? null : Math.max(0, Math.min(500, Math.round(Number(p.rayonKm)) || 0)),
    transports: liste(p.transports, 10, 60),
    permis: liste(p.permis, 10, 30),
    disponibilites: liste(p.disponibilites, 15, 60),
    disponibilitesNote: txt(p.disponibilitesNote, 300),
    experiences: (Array.isArray(p.experiences) ? p.experiences : []).slice(0, 30).map((e) => ({
      poste: txt(e.poste, 120), entreprise: txt(e.entreprise, 120), ville: txt(e.ville, 120),
      debut: txt(e.debut, 20), fin: txt(e.fin, 20), missions: txt(e.missions, 1500),
    })).filter((e) => e.poste || e.entreprise || e.missions),
    formations: (Array.isArray(p.formations) ? p.formations : []).slice(0, 30).map((f) => ({
      intitule: txt(f.intitule, 160), organisme: txt(f.organisme, 120), annee: txt(f.annee, 10),
      obtenu: ['oui', 'non', 'en_cours'].includes(f.obtenu) ? f.obtenu : '',
    })).filter((f) => f.intitule),
  };
}

r.get('/profil', (req, res) => res.json(lireJson('profils', req.beneficiaireId)));

r.put('/profil', (req, res) => {
  const p = nettoyerProfil(req.body);
  if (!p.metier) return res.status(400).json({ erreur: 'Écrivez le métier que vous recherchez.' });
  ecrireJson('profils', req.beneficiaireId, p);
  res.json(p);
});

// Communes (pour taper sa ville)
r.get('/communes', (req, res) => res.json(geo.chercher(req.query.q, 8, lireJson('profils', req.beneficiaireId).ville)));

// Compétences
const ETATS = ['acceptee', 'refusee'];
function nettoyerCompetences(c = {}) {
  return {
    savoirs: liste(c.savoirs), savoirFaire: liste(c.savoirFaire), savoirEtre: liste(c.savoirEtre),
    transversales: (Array.isArray(c.transversales) ? c.transversales : []).slice(0, 40).map((t) => ({
      nom: txt(t.nom, 120), statut: ETATS.includes(t.statut) ? t.statut : 'acceptee',
      origine: t.origine === 'proposee' ? 'proposee' : 'perso', raison: txt(t.raison, 200),
    })).filter((t) => t.nom),
  };
}

r.get('/competences', async (req, res) => {
  const profil = lireJson('profils', req.beneficiaireId);
  const comp = lireJson('competences', req.beneficiaireId);
  const exemples = await assistant.suggestionsCompetences(profil.metier || '');
  res.json({ competences: nettoyerCompetences(comp), exemples, metier: profil.metier || '' });
});

r.put('/competences', (req, res) => {
  const c = nettoyerCompetences(req.body);
  ecrireJson('competences', req.beneficiaireId, c);
  res.json(c);
});

// Propositions de compétences transversales (sans enregistrer : la personne décide).
r.post('/competences/propositions', async (req, res) => {
  const profil = lireJson('profils', req.beneficiaireId);
  const comp = nettoyerCompetences(req.body && req.body.savoirs ? req.body : lireJson('competences', req.beneficiaireId));
  const dejaVues = new Set(comp.transversales.map((t) => t.nom.toLowerCase()));
  const props = (await assistant.competencesTransversales(profil, comp)).filter((p) => !dejaVues.has(p.nom.toLowerCase()));
  res.json(props);
});

module.exports = { router: r, lireJson, ecrireJson };
