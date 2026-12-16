// Écrans « Une offre que je vise » : saisie, résultat de l'analyse, pistes.
'use strict';

const CATEGORIES_MOTS = {
  exigence: 'Diplômes, permis, habilitations', technique: 'Savoir-faire demandés', savoir: 'Connaissances',
  qualite: 'Qualités demandées', condition: 'Contrat et horaires',
};
const COULEUR_NIVEAU = { plutot_adapte: 'ok', a_travailler: 'attention', eloigne: 'info', pas_assez: 'info', profil_incomplet: 'info' };

function formulaireOffre(o = {}) {
  return `
    <form id="form-offre" novalidate>
      <label for="o-texte">Collez ici le texte de l’offre</label>
      <textarea id="o-texte" class="grand-texte" placeholder="Copiez l’annonce depuis le site ou le mail, puis collez-la ici.">${echapper(o.texte)}</textarea>
      <p class="petit">Pas de texte ? Écrivez au moins le poste ci-dessous.</p>
      <label for="o-poste">Poste</label>
      <input type="text" id="o-poste" value="${echapper(o.poste)}" placeholder="Ex. : Agent d’entretien">
      <label for="o-entreprise">Entreprise</label>
      <input type="text" id="o-entreprise" value="${echapper(o.entreprise)}">
      <label for="o-ville">Ville du poste</label>
      <input type="text" id="o-ville" value="${echapper(o.villeOffre ? o.villeOffre.libelle : '')}" autocomplete="off" placeholder="Laissez vide : on la cherchera dans le texte">
      <ul class="suggestions" id="o-ville-liste"></ul>
      <p class="ville-choisie" id="o-ville-ok">${o.villeOffre ? '✓ Ville reconnue' : ''}</p>
      <details ${o.distanceSaisie != null ? 'open' : ''}>
        <summary>Je connais la distance exacte</summary>
        <label for="o-distance">Distance depuis chez moi (km)</label>
        <input type="number" id="o-distance" min="0" inputmode="numeric" value="${o.distanceSaisie ?? ''}">
      </details>
      <div id="o-erreur"></div>
      <div class="barre-enregistrer"><button type="submit" class="gros-bouton">Analyser l’offre</button></div>
    </form>`;
}

