// Écrans « Mon profil » et « Mes compétences ».
'use strict';

// ---------- Outils de formulaire partagés ----------
function pastilles(nom, options, choisis = []) {
  const set = new Set(choisis);
  return `<div class="pastilles" data-groupe="${echapper(nom)}">${options.map((o) => `
    <label class="pastille"><input type="checkbox" value="${echapper(o)}" ${set.has(o) ? 'checked' : ''}><span>${echapper(o)}</span></label>`).join('')}</div>`;
}
function lirePastilles(racine, nom) {
  return [...racine.querySelectorAll(`[data-groupe="${nom}"] input:checked`)].map((i) => i.value);
}

// Champ ville avec suggestions (recherche dans la liste officielle des communes).
function brancherChampVille(champ, liste, zoneChoix, surChoix) {
  let minuteur;
  champ.addEventListener('input', () => {
    surChoix(null);
    zoneChoix.textContent = '';
    clearTimeout(minuteur);
    const q = champ.value.trim();
    if (q.length < 2) { liste.innerHTML = ''; return; }
    minuteur = setTimeout(async () => {
      const res = await api('/communes?q=' + encodeURIComponent(q));
      liste.innerHTML = res.map((c, i) => `<li><button type="button" data-i="${i}">${echapper(c.libelle)}</button></li>`).join('');
      liste.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          const c = res[Number(b.dataset.i)];
          champ.value = c.libelle;
          liste.innerHTML = '';
          zoneChoix.textContent = '✓ Ville reconnue';
          surChoix(c);
        };
      });
    }, 200);
  });
}

// ---------- Mon profil ----------
const TRANSPORTS = ['À pied', 'Vélo', 'Transports en commun', 'Voiture', 'Scooter ou moto', 'Covoiturage'];
const PERMIS = ['Permis B (voiture)', 'Permis A (moto)', 'Permis C (poids lourd)', 'CACES', 'Pas de permis'];
const DISPOS = ['Tout de suite', 'Temps plein', 'Temps partiel', 'Le matin', 'L’après-midi', 'Le soir', 'La nuit', 'Le week-end', 'Missions courtes (intérim)'];

function carteExperience(e = {}, i) {
  return `<div class="carte" data-exp>
    <label for="exp-poste-${i}">Poste occupé</label>
    <input type="text" id="exp-poste-${i}" data-champ="poste" value="${echapper(e.poste)}" placeholder="Ex. : Employée de caisse">
    <label for="exp-ent-${i}">Entreprise ou lieu</label>
    <input type="text" id="exp-ent-${i}" data-champ="entreprise" value="${echapper(e.entreprise)}" placeholder="Ex. : Supermarché du quartier">
    <label for="exp-ville-${i}">Ville</label>
    <input type="text" id="exp-ville-${i}" data-champ="ville" value="${echapper(e.ville)}">
    <div class="deux-col">
      <div><label for="exp-debut-${i}">Début</label><input type="text" id="exp-debut-${i}" data-champ="debut" value="${echapper(e.debut)}" placeholder="Ex. : 2021"></div>
      <div><label for="exp-fin-${i}">Fin</label><input type="text" id="exp-fin-${i}" data-champ="fin" value="${echapper(e.fin)}" placeholder="Ex. : 2023"></div>
    </div>
    <label for="exp-missions-${i}">Ce que je faisais</label>
    <textarea id="exp-missions-${i}" data-champ="missions" placeholder="Ex. : encaisser les clients, mettre en rayon, aider les collègues">${echapper(e.missions)}</textarea>
    <div class="ligne-boutons"><button type="button" class="bouton danger" data-supprimer>Supprimer cette expérience</button></div>
  </div>`;
}
function carteFormation(f = {}, i) {
  return `<div class="carte" data-form>
    <label for="form-int-${i}">Nom de la formation ou du diplôme</label>
    <input type="text" id="form-int-${i}" data-champ="intitule" value="${echapper(f.intitule)}" placeholder="Ex. : CAP Agent polyvalent de restauration">
    <label for="form-org-${i}">Où (école, organisme)</label>
    <input type="text" id="form-org-${i}" data-champ="organisme" value="${echapper(f.organisme)}">
    <div class="deux-col">
      <div><label for="form-an-${i}">Année</label><input type="text" id="form-an-${i}" data-champ="annee" value="${echapper(f.annee)}"></div>
      <div><label for="form-obt-${i}">Obtenu ?</label>
        <select id="form-obt-${i}" data-champ="obtenu">
          <option value="">—</option>
          <option value="oui" ${f.obtenu === 'oui' ? 'selected' : ''}>Oui</option>
          <option value="non" ${f.obtenu === 'non' ? 'selected' : ''}>Non</option>
          <option value="en_cours" ${f.obtenu === 'en_cours' ? 'selected' : ''}>En cours</option>
        </select></div>
    </div>
    <div class="ligne-boutons"><button type="button" class="bouton danger" data-supprimer>Supprimer cette formation</button></div>
  </div>`;
}

