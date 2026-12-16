// CV et lettre de motivation par modèles de texte.
// RÈGLE ABSOLUE : on ne fait que reprendre et mettre en forme ce que la personne a écrit.
// Aucun diplôme, aucune expérience, aucune compétence n'est ajouté.
// La fonction verifierSansInvention() contrôle cette règle (elle est utilisée par les tests).
const geo = require('../geo');

const majuscule = (s) => { const t = String(s || '').trim(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const minuscule = (s) => { const t = String(s || '').trim(); return t && !/^[A-ZÉÈ]{2}/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };
const unique = (arr) => { const vus = new Set(); return arr.filter((x) => { const k = geo.sansAccents(x); if (!x || vus.has(k)) return false; vus.add(k); return true; }); };
// « de » + élision : « poste d’agent », « poste de vendeur ».
const de = (mot) => (/^[aeiouyhàâéèêîôû]/i.test(geo.sansAccents(mot)) ? 'd’' : 'de ') + mot;
const listeFr = (arr) => (arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' et ' + arr[arr.length - 1]);

// Découpe « encaisser, accueil du public ; nettoyage » en lignes de missions.
function decouperMissions(texte) {
  return String(texte || '').split(/\n|;|•|,(?![^(]*\))|\.\s/).map((m) => majuscule(m.replace(/^[-–*\s]+/, '').replace(/\.$/, ''))).filter((m) => m.length > 1);
}

function periode(e) {
  if (e.debut && e.fin) return `${e.debut} – ${e.fin}`;
  if (e.debut) return `Depuis ${e.debut}`;
  return e.fin || '';
}

function etatFormation(f) {
  if (f.obtenu === 'en_cours') return 'en cours';
  if (f.obtenu === 'oui') return 'obtenu';
  if (f.obtenu === 'non') return 'suivie';
  return '';
}

// Les éléments de l'offre que la personne possède (d'après l'analyse de l'offre).
function motsMisEnAvant(analyse) {
  return analyse ? analyse.correspond.filter((m) => m.categorie !== 'condition').map((m) => m.nom) : [];
}
// Ce texte de la personne parle-t-il d'un des éléments de l'offre qu'elle possède ?
function estEnAvant(texte, analyse) {
  if (!analyse) return false;
  const { LEXIQUE } = require('./lexique');
  const n = ' ' + geo.sansAccents(texte) + ' ';
  return analyse.correspond.some((m) => {
    const e = LEXIQUE.find((x) => x.nom === m.nom);
    const variantes = e ? [...e.variantes, e.nom] : [m.nom];
    return variantes.some((v) => n.includes(' ' + geo.sansAccents(v).trim()));
  });
}
const enAvantDabord = (liste, analyse, texteDe = (x) => x) =>
  [...liste.filter((x) => estEnAvant(texteDe(x), analyse)), ...liste.filter((x) => !estEnAvant(texteDe(x), analyse))];

const NOMS_QUALITES = {
  ponctuel: 'ponctualité', patient: 'patience', autonome: 'autonomie', rigoureux: 'rigueur', souriant: 'sourire',
  'a l ecoute': 'écoute', organise: 'sens de l’organisation', dynamique: 'dynamisme', discret: 'discrétion',
  fiable: 'fiabilité', curieux: 'curiosité', 'calme sous pression': 'calme sous pression', polyvalent: 'polyvalence',
  'poli et courtois': 'politesse', motive: 'motivation', perseverant: 'persévérance',
};
const qualiteEnNom = (q) => NOMS_QUALITES[geo.sansAccents(q)] || minuscule(q);

// ---------- CV ----------
function genererCv(profil = {}, comp = {}, offre = null, coordonnees = {}) {
  const analyse = offre ? offre.analyse : null;
  const transversales = (comp.transversales || []).filter((t) => t.statut === 'acceptee').map((t) => t.nom);
  const competences = unique([...(comp.savoirFaire || []), ...transversales, ...(comp.savoirs || [])]);
  const qualites = unique(comp.savoirEtre || []);
  const experiences = (profil.experiences || []).map((e) => {
    const missions = decouperMissions(e.missions);
    return { poste: e.poste, entreprise: e.entreprise, ville: e.ville, periode: periode(e), missions: enAvantDabord(missions, analyse) };
  });
  const formations = (profil.formations || []).map((f) => [f.intitule, f.organisme, f.annee, etatFormation(f)].filter(Boolean).join(' — '));
  const permis = (profil.permis || []).filter((p) => p !== 'Pas de permis');
  const infos = [];
  if (permis.length) infos.push('Permis : ' + permis.join(', '));
  if ((profil.transports || []).length) infos.push('Déplacements : ' + profil.transports.map(minuscule).join(', '));
  if ((profil.disponibilites || []).length) infos.push('Disponibilités : ' + profil.disponibilites.map(minuscule).join(', ') + (profil.disponibilitesNote ? ` (${profil.disponibilitesNote})` : ''));

  const titre = (offre && offre.poste) || profil.metier || '';
  const phrases = [];
  if (titre) phrases.push(`Recherche un poste ${de(minuscule(titre))}${profil.ville?.libelle ? ` (secteur ${profil.ville.libelle.replace(/\s*\(\d+\)$/, '')})` : ''}.`);
  const postes = unique(experiences.map((e) => e.poste).filter(Boolean)).map(minuscule);
  if (postes.length) phrases.push(`Expérience : ${listeFr(postes.slice(0, 3))}.`);
  const qualitesAccroche = enAvantDabord(qualites, analyse).slice(0, 3).map(qualiteEnNom);
  if (qualitesAccroche.length) phrases.push(`Points forts : ${listeFr(qualitesAccroche)}.`);

  return {
    type: 'cv', offreId: offre ? offre.id : null,
    nom: coordonnees.nom || '', telephone: coordonnees.telephone || '', email: coordonnees.email || '',
    ville: profil.ville?.libelle || '',
    titre: majuscule(titre), accroche: phrases.join(' '),
    competences: enAvantDabord(competences, analyse).slice(0, 10),
    experiences, formations, qualites: enAvantDabord(qualites, analyse), infos,
    misEnAvant: motsMisEnAvant(analyse),
  };
}

// ---------- Lettre ----------
function genererLettre(profil = {}, comp = {}, offre = null, coordonnees = {}) {
  const analyse = offre ? offre.analyse : null;
  const poste = (offre && offre.poste) || profil.metier || 'le poste proposé';
  const entreprise = (offre && offre.entreprise) || '';
  const villeOffre = analyse?.ville?.libelle || analyse?.ville?.nom || '';
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const lieu = profil.ville?.libelle ? profil.ville.libelle.replace(/\s*\(\d+\)$/, '') : '';

  const paragraphes = [];
  paragraphes.push(`Je vous adresse ma candidature pour le poste ${de(minuscule(poste))}${entreprise ? ` au sein de ${entreprise}` : ''}.`);

  const exp = enAvantDabord(profil.experiences || [], analyse, (e) => [e.poste, e.missions].join(' '))[0];
  if (exp && (exp.poste || exp.missions)) {
    const missions = enAvantDabord(decouperMissions(exp.missions), analyse).slice(0, 3).map(minuscule);
    const quand = exp.debut && exp.fin ? `, de ${exp.debut} à ${exp.fin}` : exp.debut ? `, depuis ${exp.debut}` : '';
    paragraphes.push(`J’ai travaillé comme ${minuscule(exp.poste || 'salarié')}${exp.entreprise ? ` chez ${exp.entreprise}` : ''}${quand}.`
      + (missions.length ? ` Mes missions : ${listeFr(missions)}.` : ''));
  }
  const savoirFaire = enAvantDabord(comp.savoirFaire || [], analyse).slice(0, 3).map(minuscule);
  if (savoirFaire.length) paragraphes.push(`Je sais : ${listeFr(savoirFaire)}.`);
  const qualites = enAvantDabord(comp.savoirEtre || [], analyse).slice(0, 3).map(qualiteEnNom);
  if (qualites.length) paragraphes.push(`Mes points forts : ${listeFr(qualites)}${analyse && qualites.length ? ', utiles pour ce poste' : ''}.`);
  const formation = (profil.formations || []).find((f) => f.obtenu === 'oui' || f.obtenu === 'en_cours') || (profil.formations || [])[0];
  if (formation) paragraphes.push(`J’ai suivi la formation « ${formation.intitule.replace(/^formation\s+/i, '')} »${formation.obtenu === 'en_cours' ? ' (en cours)' : formation.obtenu === 'oui' ? ' (obtenue)' : ''}.`);
  if ((profil.disponibilites || []).length) paragraphes.push(`Mes disponibilités : ${profil.disponibilites.map(minuscule).join(', ')}.`);
  paragraphes.push('Je souhaite vous rencontrer pour vous présenter ma motivation. Je reste disponible pour un entretien.');

  return {
    type: 'lettre', offreId: offre ? offre.id : null,
    nom: coordonnees.nom || '', telephone: coordonnees.telephone || '', email: coordonnees.email || '',
    ville: profil.ville?.libelle || '',
    destinataire: [entreprise, villeOffre].filter(Boolean).join('\n'),
    lieuDate: `${lieu ? lieu + ', le ' : 'Le '}${date}`,
    objet: `Candidature au poste ${de(minuscule(poste))}`,
    corps: ['Madame, Monsieur,', ...paragraphes, 'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.'].join('\n\n'),
  };
}

// ---------- Contrôle « aucun fait inventé » ----------
// Vérifie que chaque compétence, qualité, expérience et formation du document vient du profil.
function verifierSansInvention(doc, profil = {}, comp = {}, offre = null) {
  const src = (s) => geo.sansAccents(s).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const corpus = src(JSON.stringify([profil, comp, offre ? { poste: offre.poste, entreprise: offre.entreprise } : null]));
  const absent = (t) => t && !corpus.includes(src(t));
  const problemes = [];
  if (doc.type === 'cv') {
    for (const c of doc.competences || []) if (absent(c)) problemes.push('Compétence : ' + c);
    for (const q of doc.qualites || []) if (absent(q)) problemes.push('Qualité : ' + q);
    for (const e of doc.experiences || []) {
      for (const champ of ['poste', 'entreprise', 'ville']) if (absent(e[champ])) problemes.push(`Expérience (${champ}) : ${e[champ]}`);
      for (const m of e.missions || []) if (absent(m)) problemes.push('Mission : ' + m);
    }
    for (const f of doc.formations || []) if (absent(f.split(' — ')[0])) problemes.push('Formation : ' + f);
  } else {
    // Dans la lettre : chaque élément entre « » ou après « : » doit venir du profil.
    for (const m of doc.corps.matchAll(/« ([^»]+) »/g)) if (absent(m[1])) problemes.push('Formation citée : ' + m[1]);
    const diplomes = /(cap|bep|bac|bts|dut|licence|master|titre professionnel|caces|permis [a-z])\b/g;
    const corpsN = src(doc.corps);
    for (const d of corpsN.matchAll(diplomes)) if (!corpus.includes(d[1])) problemes.push('Diplôme ou permis non saisi : ' + d[1]);
  }
  return problemes;
}

module.exports = { genererCv, genererLettre, verifierSansInvention, decouperMissions };
