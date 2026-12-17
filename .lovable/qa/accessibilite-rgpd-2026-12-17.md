# Revue accessibilité et RGPD/juridique — 17 décembre 2026

## Décision

- **Accessibilité : GO sur le périmètre contrôlé.** Tous les écarts WCAG A/AA confirmés ont été corrigés et recontrôlés. Trois remarques de bonne pratique restent ouvertes (non bloquantes).
- **RGPD/juridique : NO-GO pour la publication.** Deux écarts techniques confirmés sont corrigés. Les écarts restants ne sont pas des défauts de code : ils demandent des textes et des décisions du Bureau (mentions légales, confidentialité, CGU, durées de conservation, registre).

Cette revue n'est pas un avis juridique : elle constate des faits dans le code et la base, et signale ce qu'un juriste ou le Bureau doit valider.

## Méthode

- Un compte fictif temporaire créé par l'outil de session (adhésion active puis rôle Bureau), supprimé ensuite avec ses traces ; nettoyage journalisé (`recette.a11y-rgpd.cleanup`). Aucune donnée de membre réel modifiée.
- Audit automatique axe-core (règles WCAG 2.0/2.1 A et AA + bonnes pratiques) sur **54 écrans** : 4 publics (accueil, agenda, professionnels, réinitialisation du mot de passe) et 50 connectés (adhérent et Bureau), en clair, en sombre (thème forcé) et en mobile 390 px.
- Contrôles au clavier dans l'application : lien d'évitement, focus visible, ouverture/fermeture des dialogues, onglets, menu mobile, formulaire de création de compte.
- Lecture du code et de la base pour le RGPD : services tiers appelés, stockage dans le navigateur, collecte à l'inscription, formulaires publics, droits des personnes, politiques d'accès, tâches planifiées, usage de l'IA.
- Après corrections : 427 tests réussis (63 fichiers), compilation OK.

## Accessibilité — écarts confirmés et corrigés

| # | Écart (critère) | Où | Correction |
|---|---|---|---|
| A1 | Le nom lu par le lecteur d'écran ne contenait pas le texte affiché (2.5.3) | Boutons « Rechercher », « Alertes », « Plus » (mobile) sur les 50 écrans | Noms alignés sur le texte visible ; le nombre d'alertes non lues est annoncé |
| A2 | Le nom de la personne ou de l'objet était remplacé par « Afficher les informations autorisées » (2.5.3, 4.1.2) | Fiches contextuelles (EntityPeek) : agenda, annuaire | Le nom est de nouveau lu, suivi de la précision |
| A3 | Listes déroulantes sans nom (4.1.2) | Centre d'aide (filtre), carte mentale (6 filtres), adhérents (2 filtres), nouvel adhérent (3 listes), historique (3 filtres), **création de compte** (« Type d'adhésion ») | Libellé rattaché à chaque liste |
| A4 | Champs de date sans libellé (4.1.2, 1.3.1) | Historique du Bureau | « À partir du », « Jusqu'au » |
| A5 | Onglets pointant vers un panneau inexistant (4.1.2) | Journal, Communication | Le contenu est désormais le panneau de l'onglet actif |
| A6 | Bouton-icône sans nom (4.1.2) | Suppression d'une alerte (page Alertes) | « Supprimer l'alerte « … » » |
| A7 | Le focus clavier retombait en haut de page à la fermeture d'un dialogue ouvert sans déclencheur déclaré (2.4.3) | Recherche, panneaux latéraux (Journal, tâches…) | Correction commune dans les composants Dialogue et Panneau : le focus revient à l'élément d'origine |
| A8 | Champ de recherche identifié par son seul texte d'exemple | Centre d'aide | Libellé ajouté |
| A9 | En-tête de colonne vide | Tableau des adhérents | « Actions » (lu, non affiché) |

Résultat après correction : **0 écart WCAG A/AA** sur les 54 écrans, dans les trois modes ; aucun débordement horizontal ; aucune erreur JavaScript. Contraste conforme en clair et en sombre. Lien d'évitement et focus visibles sur les zones publique et privée.

