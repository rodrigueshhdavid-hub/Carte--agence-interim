# Mon suivi emploi

Un pense-bête de recherche d'emploi, pensé d'abord pour le téléphone et pour des personnes peu à l'aise avec le numérique.

- **La personne accompagnée (bénéficiaire)** a son espace, protégé par un **code de 6 caractères**. Son nom n'est jamais demandé.
- **Le conseiller ou la conseillère en insertion professionnelle** voit, en **lecture seule**, le suivi des personnes qui le lui ont partagé.

## Ce que fait l'application

| Écran | À quoi il sert |
|---|---|
| Mon profil | Le métier recherché (seul champ obligatoire), la ville, la distance acceptée, les déplacements, les expériences et les formations |
| Mes compétences | Savoirs, savoir-faire et savoir-être. L'application propose des compétences transversales, avec la raison de chaque proposition. La personne les accepte, les modifie ou les refuse |
| Mes candidatures | Un tableau : statut, date d'envoi, relance prévue, distance. On peut trier, exporter en Excel ou CSV, et importer un CSV |
| Une offre que je vise | On colle le texte d'une offre. L'application donne les mots-clés, ce qui correspond, ce qui manque, la distance estimée et des pistes. C'est une indication avec ses raisons, **jamais un verdict** |
| Mon CV / Ma lettre | Un brouillon fait **uniquement** avec ce que la personne a écrit, en version générale ou adaptée à une offre, modifiable et téléchargeable en PDF |
| Mon plan d'action | Des actions semaine par semaine. On peut les cocher, les reporter, les supprimer ou en ajouter. Les relances à faire sont rappelées |
| Partager avec mon conseiller | Un lien en lecture seule, créé seulement après avoir coché son accord. Il expire à la date choisie et peut être arrêté à tout moment |
| Espace conseiller | La liste des personnes suivies (par référence, sans nom) : dernière activité, candidatures en cours, relances en retard, et export Excel ou CSV |

Ce que l'application **ne fait pas**, volontairement :
- pas de mot de passe classique pour les bénéficiaires ;
- pas d'envoi automatique de candidatures ;
- pas de messagerie, pas de paiement ;
- pas de récupération automatique des offres sur les sites d'emploi ;
- pas d'IA payante.

---

## 1. Lancer l'application sur un ordinateur

### Sous Windows, le plus simple : le double-clic

Double-cliquez sur **`Lancer-Mon-suivi-emploi.bat`**.
- La première fois, il installe ce qu'il faut (1 à 2 minutes), puis il ouvre le navigateur sur l'application.
- Si Node.js manque, il ouvre la page de téléchargement de Node.js.
- Si un dossier `node` contenant `node.exe` est placé à côté du fichier, il l'utilise : rien n'est alors à installer sur l'ordinateur.

Pour un exemple déjà rempli de données fictives : `Espace-de-demonstration.bat`.

### Sur une tablette ou un téléphone, avec le même Wi-Fi

Au lancement, la fenêtre affiche une ligne « Sur une tablette ou un téléphone connecté au même Wi-Fi : http://192.168.x.x:3000 ».
1. Tapez cette adresse dans Chrome sur la tablette.
2. Si le pare-feu Windows pose la question, autorisez les **réseaux privés**.
3. Dans Chrome, menu ⋮ puis « Ajouter à l'écran d'accueil » : l'application a sa propre icône.

L'ordinateur doit rester allumé. Faites-le seulement sur le Wi-Fi de la maison ou du bureau, jamais sur un Wi-Fi public.

### Avec les commandes (Windows, Mac ou Linux)

Il faut **Node.js** en version 20 ou plus récente. L'application a été testée avec la version 22. Les versions conseillées sont les versions « LTS » : https://nodejs.org/fr/download

1. Ouvrez un terminal dans le dossier `suivi-emploi`.
2. Installez ce dont l'application a besoin (à faire une seule fois) :
   ```
   npm install
   ```
3. Lancez l'application :
   ```
   npm start
   ```
4. Ouvrez votre navigateur à l'adresse **http://localhost:3000**

Pour arrêter l'application, appuyez sur `Ctrl + C` dans le terminal.

