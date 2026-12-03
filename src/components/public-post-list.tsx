"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchPublishedPostForClient,
  fetchPublishedPostsPage,
} from "@/api/services/public/posts.service";
import type { PostsControllerFindPublishedParams } from "@/api/generated/nestBlogApi2API.schemas";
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

async function addPostImages(posts: Post[]): Promise<Post[]> {
  return Promise.all(
    posts.map(async (post) => {
      const detailResult = await fetchPublishedPostForClient(post.id);

      return detailResult.isOK
        ? { ...post, images: detailResult.data.images }
        : post;
    }),
  );
}

function PostCard({ post }: { post: Post }) {
  const createdAt = formatDate(post.createdAt);
  const coverImage = post.images?.[0];
  const coverImageBaseUrl = coverImage
    ? getMediaAccessUrl(coverImage.id)
    : null;
  const coverImageUrl =
    coverImageBaseUrl && coverImage
      ? `${coverImageBaseUrl}?v=${encodeURIComponent(coverImage.updatedAt)}`
      : null;

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card">
      {coverImageUrl ? (
        <Link
          href={`/posts/${post.id}`}
          className="block"
          aria-label={`View ${post.title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverImageUrl}
            alt={post.title}
            className="aspect-video w-full object-cover"
          />
        </Link>
      ) : (
        <Link
          href={`/posts/${post.id}`}
          className="flex aspect-video w-full items-center justify-center bg-muted text-sm text-muted-foreground"
        >
          No cover image
        </Link>
      )}

      <div className="p-6">
        <h2 className="text-xl font-semibold">
          <Link href={`/posts/${post.id}`} className="hover:underline">
            {post.title}
          </Link>
        </h2>

        {post.excerpt ? (
          <p className="mt-2 text-sm text-muted-foreground">{post.excerpt}</p>
        ) : null}

        {createdAt ? (
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {createdAt}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function PublicPostList({
  initialPosts,
  initialCursor,
  query,
}: {
  initialPosts: Post[];
  initialCursor: string | null;
  query: Omit<PostsControllerFindPublishedParams, "cursor">;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingRef.current) {
      return;
    }

    loadingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchPublishedPostsPage({ ...query, cursor });

      if (!result.isOK) {
        setError(result.error.displayMessage);
        return;
      }

      const postsWithImages = await addPostImages(result.data.items);
      setPosts((currentPosts) => [...currentPosts, ...postsWithImages]);
      setCursor(result.data.nextCursor);
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }, [cursor, query]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (
      !sentinel ||
      !cursor ||
      isLoading ||
      error ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "300px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, error, isLoading, loadMore]);

  return (
    <>
      <ul className="mt-10 space-y-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </ul>

      {error ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {cursor ? (
        <div
          ref={sentinelRef}
          className="flex min-h-20 items-center justify-center"
        >
          {isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">
              Loading more posts...
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              {error ? "Try again" : "Load more posts"}
            </button>
          )}
        </div>
      ) : (
        <p
          role="status"
          className="py-6 text-center text-sm text-muted-foreground"
        >
          You&apos;ve reached the end of published posts.
        </p>
      )}
    </>
  );
}