## Accessibilité — remarques ouvertes (bonnes pratiques, non corrigées)

- Niveaux de titres sautés sur `/profile` (rubriques en h3 sans h2) et `/admin/permissions` (accordéon).
- Deux zones « Liens » portant le même nom dans un guide du Centre d'aide.
- 44 listes déroulantes du code n'ont pas de nom explicite ; 13 étaient visibles et sont corrigées. Les autres sont dans des dialogues ou panneaux non ouverts par l'audit : à vérifier écran par écran.

## Accessibilité — limites

- Pas d'essai avec un vrai lecteur d'écran (NVDA, VoiceOver) : l'audit porte sur l'arbre d'accessibilité et le clavier.
- Compte fictif sans données : les listes remplies (projets, tâches, chiens, inscriptions) et la plupart des dialogues de création n'ont pas été audités avec du contenu.
- Les pages `/articles`, `/association`, `/services` renvoient vers le site WordPress, hors périmètre ; il présente ses propres écarts (contraste, liens et images sans nom).
- Zoom 200 %, préférences de lecture (police, espacement) et mouvement réduit non rejoués ici.

## RGPD/juridique — écarts confirmés et corrigés

| # | Écart | Correction |
|---|---|---|
| R1 | Les polices étaient téléchargées depuis Google à chaque visite, y compris sur les pages publiques : l'adresse IP de chaque visiteur partait vers un tiers sans information ni nécessité | Les quatre polices (IBM Plex Sans, Libre Baskerville, Atkinson Hyperlegible, Lexend, licence SIL OFL) sont servies par la plateforme (`public/fonts/`). Vérifié : plus aucune requête vers Google sur les écrans public et connecté |
| R2 | À la création de compte, la liste « Type d'adhésion » n'avait pas de libellé lisible (aussi A3) | Libellé rattaché |

## RGPD/juridique — écarts confirmés, non corrigés (décision ou texte du Bureau requis)

