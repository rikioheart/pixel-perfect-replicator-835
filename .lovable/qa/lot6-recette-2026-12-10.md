# Lot 6 — recette du 10 décembre 2026

## Décision actualisée au 14 décembre 2026 : NO-GO pour la mise en ligne

La recette globale a été rejouée dans l'application avec trois comptes fictifs : **aucun nouveau blocage applicatif n'a été confirmé** sur le périmètre exercé. Les 50 pages contrôlées répondent sans erreur JavaScript ni débordement, les parcours principaux et les règles d'accès sont validés, les 427 tests automatiques réussissent et le nettoyage est vérifié à zéro reste. Cela vaut **GO technique sur le périmètre effectivement rejoué**.

Le **NO-GO pour la publication** est maintenu uniquement pour les limites encore ouvertes : création de compte avec e-mail et rapprochement d'adhésion, certains partages de chiens de bout en bout, accessibilité exhaustive, revue RGPD/juridique et nouvelle analyse approfondie après les derniers changements. Rien n'a été publié.

Les sections suivantes conservent l'historique ; la reprise globale, ses preuves et ses limites figurent en fin de document.

## Méthode et preuves — recette initiale du 10 décembre

- Base actuelle, deux comptes fictifs temporaires créés par l'outil de session. Aucun compte réel utilisé, aucun mot de passe demandé.
- Profils exercés successivement : visiteur, PENDING, REFUSED, particulier ACTIVE, coordinateur d'un projet fictif, professionnel validé cumulant particulier, Bureau financier. Le Bureau ajouté au second compte uniquement après les contrôles d'absence de privilèges.
- Appels à l'API réelle avec les sessions des comptes fictifs : **78 contrôles de parcours/droits, 70 réussis et 8 échoués**.
- Médiathèque : **42 contrôles PENDING et 47 ACTIVE réussis**, avec le script existant `scripts/rls/library-media-access.py` (lecture des fichiers, métadonnées, signatures, visibilité des parents, retrait de publication).
- Total API : **159/167 contrôles réussis**. Ce décompte n'inclut pas les observations navigateur.
- Suite locale entière : **427 tests réussis dans 63 fichiers** ; dernier signal de compilation : **build OK**.
- Résultats API détaillés, sans sessions ni liens secrets : `lot6-controles-2026-12-10.json`.
- Les scripts et captures navigateur intermédiaires sont restés dans `/tmp/browser/lot6/` ; ils ne sont pas des livrables persistants.

## Parcours réellement essayés dans l'application

Identité vérifiée dans Mon espace avant chaque série. Aucun parcours annoncé comme réussi sur un écran vide ou déconnecté.

| Parcours | Résultat constaté |
| --- | --- |
| Projet → ajouter une tâche à une étape | Tâche créée et retrouvée dans la page du projet |
| Projet → panneau de tâche | Panneau réellement visible ; liens projet, étape, guide ; pas de sortie du projet |
| Discussion → créer puis corriger | Message retrouvé après navigation, texte corrigé et mention « modifié » |
| Membre/coordinateur → Console Bureau | Accès réservé affiché ; pas d'accès Bureau |
| Bureau → budget | Budget 100 € enregistré ; dépenses et justificatif relus ; lien grand livre préfiltré sur le projet |
| Bureau → file d'inscriptions | Demande fictive confirmée puis retirée de la file |
| Membre → participations et calendrier | Confirmation relue dans Mes participations et rendez-vous retrouvé dans le calendrier |
| Centre d'aide → nouveau guide | Guide créé, archivé, retrouvé dans les archives, restauré et relu |
| Professionnel → espace pro | Espace professionnel accessible après validation Bureau, qualité particulier conservée |
| Mobile 390 × 844 | Aucun débordement horizontal sur la fiche projet contrôlée |

Aucune erreur JavaScript observée pendant les séries instrumentées de projets, commentaires, budget, validation et calendrier.

## Huit contrôles bloquants initiaux — corrigés le 11 décembre

