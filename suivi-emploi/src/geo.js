// Recherche de communes et estimation de distance, sans aucun service externe.
const LISTE = require('./donnees/communes.json'); // [nom, cp, lat, lon, dep]

const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[''`]/g, ' ').replace(/[-\s]+/g, ' ').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').trim();

const INDEX = LISTE.map((c) => ({ nom: c[0], cp: c[1], lat: c[2], lon: c[3], dep: c[4], cle: sansAccents(c[0]) }));

const libelle = (c) => (c.cp ? `${c.nom} (${c.cp})` : c.nom);

// Recherche par nom ou par code postal : « lyon », « 69003 », « villeurbanne 69100 ».
// « pres » (facultatif) : point de référence (domicile) pour classer d'abord les communes proches.
function chercher(q, max = 8, pres = null) {
  const brut = String(q || '').trim();
  const cp = (brut.match(/\b\d{5}\b/) || [])[0];
  const debutCp = (brut.match(/^\d{2,5}$/) || [])[0];
  const texte = sansAccents(brut.replace(/\(?\d{2,5}\)?/g, ''));
  if (!texte && !debutCp && !cp) return [];
  const res = [];
  for (const c of INDEX) {
    if (cp && c.cp !== cp) continue;
    if (!cp && debutCp && !c.cp.startsWith(debutCp)) continue;
    if (texte && !c.cle.startsWith(texte) && !c.cle.includes(' ' + texte)) continue;
    res.push(c);
  }
  // Priorité : nom exact, puis début de nom, puis ville entière (Paris/Lyon/Marseille).
  const loin = (c) => (pres && pres.lat != null ? volOiseau(pres, c) : 0);
  res.sort((a, b) => (b.cle === texte) - (a.cle === texte) || (b.cle.startsWith(texte)) - (a.cle.startsWith(texte))
    || (pres ? loin(a) - loin(b) : 0)
    || (a.cp === '') - (b.cp === '') || a.cle.length - b.cle.length || a.cp.localeCompare(b.cp));
  return res.slice(0, max).map((c) => ({ libelle: libelle(c), nom: c.nom, cp: c.cp, lat: c.lat, lon: c.lon }));
}

// Trouve la meilleure commune pour un texte libre (ou null).
function trouver(texte) {
  const r = chercher(texte, 1);
  return r[0] || null;
}

// Distance à vol d'oiseau (formule de haversine), en km.
function volOiseau(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Estimation par la route : vol d'oiseau × 1,3 (coefficient moyen couramment utilisé).
const COEF_ROUTE = 1.3;
function estimerDistance(depart, arrivee) {
  const a = typeof depart === 'string' ? trouver(depart) : depart;
  const b = typeof arrivee === 'string' ? trouver(arrivee) : arrivee;
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const vol = volOiseau(a, b);
  return { km: Math.round(vol * COEF_ROUTE), volOiseauKm: Math.round(vol), depart: a.libelle || a.nom, arrivee: b.libelle || b.nom, estimation: true };
}

module.exports = { chercher, trouver, estimerDistance, volOiseau, sansAccents };
