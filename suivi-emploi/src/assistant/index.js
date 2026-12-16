// POINT DE BRANCHEMENT POUR UNE AIDE PAR IA (plus tard).
//
// Toute l'application passe par ces fonctions. Aujourd'hui, elles utilisent uniquement
// des règles et des modèles de texte (dossier src/regles), sans aucun service payant.
//
// Pour ajouter une IA plus tard : créer src/assistant/ia.js qui expose les mêmes fonctions,
// puis définir la variable ASSISTANT=ia. Si l'IA échoue, on revient automatiquement aux règles.
// Règle absolue à garder : ne jamais inventer d'expérience, de diplôme ni de compétence.
const regles = require('./regles');

let moteur = regles;
if (process.env.ASSISTANT === 'ia') {
  try { moteur = require('./ia'); } catch { console.warn('Aide IA introuvable : utilisation des règles.'); }
}

function avecRepli(nom) {
  return async (...args) => {
    try { return await moteur[nom](...args); } catch (e) {
      if (moteur === regles) throw e;
      console.warn(`Aide IA en échec (${nom}) : utilisation des règles.`);
      return regles[nom](...args);
    }
  };
}

module.exports = {
  nom: () => (moteur === regles ? 'regles' : 'ia'),
  suggestionsCompetences: avecRepli('suggestionsCompetences'),
  competencesTransversales: avecRepli('competencesTransversales'),
  analyserOffre: avecRepli('analyserOffre'),
  genererCv: avecRepli('genererCv'),
  genererLettre: avecRepli('genererLettre'),
  proposerPlan: avecRepli('proposerPlan'),
};
