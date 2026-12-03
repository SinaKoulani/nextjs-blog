import Link from "next/link";
import { connection } from "next/server";
import {
  fetchPublishedPost,
  fetchPublishedPosts,
} from "@/api/services/public/posts.service";
import { HomeAccountAction } from "@/components/home-account-action";
import { HomePostCarousel } from "@/components/home-post-carousel";
import { getMediaAccessUrl } from "@/api/services/media.service";
import type { Post } from "@/types/post.type";

function formatDate(iso: string): string | null {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function byNewest(a: Post, b: Post): number {
  return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
}

export default async function Home() {
  await connection();

  const result = await fetchPublishedPosts({
    sortBy: "createdAt",
    sortOrder: "DESC",
    limit: 50,
  });

  const posts = result.isOK ? [...result.data].sort(byNewest) : [];
  const featured = posts[0];
  const latest = posts.slice(1);
  const featuredDate = featured ? formatDate(featured.createdAt) : null;
  const featuredDetails = featured ? await fetchPublishedPost(featured.id) : null;
  const featuredCover = featuredDetails?.isOK
    ? featuredDetails.data.images?.[0]
    : undefined;
  const featuredCoverBaseUrl = featuredCover
    ? getMediaAccessUrl(featuredCover.id)
    : null;
  const featuredCoverUrl =
    featuredCoverBaseUrl && featuredCover
      ? `${featuredCoverBaseUrl}?v=${encodeURIComponent(featuredCover.updatedAt)}`
      : null;

  return (
    <main className="flex-1 bg-background text-foreground">
      <section
        className={`mx-auto grid max-w-6xl gap-10 px-6 py-16 md:py-24 ${
          featured ? "md:grid-cols-[1.25fr_0.75fr]" : ""
        }`}
      >
        <div className="space-y-8">
          <div className="space-y-6">
            <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-foreground md:text-6xl">
              Notes from the edge of product, code, and craft.
            </h1>
            <p className="max-w-lg text-lg leading-8 text-muted-foreground">
              Fresh perspectives, practical systems, and stories from teams
              shipping thoughtfully in a noisy world.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/posts"
              className="inline-flex rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background"
            >
              Read the latest
            </Link>
            <HomeAccountAction />
          </div>

          {!featured ? (
            <p className="text-sm text-muted-foreground">
              No posts to show right now.
            </p>
          ) : null}
        </div>

        {featured ? (
          <div className="rounded-3xl border border-border bg-muted p-6 shadow-sm">
            <div className="mb-6 text-sm text-muted-foreground">
              Featured story
            </div>
            <div className="space-y-4">
              {featuredCoverUrl ? (
                <Link
                  href={`/posts/${featured.id}`}
                  className="block overflow-hidden rounded-2xl"
                  aria-label={`View ${featured.title}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featuredCoverUrl}
                    alt={featured.title}
                    className="h-28 w-full object-cover"
                  />
                </Link>
              ) : null}
              <div className="rounded-2xl bg-linear-to-br from-[#323842] via-[#282c34] to-[#21252b] p-6 text-[#d7dae0]">
                <h2 className="text-2xl font-semibold">{featured.title}</h2>
              </div>
              {featured.excerpt ? (
                <p className="text-sm leading-7 text-muted-foreground">
                  {featured.excerpt}
                </p>
              ) : null}
              {featuredDate ? (
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  {featuredDate}
                </p>
              ) : null}
              <Link
                href={`/posts/${featured.id}`}
                className="inline-flex text-sm font-medium text-foreground"
              >
                Read article →
              </Link>
            </div>
          </div>
        ) : null}
      </section>

      {latest.length > 0 ? (
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-2xl font-semibold tracking-tight">
              Latest articles
            </h2>
            <Link href="/posts" className="text-sm font-medium text-foreground">
              View all
            </Link>
          </div>
          <HomePostCarousel posts={latest} />
        </section>
      ) : null}
    </main>
  );
}