# Déploiement statique

## Générer et prévisualiser

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Le build produit `out/`. L'option `trailingSlash: true` génère un `index.html` dans chaque dossier de route, ce qui permet l'accès direct à `/etudiant/` ou `/professeur/resultats/` sur un hébergement statique standard.

## Vercel

Importez le dépôt et utilisez :

- commande de build : `npm run build`
- dossier de sortie : `out`
- version de Node.js : 20 ou ultérieure

Le projet ne requiert aucune variable d'environnement, fonction serveur ou connexion externe. Ne déployez pas avec `next start`.

## Autre hébergeur statique

Publiez intégralement le contenu de `out/`, en conservant les sous-dossiers et les fichiers commençant par `_next`. Configurez HTTPS et servez les fichiers `index.html` des répertoires. Testez ensuite directement chaque URL profonde, avec un rechargement complet du navigateur.

## Contrôles avant publication

- vérifier les six routes principales ;
- tester un import et un téléchargement dans le navigateur cible ;
- confirmer que le stockage local est autorisé ;
- vérifier les affichages 360 px, 768 px et desktop ;
- conserver une copie du build validé.

La publication en production reste une action manuelle et n'est pas effectuée par les scripts du projet.
