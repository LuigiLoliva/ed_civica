import { coverGradientForSlug } from "@/lib/articles/cover-gradient";
import { htmlToParagraphs } from "@/lib/articles/html";
import { publicArticleImageUrl } from "@/lib/articles/image-url";
import type { MockArticle as AdminArticle } from "@/lib/mock/article-types";
import type {
  MockArticle as PublicArticle,
  MockAuthor,
  MockImage,
  MockSource,
  MockTopic,
} from "@/lib/mock-data";
import type {
  Article,
  ArticleAuthor,
  ArticleImage,
  ArticleSource,
  ArticleStatus,
  Topic,
} from "@/types/database";

type TopicJoin = Pick<Topic, "slug" | "name" | "description" | "color">;

export type ArticleRowWithRelations = Article & {
  topics: TopicJoin | TopicJoin[] | null;
  article_authors: ArticleAuthor[] | null;
  article_images: ArticleImage[] | null;
  article_sources: ArticleSource[] | null;
};

function normalizeTopicJoin(
  topics: ArticleRowWithRelations["topics"],
): TopicJoin | null {
  if (!topics) return null;
  if (Array.isArray(topics)) return topics[0] ?? null;
  return topics;
}

export function topicRowToMockTopic(row: Topic): MockTopic {
  return {
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    color: row.color,
  };
}

export function topicRowToAdminTopic(row: Topic): import("@/lib/mock/article-types").MockTopic {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    color: row.color,
  };
}

function mapAuthors(rows: ArticleAuthor[] | null): MockAuthor[] {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((a) => ({
      firstName: a.first_name,
      lastName: a.last_name,
    }));
}

function mapSources(rows: ArticleSource[] | null): MockSource[] {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((s) => ({
      title: s.title,
      url: s.url,
      consultedAt: s.consulted_at.slice(0, 10),
    }));
}

function mapPublicImages(rows: ArticleImage[] | null): MockImage[] {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      src: publicArticleImageUrl(img.storage_path),
      alt: img.alt_text,
      caption: img.caption ?? undefined,
      credit: img.credit ?? undefined,
    }));
}

function mapAdminImages(rows: ArticleImage[] | null): AdminArticle["images"] {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      url: publicArticleImageUrl(img.storage_path),
      altText: img.alt_text,
      caption: img.caption ?? "",
      credit: img.credit ?? "",
      isCover: img.is_cover,
    }));
}

function mapAdminSources(rows: ArticleSource[] | null): AdminArticle["sources"] {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      consultedAt: s.consulted_at.slice(0, 10),
    }));
}

export function rowToPublicArticle(row: ArticleRowWithRelations): PublicArticle | null {
  const topic = normalizeTopicJoin(row.topics);
  if (!topic || row.status !== "pubblicato" || !row.published_at) return null;

  const authors = mapAuthors(row.article_authors);
  const publishedAt = row.published_at.slice(0, 10);

  return {
    slug: row.slug,
    title: row.title,
    summary: row.excerpt,
    topicSlug: topic.slug,
    authors,
    publishedAt,
    readingMinutes: row.reading_time_minutes,
    featured: row.featured,
    coverGradient: coverGradientForSlug(row.slug),
    body: htmlToParagraphs(row.body),
    images: mapPublicImages(row.article_images),
    sources: mapSources(row.article_sources),
  };
}

export function rowToAdminArticle(row: ArticleRowWithRelations): AdminArticle {
  const authors = mapAuthors(row.article_authors).map((a) => ({
    firstName: a.firstName,
    lastName: a.lastName,
  }));

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    topicId: row.topic_id,
    authors:
      authors.length > 0
        ? authors
        : [{ firstName: "", lastName: "" }],
    excerpt: row.excerpt,
    body: row.body,
    images: mapAdminImages(row.article_images),
    sources:
      mapAdminSources(row.article_sources).length > 0
        ? mapAdminSources(row.article_sources)
        : [
            {
              id: `src-${row.id}`,
              title: "",
              url: "",
              consultedAt: new Date().toISOString().slice(0, 10),
            },
          ],
    status: row.status as ArticleStatus,
    authorUserId: row.author_id,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

/** Figli articolo; l'argomento si risolve con `topic_id` (evita embed PostgREST fragile). */
export const ARTICLE_CHILDREN_SELECT = `
  article_authors ( id, first_name, last_name, sort_order ),
  article_images ( id, storage_path, alt_text, caption, credit, is_cover, sort_order ),
  article_sources ( id, title, url, consulted_at, sort_order )
`;

export const ARTICLE_RELATION_SELECT = `
  *,
  ${ARTICLE_CHILDREN_SELECT}
`;

export const ARTICLE_RELATION_SELECT_WITH_TOPIC = `
  *,
  topics ( slug, name, description, color ),
  ${ARTICLE_CHILDREN_SELECT}
`;