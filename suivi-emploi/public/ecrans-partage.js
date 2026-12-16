// Partage avec le conseiller (côté bénéficiaire) et espace conseiller (lecture seule).
'use strict';

const dateHeureFr = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
function depuis(iso) {
  if (!iso) return '—';
  const jours = Math.floor((Date.now() - new Date(iso)) / 864e5);
  const quand = jours <= 0 ? 'aujourd’hui' : jours === 1 ? 'hier' : `il y a ${jours} jours`;
  return `${quand} (${dateHeureFr(iso)})`;
}
const ETATS_PARTAGE = { actif: ['Actif', 'vert'], expire: ['Expiré', 'gris'], arrete: ['Arrêté', 'rouge'] };
const badgeEtat = (e) => `<span class="badge badge-${ETATS_PARTAGE[e][1]}">${ETATS_PARTAGE[e][0]}</span>`;
const pluriel = (n, mot) => mot + (n > 1 ? 's' : '');
const DUREES_LIB = { 7: '7 jours', 30: '1 mois', 90: '3 mois' };

// ---------- Bénéficiaire : « Partager avec mon conseiller » ----------
ecrans.partage = async (nouveau) => {
  if (!exigerConnexion()) return;
  const d = await api('/partages');
  const actifs = d.partages.filter((p) => p.etat === 'actif');
  afficher(`
    <a class="retour" href="#/espace">← Mon espace</a>
    <h1>Partager avec mon conseiller</h1>
    ${nouveau ? `
    <div class="carte niveau niveau-ok">
      <h2 class="sans-marge">Votre lien est prêt</h2>
      <p>Envoyez-le <strong>seulement à votre conseiller</strong> (par mail ou SMS). Il ne sera plus affiché ensuite.</p>
      <label for="lien-cree">Le lien</label>
      <input type="text" id="lien-cree" readonly value="${echapper(location.origin + '/#/lien/' + nouveau.jeton)}">
      <button class="gros-bouton" id="btn-copier">Copier le lien</button>
      <p>Votre conseiller vous verra sous la référence <strong class="reference">${echapper(nouveau.reference)}</strong>, sans votre nom.</p>
      <p class="petit">Le lien marche jusqu’au ${dateHeureFr(nouveau.expire_le)}. Vous pouvez l’arrêter avant, à tout moment.</p>
    </div>` : ''}

    <div class="alerte info">
      <strong>Ce que votre conseiller pourra voir</strong> (sans rien pouvoir changer) :
      <ul>
        <li>votre profil : métier, ville, expériences, formations ;</li>
        <li>vos compétences ;</li>
        <li>vos candidatures, avec vos notes ;</li>
        <li>votre plan d’action.</li>
      </ul>
      <strong>Ce qu’il ne verra pas :</strong> votre code secret, ni le nom, le téléphone et le mail écrits sur votre CV ou votre lettre.
    </div>

    <h2>Créer un lien</h2>
    <p>Combien de temps le lien doit-il marcher ?</p>
    ${radios('duree', d.durees.map((j) => [String(j), DUREES_LIB[j]]), '30')}
    <label class="case"><input type="checkbox" id="accord">
      J’accepte que mon conseiller voie ces informations en lecture seule, jusqu’à la date choisie. Je peux arrêter le partage quand je veux.</label>
    <button class="gros-bouton" id="btn-creer-lien" disabled>Créer le lien</button>

    <h2>Mes partages</h2>
    ${d.partages.length ? `<ul class="liste-claire">${d.partages.map((p) => `
      <li>
        <div class="relance">
          <div>
            <strong>Réf. ${echapper(p.reference)}</strong> ${badgeEtat(p.etat)}<br>
            <span class="petit">Créé le ${dateHeureFr(p.cree_le)} ·
              ${p.etat === 'arrete' ? `arrêté le ${dateHeureFr(p.revoque_le)}` : `${p.etat === 'expire' ? 'a expiré' : 'expire'} le ${dateHeureFr(p.expire_le)}`}<br>
              ${p.ouvert_le ? `Ouvert par votre conseiller le ${dateHeureFr(p.ouvert_le)}` : 'Pas encore ouvert'}</span>
          </div>
          ${p.etat === 'actif' ? `<button class="bouton danger" data-arreter="${p.id}">Arrêter le partage</button>` : ''}
        </div>
      </li>`).join('')}</ul>` : '<p class="petit">Aucun partage pour l’instant.</p>'}
    ${actifs.length ? `<p class="petit">${actifs.length} partage${actifs.length > 1 ? 's' : ''} actif${actifs.length > 1 ? 's' : ''}.</p>` : ''}`);

  const accord = document.getElementById('accord');
  const btn = document.getElementById('btn-creer-lien');
  accord.onchange = () => { btn.disabled = !accord.checked; };
  btn.onclick = async () => {
    btn.disabled = true;
    try {
      const jours = Number(document.querySelector('input[name=duree]:checked')?.value || 30);
      const cree = await api('/partages', { method: 'POST', body: { accord: accord.checked, jours } });
      await ecrans.partage(cree);
    } catch (err) { message(err.message); btn.disabled = false; }
  };
  const copier = document.getElementById('btn-copier');
  if (copier) copier.onclick = async () => {
    const champ = document.getElementById('lien-cree');
    try { await navigator.clipboard.writeText(champ.value); message('Lien copié. Collez-le dans un mail ou un SMS.'); }
    catch { champ.select(); message('Appuyez longuement sur le lien pour le copier.'); }
  };
  document.querySelectorAll('[data-arreter]').forEach((b) => {
    b.onclick = async () => {
      if (!confirm('Arrêter ce partage ? Votre conseiller ne pourra plus rien voir avec ce lien.')) return;
      await api('/partages/' + b.dataset.arreter, { method: 'DELETE' });
      message('Partage arrêté. Le lien ne marche plus.');
      ecrans.partage();
    };
  });
};

