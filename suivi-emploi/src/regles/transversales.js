// Déduit des compétences transversales à partir de ce que la personne a écrit.
// Chaque proposition indique la raison (le mot repéré) : la personne accepte, modifie ou refuse.
const { sansAccents } = require('../geo');

const REGLES = [
  { nom: 'Accueil du public', indices: ['accueil', 'client', 'public', 'caisse', 'vente', 'patient', 'usager', 'reception', 'serveur', 'serveuse', 'orienter'] },
  { nom: 'Travail en équipe', indices: ['equipe', 'collegue', 'binome', 'brigade', 'ensemble'] },
  { nom: 'Organisation de son travail', indices: ['organis', 'planning', 'tournee', 'priorite', 'organise'] },
  { nom: 'Respect des règles d’hygiène et de sécurité', indices: ['hygiene', 'securite', 'haccp', 'desinfect', 'epi', 'proprete', 'caces', 'sst'] },
  { nom: 'Communication orale', indices: ['telephone', 'conseiller', 'renseigner', 'expliquer', 'animer', 'conseil'] },
  { nom: 'Gestion des priorités et des imprévus', indices: ['urgence', 'imprevu', 'rush', 'cadence', 'calme sous pression'] },
  { nom: 'Rigueur et respect des procédures', indices: ['rigoureux', 'procedure', 'protocole', 'controle', 'qualite', 'consigne', 'inventaire'] },
  { nom: 'Utilisation d’outils numériques', indices: ['ordinateur', 'informatique', 'logiciel', 'excel', 'word', 'scanner', 'tablette', 'saisie', 'internet'] },
  { nom: 'Manipulation d’argent', indices: ['caisse', 'encaissement', 'monnaie', 'paiement', 'encaisser'] },
  { nom: 'Port de charges et gestes adaptés', indices: ['manutention', 'charger', 'decharger', 'port de charge', 'gestes et postures', 'transpalette', 'colis'] },
  { nom: 'Autonomie', indices: ['autonome', 'seul', 'seule', 'domicile', 'livraison', 'tournee'] },
  { nom: 'Relation d’aide et bienveillance', indices: ['aide a', 'personne agee', 'enfant', 'accompagn', 'patient', 'ecoute', 'bienveillan'] },
  { nom: 'Ponctualité et assiduité', indices: ['ponctuel', 'assidu', 'horaires', 'fiable'] },
];

// textes : [{ source: 'Expérience « Caissière »', texte: '...' }, ...]
function deduire(textes) {
  const resultat = [];
  for (const regle of REGLES) {
    for (const t of textes) {
      const contenu = ' ' + sansAccents(t.texte) + ' ';
      const trouve = regle.indices.find((i) => contenu.includes(i));
      if (trouve) { resultat.push({ nom: regle.nom, raison: `Repéré dans ${t.source}` }); break; }
    }
  }
  return resultat;
}

// Rassemble les textes utiles du profil et des compétences.
function textesDepuis(profil, comp) {
  const t = [];
  for (const e of (profil.experiences || [])) {
    t.push({ source: `votre expérience « ${e.poste || 'sans titre'} »`, texte: [e.poste, e.missions].join(' ') });
  }
  for (const f of (profil.formations || [])) t.push({ source: `votre formation « ${f.intitule || ''} »`, texte: f.intitule || '' });
  if (comp.savoirFaire?.length) t.push({ source: 'vos savoir-faire', texte: comp.savoirFaire.join(' ; ') });
  if (comp.savoirs?.length) t.push({ source: 'vos savoirs', texte: comp.savoirs.join(' ; ') });
  if (comp.savoirEtre?.length) t.push({ source: 'votre savoir-être', texte: comp.savoirEtre.join(' ; ') });
  return t;
}

module.exports = { deduire, textesDepuis, REGLES };