function brancherFormulaireOffre(o, envoyer) {
  let villeOffre = o.villeOffre || null;
  brancherChampVille(document.getElementById('o-ville'), document.getElementById('o-ville-liste'),
    document.getElementById('o-ville-ok'), (c) => { villeOffre = c; });
  document.getElementById('form-offre').onsubmit = async (e) => {
    e.preventDefault();
    const zone = document.getElementById('o-erreur');
    const texteVille = document.getElementById('o-ville').value.trim();
    if (texteVille && !villeOffre) { zone.innerHTML = '<div class="alerte attention">Choisissez la ville dans la liste, ou laissez le champ vide.</div>'; return; }
    const corps = {
      texte: document.getElementById('o-texte').value, poste: document.getElementById('o-poste').value,
      entreprise: document.getElementById('o-entreprise').value, villeOffre: texteVille ? villeOffre : null,
      distanceSaisie: document.getElementById('o-distance').value,
    };
    try { await envoyer(corps); } catch (err) { zone.innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`; }
  };
}

ecrans.offre = async () => {
  if (!exigerConnexion()) return;
  const [, , id, action] = location.hash.split('/');
  if (id && action === 'modifier') return ecranModifierOffre(id);
  if (id) return ecranResultatOffre(id);
  const offres = await api('/offres');
  afficher(`
    <a class="retour" href="#/espace">← Mon espace</a>
    <h1>Une offre que je vise</h1>
    <p>L’application compare l’offre à ce que vous avez écrit dans votre profil et vos compétences.</p>
    ${formulaireOffre()}
    ${offres.length ? `<h2>Mes offres déjà analysées</h2>
      ${offres.map((o) => `<a class="carte carte-lien" href="#/offre/${o.id}">
        <strong>${echapper(o.poste || 'Offre sans titre')}</strong>${o.entreprise ? ' — ' + echapper(o.entreprise) : ''}<br>
        <span class="petit">${echapper(o.niveau || '')}${o.km != null ? ` · ≈ ${o.km} km` : ''} · ${new Date(o.cree_le).toLocaleDateString('fr-FR')}</span>
      </a>`).join('')}` : ''}`);
  brancherFormulaireOffre({}, async (corps) => {
    const r = await api('/offres', { method: 'POST', body: corps });
    aller('#/offre/' + r.id);
  });
};

async function ecranModifierOffre(id) {
  const o = await api('/offres/' + id);
  afficher(`<a class="retour" href="#/offre/${o.id}">← Résultat</a><h1>Modifier l’offre</h1>${formulaireOffre(o)}`);
  brancherFormulaireOffre(o, async (corps) => {
    await api('/offres/' + id, { method: 'PUT', body: corps });
    aller('#/offre/' + id);
  });
}

function listeItems(items, rendu) {
  return items.length ? `<ul class="liste-claire">${items.map((i) => `<li>${rendu(i)}</li>`).join('')}</ul>` : '';
}

async function ecranResultatOffre(id) {
  const o = await api('/offres/' + id);
  const a = o.analyse;
  const ad = a.adequation;
  const d = a.distance;
  const parCategorie = {};
  for (const m of a.motsCles) (parCategorie[m.categorie] ||= []).push(m);
  const icone = { plus: '✓', moins: '✗', info: 'ℹ' };

  afficher(`
    <a class="retour" href="#/offre">← Mes offres</a>
    <h1>${echapper(o.poste || 'Offre')}${o.entreprise ? `<br><span class="sous-titre">${echapper(o.entreprise)}</span>` : ''}</h1>

    <section class="carte niveau niveau-${COULEUR_NIVEAU[ad.niveau]}">
      <p class="petit">Indication d’adéquation</p>
      <p class="niveau-libelle">${echapper(ad.libelle)}</p>
      <p>${echapper(ad.phrase)}</p>
      ${listeItems(ad.raisons, (r) => `<span class="puce puce-${r.type}" aria-hidden="true">${icone[r.type]}</span> ${echapper(r.texte)}`)}
      <p class="petit">${echapper(a.avertissement)}</p>
    </section>

    <section class="carte">
      <h2>Distance</h2>
      ${d.km != null ? `
        <p class="gros-chiffre">${d.estimation ? '≈ ' : ''}${d.km} km</p>
        <p>${d.estimation ? `Estimation à vol d’oiseau × 1,3, de ${echapper(d.depart)} à ${echapper(d.arrivee)}.` : 'Distance indiquée par vous.'}</p>
        ${d.rayonKm != null ? (d.depasse
          ? `<div class="alerte attention">C’est plus loin que votre rayon de recherche (${d.rayonKm} km).</div>`
          : `<div class="alerte ok">C’est dans votre rayon de recherche (${d.rayonKm} km).</div>`)
        : '<p class="petit">Indiquez votre rayon dans Mon profil pour savoir si c’est trop loin.</p>'}`
      : `<p>${echapper(d.raison || 'Distance inconnue.')}</p>`}
      <a class="bouton second lien-bouton" href="#/offre/${o.id}/modifier">Corriger la ville ou la distance</a>
    </section>

    <section class="carte">
      <h2>✓ Ce qui correspond déjà</h2>
      ${listeItems(a.correspond, (m) => `<strong>${echapper(m.nom)}</strong><br><span class="petit">Trouvé dans ${echapper(m.ou)}</span>`)
        || '<p>Rien pour l’instant. Complétez votre profil et vos compétences.</p>'}
    </section>

    ${a.manque.length ? `<section class="carte">
      <h2>À travailler ou pas encore écrit</h2>
      <p class="petit">Ce sont des éléments de l’offre qu’on ne retrouve pas dans ce que vous avez écrit. Peut-être les avez-vous déjà : ajoutez-les alors dans votre profil.</p>
      ${listeItems(a.manque, (m) => `<strong>${echapper(m.nom)}</strong>${m.exige ? ' <span class="badge badge-rouge">exigé</span>' : m.souhaite ? ' <span class="badge badge-gris">souhaité</span>' : ''}
        ${m.extrait ? `<br><span class="petit extrait">« ${echapper(m.extrait)} »</span>` : ''}`)}
    </section>` : ''}

    ${a.aVerifier.length ? `<section class="carte"><h2>À vérifier</h2>${listeItems(a.aVerifier, (m) => echapper(m.texte))}</section>` : ''}

    <section class="carte">
      <h2>Pistes</h2>
      ${a.pistes.aPreparer.length ? `<h3>Points à préparer avant de postuler</h3>${listeItems(a.pistes.aPreparer, echapper)}` : ''}
      ${a.pistes.postesProches.length ? `<h3>Postes proches de vos compétences</h3>${listeItems(a.pistes.postesProches, echapper)}` : ''}
      ${a.pistes.formations.length ? `<h3>Formations courtes possibles</h3>${listeItems(a.pistes.formations, echapper)}
        <p class="petit">Parlez-en à votre conseiller : il peut vous aider à trouver un financement.</p>` : ''}
    </section>

    <section class="carte">
      <h2>Mots-clés relevés dans l’offre</h2>
      ${a.motsCles.length ? Object.entries(CATEGORIES_MOTS).filter(([k]) => parCategorie[k]).map(([k, titre]) => `
        <h3>${titre}</h3>
        <div class="pastilles">${parCategorie[k].map((m) => `<span class="mot-cle ${a.correspond.some((c) => c.nom === m.nom) ? 'mot-ok' : ''}">${echapper(m.nom)}</span>`).join('')}</div>`).join('')
        : '<p>Aucun mot-clé reconnu. Collez le texte complet de l’offre.</p>'}
      ${a.experience ? `<p><strong>Expérience :</strong> ${echapper(a.experience.texte)}${a.experience.exige ? ' (exigée)' : a.experience.souhaite ? ' (souhaitée)' : ''}</p>` : ''}
      <p class="petit">En vert : déjà présent dans votre profil.</p>
    </section>

    <div class="ligne-boutons pas-imprimer">
      <button class="gros-bouton" id="btn-ajout-cand">+ Ajouter à mes candidatures</button>
      <a class="gros-bouton second" href="#/cv/${o.id}">Mon CV adapté à cette offre</a>
      <a class="gros-bouton second" href="#/lettre/${o.id}">Ma lettre pour cette offre</a>
      <a class="gros-bouton second" href="#/offre/${o.id}/modifier">Modifier l’offre</a>
      <button class="bouton danger" id="btn-suppr-offre">Supprimer cette offre</button>
    </div>`);

  document.getElementById('btn-ajout-cand').onclick = async () => {
    await api(`/offres/${o.id}/candidature`, { method: 'POST' });
    message('Ajoutée au pense-bête avec le statut « À faire » ✓');
  };
  document.getElementById('btn-suppr-offre').onclick = async () => {
    if (!confirm('Supprimer cette offre ?')) return;
    await api('/offres/' + o.id, { method: 'DELETE' });
    aller('#/offre');
  };
}
