import type { Metadata } from "next";

import { ArticleForm } from "@/components/admin/ArticleForm";
import { listAdminTopics } from "@/lib/articles/admin-store";
import { getCurrentProfile, isSupabaseConfigured } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nuovo articolo",
};

export default async function NuovoArticoloPage() {
  const useSupabase = isSupabaseConfigured() && Boolean(await getCurrentProfile());
  const topics = useSupabase ? await listAdminTopics() : undefined;

  return (
    <ArticleForm useSupabase={useSupabase} topics={topics} />
  );
}