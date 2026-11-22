"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Editor } from "@tinymce/tinymce-react";
import { useEffect, useState } from "react";
import { createBlock, updateBlock } from "@/api/services/admin/block.service";
import { fetchInitialBlocks } from "@/api/services/public/blocks.service";
import type { Block } from "@/types/block.type";

/**
 * Finds the text block with the lowest position, ignoring other block types.
 */
function findLowestTextBlock(blocks: Block[]): Block | null {
  return (
    blocks
      .filter((block) => block.type === "text")
      .sort((first, second) => first.position - second.position)[0] ?? null
  );
}

/**
 * Checks whether the editor contains any visible text.
 * HTML with no visible text is considered empty.
 */
function hasEditorContent(content: string): boolean {
  return content
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, "")
    .trim().length > 0;
}

/**
 * Loads and edits the text content block for an existing post.
 */
export default function EditPostTinyMCEPage() {
  const params = useParams<{ id: string }>();
  const postId = Number(params.id);
  const isPostIdValid = Number.isInteger(postId) && postId > 0;
  const [content, setContent] = useState("");
  const [textBlock, setTextBlock] = useState<Block | null>(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isBlockLoadFailed, setIsBlockLoadFailed] = useState(false);
  const [isBlockRefreshFailed, setIsBlockRefreshFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadBlocks() {
      if (!isPostIdValid) {
        return;
      }

      const response = await fetchInitialBlocks(postId);

      if (cancelled) {
        return;
      }

      if (!response.isOK) {
        setMessage(response.error.displayMessage);
        setIsBlockLoadFailed(true);
        setIsLoading(false);
        return;
      }

      const lowestPositionTextBlock = findLowestTextBlock(response.data);
      setTextBlock(lowestPositionTextBlock);
      setContent(lowestPositionTextBlock?.content ?? "");
      setIsLoading(false);
    }

    void loadBlocks();

    return () => {
      cancelled = true;
    };
  }, [isPostIdValid, postId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!hasEditorContent(content)) {
      setMessage("Content is required.");
      return;
    }

    if (!isPostIdValid) {
      setMessage("A valid post ID is required.");
      return;
    }

    setIsSubmitting(true);
    const response = textBlock
      ? await updateBlock(textBlock.id, { content })
      : await createBlock(postId, {
          type: "text",
          content,
          position: 1,
        });

    if (!response.isOK) {
      setIsSubmitting(false);
      setMessage(response.error.displayMessage);
      return;
    }

    if (!textBlock) {
      const refreshed = await fetchInitialBlocks(postId);

      if (!refreshed.isOK) {
        setIsSubmitting(false);
        setIsBlockRefreshFailed(true);
        setMessage(
          "Content was saved, but the page could not refresh the block.",
        );
        return;
      }

      const refreshedTextBlock = findLowestTextBlock(refreshed.data);
      setIsSubmitting(false);

      if (!refreshedTextBlock) {
        setIsBlockRefreshFailed(true);
        setMessage(
          "Content was saved, but the page could not refresh the block.",
        );
        return;
      }

      setTextBlock(refreshedTextBlock);
      setIsBlockRefreshFailed(false);
      setMessage("Content saved successfully.");
      return;
    }

    setIsSubmitting(false);
    setMessage("Content saved successfully.");
  }

  if (!isPostIdValid) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p
          className="rounded-lg border border-[#3e4451] bg-[#21252b] px-4 py-3 text-sm text-[#d19a66]"
          role="alert"
        >
          A valid post ID is required.
        </p>
        <Link
          href={`/admin/posts/${params.id}/edit`}
          className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
        >
          Back to edit
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-[#3e4451] bg-[#21252b] p-8 text-center text-sm text-[#828997]">
          Loading content...
        </div>
      </div>
    );
  }

  if (isBlockLoadFailed) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p
          className="rounded-lg border border-[#3e4451] bg-[#21252b] px-4 py-3 text-sm text-[#d19a66]"
          role="alert"
        >
          {message}
        </p>
        <Link
          href={`/admin/posts/${params.id}/edit`}
          className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
        >
          Back to edit
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
            Edit Post Content
          </h1>
          <p className="mt-1 text-sm text-[#828997]">
            Update or create the text block for this post.
          </p>
        </div>

        <Link
          href={`/admin/posts/${params.id}/edit`}
          className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
        >
          Back to edit
        </Link>
      </div>

      {message && (
        <p
          className="rounded-lg border border-[#3e4451] bg-[#21252b] px-4 py-3 text-sm text-[#d19a66]"
          role="alert"
        >
          {message}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#3e4451] bg-[#21252b] p-6 shadow-lg shadow-black/20"
      >
        <div>
          <label
            htmlFor="content"
            className="mb-2 block text-sm font-medium text-[#abb2bf]"
          >
            Content
          </label>

          <div className="overflow-hidden rounded-lg border border-[#3e4451] bg-white">
            <Editor
              id="content"
              value={content}
              onEditorChange={setContent}
              tinymceScriptSrc="/tinymce/tinymce.min.js"
              licenseKey="gpl"
              init={{
                height: 500,
                menubar: true,
                plugins: [
                  "advlist",
                  "autolink",
                  "lists",
                  "link",
                  "image",
                  "charmap",
                  "preview",
                  "anchor",
                  "searchreplace",
                  "visualblocks",
                  "code",
                  "fullscreen",
                  "insertdatetime",
                  "media",
                  "table",
                  "help",
                  "wordcount",
                ],
                toolbar:
                  "undo redo | blocks | bold italic underline | " +
                  "alignleft aligncenter alignright alignjustify | " +
                  "bullist numlist | link image media table | code fullscreen | removeformat",
                branding: false,
                promotion: false,
              }}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || isBlockRefreshFailed}
            className="rounded-lg bg-[#d19a66] px-5 py-2.5 text-sm font-semibold text-[#282c34] transition-colors hover:bg-[#e5ad7b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Content"}
          </button>
        </div>
      </form>
    </div>
  );
}