// Moteur « règles » : fonctionne sans IA, de façon prévisible et explicable.
const metiers = require('../regles/metiers');
const transversales = require('../regles/transversales');

module.exports = {
  suggestionsCompetences: (metier) => metiers.suggestionsCompetences(metier),
  competencesTransversales: (profil, comp) => transversales.deduire(transversales.textesDepuis(profil, comp)),
};
