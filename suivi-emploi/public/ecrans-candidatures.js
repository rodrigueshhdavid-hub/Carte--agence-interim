// Écrans « Mes candidatures » : tableau, filtres, ajout/modification, export, import.
'use strict';

const dateFr = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const COULEUR_STATUT = { a_faire: 'gris', envoyee: 'bleu', relance: 'orange', entretien: 'violet', reponse: 'bleu', refus: 'rouge', acceptee: 'vert' };

function badgeStatut(code, libelle) {
  return `<span class="badge badge-${COULEUR_STATUT[code] || 'gris'}">${echapper(libelle)}</span>`;
}
function texteDistance(c) {
  if (c.distance_km == null) return '—';
  return c.distance_estimee ? `≈ ${c.distance_km} km` : `${c.distance_km} km`;
}

function radios(nom, options, choisi) {
  return `<div class="pastilles" role="radiogroup">${options.map(([val, lib]) => `
    <label class="pastille"><input type="radio" name="${echapper(nom)}" value="${echapper(val)}" ${val === choisi ? 'checked' : ''}><span>${echapper(lib)}</span></label>`).join('')}</div>`;
}

let filtreCandidatures = '';

ecrans.candidatures = async () => {
  if (!exigerConnexion()) return;
  const d = await api('/candidatures');
  const enRetard = d.candidatures.filter((c) => c.relance_en_retard);
  const liste = filtreCandidatures === 'retard' ? enRetard
    : filtreCandidatures ? d.candidatures.filter((c) => c.statut === filtreCandidatures) : d.candidatures;

  const filtres = [['', `Toutes (${d.total})`], ...Object.entries(d.statuts).filter(([k]) => d.compte[k]).map(([k, v]) => [k, `${v} (${d.compte[k]})`])];
  if (enRetard.length) filtres.splice(1, 0, ['retard', `⏰ Relances en retard (${enRetard.length})`]);

  afficher(`
    <a class="retour" href="#/espace">← Mon espace</a>
    <h1>Mes candidatures</h1>
    ${enRetard.length ? `<div class="alerte attention">⏰ <strong>${enRetard.length} relance${enRetard.length > 1 ? 's' : ''} à faire</strong> : la date est passée.
      <button class="bouton second petit-bouton" id="voir-retard">Les voir</button></div>` : ''}
    <a class="gros-bouton" href="#/candidature/nouvelle">+ Ajouter une candidature</a>

    ${d.total ? `
    <h2>Trier par statut</h2>
    ${radios('filtre', filtres, filtreCandidatures)}
    <p class="petit">Touchez une ligne pour la modifier. Faites glisser le tableau sur le côté pour tout voir.</p>
    <div class="tableau-conteneur" tabindex="0" aria-label="Tableau des candidatures">
      <table class="tableau">
        <thead><tr>
          <th>Entreprise</th><th>Statut</th><th>Relance</th><th>Poste</th><th>Envoyée le</th>
          <th>Distance</th><th>Ville</th><th>Moyen</th><th>Offre</th><th>Notes</th>
        </tr></thead>
        <tbody>${liste.map((c) => `
          <tr data-id="${c.id}" class="${c.relance_en_retard ? 'ligne-retard' : ''}">
            <th scope="row"><a href="#/candidature/${c.id}">${echapper(c.entreprise || '—')}</a></th>
            <td>${badgeStatut(c.statut, d.statuts[c.statut])}</td>
            <td>${c.relance_en_retard ? '⏰ ' : ''}${dateFr(c.date_relance)}</td>
            <td class="texte-long">${echapper(c.poste)}</td>
            <td>${dateFr(c.date_envoi)}</td>
            <td class="nombre">${texteDistance(c)}</td>
            <td>${echapper(c.ville)}</td>
            <td>${echapper(c.moyen)}</td>
            <td>${c.lien ? `<a href="${echapper(c.lien)}" target="_blank" rel="noopener noreferrer">Voir</a>` : ''}</td>
            <td class="notes">${echapper(c.notes)}</td>
          </tr>`).join('') || '<tr><td colspan="10">Aucune candidature avec ce statut.</td></tr>'}
        </tbody>
      </table>
    </div>
    <p class="petit">≈ = distance estimée (à vol d’oiseau × 1,3). Vous pouvez la corriger dans la candidature.</p>` : `
    <div class="alerte info">Votre tableau est vide. Ajoutez votre première candidature, même une que vous voulez faire plus tard.</div>`}

    <h2>Fichier Excel</h2>
    <div class="ligne-boutons">
      <a class="bouton lien-bouton" href="/api/candidatures/export.xlsx" download>Télécharger en Excel</a>
      <a class="bouton second lien-bouton" href="/api/candidatures/export.csv" download>Télécharger en CSV</a>
    </div>
    <details class="carte">
      <summary>Importer un fichier CSV</summary>
      <p class="petit">Le fichier doit avoir une première ligne de titres, avec au moins « Entreprise » ou « Poste ».
      Les autres colonnes reconnues : Ville, Distance, Date d’envoi, Moyen, Statut, Date de relance, Lien, Notes.</p>
      <label for="fichier-csv">Choisir le fichier</label>
      <input type="file" id="fichier-csv" accept=".csv,text/csv,text/plain">
      <div id="resultat-import"></div>
    </details>`);

  document.querySelectorAll('input[name=filtre]').forEach((r) => {
    r.onchange = () => { filtreCandidatures = r.value; ecrans.candidatures(); };
  });
  const btnRetard = document.getElementById('voir-retard');
  if (btnRetard) btnRetard.onclick = () => { filtreCandidatures = 'retard'; ecrans.candidatures(); };
  document.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = (e) => { if (!e.target.closest('a')) aller('#/candidature/' + tr.dataset.id); };
  });
  document.getElementById('fichier-csv').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const zone = document.getElementById('resultat-import');
    try {
      const rep = await fetch('/api/candidatures/import', { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: await f.text() });
      const r = await rep.json();
      if (!rep.ok) throw new Error(r.erreur);
      zone.innerHTML = `<div class="alerte ok">${r.ajoutees} candidature(s) ajoutée(s).${r.ignorees.length ? ` Lignes ignorées (ni entreprise ni poste) : ${r.ignorees.join(', ')}.` : ''}</div>`;
      setTimeout(() => ecrans.candidatures(), 1500);
    } catch (err) { zone.innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`; }
  };
};

ecrans.candidature = async () => {
  if (!exigerConnexion()) return;
  const id = location.hash.split('/')[2];
  const nouvelle = id === 'nouvelle';
  const d = await api('/candidatures');
  const c = nouvelle ? { statut: 'a_faire' } : d.candidatures.find((x) => String(x.id) === id);
  if (!c) return afficher('<div class="alerte erreur">Candidature introuvable.</div><a class="gros-bouton" href="#/candidatures">Retour au tableau</a>');
  let distanceEstimee = !!c.distance_estimee;

  afficher(`
    <a class="retour" href="#/candidatures">← Mes candidatures</a>
    <h1>${nouvelle ? 'Nouvelle candidature' : 'Modifier la candidature'}</h1>
    <form id="form-cand" novalidate>
      <label for="c-entreprise">Entreprise</label>
      <input type="text" id="c-entreprise" value="${echapper(c.entreprise)}" placeholder="Ex. : Société Net-Propre (exemple)">
      <label for="c-poste">Poste</label>
      <input type="text" id="c-poste" value="${echapper(c.poste)}" placeholder="Ex. : Agent d’entretien">

      <label for="c-ville">Ville du poste</label>
      <input type="text" id="c-ville" value="${echapper(c.ville)}" autocomplete="off" placeholder="Nom ou code postal">
      <ul class="suggestions" id="c-ville-liste"></ul>
      <p class="ville-choisie" id="c-ville-ok"></p>

      <label for="c-distance">Distance depuis chez moi (km)</label>
      <input type="number" id="c-distance" min="0" step="0.1" inputmode="decimal" value="${c.distance_km ?? ''}">
      <p class="petit" id="c-distance-info">${c.distance_km != null ? (distanceEstimee ? 'Distance estimée. Vous pouvez la corriger.' : 'Distance saisie par vous.') : ''}</p>

      <h2>Statut</h2>
      ${radios('statut', Object.entries(d.statuts), c.statut)}

      <div class="deux-col">
        <div><label for="c-envoi">Date d’envoi</label><input type="date" id="c-envoi" value="${echapper(c.date_envoi)}"></div>
        <div><label for="c-relance">Date de relance</label><input type="date" id="c-relance" value="${echapper(c.date_relance)}"></div>
      </div>
      <p class="petit">Si vous laissez la relance vide, elle sera proposée 10 jours après l’envoi.</p>

      <h2>Moyen utilisé</h2>
      ${radios('moyen', d.moyens.map((m) => [m, m]), c.moyen)}

      <label for="c-lien">Lien de l’offre (facultatif)</label>
      <input type="url" id="c-lien" value="${echapper(c.lien)}" placeholder="https://…" inputmode="url">
      <label for="c-notes">Notes</label>
      <textarea id="c-notes" placeholder="Ex. : appeler Mme X. le matin, apporter le CV en main propre">${echapper(c.notes)}</textarea>

      <div id="c-erreur"></div>
      <div class="barre-enregistrer"><button type="submit" class="gros-bouton">Enregistrer</button></div>
      ${nouvelle ? '' : '<button type="button" class="bouton danger" id="c-supprimer">Supprimer cette candidature</button>'}
    </form>`);

  const champDistance = document.getElementById('c-distance');
  const info = document.getElementById('c-distance-info');
  async function estimer(ville) {
    const r = await api('/distance?vers=' + encodeURIComponent(ville));
    if (r.km != null) {
      champDistance.value = r.km; distanceEstimee = true;
      info.textContent = `Environ ${r.km} km (estimation à vol d’oiseau × 1,3, depuis ${r.depart}). Vous pouvez la corriger.`;
    } else { info.textContent = r.raison; }
  }
  brancherChampVille(document.getElementById('c-ville'), document.getElementById('c-ville-liste'),
    document.getElementById('c-ville-ok'), (ville) => { if (ville) estimer(ville.libelle); });
  champDistance.oninput = () => { distanceEstimee = false; info.textContent = 'Distance saisie par vous.'; };

  const valeurRadio = (nom) => (document.querySelector(`input[name=${nom}]:checked`) || {}).value || '';
  document.getElementById('form-cand').onsubmit = async (e) => {
    e.preventDefault();
    const corps = {
      entreprise: document.getElementById('c-entreprise').value, poste: document.getElementById('c-poste').value,
      ville: document.getElementById('c-ville').value, distance_km: champDistance.value, distance_estimee: distanceEstimee,
      statut: valeurRadio('statut'), date_envoi: document.getElementById('c-envoi').value,
      date_relance: document.getElementById('c-relance').value, moyen: valeurRadio('moyen'),
      lien: document.getElementById('c-lien').value, notes: document.getElementById('c-notes').value,
    };
    try {
      await api(nouvelle ? '/candidatures' : '/candidatures/' + id, { method: nouvelle ? 'POST' : 'PUT', body: corps });
      message('Candidature enregistrée ✓');
      aller('#/candidatures');
    } catch (err) { document.getElementById('c-erreur').innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`; }
  };
  const btnSuppr = document.getElementById('c-supprimer');
  if (btnSuppr) btnSuppr.onclick = async () => {
    if (!confirm('Supprimer cette candidature ?')) return;
    await api('/candidatures/' + id, { method: 'DELETE' });
    message('Candidature supprimée.');
    aller('#/candidatures');
  };
};
