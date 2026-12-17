# src/components

- Dialogues et panneaux pilotés par un état : le retour du focus passe par `useReturnFocus`/`OpenerCapture` dans `ui/dialog` et `ui/sheet`. Pourquoi : Radix ne rend le focus qu'à un déclencheur déclaré.
- Liens entre fiches : `EntityLinks` (référent, projet, événement, tâches reliées) pour activité/événement/formation/idée ; la tâche porte activity_id/event_id/formation_id (rubrique « Relier à » de TaskPanel). Contacts sans compte d'un projet : `ProjectContacts` + project_contacts_list (nom, structure, rôle seulement), jamais project_members. Écriture Bureau, gardée par déclencheurs. Pourquoi : un contact n'obtient aucun accès, un référent n'est jamais auto-désigné.
- Référent pro d'un chien côté Bureau : uniquement via bureau_set_dog_referent (habilitation dogs.read_sensitive, pro validé, jamais soi-même, alerte au propriétaire, audit). Pourquoi : être référent ouvre la vue du chien au pro.
