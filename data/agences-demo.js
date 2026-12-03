// Données d'EXEMPLE fictives, placées sur le bassin Valence – Romans-sur-Isère.
// Noms, contacts et adresses sont inventés : ce ne sont PAS de vraies agences.
// Remplacez-les par vos vraies agences (bouton « + Ajouter une agence » ou import JSON).
window.AGENCES_DEMO = [
  {
    id: "demo-1", demo: true,
    nom: "Agence Démo Logistique", enseigne: "Exemple",
    adresse: "Zone d'activités (exemple), Portes-lès-Valence",
    lat: 44.8760, lng: 4.8770, rayon: 20,
    secteurs: ["Logistique", "Transport"],
    metiers: "Préparateur de commandes, cariste, agent de quai",
    statut: "Partenaire actif", contact: "Référent fictif", tel: "", email: "",
    dernierContact: "", prerequis: "CACES R489 cat. 1, 3 ou 5 apprécié, chaussures de sécurité",
    notes: "Exemple : accepte les candidats en reconversion, missions en 2x8."
  },
  {
    id: "demo-2", demo: true,
    nom: "Agence Démo BTP", enseigne: "Exemple",
    adresse: "Centre-ville (exemple), Valence",
    lat: 44.9330, lng: 4.8920, rayon: 15,
    secteurs: ["BTP"],
    metiers: "Manœuvre, maçon, coffreur-bancheur",
    statut: "À contacter", contact: "", tel: "", email: "",
    dernierContact: "", prerequis: "Permis B souvent demandé",
    notes: ""
  },
  {
    id: "demo-3", demo: true,
    nom: "Agence Démo Industrie & Agroalimentaire", enseigne: "Exemple",
    adresse: "Centre-ville (exemple), Romans-sur-Isère",
    lat: 45.0430, lng: 5.0510, rayon: 15,
    secteurs: ["Industrie", "Agriculture / Agroalimentaire"],
    metiers: "Opérateur de production, agent de conditionnement, piqueur (cuir)",
    statut: "Contacté", contact: "", tel: "", email: "",
    dernierContact: "", prerequis: "Travail en équipe, horaires postés",
    notes: "Exemple : propose des sessions de recrutement collectives."
  },
  {
    id: "demo-4", demo: true,
    nom: "Agence Démo Tertiaire & Santé", enseigne: "Exemple",
    adresse: "Secteur gare (exemple), Bourg-lès-Valence",
    lat: 44.9480, lng: 4.8940, rayon: 10,
    secteurs: ["Tertiaire", "Santé / Médico-social"],
    metiers: "Assistant administratif, agent d'accueil, ASH",
    statut: "À contacter", contact: "", tel: "", email: "",
    dernierContact: "", prerequis: "Pack Office, vaccinations à jour (santé)",
    notes: ""
  }
];
