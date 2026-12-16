// Crée un espace de démonstration rempli de données FICTIVES (pour un atelier ou une présentation).
// Utilisation : npm run demo   → affiche le code de l'espace créé.
const fs = require('fs');
const path = require('path');
const creerApp = require('../server');

const ilYa = (j) => new Date(Date.now() - j * 864e5).toISOString().slice(0, 10);

(async () => {
  const serveur = creerApp().listen(0, '127.0.0.1');
  await new Promise((ok) => serveur.once('listening', ok));
  const base = `http://127.0.0.1:${serveur.address().port}/api`;
  let cookie = '';
  const api = async (chemin, method = 'GET', body) => {
    const r = await fetch(base + chemin, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: body && JSON.stringify(body) });
    const sc = r.headers.getSetCookie().find((c) => c.startsWith('session='));
    if (sc) cookie = sc.split(';')[0];
    if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
    return r.json();
  };
  const { code } = await api('/espace', 'POST');
  await api('/profil', 'PUT', {
    metier: 'Agent d’entretien', ville: { libelle: 'Villeurbanne (69100)', lat: 45.7719, lon: 4.8902 }, rayonKm: 15,
    transports: ['Transports en commun', 'Vélo'], disponibilites: ['Matin', 'Temps partiel'],
    experiences: [{ poste: 'Employée de caisse', entreprise: 'Supérette (exemple)', ville: 'Lyon', debut: '2021', fin: '2023', missions: 'Nettoyage du magasin\nMise en rayon\nAccueil des clients' }],
    formations: [{ intitule: 'Gestes et postures', organisme: 'Organisme (exemple)', annee: '2024', obtenu: 'oui' }],
  });
  await api('/competences', 'PUT', { savoirs: ['Produits d’entretien'], savoirFaire: ['Désinfecter des sanitaires', 'Trier les déchets'], savoirEtre: ['Ponctuel', 'Autonome', 'Discret'] });
  await api('/candidatures', 'POST', { entreprise: 'Net-Propre (exemple)', poste: 'Agent d’entretien', ville: 'Bron', statut: 'envoyee', moyen: 'Mail', date_envoi: ilYa(14) });
  await api('/candidatures', 'POST', { entreprise: 'Clinique Fictive', poste: 'Agent de service hospitalier', ville: 'Vénissieux', statut: 'entretien', moyen: 'En main propre', date_envoi: ilYa(6), notes: 'Entretien jeudi 10 h' });
  await api('/candidatures', 'POST', { entreprise: 'Mairie (exemple)', poste: 'Agent d’entretien des locaux', ville: 'Saint-Priest', statut: 'a_faire' });
  await api('/offres', 'POST', { texte: fs.readFileSync(path.join(__dirname, '..', 'exemples', 'offre-exemple.txt'), 'utf8'), poste: 'Agent d’entretien', entreprise: 'Net-Propre Services (exemple)' });
  await api('/plan');
  serveur.close();
  console.log('Espace de démonstration créé (données fictives).');
  console.log('  Code : ' + code.slice(0, 3) + ' ' + code.slice(3));
})().catch((e) => { console.error(e.message); process.exit(1); });
