// Fabrication des PDF (CV et lettre) avec un modèle simple, lisible et professionnel.
const path = require('path');
const PDFDocument = require('pdfkit');

const POLICE = path.join(__dirname, 'polices', 'LiberationSans-Regular.ttf');
const POLICE_GRAS = path.join(__dirname, 'polices', 'LiberationSans-Bold.ttf');
const BLEU = '#1d4f91', GRIS = '#555555', NOIR = '#1a1a1a';

function nouveauDocument(titre) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 50, left: 55, right: 55 }, info: { Title: titre, Creator: 'Mon suivi emploi' } });
  doc.registerFont('normal', POLICE);
  doc.registerFont('gras', POLICE_GRAS);
  doc.font('normal').fillColor(NOIR);
  return doc;
}
function enBuffer(doc) {
  return new Promise((ok, ko) => {
    const morceaux = [];
    doc.on('data', (m) => morceaux.push(m));
    doc.on('end', () => ok(Buffer.concat(morceaux)));
    doc.on('error', ko);
    doc.end();
  });
}
const largeur = (doc) => doc.page.width - doc.page.margins.left - doc.page.margins.right;

function rubrique(doc, titre) {
  if (doc.y > doc.page.height - 120) doc.addPage();
  doc.moveDown(0.8);
  doc.font('gras').fontSize(12.5).fillColor(BLEU).text(titre.toUpperCase(), { characterSpacing: 0.6 });
  const y = doc.y + 2;
  doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + largeur(doc), y).lineWidth(1).strokeColor(BLEU).stroke();
  doc.moveDown(0.45);
  doc.font('normal').fontSize(10.5).fillColor(NOIR);
}
function puces(doc, lignes) {
  for (const l of lignes) {
    if (!l) continue;
    doc.font('normal').fontSize(10.5).fillColor(NOIR).text('•  ' + l, { indent: 0, paragraphGap: 2 });
  }
}

async function cvPdf(c) {
  const doc = nouveauDocument('CV' + (c.titre ? ' – ' + c.titre : ''));
  // En-tête
  if (c.nom) doc.font('gras').fontSize(22).fillColor(NOIR).text(c.nom);
  if (c.titre) doc.font('gras').fontSize(c.nom ? 14 : 22).fillColor(BLEU).text(c.titre);
  const contact = [c.ville, c.telephone, c.email].filter(Boolean).join('   ·   ');
  if (contact) doc.moveDown(0.2).font('normal').fontSize(10.5).fillColor(GRIS).text(contact);
  if (c.accroche) doc.moveDown(0.6).font('normal').fontSize(11).fillColor(NOIR).text(c.accroche, { lineGap: 1.5 });

  if ((c.competences || []).length) {
    rubrique(doc, 'Compétences');
    // Deux colonnes si la liste est longue.
    const liste = c.competences.filter(Boolean);
    if (liste.length > 4) {
      const moitie = Math.ceil(liste.length / 2), x0 = doc.page.margins.left, w = largeur(doc) / 2 - 8, y0 = doc.y;
      doc.text('', x0, y0);
      liste.slice(0, moitie).forEach((l) => doc.text('•  ' + l, x0, doc.y, { width: w, paragraphGap: 2 }));
      const yGauche = doc.y;
      doc.text('', x0 + w + 16, y0);
      liste.slice(moitie).forEach((l) => doc.text('•  ' + l, x0 + w + 16, doc.y, { width: w, paragraphGap: 2 }));
      doc.x = x0; doc.y = Math.max(yGauche, doc.y);
    } else puces(doc, liste);
  }
  if ((c.experiences || []).some((e) => e.poste || e.entreprise)) {
    rubrique(doc, 'Expériences');
    for (const e of c.experiences) {
      if (!e.poste && !e.entreprise) continue;
      if (doc.y > doc.page.height - 110) doc.addPage();
      doc.font('gras').fontSize(11).fillColor(NOIR).text([e.poste, e.entreprise].filter(Boolean).join(' — '), { continued: !!e.periode });
      if (e.periode) doc.font('normal').fillColor(GRIS).text('   ' + e.periode);
      if (e.ville) doc.font('normal').fontSize(10).fillColor(GRIS).text(e.ville);
      puces(doc, e.missions || []);
      doc.moveDown(0.4);
    }
  }
  if ((c.formations || []).filter(Boolean).length) { rubrique(doc, 'Formations'); puces(doc, c.formations); }
  if ((c.qualites || []).filter(Boolean).length) { rubrique(doc, 'Qualités'); doc.text(c.qualites.filter(Boolean).join('  ·  ')); }
  if ((c.infos || []).filter(Boolean).length) { rubrique(doc, 'Informations utiles'); puces(doc, c.infos); }
  return enBuffer(doc);
}

async function lettrePdf(l) {
  const doc = nouveauDocument('Lettre de motivation');
  const gauche = doc.page.margins.left, w = largeur(doc);
  const exp = [l.nom, l.ville, l.telephone, l.email].filter(Boolean);
  doc.font('normal').fontSize(11).fillColor(NOIR);
  if (exp.length) { doc.font('gras').text(exp[0]); doc.font('normal'); exp.slice(1).forEach((x) => doc.text(x)); }
  if (l.destinataire) {
    doc.moveDown(1.2);
    doc.text(l.destinataire, gauche + w / 2, doc.y, { width: w / 2 });
  }
  doc.x = gauche;
  doc.moveDown(1.2);
  if (l.lieuDate) doc.text(l.lieuDate, gauche, doc.y, { width: w, align: 'right' });
  doc.moveDown(1);
  if (l.objet) { doc.font('gras').text('Objet : ' + l.objet, gauche, doc.y, { width: w }); doc.font('normal'); }
  doc.moveDown(1);
  for (const p of String(l.corps || '').split(/\n{2,}/)) {
    doc.text(p.trim(), gauche, doc.y, { width: w, align: 'justify', lineGap: 2 });
    doc.moveDown(0.8);
  }
  if (l.nom) { doc.moveDown(0.6); doc.text(l.nom, gauche + w / 2, doc.y, { width: w / 2 }); }
  return enBuffer(doc);
}

module.exports = { cvPdf, lettrePdf };