| # | Écart | Constat | Ce qu'il faut |
|---|---|---|---|
| J1 | **Aucune page de mentions légales** | Ni sur la plateforme, ni sur lavoixduchien.fr (adresses usuelles en 404, aucun lien dans la page d'accueil) | Identité de l'association, siège, responsable de publication, hébergeur — à fournir par le Bureau |
| J2 | **Aucune politique de confidentialité** | Aucun texte ; aucune information à la création de compte (finalité, destinataires, durée, droits) | Texte validé par le Bureau, puis lien depuis l'inscription et le pied de page |
| J3 | **Aucune CGU** ni trace d'acceptation | Aucune colonne ni table de version acceptée | Texte + choix de tracer ou non l'acceptation |
| J4 | **Le Bureau peut lire et supprimer les alertes personnelles de tous** | Règle d'accès `in_app_notifications` (lecture et suppression ouvertes au Bureau) ; aucun écran ne s'en sert | Décision : limiter au destinataire (recommandé, minimisation) ou conserver pour l'assistance |
| J5 | **Aucune durée de conservation** | Pas de purge du journal d'audit, des alertes, des réponses aux formulaires ; deux tâches planifiées seulement (rappels, synthèse) | Durées à fixer par le Bureau, puis purge automatique |
| J6 | **Pas de registre des traitements** | Aucun document dans le dépôt | À rédiger (inventaire ci-dessous comme base) |
| J7 | **IA non documentée pour les personnes** | Trois assistants envoient du texte à un modèle via la passerelle IA ; la synthèse de formulaire transmet jusqu'à 100 réponses, qui peuvent contenir des données personnelles | Mention dans la politique de confidentialité ; décider si la synthèse de réponses reste proposée |
| J8 | **Données de mineurs** | `household_children` (date ou année de naissance) lisible par le foyer et par tout le Bureau | Confirmer la nécessité de la date complète et de l'accès de tout le Bureau |
| J9 | Formulaires publics : information partielle | Objectif, usage, contact et consentement présents ; durée de conservation et droits absents | Deux phrases à ajouter une fois J2 et J5 décidés |
| J10 | Le Bureau lit les propositions IA de tous | Règle d'accès `ai_suggestions` | Même décision que J4 |

## RGPD — points conformes constatés

- Aucun outil de mesure d'audience ni traceur publicitaire dans le code : pas de bandeau cookies requis en l'état. Le stockage du navigateur ne sert qu'au fonctionnement (session, menu, Pass hors ligne, premiers pas) et les données privées hors ligne sont effacées à la déconnexion.
- Suppression de compte disponible dans le profil (`request_account_deletion`, contrôle des responsabilités, coordonnées effacées, pièces légales conservées).
- Consentement révocable pour les coordonnées vues par les représentants ; visibilité choisie rubrique par rubrique dans le profil.
- Formulaires publics : objectif, données demandées, usage et consentement affichés avant l'envoi.
- Liens Facebook/Instagram simples, sans module intégré.
- Accès contrôlés côté base (voir recettes Lot 6) ; l'IA lit avec la session de la personne.

## Inventaire factuel pour le futur registre

| Traitement | Données | Destinataires / service |
|---|---|---|
| Comptes et adhésions | nom, prénom, e-mail, téléphone, ville, type et statut | Bureau ; hébergement Lovable Cloud |
| Foyers, proches, enfants | noms, année ou date de naissance | foyer, Bureau |
| Chiens et suivi | identité, indicateurs, journal, accès partagés | propriétaire, pros autorisés, Bureau habilité |
| Inscriptions, Pass, tampons | participations, tampons | personne, organisateurs, Bureau |
| Remboursements, suivi financier | montants, justificatifs | personne, Bureau financier |
| Formulaires | réponses, nom et e-mail des visiteurs | créateur du formulaire, Bureau |
| Journal d'audit, alertes | actions, auteur, date | Bureau |
| Assistants IA | texte saisi, guides, données de projet ou réponses | passerelle IA Lovable (modèle tiers) |
| Météo | nom de lieu, adresse IP du navigateur | Open-Meteo |
| Adhésions et articles | — | WordPress / HelloAsso (hors plateforme) |

Non vérifié : localisation et engagements contractuels des sous-traitants (hébergeur, passerelle IA, Open-Meteo) ; réglage de la mesure d'audience côté hébergement.

## Suite

1. Le Bureau fournit ou valide les textes : mentions légales, politique de confidentialité, CGU (J1–J3).
2. Le Bureau tranche J4, J5, J7, J8 ; les corrections techniques suivent (règles d'accès, purge, mentions).
3. Essai avec un lecteur d'écran et audit des dialogues avec des données fictives.


## Suites du 17 décembre 2026 (décisions du Bureau)

- **J4 — corrigé.** Décision : « limiter au destinataire ». Les alertes personnelles ne sont plus lisibles ni supprimables que par leur destinataire (migration 0102) ; le Bureau peut toujours en envoyer. Contrôle par l'API réelle avec un compte fictif temporaire au rôle Bureau : 5/5 (`scripts/rls/notifications-recipient-only.py`). Compte et alerte fictifs supprimés, trace `recette.notifications-recipient.cleanup`.
- **J1, J2, J3 — projets rédigés, non publiés.** Décision : « préparer des projets de textes ». Trois projets distincts (mentions légales, politique de confidentialité, CGU) dans `.lovable/legal/` et dans les Fichiers (Word). Ils ne valent pas avis juridique ; les passages [À COMPLÉTER]/[À DÉCIDER] attendent le Bureau (siège, RNA, responsable de publication, hébergeur, bases légales, durées, âge minimum, données des enfants, mesure de fréquentation, transferts hors UE non vérifiés). Aucune page ni lien ajouté à la plateforme.
- **Constat ajouté.** La mesure de fréquentation de l'hébergeur et l'enregistrement des clics sont activés dans les réglages du projet (sans cookie, sans identification) ; le site n'étant pas publié, rien n'est encore collecté. Le projet de politique le décrit ; au Bureau de décider de le garder.
- J5 à J10 : inchangés, en attente de décision.
