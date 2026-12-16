// Application côté téléphone/navigateur. Pas de bibliothèque : du JavaScript simple.
'use strict';

// ---------- Petits outils ----------
const $app = document.getElementById('app');
const echapper = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(chemin, options = {}) {
  const rep = await fetch('/api' + chemin, {
    method: options.method || 'GET',
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
  });
  const type = rep.headers.get('Content-Type') || '';
  const donnees = type.includes('json') ? await rep.json() : await rep.blob();
  if (!rep.ok) {
    const err = new Error((donnees && donnees.erreur) || 'Un problème est survenu.');
    err.statut = rep.status;
    throw err;
  }
  return donnees;
}

let minuteurMessage;
function message(texte) {
  const m = document.getElementById('message');
  m.textContent = texte;
  m.classList.add('visible');
  clearTimeout(minuteurMessage);
  minuteurMessage = setTimeout(() => m.classList.remove('visible'), 3500);
}

function afficher(html) {
  $app.innerHTML = html;
  $app.focus();
  window.scrollTo(0, 0);
}

let session = { connecte: false };
async function rafraichirSession() {
  session = await api('/moi');
  document.getElementById('btn-quitter').hidden = !session.connecte;
}

// ---------- Écrans ----------
const ecrans = {};

ecrans.accueil = () => {
  if (session.connecte && session.type === 'beneficiaire') return aller('#/espace');
  if (session.connecte && session.type === 'conseiller') return aller('#/conseiller');
  afficher(`
    <div class="colonne-etroite">
      <h1>Bienvenue</h1>
      <p>Notez vos recherches d'emploi. Avancez pas à pas.</p>
      <a class="gros-bouton" href="#/entrer">J'ai déjà un code</a>
      <a class="gros-bouton second" href="#/creer">Je crée mon espace</a>
      <div class="alerte info">
        <strong>Pas besoin de donner votre nom.</strong><br>
        Un code secret de 6 caractères vous suffit pour revenir.
      </div>
      <p class="petit"><a href="#/vos-donnees">Vos données : où elles sont et qui les voit</a></p>
      <p class="petit"><a href="#/conseiller">Je suis conseiller ou conseillère</a></p>
    </div>`);
};

ecrans.creer = () => {
  afficher(`
    <div class="colonne-etroite">
      <a class="retour" href="#/">← Retour</a>
      <h1>Je crée mon espace</h1>
      <p>L'application va vous donner un <strong>code secret</strong>.</p>
      <p>Ce code est la seule clé de votre espace. <strong>Personne ne peut le retrouver si vous le perdez.</strong></p>
      <button class="gros-bouton" id="btn-generer">Créer mon code</button>
    </div>`);
  document.getElementById('btn-generer').onclick = async (e) => {
    e.target.disabled = true;
    try {
      const { code } = await api('/espace', { method: 'POST' });
      await rafraichirSession();
      ecrans.codeCree(code);
    } catch (err) { message(err.message); e.target.disabled = false; }
  };
};

ecrans.codeCree = (code) => {
  const lisible = code.slice(0, 3) + ' ' + code.slice(3);
  afficher(`
    <div class="colonne-etroite">
      <h1>Voici votre code</h1>
      <div class="code-affiche" aria-label="Votre code : ${echapper(code.split('').join(' '))}">${echapper(lisible)}</div>
      <div class="alerte attention">
        <strong>Notez-le maintenant</strong> sur papier, ou prenez une photo de cet écran.<br>
        Il ne sera plus jamais affiché.
      </div>
      <label class="case"><input type="checkbox" id="note"> J'ai bien noté mon code</label>
      <button class="gros-bouton" id="btn-continuer" disabled>Entrer dans mon espace</button>
    </div>`);
  const caseNote = document.getElementById('note');
  const btn = document.getElementById('btn-continuer');
  caseNote.onchange = () => { btn.disabled = !caseNote.checked; };
  btn.onclick = () => aller('#/espace');
};

ecrans.entrer = () => {
  afficher(`
    <div class="colonne-etroite">
      <a class="retour" href="#/">← Retour</a>
      <h1>J'ai déjà un code</h1>
      <form id="form-code" autocomplete="off">
        <label for="code">Tapez votre code (6 caractères)</label>
        <input id="code" class="saisie-code" type="text" inputmode="text" maxlength="8"
               autocapitalize="characters" spellcheck="false" required>
        <p class="petit">Majuscules ou minuscules, peu importe.</p>
        <div id="erreur-code"></div>
        <button class="gros-bouton" type="submit">Entrer</button>
      </form>
      <p class="petit">Code perdu ? Il ne peut pas être retrouvé. Créez un nouvel espace.</p>
    </div>`);
  const champ = document.getElementById('code');
  champ.focus();
  document.getElementById('form-code').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/connexion', { method: 'POST', body: { code: champ.value } });
      await rafraichirSession();
      aller('#/espace');
    } catch (err) {
      document.getElementById('erreur-code').innerHTML = `<div class="alerte erreur">${echapper(err.message)}</div>`;
    }
  };
};

