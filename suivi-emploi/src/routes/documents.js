// Mon CV et Ma lettre : proposition générée, modifications de la personne, PDF.
const express = require('express');
const db = require('../db');
const assistant = require('../assistant');
const { verifierSansInvention } = require('../regles/documents');
const { cvPdf, lettrePdf } = require('../pdf');
const { lireJson } = require('./profil');
const { exigerBeneficiaire } = require('../securite');

const r = express.Router();
r.use('/documents', exigerBeneficiaire);
const TYPES = ['cv', 'lettre'];
const t = (v, max = 500) => String(v ?? '').slice(0, max).trim();
const lignes = (v, max = 30, long = 400) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => t(x, long)).filter(Boolean).slice(0, max);

function verifierType(req) {
  if (!TYPES.includes(req.params.type)) throw Object.assign(new Error('Document inconnu.'), { statut: 404 });
  return req.params.type;
}
// Offre visée (facultative), avec une analyse à jour.
async function offreVisee(req) {
  const id = Number(req.query.offre);
  if (!id) return null;
  const o = db.prepare('SELECT * FROM offres WHERE id = ? AND beneficiaire_id = ?').get(id, req.beneficiaireId);
  if (!o) throw Object.assign(new Error('Offre introuvable.'), { statut: 404 });
  const brut = JSON.parse(o.texte || '{}');
  const analyse = await assistant.analyserOffre({ texte: brut.texte || '', poste: o.poste, entreprise: o.entreprise, villeOffre: brut.villeOffre, distanceSaisie: brut.distanceSaisie },
    lireJson('profils', req.beneficiaireId), lireJson('competences', req.beneficiaireId));
  return { id: o.id, poste: o.poste, entreprise: o.entreprise, analyse };
}
function docEnregistre(id, type, offreId) {
  const l = db.prepare(`SELECT * FROM documents WHERE beneficiaire_id = ? AND type = ? AND ${offreId ? 'offre_id = ?' : 'offre_id IS NULL'}`)
    .get(...[id, type, offreId].filter((x) => x != null));
  return l ? { id: l.id, contenu: JSON.parse(l.contenu), maj_le: l.maj_le } : null;
}
// Coordonnées (nom, téléphone, mail) : reprises du dernier document enregistré, jamais obligatoires.
function dernieresCoordonnees(id) {
  const l = db.prepare('SELECT contenu FROM documents WHERE beneficiaire_id = ? ORDER BY maj_le DESC LIMIT 1').get(id);
  if (!l) return {};
  const c = JSON.parse(l.contenu);
  return { nom: c.nom, telephone: c.telephone, email: c.email };
}
async function proposition(req, type, offre, coord) {
  const profil = lireJson('profils', req.beneficiaireId), comp = lireJson('competences', req.beneficiaireId);
  const contenu = type === 'cv' ? await assistant.genererCv(profil, comp, offre, coord) : await assistant.genererLettre(profil, comp, offre, coord);
  return { contenu, problemes: verifierSansInvention(contenu, profil, comp, offre) };
}

function nettoyer(type, c = {}, offreId) {
  const base = { type, offreId: offreId || null, nom: t(c.nom, 80), telephone: t(c.telephone, 30), email: t(c.email, 120), ville: t(c.ville, 120) };
  if (type === 'cv') {
    return { ...base, titre: t(c.titre, 120), accroche: t(c.accroche, 800), competences: lignes(c.competences, 20, 150),
      experiences: (Array.isArray(c.experiences) ? c.experiences : []).slice(0, 15).map((e) => ({
        poste: t(e.poste, 120), entreprise: t(e.entreprise, 120), ville: t(e.ville, 120), periode: t(e.periode, 40), missions: lignes(e.missions, 12, 250),
      })).filter((e) => e.poste || e.entreprise || e.missions.length),
      formations: lignes(c.formations, 15, 250), qualites: lignes(c.qualites, 15, 80), infos: lignes(c.infos, 8, 250),
      misEnAvant: lignes(c.misEnAvant, 30, 120) };
  }
  return { ...base, destinataire: t(c.destinataire, 300), lieuDate: t(c.lieuDate, 80), objet: t(c.objet, 200), corps: t(c.corps, 6000) };
}

r.get('/documents/:type', async (req, res) => {
  const type = verifierType(req);
  const offre = await offreVisee(req);
  const offres = db.prepare('SELECT id, poste, entreprise FROM offres WHERE beneficiaire_id = ? ORDER BY id DESC').all(req.beneficiaireId);
  const enreg = docEnregistre(req.beneficiaireId, type, offre?.id);
  if (enreg) return res.json({ contenu: enreg.contenu, enregistre: true, maj_le: enreg.maj_le, offres, problemes: [] });
  const p = await proposition(req, type, offre, dernieresCoordonnees(req.beneficiaireId));
  res.json({ ...p, enregistre: false, offres });
});

// Repartir du profil (nouvelle proposition, on garde les coordonnées saisies).
r.post('/documents/:type/generer', async (req, res) => {
  const type = verifierType(req);
  const offre = await offreVisee(req);
  const c = req.body || {};
  res.json(await proposition(req, type, offre, { nom: t(c.nom, 80), telephone: t(c.telephone, 30), email: t(c.email, 120) }));
});

r.put('/documents/:type', async (req, res) => {
  const type = verifierType(req);
  const offre = await offreVisee(req);
  const contenu = nettoyer(type, req.body, offre?.id);
  const existant = docEnregistre(req.beneficiaireId, type, offre?.id);
  const maintenant = new Date().toISOString();
  if (existant) db.prepare('UPDATE documents SET contenu = ?, maj_le = ? WHERE id = ?').run(JSON.stringify(contenu), maintenant, existant.id);
  else db.prepare('INSERT INTO documents (beneficiaire_id, type, offre_id, contenu, maj_le) VALUES (?,?,?,?,?)')
    .run(req.beneficiaireId, type, offre?.id || null, JSON.stringify(contenu), maintenant);
  res.json({ contenu, enregistre: true });
});

r.get('/documents/:type/pdf', async (req, res) => {
  const type = verifierType(req);
  const offre = await offreVisee(req);
  const enreg = docEnregistre(req.beneficiaireId, type, offre?.id);
  const contenu = enreg ? enreg.contenu : (await proposition(req, type, offre, dernieresCoordonnees(req.beneficiaireId))).contenu;
  const pdf = type === 'cv' ? await cvPdf(contenu) : await lettrePdf(contenu);
  const nom = (type === 'cv' ? 'cv' : 'lettre-motivation') + (offre?.poste ? '-' + require('../geo').sansAccents(offre.poste).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${nom}.pdf"`);
  res.send(pdf);
});

module.exports = { router: r };