ecrans.profil = async () => {
  if (!exigerConnexion()) return;
  const p = await api('/profil');
  let ville = p.ville || null;
  afficher(`
    <a class="retour" href="#/espace">← Mon espace</a>
    <h1>Mon profil</h1>
    <p class="petit">Seul le métier est obligatoire. Remplissez le reste quand vous voulez.</p>
    <form id="form-profil" novalidate>
      <label for="metier">Le métier que je recherche <span class="obligatoire">*</span></label>
      <input type="text" id="metier" value="${echapper(p.metier)}" placeholder="Ex. : Agent d’entretien" required>

      <label for="ville">Ma ville de départ</label>
      <input type="text" id="ville" value="${echapper(ville ? ville.libelle : '')}" placeholder="Tapez le nom ou le code postal" autocomplete="off">
      <ul class="suggestions" id="ville-liste"></ul>
      <p class="ville-choisie" id="ville-ok">${ville ? '✓ Ville reconnue' : ''}</p>

      <label for="rayon">Jusqu’où je peux aller (en km)</label>
      <input type="number" id="rayon" min="0" max="500" inputmode="numeric" value="${p.rayonKm ?? ''}" placeholder="Ex. : 20">

      <h2>Mes moyens de transport</h2>
      ${pastilles('transports', TRANSPORTS, p.transports)}
      <h2>Mes permis</h2>
      ${pastilles('permis', PERMIS, p.permis)}

      <h2>Mes disponibilités</h2>
      ${pastilles('disponibilites', DISPOS, p.disponibilites)}
      <label for="dispo-note">Précisions (facultatif)</label>
      <input type="text" id="dispo-note" value="${echapper(p.disponibilitesNote)}" placeholder="Ex. : pas le mercredi">

      <h2>Mes expériences</h2>
      <p class="petit">Travail, stage, bénévolat, aide à un proche… tout compte.</p>
      <div class="bloc-liste" id="liste-exp">${(p.experiences || []).map(carteExperience).join('')}</div>
      <button type="button" class="bouton second" id="ajout-exp">+ Ajouter une expérience</button>

      <h2>Mes formations</h2>
      <div class="bloc-liste" id="liste-form">${(p.formations || []).map(carteFormation).join('')}</div>
      <button type="button" class="bouton second" id="ajout-form">+ Ajouter une formation</button>

      <div id="erreur-profil"></div>
      <div class="barre-enregistrer"><button type="submit" class="gros-bouton">Enregistrer mon profil</button></div>
    </form>`);

  const form = document.getElementById('form-profil');
  brancherChampVille(document.getElementById('ville'), document.getElementById('ville-liste'),
    document.getElementById('ville-ok'), (c) => { ville = c; });

  let compteur = 100;
  const brancherSuppressions = () => form.querySelectorAll('[data-supprimer]').forEach((b) => {
    b.onclick = () => b.closest('.carte').remove();
  });
  document.getElementById('ajout-exp').onclick = () => {
    document.getElementById('liste-exp').insertAdjacentHTML('beforeend', carteExperience({}, compteur++));
    brancherSuppressions();
    document.getElementById('liste-exp').lastElementChild.querySelector('input').focus();
  };
  document.getElementById('ajout-form').onclick = () => {
    document.getElementById('liste-form').insertAdjacentHTML('beforeend', carteFormation({}, compteur++));
    brancherSuppressions();
    document.getElementById('liste-form').lastElementChild.querySelector('input').focus();
  };
  brancherSuppressions();

  const lireCartes = (sel) => [...form.querySelectorAll(sel)].map((c) =>
    Object.fromEntries([...c.querySelectorAll('[data-champ]')].map((x) => [x.dataset.champ, x.value])));

  form.onsubmit = async (e) => {
    e.preventDefault();
    const zoneErreur = document.getElementById('erreur-profil');
    zoneErreur.innerHTML = '';
    const texteVille = document.getElementById('ville').value.trim();
    if (texteVille && !ville) {
      zoneErreur.innerHTML = '<div class="alerte attention">Choisissez votre ville dans la liste qui s’affiche sous le champ.</div>';
      return document.getElementById('ville').focus();
    }
    try {
      await api('/profil', { method: 'PUT', body: {
        metier: document.getElementById('metier').value,
        ville: texteVille ? ville : null,
        rayonKm: document.getElementById('rayon').value,
        transports: lirePastilles(form, 'transports'),
        permis: lirePastilles(form, 'permis'),
        disponibilites: lirePastilles(form, 'disponibilites'),
        disponibilitesNote: document.getElementById('dispo-note').value,
        experiences: lireCartes('[data-exp]'),
        formations: lireCartes('[data-form]'),
      } });
      message('Profil enregistré ✓');
    } catch (err) {
      zoneErreur.innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`;
      if (err.statut === 400) document.getElementById('metier').focus();
    }
  };
};

// ---------- Mes compétences ----------
const RUBRIQUES_COMP = [
  { cle: 'savoirs', titre: 'Mes savoirs', aide: 'Ce que je connais.', exemple: 'Ex. : règles d’hygiène' },
  { cle: 'savoirFaire', titre: 'Mes savoir-faire', aide: 'Ce que je sais faire.', exemple: 'Ex. : tenir une caisse' },
  { cle: 'savoirEtre', titre: 'Mon savoir-être', aide: 'Mes qualités.', exemple: 'Ex. : ponctuel' },
];

ecrans.competences = async () => {
  if (!exigerConnexion()) return;
  const { competences: c, exemples, metier } = await api('/competences');
  const etat = { ...c, transversales: [...c.transversales] };
  let propositions = [];

  const options = (cle) => [...new Set([...(exemples[cle] || []), ...(etat[cle] || [])])];

  let premier = true;
  function dessiner() {
    const y = window.scrollY;
    const acceptees = etat.transversales.filter((t) => t.statut === 'acceptee');
    const refusees = etat.transversales.filter((t) => t.statut === 'refusee');
    afficher(`
      <a class="retour" href="#/espace">← Mon espace</a>
      <h1>Mes compétences</h1>
      ${metier
        ? `<p>Exemples proposés pour : <strong>${echapper(metier)}</strong>${exemples.familles.length ? ` (${echapper(exemples.familles.join(', '))})` : ''}.<br><span class="petit">Cochez seulement ce qui est vrai pour vous.</span></p>`
        : '<div class="alerte info">Écrivez d’abord votre métier dans <a href="#/profil">Mon profil</a> pour avoir des exemples adaptés.</div>'}
      <form id="form-comp">
        ${RUBRIQUES_COMP.map((r) => `
          <h2>${r.titre}</h2>
          <p class="petit">${r.aide}</p>
          ${pastilles(r.cle, options(r.cle), etat[r.cle])}
          <label for="ajout-${r.cle}">Ajouter le mien</label>
          <div class="ajout-libre">
            <input type="text" id="ajout-${r.cle}" placeholder="${echapper(r.exemple)}">
            <button type="button" class="bouton" data-ajouter="${r.cle}">Ajouter</button>
          </div>`).join('')}

        <h2>Mes compétences transversales</h2>
        <p class="petit">Ce sont des compétences utiles dans beaucoup de métiers. L’application peut vous en proposer à partir de ce que vous avez écrit.</p>
        ${acceptees.length ? acceptees.map((t) => `
          <div class="carte transversale">
            <span>✓ ${echapper(t.nom)}</span>
            <span class="ligne-boutons sans-marge">
              <button type="button" class="bouton second" data-modifier="${echapper(t.nom)}">Modifier</button>
              <button type="button" class="bouton danger" data-retirer="${echapper(t.nom)}">Retirer</button>
            </span>
          </div>`).join('') : '<p class="petit">Aucune pour l’instant.</p>'}

        <button type="button" class="gros-bouton second" id="btn-proposer">Me proposer des compétences</button>
        <div id="zone-propositions">${propositions.map((p, i) => `
          <div class="carte proposition">
            <strong>${echapper(p.nom)}</strong>
            <div class="raison">${echapper(p.raison)}</div>
            <div class="ligne-boutons">
              <button type="button" class="bouton" data-accepter="${i}">Oui, c’est moi</button>
              <button type="button" class="bouton second" data-modifier-prop="${i}">Modifier</button>
              <button type="button" class="bouton danger" data-refuser="${i}">Non</button>
            </div>
          </div>`).join('')}</div>

        <label for="ajout-transv">Ajouter une compétence transversale moi-même</label>
        <div class="ajout-libre">
          <input type="text" id="ajout-transv" placeholder="Ex. : gestion du stress">
          <button type="button" class="bouton" id="btn-ajout-transv">Ajouter</button>
        </div>

        ${refusees.length ? `<details><summary>Propositions refusées (${refusees.length})</summary>
          ${refusees.map((t) => `<div class="carte transversale"><span>${echapper(t.nom)}</span>
            <button type="button" class="bouton second" data-remettre="${echapper(t.nom)}">Finalement oui</button></div>`).join('')}
        </details>` : ''}

        <div class="barre-enregistrer"><button type="submit" class="gros-bouton">Enregistrer mes compétences</button></div>
      </form>`);
    if (!premier) window.scrollTo(0, y);
    premier = false;
    brancher();
  }

  function lireCoches() {
    const f = document.getElementById('form-comp');
    for (const r of RUBRIQUES_COMP) etat[r.cle] = lirePastilles(f, r.cle);
  }
  const trouverT = (nom) => etat.transversales.find((t) => t.nom === nom);

  function brancher() {
    const f = document.getElementById('form-comp');
    f.querySelectorAll('[data-ajouter]').forEach((b) => {
      b.onclick = () => {
        const cle = b.dataset.ajouter;
        const champ = document.getElementById('ajout-' + cle);
        const v = champ.value.trim();
        if (!v) return champ.focus();
        lireCoches();
        if (!etat[cle].includes(v)) etat[cle].push(v);
        dessiner();
        document.getElementById('ajout-' + cle).focus();
      };
    });
    f.querySelectorAll('[data-retirer]').forEach((b) => { b.onclick = () => { lireCoches(); etat.transversales = etat.transversales.filter((t) => t.nom !== b.dataset.retirer); dessiner(); }; });
    f.querySelectorAll('[data-remettre]').forEach((b) => { b.onclick = () => { lireCoches(); trouverT(b.dataset.remettre).statut = 'acceptee'; dessiner(); }; });
    f.querySelectorAll('[data-modifier]').forEach((b) => {
      b.onclick = () => {
        const t = trouverT(b.dataset.modifier);
        const v = prompt('Modifier la compétence :', t.nom);
        if (v && v.trim()) { lireCoches(); t.nom = v.trim(); t.origine = 'perso'; dessiner(); }
      };
    });
    const decider = (i, statut, nom) => {
      lireCoches();
      const p = propositions[i];
      etat.transversales.push({ nom: nom || p.nom, statut, origine: nom && nom !== p.nom ? 'perso' : 'proposee', raison: p.raison });
      propositions.splice(i, 1);
      dessiner();
    };
    f.querySelectorAll('[data-accepter]').forEach((b) => { b.onclick = () => decider(Number(b.dataset.accepter), 'acceptee'); });
    f.querySelectorAll('[data-refuser]').forEach((b) => { b.onclick = () => decider(Number(b.dataset.refuser), 'refusee'); });
    f.querySelectorAll('[data-modifier-prop]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.modifierProp);
        const v = prompt('Écrivez-la avec vos mots :', propositions[i].nom);
        if (v && v.trim()) decider(i, 'acceptee', v.trim());
      };
    });
    document.getElementById('btn-proposer').onclick = async () => {
      lireCoches();
      propositions = await api('/competences/propositions', { method: 'POST', body: etat });
      const dejaRefusees = new Set(etat.transversales.map((t) => t.nom));
      propositions = propositions.filter((p) => !dejaRefusees.has(p.nom));
      dessiner();
      if (!propositions.length) message('Pas de nouvelle proposition. Complétez vos expériences pour en avoir plus.');
      else document.getElementById('zone-propositions').scrollIntoView({ behavior: 'smooth' });
    };
    document.getElementById('btn-ajout-transv').onclick = () => {
      const v = document.getElementById('ajout-transv').value.trim();
      if (!v) return;
      lireCoches();
      etat.transversales.push({ nom: v, statut: 'acceptee', origine: 'perso' });
      dessiner();
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      lireCoches();
      await api('/competences', { method: 'PUT', body: etat });
      message('Compétences enregistrées ✓');
    };
  }
  dessiner();
};
