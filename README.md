# Éval'Prés

Éval'Prés est une application web statique pour préparer une séance de présentations orales, recueillir des évaluations étudiantes et professorales, puis consolider les résultats. Toutes les données restent dans le navigateur ou dans les fichiers explicitement exportés par l'utilisateur.

## Prérequis et lancement

- Node.js 20 ou version ultérieure
- npm

```bash
npm install
npm run dev
```

Ouvrir ensuite `http://localhost:3000`.

Pour vérifier la version réellement déployable :

```bash
npm run build
npm run preview
```

La prévisualisation sert le dossier statique `out/` sur `http://localhost:4173`. Il ne faut pas utiliser `next start` avec cet export.

## Parcours principal

1. Le professeur crée une séance, ses participants et ses présentations.
2. Il exporte la configuration JSON et la transmet aux étudiants.
3. Chaque étudiant importe ce fichier, choisit son identité déclarative, évalue les autres présentations et exporte son fichier JSON.
4. Le professeur importe les fichiers des étudiants, ajoute ses propres évaluations et consulte les résultats.
5. Il exporte le bilan CSV ou une sauvegarde JSON complète.

Guides détaillés :

- [Guide étudiant](docs/user-guide-student.md)
- [Guide professeur](docs/user-guide-teacher.md)
- [Déploiement](docs/deployment.md)
- [Données et limites](docs/data-and-limitations.md)

## Qualité

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Les tests E2E servent automatiquement le contenu de `out/` avec un serveur HTTP statique. L'application n'utilise ni backend, ni authentification, ni API externe.
