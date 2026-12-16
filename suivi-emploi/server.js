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

  app.use('/api', (req, res) => res.status(404).json({ erreur: 'Introuvable.' }));
  app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ erreur: 'Un problème est survenu. Réessayez.' });
  });
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  creerApp().listen(port, () => console.log(`Application lancée : http://localhost:${port}`));
}
module.exports = creerApp;
