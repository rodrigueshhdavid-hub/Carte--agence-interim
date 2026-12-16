// Analyse d'une offre d'emploi par règles (sans IA) :
// mots-clés -> comparaison au profil -> indication d'adéquation -> distance -> pistes.
// Principe : on explique toujours pourquoi, on ne juge jamais la personne.
const geo = require('../geo');
const { LEXIQUE } = require('./lexique');
const { famillesPourMetier } = require('./metiers');

// ---------- Outils de texte ----------
const norm = (t) => ' ' + geo.sansAccents(t).replace(/[.,;:!?()«»"“”\[\]{}*•·–—_|+]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const echapperRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CACHE_RE = new Map();
function motif(variante) {
  if (CACHE_RE.has(variante)) return CACHE_RE.get(variante);
  const brut = geo.sansAccents(variante).replace(/[.,;:!?()«»"“”]/g, ' ').replace(/\s+/g, ' ');
  const v = brut.trim();
  const motEntier = v.length <= 3 || /\s$/.test(variante);
  const re = new RegExp('(^| )' + echapperRe(v) + (motEntier ? '(?= |$)' : ''));
  CACHE_RE.set(variante, re);
  return re;
}
const contient = (texteNorm, variantes) => variantes.some((v) => motif(v).test(texteNorm));

// Petit extrait de l'offre autour du mot trouvé (pour montrer « où » on l'a lu).
function extrait(texteOriginal, variantes) {
  const n = norm(texteOriginal);
  for (const v of variantes) {
    const m = motif(v).exec(n);
    if (m) {
      // On retrouve la position approximative dans le texte d'origine (même longueur à 1-2 près).
      const debut = Math.max(0, m.index - 45), fin = Math.min(texteOriginal.length, m.index + v.length + 55);
      return (debut > 0 ? '…' : '') + texteOriginal.slice(debut, fin).replace(/\s+/g, ' ').trim() + (fin < texteOriginal.length ? '…' : '');
    }
  }
  return '';
}

const MOTS_EXIGE = /(exige|obligatoire|indispensable|imperati|requis|necessaire|impose)/;
const MOTS_SOUHAITE = /(souhait|apprecie|serait un plus|est un plus|un atout|idealement|de preference)/;

// ---------- 1. Mots-clés ----------
function motsCles(texte) {
  const n = norm(texte);
  // On découpe en phrases pour savoir si un mot est « exigé » ou « souhaité ».
  const phrases = String(texte).split(/[\n.;!?•]+/).map(norm);
  const trouves = [];
  for (const e of LEXIQUE) {
    const variantes = [...e.variantes, e.nom];
    if (!contient(n, variantes)) continue;
    const phrase = phrases.find((p) => contient(p, variantes)) || '';
    trouves.push({
      nom: e.nom, categorie: e.categorie, conseil: e.conseil,
      exige: MOTS_EXIGE.test(phrase), souhaite: !MOTS_EXIGE.test(phrase) && MOTS_SOUHAITE.test(phrase),
      extrait: extrait(texte, variantes),
    });
  }
  return trouves;
}

// Expérience demandée : « 2 ans d'expérience », « expérience exigée », etc.
function experienceDemandee(texte) {
  const n = norm(texte);
  let m = n.match(/ (\d{1,2}) (?:a |a\s)?(?:ans?|annees?) (?:minimum |au moins |mini )?(?:d )?(?:une )?experience/)
    || n.match(/ experience (?:de |d au moins |minimum de |minimum |significative de |d )?(\d{1,2}) (?:ans?|annees?)/);
  const debutants = / (debutant|debutants|sans experience|aucune experience|formation assuree|formation en interne)/.test(n);
  const ferme = !debutants && / experience (?:exigee|requise|obligatoire|indispensable|imperative|significative|confirmee)/.test(n);
  if (m) return { annees: Number(m[1]), texte: `${m[1]} an${Number(m[1]) > 1 ? 's' : ''} d’expérience`, exige: !debutants };
  if (/ experience (?:exigee|requise|obligatoire|indispensable|significative|confirmee|similaire|souhaitee|appreciee|dans le|sur un poste)/.test(n)
    || / (?:premiere|une) experience (?:reussie|dans|sur|en)/.test(n)) return { annees: null, texte: 'Une expérience dans ce domaine', exige: ferme, souhaite: !ferme };
  return null;
}

// Ville du poste : code postal dans le texte, ou « Lieu : … », « basé à … ».
// « pres » = domicile : en cas de communes homonymes, on prend la plus proche.
function villeDansTexte(texte, pres = null) {
  const t = String(texte);
  for (const m of t.matchAll(/\b(\d{5})\b/g)) {
    const r = geo.chercher(m[1], 20, pres);
    if (!r.length) continue;
    const n = norm(t);
    const nommee = r.find((c) => n.includes(' ' + norm(c.nom).trim() + ' '));
    return nommee || r[0];
  }
  const re = /(?:[Ll]ieu(?: de travail)?|[Ll]ocalisation|[Vv]ille|[Ss]itu[ée]e? [àa]|[Bb]as[ée]e? [àa]|[Ss]ecteur(?: de)?)\s*:?\s*([A-ZÉÈÀÂÎÔ][\wÀ-ÿ'’ -]{2,40})/g;
  for (const m of t.matchAll(re)) {
    // On essaie « Lyon 7e arrondissement », puis « Lyon 7e », puis « Lyon »…
    const mots = m[1].split(/[\s,]+/).filter(Boolean).slice(0, 4);
    while (mots.length) {
      const nom = mots.join(' ');
      const c = geo.chercher(nom, 1, pres)[0];
      if (c && geo.sansAccents(c.nom).startsWith(geo.sansAccents(mots[0]))) return c;
      mots.pop();
    }
  }
  return null;
}

// ---------- 2. Ce que la personne a écrit ----------
function sourcesProfil(profil = {}, comp = {}) {
  const s = [];
  if (profil.metier) s.push({ source: 'votre métier recherché', texte: profil.metier });
  for (const e of profil.experiences || []) s.push({ source: `votre expérience « ${e.poste || e.entreprise || ''} »`, texte: [e.poste, e.missions].join(' ; ') });
  for (const f of profil.formations || []) s.push({ source: `votre formation « ${f.intitule} »`, texte: f.intitule, obtenu: f.obtenu });
  if (comp.savoirs?.length) s.push({ source: 'vos savoirs', texte: comp.savoirs.join(' ; ') });
  if (comp.savoirFaire?.length) s.push({ source: 'vos savoir-faire', texte: comp.savoirFaire.join(' ; ') });
  if (comp.savoirEtre?.length) s.push({ source: 'votre savoir-être', texte: comp.savoirEtre.join(' ; ') });
  const acceptees = (comp.transversales || []).filter((t) => t.statut === 'acceptee').map((t) => t.nom);
  if (acceptees.length) s.push({ source: 'vos compétences transversales', texte: acceptees.join(' ; ') });
  if (profil.permis?.length) s.push({ source: 'vos permis', texte: profil.permis.join(' ; ') });
  return s.map((x) => ({ ...x, norm: norm(x.texte) }));
}

// Années d'expérience à peu près (à partir des années écrites, sinon inconnues).
function anneesExperience(profil) {
  let total = 0, connues = false;
  for (const e of profil.experiences || []) {
    const d = Number((String(e.debut).match(/\d{4}/) || [])[0]);
    const f = Number((String(e.fin).match(/\d{4}/) || [])[0]) || (d ? new Date().getFullYear() : 0);
    if (d && f >= d) { total += Math.max(0.5, f - d); connues = true; }
  }
  return { total, connues, nombre: (profil.experiences || []).length };
}

// ---------- 3. Comparaison ----------
const POIDS = { exigence: 3, technique: 2, savoir: 1, qualite: 1 };

function comparer(mots, profil, comp, experience) {
  const sources = sourcesProfil(profil, comp);
  const dispos = new Set(profil.disponibilites || []);
  const transports = new Set(profil.transports || []);
  const correspond = [], manque = [], aVerifier = [], infos = [];

  for (const m of mots) {
    const entree = LEXIQUE.find((e) => e.nom === m.nom);
    const variantes = [...entree.variantes, entree.nom];
    if (m.categorie === 'condition') {
      if (m.nom === 'Débutant accepté') { infos.push({ ...m, texte: 'L’offre accepte les débutants ou prévoit une formation.' }); continue; }
      const dispo = (m.conseil || '').startsWith('dispo:') ? m.conseil.slice(6) : null;
      if (dispo && dispos.has(dispo)) correspond.push({ ...m, ou: 'vos disponibilités', scoree: false });
      else if (dispo) aVerifier.push({ ...m, texte: `L’offre parle de « ${m.nom.toLowerCase()} ». Ce n’est pas dans vos disponibilités : vérifiez si c’est possible pour vous.` });
      else infos.push({ ...m, texte: `À noter : ${m.nom}.` });
      continue;
    }
    if (m.nom === 'Véhicule personnel') {
      if (transports.has('Voiture') || transports.has('Scooter ou moto')) correspond.push({ ...m, ou: 'vos moyens de transport', scoree: true });
      else manque.push({ ...m, scoree: true });
      continue;
    }
    const trouve = sources.find((s) => contient(s.norm, variantes));
    if (trouve && trouve.obtenu === 'non') aVerifier.push({ ...m, texte: `${m.nom} : vous avez suivi cette formation sans l’obtenir. Dites-le simplement, c’est une expérience utile.` });
    else if (trouve) correspond.push({ ...m, ou: trouve.source, scoree: true });
    else manque.push({ ...m, scoree: true });
  }

  // Expérience demandée
  if (experience) {
    const a = anneesExperience(profil);
    const ok = experience.annees == null ? a.nombre > 0 : a.connues && a.total >= experience.annees;
    const item = { nom: experience.texte, categorie: 'exigence', exige: !!experience.exige, souhaite: !!experience.souhaite, scoree: true };
    if (ok) correspond.push({ ...item, ou: 'vos expériences' });
    else if (experience.annees != null && a.nombre > 0 && !a.connues) aVerifier.push({ ...item, texte: `L’offre demande ${experience.texte}. Ajoutez les années de vos expériences pour le vérifier.` });
    else manque.push(item);
  }
  return { correspond, manque, aVerifier, infos };
}

// ---------- 4. Indication d'adéquation ----------
const NIVEAUX = {
  plutot_adapte: { libelle: 'Plutôt adapté', phrase: 'Votre profil correspond déjà à une bonne partie de ce que demande l’offre.' },
  a_travailler: { libelle: 'À travailler', phrase: 'Plusieurs points correspondent. Quelques éléments sont à préparer ou à compléter avant de postuler.' },
  eloigne: { libelle: 'Éloigné pour l’instant', phrase: 'L’offre demande surtout des choses que vous n’avez pas encore indiquées. Ce n’est pas un jugement sur vous : regardez les pistes ci-dessous.' },
  profil_incomplet: { libelle: 'Profil à compléter', phrase: 'Vous n’avez pas encore écrit vos expériences ni vos compétences : la comparaison n’est pas possible. Remplissez Mon profil et Mes compétences, puis revenez.' },
  pas_assez: { libelle: 'Pas assez d’informations', phrase: 'Le texte de l’offre est trop court pour comparer. Collez l’annonce complète si vous l’avez.' },
};

function adequation(comp, posteOffre, profil, distance) {
  // comp.competences : compétences saisies (pour savoir si le profil est vide)
  // Ce qui est seulement « souhaité » compte deux fois moins.
  const poids = (m) => (m.categorie === 'exigence' ? (m.exige ? POIDS.exigence : 2) : POIDS[m.categorie] || 1) * (m.souhaite ? 0.5 : 1);
  const ok = comp.correspond.filter((m) => m.scoree).reduce((t, m) => t + poids(m), 0);
  const ko = comp.manque.reduce((t, m) => t + poids(m), 0);
  const total = ok + ko;
  const raisons = [];
  const famillesOffre = famillesPourMetier(posteOffre || '').map((f) => f.id);
  const famillesProfil = famillesPourMetier(profil.metier || '').map((f) => f.id);
  const memeFamille = famillesOffre.some((f) => famillesProfil.includes(f));
  if (posteOffre && profil.metier) {
    raisons.push(memeFamille
      ? { type: 'plus', texte: 'Le poste est dans la même famille de métiers que celui que vous cherchez.' }
      : { type: 'info', texte: 'Le poste est différent du métier que vous cherchez : c’est possible, mais préparez bien pourquoi il vous intéresse.' });
  }
  let niveau;
  const profilVide = !(profil.experiences || []).length && !(profil.formations || []).length
    && !['savoirs', 'savoirFaire', 'savoirEtre'].some((k) => (comp.competences?.[k] || []).length);
  if (total < 3) niveau = 'pas_assez';
  else if (profilVide) niveau = 'profil_incomplet';
  else {
    const ratio = ok / total;
    const exigenceFerme = comp.manque.some((m) => m.categorie === 'exigence' && m.exige);
    niveau = ratio >= 0.6 && !exigenceFerme ? 'plutot_adapte' : ratio >= 0.35 ? 'a_travailler' : 'eloigne';
    if (exigenceFerme && niveau === 'plutot_adapte') niveau = 'a_travailler';
    const nOk = comp.correspond.filter((m) => m.scoree).length;
    raisons.push({ type: nOk ? 'plus' : 'info', texte: `${nOk} point${nOk > 1 ? 's' : ''} de l’offre sur ${nOk + comp.manque.length} se retrouve${nOk > 1 ? 'nt' : ''} dans ce que vous avez écrit.` });
    for (const m of comp.manque.filter((x) => x.categorie === 'exigence' && x.exige)) raisons.push({ type: 'moins', texte: `L’offre exige : ${m.nom}. Vous ne l’avez pas indiqué.` });
  }
  if (distance && distance.depasse) raisons.push({ type: 'moins', texte: `Le lieu est à environ ${distance.km} km, plus loin que votre rayon de ${distance.rayonKm} km.` });
  if (distance && distance.km != null && !distance.depasse && distance.rayonKm != null) raisons.push({ type: 'plus', texte: `Le lieu est dans votre rayon de recherche (${distance.km} km pour ${distance.rayonKm} km).` });
  if (comp.infos.some((i) => i.nom === 'Débutant accepté')) raisons.push({ type: 'plus', texte: 'L’offre accepte les débutants ou forme en interne.' });
  return { niveau, ...NIVEAUX[niveau], points: total ? Math.round((ok / total) * 100) : null, raisons, memeFamille };
}

// ---------- 5. Distance ----------
function distance(profil, villeOffre, distanceSaisie) {
  const rayonKm = profil.rayonKm ?? null;
  if (distanceSaisie != null && distanceSaisie !== '' && Number.isFinite(Number(distanceSaisie))) {
    const km = Math.round(Number(distanceSaisie));
    return { km, estimation: false, rayonKm, depasse: rayonKm != null && km > rayonKm, depart: profil.ville?.libelle || '', arrivee: villeOffre?.libelle || '' };
  }
  if (!villeOffre) return { km: null, raison: 'Lieu du poste inconnu : indiquez la ville du poste.', rayonKm };
  if (!profil.ville) return { km: null, raison: 'Indiquez votre ville de départ dans Mon profil pour calculer la distance.', rayonKm };
  const e = geo.estimerDistance(profil.ville, villeOffre);
  if (!e) return { km: null, raison: 'Distance impossible à calculer : vous pouvez l’écrire vous-même.', rayonKm };
  return { ...e, rayonKm, depasse: rayonKm != null && e.km > rayonKm };
}

// ---------- 6. Pistes ----------
const FORMATIONS_PAR_CONSEIL = {
  fimo: 'FIMO (formation initiale des conducteurs de marchandises), obligatoire pour conduire un poids lourd en entreprise',
  caces: 'CACES (conduite d’engins : chariot, gerbeur) : formation courte de quelques jours, parfois financée',
  haccp: 'Formation hygiène alimentaire HACCP (14 heures)',
  sst: 'Sauveteur secouriste du travail (SST) : formation de 2 jours',
  permis: 'Permis de conduire : des aides existent (renseignez-vous auprès de votre conseiller)',
  vehicule: 'Solutions de mobilité : aides au transport, location solidaire de véhicule, covoiturage (à voir avec votre conseiller)',
  informatique: 'Initiation au numérique ou à la bureautique (par exemple la certification PIX)',
  habilitation: 'Habilitation (électrique ou autre) : formation courte demandée par certains employeurs',
  materiel: 'Prise en main du matériel : demandez si une formation est prévue à l’arrivée',
};

function pistes(comp, posteOffre, profil, dist, adeq) {
  const familles = famillesPourMetier(posteOffre || '').concat(famillesPourMetier(profil.metier || ''));
  const proches = [...new Set(familles.flatMap((f) => f.proches))]
    .filter((p) => geo.sansAccents(p) !== geo.sansAccents(posteOffre || '')).slice(0, 5);
  const formations = [];
  for (const m of comp.manque) if (m.conseil && FORMATIONS_PAR_CONSEIL[m.conseil]) formations.push(FORMATIONS_PAR_CONSEIL[m.conseil]);
  if (!formations.length && (comp.manque.some((m) => m.conseil === 'diplome') || adeq.niveau === 'eloigne')) formations.push(...familles.flatMap((f) => f.formations).slice(0, 2));

  const preparer = [];
  const qualitesOk = comp.correspond.filter((m) => m.categorie === 'qualite').slice(0, 3);
  for (const q of qualitesOk) preparer.push(`Préparez un exemple vécu qui montre votre ${q.nom.toLowerCase()} (une situation, ce que vous avez fait, le résultat).`);
  const techOk = comp.correspond.filter((m) => m.categorie === 'technique').slice(0, 2);
  for (const t of techOk) preparer.push(`Mettez en avant « ${t.nom} » dans votre CV et votre lettre : vous l’avez déjà fait (${t.ou}).`);
  for (const m of comp.manque.filter((x) => x.categorie === 'qualite' || x.categorie === 'technique' || x.categorie === 'savoir').slice(0, 3)) {
    const si = m.categorie === 'qualite' ? 'Si c’est une de vos qualités' : m.categorie === 'savoir' ? 'Si vous le connaissez' : 'Si vous l’avez déjà fait (au travail, en stage, chez vous ou en bénévolat)';
    preparer.push(`L’offre parle de « ${m.nom} ». ${si}, ajoutez-le dans Mes compétences.`);
  }
  for (const v of comp.aVerifier.slice(0, 3)) preparer.push(v.texte);
  if (dist && dist.depasse) preparer.push('Vérifiez le trajet avant de postuler : temps de transport, horaires des bus ou trains, coût.');
  preparer.push('Renseignez-vous sur l’entreprise (site internet, activité) et notez deux questions à poser.');
  return { postesProches: proches, formations: [...new Set(formations)].slice(0, 5), aPreparer: [...new Set(preparer)].slice(0, 8) };
}

// ---------- Analyse complète ----------
function analyser({ texte = '', poste = '', entreprise = '', villeOffre = null, distanceSaisie = null }, profil = {}, competences = {}) {
  const contenu = [poste, texte].filter(Boolean).join('\n');
  const mots = motsCles(contenu);
  const experience = experienceDemandee(contenu);
  const ville = villeOffre || villeDansTexte(texte, profil.ville);
  const comp = comparer(mots, profil, competences, experience);
  const dist = distance(profil, ville, distanceSaisie);
  const adeq = adequation({ ...comp, competences }, poste, profil, dist);
  return {
    motsCles: mots, experience, ville, distance: dist, adequation: adeq,
    correspond: comp.correspond, manque: comp.manque, aVerifier: comp.aVerifier, infos: comp.infos,
    pistes: pistes(comp, poste, profil, dist, adeq),
    avertissement: 'Cette indication est calculée à partir de ce que vous avez écrit. Elle peut se tromper et ne dit rien de votre valeur.',
  };
}

module.exports = { analyser, motsCles, experienceDemandee, villeDansTexte, NIVEAUX };
