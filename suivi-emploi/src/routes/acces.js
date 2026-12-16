// Création d'espace, entrée avec un code, sortie.
const express = require('express');
const db = require('../db');
const S = require('../securite');

const r = express.Router();
const maintenant = () => new Date().toISOString();

// « Je crée mon espace » : génère un code unique, ne le montre qu'une fois.
r.post('/espace', (req, res) => {
  let code, empreinte;
  for (let i = 0; i < 20; i++) {
    code = S.genererCode();
    empreinte = S.empreinteCode(code);
    if (!db.prepare('SELECT 1 FROM beneficiaires WHERE code_empreinte = ?').get(empreinte)) break;
  }
  const t = maintenant();
  const info = db.prepare('INSERT INTO beneficiaires (code_empreinte, cree_le, derniere_activite) VALUES (?,?,?)')
    .run(empreinte, t, t);
  db.prepare('INSERT INTO profils (beneficiaire_id) VALUES (?)').run(info.lastInsertRowid);
  db.prepare('INSERT INTO competences (beneficiaire_id) VALUES (?)').run(info.lastInsertRowid);
  S.ouvrirSession(res, 'beneficiaire', info.lastInsertRowid);
  res.status(201).json({ code });
});

// « J'ai déjà un code »
r.post('/connexion', (req, res) => {
  const cle = 'code:' + req.ip;
  if (S.estBloque(cle)) {
    return res.status(429).json({ erreur: 'Trop d’essais. Attendez 15 minutes puis réessayez.' });
  }
  const code = S.normaliserCode(req.body && req.body.code);
  const b = code.length === 6
    ? db.prepare('SELECT id FROM beneficiaires WHERE code_empreinte = ?').get(S.empreinteCode(code))
    : null;
  if (!b) {
    S.noterEchec(cle);
    return res.status(401).json({ erreur: 'Ce code ne marche pas. Vérifiez chaque caractère.' });
  }
  S.effacerEchecs(cle);
  db.prepare('UPDATE beneficiaires SET derniere_activite = ? WHERE id = ?').run(maintenant(), b.id);
  S.ouvrirSession(res, 'beneficiaire', b.id);
  res.json({ ok: true });
});

r.post('/deconnexion', (req, res) => {
  S.fermerSession(req, res);
  res.json({ ok: true });
});

r.get('/moi', (req, res) => {
  const s = S.lireSession(req);
  if (!s) return res.json({ connecte: false });
  res.json({ connecte: true, type: s.type });
});

// Effacer tout son espace (droit à l'effacement).
r.delete('/espace', S.exigerBeneficiaire, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE type = ? AND compte_id = ?').run('beneficiaire', req.beneficiaireId);
  db.prepare('DELETE FROM beneficiaires WHERE id = ?').run(req.beneficiaireId);
  res.clearCookie('session', { path: '/' });
  res.json({ ok: true });
});

module.exports = r;
