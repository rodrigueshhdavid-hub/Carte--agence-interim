// Familles de métiers : exemples de compétences à cocher, métiers proches et formations courtes.
// Ce sont des exemples pour aider la personne : elle coche seulement ce qui est vrai pour elle.
const COMMUN = {
  savoirs: ['Règles d’hygiène et de sécurité', 'Lecture de consignes écrites', 'Utilisation d’un téléphone et d’internet', 'Calcul simple'],
  savoirFaire: ['Suivre une consigne', 'Ranger et organiser son poste', 'Rendre compte à son responsable'],
};

const SAVOIR_ETRE = ['Ponctuel', 'Patient', 'Autonome', 'Rigoureux', 'Souriant', 'À l’écoute', 'Organisé',
  'Dynamique', 'Discret', 'Fiable', 'Curieux', 'Calme sous pression', 'Polyvalent', 'Poli et courtois', 'Motivé', 'Persévérant'];

const FAMILLES = [
  {
    id: 'proprete', nom: 'Propreté et entretien',
    mots: ['agent d entretien', 'agent de proprete', 'entretien', 'menage', 'nettoyage', 'proprete', 'femme de chambre', 'valet de chambre', 'plonge', 'agent de service'],
    savoirs: ['Produits d’entretien et dosages', 'Protocoles de nettoyage', 'Tri des déchets', 'Règles d’hygiène'],
    savoirFaire: ['Nettoyer des sols et surfaces', 'Utiliser une autolaveuse ou monobrosse', 'Faire les lits et la mise en place d’une chambre', 'Désinfecter des sanitaires', 'Respecter un planning de passage'],
    proches: ['Agent de service hospitalier (ASH)', 'Employé d’étage en hôtellerie', 'Agent de restauration collective', 'Laveur de vitres'],
    formations: ['Titre professionnel Agent de propreté et d’hygiène (APH)', 'Formation courte « Techniques de bionettoyage »', 'Habilitation monobrosse / autolaveuse'],
  },
  {
    id: 'vente', nom: 'Vente et commerce',
    mots: ['vendeur', 'vendeuse', 'vente', 'caissier', 'caissiere', 'hote de caisse', 'employe de commerce', 'employe libre service', 'mise en rayon', 'commerce', 'magasin', 'conseiller de vente'],
    savoirs: ['Produits vendus en magasin', 'Règles d’encaissement', 'Gestion des stocks de base'],
    savoirFaire: ['Tenir une caisse', 'Mettre en rayon', 'Conseiller un client', 'Faire un inventaire', 'Étiqueter les prix', 'Réceptionner une livraison'],
    proches: ['Employé libre-service', 'Hôte de caisse', 'Vendeur en boulangerie', 'Préparateur de commandes en drive'],
    formations: ['Titre professionnel Employé commercial (ECM)', 'Titre professionnel Vendeur conseil en magasin', 'Formation courte « Accueil et vente »'],
  },
  {
    id: 'restauration', nom: 'Restauration et cuisine',
    mots: ['cuisinier', 'cuisine', 'commis', 'serveur', 'serveuse', 'restauration', 'restaurant', 'plongeur', 'employe polyvalent', 'barman', 'cantine', 'snack'],
    savoirs: ['Normes d’hygiène alimentaire (HACCP)', 'Chaîne du froid', 'Allergènes'],
    savoirFaire: ['Préparer des plats simples', 'Faire la plonge', 'Dresser une salle', 'Servir à table', 'Préparer des entrées et desserts', 'Nettoyer la cuisine'],
    proches: ['Agent de restauration collective', 'Employé polyvalent de restauration rapide', 'Commis de cuisine', 'Plongeur'],
    formations: ['Formation HACCP (hygiène alimentaire, 14 h)', 'Titre professionnel Agent de restauration', 'CAP Cuisine (en formation adulte)'],
  },
  {
    id: 'logistique', nom: 'Logistique et magasinage',
    mots: ['preparateur de commandes', 'preparateur', 'cariste', 'magasinier', 'manutentionnaire', 'logistique', 'entrepot', 'manutention', 'agent logistique', 'emballage', 'conditionnement'],
    savoirs: ['Gestes et postures', 'Règles de sécurité en entrepôt', 'Lecture d’un bon de commande'],
    savoirFaire: ['Préparer des commandes', 'Utiliser un scanner', 'Conduire un transpalette', 'Charger et décharger', 'Emballer et étiqueter', 'Contrôler une livraison'],
    proches: ['Agent de quai', 'Cariste', 'Magasinier', 'Opérateur de conditionnement'],
    formations: ['CACES R489 (chariots élévateurs)', 'CACES R485 (gerbeurs)', 'Titre professionnel Préparateur de commandes en entrepôt', 'Formation « Gestes et postures »'],
  },
  {
    id: 'btp', nom: 'Bâtiment et travaux',
    mots: ['macon', 'manoeuvre', 'ouvrier', 'btp', 'batiment', 'chantier', 'peintre', 'carreleur', 'plaquiste', 'electricien', 'plombier', 'couvreur'],
    savoirs: ['Lecture d’un plan simple', 'Règles de sécurité sur chantier', 'Matériaux de construction'],
    savoirFaire: ['Préparer un mortier ou un béton', 'Monter un échafaudage', 'Utiliser des outils électroportatifs', 'Poser des matériaux', 'Nettoyer et sécuriser un chantier'],
    proches: ['Manœuvre BTP', 'Aide-maçon', 'Peintre en bâtiment', 'Agent d’entretien du bâtiment'],
    formations: ['Formation sécurité chantier', 'Titre professionnel Maçon', 'Titre professionnel Agent d’entretien du bâtiment', 'Habilitation électrique (selon poste)'],
  },
  {
    id: 'aide_personne', nom: 'Aide à la personne et soin',
    mots: ['aide a domicile', 'auxiliaire de vie', 'aide soignant', 'aide soignante', 'ash', 'agent de service hospitalier', 'garde d enfants', 'assistante maternelle', 'aide menagere', 'accompagnant', 'animateur', 'animatrice', 'ehpad'],
    savoirs: ['Besoins des personnes âgées ou fragiles', 'Règles d’hygiène et d’ergonomie', 'Gestes de premiers secours'],
    savoirFaire: ['Aider à la toilette et à l’habillage', 'Préparer un repas', 'Entretenir un logement', 'Accompagner aux courses ou rendez-vous', 'Garder des enfants'],
    proches: ['Agent de service hospitalier (ASH)', 'Aide à domicile', 'Animateur périscolaire', 'Agent d’accompagnement en EHPAD'],
    formations: ['Titre professionnel Assistant de vie aux familles (ADVF)', 'Sauveteur secouriste du travail (SST)', 'BAFA (animation)', 'Formation « Prévention des risques liés à l’activité physique »'],
  },
  {
    id: 'accueil', nom: 'Accueil et secrétariat',
    mots: ['accueil', 'hote d accueil', 'hotesse', 'secretaire', 'standardiste', 'assistant administratif', 'agent administratif', 'receptionniste', 'agent d accueil'],
    savoirs: ['Outils de bureautique (Word, Excel)', 'Règles de politesse au téléphone', 'Classement de documents'],
    savoirFaire: ['Accueillir et orienter du public', 'Répondre au téléphone', 'Prendre des rendez-vous', 'Saisir des informations sur ordinateur', 'Trier le courrier'],
    proches: ['Agent d’accueil', 'Standardiste', 'Employé administratif', 'Réceptionniste en hôtellerie'],
    formations: ['Titre professionnel Employé administratif et d’accueil', 'Certification bureautique (PIX ou TOSA)', 'Formation courte « Accueil physique et téléphonique »'],
  },
  {
    id: 'transport', nom: 'Transport et livraison',
    mots: ['chauffeur', 'livreur', 'conducteur', 'livraison', 'coursier', 'transport', 'poids lourd', 'chauffeur livreur', 'vtc'],
    savoirs: ['Code de la route', 'Lecture d’une carte ou d’un GPS', 'Règles de chargement'],
    savoirFaire: ['Conduire un véhicule utilitaire', 'Organiser une tournée', 'Charger et décharger', 'Remettre un colis contre signature'],
    proches: ['Chauffeur-livreur VL', 'Coursier', 'Agent de quai', 'Conducteur de transport en commun (avec formation)'],
    formations: ['Permis B (si absent)', 'FIMO marchandises (poids lourd)', 'Titre professionnel Conducteur livreur sur véhicule utilitaire léger'],
  },
  {
    id: 'industrie', nom: 'Industrie et production',
    mots: ['operateur', 'agent de production', 'ouvrier de production', 'production', 'usine', 'conducteur de ligne', 'monteur', 'soudeur', 'agent de fabrication', 'controle qualite'],
    savoirs: ['Règles de sécurité en atelier', 'Notions de qualité', 'Lecture d’une fiche de poste'],
    savoirFaire: ['Alimenter une machine', 'Contrôler des pièces', 'Assembler des éléments', 'Respecter une cadence', 'Nettoyer son poste'],
    proches: ['Opérateur de production', 'Agent de conditionnement', 'Contrôleur qualité', 'Préparateur de commandes'],
    formations: ['Certificat de qualification professionnelle (CQP) Opérateur', 'Titre professionnel Agent de fabrication industrielle', 'Formation sécurité en atelier'],
  },
  {
    id: 'espaces_verts', nom: 'Espaces verts et agriculture',
    mots: ['jardinier', 'espaces verts', 'paysagiste', 'agricole', 'maraichage', 'viticulture', 'vendanges', 'horticulture', 'ouvrier agricole', 'cueillette'],
    savoirs: ['Végétaux et saisons', 'Sécurité avec les outils', 'Produits et règles environnementales'],
    savoirFaire: ['Tondre et tailler', 'Planter', 'Utiliser une débroussailleuse', 'Récolter', 'Entretenir le matériel'],
    proches: ['Ouvrier paysagiste', 'Agent d’entretien des espaces verts', 'Ouvrier agricole', 'Saisonnier en maraîchage'],
    formations: ['CAPA Jardinier paysagiste (adultes)', 'Certiphyto (selon poste)', 'Formation courte « Entretien des espaces verts »'],
  },
];

const { sansAccents } = require('../geo');

// Trouve la ou les familles qui correspondent au métier écrit par la personne.
function famillesPourMetier(metier) {
  const m = ' ' + sansAccents(metier) + ' ';
  return FAMILLES.filter((f) => f.mots.some((mot) => m.includes(mot)));
}

function suggestionsCompetences(metier) {
  const fams = famillesPourMetier(metier);
  const unique = (arr) => [...new Set(arr)];
  return {
    familles: fams.map((f) => f.nom),
    savoirs: unique([...fams.flatMap((f) => f.savoirs), ...COMMUN.savoirs]),
    savoirFaire: unique([...fams.flatMap((f) => f.savoirFaire), ...COMMUN.savoirFaire]),
    savoirEtre: SAVOIR_ETRE,
  };
}

module.exports = { FAMILLES, SAVOIR_ETRE, famillesPourMetier, suggestionsCompetences };
