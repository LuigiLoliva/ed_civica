import "server-only";

import {
  ARTICLE_RELATION_SELECT,
  rowToAdminArticle,
  topicRowToAdminTopic,
  type ArticleRowWithRelations,
} from "@/lib/articles/mappers";
import {
  extensionForMime,
  parseDataUrl,
  publicArticleImageUrl,
  storagePathFromPublicUrl,
} from "@/lib/articles/image-url";
import { estimateReadingMinutes } from "@/lib/articles/reading-time";
import { canAccessAdmin, getCurrentProfile, isAdmin } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/service";
import type { MockArticle, MockTopic } from "@/lib/mock/article-types";
import type { ArticleEditorValues } from "@/lib/validations/article";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ArticleStatus, Topic } from "@/types/database";

type ArticleSupabaseClient = SupabaseClient;

function normalizeArticleRow(data: unknown): ArticleRowWithRelations | null {
  if (!data || typeof data !== "object") return null;
  return data as ArticleRowWithRelations;
}

async function requireArticleClient() {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase non configurato");
  }
  const profile = await getCurrentProfile();
  if (!canAccessAdmin(profile)) {
    throw new Error("Accesso admin negato");
  }

  // Solo client con cookie sessione: i trigger DB (es. publish) usano auth.uid()
  // in public.is_admin(). Il service role lascia auth.uid() null e blocca la pubblicazione.
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || user.id !== profile!.id) {
    throw new Error("Sessione scaduta. Esci e accedi di nuovo.");
  }

  return { supabase, profile: profile! };
}

export async function listAdminTopics(): Promise<MockTopic[]> {
  if (!isSupabaseConfigured()) return [];
  const { supabase } = await requireArticleClient();
  const { data, error } = await supabase
    .from("topics")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("[articles] listAdminTopics:", error.message);
    return [];
  }
  return ((data ?? []) as Topic[]).map(topicRowToAdminTopic);
}

export async function getAdminArticleById(
  id: string,
): Promise<MockArticle | null> {
  if (!isSupabaseConfigured()) return null;
  const { supabase } = await requireArticleClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_RELATION_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[articles] getAdminArticleById:", error.message);
    return null;
  }
  const row = normalizeArticleRow(data);
  return row ? rowToAdminArticle(row) : null;
}

export async function listAdminArticles(): Promise<MockArticle[]> {
  if (!isSupabaseConfigured()) return [];
  const { supabase } = await requireArticleClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_RELATION_SELECT)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[articles] listAdminArticles:", error.message);
    return [];
  }
  return (data ?? [])
    .map((row) => normalizeArticleRow(row))
    .filter((row): row is ArticleRowWithRelations => row != null)
    .map(rowToAdminArticle);
}

async function resolveImageStoragePath(
  supabase: ArticleSupabaseClient,
  authorId: string,
  articleId: string,
  image: ArticleEditorValues["images"][number],
): Promise<string> {
  const existing = storagePathFromPublicUrl(image.url);
  if (existing) return existing;

  if (image.url.startsWith("data:")) {
    const parsed = parseDataUrl(image.url);
    if (!parsed) throw new Error("Immagine non valida");
    const ext = extensionForMime(parsed.mime);
    const path = `${authorId}/${articleId}/${image.id}.${ext}`;
    const { error } = await supabase.storage
      .from("article-images")
      .upload(path, parsed.bytes, {
        contentType: parsed.mime,
        upsert: true,
      });
    if (error) throw new Error(`Upload immagine fallito: ${error.message}`);
    return path;
  }

  if (/^https?:\/\//i.test(image.url)) {
    return image.url;
  }

  throw new Error("URL immagine non supportato. Ricarica il file.");
}

async function syncChildren(
  supabase: ArticleSupabaseClient,
  authorId: string,
  articleId: string,
  values: ArticleEditorValues,
) {
  await supabase.from("article_authors").delete().eq("article_id", articleId);
  await supabase.from("article_images").delete().eq("article_id", articleId);
  await supabase.from("article_sources").delete().eq("article_id", articleId);

  const authors = values.authors.map((a, sort_order) => ({
    article_id: articleId,
    first_name: a.firstName.trim(),
    last_name: a.lastName.trim(),
    sort_order,
  }));
  if (authors.length > 0) {
    const { error } = await supabase
      .from("article_authors")
      .insert(authors as never);
    if (error) throw new Error(error.message);
  }

  const storagePaths: string[] = [];
  for (let i = 0; i < values.images.length; i++) {
    const img = values.images[i];
    storagePaths.push(
      await resolveImageStoragePath(supabase, authorId, articleId, img),
    );
  }

  const images = values.images.map((img, sort_order) => ({
    article_id: articleId,
    storage_path: storagePaths[sort_order]!,
    alt_text: img.altText.trim(),
    caption: img.caption.trim() || null,
    credit: img.credit.trim() || null,
    is_cover: img.isCover,
    sort_order,
  }));
  if (images.length > 0) {
    const { error } = await supabase.from("article_images").insert(images as never);
    if (error) throw new Error(error.message);
  }

  const sources = values.sources.map((s, sort_order) => ({
    article_id: articleId,
    title: s.title.trim(),
    url: s.url.trim(),
    consulted_at: s.consultedAt,
    sort_order,
  }));
  if (sources.length > 0) {
    const { error } = await supabase.from("article_sources").insert(sources as never);
    if (error) throw new Error(error.message);
  }
}

