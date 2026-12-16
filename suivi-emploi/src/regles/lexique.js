// Lexique des offres d'emploi : mots-clés fréquents, rangés par catégorie, avec leurs variantes.
// Les variantes sont écrites sans accents, en minuscules ; elles sont cherchées en début de mot
// (« ponctu » trouve ponctuel, ponctuelle, ponctualité).
//
// Catégories :
//   exigence   : permis, habilitations, diplômes (souvent demandés de façon ferme)
//   technique  : savoir-faire du métier
//   savoir     : connaissances
//   qualite    : savoir-être
//   condition  : contrat, horaires, rythme (servent à vérifier les disponibilités)
//
// Pour enrichir l'outil : ajouter une ligne ici. Rien d'autre à modifier.

const L = (nom, categorie, variantes, conseil) => ({ nom, categorie, variantes, conseil });

const LEXIQUE = [
  // ---------- Exigences : permis, habilitations, diplômes ----------
  L('Permis B', 'exigence', ['permis b', 'permis de conduire', 'permis vl', 'permis voiture', 'titulaire du permis'], 'permis'),
  L('Véhicule personnel', 'exigence', ['vehicule personnel', 'vehicule exige', 'vehicule indispensable', 'vehicule souhaite', 'vehicule obligatoire', 'vehicule necessaire', 'etre vehicule', 'vehicule(e)'], 'vehicule'),
  L('Permis C (poids lourd)', 'exigence', ['permis c', 'permis poids lourd', 'permis pl'], 'permis'),
  L('FIMO / FCO (conducteur routier)', 'exigence', ['fimo', 'fco', 'carte de qualification conducteur', 'cqc'], 'fimo'),
  L('CACES', 'exigence', ['caces', 'r489', 'r 489', 'r485', 'r 485', 'r486'], 'caces'),
  L('Habilitation électrique', 'exigence', ['habilitation electrique', 'habilitation b0', 'habilitation h0'], 'habilitation'),
  L('SST (secourisme)', 'exigence', ['sst', 'sauveteur secouriste', 'premiers secours', 'psc1'], 'sst'),
  L('HACCP', 'exigence', ['haccp', 'hygiene alimentaire'], 'haccp'),
  L('CAP', 'exigence', ['cap ', 'cap/', 'cap,', 'certificat d aptitude'], 'diplome'),
  L('BEP', 'exigence', ['bep'], 'diplome'),
  L('Baccalauréat', 'exigence', ['bac ', 'bac,', 'bac pro', 'baccalaureat', 'niveau bac'], 'diplome'),
  L('Titre professionnel', 'exigence', ['titre professionnel', 'titre pro'], 'diplome'),
  L('Diplôme d’aide-soignant', 'exigence', ['deas', 'diplome d etat d aide soignant'], 'diplome'),
  L('BAFA', 'exigence', ['bafa'], 'diplome'),
  L('Carte professionnelle', 'exigence', ['carte professionnelle', 'carte pro'], 'habilitation'),

  // ---------- Savoir-faire (techniques) ----------
  L('Nettoyage des locaux', 'technique', ['nettoyage', 'nettoyer', 'entretien des locaux', 'entretien des surfaces', 'menage', 'proprete'], null),
  L('Bionettoyage', 'technique', ['bionettoyage', 'bio nettoyage', 'desinfection', 'desinfecter'], null),
  L('Autolaveuse / monobrosse', 'technique', ['autolaveuse', 'auto laveuse', 'monobrosse', 'mono brosse', 'machine de nettoyage', 'auto-laveuse'], 'materiel'),
  L('Lavage de vitres', 'technique', ['vitres', 'vitrerie', 'laveur de vitres'], null),
  L('Entretien des sanitaires', 'technique', ['sanitaires'], null),
  L('Tri des déchets', 'technique', ['tri des dechets', 'tri selectif', 'dechets'], null),
  L('Mise en place des chambres', 'technique', ['faire les lits', 'refaire les lits', 'recouche', 'chambres', 'linge'], null),
  L('Tenue de caisse', 'technique', ['caisse', 'encaissement', 'encaisser', 'tpe'], null),
  L('Mise en rayon', 'technique', ['mise en rayon', 'mettre en rayon', 'reassort', 'facing', 'balisage', 'etiquetage'], null),
  L('Conseil client', 'technique', ['conseiller les clients', 'conseil client', 'conseiller la clientele', 'vente conseil', 'conseiller'], null),
  L('Réception de marchandises', 'technique', ['reception des marchandises', 'reception de marchandises', 'receptionner', 'livraisons', 'controle des livraisons'], null),
  L('Inventaire', 'technique', ['inventaire'], null),
  L('Préparation de commandes', 'technique', ['preparation de commandes', 'preparer les commandes', 'picking', 'preparateur'], null),
  L('Utilisation d’un scanner / terminal', 'technique', ['scanner', 'scan', 'terminal', 'commande vocale', 'pda'], 'materiel'),
  L('Transpalette', 'technique', ['transpalette', 'gerbeur', 'chariot'], 'materiel'),
  L('Chargement / déchargement', 'technique', ['chargement', 'dechargement', 'charger', 'decharger', 'quai'], null),
  L('Emballage / conditionnement', 'technique', ['emballage', 'emballer', 'conditionnement', 'filmage', 'colis'], null),
  L('Port de charges', 'technique', ['port de charges', 'charges lourdes', 'manutention', 'manutentionner'], null),
  L('Cuisine / préparation des repas', 'technique', ['preparation des repas', 'preparer les repas', 'cuisine', 'cuisiner', 'mise en place', 'preparations froides', 'preparations chaudes'], null),
  L('Plonge', 'technique', ['plonge', 'vaisselle', 'lave vaisselle', 'batterie de cuisine'], null),
  L('Service en salle', 'technique', ['service en salle', 'service a table', 'serveur', 'serveuse', 'debarrasser', 'dresser les tables', 'dressage'], null),
  L('Aide à la toilette', 'technique', ['aide a la toilette', 'toilette', 'soins d hygiene', 'aide au lever', 'aide au coucher', 'habillage'], null),
  L('Aide aux repas', 'technique', ['aide aux repas', 'aide a la prise des repas', 'distribution des repas'], null),
  L('Accompagnement de personnes', 'technique', ['accompagnement', 'accompagner', 'personnes agees', 'personnes dependantes', 'personnes en situation de handicap', 'residents'], null),
  L('Garde d’enfants', 'technique', ['garde d enfants', 'enfants', 'periscolaire', 'creche'], null),
  L('Animation', 'technique', ['animation', 'animer', 'activites manuelles', 'activites ludiques'], null),
  L('Accueil physique et téléphonique', 'technique', ['accueil physique', 'accueil telephonique', 'standard', 'accueillir', 'accueil du public', 'accueil des clients', 'accueil'], null),
  L('Prise de rendez-vous', 'technique', ['prise de rendez vous', 'rendez vous', 'agenda', 'planning des rendez'], null),
  L('Saisie informatique', 'technique', ['saisie', 'saisir', 'bureautique', 'informatique', 'logiciel', 'outil informatique'], 'informatique'),
  L('Classement / archivage', 'technique', ['classement', 'archivage', 'classer'], null),
  L('Courrier', 'technique', ['courrier', 'affranchissement'], null),
  L('Word / Excel', 'technique', ['word', 'excel', 'pack office', 'suite office', 'tableur'], 'informatique'),
  L('Conduite de véhicule utilitaire', 'technique', ['vehicule utilitaire', 'vul', 'camionnette', 'tournee', 'tournees'], null),
  L('Livraison', 'technique', ['livraison', 'livrer', 'livreur'], null),
  L('Conduite de machine', 'technique', ['conduite de ligne', 'conduite de machine', 'machine', 'ligne de production', 'alimenter'], null),
  L('Contrôle qualité', 'technique', ['controle qualite', 'controle visuel', 'controler', 'non conformite', 'controle des produits'], null),
  L('Assemblage / montage', 'technique', ['assemblage', 'assembler', 'montage', 'monter'], null),
  L('Lecture de plans', 'technique', ['lecture de plans', 'lire un plan', 'plans'], null),
  L('Maçonnerie', 'technique', ['maconnerie', 'mortier', 'beton', 'parpaing'], null),
  L('Peinture', 'technique', ['peinture', 'peindre', 'enduit'], null),
  L('Petits travaux / maintenance', 'technique', ['petits travaux', 'petite maintenance', 'maintenance', 'bricolage', 'reparation'], null),
  L('Outils électroportatifs', 'technique', ['electroportatif', 'perceuse', 'meuleuse', 'visseuse'], 'materiel'),
  L('Entretien des espaces verts', 'technique', ['espaces verts', 'tonte', 'tondre', 'taille', 'debroussaill', 'desherbage', 'jardin'], null),
  L('Récolte', 'technique', ['recolte', 'cueillette', 'vendanges', 'recolter'], null),

  // ---------- Savoirs ----------
  L('Règles d’hygiène', 'savoir', ['regles d hygiene', 'normes d hygiene', 'hygiene', 'protocole d hygiene'], null),
  L('Règles de sécurité', 'savoir', ['regles de securite', 'consignes de securite', 'securite', 'epi', 'equipements de protection'], null),
  L('Produits d’entretien', 'savoir', ['produits d entretien', 'produits de nettoyage', 'dosage', 'produits chimiques'], null),
  L('Gestes et postures', 'savoir', ['gestes et postures', 'prap', 'ergonomie'], null),
  L('Chaîne du froid', 'savoir', ['chaine du froid', 'temperatures', 'tracabilite'], null),
  L('Connaissance des produits', 'savoir', ['connaissance des produits', 'connaissance produit', 'produits frais'], null),
  L('Langue anglaise', 'savoir', ['anglais'], null),
  L('Lecture / écriture du français', 'savoir', ['lire et ecrire', 'maitrise du francais', 'francais ecrit', 'francais oral', 'savoir lire'], null),
  L('Calcul / rendu de monnaie', 'savoir', ['rendu de monnaie', 'calcul', 'compter'], null),

  // ---------- Qualités (savoir-être) ----------
  L('Ponctualité', 'qualite', ['ponctu', 'assidu', 'respect des horaires'], null),
  L('Rigueur', 'qualite', ['rigueur', 'rigoureu', 'minutie', 'minutieu', 'soigneu', 'sens du detail', 'precision'], null),
  L('Autonomie', 'qualite', ['autonom', 'seul sur', 'seule sur', 'en totale independance'], null),
  L('Travail en équipe', 'qualite', ['travail en equipe', 'esprit d equipe', 'en equipe', 'collegues', 'binome'], null),
  L('Organisation', 'qualite', ['organise', 'organisation', 'organisee', 'sens de l organisation', 'gestion du temps', 'gerer son temps', 'methodique', 'methode'], null),
  L('Dynamisme', 'qualite', ['dynami', 'energique', 'motive', 'motivation', 'envie d apprendre', 'enthousias'], null),
  L('Discrétion', 'qualite', ['discret', 'discretion', 'confidentialite'], null),
  L('Sens du service', 'qualite', ['sens du service', 'service client', 'relation client', 'satisfaction client', 'orientation client'], null),
  L('Amabilité / sourire', 'qualite', ['souriant', 'sourire', 'aimable', 'amabilite', 'courtois', 'politesse', 'bonne presentation', 'presentation soignee', 'agreable'], null),
  L('Écoute / bienveillance', 'qualite', ['ecoute', 'bienveillan', 'empathi', 'patien', 'douceur'], null),
  L('Polyvalence', 'qualite', ['polyvalen', 'adaptab', 's adapter', 'flexib'], null),
  L('Résistance physique', 'qualite', ['resistance physique', 'bonne condition physique', 'condition physique', 'station debout', 'physique', 'endurance'], null),
  L('Calme / gestion du stress', 'qualite', ['gestion du stress', 'sang froid', 'calme', 'resistance au stress', 'sous pression', 'rush'], null),
  L('Fiabilité / sérieux', 'qualite', ['fiab', 'serieu', 'consciencieu', 'sens des responsabilites', 'implication', 'implique', 'investi'], null),
  L('Communication', 'qualite', ['communication', 'communiquer', 'aisance relationnelle', 'relationnel', 'contact client', 'contact avec'], null),
  L('Honnêteté', 'qualite', ['honnete', 'honnetete', 'integrite', 'confiance'], null),
  L('Curiosité', 'qualite', ['curieu', 'curiosite'], null),

  // ---------- Conditions (contrat, horaires) ----------
  L('CDI', 'condition', ['cdi', 'duree indeterminee'], null),
  L('CDD', 'condition', ['cdd', 'duree determinee'], null),
  L('Intérim / mission', 'condition', ['interim', 'mission d', 'missions courtes', 'travail temporaire'], 'dispo:Missions courtes (intérim)'),
  L('Temps plein', 'condition', ['temps plein', 'temps complet', '35h', '35 h', '35 heures', '39h'], 'dispo:Temps plein'),
  L('Temps partiel', 'condition', ['temps partiel', 'mi temps', 'heures par semaine', 'h/semaine', 'h par semaine'], 'dispo:Temps partiel'),
  L('Travail le matin / tôt', 'condition', ['matin', 'des 5h', 'des 6h', '5h ', '6h ', 'tot le matin', 'horaires du matin'], 'dispo:Le matin'),
  L('Travail le soir', 'condition', ['soir', 'en soiree', 'horaires decales', 'apres 18h', 'apres 19h', 'jusqu a 21h', 'jusqu a 22h'], 'dispo:Le soir'),
  L('Travail de nuit', 'condition', ['nuit', 'de nuit', 'poste de nuit'], 'dispo:La nuit'),
  L('Travail le week-end', 'condition', ['week end', 'weekend', 'samedi', 'dimanche', 'jours feries'], 'dispo:Le week-end'),
  L('Horaires coupés', 'condition', ['horaires coupes', 'coupure', 'en coupure'], null),
  L('Travail en équipes (2x8, 3x8)', 'condition', ['2x8', '3x8', '2 x 8', '3 x 8', 'travail poste'], null),
  L('Poste à pourvoir rapidement', 'condition', ['des que possible', 'immediatement', 'poste a pourvoir rapidement', 'urgent', 'asap'], 'dispo:Tout de suite'),
  L('Débutant accepté', 'condition', ['debutant accepte', 'debutants acceptes', 'debutant(e) accepte', 'sans experience', 'aucune experience', 'premiere experience', 'formation assuree', 'formation en interne'], null),
];

module.exports = { LEXIQUE };
