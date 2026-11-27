# Guide étudiant

## 1. Importer la séance

Ouvrez **Espace étudiant**, puis choisissez le fichier JSON de configuration transmis par le professeur. Vérifiez le titre, la classe et les présentations affichés. Un fichier invalide ou incompatible est refusé sans remplacer les données existantes.

## 2. Choisir son identité

Sélectionnez votre nom dans la liste des participants. Cette identité est déclarative : Éval'Prés ne possède pas de compte et ne peut pas vérifier qui utilise l'appareil.

## 3. Évaluer une présentation

Saisissez le titre exact d’une présentation. Votre propre présentation, y compris une présentation collective dont vous êtes membre, reste indisponible. Pour un groupe, une fiche distincte est automatiquement chargée pour chaque présentateur. Attribuez une valeur de 0 à 4 aux huit critères de chaque fiche. Une note de 0 est une note valide ; un critère non rempli est signalé séparément.

Les sous-totaux Contenu et Communication, le total sur 32 et la conversion sur 20 se mettent à jour immédiatement. Le bouton d'enregistrement devient disponible lorsque l'identité, la présentation et les huit notes sont renseignées. Le commentaire général est facultatif.

## 4. Modifier et exporter

Une évaluation enregistrée apparaît dans **Mes évaluations**. Utilisez **Modifier** pour la reprendre : l'enregistrement met à jour la même évaluation sans créer de doublon.

Quand les évaluations sont prêtes, utilisez **Excel (.csv)** pour télécharger un tableau contenant une ligne par étudiant évalué et par présentation. Le fichier indique les huit critères, les sous-totaux et la note sur 20.

Utilisez **JSON professeur** pour transmettre les mêmes fiches au professeur. L’export n’inclut que les évaluations complètes et porte un nom sous la forme `evalpres_seance-id_etudiant-id.json`.

## Important

- Les données sont conservées dans le stockage local du navigateur utilisé.
- Effacer les données du site, utiliser la navigation privée ou changer de navigateur peut les rendre inaccessibles.
- Téléchargez votre export après la séance et conservez-le jusqu'à confirmation de l'import par le professeur.
