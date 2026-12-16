// Moteur « règles » : fonctionne sans IA, de façon prévisible et explicable.
const metiers = require('../regles/metiers');
const transversales = require('../regles/transversales');
const offre = require('../regles/offre');
const documents = require('../regles/documents');
const plan = require('../regles/plan');

module.exports = {
  suggestionsCompetences: (metier) => metiers.suggestionsCompetences(metier),
  genererCv: (profil, comp, offreVisee, coord) => documents.genererCv(profil, comp, offreVisee, coord),
  genererLettre: (profil, comp, offreVisee, coord) => documents.genererLettre(profil, comp, offreVisee, coord),
  proposerPlan: (situation) => plan.proposer(situation),
  analyserOffre: (entree, profil, comp) => offre.analyser(entree, profil, comp),
  competencesTransversales: (profil, comp) => transversales.deduire(transversales.textesDepuis(profil, comp)),
};
