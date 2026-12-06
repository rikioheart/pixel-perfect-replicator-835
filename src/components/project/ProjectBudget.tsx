import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSensitiveRights } from '@/lib/permissions';
import { budgetState, euros } from '@/lib/project-budget';
import { safeEditorialUrl } from '@/lib/editorial';
import { humanizeError } from '@/lib/user-messages';
import { ENTITY_ICON } from '@/lib/entity-icons';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';

export function ProjectBudget({ projectId }: { projectId: string }) {
  const { user } = useAuth();
  const rights = useSensitiveRights();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const summary = useQuery({ queryKey:['project-budget',user?.id,projectId], enabled:rights.viewGlobal, queryFn:async()=>{
    const {data,error}=await supabase.rpc('project_budget_summary',{_project:projectId});
    if(error) throw error; return data?.[0] ?? null;
  }});
  const entries=useQuery({queryKey:['project-budget-entries',user?.id,projectId],enabled:rights.viewGlobal,queryFn:async()=>{
    const {data,error}=await supabase.from('finance_entries').select('id,entry_date,direction,amount,status,description,receipt_url').eq('project_id',projectId).order('entry_date',{ascending:false});
    if(error) throw error; return data ?? [];
  }});
  const save=useMutation({mutationFn:async()=>{
    const value=(draft ?? String(summary.data?.budget ?? '')).trim();
    const amount=value ? Number(value.replace(',','.')) : null;
    if(amount !== null && (!Number.isFinite(amount) || amount<0)) throw new Error('Indiquez un montant positif ou laissez le budget vide.');
    const {error}=await supabase.from('projects').update({budget_amount:amount}).eq('id',projectId).select('id').single();
    if(error) throw error;
  },onSuccess:()=>{setDraft(null);toast.success('Budget prévu enregistré.');for(const key of ['project-budget','project','notifications']) void qc.invalidateQueries({queryKey:[key]});},onError:e=>toast.error(humanizeError(e))});
  if(!rights.viewGlobal) return null;
  if(summary.isPending) return <p role="status">Chargement du budget…</p>;
  if(summary.isError || entries.isError) return <div role="alert"><p>Le suivi budgétaire est indisponible.</p><Button variant="outline" onClick={()=>{void summary.refetch();void entries.refetch();}}>Réessayer</Button></div>;
  const s=summary.data;
  if(!s) return <EmptyState art="none" title="Budget indisponible" message="Vérifiez vos droits financiers auprès du Bureau." />;
  const state=budgetState(s.budget,s.expenses,s.revenues);
  const Icon=ENTITY_ICON.budget;
  return <section className="space-y-4" aria-label="Budget du projet">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg"><Icon className="size-5" aria-hidden />Budget du projet</h2>
      <Button asChild variant="outline" size="sm"><Link to="/admin/suivi-financier" search={{projectId}}>Gérer les écritures</Link></Button></div>
    {rights.update ? <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();save.mutate();}}><div className="space-y-1"><Label htmlFor="project-budget-amount">Budget de dépenses prévu (€)</Label><Input id="project-budget-amount" inputMode="decimal" placeholder="Non défini" value={draft ?? String(s.budget ?? '')} onChange={e=>setDraft(e.target.value)} /></div><Button type="submit" disabled={save.isPending}>Enregistrer le budget</Button></form> : null}
    <dl className="grid gap-4 sm:grid-cols-3">{[['Budget prévu',s.budget === null ? 'Non défini' : euros(s.budget)],['Dépenses suivies',euros(s.expenses)],['Recettes suivies',euros(s.revenues)]].map(([label,value])=><div key={label} className="border-l-2 border-border pl-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-semibold">{value}</dd></div>)}</dl>
    {state.percent!==null ? <div className="space-y-2"><Progress value={Math.min(state.percent,100)} aria-label={`Budget consommé : ${state.percent} %`} /><p role={state.over ? 'status' : undefined} className="text-sm">{state.over ? `Budget dépassé de ${euros(Math.abs(state.remaining ?? 0))}. Le Bureau est alerté.` : `${euros(state.remaining ?? 0)} de budget disponible.`}</p></div> : null}
    <p className="text-xs text-muted-foreground">Dépenses et recettes du suivi opérationnel, y compris à payer ou à recevoir, hors écritures annulées. Les remboursements et répartitions restent séparés.</p>
    {entries.isPending ? <p role="status">Chargement des écritures…</p> : entries.data?.length ? <ul className="divide-y divide-border">{entries.data.map(e=>{
      const url=e.receipt_url ? safeEditorialUrl(e.receipt_url) : null;
      return <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><div className="min-w-0 flex-1"><p className="break-words text-sm">{e.description || (e.direction==='DEPENSE'?'Dépense':'Recette')}</p><p className="text-xs text-muted-foreground">{e.entry_date} · {e.status==='ANNULE'?'Annulée':e.direction==='DEPENSE'?'Dépense':'Recette'}</p></div><span className="text-sm font-semibold">{euros(e.amount)}</span>{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Justificatif</a> : <span className="text-xs text-muted-foreground">Sans justificatif</span>}</li>;
    })}</ul> : <EmptyState art="none" title="Aucune écriture pour ce projet" message="Dans le grand livre, associez une dépense ou une recette à ce projet ; son justificatif restera accessible ici." action={<Button asChild variant="outline"><Link to="/admin/suivi-financier" search={{projectId}}>Ouvrir le grand livre</Link></Button>} />}
  </section>;
}
