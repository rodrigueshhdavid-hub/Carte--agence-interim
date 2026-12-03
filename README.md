# Carte--agence-interim
Cartographie interactive des agences d'intérim et de leurs secteurs de recrutement — bassin Valence – Romans-sur-Isère (Drôme).

Outil conçu pour un·e CIP (Conseiller·ère en Insertion Professionnelle) : repérer les agences
d'un territoire, savoir quels secteurs et métiers elles recrutent, et suivre le partenariat.

## Fonctionnalités
- Carte OpenStreetMap (Leaflet 1.9.4, inclus dans `vendor/`) avec une épingle colorée par secteur principal.
- Centrée sur Valence – Romans-sur-Isère, bouton ⌂ pour recentrer sur le territoire.
- Zone d'intervention de chaque agence (cercle en km).
- Fiche agence : enseigne, adresse, secteurs, métiers fréquents, prérequis (permis, CACES…),
  contact référent, statut du partenariat, date du dernier échange, notes CIP.
- Recherche plein texte + filtres par secteur et par statut.
- Localisation d'une adresse (Nominatim / OpenStreetMap) ou placement par clic sur la carte.
- Sauvegarde automatique dans le navigateur (localStorage).
- Export JSON (sauvegarde / partage), export CSV (ouvrable dans Excel), import JSON.

## Utilisation
Ouvrez `index.html` dans un navigateur, ou publiez le dépôt avec GitHub Pages
(Settings → Pages → Deploy from a branch).

Au premier lancement, la carte charge **26 agences d'intérim de Valence, Bourg-lès-Valence et Romans-sur-Isère**
(`data/agences-valence-romans.js`, relevé du 03/12/2026 dans des annuaires publics et sur les sites des enseignes)
et les localise automatiquement via la Géoplateforme IGN (Base Adresse Nationale).
Les adresses sont **à vérifier** et les secteurs sont à compléter après échange avec chaque agence.
Des exemples fictifs restent disponibles via Données → Charger les exemples fictifs.

> Les données sont stockées dans le navigateur utilisé. Pensez à **exporter en JSON** régulièrement
> pour les sauvegarder ou les transmettre à un·e collègue.

## Sources utiles pour alimenter la carte
- Prism'emploi, l'organisation professionnelle des agences d'emploi : https://www.prismemploi.eu
- France Travail, les offres d'emploi en intérim par territoire : https://candidat.francetravail.fr/offres/emploi
- API de géocodage de la Géoplateforme IGN : https://geoservices.ign.fr/documentation/services/services-geoplateforme/geocodage
- Politique d'usage de Nominatim (géocodage) : https://operations.osmfoundation.org/policies/nominatim/
- Leaflet : https://leafletjs.com · Données cartographiques © contributeurs OpenStreetMap
