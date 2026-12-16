// Partage avec le conseiller : liens en lecture seule (bénéficiaire) et vue conseiller.
const crypto = require('crypto');
const express = require('express');
const db = require('../db');
const S = require('../securite');
const C = require('../candidatures');
const { lireJson } = require('./profil');
const { etatPlan } = require('./plan');
const { envoyerExport } = require('./candidatures');

const r = express.Router();
r.use(['/partages'], S.exigerBeneficiaire);
r.use(['/conseiller/suivis', '/conseiller/mot-de-passe', '/conseiller/moi'], S.exigerConseiller);

const maintenant = () => new Date().toISOString();
const DUREES = [7, 30, 90];

// Référence courte, non secrète : sert au conseiller à reconnaître la personne sans son nom.
function nouvelleReference() {
  for (let i = 0; i < 50; i++) {
    const ref = S.genererCode(4);
    if (!db.prepare('SELECT 1 FROM partages WHERE reference = ?').get(ref)) return ref;
  }
  return S.genererCode(6);
}

// État d'un partage : actif, expiré ou arrêté.
function etat(p) {
  if (p.revoque_le) return 'arrete';
  if (p.expire_le <= maintenant()) return 'expire';
  return 'actif';
}

// ---------- Côté bénéficiaire ----------

r.get('/partages', (req, res) => {
  const lignes = db.prepare(`SELECT p.id, p.reference, p.accord_le, p.expire_le, p.revoque_le, p.cree_le, p.ouvert_le
    FROM partages p WHERE p.beneficiaire_id = ? ORDER BY p.id DESC`).all(req.beneficiaireId);
  res.json({ partages: lignes.map((p) => ({ ...p, etat: etat(p) })), durees: DUREES });
});

// Créer un lien : seulement si la case d'accord est cochée. Le lien n'est montré qu'une fois.
r.post('/partages', (req, res) => {
  if (req.body?.accord !== true) {
    return res.status(400).json({ erreur: 'Cochez la case pour donner votre accord avant de créer le lien.' });
  }
  const jours = DUREES.includes(Number(req.body?.jours)) ? Number(req.body.jours) : 30;
  const jeton = S.nouveauJeton();
  const t = maintenant();
  const expire = new Date(Date.now() + jours * 864e5).toISOString();
  const reference = nouvelleReference();
  const info = db.prepare(`INSERT INTO partages (beneficiaire_id, jeton_empreinte, reference, accord_le, expire_le, cree_le)
    VALUES (?,?,?,?,?,?)`).run(req.beneficiaireId, S.empreinteJeton(jeton), reference, t, expire, t);
  res.status(201).json({ id: info.lastInsertRowid, jeton, reference, expire_le: expire });
});

// Arrêter un partage : immédiat et définitif.
r.delete('/partages/:id', (req, res) => {
  const info = db.prepare('UPDATE partages SET revoque_le = ? WHERE id = ? AND beneficiaire_id = ? AND revoque_le IS NULL')
    .run(maintenant(), Number(req.params.id), req.beneficiaireId);
  if (!info.changes) return res.status(404).json({ erreur: 'Partage introuvable ou déjà arrêté.' });
  res.json({ ok: true });
});

// ---------- Côté conseiller ----------

// Connexion conseiller (identifiant + mot de passe).
const EMPREINTE_FACTICE = S.hacherMotDePasse(crypto.randomBytes(12).toString('hex'));
r.post('/conseiller/connexion', (req, res) => {
  const cle = 'conseiller:' + req.ip;
  if (S.estBloque(cle)) return res.status(429).json({ erreur: 'Trop d’essais. Attendez 15 minutes puis réessayez.' });
  const identifiant = String(req.body?.identifiant || '').trim().toLowerCase().slice(0, 80);
  const mdp = String(req.body?.motDePasse || '').slice(0, 200);
  const c = db.prepare('SELECT id, mdp_empreinte FROM conseillers WHERE identifiant = ?').get(identifiant);
  // Même temps de calcul que le compte existe ou non (on ne révèle pas les identifiants).
  const ok = S.verifierMotDePasse(mdp, c ? c.mdp_empreinte : EMPREINTE_FACTICE) && !!c;
  if (!ok) {
    S.noterEchec(cle);
    return res.status(401).json({ erreur: 'Identifiant ou mot de passe incorrect.' });
  }
  S.effacerEchecs(cle);
  S.ouvrirSession(res, 'conseiller', c.id);
  res.json({ ok: true });
});

r.get('/conseiller/moi', (req, res) => {
  const c = db.prepare('SELECT identifiant FROM conseillers WHERE id = ?').get(req.conseillerId);
  res.json({ identifiant: c ? c.identifiant : '' });
});

r.put('/conseiller/mot-de-passe', (req, res) => {
  const c = db.prepare('SELECT mdp_empreinte FROM conseillers WHERE id = ?').get(req.conseillerId);
  const nouveau = String(req.body?.nouveau || '');
  if (!c || !S.verifierMotDePasse(String(req.body?.ancien || ''), c.mdp_empreinte)) {
    return res.status(400).json({ erreur: 'Le mot de passe actuel est incorrect.' });
  }
  if (nouveau.length < 10) return res.status(400).json({ erreur: 'Le nouveau mot de passe doit faire au moins 10 caractères.' });
  db.prepare('UPDATE conseillers SET mdp_empreinte = ? WHERE id = ?').run(S.hacherMotDePasse(nouveau), req.conseillerId);
  res.json({ ok: true });
});