| Réf. | Écart confirmé | Impact / correction attendue |
| --- | --- | --- |
| L6-01 | Un compte PENDING peut appeler `register_participation` sur une activité privée fictive et obtenir CONFIRMED | Vérifier éligibilité et visibilité avant toute insertion ; une inscription ne doit pas fabriquer l'accès |
| L6-02 | Un compte REFUSED peut s'inscrire à un événement ASSOCIATION fictif | Même garde sur événements et chemins d'insertion directs ; compte refusé sans accès interne |
| L6-03 | Un membre actif sans droits financiers lit `projects.budget_amount` par l'API | Onglet masqué et synthèse refusée ne suffisent pas : protéger le montant à sa source, sans exposer les données financières aux coordinateurs |
| L6-04 | La réinscription après annulation échoue | Index uniques `(user_id, activity_id)` / `(user_id, event_id)` indépendants du statut ; définir une réactivation sécurisée ou une unicité adaptée, sans doublons |
| L6-05 | Le Bureau peut passer directement CONFIRMED → REJECTED | Matrice de transitions imposée en base, pas seulement dans la file PENDING |
| L6-06 | Une demande PENDING est exportée dans le flux personnel avec `STATUS:CONFIRMED` | Exclure l'attente ou transmettre un statut provisoire cohérent ; UID stable conservé |
| L6-07 | Le Bureau peut modifier directement une activité en CANCELLED sans motif | Imposer le parcours d'annulation avec motif, notifications et libération des ressources sur tous les chemins |
| L6-08 | Le Bureau peut réactiver directement une inscription CONFIRMED alors qu'une place est déjà occupée et que la capacité vaut 1 | Garde de capacité et état de la cible pour chaque décision, y compris Bureau ; verrouillage et test concurrent |

## Contrôles de droits et confidentialité réussis

- Visiteur : refus des lectures ciblées de projets, tâches, commentaires et finances.
- PENDING/REFUSED : projets, tâches et commentaires ciblés non lisibles avant inscription ; le contournement d'inscription ci-dessus reste bloquant.
- Membre : pas d'auto-attribution Bureau ; coordonnées privées du second compte et notifications d'autrui non accessibles.
- Coordinateur : rôle de projet reconnu, liens tâche/étape/guide corrects, synthèse financière et modification du budget refusées ; exception de lecture du montant prévue en L6-03.
- Professionnel : validation de la qualité par le Bureau, cumul particulier maintenu, accès à `get_pro_dogs`, aucun accès aux dossiers chiens Bureau.
- Liste d'attente : premier candidat promu après annulation et alerte reçue par le membre promu. Une première attente Bureau a également été promue.
- Annulation dédiée : motif vide refusé, membre non responsable refusé, Bureau avec motif autorisé, état/motif persistés, nouvelles inscriptions refusées sur la cible annulée.
- Commentaires : création, correction datée, changement d'auteur refusé, signalement, masquage réel, correction d'un message masqué refusée, restauration réelle.
- Guides : archivage et restauration Bureau ; archive retirée aux lecteurs ; publication directe par membre refusée.
- Budget : synthèse 100 € / dépense 120 € / un justificatif ; dépenses et justificatifs refusés au coordinateur ; autre Bureau fictif reçoit une seule alerte sans montant au dépassement, pas de répétition tant que le dépassement persiste.
- Calendrier : flux HTTP 200 avec cache privé/no-store, ancienne clé invalidée après renouvellement et données absentes après révocation. Aucun lien ou jeton secret conservé dans les preuves.
- Pièces jointes : accès liés à l'objet parent ; visiteur refusé ; retrait de visibilité immédiat ; impossible de publier une pièce interne comme média du Journal ou de rattacher le fichier d'un autre document.

## Précautions d'interprétation

