# src/components

- Dialogues et panneaux pilotés par un état : le retour du focus passe par `useReturnFocus`/`OpenerCapture` dans `ui/dialog` et `ui/sheet`. Pourquoi : Radix ne rend le focus qu'à un déclencheur déclaré.