const RUBRIQUES = [
  { lien: '#/profil', icone: '👤', titre: 'Mon profil' },
  { lien: '#/competences', icone: '⭐', titre: 'Mes compétences' },
  { lien: '#/candidatures', icone: '📋', titre: 'Mes candidatures' },
  { lien: '#/offre', icone: '🎯', titre: 'Une offre que je vise' },
  { lien: '#/cv', icone: '📄', titre: 'Mon CV' },
  { lien: '#/lettre', icone: '✉️', titre: 'Ma lettre' },
  { lien: '#/plan', icone: '✅', titre: 'Mon plan d’action' },
  { lien: '#/partage', icone: '🤝', titre: 'Partager avec mon conseiller' },
];
const PRETS = new Set(['#/profil', '#/competences', '#/candidatures', '#/offre', '#/cv', '#/lettre', '#/plan', '#/partage']); // rubriques terminées, remplies au fil des étapes

ecrans.espace = async () => {
  if (!exigerConnexion()) return;
  const r = await api('/rappels').catch(() => ({}));
  const rappels = [];
  if (r.relancesEnRetard) rappels.push(`⏰ <strong>${r.relancesEnRetard} relance${r.relancesEnRetard > 1 ? 's' : ''} à faire</strong> (la date est passée)`);
  if (r.relancesBientot) rappels.push(`${r.relancesBientot} relance${r.relancesBientot > 1 ? 's' : ''} dans les 7 jours`);
  if (r.actionsSemaine) rappels.push(`${r.actionsSemaine} action${r.actionsSemaine > 1 ? 's' : ''} de mon plan à faire cette semaine`);
  afficher(`
    <h1>Mon espace</h1>
    ${rappels.length ? `<a class="alerte attention carte-lien" href="#/plan">🔔 ${rappels.join('<br>')}<br><span class="petit">Voir mon plan d’action →</span></a>` : ''}
    <p>Que voulez-vous faire ?</p>
    <div class="tuiles">
      ${RUBRIQUES.map((r) => `
        <a class="tuile ${PRETS.has(r.lien) ? '' : 'bientot'}" href="${r.lien}">
          <span class="icone" aria-hidden="true">${r.icone}</span>${echapper(r.titre)}
          ${PRETS.has(r.lien) ? '' : '<span class="petit">Bientôt</span>'}
        </a>`).join('')}
    </div>
    <h2>Mes données</h2>
    <p class="petit">Vous pouvez effacer tout votre espace à tout moment. C'est définitif.</p>
    <button class="bouton danger" id="btn-effacer">Effacer mon espace</button>`);
  document.getElementById('btn-effacer').onclick = async () => {
    if (!confirm('Effacer tout votre espace ? Tout sera perdu, sans retour possible.')) return;
    await api('/espace', { method: 'DELETE' });
    await rafraichirSession();
    message('Votre espace a été effacé.');
    aller('#/');
  };
};

ecrans['vos-donnees'] = () => {
  afficher(`
    <div class="colonne-etroite">
      <a class="retour" href="#/">← Retour</a>
      <h1>Vos données</h1>
      <p><strong>Ce qu'on garde :</strong> ce que vous écrivez vous-même (métier, compétences, candidatures…). Votre nom n'est pas demandé.</p>
      <p><strong>Votre code :</strong> il est enregistré sous une forme brouillée. Même nous, nous ne pouvons pas le lire.</p>
      <p><strong>Qui voit vos données :</strong> vous seul, avec votre code. Votre conseiller peut les voir seulement si vous créez un lien de partage. Vous pouvez arrêter ce partage à tout moment.</p>
      <p><strong>Effacer :</strong> le bouton « Effacer mon espace » supprime tout, définitivement. Un espace qui n'est pas utilisé pendant 12 mois est effacé automatiquement.</p>
    </div>`);
};

ecrans.introuvable = () => afficher(`<h1>Page introuvable</h1><a class="gros-bouton" href="#/">Revenir à l'accueil</a>`);

// ---------- Navigation ----------
function exigerConnexion() {
  if (session.connecte && session.type === 'beneficiaire') return true;
  aller('#/entrer');
  return false;
}
function aller(lien) {
  if (location.hash === lien) routeur(); else location.hash = lien;
}
async function routeur() {
  const nom = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'accueil';
  const ecran = ecrans[nom] || ecrans.introuvable;
  try { await ecran(); } catch (err) {
    if (err.statut === 401) { await rafraichirSession(); return aller(['conseiller', 'suivi', 'lien'].includes(nom) ? '#/conseiller' : '#/entrer'); }
    afficher(`<div class="alerte erreur">${echapper(err.message)}</div>`);
  }
}

