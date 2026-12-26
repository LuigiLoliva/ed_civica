import Link from "next/link";

import { ArticleForm } from "@/components/admin/ArticleForm";
import { ModificaArticoloDemo } from "@/components/admin/ModificaArticoloDemo";
import {
  getAdminArticleById,
  listAdminTopics,
} from "@/lib/articles/admin-store";
import { getCurrentProfile, isSupabaseConfigured } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ModificaArticoloPage({ params }: PageProps) {
  const { id } = await params;
  const useSupabase = isSupabaseConfigured() && Boolean(await getCurrentProfile());

  if (!useSupabase) {
    return <ModificaArticoloDemo id={id} />;
  }

  const [article, topics] = await Promise.all([
    getAdminArticleById(id),
    listAdminTopics(),
  ]);

  if (!article) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive">
        Articolo non trovato.
        <div className="mt-2">
          <Link href="/admin" className="underline">
            Torna alla dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ArticleForm
      article={article}
      topics={topics}
      useSupabase
    />
  );
}