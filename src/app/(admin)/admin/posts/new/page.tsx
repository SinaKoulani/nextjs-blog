"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPost } from "@/api/services/admin/posts.service";
import {
  attachMediaToPost,
  uploadMedia,
  validateImageFile,
} from "@/api/services/media.service";
import { createPostSchema } from "@/lib/validations/post.test";

function parseIds(value: string): number[] {
  return value
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
}

export default function NewPostPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [categoryIds, setCategoryIds] = useState("");
  const [tagIds, setTagIds] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPostCreatedWithoutId, setIsPostCreatedWithoutId] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [createdPostId, setCreatedPostId] = useState<number | null>(null);
  const [uploadedCoverId, setUploadedCoverId] = useState<number | null>(null);
  const [coverAttached, setCoverAttached] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const submitIntentRef = useRef<"list" | "docs">("list");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setCoverFile(null);
      return;
    }

    const fileError = validateImageFile(file);
    if (fileError) {
      setMessage(fileError);
      event.target.value = "";
      setCoverFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setMessage("");
    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearImage() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl(null);
    setCoverFile(null);
    setUploadedCoverId(null);
    setCoverAttached(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  /**
   * Handles the list and docs submit intents for a newly created post.
   * The list intent redirects to the post list, while the docs intent opens
   * the TinyMCE page when the created post id is available.
   */
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");

    const parsed = createPostSchema.safeParse({
      title,
      excerpt,
      isPublished,
    });

    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Invalid form data.");
      return;
    }

    setIsSubmitting(true);

    let postId = createdPostId;

    if (postId === null) {
      const response = await createPost({
        title: parsed.data.title,
        excerpt: parsed.data.excerpt,
        isPublished: parsed.data.isPublished,
        categoryIds: parseIds(categoryIds),
        tagIds: parseIds(tagIds),
      });

      if (!response.isOK) {
        setIsSubmitting(false);
        setMessage(response.error.displayMessage);
        return;
      }

      postId = response.data.id;
      setCreatedPostId(postId);
    }

    if (coverFile && postId === null) {
      setIsSubmitting(false);
      setIsPostCreatedWithoutId(true);
      setMessage(
        "Post was created, but its ID was not returned, so the cover image cannot be attached.",
      );
      return;
    }

    if (coverFile && postId !== null && !coverAttached) {
      let mediaId = uploadedCoverId;

      if (mediaId === null) {
        const uploadResult = await uploadMedia(coverFile);
        if (!uploadResult.isOK) {
          setIsSubmitting(false);
          setMessage(
            `Post created, but cover upload failed: ${uploadResult.error.displayMessage}`,
          );
          return;
        }

        mediaId = uploadResult.data;
        setUploadedCoverId(mediaId);
      }

      const attachResult = await attachMediaToPost(postId, { mediaId });
      if (!attachResult.isOK) {
        setIsSubmitting(false);
        setMessage(
          `Post created, but the cover image could not be attached: ${attachResult.error.displayMessage}`,
        );
        return;
      }

      setCoverAttached(true);
    }

    setIsSubmitting(false);

    if (postId !== null && submitIntentRef.current === "list") {
      router.push("/admin/posts");
      return;
    }

    if (postId !== null) {
      router.push(`/admin/posts/new/tinyMCE?postId=${postId}`);
      return;
    }

    if (submitIntentRef.current === "list") {
      router.push("/admin/posts");
    } else {
      setIsPostCreatedWithoutId(true);
      setMessage(
        "Post was created, but its ID was not returned, so docs cannot be added yet. You can add content later from the post edit page.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
            New Post
          </h1>

          <p className="mt-1 text-sm text-[#828997]">Create a new blog post.</p>
        </div>

        <Link
          href="/admin/posts"
          className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
        >
          Back to posts
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#3e4451] bg-[#21252b] p-6 shadow-lg shadow-black/20"
      >
        <div>
          <label
            htmlFor="title"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Title
          </label>

          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2.5 text-sm text-[#d7dae0] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#d19a66]"
            placeholder="Enter post title"
          />
        </div>

        <div>
          <label
            htmlFor="excerpt"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Excerpt
          </label>

          <textarea
            id="excerpt"
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            rows={4}
            className="w-full resize-none rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2.5 text-sm text-[#d7dae0] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#d19a66]"
            placeholder="Short description of the post"
          />
        </div>

        <div>
          <label
            htmlFor="categoryIds"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Category IDs
          </label>

          <input
            id="categoryIds"
            value={categoryIds}
            onChange={(event) => setCategoryIds(event.target.value)}
            className="w-full rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2.5 text-sm text-[#d7dae0] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#d19a66]"
            placeholder="Example: 1, 2"
          />

          <p className="mt-1.5 text-xs text-[#5c6370]">
            Enter category IDs separated by commas.
          </p>
        </div>

        <div>
          <label
            htmlFor="tagIds"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Tag IDs
          </label>

          <input
            id="tagIds"
            value={tagIds}
            onChange={(event) => setTagIds(event.target.value)}
            className="w-full rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2.5 text-sm text-[#d7dae0] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#d19a66]"
            placeholder="Example: 1, 2, 3"
          />

          <p className="mt-1.5 text-xs text-[#5c6370]">
            Enter tag IDs separated by commas.
          </p>
        </div>

        <div>
          <label
            htmlFor="cover"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Cover Image
          </label>

          <input
            ref={fileInputRef}
            id="cover"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            disabled={createdPostId !== null}
            className="block w-full cursor-pointer rounded-lg border border-[#3e4451] bg-[#282c34] text-sm text-[#abb2bf] file:mr-4 file:border-0 file:border-r file:border-[#3e4451] file:bg-[#21252b] file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-[#d19a66] hover:file:bg-[#282c34]"
          />

          <p className="mt-1.5 text-xs text-[#5c6370]">
            Images up to 5 MB are uploaded and attached after the post is
            created.
          </p>

          {previewUrl && (
            <div className="mt-4 flex items-start gap-4">
              <div className="relative h-40 w-64 overflow-hidden rounded-lg border border-[#3e4451]">
                <Image
                  src={previewUrl}
                  alt="Cover preview"
                  fill
                  className="object-cover"
                />
              </div>

              <button
                type="button"
                onClick={clearImage}
                disabled={createdPostId !== null}
                className="text-xs font-medium text-[#828997] hover:text-[#d19a66]"
              >
                Remove image
              </button>
            </div>
          )}
        </div>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="h-4 w-4 accent-[#d19a66]"
          />

          <span className="text-sm text-[#abb2bf]">Publish immediately</span>
        </label>

        {message && (
          <p className="rounded-lg border border-[#3e4451] bg-[#282c34] px-4 py-3 text-sm text-[#d19a66]">
            {message}
          </p>
        )}

        {isPostCreatedWithoutId && (
          <div className="flex justify-end">
            <Link
              href="/admin/posts"
              className="rounded-lg border border-[#3e4451] px-5 py-2.5 text-sm font-semibold text-[#d19a66] transition-colors hover:border-[#d19a66] hover:text-[#e5ad7b]"
            >
              Go to posts
            </Link>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            onClick={() => {
              submitIntentRef.current = "list";
            }}
            disabled={isSubmitting || isPostCreatedWithoutId || coverAttached}
            className="rounded-lg bg-[#d19a66] px-5 py-2.5 text-sm font-semibold text-[#282c34] transition-colors hover:bg-[#e5ad7b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving..."
              : createdPostId !== null
                ? "Retry"
                : "Create Post"}
          </button>

          <button
            type="submit"
            onClick={() => {
              submitIntentRef.current = "docs";
            }}
            disabled={isSubmitting || isPostCreatedWithoutId || coverAttached}
            className="rounded-lg border border-[#d19a66] px-5 py-2.5 text-sm font-semibold text-[#d19a66] transition-colors hover:bg-[#d19a66]/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving..."
              : createdPostId !== null
                ? "Retry"
                : "Add docs"}
          </button>
        </div>
      </form>
    </div>
  );
}
