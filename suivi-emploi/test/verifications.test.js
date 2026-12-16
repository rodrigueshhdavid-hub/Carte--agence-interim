// Les vérifications de la recette, rejouables : npm test
// Elles utilisent une base vide, temporaire, et uniquement des données fictives.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'suivi-test-'));
const creerApp = require('../server');
const db = require('../src/db');
const { hacherMotDePasse } = require('../src/securite');

let serveur, base;
test.before(async () => {
  serveur = creerApp().listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
});
test.after(() => { serveur.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

// Un petit « navigateur » qui garde son cookie de session.
function visiteur() {
  let cookie = '';
  return async (chemin, { method = 'GET', body, brut } = {}) => {
    const rep = await fetch(base + chemin, {
      method,
      headers: { ...(cookie && { Cookie: cookie }), ...(body !== undefined && { 'Content-Type': brut ? 'text/csv' : 'application/json' }) },
      body: body === undefined ? undefined : brut ? body : JSON.stringify(body),
    });
    const sc = rep.headers.getSetCookie().find((c) => c.startsWith('session='));
    if (sc) cookie = sc.split(';')[0];
    const type = rep.headers.get('content-type') || '';
    const donnees = type.includes('json') ? await rep.json() : Buffer.from(await rep.arrayBuffer());
    return { statut: rep.status, donnees, type, entetes: rep.headers };
  };
}
const ilYa = (j) => new Date(Date.now() - j * 864e5).toISOString().slice(0, 10);

const moi = visiteur();
let code;

test('1. Créer un espace, quitter, revenir avec le code', async () => {
  const cree = await moi('/espace', { method: 'POST' });
  assert.equal(cree.statut, 201);
  code = cree.donnees.code;
  assert.match(code, /^[A-HJKMNP-Z2-9]{6}$/);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM beneficiaires').all()).includes(code), 'le code ne doit jamais être stocké en clair');
  await moi('/deconnexion', { method: 'POST' });
  assert.equal((await moi('/moi')).donnees.connecte, false);
  assert.equal((await moi('/profil')).statut, 401);
  assert.equal((await moi('/connexion', { method: 'POST', body: { code: 'AAAAAA' } })).statut, 401);
  const tape = code.toLowerCase().slice(0, 3) + ' ' + code.toLowerCase().slice(3);
  assert.equal((await moi('/connexion', { method: 'POST', body: { code: tape } })).statut, 200);
  assert.equal((await moi('/moi')).donnees.type, 'beneficiaire');
});

test('Profil et compétences (seul le métier est obligatoire)', async () => {
  assert.equal((await moi('/profil', { method: 'PUT', body: {} })).statut, 400);
  const p = await moi('/profil', { method: 'PUT', body: {
    metier: 'Agent d’entretien', ville: { libelle: 'Villeurbanne (69100)', lat: 45.7719, lon: 4.8902 }, rayonKm: 15,
    experiences: [{ poste: 'Employée de caisse', entreprise: 'Supérette (exemple)', debut: '2021', fin: '2023', missions: 'Nettoyage du magasin\nMise en rayon' }],
    formations: [{ intitule: 'Gestes et postures', obtenu: 'oui' }],
  } });
  assert.equal(p.statut, 200);
  assert.equal((await moi('/competences', { method: 'PUT', body: { savoirFaire: ['Désinfecter des sanitaires', 'Utiliser une autolaveuse'], savoirEtre: ['Ponctuel', 'Autonome'] } })).statut, 200);
  const props = await moi('/competences/propositions', { method: 'POST', body: {} });
  assert.ok(props.donnees.length > 0 && props.donnees.every((x) => x.nom && x.raison), 'chaque proposition a une raison');
});

test('3. Ajouter, modifier, filtrer et exporter des candidatures', async () => {
  const a = await moi('/candidatures', { method: 'POST', body: { entreprise: 'Net-Propre (exemple)', poste: 'Agent d’entretien', ville: 'Bron', statut: 'envoyee', date_envoi: ilYa(20) } });
  assert.equal(a.statut, 201);
  assert.ok(a.donnees.distance_km > 0 && a.donnees.distance_estimee, 'distance estimée');
  assert.ok(a.donnees.date_relance, 'date de relance proposée');
  await moi('/candidatures', { method: 'POST', body: { entreprise: 'Clinique Fictive', poste: 'ASH', ville: 'Vénissieux', statut: 'a_faire' } });
  const m = await moi('/candidatures/' + a.donnees.id, { method: 'PUT', body: { ...a.donnees, notes: 'Relancée par téléphone', distance_km: 14, distance_estimee: 0 } });
  assert.equal(m.donnees.distance_km, 14);
  assert.equal(m.donnees.distance_estimee, 0, 'la distance corrigée à la main est gardée');
  const f = await moi('/candidatures?statut=envoyee');
  assert.equal(f.donnees.candidatures.length, 1);
  assert.equal(f.donnees.total, 2);
  assert.equal(f.donnees.relancesEnRetard, 1);
  const csv = await moi('/candidatures/export.csv');
  assert.match(csv.donnees.toString('utf8'), /Net-Propre \(exemple\);Agent d’entretien;Bron;14;Non/);
  const xlsx = await moi('/candidatures/export.xlsx');
  assert.equal(xlsx.donnees.subarray(0, 2).toString(), 'PK', 'fichier Excel valide');
  const imp = await moi('/candidatures/import', { method: 'POST', brut: true, body: 'Entreprise;Poste;Statut\nBoulangerie (exemple);Vendeur;Envoyée\n=HACK();x;\n' });
  assert.equal(imp.donnees.ajoutees, 2);
  const csv2 = (await moi('/candidatures/export.csv')).donnees.toString('utf8');
  assert.ok(csv2.includes("'=HACK()"), 'les formules sont neutralisées à l’export');
});

let offreId;
test('4. Coller une offre : mots-clés, adéquation, distance, pistes', async () => {
  const texte = fs.readFileSync(path.join(__dirname, '..', 'exemples', 'offre-exemple.txt'), 'utf8');
  const o = await moi('/offres', { method: 'POST', body: { texte, poste: 'Agent d’entretien', entreprise: 'Net-Propre Services (exemple)' } });
  assert.equal(o.statut, 201);
  offreId = o.donnees.id;
  const a = o.donnees;
  assert.ok(a.motsCles.length >= 5, 'mots-clés repérés');
  assert.ok(a.adequation.libelle && a.adequation.raisons.length > 0, 'adéquation avec des raisons');
  assert.ok(a.correspond.length > 0, 'des points qui correspondent');
  assert.equal(a.distance.estimation, true, 'distance marquée comme estimation');
  assert.ok(a.distance.km > 0 && a.distance.km < 15);
  assert.ok(a.pistes, 'des pistes');
  assert.match(a.avertissement, /ne dit rien de votre valeur/);
});

test('5. CV et lettre en PDF, sans rien inventer', async () => {
  for (const type of ['cv', 'lettre']) {
    for (const q of ['', `?offre=${offreId}`]) {
      const d = await moi(`/documents/${type}${q}`);
      assert.equal(d.statut, 200);
      assert.deepEqual(d.donnees.problemes, [], `${type}${q} : rien d’inventé`);
      assert.equal((await moi(`/documents/${type}${q}`, { method: 'PUT', body: d.donnees.contenu })).statut, 200);
      const pdf = await moi(`/documents/${type}/pdf${q}`);
      assert.equal(pdf.donnees.subarray(0, 4).toString(), '%PDF');
    }
  }
});

test('6. Plan généré, actions cochées, relances visibles', async () => {
  const plan = await moi('/plan');
  assert.ok(plan.donnees.semaines.length >= 4);
  const actions = plan.donnees.semaines.flatMap((s) => s.actions);
  assert.ok(actions.length >= 5 && actions.every((a) => a.raison || a.origine === 'perso'), 'chaque action proposée a une raison');
  const coche = await moi(`/plan/actions/${actions[0].id}`, { method: 'PATCH', body: { choix: 'faite' } });
  assert.equal(coche.donnees.faites, 1);
  assert.equal(plan.donnees.relances.enRetard.length, 1);
  assert.equal((await moi('/rappels')).donnees.relancesEnRetard, 1);
});

test('2. Lien de partage : accord, ouverture par le conseiller, arrêt', async () => {
  assert.equal((await moi('/partages', { method: 'POST', body: { jours: 30 } })).statut, 400, 'pas de lien sans accord');
  const lien = (await moi('/partages', { method: 'POST', body: { accord: true, jours: 30 } })).donnees;
  assert.ok(lien.jeton && lien.reference);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM partages').all()).includes(lien.jeton), 'le lien n’est pas stocké en clair');

  db.prepare('INSERT INTO conseillers (identifiant, mdp_empreinte, cree_le) VALUES (?,?,?)').run('test.conseiller', hacherMotDePasse('mot-de-passe-test'), new Date().toISOString());
  const cons = visiteur();
  assert.equal((await cons('/conseiller/suivis', { method: 'POST', body: { jeton: lien.jeton } })).statut, 401, 'il faut être connecté comme conseiller');
  assert.equal((await cons('/conseiller/connexion', { method: 'POST', body: { identifiant: 'test.conseiller', motDePasse: 'faux' } })).statut, 401);
  assert.equal((await cons('/conseiller/connexion', { method: 'POST', body: { identifiant: 'test.conseiller', motDePasse: 'mot-de-passe-test' } })).statut, 200);
  const suivi = (await cons('/conseiller/suivis', { method: 'POST', body: { jeton: lien.jeton } })).donnees;
  const liste = (await cons('/conseiller/suivis')).donnees;
  assert.equal(liste[0].reference, lien.reference);
  assert.equal(liste[0].relancesEnRetard, 1);
  assert.ok(liste[0].derniere_activite);
  const fiche = await cons('/conseiller/suivis/' + suivi.id);
  assert.equal(fiche.statut, 200);
  assert.equal(fiche.donnees.liste.length, 4);
  assert.equal((await cons(`/conseiller/suivis/${suivi.id}/export.xlsx`)).statut, 200);
  // Lecture seule : le conseiller ne peut rien modifier chez la personne.
  assert.equal((await cons('/candidatures', { method: 'POST', body: { entreprise: 'x' } })).statut, 401);

  assert.equal((await moi('/partages/' + lien.id, { method: 'DELETE' })).statut, 200);
  assert.equal((await cons('/conseiller/suivis/' + suivi.id)).statut, 410);
  assert.equal((await cons(`/conseiller/suivis/${suivi.id}/export.csv`)).statut, 410);
  assert.equal((await cons('/conseiller/suivis', { method: 'POST', body: { jeton: lien.jeton } })).statut, 410);
  assert.deepEqual(Object.keys((await cons('/conseiller/suivis')).donnees[0]).sort(), ['etat', 'expire_le', 'id', 'reference', 'revoque_le']);
});

test('8. Aucune donnée visible sans code ou lien valide', async () => {
  const inconnu = visiteur();
  const routes = ['/profil', '/competences', '/communes?q=lyon', '/candidatures', '/candidatures/export.csv', '/distance?vers=Lyon',
    '/offres', `/offres/${offreId}`, '/documents/cv', '/documents/lettre/pdf', '/plan', '/rappels', '/partages',
    '/conseiller/suivis', '/conseiller/suivis/1', '/conseiller/suivis/1/export.csv', '/conseiller/moi'];
  for (const r of routes) assert.equal((await inconnu(r)).statut, 401, r);
  // Une autre personne ne voit rien de la première.
  const autre = visiteur();
  await autre('/espace', { method: 'POST' });
  assert.equal((await autre('/candidatures')).donnees.total, 0);
  assert.equal((await autre(`/offres/${offreId}`)).statut, 404);
  assert.equal((await autre('/conseiller/suivis')).statut, 401);
});
