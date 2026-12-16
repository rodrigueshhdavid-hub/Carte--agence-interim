// Fichiers tableur : export CSV, export Excel (.xlsx) et lecture de CSV.
const { zipSync, strToU8 } = require('fflate');

// Protection : une cellule qui commence par = + - @ pourrait être lue comme une formule par Excel.
const proteger = (v) => {
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
};

// CSV « à la française » : point-virgule, et BOM pour qu'Excel lise bien les accents.
function versCsv(colonnes, lignes) {
  const cellule = (v) => {
    const s = proteger(v);
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const corps = [colonnes.map((c) => cellule(c.titre)).join(';'),
    ...lignes.map((l) => colonnes.map((c) => cellule(l[c.cle])).join(';'))].join('\r\n');
  return '﻿' + corps + '\r\n';
}

const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  // retire les caractères interdits en XML
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
function nomColonne(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

// Excel .xlsx minimal : une feuille, première ligne en gras et figée, largeurs de colonnes.
function versXlsx(nomFeuille, colonnes, lignes) {
  const cellule = (v, ref, style) => {
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`;
    const s = v == null ? '' : String(v);
    if (!s) return '';
    return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${xml(s)}</t></is></c>`;
  };
  const rangees = [colonnes.map((c) => c.titre), ...lignes.map((l) => colonnes.map((c) => l[c.cle]))]
    .map((vals, r) => `<row r="${r + 1}">${vals.map((v, i) => cellule(v, nomColonne(i) + (r + 1), r === 0 ? ' s="1"' : '')).join('')}</row>`).join('');
  const largeurs = colonnes.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.largeur || 16}" customWidth="1"/>`).join('');
  const feuille = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${largeurs}</cols><sheetData>${rangees}</sheetData>${lignes.length ? `<autoFilter ref="A1:${nomColonne(colonnes.length - 1)}${lignes.length + 1}"/>` : ''}</worksheet>`;
  const fichiers = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(nomFeuille.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets>${lignes.length ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${xml(nomFeuille.slice(0, 31))}'!$A$1:$${nomColonne(colonnes.length - 1)}$${lignes.length + 1}</definedName></definedNames>` : ''}</workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': feuille,
  };
  return Buffer.from(zipSync(Object.fromEntries(Object.entries(fichiers).map(([k, v]) => [k, strToU8(v)]))));
}

// Lecture d'un CSV : détecte le séparateur (; , ou tabulation), gère les guillemets.
function lireCsv(texte) {
  const t = String(texte || '').replace(/^﻿/, '');
  const premiere = t.split(/\r?\n/)[0] || '';
  const sep = [';', ',', '\t'].sort((a, b) => premiere.split(b).length - premiere.split(a).length)[0];
  const lignes = []; let ligne = [], cur = '', guill = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guill) {
      if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') guill = false; else cur += c;
    } else if (c === '"') guill = true;
    else if (c === sep) { ligne.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(cur); cur = '';
      if (ligne.some((x) => x.trim())) lignes.push(ligne);
      ligne = [];
    } else cur += c;
  }
  ligne.push(cur); if (ligne.some((x) => x.trim())) lignes.push(ligne);
  return lignes;
}

module.exports = { versCsv, versXlsx, lireCsv };