function humanizeArticleError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("solo un admin può pubblicare")) {
    return "Solo un admin può pubblicare un articolo.";
  }
  if (lower.includes("duplicate key") || lower.includes("articles_slug")) {
    return "Slug già in uso. Scegline un altro.";
  }
  if (lower.includes("row-level security") || lower.includes("rls")) {
    return "Permesso negato. Verifica ruolo e stato dell'articolo.";
  }
  if (lower.includes("published_requires_date")) {
    return "Data di pubblicazione mancante.";
  }
  return message;
}

export type SaveArticleResult =
  | { ok: true; article: MockArticle }
  | { ok: false; message: string };

export async function saveAdminArticle(
  articleId: string,
  values: ArticleEditorValues,
  status: ArticleStatus,
): Promise<SaveArticleResult> {
  try {
    const { supabase, profile } = await requireArticleClient();
    const admin = isAdmin(profile);
    const reading_time_minutes = estimateReadingMinutes(values.body);
    const now = new Date().toISOString();

    const { data: existing } = await supabase
      .from("articles")
      .select("id, author_id, status, published_at")
      .eq("id", articleId)
      .maybeSingle();

    let published_at: string | null =
      status === "pubblicato" ? now : null;

    if (existing) {
      if (status === "pubblicato") {
        const prev = existing as {
          published_at: string | null;
        };
        published_at = prev.published_at ?? now;
      }
      const updatePayload: Record<string, unknown> = {
        title: values.title.trim(),
        slug: values.slug.trim(),
        excerpt: values.excerpt.trim(),
        body: values.body,
        status,
        topic_id: values.topicId,
        reading_time_minutes,
        published_at,
        updated_at: now,
      };
      if (admin) updatePayload.featured = values.featured;
      const { error } = await supabase
        .from("articles")
        .update(updatePayload as never)
        .eq("id", articleId);
      if (error) {
        return { ok: false, message: humanizeArticleError(error.message) };
      }
      await syncChildren(
        supabase,
        (existing as { author_id: string }).author_id,
        articleId,
        values,
      );
    } else {
      const insertPayload = {
        id: articleId,
        title: values.title.trim(),
        slug: values.slug.trim(),
        excerpt: values.excerpt.trim(),
        body: values.body,
        status,
        topic_id: values.topicId,
        author_id: profile.id,
        featured: admin && values.featured,
        reading_time_minutes,
        published_at,
      };
      const { error } = await supabase
        .from("articles")
        .insert(insertPayload as never);
      if (error) {
        return { ok: false, message: humanizeArticleError(error.message) };
      }
      await syncChildren(supabase, profile.id, articleId, values);
    }

    const article = await getAdminArticleById(articleId);
    if (!article) {
      return { ok: false, message: "Articolo salvato ma non ricaricato." };
    }
    return { ok: true, article };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Errore imprevisto nel salvataggio.";
    return { ok: false, message: humanizeArticleError(message) };
  }
}

export type SetStatusResult =
  | { ok: true; article: MockArticle }
  | { ok: false; message: string };

export async function setAdminArticleStatus(
  articleId: string,
  status: ArticleStatus,
): Promise<SetStatusResult> {
  try {
    const { supabase, profile } = await requireArticleClient();
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status, updated_at: now };
    if (status === "pubblicato") {
      patch.published_at = now;
    }
    if (status !== "pubblicato" && !isAdmin(profile)) {
      patch.published_at = null;
    }

    const { error } = await supabase
      .from("articles")
      .update(patch as never)
      .eq("id", articleId);

    if (error) {
      return { ok: false, message: humanizeArticleError(error.message) };
    }

    const article = await getAdminArticleById(articleId);
    if (!article) {
      return { ok: false, message: "Stato aggiornato ma articolo non trovato." };
    }
    return { ok: true, article };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Impossibile aggiornare lo stato.";
    return { ok: false, message: humanizeArticleError(message) };
  }
}

/** Verifica URL immagine caricata (test interno / health). */
export function resolvePublicImageUrl(storagePath: string): string {
  return publicArticleImageUrl(storagePath);
}