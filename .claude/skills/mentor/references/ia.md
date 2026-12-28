# Orchestration IA

## Avant de construire

1. Quelle tâche, à quelle fréquence, combien de temps aujourd'hui ? Si un modèle de document suffit, le dire.
2. Quelles données ? S'il y a des données personnelles, s'arrêter : anonymiser, ou passer par un outil
   validé par la structure et son délégué à la protection des données (DPO).
3. Qui vérifie, sur quels critères, et qui décide ?

## Du plus simple au plus complexe

Un bon prompt, puis un prompt avec exemples, puis un assistant réutilisable, puis une chaîne d'étapes,
puis plusieurs agents. Monter d'un cran seulement si le précédent échoue **sur des tests**.

Chaîne type : chercher, rédiger, **contrôler contre les sources**, validation humaine, diffusion.

Tester sur au moins cinq cas fictifs, dont un incomplet et un piège. Noter ce qui rate, corriger, retester.
Modèle : `../modeles/prompt.md`.

## Cadre (relevé en décembre 2026, à revérifier)

- **CNIL** : éviter autant que possible de fournir des données personnelles, définir les usages autorisés
  et interdits, former les équipes, se méfier des réponses fausses mais plausibles.
  https://www.cnil.fr/fr/les-questions-reponses-de-la-cnil-sur-lutilisation-dun-systeme-dia-generative
- **Règlement européen sur l'IA**, modifié par le règlement (UE) 2026/1744 : l'article 4 demande de prendre
  des mesures pour soutenir la maîtrise de l'IA du personnel, sans garantir un niveau précis par personne.
  Les règles « haut risque » de l'annexe III, qui couvre notamment l'emploi, s'appliquent au 02/12/2027.
  Texte modificatif : https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32026R1744
  Version à jour : https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:02024R1689-20260727
- Ne pas affirmer qu'un outil est « conforme » : lister les points à vérifier et qui doit les valider.

## Atelier IA pour débutants

Partir d'une tâche utile (préparer des questions d'entretien), montrer une erreur de l'IA en direct,
faire vérifier par les participants, utiliser des données fictives, prévoir une version papier.
