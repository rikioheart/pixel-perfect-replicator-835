import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ENTITY_ICON } from '@/lib/entity-icons';
import { Button } from '@/components/ui/button';
import { ProjectEquipment } from '@/components/ProjectEquipment';

/** Every task surface reads context through the caller's RLS, never through a privileged projection. */
export function TaskContextLinks({ taskId }: { taskId: string }) {
  const { user } = useAuth();
  const context = useQuery({ queryKey: ['task-context',user?.id,taskId], enabled: Boolean(user), queryFn: async () => {
    const { data, error } = await supabase.from('tasks').select('project_id,guide_id,milestone_id,projects(title),help_guides(id,title,status),project_milestones(id,title)').eq('id',taskId).maybeSingle();
    if(error) throw error;
    return data;
  }});
  const c = context.data;
  const ProjectIcon = ENTITY_ICON.project, StepIcon = ENTITY_ICON.milestone, GuideIcon = ENTITY_ICON.guide, MaterialIcon = ENTITY_ICON.material;
  return <div className="space-y-2">
    <nav aria-label="Contexte de la tâche" className="flex flex-wrap gap-2">
      {c?.project_id && c.projects ? <Button asChild variant="outline" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal text-left"><Link to="/projects/$projectId" params={{projectId:c.project_id}}><ProjectIcon className="size-4 shrink-0" aria-hidden />{c.projects.title}</Link></Button> : null}
      {c?.project_id && c.project_milestones ? <Button asChild variant="outline" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal text-left"><Link to="/projects/$projectId" params={{projectId:c.project_id}} search={{tache:taskId,etape:c.project_milestones.id}}><StepIcon className="size-4 shrink-0" aria-hidden />{c.project_milestones.title}</Link></Button> : null}
      {c?.help_guides?.status === 'PUBLISHED' ? <Button asChild variant="outline" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal text-left"><Link to="/help" search={{guide:c.help_guides.id}}><GuideIcon className="size-4 shrink-0" aria-hidden />{c.help_guides.title}</Link></Button> : null}
    </nav>
    {context.isError ? <p role="alert" className="text-xs text-destructive">Les liens de cette tâche sont indisponibles.</p> : null}
    <details><summary className="flex cursor-pointer items-center gap-2 text-sm text-primary"><MaterialIcon className="size-4" aria-hidden />Matériel de cette tâche</summary><div className="pt-3"><ProjectEquipment taskId={taskId} title="Matériel de la tâche" /></div></details>
  </div>;
}
