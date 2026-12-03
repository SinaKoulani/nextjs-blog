"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchAdminPost, updatePost } from "@/api/services/admin/posts.service";
import {
  attachMediaToPost,
  getMediaAccessUrl,
  uploadMedia,
  validateImageFile,
} from "@/api/services/media.service";

export default function EditPostPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [message, setMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [uploadedMediaId, setUploadedMediaId] = useState<number | null>(null);
  const [imageAttached, setImageAttached] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  useEffect(() => {
    async function loadPost() {
      const id = Number(params.id);

      if (!Number.isInteger(id) || id <= 0) {
        setMessage("Invalid post ID.");
        setIsLoading(false);
        return;
      }

      const response = await fetchAdminPost(id);

      if (!response.isOK) {
        setMessage(response.error.displayMessage);
        setIsLoading(false);
        return;
      }

      setTitle(response.data.title);
      setSlug(response.data.slug);
      setExcerpt(response.data.excerpt ?? "");
      setIsPublished(response.data.isPublished);
      setExistingImageUrl(
        getMediaAccessUrl(response.data.images?.[0]?.id) ?? null,
      );
      setIsLoading(false);
    }

    loadPost();
  }, [params.id]);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      return;
    }

    const fileError = validateImageFile(file);
    if (fileError) {
      setMessage(fileError);
      event.target.value = "";
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }

    setMessage("");
    setImageFile(file);
    setUploadedMediaId(null);
    setImageAttached(false);
    setImagePreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const trimmedTitle = title.trim();
    const trimmedExcerpt = excerpt.trim();

    if (!trimmedTitle) {
      setMessage("Title is required.");
      return;
    }

    if (trimmedTitle.length > 200) {
      setMessage("Title is too long.");
      return;
    }

    if (trimmedExcerpt.length > 500) {
      setMessage("Excerpt is too long.");
      return;
    }

    const id = Number(params.id);

    if (!Number.isInteger(id) || id <= 0) {
      setMessage("Invalid post ID.");
      return;
    }

    setIsSubmitting(true);

    const response = await updatePost(id, {
      title: trimmedTitle,
      excerpt: trimmedExcerpt || null,
      isPublished,
    });

    if (!response.isOK) {
      setIsSubmitting(false);
      setMessage(response.error.displayMessage);
      return;
    }

    if (imageFile && !imageAttached) {
      let mediaId = uploadedMediaId;

      if (mediaId === null) {
        const uploadResult = await uploadMedia(imageFile);
        if (!uploadResult.isOK) {
          setIsSubmitting(false);
          setMessage(
            `Post updated, but image upload failed: ${uploadResult.error.displayMessage}`,
          );
          return;
        }

        mediaId = uploadResult.data;
        setUploadedMediaId(mediaId);
      }

      const postId = Number(params.id);
      const attachResult = await attachMediaToPost(postId, { mediaId });
      if (!attachResult.isOK) {
        setIsSubmitting(false);
        setMessage(
          `Post updated, but the image could not be attached: ${attachResult.error.displayMessage}`,
        );
        return;
      }

      setImageAttached(true);
    }

    setIsSubmitting(false);
    router.push("/admin/posts");
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-[#3e4451] bg-[#21252b] p-8 text-center text-sm text-[#828997]">
          Loading post...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
            Edit Post
          </h1>

          <p className="mt-1 text-sm text-[#828997]">Update your blog post.</p>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href={`/admin/posts/${params.id}/edit/tinyMCE`}
            className="text-sm font-medium text-[#d19a66] transition-colors hover:text-[#e5ad7b]"
          >
            Edit content
          </Link>

          <Link
            href="/admin/posts"
            className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
          >
            Back to posts
          </Link>
        </div>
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
            htmlFor="slug"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Slug
          </label>

          <input
            id="slug"
            value={slug}
            readOnly
            className="w-full rounded-lg border border-[#3e4451] bg-[#282c34] px-3 py-2.5 text-sm text-[#d7dae0] outline-none transition-colors placeholder:text-[#5c6370] focus:border-[#d19a66]"
          />

          <p className="mt-1.5 text-xs text-[#5c6370]">
            Generated automatically when the post is created and cannot be
            changed here.
          </p>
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
          <p className="mt-1.5 text-xs text-[#5c6370]">
            Optional short description shown with the post.
          </p>
        </div>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="h-4 w-4 accent-[#d19a66]"
          />
          <span className="text-sm text-[#abb2bf]">Published</span>
        </label>

        <div>
          <label
            htmlFor="postImage"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Add post image
          </label>
          <input
            id="postImage"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            disabled={imageAttached || isSubmitting}
            className="block w-full cursor-pointer rounded-lg border border-[#3e4451] bg-[#282c34] text-sm text-[#abb2bf] file:mr-4 file:border-0 file:border-r file:border-[#3e4451] file:bg-[#21252b] file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-[#d19a66] hover:file:bg-[#282c34]"
          />
          <p className="mt-1.5 text-xs text-[#5c6370]">
            Images up to 5 MB are uploaded and attached to this post.
          </p>
          {imagePreviewUrl ? (
            <div className="relative mt-4 h-40 w-64 overflow-hidden rounded-lg border border-[#3e4451]">
              <Image
                src={imagePreviewUrl}
                alt="Post image preview"
                fill
                className="object-cover"
              />
            </div>
          ) : existingImageUrl ? (
            <div className="relative mt-4 h-40 w-64 overflow-hidden rounded-lg border border-[#3e4451]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={existingImageUrl}
                alt="Current post image"
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}
        </div>

        {message && (
          <p className="rounded-lg border border-[#3e4451] bg-[#282c34] px-4 py-3 text-sm text-[#d19a66]">
            {message}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-[#d19a66] px-5 py-2.5 text-sm font-semibold text-[#282c34] transition-colors hover:bg-[#e5ad7b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
