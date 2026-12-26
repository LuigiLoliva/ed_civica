import type { Metadata } from "next";

import { ArticlesGrid } from "@/components/articles/articles-grid";
import { ArticlesListingBanner } from "@/components/articles/articles-listing-banner";
import styles from "@/components/content-stage/content-stage.module.css";
import { Reveal } from "@/components/motion/reveal";
import {
  getTopicBySlug,
  listPublicTopics,
  listPublishedArticles,
} from "@/lib/articles/public-catalog";
import { getSiteSettings } from "@/lib/site-settings/get-site-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Articoli",
    description: `Elenco degli articoli di ${settings.siteName} su ONU, Agenda 2030, Obiettivo 16 e Obiettivo 17.`,
  };
}

type ArticoliPageProps = {
  searchParams: Promise<{ argomento?: string }>;
};

export default async function ArticoliPage({ searchParams }: ArticoliPageProps) {
  const params = await searchParams;
  const selected = params.argomento;
  const [articles, topics] = await Promise.all([
    listPublishedArticles(),
    listPublicTopics(),
  ]);

  const filtered = selected
    ? articles.filter((article) => article.topicSlug === selected)
    : articles;
  const sorted = [...filtered].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );

  const topicsBySlug = Object.fromEntries(
    topics.map((topic) => [topic.slug, topic]),
  );

  const filterName = selected
    ? ((await getTopicBySlug(selected))?.name ?? selected)
    : undefined;

  return (
    <div className={styles.contentAtmosphere}>
      <ArticlesListingBanner topics={topics} selected={selected} />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Reveal variant="fade-up">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {sorted.length} articol{sorted.length === 1 ? "o" : "i"}
          {filterName ? ` in “${filterName}”` : ""}
        </p>
        </Reveal>

        <ArticlesGrid
          articles={sorted}
          topicsBySlug={topicsBySlug}
          emptyFilterLabel={filterName}
        />
      </div>
    </div>
  );
}