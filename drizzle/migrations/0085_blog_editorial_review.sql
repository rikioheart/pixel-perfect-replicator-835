ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS review_note text, ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

CREATE OR REPLACE FUNCTION public.guard_blog_publication()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE me uuid := auth.uid(); asset text;
BEGIN
 IF me IS NULL THEN RETURN NEW; END IF;
 IF NEW.status NOT IN ('DRAFT','IN_REVIEW','PUBLISHED','ARCHIVED') THEN RAISE EXCEPTION 'Statut d’article inconnu.'; END IF;
 IF NOT public.is_bureau(me) THEN
  IF TG_OP='INSERT' AND (NEW.status<>'DRAFT' OR NEW.published_at IS NOT NULL OR NEW.review_note IS NOT NULL) THEN RAISE EXCEPTION 'La publication est validée par le Bureau.'; END IF;
  IF TG_OP='UPDATE' THEN
   IF OLD.status NOT IN ('DRAFT','IN_REVIEW') OR NEW.status NOT IN ('DRAFT','IN_REVIEW')
      OR NEW.published_at IS DISTINCT FROM OLD.published_at OR NEW.author_id IS DISTINCT FROM OLD.author_id
      OR NEW.review_note IS DISTINCT FROM OLD.review_note THEN
     RAISE EXCEPTION 'La publication est validée par le Bureau.'; END IF;
   IF OLD.status='IN_REVIEW' AND (NEW.title,NEW.excerpt,NEW.content,NEW.cover_url,NEW.attachment_path) IS DISTINCT FROM (OLD.title,OLD.excerpt,OLD.content,OLD.cover_url,OLD.attachment_path) THEN
     RAISE EXCEPTION 'Retirez l’article de la relecture pour le modifier.'; END IF;
   IF NEW.status='IN_REVIEW' AND OLD.status='DRAFT' THEN NEW.submitted_at := now(); END IF;
  END IF;
 END IF;
 FOREACH asset IN ARRAY ARRAY[NEW.cover_url,NEW.attachment_path] LOOP
  IF asset IS NOT NULL AND asset<>'' AND asset !~ '^https?://' AND NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='blog-media' AND o.name=asset AND o.owner_id=NEW.author_id::text) THEN RAISE EXCEPTION 'Le fichier doit appartenir à l’auteur de cet article.'; END IF;
 END LOOP;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.notify_blog_review()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
 IF NEW.status='IN_REVIEW' THEN
  PERFORM public.notify_bureau_members(NEW.author_id,'BLOG_REVIEW','Article à relire','« '||NEW.title||' » attend votre relecture.','blog_post',NEW.id,'/blog');
 ELSIF OLD.status='IN_REVIEW' AND NEW.author_id IS NOT NULL AND NEW.author_id IS DISTINCT FROM auth.uid() THEN
  IF NEW.status='PUBLISHED' THEN
   PERFORM public.notify_member(NEW.author_id,auth.uid(),'BLOG_REVIEW','Votre article est publié','Merci ! « '||NEW.title||' » est maintenant dans le Journal.','blog_post',NEW.id,'/blog');
  ELSIF NEW.status='DRAFT' THEN
   PERFORM public.notify_member(NEW.author_id,auth.uid(),'BLOG_REVIEW','Votre article revient avec des suggestions','Le Bureau vous propose quelques retouches sur « '||NEW.title||' ».','blog_post',NEW.id,'/blog');
  END IF;
 END IF;
 RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.notify_blog_review() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS notify_blog_review ON public.blog_posts;
CREATE TRIGGER notify_blog_review AFTER UPDATE OF status ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.notify_blog_review();