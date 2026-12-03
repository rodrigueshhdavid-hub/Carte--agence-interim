// Données d'EXEMPLE fictives : noms, contacts et adresses inventés pour la démonstration.
// Remplacez-les par vos vraies agences (bouton « + Ajouter une agence » ou import JSON).
window.AGENCES_DEMO = [
  {
    id: "demo-1", demo: true,
    nom: "Agence Démo Logistique", enseigne: "Exemple",
    adresse: "Zone d'activités (exemple), Saint-Priest",
    lat: 45.6960, lng: 4.9440, rayon: 20,
    secteurs: ["Logistique", "Transport"],
    metiers: "Préparateur de commandes, cariste, agent de quai",
    statut: "Partenaire actif", contact: "Référent fictif", tel: "", email: "",
    dernierContact: "", prerequis: "CACES R489 cat. 1, 3 ou 5 apprécié, chaussures de sécurité",
    notes: "Exemple : accepte les candidats en reconversion, missions en 2x8."
  },
  {
    id: "demo-2", demo: true,
    nom: "Agence Démo BTP", enseigne: "Exemple",
    adresse: "Centre-ville (exemple), Villeurbanne",
    lat: 45.7660, lng: 4.8800, rayon: 15,
    secteurs: ["BTP"],
    metiers: "Manœuvre, maçon, coffreur-bancheur",
    statut: "À contacter", contact: "", tel: "", email: "",
    dernierContact: "", prerequis: "Permis B souvent demandé",
    notes: ""
  },
  {
    id: "demo-3", demo: true,
    nom: "Agence Démo Tertiaire & Santé", enseigne: "Exemple",
    adresse: "Quartier gare (exemple), Lyon",
    lat: 45.7600, lng: 4.8590, rayon: 10,
    secteurs: ["Tertiaire", "Santé / Médico-social"],
    metiers: "Assistant administratif, agent d'accueil, ASH",
    statut: "Contacté", contact: "", tel: "", email: "",
    dernierContact: "", prerequis: "Pack Office, vaccinations à jour (santé)",
    notes: "Exemple : propose des sessions de recrutement collectives."
  }
];
