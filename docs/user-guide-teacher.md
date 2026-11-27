# Guide professeur

## Préparer une séance

Dans **Professeur > Configurer la séance** :

1. Créez une nouvelle séance et complétez le titre, la date et la classe.
2. Ajoutez les étudiants. Chaque personne reçoit un identifiant stable distinct de son nom.
3. Créez les présentations et cochez un ou plusieurs présentateurs pour former les groupes.
4. Enregistrez la configuration, puis exportez-la en JSON.

### Personnaliser la grille

Dans **Configurer la séance > Grille d’évaluation**, l’administrateur peut renommer les grandes rubriques, leurs sous-titres, les lignes d’évaluation, les critères et leurs descriptions. Il peut également ajouter ou supprimer des critères ; chaque critère reste noté de 0 à 4 et les totaux sont recalculés automatiquement.

Utilisez **Appliquer la grille** avant d’exporter la séance. La grille et sa version sont incluses dans le fichier transmis aux étudiants. Si la séance contient déjà des évaluations, un avertissement explicite demande confirmation : appliquer une nouvelle grille supprime alors les évaluations devenues incompatibles.

Si des évaluations existent déjà, la suppression d'un participant ou d'une présentation demande une confirmation explicite et supprime les données associées. Effectuez auparavant une sauvegarde complète.

## Recueillir les évaluations

Distribuez le fichier de configuration aux étudiants. Dans **Résultats**, sélectionnez plusieurs fichiers d'évaluations JSON, contrôlez le rapport d'analyse, puis confirmez l'import.

L'application vérifie le format, la séance, la version de grille, les identifiants, les notes, les autoévaluations et les doublons. Un conflit entre deux versions exige un choix explicite. Ces contrôles détectent les incohérences techniques mais ne prouvent pas l'identité réelle de l'évaluateur.

## Évaluation professorale et résultats

La page **Évaluation professorale** utilise la même grille et ajoute appréciation, points forts, axes d'amélioration et commentaires par groupe. Ces notes restent distinctes de celles des pairs.

Le tableau de résultats affiche les moyennes des évaluations complètes, sans remplacer une absence de note par zéro. Les moyennes étudiantes et professorales ne sont jamais combinées automatiquement. Les détails permettent de consulter notes et commentaires.

## Exports et sauvegarde

- **CSV** : bilan tabulaire compatible avec Excel, protégé contre l'interprétation des cellules comme formules.
- **Sauvegarde JSON** : configuration, évaluations locales/importées et évaluations professorales.
- **Restaurer** : saisissez `REMPLACER` pour substituer les données de la séance ou `FUSIONNER` pour conserver les données uniques. Toute autre réponse annule l'opération.

Téléchargez une sauvegarde après chaque session de collecte et conservez-en une copie hors du navigateur.
