"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fetchPublishedPostForClient } from "@/api/services/public/posts.service";
import { getMediaAccessUrl } from "@/api/services/media.service";
import type { Post, PostImage } from "@/types/post.type";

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

export function HomePostCarousel({ posts }: { posts: Post[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const requestedPostIdsRef = useRef(new Set<number>());
  const [coverImages, setCoverImages] = useState<Record<number, PostImage>>({});

  useEffect(() => {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const cards = track.querySelectorAll("[data-post-id]");
    const loadCover = (postId: number) => {
      if (requestedPostIdsRef.current.has(postId)) {
        return;
      }

      requestedPostIdsRef.current.add(postId);
      void fetchPublishedPostForClient(postId).then((result) => {
        const coverImage = result.isOK ? result.data.images?.[0] : undefined;

        if (coverImage) {
          setCoverImages((current) => ({ ...current, [postId]: coverImage }));
        }
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      cards.forEach((card, index) => {
        if (index < 3) {
          const postId = Number(card.getAttribute("data-post-id"));
          if (Number.isInteger(postId) && postId > 0) {
            loadCover(postId);
          }
        }
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const postId = Number(entry.target.getAttribute("data-post-id"));
          if (Number.isInteger(postId) && postId > 0) {
            loadCover(postId);
          }
          observer.unobserve(entry.target);
        });
      },
      { root: track, rootMargin: "0px 100% 0px 100%" },
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [posts]);

  function scroll(direction: -1 | 1) {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const rtl = getComputedStyle(track).direction === "rtl";
    track.scrollBy({
      left: direction * track.clientWidth * (rtl ? -1 : 1),
      behavior: "smooth",
    });
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Previous posts"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border hover:bg-muted"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Next posts"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border hover:bg-muted"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div
        ref={trackRef}
        role="region"
        aria-label="Latest posts"
        aria-roledescription="carousel"
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-3"
      >
        {posts.map((post) => {
          const createdAt = formatDate(post.createdAt);
          const coverImage = coverImages[post.id];
          const coverImageBaseUrl = coverImage
            ? getMediaAccessUrl(coverImage.id)
            : null;
          const coverImageUrl =
            coverImageBaseUrl && coverImage
              ? `${coverImageBaseUrl}?v=${encodeURIComponent(coverImage.updatedAt)}`
              : null;

          return (
            <article
              key={post.id}
              data-post-id={post.id}
              className="basis-[85%] shrink-0 snap-start rounded-2xl border border-border bg-card p-5 shadow-sm md:basis-[calc((100%_-_3rem)/3)]"
            >
              {coverImageUrl ? (
                <Link
                  href={`/posts/${post.id}`}
                  className="mb-4 block overflow-hidden rounded-xl"
                  aria-label={`View ${post.title}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImageUrl}
                    alt={post.title}
                    className="h-24 w-full object-cover"
                  />
                </Link>
              ) : null}

              {createdAt ? (
                <p className="mb-4 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  {createdAt}
                </p>
              ) : null}
              <h3 className="text-xl font-semibold leading-snug text-foreground">
                {post.title}
              </h3>
              {post.excerpt ? (
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {post.excerpt}
                </p>
              ) : null}
              <Link
                href={`/posts/${post.id}`}
                className="mt-5 inline-flex text-sm font-medium text-foreground"
              >
                Read article →
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