- Les RPC de modération retournent 204 sans contenu : les premiers faux échecs du script ont été exclus et remplacés par lecture du statut HIDDEN/VISIBLE. Même correction pour l'alerte budgétaire : champ réel `kind`, destinataire autre que l'auteur. Ces erreurs de test ne figurent pas parmi les huit blocages.
- Le contrôle rapide de sécurité demandé est revenu sans finding ; il n'invalide pas les défauts reproduits ci-dessus.
- Résultat de l'analyse approfondie reçu le 10 décembre à 15:50 UTC : tâche terminée, mais couverture déclarée `incomplete` et résultats `up_to_date: false`. Cinq alertes de niveau Warning sont remontées ; elles ne constituent pas une analyse exhaustive ni cinq nouveaux tests API reproduits.
- Aucun finding existant marqué corrigé ou ignoré dans cette recette.

### Alertes supplémentaires de l'analyse approfondie

| Identifiant | Risque signalé |
| --- | --- |
| `lov_finding_2c6bbdf388ce8bc7` | `is_project_coordinator` permet à un compte connecté de déterminer les coordinateurs de projets privés en fournissant les identifiants d'autres personnes |
| `lov_finding_49242b9c4d5d17c6` | `can_validate_registration` permet de sonder les droits de validation d'autres personnes sur des activités/événements |
| `lov_finding_5ae8477be374db05` | Un compte exclu peut conserver la lecture d'anciens projets dont il reste propriétaire |
| `lov_finding_70c5a2c41a8cc6a9` | Le prix d'achat du matériel est envoyé dans les données de l'inventaire alors que son affichage est réservé au Bureau |
| `lov_finding_bfc33bf2c953f9b7` | Un compte suspendu peut conserver la lecture de commentaires de tâches dont il est auteur ou assigné |

Ces cinq alertes ont ensuite fait l'objet de corrections ciblées et de **33/33 contrôles API réussis**. Elles ne figurent donc plus parmi les blocages ouverts. Le décompte 159/167 reste celui de la recette initiale ; il ne constitue pas une nouvelle recette globale après correction.

## Limites restant à lever avant GO

- Tests concurrents de capacité/promotion et FIFO strict avec plusieurs demandes simultanées.
- Libération du terrain et du matériel lors d'une annulation avec ressources réellement réservées ; inventaire non certifié par ce passage.
- Essai complet d'inscription d'un nouveau compte avec confirmation e-mail, récupération de mot de passe, rapprochement d'adhésion et paiement importé.
- Parcours propriétaire/foyer/pro de partage de chiens, tampons et retrait effectif d'accès.
- Relecture RGPD/juridique complète : conservation, suppression/export des données, mineurs, consentements, versions des conditions et prestataires ; les contrôles techniques réalisés ne constituent pas une certification juridique.
- Exhaustivité des routes, clavier/lecteur d'écran et modes sombre/confort : contrôles ciblés, pas une certification de toutes les pages.
- Rejouer l'ensemble des 167 contrôles initiaux après toutes les corrections, et non seulement les séries ciblées.
- Obtenir une nouvelle analyse approfondie complète et à jour après les dernières corrections.

## Nettoyage vérifié

- Médiathèque : tous les fichiers et toutes les lignes du manifeste supprimés et vérifiés absents par le script existant.
- Parcours : 27 lignes fictives enregistrées, supprimées puis vérifiées absentes ; relations de participants et coordination supprimées.
- Alertes de recette retirées, y compris celles envoyées au Bureau par les déclencheurs ; aucun contenu de vrai membre modifié.
- Profils fictifs, fiches people, préférences, liens calendrier et rôles temporaires retirés.
- Contrôle final : zéro profil fictif, zéro fiche people, zéro rôle, zéro alerte liée à ces comptes et zéro fichier de leur namespace Documents.
- Trace conservée : `audit_logs.action = recette.lot6.cleanup`. Les utilisateurs d'authentification temporaires sont ensuite supprimés par le mécanisme de session en fin de tour.

## Suite proposée

