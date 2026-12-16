// Mon pense-bête de candidatures.
const express = require('express');
const db = require('../db');
const geo = require('../geo');
const C = require('../candidatures');
const { versCsv, versXlsx, lireCsv } = require('../tableur');
const { lireJson } = require('./profil');
const { exigerBeneficiaire } = require('../securite');

const r = express.Router();
r.use(['/candidatures', '/distance'], exigerBeneficiaire);
const maintenant = () => new Date().toISOString();

r.get('/candidatures', (req, res) => {
  const toutes = C.lister(req.beneficiaireId);
  const statut = C.STATUTS[req.query.statut] ? req.query.statut : null;
  const compte = Object.fromEntries(Object.keys(C.STATUTS).map((s) => [s, toutes.filter((c) => c.statut === s).length]));
  res.json({
    candidatures: statut ? toutes.filter((c) => c.statut === statut) : toutes,
    compte, total: toutes.length, relancesEnRetard: toutes.filter((c) => c.relance_en_retard).length,
    statuts: C.STATUTS, moyens: C.MOYENS,
  });
});

// Estimation de distance depuis la ville du profil (pour l'afficher pendant la saisie).
r.get('/distance', (req, res) => {
  const profil = lireJson('profils', req.beneficiaireId);
  if (!profil.ville) return res.json({ km: null, raison: 'Indiquez votre ville dans Mon profil.' });
  const est = geo.estimerDistance(profil.ville, String(req.query.vers || ''));
  res.json(est || { km: null, raison: 'Ville non reconnue : vous pouvez écrire la distance vous-même.' });
});

function inserer(id, c) {
  const t = maintenant();
  return db.prepare(`INSERT INTO candidatures (beneficiaire_id, entreprise, poste, ville, distance_km, distance_estimee,
    date_envoi, moyen, statut, date_relance, lien, notes, cree_le, maj_le)
    VALUES (@b, @entreprise, @poste, @ville, @distance_km, @distance_estimee, @date_envoi, @moyen, @statut, @date_relance, @lien, @notes, @t, @t)`)
    .run({ ...c, b: id, t }).lastInsertRowid;
}

r.post('/candidatures', (req, res) => {
  const c = C.preparer(req.body || {}, lireJson('profils', req.beneficiaireId));
  res.status(201).json({ id: inserer(req.beneficiaireId, c), ...c });
});

r.put('/candidatures/:id', (req, res) => {
  const c = C.preparer(req.body || {}, lireJson('profils', req.beneficiaireId));
  const info = db.prepare(`UPDATE candidatures SET entreprise=@entreprise, poste=@poste, ville=@ville, distance_km=@distance_km,
    distance_estimee=@distance_estimee, date_envoi=@date_envoi, moyen=@moyen, statut=@statut, date_relance=@date_relance,
    lien=@lien, notes=@notes, maj_le=@t WHERE id=@id AND beneficiaire_id=@b`)
    .run({ ...c, id: Number(req.params.id), b: req.beneficiaireId, t: maintenant() });
  if (!info.changes) return res.status(404).json({ erreur: 'Candidature introuvable.' });
  res.json({ id: Number(req.params.id), ...c });
});

r.delete('/candidatures/:id', (req, res) => {
  const info = db.prepare('DELETE FROM candidatures WHERE id = ? AND beneficiaire_id = ?').run(Number(req.params.id), req.beneficiaireId);
  if (!info.changes) return res.status(404).json({ erreur: 'Candidature introuvable.' });
  res.json({ ok: true });
});

// Exports
function envoyerExport(res, format, lignes, nomFichier) {
  if (format === 'xlsx') {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${nomFichier}.xlsx"`);
    return res.send(versXlsx('Candidatures', C.COLONNES, lignes));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${nomFichier}.csv"`);
  res.send(versCsv(C.COLONNES, lignes));
}
r.get('/candidatures/export.:format', (req, res) => {
  if (!['csv', 'xlsx'].includes(req.params.format)) return res.status(404).json({ erreur: 'Format inconnu.' });
  envoyerExport(res, req.params.format, C.lignesExport(req.beneficiaireId), `mes-candidatures-${C.aujourdhui()}`);
});

// Import CSV : reconnaît les colonnes par leur titre (celles de l'export, ou des titres proches).
const ALIAS = {
  entreprise: ['entreprise', 'societe', 'employeur', 'structure'],
  poste: ['poste', 'metier', 'emploi', 'intitule'],
  ville: ['ville', 'lieu', 'commune', 'localisation'],
  distance_km: ['distance', 'distance km', 'distance (km)', 'km'],
  date_envoi: ['date d envoi', 'date envoi', 'envoyee le', 'date'],
  moyen: ['moyen', 'canal', 'mode'],
  statut: ['statut', 'etat', 'avancement'],
  date_relance: ['date de relance', 'relance', 'date relance', 'a relancer le'],
  lien: ['lien', 'lien de l offre', 'url', 'annonce'],
  notes: ['notes', 'note', 'commentaire', 'commentaires', 'remarques'],
};
r.post('/candidatures/import', express.text({ type: '*/*', limit: '1mb' }), (req, res) => {
  const lignes = lireCsv(typeof req.body === 'string' ? req.body : '');
  if (lignes.length < 2) return res.status(400).json({ erreur: 'Le fichier est vide ou ne contient que des titres.' });
  const titres = lignes[0].map((t) => geo.sansAccents(t).replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim());
  const index = {};
  for (const [cle, noms] of Object.entries(ALIAS)) {
    const i = titres.findIndex((t) => noms.includes(t));
    if (i >= 0) index[cle] = i;
  }
  if (index.entreprise == null && index.poste == null) {
    return res.status(400).json({ erreur: 'Colonnes « Entreprise » ou « Poste » introuvables dans la première ligne du fichier.' });
  }
  const profil = lireJson('profils', req.beneficiaireId);
  let ajoutees = 0; const ignorees = [];
  const transaction = db.transaction(() => {
    lignes.slice(1, 1001).forEach((l, n) => {
      const entree = Object.fromEntries(Object.entries(index).map(([cle, i]) => [cle, (l[i] || '').replace(/^'/, '')]));
      try { inserer(req.beneficiaireId, C.preparer(entree, profil)); ajoutees++; } catch { ignorees.push(n + 2); }
    });
  });
  transaction();
  res.json({ ajoutees, ignorees, colonnesReconnues: Object.keys(index) });
});

module.exports = { router: r, envoyerExport };
