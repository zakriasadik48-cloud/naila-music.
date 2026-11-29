# NAILA MUSIC — édition visuelle de Deemix

Ta musique. Ton univers.

Cette édition reprend l'archive Deemix fournie et personnalise uniquement son interface. Elle ne constitue pas un nouveau service de streaming. Les données, l'authentification, les restrictions du compte, la recherche et les traitements côté serveur restent ceux de Deemix. Les conditions du service et les droits sur les contenus restent applicables.

## Lancer le projet

Prérequis de la version d'origine : Node.js 24 ou supérieur et pnpm (version épinglée dans package.json). Dans le dossier contenant package.json :

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir http://localhost:6595. La connexion et les paramètres sont ceux de Deemix. Pour une compilation de production, utiliser `pnpm build`, conformément au README d'origine. Le code source n'est pas un installateur prêt à l'emploi.

## Changements

- Nom et icône de l'interface, navigation, écran d'accueil, couleurs, cartes et panneau de téléchargements.
- Thèmes clair, sombre et violet conservés ; français par défaut pour une nouvelle installation, choix de langue déjà enregistré respecté.
- Icônes de l'application Electron remplacées ; nom technique des packages, configuration de construction et code Electron conservés pour ne pas modifier leur comportement.
- Aucun nouveau service, catalogue ou lecteur complet ajouté. Les extraits audio et fonctionnalités existants restent ceux du projet original.

## Contrôles

Les fichiers des packages `deemix`, `deezer-sdk`, `cli`, ainsi que `webui/src/server` sont identiques octet pour octet à ceux de l'archive d'origine. Les fichiers de configuration des dépendances sont conservés. Les scripts des composants Vue existants n'ont pas été modifiés ; les changements concernent leurs templates et styles. Voir `VERIFICATION-NAILA.json` pour le détail des fichiers modifiés.

La syntaxe des traductions et de la configuration Tailwind a été vérifiée avec Node, et le CSS analysé avec PostCSS. La compilation complète Vue/Electron et les tests en conditions réelles n'ont pas été effectués : l'environnement de travail ne dispose pas de Node 24 ni des dépendances pnpm de ce projet.

## Crédits et licence

Projet d'origine : Deemix, initialement créé par RemixDev et repris par Bambanah et les contributeurs du projet. Les mentions d'origine, README et licence GPL-3.0-only sont conservés. Cette édition modifie l'apparence du logiciel ; elle n'est pas une distribution officielle de Deemix ni de Deezer.
