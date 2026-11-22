import { getPosts } from "@/api/generated/posts/posts";
import type {
  CreatePostDto,
  UpdatePostDto,
} from "@/api/generated/nestBlogApi.schemas";
import { safeCall } from "@/api/err/safe-call";
import type { HttpResponseType } from "@/api/err/http-response";
import type { Post } from "@/types/post.type";

const {
  postsControllerCreate,
  postsControllerFindAllForAdmin,
  postsControllerFindOneForAdmin,
  postsControllerUpdate,
  postsControllerRemove,
} = getPosts();

/**
 * Creates a post and defensively reads its numeric id from the response.
 * Swagger currently defines no response schema for POST /posts, so the id may
 * not be returned and is represented as null.
 */
export function createPost(
  data: CreatePostDto,
): Promise<HttpResponseType<{ id: number | null }>> {
  return safeCall(async () => {
    const result: unknown = await postsControllerCreate(data);

    if (typeof result === "object" && result !== null && "id" in result) {
      const id = result.id;

      if (typeof id === "number" && Number.isInteger(id) && id > 0) {
        return { id };
      }
    }

    return { id: null };
  });
}

export function fetchAdminPosts(): Promise<HttpResponseType<Post[]>> {
  return safeCall(async () => {
    const data: unknown = await postsControllerFindAllForAdmin();

    if (!Array.isArray(data)) {
      throw new Error("Unexpected response shape from GET /posts/admin/all");
    }

    return data as Post[];
  });
}

export function fetchAdminPost(id: number): Promise<HttpResponseType<Post>> {
  return safeCall(async () => {
    const data: unknown = await postsControllerFindOneForAdmin(id);

    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new Error("Unexpected response shape from GET /posts/admin/{id}");
    }

    return data as Post;
  });
}

export function updatePost(
  id: number,
  data: UpdatePostDto,
): Promise<HttpResponseType<void>> {
  return safeCall(async () => {
    await postsControllerUpdate(id, data);
  });
}

export function deletePost(id: number): Promise<HttpResponseType<void>> {
  return safeCall(async () => {
    await postsControllerRemove(id);
  });
}
