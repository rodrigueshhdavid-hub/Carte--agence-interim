// Écran « Mon plan d'action » : semaines, actions à cocher, reports, relances.
'use strict';

const jjmm = (iso) => iso.split('-').reverse().slice(0, 2).join('/');

ecrans.plan = async () => {
  if (!exigerConnexion()) return;
  let p = await api('/plan');

  function carteRelance(c, enRetard) {
    return `<li class="relance">
      <span><strong>${echapper(c.entreprise || c.poste || 'Candidature')}</strong>${c.poste && c.entreprise ? ' — ' + echapper(c.poste) : ''}<br>
      <span class="petit">${enRetard ? '⏰ Relance prévue le' : 'Relance le'} ${dateFr(c.date_relance)}</span></span>
      <button class="bouton" data-relance="${c.id}">J’ai relancé</button>
    </li>`;
  }

  function dessiner() {
    const y = window.scrollY;
    const pct = p.total ? Math.round((p.faites / p.total) * 100) : 0;
    const { enRetard, bientot } = p.relances;
    afficher(`
      <a class="retour" href="#/espace">← Mon espace</a>
      <h1>Mon plan d’action</h1>
      <div class="progression" role="img" aria-label="${p.faites} actions faites sur ${p.total}">
        <div class="progression-barre"><span class="largeur-${Math.round(pct / 5) * 5}"></span></div>
        <p><strong>${p.faites} action${p.faites > 1 ? 's' : ''} faite${p.faites > 1 ? 's' : ''}</strong> sur ${p.total}. ${pct >= 50 ? 'Bravo, continuez !' : 'Avancez à votre rythme.'}</p>
      </div>

      ${enRetard.length || bientot.length ? `<section class="carte rappel">
        <h2>🔔 Relances à faire</h2>
        ${enRetard.length ? `<ul class="liste-claire">${enRetard.map((c) => carteRelance(c, true)).join('')}</ul>` : ''}
        ${bientot.length ? `<p class="petit">Dans les 7 prochains jours :</p><ul class="liste-claire">${bientot.map((c) => carteRelance(c, false)).join('')}</ul>` : ''}
        <p class="petit">Relancer, c’est appeler ou écrire un mail court pour redire votre intérêt.</p>
      </section>` : ''}

      <button class="gros-bouton second" id="btn-actualiser">Mettre à jour mon plan</button>
      <p class="petit">L’application regarde votre profil, vos offres et vos candidatures, et ajoute les actions utiles. Celles que vous avez supprimées ne reviennent pas.</p>

      ${p.semaines.map((s) => `
        <section class="carte semaine ${s.numero === p.semaineActuelle ? 'semaine-actuelle' : ''} ${s.numero < p.semaineActuelle ? 'semaine-passee' : ''}">
          <h2>Semaine ${s.numero} — ${echapper(s.titre)}
            ${s.numero === p.semaineActuelle ? '<span class="badge badge-bleu">Cette semaine</span>' : ''}</h2>
          <p class="petit">Du ${jjmm(s.debut)} au ${jjmm(s.fin)}</p>
          ${s.actions.length ? `<ul class="liste-actions">${s.actions.map((a) => `
            <li class="action ${a.statut === 'faite' ? 'action-faite' : ''}">
              <label class="case grosse-case">
                <input type="checkbox" data-cocher="${a.id}" ${a.statut === 'faite' ? 'checked' : ''}>
                <span><span class="titre-action">${echapper(a.titre)}</span>
                  ${a.statut === 'reportee' ? ' <span class="badge badge-orange">Reportée</span>' : ''}
                  ${a.origine === 'perso' ? ' <span class="badge badge-gris">Ajoutée par moi</span>' : ''}
                  ${a.raison ? `<br><span class="petit">${echapper(a.raison)}</span>` : ''}</span>
              </label>
              ${a.statut !== 'faite' ? `<div class="ligne-boutons">
                <button class="bouton second petit-bouton" data-reporter="${a.id}">Reporter d’une semaine</button>
                <button class="bouton danger petit-bouton" data-supprimer-action="${a.id}">Supprimer</button>
              </div>` : ''}
            </li>`).join('')}</ul>` : '<p class="petit">Rien de prévu.</p>'}
        </section>`).join('')}

      <section class="carte">
        <h2>Ajouter ma propre action</h2>
        <label for="nv-action">Ce que je veux faire</label>
        <input type="text" id="nv-action" placeholder="Ex. : aller au forum emploi de la mairie">
        <label for="nv-semaine">Quand ?</label>
        <select id="nv-semaine">${p.semaines.map((s) => `<option value="${s.numero}" ${s.numero === p.semaineActuelle ? 'selected' : ''}>Semaine ${s.numero} (du ${jjmm(s.debut)})</option>`).join('')}
          <option value="${p.semaines.length + 1}">Plus tard (semaine ${p.semaines.length + 1})</option></select>
        <button class="gros-bouton" id="btn-ajout-action">Ajouter</button>
      </section>`);
    window.scrollTo(0, y);
    brancher();
  }

  async function agir(promesse, texte) {
    p = await promesse;
    dessiner();
    if (texte) message(texte);
  }

  function brancher() {
    document.querySelectorAll('[data-cocher]').forEach((c) => {
      c.onchange = () => agir(api('/plan/actions/' + c.dataset.cocher, { method: 'PATCH', body: { choix: c.checked ? 'faite' : 'a_faire' } }), c.checked ? 'Bravo, action faite ✓' : '');
    });
    document.querySelectorAll('[data-reporter]').forEach((b) => {
      b.onclick = () => agir(api('/plan/actions/' + b.dataset.reporter, { method: 'PATCH', body: { choix: 'reporter' } }), 'Reportée à la semaine suivante.');
    });
    document.querySelectorAll('[data-supprimer-action]').forEach((b) => {
      b.onclick = () => { if (confirm('Supprimer cette action ?')) agir(api('/plan/actions/' + b.dataset.supprimerAction, { method: 'DELETE' }), 'Action supprimée.'); };
    });
    document.querySelectorAll('[data-relance]').forEach((b) => {
      b.onclick = () => agir(api('/plan/relance/' + b.dataset.relance, { method: 'POST' }), 'Relance notée ✓ Prochaine relance proposée dans 10 jours.');
    });
    document.getElementById('btn-actualiser').onclick = async () => {
      const r = await api('/plan/actualiser', { method: 'POST' });
      p = r; dessiner();
      message(r.ajoutees ? `${r.ajoutees} nouvelle${r.ajoutees > 1 ? 's' : ''} action${r.ajoutees > 1 ? 's' : ''} ajoutée${r.ajoutees > 1 ? 's' : ''}.` : 'Votre plan est déjà à jour.');
    };
    document.getElementById('btn-ajout-action').onclick = () => {
      const titre = document.getElementById('nv-action').value.trim();
      if (!titre) return document.getElementById('nv-action').focus();
      agir(api('/plan/actions', { method: 'POST', body: { titre, semaine: document.getElementById('nv-semaine').value } }), 'Action ajoutée ✓');
    };
  }
  dessiner();
};
