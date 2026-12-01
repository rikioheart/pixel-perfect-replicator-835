import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { buildIcsFeed } from "@/lib/calendar-export";
import { publicKeyFetch } from "@/lib/public-key-fetch";
import type { Database } from "@/integrations/supabase/types";

/**
 * Flux agenda personnel (abonnement iCal). Le lien secret est l'identifiant : la base ne stocke que son empreinte,
 * renvoie uniquement les rendez-vous de son titulaire (titre, dates, lieu), jamais d'autre participant ni note.
 */
export const Route = createFileRoute("/api/public/calendar/$token")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const token = params.token.replace(/\.ics$/, "");
        if (!/^[0-9a-f]{48}$/.test(token)) return new Response("Not found", { status: 404 });
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) return new Response("Unavailable", { status: 503 });
        const sb = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: publicKeyFetch(key) },
        });
        const { data, error } = await sb.rpc("calendar_feed_items", { _token: token });
        if (error) return new Response("Unavailable", { status: 503 });
        const origin = new URL(request.url).origin;
        const body = buildIcsFeed((data ?? []).map((r) => ({
          uid: r.uid, title: r.title, start: r.start_at, end: r.end_at, location: r.location,
          url: `${origin}${r.link}`, cancelled: r.cancelled, updatedAt: r.updated_at,
        })));
        return new Response(body, {
          headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" },
        });
      },
    },
  },
});
