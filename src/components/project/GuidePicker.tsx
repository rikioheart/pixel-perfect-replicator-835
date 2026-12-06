import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ENTITY_ICON } from '@/lib/entity-icons';

export function GuidePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { user } = useAuth();
  const guides = useQuery({ queryKey: ['published-guide-picker', user?.id], enabled: Boolean(user), queryFn: async () => {
    const { data, error } = await supabase.from('help_guides').select('id,title').eq('status','PUBLISHED').order('title');
    if (error) throw error;
    return data ?? [];
  }});
  const Icon = ENTITY_ICON.guide;
  return <div className="space-y-1">
    <Label htmlFor="task-guide" className="flex items-center gap-2"><Icon className="size-4" aria-hidden />Guide utile</Label>
    <Select value={value || '__none'} onValueChange={(v) => onChange(v === '__none' ? '' : v)} disabled={guides.isPending || guides.isError}>
      <SelectTrigger id="task-guide"><SelectValue placeholder="Sans guide" /></SelectTrigger>
      <SelectContent><SelectItem value="__none">Sans guide</SelectItem>
        {value && !guides.data?.some(g => g.id === value) ? <SelectItem value={value} disabled>Guide indisponible</SelectItem> : null}
        {guides.data?.map(g => <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>)}
      </SelectContent>
    </Select>
    {guides.isError ? <p role="alert" className="text-xs text-destructive">Les guides n’ont pas pu être chargés.</p> : null}
  </div>;
}
