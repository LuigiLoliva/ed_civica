import type { Metadata } from "next";
import Link from "next/link";

import { ArticleDashboard } from "@/components/admin/ArticleDashboard";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listAdminTopics } from "@/lib/articles/admin-store";
import { getCurrentProfile, isAdmin, isSupabaseConfigured } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard admin",
};

const sections = [
  {
    href: "/admin",
    title: "Articoli",
    description: "Bozze, revisione e pubblicazione (sotto).",
    adminOnly: false,
  },
  {
    href: "/admin/argomenti",
    title: "Argomenti",
    description: "Categorie del blog.",
    adminOnly: true,
  },
  {
    href: "/admin/utenti",
    title: "Utenti",
    description: "Ruoli docenti e studenti (stub).",
    adminOnly: true,
  },
  {
    href: "/admin/commenti",
    title: "Commenti",
    description: "Moderazione e segnalazioni (Fase 4).",
    adminOnly: true,
  },
  {
    href: "/admin/quiz",
    title: "Quiz",
    description: "Editor quiz e seed da revisionare (Fase 5).",
    adminOnly: true,
  },
  {
    href: "/admin/impostazioni",
    title: "Impostazioni",
    description: "Nome sito, scuola, footer, logo e moderazione.",
    adminOnly: true,
  },
] as const;

export default async function AdminDashboardPage() {
  const profile = await getCurrentProfile();
  const admin = isAdmin(profile);
  const useSupabase = isSupabaseConfigured() && Boolean(profile);
  const topics = useSupabase ? await listAdminTopics() : undefined;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {sections
          .filter((section) => admin || !section.adminOnly || !profile)
          .map((section) => (
            <Card
              key={section.title}
              className="transition-colors hover:border-primary/40"
            >
              <CardHeader>
                <CardTitle className="font-heading text-lg">
                  <Link href={section.href} className="hover:text-primary">
                    {section.title}
                  </Link>
                </CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
      </div>

      {!profile ? (
        <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
          Supabase non configurato: usa il selettore ruolo demo sotto per
          provare il flusso articoli. Per login reale: migrazioni in{" "}
          <code>supabase/migrations</code> e <code>.env.local</code>.
        </p>
      ) : null}

      {useSupabase && topics?.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Nessun argomento nel database: esegui lo seed{" "}
          <code>supabase/seed/01_topics.sql</code> prima di creare articoli (il
          salvataggio richiede un <code>topic_id</code> UUID).
        </p>
      ) : null}

      <ArticleDashboard useSupabase={useSupabase} topics={topics} />
    </div>
  );
}
