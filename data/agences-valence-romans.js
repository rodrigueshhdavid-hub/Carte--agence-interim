// Agences d'intérim relevées le 03/12/2026 dans des annuaires publics et sur les sites des enseignes.
// Adresses À VÉRIFIER (certaines fiches d'annuaire sont anciennes). Secteurs non renseignés :
// à compléter après échange avec chaque agence. Coordonnées GPS : bouton « Localiser les agences non localisées ».
(() => {
  const A = (id, nom, enseigne, adresse, source, extra = {}) => ({
    id, nom, enseigne, adresse, lat: "", lng: "", rayon: 0, secteurs: [], metiers: "",
    statut: "À contacter", contact: "", tel: "", email: "", dernierContact: "", prerequis: "",
    notes: "Adresse à vérifier. Source : " + source, ...extra
  });
  window.AGENCES_TERRITOIRE = [
    // ---------- Valence / Bourg-lès-Valence ----------
    A("vr-val-adecco", "Adecco Valence", "Adecco", "Chemin du Champ du Pont, 26000 Valence", "valence-info.fr, Mappy"),
    A("vr-val-randstad", "Randstad Valence", "Randstad", "497 avenue Victor Hugo, 26000 Valence", "valence-info.fr"),
    A("vr-val-manpower", "Manpower Valence", "Manpower", "71 avenue Sadi Carnot, 26000 Valence", "valence-info.fr"),
    A("vr-val-synergie", "Synergie Valence", "Synergie", "42 avenue Sadi Carnot, 26000 Valence", "valence-info.fr, 118000.fr (une autre fiche indique le 71 av. Sadi Carnot)"),
    A("vr-val-temporis", "Temporis Valence", "Temporis", "33 avenue de Verdun, 26000 Valence", "temporis-franchise.fr (horaires 8h-12h / 14h-18h)"),
    A("vr-val-adequat", "Adéquat Intérim & Recrutement Valence", "Adéquat", "105 avenue Sadi Carnot, 26000 Valence", "lejobadequat.com"),
    A("vr-val-morgan", "Morgan Intérim Valence", "Morgan Intérim", "20 boulevard Vauban, 26000 Valence", "alternativi.fr"),
    A("vr-val-lip", "LIP Intérim & Recrutement Valence", "LIP", "113 avenue de Marseille, 26000 Valence", "PagesJaunes, Mappy"),
    A("vr-val-proman", "Proman Valence", "Proman", "23 avenue de Verdun, 26000 Valence", "PagesJaunes"),
    A("vr-val-abalone", "Abalone Agence d'Emplois Valence", "Abalone", "34 avenue Sadi Carnot, 26000 Valence", "PagesJaunes"),
    A("vr-val-interaction", "Interaction Valence", "Interaction", "Avenue de Chabeuil, 26000 Valence", "PagesJaunes (numéro de rue non relevé)"),
    A("vr-val-work2000", "Work 2000 Intérim Valence", "Work 2000", "71 avenue Sadi Carnot, 26000 Valence", "Mappy (même adresse que Manpower : à confirmer)"),
    A("vr-val-menway", "Menway Emploi Valence", "Menway", "370 avenue de Chabeuil, 26000 Valence", "Mappy"),
    A("vr-val-interimdistrib", "Interim Distribution Valence", "Interim Distribution", "23 rue Paul Henri Spaak, 26000 Valence", "PagesJaunes (118000.fr indique 3 rue Gioacchino Rossini)"),
    A("vr-blv-ras", "R.A.S Intérim Bourg-lès-Valence", "R.A.S Intérim", "85 allée Merle, 26500 Bourg-lès-Valence", "Mappy"),
    // ---------- Romans-sur-Isère ----------
    A("vr-rom-manpower", "Manpower Romans-sur-Isère", "Manpower", "29 bis boulevard de la Libération, 26100 Romans-sur-Isère", "manpower.fr", { tel: "04 75 70 87 10" }),
    A("vr-rom-startpeople", "Start People Romans-sur-Isère", "Start People", "41 avenue des Allobroges, 26100 Romans-sur-Isère", "startpeople.fr (1er étage)", { tel: "04 75 71 13 80" }),
    A("vr-rom-sup", "SUP Interim Romans-sur-Isère", "SUP Interim", "47 avenue des Allobroges, 26100 Romans-sur-Isère", "agences.supinterim.fr"),
    A("vr-rom-adequat", "Adéquat Intérim & Recrutement Romans", "Adéquat", "2 avenue Duchesne, 26100 Romans-sur-Isère", "lejobadequat.com"),
    A("vr-rom-menway", "Menway Emploi Romans-sur-Isère", "Menway", "1 avenue Duchesne, 26100 Romans-sur-Isère", "Mappy, PagesJaunes"),
    A("vr-rom-jubil", "Jubil Intérim Romans-sur-Isère", "Jubil Intérim", "32 cours Pierre Didier, 26100 Romans-sur-Isère", "PagesJaunes"),
    A("vr-rom-initial", "Initial Romans-sur-Isère", "Initial", "17 cours Pierre Didier, 26100 Romans-sur-Isère", "PagesJaunes"),
    A("vr-rom-crit", "CRIT Romans-sur-Isère", "CRIT", "56 avenue Gambetta, 26100 Romans-sur-Isère", "PagesJaunes", { tel: "04 75 70 00 33" }),
    A("vr-rom-adecco", "Adecco Romans-sur-Isère", "Adecco", "14 avenue Jean Moulin, 26100 Romans-sur-Isère", "Mappy"),
    A("vr-rom-randstad", "Randstad Romans-sur-Isère", "Randstad", "41 avenue des Allobroges, 26100 Romans-sur-Isère", "Mappy (même adresse que Start People : à confirmer)"),
    A("vr-rom-archer", "Archer Intérim Romans-sur-Isère", "Archer", "2 rue Camille Desmoulins, 26100 Romans-sur-Isère", "Mappy")
  ];
})();
