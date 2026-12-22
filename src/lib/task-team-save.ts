import { supabase } from "@/integrations/supabase/client";
import { explainDbError } from "./task-lifecycle";
import { taskTeamChanges } from "./task-team";

/**
 * Écriture unique des « autres personnes affectées » pour toutes les fiches de tâche.
 * Le responsable principal est enregistré avec la tâche (assigned_user_id).
 * Renvoie un message d'erreur lisible, ou null.
 */
export async function saveTaskTeam(taskId: string, current: string[], primary: string | null, others: string[]): Promise<string | null> {
  const { add, remove } = taskTeamChanges(current, primary, others);
  if (remove.length) {
    const { error } = await supabase.from("task_assignees").delete().eq("task_id", taskId).in("user_id", remove);
    if (error) return explainDbError(error);
  }
  if (add.length) {
    const { error } = await supabase.from("task_assignees").insert(add.map((user_id) => ({ task_id: taskId, user_id })));
    if (error) return explainDbError(error);
  }
  return null;
}
