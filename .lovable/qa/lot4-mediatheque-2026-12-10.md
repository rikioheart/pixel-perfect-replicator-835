# Lot 4 — Bibliothèque et pièces jointes

## Résultat et périmètre

La médiathèque reprend **Documents**, **Journal** et **ExternalLinks** : aucune nouvelle page, aucune table média parallèle, aucun nouveau bucket et aucune publication.

- Documents : fichier PDF/JPG/PNG/WebP ou lien existant, aperçu image/PDF, téléchargement, modification du titre/classement/visibilité, archivage et restauration, suppression confirmée.
- Guides et fiches de poste : même bloc de ressources que les projets, activités, événements, tâches, formations et réunions.
- Journal : les couvertures et PDF déjà rattachés sont désormais accessibles dans le panneau de lecture ; les nouveaux envois respectent les formats acceptés.

## Confidentialité

- Bucket existant privé `blog-media`, namespace `documents/<auteur>/<document>/<fichier>`.
- Un fichier nécessite **la lecture du document ET celle de son contexte**, selon les politiques existantes. Les métadonnées des fichiers et des liens des guides/fiches suivent aussi ces droits.
- Aucun lien public pour un fichier interne ni pour une ressource de guide/fiche, même pour le Bureau ; contrôle côté base, pas seulement un bouton masqué.
- Publication du Journal : impossible de réutiliser le namespace des pièces internes. Les articles publiés conservent leur audience publique existante ; brouillons privés.
- Formats et taille contrôlés au rattachement depuis les métadonnées du stockage ; limite existante de 15 Mo. Contrôle client supplémentaire de la signature PDF/image et refus des SVG.
- Envoi de fichiers réservé au Bureau, comme auparavant ; les droits existants d’ajout de liens restent conservés.

## Défauts identifiés et corrigés

1. Un fichier publié puis retiré pouvait encore être servi depuis un cache intermédiaire. Chaque ouverture utilise maintenant `cacheNonce` unique et `cache: no-store`, les nouveaux envois `cacheControl: 0`. Le test réel de retrait de publication et de visibilité passe.
2. Le lecteur PDF était bloqué par le sandbox de l’iframe. Le type du Blob est fixé à `application/pdf` avant affichage dans le lecteur natif ; aperçu d’un PDF valide et téléchargement lus et vérifiés.
3. Suppression : le fichier est retiré **avant** le document, tant que sa ligne autorise encore sa suppression par le stockage. Les confirmations sont reprises des composants existants.

## Vérifications

- 427 tests automatiques de la plateforme réussis, dont 5 tests des formats/tailles/téléchargements sans cache.
- Script réel conservé : `scripts/rls/library-media-access.py` (sessions temporaires uniquement, manifeste hors du projet).
- **42 contrôles PENDING** et **47 contrôles ACTIVE** : Bureau, visiteur, particulier ; fichiers et métadonnées ; signature ; guide privé/public ; projet privé ; fiche de poste ; réunion ; publication/retrait ; refus d’envoi sans droits ; refus des partages publics et du rattachement au fichier d’un autre document.
- Parcours navigateur avec un Bureau fictif : ajout d’image et PDF, aperçu réel, téléchargement PDF relu (une page), édition, archivage/restauration, ajout/retrait de ressource dans un guide et suppression confirmée.
- Vue 360 × 540 et ordinateur : carte et formulaire sans débordement horizontal ; aperçu image et PDF vérifiés par captures. Aucune erreur JavaScript durant le parcours.
- Dernière compilation : OK.

## Nettoyage

Les lignes, fichiers, alertes et fiches de personnes des comptes fictifs de cette recette ont été retirés. Les vérifications administratives ont confirmé zéro fichier et zéro document restant pour les comptes de recette ; nettoyage tracé `recette.library.cleanup`. Les identifiants d’authentification temporaires sont retirés automatiquement à la fin de session.

## Limites et suite

- Un document déjà téléchargé ne peut pas être effacé du dispositif de son destinataire. Les services externes conservent leurs propres droits, indépendamment de la visibilité du lien dans la plateforme.
- Les navigateurs sans lecteur PDF natif peuvent télécharger le fichier.
- Cette recette ne certifie pas les autres lots : essais Bureau financier/coordinateur du Lot 5 et recette générale du Lot 6 restent à réaliser. Le NO-GO global demeure ; rien n’est publié.