# Accès du responsable — 18 décembre 2026

Le responsable actif d’une communication accède à celle-ci depuis la page Communication existante. Aucun accès au Bureau ni aux objets liés n’est accordé. Les accès préexistants des équipes de projet sont conservés.

## Vérifications

- API réelle, compte temporaire hors Bureau et hors équipe : 11 contrôles réussis (lecture propre, autre communication masquée, projet privé masqué, modification du brouillon, autre modification interdite, responsable et projet non modifiables, validation et publication interdites, soumission autorisée, retrait de lecture en PENDING).
- Navigateur 1280×1800 et 390×1800 : ouverture, modification et enregistrement ; autre communication et commandes Bureau absentes.
- 446 tests existants réussis ; compilation sans erreur.
- Deux communications et un projet fictifs, profil, personne associative et alertes de recette supprimés. Trace `recette.communication-responsible.cleanup`. Compte d’authentification temporaire retiré automatiquement à la fin de session.

## Limites et décisions

- Publication, parcours complet de notification au responsable et régression avec un compte équipe/Bureau non rejoués dans cette recette ; droits existants conservés.
- Rattachement des paiements après « payé » : précision demandée sur le caractère facultatif/obligatoire. Aucune modification financière dans ce changement.
- Pas de liste des valideurs ; aides Paramètres approuvées ; aucun nouveau bloc dépliant hors Paramètres.
- Rien publié.
