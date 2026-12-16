// Plan d'action semaine par semaine, par règles simples et expliquées.
// Chaque action a une « clé » stable : si la personne la supprime, elle n'est plus reproposée.
//   Semaine 1 : préparer mes outils (et l'urgent : entretiens, relances en retard)
//   Semaine 2 : cibler et postuler
//   Semaine 3 : préparer les entretiens
//   Semaine 4 : relancer et faire le point
const minuscule = (s) => { const t = String(s || '').trim(); return t && !/^[A-ZÉÈ]{2}/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };

const TITRES_SEMAINES = {
  1: 'Préparer mes outils', 2: 'Cibler et postuler', 3: 'Préparer les entretiens', 4: 'Relancer et faire le point',
};
const JOUR = 864e5;
const isoJour = (d) => new Date(d).toISOString().slice(0, 10);

// Numéro de semaine du plan pour une date (1 = semaine de départ).
function semaineDe(dateIso, debutIso) {
  const n = Math.floor((new Date(dateIso + 'T12:00:00Z') - new Date(debutIso + 'T12:00:00Z')) / (7 * JOUR)) + 1;
  return Math.max(1, n);
}

function proposer({ profil = {}, comp = {}, candidatures = [], offres = [], aUnCv = false, debut, aujourdhui }) {
  const actions = [];
  const ajouter = (cle, semaine, titre, raison, extra = {}) => actions.push({ cle, semaine, titre, raison, ...extra });
  const metier = profil.metier ? minuscule(profil.metier) : 'mon métier';
  const ville = profil.ville?.libelle ? profil.ville.libelle.replace(/\s*\(\d+\)$/, '') : '';

  // --- Urgent : entretiens prévus et relances en retard -> semaine en cours
  const semaineActuelle = semaineDe(aujourdhui, debut);
  for (const c of candidatures.filter((x) => x.statut === 'entretien')) {
    ajouter(`entretien:${c.id}`, semaineActuelle, `Préparer l’entretien chez ${c.entreprise || 'l’employeur'}`,
      'Un entretien est prévu : relisez l’offre, préparez 3 exemples vécus et vérifiez le trajet.', { candidature_id: c.id });
  }
  for (const c of candidatures.filter((x) => ['envoyee', 'relance'].includes(x.statut) && x.date_relance)) {
    const semaine = c.date_relance <= aujourdhui ? semaineActuelle : semaineDe(c.date_relance, debut);
    ajouter(`relance:${c.id}:${c.date_relance}`, semaine, `Relancer ${c.entreprise || 'l’entreprise'} (${c.poste || 'candidature'})`,
      `Relance prévue le ${c.date_relance.split('-').reverse().join('/')} : un appel ou un mail court pour redire votre intérêt.`, { candidature_id: c.id });
  }

  // --- Semaine 1 : préparer mes outils
  if (!(profil.experiences || []).length) ajouter('profil:experiences', 1, 'Écrire mes expériences dans Mon profil', 'Votre profil ne contient pas encore d’expérience (travail, stage, bénévolat, aide à un proche : tout compte).');
  if (!profil.ville) ajouter('profil:ville', 1, 'Indiquer ma ville et mon rayon de recherche', 'Sans ville, l’application ne peut pas calculer les distances.');
  const nbComp = ['savoirs', 'savoirFaire', 'savoirEtre'].reduce((n, k) => n + (comp[k] || []).length, 0);
  if (nbComp < 3) ajouter('competences', 1, 'Remplir Mes compétences (savoirs, savoir-faire, qualités)', 'Vos compétences servent à comparer les offres et à faire le CV.');
  if (!aUnCv) ajouter('cv', 1, 'Faire mon CV et le télécharger en PDF', 'Vous n’avez pas encore enregistré de CV.');
  ajouter('cibler:liste', 1, `Lister 5 entreprises où je pourrais travailler comme ${metier}${ville ? `, autour de ${ville}` : ''}${profil.rayonKm ? ` (moins de ${profil.rayonKm} km)` : ''}`,
    'Avoir une liste d’entreprises aide à postuler régulièrement, même sans offre publiée.');

  // --- Semaine 2 : cibler et postuler
  const envoyees = candidatures.filter((c) => c.statut !== 'a_faire').length;
  ajouter('postuler:3', 2, 'Envoyer 3 candidatures (offres ou candidatures spontanées)',
    envoyees ? `Vous avez déjà ${envoyees} candidature${envoyees > 1 ? 's' : ''} en cours : continuez sur votre lancée.` : 'Postuler régulièrement augmente les chances de réponse.');
  for (const c of candidatures.filter((x) => x.statut === 'a_faire').slice(0, 5)) {
    ajouter(`envoyer:${c.id}`, 2, `Envoyer ma candidature : ${c.entreprise || c.poste || 'à faire'}`, 'Elle est notée « À faire » dans votre pense-bête.', { candidature_id: c.id });
  }
  const formationsVues = new Set();
  for (const o of offres) {
    const a = o.analyse || {};
    if ((a.manque || []).some((x) => x.conseil === 'vehicule') && !actions.some((x) => x.cle === 'mobilite')) {
      ajouter('mobilite', 2, 'Vérifier mes trajets et les aides à la mobilité', `L’offre « ${o.poste || 'visée'} » demande un véhicule. Des aides ou solutions existent peut-être (à voir avec votre conseiller).`);
    }
    for (const m of (a.manque || []).filter((x) => x.categorie === 'exigence' && x.conseil && x.conseil !== 'vehicule' && !formationsVues.has(x.conseil))) {
      formationsVues.add(m.conseil);
      ajouter(`formation:${m.conseil}`, 2, `Parler à mon conseiller : ${m.nom}`, `Demandé dans l’offre « ${o.poste || 'visée'} ». Une formation courte ou une aide existe peut-être.`);
    }
    if (a.distance?.depasse && !actions.some((x) => x.cle === 'mobilite')) {
      ajouter('mobilite', 2, 'Vérifier mes trajets et les aides à la mobilité', `L’offre « ${o.poste || 'visée'} » est plus loin que votre rayon (${a.distance.km} km).`);
    }
    for (const m of (a.manque || []).filter((x) => x.categorie === 'qualite' || x.categorie === 'technique').slice(0, 2)) {
      ajouter(`exemple:${o.id}:${m.nom}`, 3, `Préparer un exemple pour « ${m.nom} »`, `L’offre « ${o.poste || 'visée'} » le demande. Si vous l’avez déjà fait ou vécu, notez un exemple court.`);
    }
  }

  // --- Semaine 3 : préparer les entretiens
  ajouter('entretien:presentation', 3, 'Préparer ma présentation en 1 minute', 'Qui je suis, ce que je sais faire, ce que je cherche : à dire à voix haute plusieurs fois.');
  ajouter('entretien:questions', 3, 'Préparer 2 questions à poser à l’employeur', 'Par exemple : les horaires, l’équipe, comment se passe l’arrivée dans le poste.');

  // --- Semaine 4 : relancer et faire le point
  ajouter('point:conseiller', 4, 'Faire le point avec mon conseiller', 'Regarder ensemble les candidatures envoyées, les réponses et la suite du plan.');
  ajouter('point:tableau', 4, 'Mettre à jour mon pense-bête de candidatures', 'Noter les réponses reçues, les refus et les nouvelles dates de relance.');

  return actions;
}

module.exports = { proposer, semaineDe, TITRES_SEMAINES, isoJour };
