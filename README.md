# Factures Baleine sous Gravillon

Petite application web pour faire les factures de l'association, photographier les tickets et suivre ce que l'asso doit à chaque membre.

## Mettre en ligne

Dans le dépôt GitHub : **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**. L'adresse à partager s'affiche sur cette page après une ou deux minutes.

## Où sont les données ?

Dans le navigateur de chaque appareil, jamais sur GitHub. Deux personnes qui ouvrent le lien ont donc chacune leurs propres factures.

- **Une seule personne doit émettre les factures**, sinon des numéros seront attribués deux fois.
- **Réglages → Sauvegarde** permet de tout télécharger et de tout reprendre sur un autre appareil. Effacer les données du navigateur efface les factures : sauvegardez régulièrement.
- Ne déposez jamais une sauvegarde dans ce dépôt : elle contient des IBAN et des justificatifs.

## Fichiers

- `index.html` : l'application
- `stockage.js` : enregistrement local et sauvegardes
- `jspdf.umd.min.js` : création des PDF ([jsPDF 2.5.1](https://github.com/parallax/jsPDF), licence MIT)