Les données sont enregistrées dans le dossier `data/` : le fichier `suivi.db` (la base de données) et le fichier `secret.key` (la clé qui brouille les codes). Ce dossier n'est jamais envoyé sur GitHub.

### Vérifier que tout marche

```
npm test
```
Cette commande rejoue automatiquement les vérifications de la recette, sur une base vide et temporaire, avec des données fictives :
- créer un espace, quitter, revenir avec le code ;
- le lien de partage : accord, ouverture par le conseiller, arrêt ;
- les candidatures : ajout, modification, tri, export ;
- l'analyse d'une offre ;
- le CV et la lettre sans rien inventer ;
- le plan d'action et les relances ;
- aucune donnée visible sans code ou sans lien valide.

Elle doit finir par `# fail 0`.

---

## 2. Créer un espace bénéficiaire

La personne le fait elle-même, depuis son téléphone :
1. Elle ouvre l'adresse de l'application.
2. Elle touche **« Je crée mon espace »**, puis **« Créer mon code »**.
3. Elle **note son code** (sur papier ou en photo). Il ne sera plus jamais affiché, et personne ne peut le retrouver : ni le conseiller, ni l'administrateur.
4. Pour revenir plus tard : **« J'ai déjà un code »**.

Si le code est perdu, la personne crée un nouvel espace.

### Un espace de démonstration (pour un atelier)

```
npm run demo
```
Cette commande crée un espace rempli de **données fictives** (profil, compétences, 3 candidatures, une offre analysée, un plan) et affiche son code. N'utilisez jamais de vraies informations de bénéficiaires pour une démonstration.

---

## 3. Créer un accès conseiller

Il n'y a pas d'inscription libre sur le site, pour qu'un inconnu ne puisse pas se créer un accès conseiller. C'est la personne qui gère l'application qui crée chaque accès :

```
npm run conseiller -- prenom.structure
```
- Remplacez `prenom.structure` par l'identifiant voulu : 3 à 40 caractères (lettres, chiffres, point ou tiret).
- Le **mot de passe** est créé au hasard et **affiché une seule fois** : transmettez-le au conseiller de façon sûre.
- Le conseiller peut changer son mot de passe dans son espace (rubrique « Changer mon mot de passe »).
- Relancer la même commande avec le même identifiant **réinitialise** le mot de passe.

### Comment le conseiller voit le suivi d'une personne

1. La personne ouvre **« Partager avec mon conseiller »**, choisit une durée (7 jours, 1 mois ou 3 mois), **coche la case d'accord**, puis touche « Créer le lien ».
2. Elle envoie le lien à son conseiller, par mail ou par SMS.
3. Le conseiller ouvre le lien, puis se connecte. La personne apparaît dans **« Mes personnes suivies »** sous une référence courte (par exemple « K7P2 »).
4. Un lien ne peut être ouvert que par un seul conseiller.
5. La personne voit si son lien a été ouvert, et peut **arrêter le partage** à tout moment. Le conseiller ne voit alors plus rien.

Le conseiller voit le profil, les compétences, les candidatures (avec les notes) et le plan d'action. Il ne voit **ni le code, ni le nom, le téléphone ou le mail** écrits sur le CV ou la lettre.

L'espace conseiller est accessible par le lien « Je suis conseiller ou conseillère », en bas de la page d'accueil.

---

## 4. Mettre l'application en ligne

### L'hébergeur conseillé : alwaysdata (France)

alwaysdata est une entreprise française dont les serveurs sont en région parisienne. Il accepte les applications Node.js et garde les fichiers d'une fois sur l'autre, ce dont la base de données a besoin.

Les étapes (les noms de menus viennent de la documentation alwaysdata) :

1. Créez un compte sur https://www.alwaysdata.com
   - Le pack **gratuit** suffit pour essayer. Il est réservé à un usage personnel et non lucratif, avec une adresse en `…alwaysdata.net`.
   - Pour une vraie structure, prenez un pack payant. Vérifiez le prix du jour sur https://www.alwaysdata.com/fr/offers/
2. Envoyez le dossier `suivi-emploi` sur votre compte, par SSH, SFTP ou `git clone` depuis votre dépôt. Par exemple dans `/home/[compte]/suivi-emploi`.
3. Connectez-vous en **SSH**, allez dans ce dossier et tapez :
   ```
   npm install --omit=dev
   ```