1. Corriger L6-01 à L6-03 et L6-07/L6-08 en priorité (accès, confidentialité, garde des actions).
2. Corriger L6-04 à L6-06 (cycle d'inscription et agenda).
3. Rejouer les 167 contrôles et les parcours navigateur, puis compléter les tests concurrents et les limites métier avant nouvelle décision GO/NO-GO.
## Analyse approfondie du 11/12/2026 (couverture complète)

Analyse terminée, toutes les familles couvertes ; aucun constat sur la base, les dépendances ni les MCP. Dix avertissements (aucun critique), non corrigés :
- Bureau : se désigner gagnant d'un concours ; s'attribuer des tampons ; publier ses propres articles.
- Membre : s'attribuer des tampons de fidélité.
- Tout membre connecté : vérifier les droits d'autrui sur tâches, activités et matériel.
- Coordinateur : approuver sa propre proposition de projet ou sa propre tâche.
- Ancien lien calendrier encore lisible.

Les cinq corrections du 10/12 ne réapparaissent pas. **Décision inchangée : NO-GO** (8 blocages Lot 6 + 10 avertissements à trier).

## Reprise du 11/12/2026 : huit blocages corrigés et revérifiés

Correction en base (0099) puis recette API avec deux comptes fictifs temporaires (24/24 contrôles réussis, nettoyage vérifié, audit `recette.lot6b.cleanup`) :
- L6-01/02 : compte PENDING puis REFUSED refusé à l'inscription activité, événement et insertion directe.
- L6-03 : lecture de `budget_amount` refusée à un membre ; projets toujours lisibles sans le montant.
- L6-04 : réinscription possible après annulation.
- L6-05 : CONFIRMED → REJECTED refusé ; matrice appliquée au Bureau ; personne ne décide de sa propre inscription.
- L6-06 : demande en attente absente du flux agenda ; confirmée présente ; flux vide pour un compte radié.
- L6-07 : passage direct à « annulé » refusé ; annulation avec motif acceptée.
- L6-08 : réactivation d'une inscription annulée refusée ; confirmation depuis la liste d'attente refusée quand c'est complet ; promotion automatique toujours fonctionnelle.

### Tri initial des 10 avertissements, avant leurs corrections ciblées
| Avertissement | Verdict |
| --- | --- |
| Bureau gagnant d'un concours | Faux positif : saisie des lauréats = rôle normal du Bureau |
| Membre s'attribue des tampons | Faux positif pour les membres (modification réservée au Bureau) ; reste une écriture directe possible du total par le Bureau : risque faible réel |
| Bureau s'attribue des tampons via sa participation | Réel, désormais fermé par 0099 (insertion forcée en attente, pas de décision sur soi) ; à confirmer par une nouvelle analyse |
| Coordinateur accepte sa propre proposition | Faux positif : aucun droit gagné, il coordonne déjà le projet |
| Coordinateur valide sa propre tâche | Choix de gouvernance à trancher (petites équipes), pas une faille technique |
| Bureau publie ses propres articles | Faux positif : la publication est le rôle du Bureau |
| Droits d'autrui sur tâches / activités / matériel | Réels, faible gravité (déduction de rôles par identifiants) ; non corrigés |
| Ancien lien d'agenda | Réel, fermé par 0099 (compte non actif ⇒ flux vide) |

**Décision à cette étape : NO-GO maintenu** ; les huit blocages de recette sont levés. Les dix avertissements ont ensuite été traités dans le périmètre demandé, comme précisé ci-dessous.

## Actualisation du 12 décembre 2026 — corrections et tests réussis

### Résultats acquis

- **Huit blocages Lot 6** : corrections revérifiées par **24/24 contrôles API** le 11 décembre, avec nettoyage et trace `recette.lot6b.cleanup`.
- **Dix constats de sécurité sélectionnés** : correctifs appliqués puis marqués corrigés dans l'outil de sécurité. Le dernier signal global consigné à cette étape était de **427 tests réussis** et un build OK ; cela ne valait pas recette API individualisée de chacun de ces dix constats.
- **Quatre derniers parcours corrigés** : **10/10 contrôles API réussis** le 12 décembre avec deux comptes fictifs temporaires, l'un Bureau et l'autre adhérent ordinaire.

| Parcours | Contrôles réussis |
| --- | --- |
| Retour d'expérience projet | 2/2 : ajout refusé à un adhérent ordinaire sur un projet sans responsable ; ajout Bureau conservé |
| Émargement d'AG | 3/3 : auto-émargement Bureau refusé, y compris comme mandataire ; émargement d'un autre membre par le Bureau conservé ; adhérent ordinaire refusé |
| Liens de partage | 2/2 : auteur actif autorisé ; accès refusé après clôture de son adhésion |
| Tampons de fidélité | 3/3 : auto-attribution Bureau refusée ; ajout sur la carte d'un autre conservé ; auto-attribution d'un adhérent refusée |

### Nettoyage de cette dernière série

- Projet, tâche, AG, événement, cartes, tampons, rôle, alertes et autres lignes créées pour l'essai supprimés ; nettoyage journalisé.
- Vérification finale en lecture seule le 12 décembre : **zéro profil fictif restant et zéro fiche `people` associée** pour les deux comptes utilisés.
- Les utilisateurs d'authentification temporaires sont supprimés par le mécanisme de session en fin de tour. Aucune donnée de vrai membre n'a été modifiée.

### Limites explicites des vérifications

- Les 10 derniers contrôles exercent directement les règles de la base via l'API réelle. **Ils ne certifient pas les écrans correspondants** : ces quatre parcours n'ont pas été rejoués de bout en bout dans le navigateur.
- La série 24/24 validait les huit blocages ; la série 10/10 validait les quatre derniers parcours. **Les 167 contrôles de la recette initiale n'ont pas été intégralement rejoués après l'ensemble des corrections.**
- Les 427 tests et le build OK sont des signaux antérieurs aux tout derniers essais ciblés ; ils ne remplacent ni une nouvelle exécution globale ni une recette utilisateur.
- Aucune nouvelle analyse approfondie complète n'a confirmé l'absence d'autres constats après ces corrections. Marquer les constats sélectionnés comme corrigés ne constitue pas un test d'intrusion exhaustif.
- Restent notamment à couvrir : concurrence de capacité et promotion, libération effective des ressources réservées, inscription complète avec e-mail et rapprochement d'adhésion, parcours navigateur par rôle, accessibilité exhaustive et revue RGPD/juridique.

## Bilan GO/NO-GO actualisé

- **GO sur le périmètre des quatre derniers correctifs** : leurs 10 contrôles ciblés réussissent et les données d'essai sont nettoyées.
- **NO-GO pour la publication globale** : aucun échec nouveau n'est constaté dans cette série, mais la régression complète, les parcours navigateur associés et les limites ci-dessus ne sont pas levés.

Conditions minimales d'un nouveau GO : rejouer la recette globale après corrections, exercer les parcours concernés dans l'application avec des comptes fictifs, vérifier le nettoyage, puis actualiser l'analyse de sécurité et cette décision.

## Reprise de la recette globale — 14 décembre 2026

### Périmètre et résultats

Trois comptes fictifs temporaires ont été utilisés : un adhérent actif, un professionnel validé cumulant la qualité de particulier, et un membre du Bureau. Aucun compte ni contenu d'un membre réel n'a servi de fixture.

- **50 pages ouvertes** : 7 publiques, 26 membres et 17 Bureau ; **50 réponses HTTP 200**, aucune déconnexion inattendue, aucune erreur JavaScript et aucun débordement horizontal mesuré.
- **Adhérent** : accueil chargé, « Plus tard » persistant après rechargement, chien créé par le formulaire, première étape disparue après ajout, foyer relu, inscription PENDING complète et demande retrouvée dans Mes participations.
- **Projet coordinateur** : aucun onglet Budget, étape créée, tâche liée créée, panneau latéral ouvert sans quitter le projet, commentaire créé/corrigé avec mention « modifié », carte synthétique et détaillée relues.
- **Bureau** : demande confirmée depuis la file, budget 100 € et dépense 120 € relus avec dépassement, guide archivé puis restauré, console et synthèses chargées.
- **Professionnel** : espace et chiens accompagnés accessibles, aucun raccourci ni accès à la Console Bureau, qualité particulier conservée.
- **Mobile 390 × 844** : accueil, foyer, projet et calendrier sans débordement ; captures vérifiées. Le mode sombre et le commentaire modifié ont également été contrôlés visuellement.
- **API réelle** : 35 réussites automatiques sur 38 contrôles principaux, plus trois comportements confirmés séparément après correction des lectures du script. Il ne s'agit pas de trois défauts applicatifs : confirmation d'une ancienne inscription déjà annulée correctement refusée, promotion relue sur le mauvais utilisateur par le script, notification recherchée sous le mauvais type (`REGISTRATION_PROMOTED` étant le type réel).
- **Comptes inactifs** : **11/11 contrôles PENDING** et **11/11 contrôles REFUSED** ; aucune lecture interne, inscription, donnée financière ou fonction Bureau accessible.
- **Médiathèque** : **42/42 contrôles PENDING** et **47/47 contrôles ACTIVE**, fichiers et droits parents compris.
- **Concurrence** : deux inscriptions simultanées pour une capacité de 1 donnent exactement une confirmation et une liste d'attente ; lecture finale cohérente.
- **Ressources** : matériel libéré lors de l'annulation ; terrain réellement réservé libéré, retour `terrain_released` positif et réservation passée à CANCELLED (**3/3 contrôles terrain**).
- **Régressions locales** : **427 tests réussis dans 63 fichiers** ; dernier signal de compilation : **build OK**.

Les autres contrôles API couvrent notamment : confidentialité visiteur/membre, budget refusé à la source au coordinateur, absence d'auto-attribution Bureau, protection des coordonnées et alertes, transitions invalides refusées, absence d'auto-décision, iCal privé/no-store, PENDING non confirmé, réinscription, capacité, motif d'annulation obligatoire, modération/restauration, publication directe refusée, prix matériel réservé au Bureau et rotation/révocation du lien agenda.

### Nettoyage vérifié

- Suppression par identifiants exacts des projets, activités, événement, tâche, étape, commentaire, guide, inventaire et historique de stock, finance, réservations matériel et terrain, participations, foyer, chien, cartes et tampons fictifs.
- Suppression des alertes, liens agenda, préférences, rôles, qualité professionnelle temporaire, profils et fiches `people` des trois comptes.
- Contrôle final : **0 reste dans les neuf familles vérifiées** (comptes liés, activités, chiens/foyer, éditorial, événements, opérations, people, profils, projets) et **0 fichier fictif restant** parmi les huit chemins de la médiathèque.
- Une première tentative de nettoyage a été refusée par la clé étrangère de l'historique de stock ; l'historique fictif a été retiré puis toute la procédure a réussi. Aucune donnée réelle n'était visée.
- Trace unique conservée : `audit_logs.action = recette.lot6global.cleanup`. Les utilisateurs d'authentification temporaires sont supprimés par le mécanisme de session en fin de tour.

### Limites qui maintiennent le NO-GO publication

- Cette reprise est une **nouvelle couverture globale**, pas l'exécution littérale du même script de 167 contrôles ; elle ne doit donc pas être présentée comme « 167/167 ».
- Création complète d'un compte avec confirmation e-mail, récupération du mot de passe, rapprochement d'adhésion et paiement importé non exercés de bout en bout.
- Partage propriétaire/foyer/professionnel d'un chien et retrait effectif d'accès non rejoués intégralement dans les écrans ; les contrôles ciblés antérieurs restent valables pour leur seul périmètre.
- Pas de certification exhaustive clavier/lecteur d'écran sur toutes les pages, ni de certification juridique RGPD/CGU/CGV.
- Aucune nouvelle analyse approfondie de sécurité n'a été lancée dans cette reprise ; les derniers changements doivent encore être relus par cet outil.

### Décision et suite

- **GO technique sur le périmètre effectivement testé**, sans nouveau blocage confirmé.
- **NO-GO pour la mise en ligne tant que les limites ci-dessus restent ouvertes.**
- Suite : 1) parcours compte/e-mail/adhésion ; 2) partage et retrait d'accès chien ; 3) accessibilité et revue juridique ; 4) nouvelle analyse approfondie, corrections éventuelles et décision finale.
