# Données, sécurité et limites

## Où sont les données ?

Éval'Prés stocke localement, par séance et par rôle :

- les configurations de séances ;
- les évaluations étudiantes créées sur l'appareil ;
- les évaluations étudiantes importées par le professeur ;
- les évaluations professorales.

Le navigateur conserve ces informations dans `localStorage`. Aucune donnée d'évaluation n'est envoyée par le code de l'application vers un serveur. Les échanges se font uniquement par fichiers téléchargés et importés par l'utilisateur.

## Sauvegarde et risque de perte

`localStorage` n'est pas une sauvegarde durable. Les données peuvent disparaître après un nettoyage du navigateur, un changement de profil, une politique d'établissement, une navigation privée ou une panne de l'appareil. L'espace disponible est limité et varie selon le navigateur.

L'application signale les échecs de lecture ou d'écriture et tente de préserver l'état précédent lors des opérations groupées. Elle ne peut toutefois pas garantir une récupération si le navigateur refuse toute écriture. Exportez régulièrement une sauvegarde JSON complète et conservez-la dans un emplacement maîtrisé.

## Imports non fiables

Les fichiers sont limités en taille et validés avant enregistrement : format, version, grille, séance, participants, présentations, notes de 0 à 4, autoévaluations et doublons. Un import invalide est rejeté sans remplacement silencieux. Ne modifiez pas manuellement les fichiers sauf pour un diagnostic maîtrisé.

Les noms et commentaires sont rendus comme du texte par React ; aucun HTML importé n'est interprété. L'export CSV neutralise les préfixes qui pourraient être traités comme des formules par un tableur.

## Limites d'identité et de confidentialité

- Il n'existe aucune authentification.
- L'identité choisie est déclarative et peut être usurpée.
- Un fichier JSON peut être modifié avant import ; la validation garantit sa cohérence, pas son origine.
- Toute personne ayant accès au profil navigateur ou aux fichiers exportés peut potentiellement lire les données.

Évitez les commentaires contenant des informations sensibles. Utilisez les règles de conservation et de partage définies par l'établissement.

## Compatibilité

Les formats sont versionnés. Un format futur incompatible sera refusé plutôt que converti silencieusement. Conservez l'application et une sauvegarde correspondant à la même version pour les archives importantes.