4. Dans l'administration, ouvrez **Environment > Node.js** et choisissez une version LTS (22 ou plus récente).
5. Ouvrez **Web > Sites > Add a site** :
   - **Type** : Node.js
   - **Command** : `node /home/[compte]/suivi-emploi/server.js`
   - **Working directory** : `/home/[compte]/suivi-emploi`
   - **Environment** : `NODE_ENV=production`
   - Ne fixez pas de port : alwaysdata donne l'adresse et le port avec les variables `IP` et `PORT`, et l'application les lit toute seule.
6. Dans les réglages du site, activez la **redirection vers HTTPS**. C'est indispensable : en production, le cookie de connexion n'est envoyé qu'en HTTPS.
7. Créez l'accès conseiller en SSH : `npm run conseiller -- prenom.structure`
8. Ajoutez une **tâche planifiée** (menu **Advanced > Scheduled tasks**), une fois par nuit : `cd /home/[compte]/suivi-emploi && npm run purger`. Elle efface les espaces sans activité depuis 12 mois (voir la partie 5).

Si le site ne démarre pas, regardez les journaux dans `/home/[compte]/admin/logs/sites/`.

Documentation alwaysdata :
- Node.js : https://help.alwaysdata.com/en/docs/web-hosting/languages/nodejs/configuration/
- Ajouter un site : https://help.alwaysdata.com/en/docs/web-hosting/sites/add-a-site/
- Tâches planifiées : https://help.alwaysdata.com/en/docs/web-hosting/tasks/

### À sauvegarder absolument : le dossier `data/`

- `data/suivi.db` contient toutes les données.
- `data/secret.key` est la clé qui brouille les codes. **Si cette clé est perdue ou changée, plus aucun code ne marche.**
  - Vous pouvez aussi fournir la clé par la variable `SECRET` (au moins 32 caractères au hasard) au lieu du fichier.

### Et Clever Cloud ?

Clever Cloud est aussi un hébergeur français. Mais ses machines sont effacées à chaque mise à jour : les fichiers locaux sont perdus. La solution prévue pour garder des fichiers (les « FS Buckets ») est **déconseillée par Clever Cloud elle-même pour une base SQLite**, à cause d'un risque de corruption. Cette version 1 utilise SQLite. Pour aller sur Clever Cloud, il faudrait d'abord passer la base sur PostgreSQL : c'est faisable, mais ce n'est pas fait.
Source : https://clever-cloud.com/doc/deploy/addon/fs-bucket

---

## 5. Vie privée et données personnelles

**Ce qui est enregistré :**
- seulement ce que la personne écrit elle-même : métier, ville, compétences, candidatures, notes ;
- aucun nom obligatoire ;
- le nom, le téléphone et le mail ne sont demandés que si la personne veut les mettre sur son CV ou sa lettre. Ils restent dans ces documents et ne sont pas montrés au conseiller.

**Comment c'est protégé :**

| Élément | Protection |
|---|---|
| Codes des bénéficiaires | Jamais enregistrés en clair : on garde une empreinte HMAC-SHA256 avec une clé secrète du serveur |
| Mots de passe des conseillers | Brouillés avec scrypt et un sel aléatoire |
| Liens de partage et sessions | Jetons aléatoires, enregistrés seulement sous forme d'empreinte SHA-256 |
| Essais au hasard | Bloqués : 8 échecs en 15 minutes, puis attente |
| Cookie de connexion | Illisible par les scripts de la page, envoyé seulement en HTTPS en production, valable 7 jours |
| Pages | Règles de sécurité strictes (Content-Security-Policy) : aucun script extérieur, aucun traceur, aucune publicité |
| Données | Une personne ne peut jamais lire les données d'une autre. Le conseiller ne voit que les partages actifs |

**Les droits de la personne :**
- elle peut effacer tout son espace à tout moment (bouton « Effacer mon espace ») : c'est immédiat et définitif ;
- un espace inutilisé pendant 12 mois est effacé par `npm run purger` (nombre de mois réglable : `npm run purger -- 6`).

