"use server";

import { revalidatePath } from "next/cache";

import {
  getAdminArticleById,
  listAdminArticles,
  listAdminTopics,
  saveAdminArticle,
  setAdminArticleStatus,
} from "@/lib/articles/admin-store";
import { isSupabaseConfigured } from "@/lib/auth/roles";
import {
  articleEditorSchema,
  articleFormSchema,
  type ArticleEditorValues,
} from "@/lib/validations/article";
import type { ArticleStatus } from "@/types/database";
import type { MockArticle, MockTopic } from "@/lib/mock/article-types";

export type ArticleActionResult =
  | { ok: true; article: MockArticle }
  | { ok: false; message: string };

function normalizeHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeEditorValues(values: ArticleEditorValues): ArticleEditorValues {
  return {
    ...values,
    sources: values.sources.map((source) => ({
      ...source,
      title: source.title.trim(),
      url: normalizeHttpUrl(source.url),
    })),
  };
}

function revalidateArticlePaths(slug?: string) {
  revalidatePath("/admin");
  revalidatePath("/articoli");
  revalidatePath("/");
  if (slug) {
    revalidatePath(`/articoli/${slug}`);
  }
}

function validateEditorValues(
  values: ArticleEditorValues,
): { ok: true; data: ArticleEditorValues } | { ok: false; message: string } {
  const parsed = articleEditorSchema.safeParse(values);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      message: issue?.message ?? "Dati articolo non validi.",
    };
  }
  if (isSupabaseConfigured()) {
    const strict = articleFormSchema.safeParse({
      title: parsed.data.title,
      slug: parsed.data.slug,
      topicId: parsed.data.topicId,
      excerpt: parsed.data.excerpt,
      body: parsed.data.body,
      authors: parsed.data.authors,
      sources: parsed.data.sources.map((s) => ({
        title: s.title,
        url: s.url,
        consultedAt: s.consultedAt,
      })),
      images: parsed.data.images.map((img) => ({
        altText: img.altText,
        caption: img.caption,
        credit: img.credit,
        isCover: img.isCover,
      })),
    });
    if (!strict.success) {
      const issue = strict.error.issues[0];
      return {
        ok: false,
        message: issue?.message ?? "Argomento o campi non validi per Supabase.",
      };
    }
  }
  return { ok: true, data: normalizeEditorValues(parsed.data) };
}

export async function listAdminArticlesAction(): Promise<MockArticle[]> {
  if (!isSupabaseConfigured()) return [];
  return listAdminArticles();
}

export async function listAdminTopicsAction(): Promise<MockTopic[]> {
  if (!isSupabaseConfigured()) return [];
  return listAdminTopics();
}

export async function getAdminArticleAction(
  id: string,
): Promise<MockArticle | null> {
  if (!isSupabaseConfigured()) return null;
  return getAdminArticleById(id);
}

export async function saveArticleAction(
  articleId: string,
  values: ArticleEditorValues,
  status: ArticleStatus,
): Promise<ArticleActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase non configurato." };
  }
  const valid = validateEditorValues(values);
  if (!valid.ok) return valid;

  const result = await saveAdminArticle(articleId, valid.data, status);
  if (result.ok) {
    revalidateArticlePaths(result.article.slug);
  }
  return result;
}

export async function setArticleStatusAction(
  articleId: string,
  status: ArticleStatus,
): Promise<ArticleActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase non configurato." };
  }
  const result = await setAdminArticleStatus(articleId, status);
  if (result.ok) {
    revalidateArticlePaths(result.article.slug);
  }
  return result;
}