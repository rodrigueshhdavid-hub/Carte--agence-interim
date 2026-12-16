// Écrans « Mon CV » et « Ma lettre » : relire, modifier, télécharger en PDF.
'use strict';

const enLignes = (arr) => (arr || []).join('\n');
const depuisLignes = (texte) => String(texte || '').split('\n').map((x) => x.trim()).filter(Boolean);

function choixOffre(type, offres, offreId) {
  if (!offres.length) return `<p class="petit">Pour un ${type === 'cv' ? 'CV' : 'courrier'} adapté à une offre, analysez d’abord une offre dans <a href="#/offre">Une offre que je vise</a>.</p>`;
  return `<label for="choix-offre">${type === 'cv' ? 'Quel CV ?' : 'Pour quelle offre ?'}</label>
    <select id="choix-offre">
      <option value="">${type === 'cv' ? 'CV général (sans offre précise)' : 'Lettre générale'}</option>
      ${offres.map((o) => `<option value="${o.id}" ${String(o.id) === String(offreId) ? 'selected' : ''}>Adapté à : ${echapper(o.poste || 'offre')}${o.entreprise ? ' – ' + echapper(o.entreprise) : ''}</option>`).join('')}
    </select>`;
}

function blocCoordonnees(c) {
  return `<details class="carte" ${c.nom || c.telephone || c.email ? '' : 'open'}>
    <summary>Mes coordonnées sur le document (facultatif)</summary>
    <p class="petit">Elles apparaissent seulement sur ce document. Vous pouvez aussi les écrire à la main après impression.</p>
    <label for="d-nom">Prénom et nom</label><input type="text" id="d-nom" value="${echapper(c.nom)}" autocomplete="name">
    <label for="d-tel">Téléphone</label><input type="text" id="d-tel" value="${echapper(c.telephone)}" inputmode="tel" autocomplete="tel">
    <label for="d-mail">Adresse mail</label><input type="text" id="d-mail" value="${echapper(c.email)}" inputmode="email" autocomplete="email">
    <label for="d-ville">Ville</label><input type="text" id="d-ville" value="${echapper(c.ville)}">
  </details>`;
}
const lireCoordonnees = () => ({
  nom: document.getElementById('d-nom').value, telephone: document.getElementById('d-tel').value,
  email: document.getElementById('d-mail').value, ville: document.getElementById('d-ville').value,
});

function carteExpCv(e = {}, i) {
  return `<div class="carte" data-exp-cv>
    <label for="cv-poste-${i}">Poste</label><input type="text" id="cv-poste-${i}" data-champ="poste" value="${echapper(e.poste)}">
    <label for="cv-ent-${i}">Entreprise ou lieu</label><input type="text" id="cv-ent-${i}" data-champ="entreprise" value="${echapper(e.entreprise)}">
    <div class="deux-col">
      <div><label for="cv-ville-${i}">Ville</label><input type="text" id="cv-ville-${i}" data-champ="ville" value="${echapper(e.ville)}"></div>
      <div><label for="cv-per-${i}">Période</label><input type="text" id="cv-per-${i}" data-champ="periode" value="${echapper(e.periode)}"></div>
    </div>
    <label for="cv-mis-${i}">Missions (une par ligne)</label>
    <textarea id="cv-mis-${i}" data-champ="missions">${echapper(enLignes(e.missions))}</textarea>
    <div class="ligne-boutons"><button type="button" class="bouton danger" data-supprimer>Retirer cette expérience du CV</button></div>
  </div>`;
}

function telecharger(url) {
  const a = document.createElement('a');
  a.href = url; a.download = ''; document.body.appendChild(a); a.click(); a.remove();
}

function avertissements(d) {
  return d.problemes && d.problemes.length
    ? `<div class="alerte erreur">Attention, ces éléments ne viennent pas de votre profil : ${d.problemes.map(echapper).join(', ')}.</div>` : '';
}

