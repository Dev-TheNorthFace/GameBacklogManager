# 🎮 GameVault — Game Backlog Manager

Une application web locale/self-hosted pour gérer une collection de jeux vidéo, son backlog, sa progression, ses trophées et ses notes personnelles.

## ✨ Fonctionnalités

- Collection complète avec jaquettes par URL
- Statuts : Backlog, En cours, Terminé, 100 %, En pause, Abandonné
- Heures jouées et progression en pourcentage
- Trophées obtenus / total
- Note personnelle sur 10 et priorité de 1 à 5
- Favoris et wishlist
- Genres, développeurs, année, tags, notes, dates de début/fin
- Recherche globale et filtres avancés
- Tri par titre, note, heures, priorité, progression ou année
- Dashboard avec statistiques et top plateformes
- Vue grille ou liste
- Thème sombre / clair
- Export JSON complet et import de sauvegardes
- Migration automatique depuis la V1
- Données stockées localement avec SQLite
- Interface responsive ordinateur/mobile

## 🚀 Installation

### Prérequis

- Node.js 18 ou plus récent
- npm

### Démarrage

```bash
npm install
npm start
```

Ouvre ensuite :

```text
http://localhost:3000
```

Pour le mode développement :

```bash
npm run dev
```

Pour vérifier la syntaxe des fichiers JavaScript :

```bash
npm run check
```

## 📁 Structure

```text
GameBacklogManager/
├── database/
│   └── games.db              # créé automatiquement
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server/
│   ├── routes/
│   │   └── games.js
│   ├── database.js
│   └── server.js
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## 🔒 Confidentialité

Aucun compte externe n'est nécessaire. Les données restent dans `database/games.db` sur la machine qui héberge l'application. Le fichier de base de données est ignoré par Git.

## 💾 Sauvegarde

Le bouton **Exporter** télécharge toute la collection au format JSON. Le bouton **Importer** permet de restaurer ou fusionner une sauvegarde.