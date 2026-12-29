# Atlas Formation

Projet de fin de module React.js • ESTEM Casablanca  
Binôme • Ismail Nafi et Ayman Allalou

Atlas Formation permet de rechercher et de réserver des séances, de modérer les programmes, d’organiser des appels à distance, de corriger des QCM et de recueillir les avis des participants.

## Démarrer la démonstration

Extraire le ZIP et ouvrir un terminal dans le dossier contenant `demarrer.cjs`. Utiliser Node.js 22 ou 24. Le lancement de la version compilée incluse ne nécessite aucune installation npm. Pour répéter avec des données neuves, exécuter la commande suivante.

```bash
node demarrer.cjs --demo
```

Ouvrir http://127.0.0.1:3001 et garder le terminal ouvert. Arrêter avec Ctrl+C. Chaque lancement de ce mode donne une base temporaire avec une séance en cours pendant 75 minutes, une séance terminée et six séances à venir. Les changements disparaissent à l’arrêt.

Pour conserver les données, exécuter `node demarrer.cjs` sans option. Le premier lancement génère `db.json` à partir d’`exemples.json`. Le lanceur calcule les dates de départ une fois. Les lancements suivants reprennent le fichier existant. Le mode démo laisse ce fichier intact. Si le port 3001 est occupé, utiliser dans CMD `set PORT=3100` puis relancer la commande et ouvrir l’adresse affichée.

## Comptes d’exemple

Le mot de passe de tous les comptes est **Atlas2027!**. Le premier écran reste accessible au visiteur sans connexion. Les trois premiers comptes sont aussi accessibles avec les boutons de connexion rapide.

| Compte | Utilisation |
|---|---|
| admin@atlas.ma | Validation, gestion des comptes et statistiques |
| formateur@atlas.ma | Modules de développement et séance React.js en cours |
| apprenant@atlas.ma | Inscription, appel, QCM et évaluation |
| lina@atlas.ma | Deuxième apprenante à distance |
| sara@atlas.ma | Autre formatrice, avec ses propres modules |
| yassine@atlas.ma | Formateur en attente de validation |

## Les dix objectifs dans l’interface

1. **Domaines.** Administrateur → Domaines. Créer un domaine puis ses sous-domaines. Les éléments déjà utilisés ne peuvent pas être supprimés.
2. **Formateurs.** Devenir formateur. Joindre une photo JPG, PNG ou WebP de 500 Ko maximum. Renseigner identité, coordonnées, qualifications, expérience et spécialités. L’administrateur valide le profil. Un profil en attente ne peut proposer un module.
3. **Modules.** Formateur → Mes modules. Chaque chapitre contient des éléments avec une durée. Les totaux sont la somme des minutes. Le module React.js contient 90 + 100 = 190 minutes, soit 3 h 10.
4. **Validation.** Administrateur → Contenus → Examiner. Le refus exige un motif. Une modification remet le module en attente et le retire du catalogue jusqu’à une nouvelle validation.
5. **Séances.** Le formateur sélectionne dans un module validé les éléments à aborder, les horaires, la capacité, le tarif et le mode. Le bouton Commencer maintenant sert à ouvrir une séance immédiatement. La visioconférence peut utiliser un lien externe.
6. **Recherche.** Les critères de recherche portent sur les mots-clés, les domaines, les sous-domaines, le formateur, le tarif, la date et le mode. Le détail présente séparément la séance et le programme complet.
7. **Inscriptions.** Le visiteur peut réserver en créant son compte. L’apprenant connecté choisit son mode. Le navigateur vérifie la capacité et l’absence de doublon avant la réservation.
8. **QCM.** Le formateur crée les questions, précise les choix, la bonne réponse et les points. Le QCM est accessible à partir du début de la séance. Une seule tentative est prévue. Le premier rendu verrouille le barème. Les résultats apparaissent dans les deux espaces.
9. **Évaluation.** Une participation et une séance terminée sont nécessaires. Le participant sélectionne de 1 à 5 étoiles et peut ajouter un commentaire. Une seule note est admise. En salle, le formateur marque la présence dans Inscrits et résultats.
10. **Appel.** Utiliser deux onglets indépendants sur la même adresse. Lancer un appel comme formateur et le confirmer comme apprenant. Chaque vérification garde la liste des inscrits à distance au moment du déclenchement, l’heure et les réponses. Un participant est considéré présent après une confirmation. Le taux correspond au nombre de confirmations divisé par le nombre d’appels qui lui ont été adressés.

## Organisation du code

| Fichier | Responsabilité |
|---|---|
| src/main.jsx | Routes, contexte, synchronisation des onglets et chronomètre |
| src/public.jsx | Catalogue, filtres, détail et formulaires de compte |
| src/Dashboard.jsx | Navigation, statistiques et actions de l’administrateur |
| src/Teacher.jsx | Séances, inscrits, scores et suivi de présence |
| src/Editors.jsx | Formulaires dynamiques de module, séance et QCM |
| src/Student.jsx | Inscriptions, tentatives de QCM, historique et avis |
| src/shared.jsx | Composants réutilisés et calculs de durée |
| src/Art.jsx et src/style.css | Illustrations, identité visuelle et adaptation mobile |
| src/api.js | Appels Axios et règles métier du prototype |
| src/vue.js | Assemblage des données pour chaque rôle |
| demarrer.cjs | Lancement de JSON Server et distribution du frontend compilé |
| exemples.json | Comptes, domaines, modules, séances et exemples de participation |
| tests/atlas.test.js | Tests sur une base temporaire |

Les collections de JSON Server sont accessibles sous `/api`. React charge l’état avec `GET /api/db`, crée les ressources avec POST, met à jour les champs avec PATCH et supprime les domaines inutilisés avec DELETE. Par exemple, une réservation ajoute une entrée dans `/api/bookings` qui relie un apprenant à une séance.

La session de chaque onglet utilise `sessionStorage`. Le navigateur signale les changements aux autres onglets avec BroadcastChannel. Un effet React relit aussi les données chaque seconde. Le délai de réponse est calculé à partir de l’heure limite de l’appel. Les onglets compatibles d’un même navigateur utilisent un verrou partagé lors des écritures.

## Développement

La version fournie inclut `dist` et une copie compilée de JSON Server dans `scripts`. Pour modifier le projet, ouvrir AtlasV2 dans VS Code et installer les dépendances depuis le fichier de verrouillage.

```bash
npm ci
npm test
npm run build:all
```

Pendant le développement, lancer `npm run api` puis `npm run dev` dans un deuxième terminal. Le proxy Vite attend l’API sur le port 3001. Ouvrir l’adresse Vite affichée. Après modification du frontend, exécuter `npm run build` pour actualiser la version dans dist. Les tests utilisent une base en mémoire indépendante. Les licences des bibliothèques sont regroupées dans LICENCES.txt.

## Limites de la démonstration

JSON Server simule une API REST. Les droits, la correction du QCM et le contrôle de capacité sont gérés par le frontend. Une personne qui interroge directement l’API peut voir les données et les corrigés. Les réservations simultanées depuis des navigateurs indépendants ne disposent pas de transactions serveur. Utiliser uniquement des données fictives et conserver le serveur en local. Une mise en production demanderait une authentification et des autorisations côté serveur, une base transactionnelle et des contrôles de validation côté serveur.

L’application est indépendante de l’ancienne version MySQL. Elle n’importe ni ne supprime les données de cette version.
