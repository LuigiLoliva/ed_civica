import { CinematicHero } from "@/components/home/cinematic-hero";
import { GoalsShowcase } from "@/components/home/goals/goals-showcase";
import { HomeFeaturedEditorial } from "@/components/home/home-featured-editorial";
import { HomeLatestRiver } from "@/components/home/home-latest-river";
import { HomeMarquee } from "@/components/home/home-marquee";
import { HomePlayChapter } from "@/components/home/home-play-chapter";
import { HomeStatsChapter } from "@/components/home/home-stats-chapter";
import { games } from "@/data/games";
import { quizzes } from "@/data/quizzes";
import {
  getFeaturedPublishedArticles,
  getLatestPublishedArticles,
  getPublicArticleStats,
  getTopicBySlug,
} from "@/lib/articles/public-catalog";
import { getSiteSettings } from "@/lib/site-settings/get-site-settings";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const [featured, latest, stats] = await Promise.all([
    getFeaturedPublishedArticles(),
    getLatestPublishedArticles(3),
    getPublicArticleStats(),
  ]);
  const gameTeasers = games.slice(0, 4);
  const tagline =
    settings.tagline ||
    "Voci della scuola su ONU, pace, giustizia e partnership.";

  const featuredItems = await Promise.all(
    featured.map(async (article) => ({
      article,
      topic: await getTopicBySlug(article.topicSlug),
    })),
  );
  const latestItems = await Promise.all(
    latest.map(async (article) => ({
      article,
      topic: await getTopicBySlug(article.topicSlug),
    })),
  );

  return (
    <div>
      <CinematicHero siteName={settings.siteName} tagline={tagline} />

      <div className="bg-partnership-pattern">
        {/* Hook immersivo Goal 16/17 — owned by goals worker */}
        <GoalsShowcase />

        <HomeMarquee />

        <HomeStatsChapter
          articles={stats.articles}
          authors={stats.authors}
          quizzes={quizzes.length}
        />

        <HomeFeaturedEditorial items={featuredItems} />

        <HomeLatestRiver items={latestItems} />

        <HomePlayChapter games={gameTeasers} />
      </div>
    </div>
  );
}
