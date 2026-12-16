// Efface les espaces sans activité depuis N mois (12 par défaut) et les sessions expirées.
// Utilisation : npm run purger            (12 mois)
//               npm run purger -- 6       (6 mois)
// À lancer régulièrement (tâche planifiée chez l'hébergeur) : c'est la durée de conservation des données.
const db = require('../src/db');

const mois = Math.max(1, Number(process.argv[2]) || 12);
const limite = new Date();
limite.setMonth(limite.getMonth() - mois);
const espaces = db.prepare('DELETE FROM beneficiaires WHERE derniere_activite < ?').run(limite.toISOString()).changes;
const sessions = db.prepare('DELETE FROM sessions WHERE expire_le < ?').run(new Date().toISOString()).changes;
console.log(`${espaces} espace(s) sans activité depuis ${mois} mois effacé(s), ${sessions} session(s) expirée(s) supprimée(s).`);
