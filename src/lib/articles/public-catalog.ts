import "server-only";

import {
  ARTICLE_RELATION_SELECT,
  rowToPublicArticle,
  topicRowToMockTopic,
  type ArticleRowWithRelations,
} from "@/lib/articles/mappers";
import { createReadClient } from "@/lib/supabase/clients";
import { isSupabaseConfigured } from "@/lib/supabase/service";
import {
  articles as demoArticles,
  getArticleBySlug as demoGetBySlug,
  getArticlesByTopic as demoByTopic,
  getFeaturedArticles as demoFeatured,
  getLatestArticles as demoLatest,
  getRelatedArticles as demoRelated,
  mockStats,
  topics as demoTopics,
  type MockArticle,
  type MockTopic,
} from "@/lib/mock-data";
import type { Topic } from "@/types/database";

function normalizeRow(data: unknown): ArticleRowWithRelations | null {
  if (!data || typeof data !== "object") return null;
  return data as ArticleRowWithRelations;
}

type TopicJoinRow = {
  slug: string;
  name: string;
  description: string;
  color: string;
};

async function fetchTopicJoinById(): Promise<Map<string, TopicJoinRow>> {
  const client = await createReadClient();
  if (!client) return new Map();
  const { data, error } = await client.from("topics").select("*");
  if (error || !data?.length) return new Map();
  const map = new Map<string, TopicJoinRow>();
  for (const row of data as Topic[]) {
    map.set(row.id, {
      slug: row.slug,
      name: row.name,
      description: row.description ?? "",
      color: row.color,
    });
  }
  return map;
}

function attachTopicJoin(
  row: ArticleRowWithRelations,
  topicsById: Map<string, TopicJoinRow>,
): ArticleRowWithRelations {
  if (row.topics) return row;
  const topic = topicsById.get(row.topic_id) ?? null;
  return { ...row, topics: topic };
}

async function fetchPublishedRows(): Promise<ArticleRowWithRelations[]> {
  const client = await createReadClient();
  if (!client) return [];
  const [topicsById, articlesResult] = await Promise.all([
    fetchTopicJoinById(),
    client
      .from("articles")
      .select(ARTICLE_RELATION_SELECT)
      .eq("status", "pubblicato")
      .order("published_at", { ascending: false }),
  ]);

  const { data, error } = articlesResult;
  if (error) {
    console.error("[articles] fetchPublishedRows:", error.message);
    return [];
  }
  return (data ?? [])
    .map((row) => normalizeRow(row))
    .filter((row): row is ArticleRowWithRelations => row != null)
    .map((row) => attachTopicJoin(row, topicsById));
}

async function fetchTopicsFromDb(): Promise<MockTopic[]> {
  const client = await createReadClient();
  if (!client) return demoTopics;
  const { data, error } = await client
    .from("topics")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error || !data?.length) return demoTopics;
  return (data as Topic[]).map(topicRowToMockTopic);
}

function shouldUseDemoCatalog(): boolean {
  return !isSupabaseConfigured();
}

export async function listPublicTopics(): Promise<MockTopic[]> {
  if (shouldUseDemoCatalog()) return demoTopics;
  return fetchTopicsFromDb();
}

export async function listPublishedArticles(): Promise<MockArticle[]> {
  if (shouldUseDemoCatalog()) return demoArticles;
  const rows = await fetchPublishedRows();
  return rows
    .map((row) => rowToPublicArticle(row))
    .filter((a): a is MockArticle => a != null);
}

export async function getPublishedArticleBySlug(
  slug: string,
): Promise<MockArticle | null> {
  if (shouldUseDemoCatalog()) return demoGetBySlug(slug) ?? null;
  const client = await createReadClient();
  if (!client) return null;
  const [topicsById, articleResult] = await Promise.all([
    fetchTopicJoinById(),
    client
      .from("articles")
      .select(ARTICLE_RELATION_SELECT)
      .eq("slug", slug)
      .eq("status", "pubblicato")
      .maybeSingle(),
  ]);
  const { data, error } = articleResult;
  if (error || !data) return null;
  const row = normalizeRow(data);
  if (!row) return null;
  return rowToPublicArticle(attachTopicJoin(row, topicsById));
}

export async function getTopicBySlug(slug: string): Promise<MockTopic | undefined> {
  const topics = await listPublicTopics();
  return topics.find((t) => t.slug === slug);
}

export async function getArticlesByTopicSlug(
  topicSlug: string,
): Promise<MockArticle[]> {
  if (shouldUseDemoCatalog()) return demoByTopic(topicSlug);
  const all = await listPublishedArticles();
  return all.filter((a) => a.topicSlug === topicSlug);
}

export async function getRelatedPublishedArticles(
  article: MockArticle,
  limit = 3,
): Promise<MockArticle[]> {
  if (shouldUseDemoCatalog()) return demoRelated(article);
  const all = await listPublishedArticles();
  return all
    .filter((a) => a.slug !== article.slug)
    .filter((a) => a.topicSlug === article.topicSlug)
    .slice(0, limit);
}

export async function getFeaturedPublishedArticles(): Promise<MockArticle[]> {
  if (shouldUseDemoCatalog()) return demoFeatured();
  const all = await listPublishedArticles();
  const featured = all.filter((a) => a.featured);
  return featured.length > 0 ? featured : all.slice(0, 3);
}

export async function getLatestPublishedArticles(
  limit: number,
): Promise<MockArticle[]> {
  if (shouldUseDemoCatalog()) return demoLatest(limit);
  const all = await listPublishedArticles();
  return all.slice(0, limit);
}

export async function getPublicArticleStats(): Promise<{
  articles: number;
  authors: number;
}> {
  if (shouldUseDemoCatalog()) {
    return { articles: mockStats.articles, authors: mockStats.authors };
  }
  const all = await listPublishedArticles();
  const authors = new Set(
    all.flatMap((a) =>
      a.authors.map((au) => `${au.firstName} ${au.lastName}`.trim()),
    ),
  );
  return { articles: all.length, authors: authors.size };
}