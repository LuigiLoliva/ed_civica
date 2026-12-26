import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/articles/article-card";
import styles from "@/components/content-stage/content-stage.module.css";
import { Magnetic } from "@/components/motion/magnetic";
import { ArticleDetailHero } from "@/components/articles/article-detail-hero";
import { ArticleReadingBody } from "@/components/articles/article-reading-body";
import { CommentsSection } from "@/components/comments/comments-section";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import {
  getPublishedArticleBySlug,
  getRelatedPublishedArticles,
  getTopicBySlug,
} from "@/lib/articles/public-catalog";
import { listApprovedComments } from "@/lib/comments/store";
import { formatDateIt } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/service";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  if (isSupabaseConfigured()) return [];
  const { articles } = await import("@/lib/mock-data");
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: "Articolo non trovato" };

  return {
    title: article.title,
    description: article.summary,
    openGraph: {
      title: article.title,
      description: article.summary,
      type: "article",
      publishedTime: article.publishedAt,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  const topic = await getTopicBySlug(article.topicSlug);
  const related = await getRelatedPublishedArticles(article);
  const comments = await listApprovedComments(article.slug);

  const relatedWithTopics = await Promise.all(
    related.map(async (item) => ({
      item,
      topic: await getTopicBySlug(item.topicSlug),
    })),
  );

  return (
    <article className={`${styles.contentAtmosphere} pb-16`}>
      <ArticleDetailHero article={article} topic={topic} />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <ArticleReadingBody paragraphs={article.body} />

        <Reveal className={`mt-12 rounded-xl border p-6 shadow-depth ${styles.contentPanel}`}>
          <h2 className="font-heading text-2xl font-semibold">Fonti</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground">
            {article.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary transition-colors hover:text-goal-16"
                  data-cursor="link"
                >
                  {source.title}
                </a>
                <span> · consultata il {formatDateIt(source.consultedAt)}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="mt-10" delay={0.05}>
          <section aria-label="Condivisione">
            <p className="text-sm font-semibold text-foreground">Condividi</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Magnetic strength={11} radius={72} className="inline-flex">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  className="bg-card/50 backdrop-blur-sm"
                  render={
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="cta"
                    />
                  }
                >
                  X / Twitter
                </Button>
              </Magnetic>
              <Magnetic strength={11} radius={72} className="inline-flex">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  className="bg-card/50 backdrop-blur-sm"
                  render={
                    <a
                      href={`mailto:?subject=${encodeURIComponent(article.title)}`}
                      data-cursor="cta"
                    />
                  }
                >
                  Email
                </Button>
              </Magnetic>
            </div>
          </section>
        </Reveal>

        <Reveal className="mt-4" delay={0.08}>
          <CommentsSection articleId={article.slug} comments={comments} />
        </Reveal>
      </div>

      {related.length > 0 ? (
        <Reveal className="mx-auto max-w-6xl px-4 sm:px-6" delay={0.1}>
          <section>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Articoli correlati
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedWithTopics.map(({ item, topic }, index) => (
                <ArticleCard
                  key={item.slug}
                  article={item}
                  topic={topic}
                  index={index}
                />
              ))}
            </div>
          </section>
        </Reveal>
      ) : null}
    </article>
  );
}