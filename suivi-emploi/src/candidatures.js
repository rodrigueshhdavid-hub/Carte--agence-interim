// Règles communes aux candidatures (utilisées par le bénéficiaire et par la vue conseiller).
const db = require('./db');
const geo = require('./geo');

const STATUTS = {
  a_faire: 'À faire', envoyee: 'Envoyée', relance: 'Relance à faire', entretien: 'Entretien',
  reponse: 'Réponse reçue', refus: 'Refus', acceptee: 'Acceptée',
};
const MOYENS = ['Mail', 'En main propre', 'Site internet', 'Téléphone', 'Courrier', 'Autre'];
// Statuts pour lesquels une relance a du sens.
const EN_ATTENTE = ['envoyee', 'relance'];
const DELAI_RELANCE_JOURS = 10;

const aujourdhui = () => new Date().toISOString().slice(0, 10);
const ajouterJours = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Date : accepte 2026-12-16, 16/12/2026, 16-12-26… et rend AAAA-MM-JJ (ou '').
function normaliserDate(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/);
  if (m) {
    const an = m[3].length === 2 ? '20' + m[3] : m[3];
    const iso = `${an}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return isNaN(new Date(iso)) ? '' : iso;
  }
  return '';
}
const dateFr = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

function lienSur(v) {
  const s = String(v || '').trim().slice(0, 500);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return 'https://' + s;
  return ''; // on refuse tout autre type de lien
}

function statutDepuis(v) {
  const s = String(v || '').trim();
  if (STATUTS[s]) return s;
  const n = geo.sansAccents(s);
  const trouve = Object.entries(STATUTS).find(([, lib]) => geo.sansAccents(lib) === n)
    || Object.entries(STATUTS).find(([, lib]) => n && geo.sansAccents(lib).startsWith(n.split(' ')[0]));
  return trouve ? trouve[0] : 'a_faire';
}

// Prépare une candidature avant enregistrement (nettoyage + distance + relance proposée).
function preparer(entree, profil) {
  const t = (v, max = 200) => String(v ?? '').slice(0, max).trim();
  const c = {
    entreprise: t(entree.entreprise, 150), poste: t(entree.poste, 150), ville: t(entree.ville, 120),
    date_envoi: normaliserDate(entree.date_envoi), moyen: t(entree.moyen, 40),
    statut: statutDepuis(entree.statut), date_relance: normaliserDate(entree.date_relance),
    lien: lienSur(entree.lien), notes: t(entree.notes, 2000),
  };
  // Distance : saisie à la main = gardée ; sinon estimation depuis la ville du profil.
  const saisie = entree.distance_km === '' || entree.distance_km == null ? null : Number(String(entree.distance_km).replace(',', '.'));
  if (saisie != null && Number.isFinite(saisie) && saisie >= 0 && !entree.distance_estimee) {
    c.distance_km = Math.round(saisie * 10) / 10; c.distance_estimee = 0;
  } else {
    const est = c.ville && profil && profil.ville ? geo.estimerDistance(profil.ville, c.ville) : null;
    c.distance_km = est ? est.km : null; c.distance_estimee = est ? 1 : 0;
  }
  // Relance proposée automatiquement 10 jours après l'envoi, si rien n'est indiqué.
  if (!c.date_relance && EN_ATTENTE.includes(c.statut) && c.date_envoi) c.date_relance = ajouterJours(c.date_envoi, DELAI_RELANCE_JOURS);
  if (!c.entreprise && !c.poste) throw Object.assign(new Error('Écrivez au moins l’entreprise ou le poste.'), { statut: 400 });
  return c;
}

const estEnRetard = (c) => !!c.date_relance && EN_ATTENTE.includes(c.statut) && c.date_relance <= aujourdhui();

function lister(beneficiaireId, statut) {
  const lignes = db.prepare(`SELECT * FROM candidatures WHERE beneficiaire_id = ?
    ORDER BY CASE WHEN date_envoi IS NULL OR date_envoi = '' THEN 1 ELSE 0 END, date_envoi DESC, id DESC`).all(beneficiaireId);
  return lignes.filter((c) => !statut || c.statut === statut).map((c) => ({ ...c, relance_en_retard: estEnRetard(c) }));
}

const COLONNES = [
  { cle: 'entreprise', titre: 'Entreprise', largeur: 24 }, { cle: 'poste', titre: 'Poste', largeur: 24 },
  { cle: 'ville', titre: 'Ville', largeur: 20 }, { cle: 'distance', titre: 'Distance (km)', largeur: 13 },
  { cle: 'distance_type', titre: 'Distance estimée ?', largeur: 12 },
  { cle: 'date_envoi', titre: 'Date d’envoi', largeur: 12 }, { cle: 'moyen', titre: 'Moyen', largeur: 14 },
  { cle: 'statut', titre: 'Statut', largeur: 16 }, { cle: 'date_relance', titre: 'Date de relance', largeur: 14 },
  { cle: 'lien', titre: 'Lien de l’offre', largeur: 30 }, { cle: 'notes', titre: 'Notes', largeur: 40 },
];
function lignesExport(beneficiaireId) {
  return lister(beneficiaireId).map((c) => ({
    ...c, distance: c.distance_km ?? '', distance_type: c.distance_km == null ? '' : (c.distance_estimee ? 'Oui' : 'Non'),
    date_envoi: dateFr(c.date_envoi), date_relance: dateFr(c.date_relance), statut: STATUTS[c.statut] || c.statut,
  }));
}

module.exports = { STATUTS, MOYENS, EN_ATTENTE, COLONNES, preparer, lister, lignesExport, estEnRetard, normaliserDate, aujourdhui };