**Ce que la structure qui héberge doit faire (obligations RGPD) :**
- Elle est **responsable du traitement**. L'hébergeur est son **sous-traitant** : il faut un contrat qui reprend l'article 28 du RGPD. Demandez-le à l'hébergeur.
- Inscrivez ce traitement dans le **registre des traitements** de la structure.
- Informez les personnes : l'écran « Vos données » de l'application est un point de départ, à compléter avec le nom de la structure et un contact.
- Sources CNIL :
  - Guide du sous-traitant : https://www.cnil.fr/sites/cnil/files/atoms/files/rgpd-guide_sous-traitant-cnil.pdf
  - Sécurité, gérer la sous-traitance : https://www.cnil.fr/fr/securite-gerer-la-sous-traitance

---

## 6. Brancher une IA plus tard

La version 1 n'utilise **aucune IA** : seulement des règles et des modèles de texte (dossier `src/regles/`). Tout passe par un seul point de branchement : `src/assistant/index.js`.

Pour ajouter une IA :
1. Créez `src/assistant/ia.js`. Il doit fournir les mêmes fonctions que `src/assistant/regles.js` : `suggestionsCompetences`, `competencesTransversales`, `analyserOffre`, `genererCv`, `genererLettre`, `proposerPlan`.
2. Lancez l'application avec la variable `ASSISTANT=ia`.
3. Si l'IA ne répond pas ou se trompe, l'application revient **automatiquement** aux règles.

Les règles à garder :
- **Ne jamais inventer** d'expérience, de diplôme ni de compétence. Après chaque génération, `verifierSansInvention` (dans `src/regles/documents.js`) signale tout ce qui ne vient pas du profil.
- Envoyer au service d'IA le moins de données possible, sans nom ni coordonnées.
- Choisir un fournisseur qui traite les données en Europe, et signer avec lui un contrat de sous-traitant (article 28 du RGPD).

---

## 7. Sources des données et licences

- **Communes et codes postaux** (`src/donnees/communes.json`) : construit à partir du jeu de données « French Postal Code » de Stanislas Poisson, version 4.1.6, https://github.com/Stanislas-Poisson/French-Postal-Code
  - Sources officielles : INSEE, La Poste et Base Adresse Nationale, sous **Licence Ouverte / Etalab**.
  - Quelques positions viennent d'OpenStreetMap (Nominatim), sous licence **ODbL** : « © les contributeurs d'OpenStreetMap ».
  - Pour reconstruire ce fichier : `node scripts/construire-communes.js` (le mode d'emploi est en tête du script).
- **Distance** : c'est une **estimation**, calculée à vol d'oiseau × 1,3 (pour tenir compte des routes). Elle est toujours signalée par « ≈ » et peut être corrigée à la main.
- **Police des PDF** : Liberation Sans, sous licence SIL Open Font License 1.1 (`src/polices/LICENCE-OFL.txt`).
- **Exemples** : l'offre `exemples/offre-exemple.txt` et toutes les données de démonstration sont **fictives**.

---

## 8. Organisation des fichiers

```
suivi-emploi/
├── server.js              démarrage du serveur et règles de sécurité
├── public/                les écrans (HTML, CSS, JavaScript simple, sans bibliothèque)
├── src/
│   ├── db.js              base de données SQLite (fichier data/suivi.db)
│   ├── securite.js        codes, mots de passe, sessions, anti-essais
│   ├── routes/            les adresses /api/... (une par rubrique)
│   ├── regles/            les règles : offres, compétences, CV, lettre, plan
│   ├── assistant/         le point de branchement pour une IA future
│   ├── geo.js             communes et distances
│   ├── tableur.js         export Excel et CSV, import CSV
│   └── pdf.js             CV et lettre en PDF
├── scripts/               créer un conseiller, démonstration, purge, communes
├── test/                  les vérifications (npm test)
└── exemples/              une offre fictive
```

## Limites connues de la version 1

- Le code perdu ne peut pas être récupéré : c'est le prix de l'anonymat.
- L'analyse d'une offre repose sur une liste de mots (environ 150 notions) et 10 familles de métiers. Elle peut se tromper, et l'application le dit à chaque fois.
- Les distances sont des estimations.
- Une seule base SQLite : c'est adapté à une structure, pas à des milliers d'utilisateurs en même temps.
