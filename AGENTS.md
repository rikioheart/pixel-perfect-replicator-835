<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- `people` is the associative person, with or without account; profiles and membership/household/project/participation links use person_id filled from user_id, separating identity from authentication.
- Schéma : uniquement via l'outil de migration (drizzle/migrations) ; supabase/migrations est un historique figé ; ne jamais écrire drizzle/schema.ts, ni rejouer/supprimer une migration sans comparer au schéma réel. Pourquoi : un seul chemin de migration.

## Sécurité (A10)
- Reuse input guards to prevent injection/escalation.
- Fonctions internes (fidélité, notifications, rappels) : EXECUTE retiré à anon/authenticated ; seuls déclencheurs et service_role les appellent. Pourquoi : empêcher l'attribution forgée de tampons ou notifications.
- Type et statut d'adhésion modifiables uniquement par le Bureau (trigger guard_profile_membership) ; is_professional exige ACTIVE. Pourquoi : aucune auto-escalade de rôle.
- Accès Bureau aux dossiers chiens = is_bureau ET permission dogs.read_sensitive. Pourquoi : Bureau ≠ accès illimité.
- Partage de dossier chien uniquement via share_dog_access(_many)/update_dog_access/revoke_dog_access (droit vérifié avant tout, sous-ensemble des droits du donneur, contexte obligatoire, réduction et révocation en cascade via source_access_id, retrait de l'accord référent ⇒ suivi retiré des accès dérivés, alerte DOG_SHARED par déclencheur, journal audit_logs). Pourquoi : partage multi-pros traçable sans escalade.
- Sensibilité à 3 niveaux PUBLIC/INTERNE/SENSIBLE (colonne sensitivity) ; jamais de lien public sur un document BUREAU ou SENSIBLE. Pourquoi : modèle unique de confidentialité.
- Comptes non validés (PENDING/REFUSED) : aucune lecture interne ; can_view_project/can_view_event/can_view_document exigent is_active_member hors Bureau, propriétaire, équipe, assigné ou auteur, et servent aux politiques, à global_search et entity_peek. Pourquoi : une seule règle de visibilité, critère GO n°1.
- Commentaires lisibles exactement comme l'objet parent (can_view_comment_target) ; réservations terrain lisibles par les seules personnes concernées, créneaux libres/occupés via terrain_busy_slots, chevauchement refusé par la base.
- Tests RLS : script API réel avec comptes d'essai, jamais seulement l'interface.
- pro_details.pro_status separates professional quality from membership: active members may request PENDING; Bureau validates others via decide_professional_quality. Partnership fields stay Bureau-only. profile_contacts requires owner consent and matching representative scope. user_roles blocks self-grant/revoke and keeps the last ADMIN_BUREAU. Why: no self-escalation or assumed consent.
- Member pickers read picker_people() (active members, same visibility as profiles, qualities array computed from roles, membership type and active functions); never classify people from a text label. Quick contacts from « Créer » are Bureau-only rows in people (contact_type, organization), partners or mairies, never accounts. Why: one person can hold several qualities; contacts never become identities by themselves.
- Rights use has_permission and my_permission_codes: REVOKE wins, pro-only grants stay gated, no Bureau UI bypass; override self-edits are blocked and audited. Contact pickers refresh after creation and member caches are account-scoped. Why: consistent rights and visible data.
- Chiens : la table dogs n'est lue en direct que par le propriétaire/foyer ; Bureau via bureau_dogs() (rubriques privées masquées, retrait personnel via profiles.hide_sensitive_dogs), pros via get_pro_dogs() (accès partagé + vue opérationnelle can_view_dog_operational).
- Tampons manuels uniquement via award_manual_stamp (pro validé, particulier à l'adhésion ACTIVE, Bureau notifié, clé manual_key unique ; qr_code unique). Pourquoi : traçabilité et anti-doublon.

## Métier (A11–A13)
- Responsabilités contextuelles : member_functions.scope_type/scope_id, is_project_coordinator (rôle projet OWNER/COORDINATOR) et has_scoped_permission (rôle global ∪ coordination ∪ délégation active). Pourquoi : un coordinateur n'est jamais admin global.
- Tâches : valider, rouvrir ou archiver = task_validator (Bureau, coordinateur du projet, ou créateur d'une tâche hors projet confiée à autrui), imposé par le déclencheur guard_task_lifecycle ; le contributeur soumet (PENDING_VALIDATION). Propositions d'aide (contributions) acceptées par le Bureau ou le coordinateur, jamais auto-affectées. Pourquoi : la validation reste humaine et cloisonnée au projet.
- Délégations uniquement via create_delegation/revoke_delegation (droit possédé, périmètre précis, fin ≤ 365 j, pas de re-délégation, audit). Pourquoi : aucune auto-escalade.
- Terrain: DRAFT/PENDING/CHANGES_REQUESTED/APPROVED/REFUSED/CANCELLED; a_guard restricts decisions to Bureau and requester edits to draft/changes, b_check prevents pending/approved overlaps. GRATUIT/LOCATION never computes prices, separating booking and billing.
- Indicateurs chien (dog_indicators) : 4 familles VERT/JAUNE/BLEU/NOIR, libellé obligatoire, jamais une note ; lisibles en vue opérationnelle. Pourquoi : adapter l'environnement, pas juger.
- Fiches contextuelles via entity_peek(type,id) (champs autorisés + can_open) et le composant EntityPeek. Pourquoi : une seule source filtrée pour toutes les fenêtres.
- Recherche et notifications : les fonctions de lecture filtrent côté base selon les droits, et les notifications métier sont émises par déclencheur plutôt que par l'interface.
- Calendrier : agrège les tables métier (RLS) sans table calendrier. Pourquoi : aucune donnée dupliquée.
- Réponses aux formulaires uniquement via submit_form_response ; un e-mail identique crée un rapprochement TO_REVIEW, jamais une personne. Pourquoi : pas de doublon ni d'identité présumée.
- Finances : finance_entries = suivi opérationnel, jamais comptabilité ; écriture Bureau + finance.update, audit par trigger.
- HelloAsso : uniquement via import_helloasso_membership (idempotent sur source+external_id, ambiguïté ⇒ integration_events TO_REVIEW, journal systématique).
- IA : les serveurs IA lisent les données avec la session de l'utilisateur (RLS), jamais en admin ; propositions validées tracées dans ai_suggestions. Pourquoi : l'IA ne voit que ce que l'utilisateur voit.
- External links use documents (URL, context, sensitivity, service) and ExternalLinks; embedded mode in tasks/reservations/formations. can_add_context_resource controls additions; SENSIBLE is Bureau-only. No sync: links work without APIs.

- One dog file (DogFilePanel: profile, indicators, journal, pros) opened from home and foyer; DogProfiles lists/creates dogs on foyer only. Why: a single place per dog, no duplicate management.
- Manual stamps: pros scan from espace-pro, Bureau validators from /loyalty (PassAccessPanel). Validator = is_pass_validator (pro ACTIVE, or Bureau with pass_access.validator_at); stamp target = can_receive_stamps (ACTIVE + particulier or activated personal pass); pass_access written only via set_personal_pass/set_pass_validator. Why: one validation form per role, DB-enforced, no self-escalation.

- PublicPartnerDirectory uses list_public_pros/get_public_pro_page with safe HTTP(S) links, no WordPress merge. Why: honor publication choices.

- Public UI uses PublicHeader/Footer, PublicPageIntro and scoped styles. Keep auth/private layouts independent to prevent regressions.
- PublicSeo sets leaf canonicals; sitemap lists editorial routes only, never private/token URLs.
- Beta test accounts are checked by scripts/rls/beta-accounts-access.py against the real API with sessions minted by `lovable auth-session`; the script refuses any other account and reverts or gates writes. Why: role-isolation tests without touching real members.
- Recette : tests sur la base de production avec des comptes de test temporaires créés par l'outil de session Lovable, lecture seule par défaut, traces (alertes, fiche people) supprimées et nettoyage journalisé dans audit_logs. Pourquoi : pas d'environnement séparé, aucune donnée de membre ne doit être touchée.
- Registrations: lifecycle PENDING/CONFIRMED/WAITLIST/REJECTED/CANCELLED; only register_participation inserts, members only cancel (never delete), validators = can_validate_registration (Bureau, referent, creator); waitlist promotion and alerts by triggers; target cancellation only via cancel_activity_or_event. Why: one DB-enforced lifecycle.
- iCal feed: /api/public/calendar/<token>.ics via calendar_feed_items (anon, token hash only, owner's own items, stable UIDs). Material requests: inventory_reservations linked to project/activity/event/task; non-coordinators get REQUESTED, Bureau decides.
