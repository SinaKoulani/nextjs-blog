import { cache } from "react";
import { getPosts } from "@/api/generated/posts/posts";
import type { PostsControllerFindPublishedParams } from "@/api/generated/nestBlogApi2API.schemas";
import { safeCall } from "@/api/err/safe-call";
import type { HttpResponseType } from "@/api/err/http-response";
import type { Post } from "@/types/post.type";

const { postsControllerFindPublished, postsControllerFindPublishedOne } =
  getPosts();

export interface PublishedPostsPage {
  items: Post[];
  nextCursor: string | null;
}

export function fetchPublishedPostsPage(
  params?: PostsControllerFindPublishedParams,
): Promise<HttpResponseType<PublishedPostsPage>> {
  return safeCall(async () => {
    const data: unknown = await postsControllerFindPublished(params);

    if (
      typeof data !== "object" ||
      data === null ||
      !("items" in data) ||
      !Array.isArray(data.items) ||
      !("nextCursor" in data) ||
      (data.nextCursor !== null && typeof data.nextCursor !== "string")
    ) {
      throw new Error("Invalid response from GET /posts");
    }

    return {
      items: data.items as Post[],
      nextCursor: data.nextCursor,
    };
  });
}

export function fetchPublishedPosts(
  params?: PostsControllerFindPublishedParams,
): Promise<HttpResponseType<Post[]>> {
  return safeCall(async () => {
    const data: unknown = await postsControllerFindPublished(params);

    if (
      typeof data !== "object" ||
      data === null ||
      !("items" in data) ||
      !Array.isArray(data.items)
    ) {
      throw new Error("Invalid response from GET /posts");
    }

    return data.items as Post[];
  });
}

function requestPublishedPost(id: number): Promise<HttpResponseType<Post>> {
  return safeCall(async () => {
    const data: unknown = await postsControllerFindPublishedOne(id);

    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new Error("Invalid response from GET /posts/{id}");
    }

    return data as Post;
  });
}

export const fetchPublishedPost = cache(requestPublishedPost);

export function fetchPublishedPostForClient(
  id: number,
): Promise<HttpResponseType<Post>> {
  return requestPublishedPost(id);
}
