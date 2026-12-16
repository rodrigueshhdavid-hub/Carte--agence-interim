// Moteur « règles » : fonctionne sans IA, de façon prévisible et explicable.
const metiers = require('../regles/metiers');
const transversales = require('../regles/transversales');
const offre = require('../regles/offre');

module.exports = {
  suggestionsCompetences: (metier) => metiers.suggestionsCompetences(metier),
  analyserOffre: (entree, profil, comp) => offre.analyser(entree, profil, comp),
  competencesTransversales: (profil, comp) => transversales.deduire(transversales.textesDepuis(profil, comp)),
};
