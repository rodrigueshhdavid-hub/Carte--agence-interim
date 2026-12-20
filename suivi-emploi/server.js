// Point d'entrée de l'application.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

function creerApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'], styleSrc: ["'self'"], scriptSrc: ["'self'"] },
    },
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.use('/api', require('./src/routes/acces'));
  app.use('/api', require('./src/routes/profil').router);
  app.use('/api', require('./src/routes/candidatures').router);
  app.use('/api', require('./src/routes/offres').router);
  app.use('/api', require('./src/routes/documents').router);
  app.use('/api', require('./src/routes/plan').router);
  app.use('/api', require('./src/routes/partage'));

  app.use('/api', (req, res) => res.status(404).json({ erreur: 'Introuvable.' }));
  app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
  app.use((err, req, res, next) => {
    if (err.statut && err.statut < 500) return res.status(err.statut).json({ erreur: err.message });
    if (err.type === 'entity.too.large') return res.status(413).json({ erreur: 'Fichier trop gros.' });
    console.error(err);
    res.status(500).json({ erreur: 'Un problème est survenu. Réessayez.' });
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  // Chez l'hébergeur (ex. alwaysdata), l'adresse d'écoute est donnée par IP ou HOST.
  const hote = process.env.IP || process.env.HOST || undefined;
  // Express 5 appelle cette fonction aussi en cas d'erreur (avec l'erreur en paramètre).
  creerApp().listen(port, hote, (e) => {
    if (!e) {
      console.log(`Application lancée : http://localhost:${port}`);
      // Sur un ordinateur : l'adresse à taper sur une tablette ou un téléphone du même Wi-Fi.
      if (!hote && process.env.NODE_ENV !== 'production') {
        const adresses = Object.values(require('os').networkInterfaces()).flat()
          .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${port}`);
        if (adresses.length) console.log(`Sur une tablette ou un téléphone connecté au même Wi-Fi : ${adresses.join('  ou  ')}`);
      }
      return;
    }
    if (e.code === 'EADDRINUSE') {
      console.error(`L'application est déjà ouverte (le port ${port} est occupé). Utilisez la fenêtre déjà ouverte, ou fermez-la puis relancez.`);
      process.exit(1);
    }
    throw e;
  });
}
module.exports = creerApp;
