// Démarrage : chargé en dernier, après tous les écrans.
'use strict';
document.getElementById('btn-quitter').onclick = async () => {
  await api('/deconnexion', { method: 'POST' });
  await rafraichirSession();
  message('Vous avez quitté votre espace.');
  aller('#/');
};

window.addEventListener('hashchange', routeur);
rafraichirSession().then(routeur);