ecrans.cv = async () => {
  if (!exigerConnexion()) return;
  const offreId = location.hash.split('/')[2] || '';
  const q = offreId ? '?offre=' + encodeURIComponent(offreId) : '';
  let d = await api('/documents/cv' + q);

  function dessiner() {
    const c = d.contenu;
    afficher(`
      <a class="retour" href="#/espace">← Mon espace</a>
      <h1>Mon CV</h1>
      ${choixOffre('cv', d.offres, offreId)}
      <div class="alerte info">Le CV reprend <strong>uniquement ce que vous avez écrit</strong> dans votre profil et vos compétences. Relisez-le, modifiez ce que vous voulez, puis téléchargez-le.</div>
      ${c.misEnAvant && c.misEnAvant.length ? `<div class="alerte ok"><strong>Pour cette offre</strong>, ce que vous avez déjà et que l’offre demande est placé en premier : ${c.misEnAvant.map(echapper).join(', ')}.</div>` : ''}
      ${d.enregistre ? `<p class="petit">Version enregistrée le ${new Date(d.maj_le || Date.now()).toLocaleDateString('fr-FR')}.</p>` : '<p class="petit">Proposition à partir de votre profil (pas encore enregistrée).</p>'}
      ${avertissements(d)}
      <form id="form-cv" novalidate>
        ${blocCoordonnees(c)}
        <label for="cv-titre">Titre du CV</label><input type="text" id="cv-titre" value="${echapper(c.titre)}">
        <label for="cv-accroche">Phrase de présentation</label><textarea id="cv-accroche">${echapper(c.accroche)}</textarea>
        <label for="cv-comp">Compétences (une par ligne)</label><textarea id="cv-comp" class="moyen-texte">${echapper(enLignes(c.competences))}</textarea>
        <h2>Expériences</h2>
        <div id="cv-exps">${(c.experiences || []).map(carteExpCv).join('')}</div>
        <button type="button" class="bouton second" id="cv-ajout-exp">+ Ajouter une expérience</button>
        <label for="cv-form">Formations (une par ligne)</label><textarea id="cv-form">${echapper(enLignes(c.formations))}</textarea>
        <label for="cv-qual">Qualités (une par ligne)</label><textarea id="cv-qual">${echapper(enLignes(c.qualites))}</textarea>
        <label for="cv-infos">Informations utiles (une par ligne)</label><textarea id="cv-infos">${echapper(enLignes(c.infos))}</textarea>
        <div class="barre-enregistrer">
          <button type="submit" class="gros-bouton">Enregistrer</button>
          <button type="button" class="gros-bouton second" id="cv-pdf">Télécharger en PDF</button>
        </div>
        <button type="button" class="bouton second" id="cv-regenerer">Repartir de mon profil</button>
      </form>`);
    brancher();
  }

  function lireCv() {
    const f = document.getElementById('form-cv');
    return {
      ...lireCoordonnees(), titre: document.getElementById('cv-titre').value, accroche: document.getElementById('cv-accroche').value,
      competences: depuisLignes(document.getElementById('cv-comp').value),
      experiences: [...f.querySelectorAll('[data-exp-cv]')].map((x) => {
        const o = Object.fromEntries([...x.querySelectorAll('[data-champ]')].map((c) => [c.dataset.champ, c.value]));
        return { ...o, missions: depuisLignes(o.missions) };
      }),
      formations: depuisLignes(document.getElementById('cv-form').value), qualites: depuisLignes(document.getElementById('cv-qual').value),
      infos: depuisLignes(document.getElementById('cv-infos').value), misEnAvant: d.contenu.misEnAvant || [],
    };
  }
  async function enregistrer() {
    const r = await api('/documents/cv' + q, { method: 'PUT', body: lireCv() });
    d = { ...d, contenu: r.contenu, enregistre: true, maj_le: new Date().toISOString(), problemes: [] };
  }

  function brancher() {
    const choix = document.getElementById('choix-offre');
    if (choix) choix.onchange = () => aller('#/cv' + (choix.value ? '/' + choix.value : ''));
    const brancherSuppr = () => document.querySelectorAll('[data-exp-cv] [data-supprimer]').forEach((b) => { b.onclick = () => b.closest('.carte').remove(); });
    brancherSuppr();
    document.getElementById('cv-ajout-exp').onclick = () => {
      document.getElementById('cv-exps').insertAdjacentHTML('beforeend', carteExpCv({}, Date.now()));
      brancherSuppr();
    };
    document.getElementById('form-cv').onsubmit = async (e) => { e.preventDefault(); await enregistrer(); message('CV enregistré ✓'); };
    document.getElementById('cv-pdf').onclick = async () => { await enregistrer(); telecharger('/api/documents/cv/pdf' + q); message('Téléchargement du PDF…'); };
    document.getElementById('cv-regenerer').onclick = async () => {
      if (!confirm('Refaire le CV à partir de votre profil ? Vos modifications non enregistrées seront perdues.')) return;
      const r = await api('/documents/cv/generer' + q, { method: 'POST', body: lireCoordonnees() });
      d = { ...d, ...r, enregistre: false };
      dessiner();
      message('Nouvelle proposition. Pensez à enregistrer.');
    };
  }
  dessiner();
};

