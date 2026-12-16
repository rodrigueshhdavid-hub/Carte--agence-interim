// Mon plan d'action et les rappels.
const express = require('express');
const db = require('../db');
const assistant = require('../assistant');
const C = require('../candidatures');
const { semaineDe, TITRES_SEMAINES } = require('../regles/plan');
const { lireJson } = require('./profil');
const { exigerBeneficiaire } = require('../securite');

const r = express.Router();
r.use(['/plan', '/rappels'], exigerBeneficiaire);
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const maintenant = () => new Date().toISOString();
const ajouterJours = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function lirePlan(id) {
  let p = db.prepare('SELECT * FROM plans WHERE beneficiaire_id = ?').get(id);
  if (!p) {
    // Le plan commence le lundi de la semaine en cours.
    const d = new Date(); const lundi = new Date(d.getTime() - ((d.getDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    db.prepare('INSERT INTO plans (beneficiaire_id, debut) VALUES (?, ?)').run(id, lundi);
    p = db.prepare('SELECT * FROM plans WHERE beneficiaire_id = ?').get(id);
  }
  return { ...p, ignorees: JSON.parse(p.ignorees || '[]') };
}

// Ajoute les actions proposées qui n'existent pas encore (et que la personne n'a pas supprimées).
async function actualiser(id) {
  const plan = lirePlan(id);
  const offres = db.prepare('SELECT id, poste, entreprise, analyse FROM offres WHERE beneficiaire_id = ?').all(id)
    .map((o) => ({ ...o, analyse: JSON.parse(o.analyse || '{}') }));
  const propositions = await assistant.proposerPlan({
    profil: lireJson('profils', id), comp: lireJson('competences', id), candidatures: C.lister(id), offres,
    aUnCv: !!db.prepare("SELECT 1 FROM documents WHERE beneficiaire_id = ? AND type = 'cv'").get(id),
    debut: plan.debut, aujourdhui: aujourdhui(),
  });
  const existantes = new Set(db.prepare('SELECT cle FROM actions WHERE beneficiaire_id = ? AND cle IS NOT NULL').all(id).map((a) => a.cle));
  const ignorees = new Set(plan.ignorees);
  const inserer = db.prepare(`INSERT INTO actions (beneficiaire_id, semaine, titre, statut, origine, cree_le, cle, raison, candidature_id)
    VALUES (?, ?, ?, 'a_faire', 'proposee', ?, ?, ?, ?)`);
  let ajoutees = 0;
  for (const a of propositions) {
    if (existantes.has(a.cle) || ignorees.has(a.cle)) continue;
    inserer.run(id, a.semaine, a.titre.slice(0, 200), maintenant(), a.cle, (a.raison || '').slice(0, 400), a.candidature_id || null);
    ajoutees++;
  }
  return ajoutees;
}

function relances(id) {
  const auj = aujourdhui(), dans7 = ajouterJours(auj, 7);
  const enAttente = C.lister(id).filter((c) => C.EN_ATTENTE.includes(c.statut) && c.date_relance);
  return {
    enRetard: enAttente.filter((c) => c.date_relance <= auj),
    bientot: enAttente.filter((c) => c.date_relance > auj && c.date_relance <= dans7),
  };
}

function etatPlan(id) {
  const plan = lirePlan(id);
  const actions = db.prepare('SELECT id, semaine, titre, statut, origine, raison, fait_le, candidature_id FROM actions WHERE beneficiaire_id = ? ORDER BY semaine, id').all(id);
  const semaineActuelle = semaineDe(aujourdhui(), plan.debut);
  const derniere = Math.max(4, semaineActuelle, ...actions.map((a) => a.semaine));
  const semaines = [];
  for (let n = 1; n <= derniere; n++) {
    const debut = ajouterJours(plan.debut, (n - 1) * 7);
    semaines.push({ numero: n, titre: TITRES_SEMAINES[n] || 'Continuer', debut, fin: ajouterJours(debut, 6), actions: actions.filter((a) => a.semaine === n) });
  }
  const faites = actions.filter((a) => a.statut === 'faite').length;
  return { debut: plan.debut, semaineActuelle, semaines, total: actions.length, faites, relances: relances(id) };
}

r.get('/plan', async (req, res) => {
  const premiere = !db.prepare('SELECT 1 FROM plans WHERE beneficiaire_id = ?').get(req.beneficiaireId);
  if (premiere) await actualiser(req.beneficiaireId);
  res.json(etatPlan(req.beneficiaireId));
});

r.post('/plan/actualiser', async (req, res) => {
  const ajoutees = await actualiser(req.beneficiaireId);
  res.json({ ajoutees, ...etatPlan(req.beneficiaireId) });
});

// Ajouter ma propre action
r.post('/plan/actions', (req, res) => {
  const titre = String(req.body?.titre || '').trim().slice(0, 200);
  if (!titre) return res.status(400).json({ erreur: 'Écrivez l’action à faire.' });
  lirePlan(req.beneficiaireId);
  const semaine = Math.max(1, Math.min(52, Number(req.body?.semaine) || 1));
  db.prepare(`INSERT INTO actions (beneficiaire_id, semaine, titre, statut, origine, cree_le) VALUES (?, ?, ?, 'a_faire', 'perso', ?)`)
    .run(req.beneficiaireId, semaine, titre, maintenant());
  res.status(201).json(etatPlan(req.beneficiaireId));
});

function action(req) {
  const a = db.prepare('SELECT * FROM actions WHERE id = ? AND beneficiaire_id = ?').get(Number(req.params.id), req.beneficiaireId);
  if (!a) throw Object.assign(new Error('Action introuvable.'), { statut: 404 });
  return a;
}

// Cocher comme faite, remettre à faire, ou reporter d'une semaine.
r.patch('/plan/actions/:id', (req, res) => {
  const a = action(req);
  const choix = req.body?.choix;
  if (choix === 'faite') db.prepare("UPDATE actions SET statut = 'faite', fait_le = ? WHERE id = ?").run(maintenant(), a.id);
  else if (choix === 'a_faire') db.prepare("UPDATE actions SET statut = 'a_faire', fait_le = NULL WHERE id = ?").run(a.id);
  else if (choix === 'reporter') db.prepare("UPDATE actions SET statut = 'reportee', semaine = semaine + 1 WHERE id = ?").run(a.id);
  else if (typeof req.body?.titre === 'string' && req.body.titre.trim()) db.prepare('UPDATE actions SET titre = ? WHERE id = ?').run(req.body.titre.trim().slice(0, 200), a.id);
  else return res.status(400).json({ erreur: 'Choix inconnu.' });
  res.json(etatPlan(req.beneficiaireId));
});

r.delete('/plan/actions/:id', (req, res) => {
  const a = action(req);
  db.prepare('DELETE FROM actions WHERE id = ?').run(a.id);
  if (a.cle) { // ne plus la reproposer
    const plan = lirePlan(req.beneficiaireId);
    db.prepare('UPDATE plans SET ignorees = ? WHERE beneficiaire_id = ?').run(JSON.stringify([...new Set([...plan.ignorees, a.cle])]), req.beneficiaireId);
  }
  res.json(etatPlan(req.beneficiaireId));
});

// « J'ai relancé » : on le note, et la prochaine relance est proposée 10 jours plus tard.
r.post('/plan/relance/:candidatureId', (req, res) => {
  const c = db.prepare('SELECT * FROM candidatures WHERE id = ? AND beneficiaire_id = ?').get(Number(req.params.candidatureId), req.beneficiaireId);
  if (!c) return res.status(404).json({ erreur: 'Candidature introuvable.' });
  const auj = aujourdhui();
  const note = `Relancée le ${auj.split('-').reverse().join('/')}.`;
  db.prepare("UPDATE candidatures SET statut = 'envoyee', date_relance = ?, notes = TRIM(COALESCE(notes, '') || ' ' || ?), maj_le = ? WHERE id = ?")
    .run(ajouterJours(auj, 10), note, maintenant(), c.id);
  // L'action de relance correspondante est cochée.
  db.prepare("UPDATE actions SET statut = 'faite', fait_le = ? WHERE beneficiaire_id = ? AND candidature_id = ? AND cle LIKE 'relance:%' AND statut != 'faite'")
    .run(maintenant(), req.beneficiaireId, c.id);
  res.json(etatPlan(req.beneficiaireId));
});

// Rappels pour l'écran d'accueil de l'espace.
r.get('/rappels', (req, res) => {
  const rel = relances(req.beneficiaireId);
  const plan = db.prepare('SELECT debut FROM plans WHERE beneficiaire_id = ?').get(req.beneficiaireId);
  let actionsSemaine = 0;
  if (plan) {
    const s = semaineDe(aujourdhui(), plan.debut);
    actionsSemaine = db.prepare("SELECT COUNT(*) n FROM actions WHERE beneficiaire_id = ? AND semaine <= ? AND statut != 'faite'").get(req.beneficiaireId, s).n;
  }
  res.json({ relancesEnRetard: rel.enRetard.length, relancesBientot: rel.bientot.length, actionsSemaine });
});

module.exports = { router: r, actualiser, etatPlan };
