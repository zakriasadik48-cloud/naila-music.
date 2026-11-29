# Naila Music sur Render

Le service `srv-dc5prgh7lnhs73csr03g` est lié à la branche `main` de `zakriasadik48-cloud/naila-music.`. Le point final fait partie du nom du dépôt. L’archive fournie reste à la racine et le code extrait se trouve dans `Naila-Music/`.

## Configuration du service existant

| Réglage | Valeur |
| --- | --- |
| Service | `naila-music.` |
| Région et instance | Francfort, Free |
| Répertoire racine | vide, racine du dépôt |
| Contexte Docker | `.` |
| Dockerfile | `./Naila-Music/Dockerfile.render` |
| Contrôle de santé | `/healthz` |
| Commande de démarrage | celle du Dockerfile |

Le Dockerfile construit l’interface et ses deux bibliothèques avec la version de pnpm du projet. Le processus Node s’exécute sous l’utilisateur `node` et écoute sur le port attribué par Render.

## Accès privé

L’identifiant et le mot de passe du site sont définis uniquement dans les variables d’environnement Render `NAILA_HTTP_USER` et `NAILA_HTTP_PASSWORD`. L’application vérifie ces deux valeurs au démarrage. La boîte de connexion HTTPS du navigateur protège les pages, les fichiers de l’interface et l’API. La connexion WebSocket exige aussi une autorisation. Le chemin `/healthz` renvoie une réponse vide.

La connexion Deezer se fait ensuite dans les paramètres habituels de Deemix. Les réglages, la file d’attente et les fichiers musicaux créés sur le disque local du service gratuit sont éphémères.
