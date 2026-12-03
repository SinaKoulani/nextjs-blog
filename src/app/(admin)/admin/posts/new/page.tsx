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
import {
  fetchPublicCategories,
  fetchPublicTags,
} from "@/api/services/public/taxonomy.service";
import { createPostSchema } from "@/lib/validations/post.test";

type TaxonomyOption = {
  id: number;
  name: string;
};

function isTaxonomyOption(value: unknown): value is TaxonomyOption {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

export default function NewPostPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [categories, setCategories] = useState<TaxonomyOption[]>([]);
  const [tags, setTags] = useState<TaxonomyOption[]>([]);
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [isTaxonomyLoading, setIsTaxonomyLoading] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState("");
  const [tagLoadError, setTagLoadError] = useState("");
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

  useEffect(() => {
    let cancelled = false;

    async function loadTaxonomy() {
      const [categoriesResult, tagsResult] = await Promise.all([
        fetchPublicCategories(),
        fetchPublicTags(),
      ]);

      if (cancelled) {
        return;
      }

      if (!categoriesResult.isOK) {
        setCategoryLoadError(categoriesResult.error.displayMessage);
      } else if (!categoriesResult.data.every(isTaxonomyOption)) {
        setCategoryLoadError("Unexpected response from GET /categories");
      } else {
        setCategories(
          categoriesResult.data.map(({ id, name }) => ({ id, name })),
        );
      }

      if (!tagsResult.isOK) {
        setTagLoadError(tagsResult.error.displayMessage);
      } else if (!tagsResult.data.every(isTaxonomyOption)) {
        setTagLoadError("Unexpected response from GET /tags");
      } else {
        setTags(tagsResult.data.map(({ id, name }) => ({ id, name })));
      }

      setIsTaxonomyLoading(false);
    }

    void loadTaxonomy();

    return () => {
      cancelled = true;
    };
  }, []);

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

  function resetForm() {
    setTitle("");
    setExcerpt("");
    setCategoryIds([]);
    setTagIds([]);
    setIsPublished(false);
    setMessage("");
    setIsPostCreatedWithoutId(false);
    setCreatedPostId(null);
    clearImage();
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
        categoryIds,
        tagIds,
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

    if (postId !== null) {
      resetForm();

      if (submitIntentRef.current === "docs") {
        router.push(`/admin/posts/new/tinyMCE?postId=${postId}`);
        return;
      }

      setMessage("Post created successfully.");
      return;
    }

    if (submitIntentRef.current === "list") {
      resetForm();
      setMessage("Post created, but the server did not return its ID.");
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

        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-medium text-[#abb2bf]">
            Categories
          </legend>
          {isTaxonomyLoading ? (
            <p className="text-xs text-[#828997]">Loading categories...</p>
          ) : categoryLoadError ? (
            <p role="alert" className="text-xs text-red-400">
              Could not load categories: {categoryLoadError}
            </p>
          ) : categories.length === 0 ? (
            <p className="text-xs text-[#828997]">
              No categories yet.{" "}
              <Link
                href="/admin/categories"
                className="text-[#d19a66] hover:underline"
              >
                Create a category
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {categories.map((category) => (
                <label
                  key={category.id}
                  className="flex items-center gap-3 rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2"
                >
                  <input
                    type="checkbox"
                    checked={categoryIds.includes(category.id)}
                    onChange={() =>
                      setCategoryIds((current) =>
                        current.includes(category.id)
                          ? current.filter((id) => id !== category.id)
                          : [...current, category.id],
                      )
                    }
                    className="h-4 w-4 accent-[#d19a66]"
                  />
                  <span className="text-sm text-[#abb2bf]">
                    {category.name}
                  </span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-medium text-[#abb2bf]">
            Tags
          </legend>
          {isTaxonomyLoading ? (
            <p className="text-xs text-[#828997]">Loading tags...</p>
          ) : tagLoadError ? (
            <p role="alert" className="text-xs text-red-400">
              Could not load tags: {tagLoadError}
            </p>
          ) : tags.length === 0 ? (
            <p className="text-xs text-[#828997]">
              No tags yet.{" "}
              <Link
                href="/admin/tags"
                className="text-[#d19a66] hover:underline"
              >
                Create a tag
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {tags.map((tag) => (
                <label
                  key={tag.id}
                  className="flex items-center gap-3 rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2"
                >
                  <input
                    type="checkbox"
                    checked={tagIds.includes(tag.id)}
                    onChange={() =>
                      setTagIds((current) =>
                        current.includes(tag.id)
                          ? current.filter((id) => id !== tag.id)
                          : [...current, tag.id],
                      )
                    }
                    className="h-4 w-4 accent-[#d19a66]"
                  />
                  <span className="text-sm text-[#abb2bf]">{tag.name}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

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