ecrans.lettre = async () => {
  if (!exigerConnexion()) return;
  const offreId = location.hash.split('/')[2] || '';
  const q = offreId ? '?offre=' + encodeURIComponent(offreId) : '';
  let d = await api('/documents/lettre' + q);

  function dessiner() {
    const l = d.contenu;
    afficher(`
      <a class="retour" href="#/espace">← Mon espace</a>
      <h1>Ma lettre de motivation</h1>
      ${choixOffre('lettre', d.offres, offreId)}
      <div class="alerte info">Ceci est un <strong>brouillon</strong> écrit avec ce que vous avez saisi, sans rien inventer. Changez les phrases pour qu’elles vous ressemblent.</div>
      ${d.enregistre ? '<p class="petit">Version enregistrée.</p>' : '<p class="petit">Proposition à partir de votre profil (pas encore enregistrée).</p>'}
      ${avertissements(d)}
      <form id="form-lettre" novalidate>
        ${blocCoordonnees(l)}
        <label for="l-dest">Destinataire (entreprise, adresse)</label><textarea id="l-dest" class="petit-texte">${echapper(l.destinataire)}</textarea>
        <label for="l-date">Lieu et date</label><input type="text" id="l-date" value="${echapper(l.lieuDate)}">
        <label for="l-objet">Objet</label><input type="text" id="l-objet" value="${echapper(l.objet)}">
        <label for="l-corps">Texte de la lettre</label><textarea id="l-corps" class="grand-texte">${echapper(l.corps)}</textarea>
        <div class="barre-enregistrer">
          <button type="submit" class="gros-bouton">Enregistrer</button>
          <button type="button" class="gros-bouton second" id="l-pdf">Télécharger en PDF</button>
        </div>
        <button type="button" class="bouton second" id="l-regenerer">Repartir de mon profil</button>
      </form>`);
    brancher();
  }
  const lireLettre = () => ({
    ...lireCoordonnees(), destinataire: document.getElementById('l-dest').value, lieuDate: document.getElementById('l-date').value,
    objet: document.getElementById('l-objet').value, corps: document.getElementById('l-corps').value,
  });
  async function enregistrer() {
    const r = await api('/documents/lettre' + q, { method: 'PUT', body: lireLettre() });
    d = { ...d, contenu: r.contenu, enregistre: true, problemes: [] };
  }
  function brancher() {
    const choix = document.getElementById('choix-offre');
    if (choix) choix.onchange = () => aller('#/lettre' + (choix.value ? '/' + choix.value : ''));
    document.getElementById('form-lettre').onsubmit = async (e) => { e.preventDefault(); await enregistrer(); message('Lettre enregistrée ✓'); };
    document.getElementById('l-pdf').onclick = async () => { await enregistrer(); telecharger('/api/documents/lettre/pdf' + q); message('Téléchargement du PDF…'); };
    document.getElementById('l-regenerer').onclick = async () => {
      if (!confirm('Refaire la lettre à partir de votre profil ? Vos modifications non enregistrées seront perdues.')) return;
      const r = await api('/documents/lettre/generer' + q, { method: 'POST', body: lireCoordonnees() });
      d = { ...d, ...r, enregistre: false };
      dessiner();
    };
  }
  dessiner();
};
