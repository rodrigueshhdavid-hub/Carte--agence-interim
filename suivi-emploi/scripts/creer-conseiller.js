// Crée (ou réinitialise) un accès conseiller.
// Utilisation : npm run conseiller -- identifiant
// Le mot de passe est créé au hasard et affiché UNE seule fois. Il est enregistré brouillé (scrypt).
const crypto = require('crypto');
const db = require('../src/db');
const { hacherMotDePasse } = require('../src/securite');

const identifiant = String(process.argv[2] || '').trim().toLowerCase();
if (!/^[a-z0-9._-]{3,40}$/.test(identifiant)) {
  console.error('Donnez un identifiant de 3 à 40 caractères (lettres, chiffres, point, tiret).');
  console.error('Exemple : npm run conseiller -- conseiller.lyon1');
  process.exit(1);
}
// Mot de passe lisible : 4 groupes de 4 caractères sans lettres qui se confondent.
const A = 'abcdefghjkmnpqrstuvwxyz23456789';
const mdp = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => A[crypto.randomInt(A.length)]).join('')).join('-');

const existe = db.prepare('SELECT id FROM conseillers WHERE identifiant = ?').get(identifiant);
if (existe) {
  db.prepare('UPDATE conseillers SET mdp_empreinte = ? WHERE id = ?').run(hacherMotDePasse(mdp), existe.id);
  db.prepare("DELETE FROM sessions WHERE type = 'conseiller' AND compte_id = ?").run(existe.id);
  console.log('Accès conseiller réinitialisé.');
} else {
  db.prepare('INSERT INTO conseillers (identifiant, mdp_empreinte, cree_le) VALUES (?,?,?)')
    .run(identifiant, hacherMotDePasse(mdp), new Date().toISOString());
  console.log('Accès conseiller créé.');
}
console.log('  Identifiant  : ' + identifiant);
console.log('  Mot de passe : ' + mdp);
console.log('Notez-le maintenant : il ne sera plus affiché. Il peut être changé dans l’espace conseiller.');
