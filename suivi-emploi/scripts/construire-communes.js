// Construit src/donnees/communes.json à partir du jeu de données « French Postal Code »
// (sources officielles : INSEE, La Poste, Base Adresse Nationale — Licence Ouverte).
// Téléchargement : https://github.com/Stanislas-Poisson/French-Postal-Code/releases
// Usage : node scripts/construire-communes.js chemin/vers/csv
const fs = require('fs');
const path = require('path');

const dossier = process.argv[2];
if (!dossier) { console.error('Indiquez le dossier qui contient cities.csv et communes.csv'); process.exit(1); }

function lireCsv(fichier) {
  const lignes = fs.readFileSync(fichier, 'utf8').split(/\r?\n/).filter(Boolean);
  const decouper = (l) => {
    const out = []; let cur = '', guill = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (guill) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') guill = false; else cur += c; }
      else if (c === '"') guill = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur); return out;
  };
  const entetes = decouper(lignes[0]);
  return lignes.slice(1).map((l) => Object.fromEntries(decouper(l).map((v, i) => [entetes[i], v])));
}

const villes = lireCsv(path.join(dossier, 'cities.csv')).filter((v) => !v.valid_to);
const communes = lireCsv(path.join(dossier, 'communes.csv')).filter((c) => !c.valid_to);
const arrondi = (x) => Math.round(Number(x) * 10000) / 10000;

// [nom, code postal, latitude, longitude, département]
const liste = villes.map((v) => [v.commune_name, v.postal_code, arrondi(v.latitude), arrondi(v.longitude), v.department_code]);
// Paris, Lyon, Marseille : ajout de la ville entière (sinon seuls les arrondissements existent).
for (const c of communes.filter((c) => ['75056', '69123', '13055'].includes(c.insee_code))) {
  liste.push([c.name, '', arrondi(c.centre_latitude), arrondi(c.centre_longitude), c.department_code]);
}
liste.sort((a, b) => a[0].localeCompare(b[0], 'fr') || a[1].localeCompare(b[1]));
fs.writeFileSync(path.join(__dirname, '..', 'src', 'donnees', 'communes.json'), JSON.stringify(liste));
console.log(`${liste.length} communes / codes postaux enregistrés.`);
