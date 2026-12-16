// Base de données : un seul fichier SQLite (data/suivi.db).
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(process.env.DB_FILE || path.join(DATA_DIR, 'suivi.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS beneficiaires (
  id INTEGER PRIMARY KEY,
  code_empreinte TEXT NOT NULL UNIQUE,   -- empreinte du code, jamais le code en clair
  cree_le TEXT NOT NULL,
  derniere_activite TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS conseillers (
  id INTEGER PRIMARY KEY,
  identifiant TEXT NOT NULL UNIQUE,
  mdp_empreinte TEXT NOT NULL,            -- mot de passe brouillé (scrypt + sel)
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  jeton_empreinte TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('beneficiaire','conseiller')),
  compte_id INTEGER NOT NULL,
  expire_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS profils (
  beneficiaire_id INTEGER PRIMARY KEY REFERENCES beneficiaires(id) ON DELETE CASCADE,
  donnees TEXT NOT NULL DEFAULT '{}',
  maj_le TEXT
);
CREATE TABLE IF NOT EXISTS competences (
  beneficiaire_id INTEGER PRIMARY KEY REFERENCES beneficiaires(id) ON DELETE CASCADE,
  donnees TEXT NOT NULL DEFAULT '{}',
  maj_le TEXT
);
CREATE TABLE IF NOT EXISTS candidatures (
  id INTEGER PRIMARY KEY,
  beneficiaire_id INTEGER NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  entreprise TEXT, poste TEXT, ville TEXT,
  distance_km REAL, distance_estimee INTEGER DEFAULT 0,
  date_envoi TEXT, moyen TEXT, statut TEXT NOT NULL DEFAULT 'a_faire',
  date_relance TEXT, lien TEXT, notes TEXT,
  cree_le TEXT NOT NULL, maj_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS offres (
  id INTEGER PRIMARY KEY,
  beneficiaire_id INTEGER NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  poste TEXT, entreprise TEXT, ville TEXT, texte TEXT,
  mots_cles TEXT, analyse TEXT,
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY,
  beneficiaire_id INTEGER NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('cv','lettre')),
  offre_id INTEGER REFERENCES offres(id) ON DELETE SET NULL,
  contenu TEXT NOT NULL,
  maj_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS actions (
  id INTEGER PRIMARY KEY,
  beneficiaire_id INTEGER NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  semaine INTEGER NOT NULL DEFAULT 1,
  titre TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'a_faire' CHECK (statut IN ('a_faire','faite','reportee')),
  origine TEXT NOT NULL DEFAULT 'perso',
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS partages (
  id INTEGER PRIMARY KEY,
  beneficiaire_id INTEGER NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  jeton_empreinte TEXT NOT NULL UNIQUE,
  accord_le TEXT NOT NULL,                -- date de l'accord coché
  expire_le TEXT NOT NULL,
  revoque_le TEXT,
  cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS suivis_conseiller (
  conseiller_id INTEGER NOT NULL REFERENCES conseillers(id) ON DELETE CASCADE,
  partage_id INTEGER NOT NULL REFERENCES partages(id) ON DELETE CASCADE,
  ajoute_le TEXT NOT NULL,
  PRIMARY KEY (conseiller_id, partage_id)
);
`);

// Plan d'action : date de début et propositions que la personne a supprimées (pour ne pas les reproposer).
db.exec(`CREATE TABLE IF NOT EXISTS plans (
  beneficiaire_id INTEGER PRIMARY KEY REFERENCES beneficiaires(id) ON DELETE CASCADE,
  debut TEXT NOT NULL,
  ignorees TEXT NOT NULL DEFAULT '[]'
);`);

// Petites mises à jour de structure (ajout de colonnes si elles manquent).
function ajouterColonne(table, colonne, definition) {
  const existe = db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === colonne);
  if (!existe) db.exec(`ALTER TABLE ${table} ADD COLUMN ${colonne} ${definition}`);
}
ajouterColonne('actions', 'cle', 'TEXT');            // identifiant de la règle qui a proposé l'action
ajouterColonne('actions', 'raison', 'TEXT');         // pourquoi l'action est proposée
ajouterColonne('actions', 'fait_le', 'TEXT');
ajouterColonne('actions', 'candidature_id', 'INTEGER');
ajouterColonne('partages', 'reference', 'TEXT');      // référence courte, non secrète, vue par le conseiller
ajouterColonne('partages', 'conseiller_id', 'INTEGER'); // conseiller qui a ouvert le lien (un seul)
ajouterColonne('partages', 'ouvert_le', 'TEXT');

module.exports = db;