// Ouvrir un lien reçu : il est rattaché au premier conseiller qui l'ouvre.
r.post('/conseiller/suivis', (req, res) => {
  const jeton = String(req.body?.jeton || '').trim();
  const p = jeton && db.prepare('SELECT * FROM partages WHERE jeton_empreinte = ?').get(S.empreinteJeton(jeton));
  if (!p) return res.status(404).json({ erreur: 'Ce lien n’existe pas. Vérifiez qu’il est complet.' });
  const e = etat(p);
  if (e === 'arrete') return res.status(410).json({ erreur: 'La personne a arrêté ce partage. Le lien ne marche plus.' });
  if (e === 'expire') return res.status(410).json({ erreur: 'Ce lien a expiré. Demandez à la personne d’en créer un nouveau.' });
  if (p.conseiller_id && p.conseiller_id !== req.conseillerId) {
    return res.status(403).json({ erreur: 'Ce lien a déjà été ouvert par un autre conseiller. Demandez un nouveau lien.' });
  }
  const t = maintenant();
  if (!p.conseiller_id) db.prepare('UPDATE partages SET conseiller_id = ?, ouvert_le = ? WHERE id = ?').run(req.conseillerId, t, p.id);
  db.prepare('INSERT OR IGNORE INTO suivis_conseiller (conseiller_id, partage_id, ajoute_le) VALUES (?,?,?)').run(req.conseillerId, p.id, t);
  res.json({ id: p.id, reference: p.reference });
});

// Résumé d'une personne suivie (sans rien modifier, sans changer sa « dernière activité »).
function resume(p) {
  const cands = C.lister(p.beneficiaire_id);
  const enCours = cands.filter((c) => !['refus', 'acceptee'].includes(c.statut));
  const profil = lireJson('profils', p.beneficiaire_id);
  return {
    metier: profil.metier || '',
    derniere_activite: p.derniere_activite,
    candidatures: cands.length,
    enCours: enCours.length,
    entretiens: cands.filter((c) => c.statut === 'entretien').length,
    relancesEnRetard: cands.filter((c) => c.relance_en_retard).length,
  };
}

const SELECT_SUIVI = `SELECT p.*, b.derniere_activite, s.ajoute_le FROM suivis_conseiller s
  JOIN partages p ON p.id = s.partage_id JOIN beneficiaires b ON b.id = p.beneficiaire_id
  WHERE s.conseiller_id = ?`;

r.get('/conseiller/suivis', (req, res) => {
  const lignes = db.prepare(SELECT_SUIVI + ' ORDER BY b.derniere_activite DESC').all(req.conseillerId);
  res.json(lignes.map((p) => {
    const e = etat(p);
    const base = { id: p.id, reference: p.reference, etat: e, expire_le: p.expire_le, revoque_le: p.revoque_le };
    return e === 'actif' ? { ...base, ...resume(p) } : base; // partage arrêté ou expiré : plus aucune donnée
  }));
});

// Lit un suivi et vérifie qu'il est encore valide.
function suiviValide(req, res) {
  const p = db.prepare(SELECT_SUIVI + ' AND p.id = ?').get(req.conseillerId, Number(req.params.id));
  if (!p) { res.status(404).json({ erreur: 'Personne introuvable dans votre liste.' }); return null; }
  const e = etat(p);
  if (e !== 'actif') {
    res.status(410).json({ erreur: e === 'arrete' ? 'La personne a arrêté ce partage.' : 'Ce partage a expiré.' });
    return null;
  }
  return p;
}

r.get('/conseiller/suivis/:id', (req, res) => {
  const p = suiviValide(req, res);
  if (!p) return;
  const id = p.beneficiaire_id;
  const aPlan = !!db.prepare('SELECT 1 FROM plans WHERE beneficiaire_id = ?').get(id);
  const plan = aPlan ? etatPlan(id) : null;
  const comp = lireJson('competences', id);
  res.json({
    reference: p.reference, expire_le: p.expire_le, ...resume(p),
    profil: lireJson('profils', id),
    competences: { ...comp, transversales: (comp.transversales || []).filter((t) => t.statut !== 'refusee') },
    liste: C.lister(id), statuts: C.STATUTS,
    plan: plan && {
      total: plan.total, faites: plan.faites, semaineActuelle: plan.semaineActuelle,
      semaine: (plan.semaines.find((s) => s.numero === plan.semaineActuelle) || { actions: [] }).actions
        .map((a) => ({ titre: a.titre, statut: a.statut })),
    },
  });
});

r.get('/conseiller/suivis/:id/export.:format', (req, res) => {
  if (!['csv', 'xlsx'].includes(req.params.format)) return res.status(404).json({ erreur: 'Format inconnu.' });
  const p = suiviValide(req, res);
  if (!p) return;
  envoyerExport(res, req.params.format, C.lignesExport(p.beneficiaire_id), `candidatures-ref-${p.reference}-${C.aujourdhui()}`);
});

// Retirer une personne de sa liste (ne touche pas à ses données).
r.delete('/conseiller/suivis/:id', (req, res) => {
  db.prepare('DELETE FROM suivis_conseiller WHERE conseiller_id = ? AND partage_id = ?').run(req.conseillerId, Number(req.params.id));
  res.json({ ok: true });
});

module.exports = r;
