// Tout ce qui touche aux codes, mots de passe, jetons et protections.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./db');

// Clé secrète du serveur (sert à brouiller les codes). Créée au premier lancement.
function chargerSecret() {
  if (process.env.SECRET && process.env.SECRET.length >= 32) return process.env.SECRET;
  const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  const f = path.join(dir, 'secret.key');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(f, 'utf8').trim();
}
const SECRET = chargerSecret();

// Alphabet sans caractères qui se confondent (pas de O/0, I/1/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function genererCode(longueur = 6) {
  let c = '';
  for (let i = 0; i < longueur; i++) c += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return c;
}

// Nettoie ce que la personne tape : majuscules, sans espaces ni tirets.
function normaliserCode(saisie) {
  return String(saisie || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// Empreinte du code (HMAC-SHA256 avec la clé secrète) : irréversible.
function empreinteCode(code) {
  return crypto.createHmac('sha256', SECRET).update('code:' + code).digest('hex');
}
function empreinteJeton(jeton) {
  return crypto.createHash('sha256').update(jeton).digest('hex');
}
function nouveauJeton() {
  return crypto.randomBytes(32).toString('base64url');
}

// Mots de passe conseillers : scrypt avec un sel aléatoire.
function hacherMotDePasse(mdp) {
  const sel = crypto.randomBytes(16);
  const h = crypto.scryptSync(mdp, sel, 64);
  return `scrypt$${sel.toString('hex')}$${h.toString('hex')}`;
}
function verifierMotDePasse(mdp, stocke) {
  const [, selHex, hHex] = String(stocke).split('$');
  if (!selHex || !hHex) return false;
  const h = crypto.scryptSync(mdp, Buffer.from(selHex, 'hex'), 64);
  return crypto.timingSafeEqual(h, Buffer.from(hHex, 'hex'));
}

// Anti-essais au hasard : 8 échecs par adresse en 15 minutes, puis blocage.
const echecs = new Map();
const FENETRE = 15 * 60 * 1000, MAX_ECHECS = 8;
function estBloque(cle) {
  const e = echecs.get(cle);
  if (!e) return false;
  if (Date.now() - e.debut > FENETRE) { echecs.delete(cle); return false; }
  return e.n >= MAX_ECHECS;
}
function noterEchec(cle) {
  const e = echecs.get(cle);
  if (!e || Date.now() - e.debut > FENETRE) echecs.set(cle, { n: 1, debut: Date.now() });
  else e.n++;
}
function effacerEchecs(cle) { echecs.delete(cle); }

// Sessions (cookie « session » qui contient un jeton aléatoire).
const DUREE_SESSION_JOURS = 7;
function ouvrirSession(res, type, compteId) {
  const jeton = nouveauJeton();
  const expire = new Date(Date.now() + DUREE_SESSION_JOURS * 864e5);
  db.prepare('INSERT INTO sessions (jeton_empreinte, type, compte_id, expire_le) VALUES (?,?,?,?)')
    .run(empreinteJeton(jeton), type, compteId, expire.toISOString());
  res.cookie('session', jeton, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    expires: expire, path: '/',
  });
}
function lireSession(req) {
  const jeton = req.cookies && req.cookies.session;
  if (!jeton) return null;
  const s = db.prepare('SELECT * FROM sessions WHERE jeton_empreinte = ?').get(empreinteJeton(jeton));
  if (!s) return null;
  if (s.expire_le < new Date().toISOString()) {
    db.prepare('DELETE FROM sessions WHERE jeton_empreinte = ?').run(s.jeton_empreinte);
    return null;
  }
  return s;
}
function fermerSession(req, res) {
  const jeton = req.cookies && req.cookies.session;
  if (jeton) db.prepare('DELETE FROM sessions WHERE jeton_empreinte = ?').run(empreinteJeton(jeton));
  res.clearCookie('session', { path: '/' });
}

// Gardes : bloquent l'accès sans session valide.
function exigerBeneficiaire(req, res, next) {
  const s = lireSession(req);
  if (!s || s.type !== 'beneficiaire') return res.status(401).json({ erreur: 'Veuillez entrer votre code.' });
  req.beneficiaireId = s.compte_id;
  db.prepare('UPDATE beneficiaires SET derniere_activite = ? WHERE id = ?').run(new Date().toISOString(), s.compte_id);
  next();
}
function exigerConseiller(req, res, next) {
  const s = lireSession(req);
  if (!s || s.type !== 'conseiller') return res.status(401).json({ erreur: 'Veuillez vous connecter.' });
  req.conseillerId = s.compte_id;
  next();
}

module.exports = {
  genererCode, normaliserCode, empreinteCode, empreinteJeton, nouveauJeton,
  hacherMotDePasse, verifierMotDePasse,
  estBloque, noterEchec, effacerEchecs,
  ouvrirSession, lireSession, fermerSession,
  exigerBeneficiaire, exigerConseiller, ALPHABET,
};