// ---------- Conseiller : connexion ----------
const estConseiller = () => session.connecte && session.type === 'conseiller';

function formulaireConseiller(intro, apres) {
  afficher(`
    <div class="colonne-etroite">
      <a class="retour" href="#/">← Accueil</a>
      <h1>Espace conseiller</h1>
      ${intro}
      <form id="form-conseiller">
        <label for="c-id">Identifiant</label>
        <input type="text" id="c-id" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        <label for="c-mdp">Mot de passe</label>
        <input type="password" id="c-mdp" autocomplete="current-password" required>
        <div id="erreur-conseiller"></div>
        <button class="gros-bouton" type="submit">Se connecter</button>
      </form>
      <p class="petit">Votre accès est créé par la personne qui gère l’application dans votre structure.</p>
    </div>`);
  document.getElementById('form-conseiller').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/conseiller/connexion', { method: 'POST', body: { identifiant: document.getElementById('c-id').value, motDePasse: document.getElementById('c-mdp').value } });
      await rafraichirSession();
      apres();
    } catch (err) {
      document.getElementById('erreur-conseiller').innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`;
    }
  };
}

// Un lien reçu : #/lien/JETON. Le jeton est retiré de l'adresse tout de suite.
async function ouvrirLienEnAttente() {
  const jeton = sessionStorage.getItem('lien-partage');
  sessionStorage.removeItem('lien-partage');
  try {
    const s = await api('/conseiller/suivis', { method: 'POST', body: { jeton } });
    message(`Réf. ${s.reference} ajoutée à votre liste.`);
    aller('#/suivi/' + s.id);
  } catch (err) {
    afficher(`<div class="colonne-etroite"><h1>Lien de partage</h1><div class="alerte erreur">${echapper(err.message)}</div>
      <a class="gros-bouton" href="#/conseiller">Mes personnes suivies</a></div>`);
  }
}
ecrans.lien = async () => {
  const jeton = location.hash.split('/')[2];
  if (jeton) {
    sessionStorage.setItem('lien-partage', decodeURIComponent(jeton));
    history.replaceState(null, '', '#/lien');
  }
  if (!sessionStorage.getItem('lien-partage')) return aller('#/conseiller');
  if (session.connecte && session.type === 'beneficiaire') {
    sessionStorage.removeItem('lien-partage');
    return afficher(`<div class="colonne-etroite"><h1>Lien de partage</h1>
      <div class="alerte info">Ce lien est destiné à votre conseiller. Vous n’avez rien à faire avec : envoyez-le-lui.</div>
      <a class="gros-bouton" href="#/partage">Mes partages</a></div>`);
  }
  if (estConseiller()) return ouvrirLienEnAttente();
  formulaireConseiller('<div class="alerte info">Une personne vous a partagé son suivi. Connectez-vous pour l’ouvrir.</div>', ouvrirLienEnAttente);
};

// ---------- Conseiller : vue d'ensemble ----------
let rechercheReference = '';
ecrans.conseiller = async () => {
  if (!estConseiller()) return formulaireConseiller('<p>Connectez-vous pour voir les personnes qui vous ont partagé leur suivi.</p>', () => aller('#/conseiller'));
  const [moi, suivis] = await Promise.all([api('/conseiller/moi'), api('/conseiller/suivis')]);
  const filtre = rechercheReference.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const liste = suivis.filter((s) => !filtre || s.reference.includes(filtre));
  const actifs = suivis.filter((s) => s.etat === 'actif');
  const retard = actifs.reduce((n, s) => n + s.relancesEnRetard, 0);
  const enCoursTotal = actifs.reduce((n, s) => n + s.enCours, 0);
  afficher(`
    <h1>Mes personnes suivies</h1>
    <p class="petit">Connecté : ${echapper(moi.identifiant)} · lecture seule</p>
    <div class="chiffres">
      <div class="carte"><div class="gros-chiffre">${actifs.length}</div>partage${actifs.length > 1 ? 's' : ''} actif${actifs.length > 1 ? 's' : ''}</div>
      <div class="carte"><div class="gros-chiffre">${enCoursTotal}</div>${pluriel(enCoursTotal, 'candidature')} en cours</div>
      <div class="carte ${retard ? 'rappel' : ''}"><div class="gros-chiffre">${retard}</div>relance${retard > 1 ? 's' : ''} en retard</div>
    </div>
    ${suivis.length ? `
    <label for="recherche-ref">Chercher par référence</label>
    <input type="text" id="recherche-ref" value="${echapper(rechercheReference)}" autocapitalize="characters" spellcheck="false" placeholder="ex. K7P2">
    <div class="tableau-conteneur" tabindex="0" aria-label="Personnes suivies">
      <table class="tableau tableau-moyen">
        <thead><tr><th>Référence</th><th>Relances en retard</th><th>En cours</th><th>Dernière activité</th><th>Métier visé</th><th>Partage</th></tr></thead>
        <tbody>${liste.map((s) => s.etat === 'actif' ? `
          <tr data-id="${s.id}" class="${s.relancesEnRetard ? 'ligne-retard' : ''}">
            <th scope="row"><a href="#/suivi/${s.id}">Réf. ${echapper(s.reference)}</a></th>
            <td>${s.relancesEnRetard ? `⏰ ${s.relancesEnRetard}` : '0'}</td>
            <td>${s.enCours}${s.entretiens ? ` <span class="petit">(dont ${s.entretiens} entretien${s.entretiens > 1 ? 's' : ''})</span>` : ''}</td>
            <td>${depuis(s.derniere_activite)}</td>
            <td class="texte-long">${echapper(s.metier || '—')}</td>
            <td>${badgeEtat(s.etat)} <span class="petit">jusqu’au ${dateHeureFr(s.expire_le)}</span></td>
          </tr>` : `
          <tr>
            <th scope="row">Réf. ${echapper(s.reference)}</th>
            <td colspan="4" class="texte-long">${s.etat === 'arrete' ? 'La personne a arrêté le partage.' : 'Le partage a expiré.'} Plus aucune donnée n’est visible.</td>
            <td>${badgeEtat(s.etat)} <button class="bouton second petit-bouton" data-retirer="${s.id}">Retirer</button></td>
          </tr>`).join('') || '<tr><td colspan="6">Aucune référence ne correspond.</td></tr>'}
        </tbody>
      </table>
    </div>` : '<div class="alerte info">Personne ne vous a encore partagé son suivi. Quand une personne vous envoie un lien, ouvrez-le : elle apparaîtra ici.</div>'}

    <h2>Ouvrir un lien reçu</h2>
    <label for="lien-recu">Collez le lien</label>
    <input type="text" id="lien-recu" autocapitalize="none" spellcheck="false">
    <button class="bouton" id="btn-ouvrir-lien">Ouvrir</button>

    <details class="carte">
      <summary>Changer mon mot de passe</summary>
      <label for="mdp-ancien">Mot de passe actuel</label>
      <input type="password" id="mdp-ancien" autocomplete="current-password">
      <label for="mdp-nouveau">Nouveau mot de passe (10 caractères minimum)</label>
      <input type="password" id="mdp-nouveau" autocomplete="new-password">
      <button class="bouton" id="btn-mdp">Changer</button>
    </details>`);

  const recherche = document.getElementById('recherche-ref');
  if (recherche) recherche.oninput = () => {
    rechercheReference = recherche.value;
    clearTimeout(recherche.minuteur);
    recherche.minuteur = setTimeout(async () => { await ecrans.conseiller(); const c = document.getElementById('recherche-ref'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }, 300);
  };
  document.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = (e) => { if (!e.target.closest('a')) aller('#/suivi/' + tr.dataset.id); };
  });
  document.querySelectorAll('[data-retirer]').forEach((b) => {
    b.onclick = async () => { await api('/conseiller/suivis/' + b.dataset.retirer, { method: 'DELETE' }); ecrans.conseiller(); };
  });
  document.getElementById('btn-ouvrir-lien').onclick = () => {
    const m = document.getElementById('lien-recu').value.match(/#\/lien\/([A-Za-z0-9_-]+)/);
    if (!m) return message('Ce n’est pas un lien de partage complet.');
    sessionStorage.setItem('lien-partage', m[1]);
    ouvrirLienEnAttente();
  };
  document.getElementById('btn-mdp').onclick = async () => {
    try {
      await api('/conseiller/mot-de-passe', { method: 'PUT', body: { ancien: document.getElementById('mdp-ancien').value, nouveau: document.getElementById('mdp-nouveau').value } });
      message('Mot de passe changé.');
      ecrans.conseiller();
    } catch (err) { message(err.message); }
  };
};

// ---------- Conseiller : fiche d'une personne (lecture seule) ----------
const listeSimple = (titre, items) => (items && items.length ? `<h3>${titre}</h3><div class="pastilles">${items.map((x) => `<span class="mot-cle">${echapper(x)}</span>`).join('')}</div>` : '');

ecrans.suivi = async () => {
  if (!estConseiller()) return aller('#/conseiller');
  const id = location.hash.split('/')[2];
  let d;
  try { d = await api('/conseiller/suivis/' + encodeURIComponent(id)); } catch (err) {
    if (err.statut === 401) throw err;
    return afficher(`<a class="retour" href="#/conseiller">← Mes personnes suivies</a>
      <h1>Suivi indisponible</h1><div class="alerte erreur">${echapper(err.message)} Plus aucune donnée n’est visible.</div>`);
  }
  const p = d.profil || {}, c = d.competences || {};
  afficher(`
    <a class="retour" href="#/conseiller">← Mes personnes suivies</a>
    <h1>Réf. ${echapper(d.reference)}</h1>
    <div class="alerte info">👁️ <strong>Lecture seule.</strong> Partage valable jusqu’au ${dateHeureFr(d.expire_le)}. La personne peut l’arrêter à tout moment.</div>
    <div class="chiffres">
      <div class="carte"><div class="gros-chiffre">${d.enCours}</div>${pluriel(d.enCours, 'candidature')} en cours <span class="petit">(${d.candidatures} au total)</span></div>
      <div class="carte ${d.relancesEnRetard ? 'rappel' : ''}"><div class="gros-chiffre">${d.relancesEnRetard}</div>relance${d.relancesEnRetard > 1 ? 's' : ''} en retard</div>
      <div class="carte"><div class="gros-chiffre">${d.entretiens}</div>entretien${d.entretiens > 1 ? 's' : ''}</div>
      <div class="carte"><strong>Dernière activité</strong><br>${depuis(d.derniere_activite)}</div>
    </div>

    <h2>Candidatures</h2>
    <div class="ligne-boutons">
      <a class="bouton lien-bouton" href="/api/conseiller/suivis/${encodeURIComponent(id)}/export.xlsx" download>Télécharger en Excel</a>
      <a class="bouton second lien-bouton" href="/api/conseiller/suivis/${encodeURIComponent(id)}/export.csv" download>Télécharger en CSV</a>
    </div>
    ${d.liste.length ? `
    <div class="tableau-conteneur" tabindex="0" aria-label="Candidatures">
      <table class="tableau">
        <thead><tr><th>Entreprise</th><th>Statut</th><th>Relance</th><th>Poste</th><th>Envoyée le</th><th>Distance</th><th>Ville</th><th>Moyen</th><th>Notes</th></tr></thead>
        <tbody>${d.liste.map((x) => `
          <tr class="lecture ${x.relance_en_retard ? 'ligne-retard' : ''}">
            <th scope="row">${echapper(x.entreprise || '—')}</th>
            <td>${badgeStatut(x.statut, d.statuts[x.statut])}</td>
            <td>${x.relance_en_retard ? '⏰ ' : ''}${dateFr(x.date_relance)}</td>
            <td class="texte-long">${echapper(x.poste)}</td>
            <td>${dateFr(x.date_envoi)}</td>
            <td class="nombre">${texteDistance(x)}</td>
            <td>${echapper(x.ville)}</td>
            <td>${echapper(x.moyen)}</td>
            <td class="notes">${echapper(x.notes)}</td>
          </tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="petit">≈ = distance estimée.</p>` : '<p class="petit">Aucune candidature pour l’instant.</p>'}

    <h2>Plan d’action</h2>
    ${d.plan ? `
      <p><strong>${d.plan.faites}</strong> action${d.plan.faites > 1 ? 's' : ''} faite${d.plan.faites > 1 ? 's' : ''} sur ${d.plan.total}. Semaine ${d.plan.semaineActuelle} en cours :</p>
      <ul class="liste-claire">${d.plan.semaine.map((a) => `<li>${a.statut === 'faite' ? '✅' : '⬜'} ${echapper(a.titre)}</li>`).join('') || '<li class="petit">Aucune action cette semaine.</li>'}</ul>`
    : '<p class="petit">Le plan n’a pas encore été ouvert.</p>'}

    <h2>Profil</h2>
    <div class="carte">
      <p><strong>Métier visé :</strong> ${echapper(p.metier || '—')}</p>
      <p><strong>Ville :</strong> ${echapper(p.ville?.libelle || '—')}${p.rayonKm ? ` · jusqu’à ${p.rayonKm} km` : ''}</p>
      ${p.transports?.length ? `<p><strong>Déplacements :</strong> ${echapper(p.transports.join(', '))}</p>` : ''}
      ${p.permis?.length ? `<p><strong>Permis :</strong> ${echapper(p.permis.join(', '))}</p>` : ''}
      ${p.disponibilites?.length ? `<p><strong>Disponibilités :</strong> ${echapper(p.disponibilites.join(', '))}${p.disponibilitesNote ? ` — ${echapper(p.disponibilitesNote)}` : ''}</p>` : ''}
      ${p.experiences?.length ? `<h3>Expériences</h3><ul class="liste-claire">${p.experiences.map((e) => `<li><strong>${echapper(e.poste)}</strong>${e.entreprise ? ` · ${echapper(e.entreprise)}` : ''}${e.debut || e.fin ? ` <span class="petit">(${echapper(e.debut)}${e.fin ? ' – ' + echapper(e.fin) : ''})</span>` : ''}${e.missions ? `<br><span class="petit">${echapper(e.missions)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${p.formations?.length ? `<h3>Formations</h3><ul class="liste-claire">${p.formations.map((f) => `<li>${echapper(f.intitule)}${f.annee ? ` (${echapper(f.annee)})` : ''}${f.obtenu === 'en_cours' ? ' — en cours' : f.obtenu === 'non' ? ' — suivie' : ''}</li>`).join('')}</ul>` : ''}
    </div>

    <h2>Compétences</h2>
    <div class="carte">
      ${listeSimple('Savoirs', c.savoirs)}${listeSimple('Savoir-faire', c.savoirFaire)}${listeSimple('Savoir-être', c.savoirEtre)}
      ${listeSimple('Compétences transversales', (c.transversales || []).map((t) => t.nom))}
      ${!(c.savoirs?.length || c.savoirFaire?.length || c.savoirEtre?.length || c.transversales?.length) ? '<p class="petit">Pas encore remplies.</p>' : ''}
    </div>`);
};
