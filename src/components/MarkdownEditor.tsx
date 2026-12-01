import { useRef } from "react";
import { Bold, Italic, List, Heading2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MarkdownContent } from "@/components/MarkdownContent";

export function MarkdownEditor({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const format = (before: string, after = "") => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    onChange(value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end));
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + before.length, end + before.length); });
  };
  return (
    <Tabs defaultValue="write">
      <TabsList><TabsTrigger value="write">Écrire</TabsTrigger><TabsTrigger value="preview">Aperçu</TabsTrigger></TabsList>
      <TabsContent value="write" className="space-y-2">
        <div role="toolbar" aria-label="Mise en forme" className="flex gap-1">
          <Button type="button" size="icon" variant="ghost" title="Gras" aria-label="Gras" onClick={() => format("**", "**")}><Bold className="size-4" /></Button>
          <Button type="button" size="icon" variant="ghost" title="Italique" aria-label="Italique" onClick={() => format("*", "*")}><Italic className="size-4" /></Button>
          <Button type="button" size="icon" variant="ghost" title="Titre" aria-label="Titre" onClick={() => format("\n## ")}><Heading2 className="size-4" /></Button>
          <Button type="button" size="icon" variant="ghost" title="Liste" aria-label="Liste" onClick={() => format("\n- ")}><List className="size-4" /></Button>
        </div>
        <Textarea ref={ref} id={id} rows={10} value={value} onChange={(e) => onChange(e.target.value)} />
      </TabsContent>
      <TabsContent value="preview" className="min-h-48 py-3"><MarkdownContent content={value} /></TabsContent>
    </Tabs>
  );
}