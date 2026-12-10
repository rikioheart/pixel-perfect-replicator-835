# Correction des cinq alertes sélectionnées — 10 décembre 2026

## Périmètre

Uniquement les cinq alertes demandées ; aucun autre finding corrigé ou ignoré.
Le NO-GO du Lot 6 reste applicable aux huit blocages reproduits dans sa recette.

## Corrections

| Alerte | Correction et vérification |
| --- | --- |
| `lov_finding_2c6bbdf388ce8bc7` | `is_project_coordinator` ne répond plus pour une autre identité lorsque la session est présente. Coordinateur : propre responsabilité vraie ; autre identité fausse ; anonyme refusé. |
| `lov_finding_49242b9c4d5d17c6` | `can_validate_registration` applique la même liaison à la session. Vérifié sur activité et événement, avec maintien du contrôle de ses propres droits pour référent et Bureau. Les notifications existantes restent inchangées. |
| `lov_finding_5ae8477be374db05` | `can_view_project` et `projects_select` exigent une adhésion ACTIVE hors Bureau, même pour propriétaire ou membre du projet. Propriétaire fictif d'un projet terminé : lecture autorisée ACTIVE, refusée EXCLUDED et SUSPENDED. |
| `lov_finding_70c5a2c41a8cc6a9` | SELECT direct du prix d'achat retiré à authenticated/anon ; colonnes opérationnelles conservées. `inventory_purchase_prices` ne retourne les prix qu'au Bureau. Page Inventaire : projection explicite, enrichissement réservé au Bureau, cache par compte et rôle. API : prix 123,45 € refusé au membre et conservé pour Bureau. |
| `lov_finding_bfc33bf2c953f9b7` | Pour une tâche rattachée à un projet, la discussion suit désormais l'accès au projet et exige une adhésion ACTIVE hors Bureau. L'auteur n'a plus de raccourci dans `comments_select` qui contourne le parent. Messages de l'auteur et du Bureau inaccessibles au membre exclu/suspendu ; accès Bureau conservé. |

## Préservation des parcours

- Migrations 0097 et 0098 appliquées par le chemin existant, sans suppression de données.
- `projects_select` reste une condition directe : une consultation du projet par fonction dans la politique SELECT empêchait son retour immédiat lors de l'INSERT. Correction vérifiée par création de projet avec retour d'identifiant.
- Les refus de préparation liés à l'auteur d'un commentaire et au SELECT du prix lors d'un INSERT RETURNING ont été corrigés dans le script d'essai, sans assouplir les permissions.
- Aucune nouvelle page ni table ; seul un accès filtré au champ de prix de l'inventaire existant est ajouté.

## Vérifications

- Script conservé : `scripts/rls/selected-responsibility-security.py` ; sessions privées et preuves détaillées seulement sous `/tmp/browser/security-five/`.
- **33/33 contrôles API réussis** : 17 en état ACTIVE, 8 après EXCLUDED, 8 après SUSPENDED.
- **427/427 tests automatiques réussis** dans 63 fichiers.
- Navigateur avec identités fictives vérifiées : matériel visible sans prix pour membre ; prix affiché et modification ouverte pour Bureau ; aucune erreur JavaScript. Captures d'élément relues.
- Compilation automatique : build OK ; `git diff --check` réussi.
- Contrôle rapide : aucune alerte, sans analyse approfondie du code. Une nouvelle analyse approfondie reste recommandée pour confirmer les cinq corrections ; elle n'a pas été lancée dans ce périmètre de correction.

## Nettoyage

- Neuf lignes fictives finales, dont un projet de diagnostic, supprimées puis vérifiées absentes par identifiant ; préparations partielles nettoyées au fil des reprises.
- Alertes émises par les comptes fictifs retirées ; profils, fiches people, rôles, préférences et liens calendrier fictifs nettoyés.
- Vérification finale : zéro profil, fiche people, rôle et alerte des deux comptes restants.
- Trace : `audit_logs.action = recette.selected_security.cleanup`.
- Utilisateurs d'authentification temporaires gérés par la session Lovable en fin de tour.

## Bilan

Les cinq alertes sélectionnées peuvent être marquées corrigées. Les autres alertes et les huit blocages du Lot 6 restent hors périmètre ; rien n'est publié et le **NO-GO global est maintenu**.