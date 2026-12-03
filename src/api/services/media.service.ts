import { getMedia } from "@/api/generated/media/media";
import type {
  MediaControllerAttachToPostBody,
  MediaControllerUpdateAvatarBody,
  MediaControllerUploadBody,
} from "@/api/generated/nestBlogApi2API.schemas";
import { safeCall } from "@/api/err/safe-call";
import type { HttpResponseType } from "@/api/err/http-response";

const {
  mediaControllerUpload,
  mediaControllerUpdateAvatar,
  mediaControllerAttachToPost,
} = getMedia();

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Choose a JPEG, PNG, or WebP image.";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image must be 5 MB or smaller.";
  }

  return null;
}

export function getMediaAccessUrl(
  mediaId: number | null | undefined,
): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl || !Number.isInteger(mediaId) || !mediaId || mediaId < 1) {
    return null;
  }

  return `${baseUrl.replace(/\/+$/, "")}/media/${mediaId}/access`;
}

export function uploadMedia(
  file: MediaControllerUploadBody["file"],
): Promise<HttpResponseType<number>> {
  return safeCall(async () => {
    const data: unknown = await mediaControllerUpload({ file });

    if (
      typeof data !== "object" ||
      data === null ||
      !("id" in data) ||
      typeof data.id !== "number" ||
      !Number.isInteger(data.id) ||
      data.id < 1
    ) {
      throw new Error("Unexpected response shape from POST /media/upload");
    }

    return data.id;
  });
}

export function updateMyAvatar(
  body: MediaControllerUpdateAvatarBody,
): Promise<HttpResponseType<void>> {
  return safeCall(() => mediaControllerUpdateAvatar(body));
}

export function attachMediaToPost(
  postId: number,
  body: MediaControllerAttachToPostBody,
): Promise<HttpResponseType<void>> {
  return safeCall(() => mediaControllerAttachToPost(postId, body));
}
