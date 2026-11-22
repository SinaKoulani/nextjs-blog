"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Editor } from "@tinymce/tinymce-react";
import { Suspense, useState, useRef } from "react";
import { createBlock } from "@/api/services/admin/block.service";

/**
 * Checks whether the editor contains any visible text.
 * HTML with no visible text is considered empty.
 */
function hasEditorContent(content: string): boolean {
  const document = new DOMParser().parseFromString(content, "text/html");

  return (
    (document.body.textContent ?? "").replace(/[\s\u00A0\u200B\uFEFF]/g, "")
      .length > 0
  );
}

/**
 * Creates the text content block for a newly created post.
 */
function TinyMCECreateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const postId = Number(searchParams.get("postId"));
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  if (!Number.isInteger(postId) || postId <= 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p className="text-sm text-[#e06c75]">A valid post ID is required.</p>
        <Link
          href="/admin/posts"
          className="text-sm font-medium text-[#828997] transition-colors hover:text-[#d19a66]"
        >
          Back to posts
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmittingRef.current) return;

    setMessage("");

    if (!hasEditorContent(content)) {
      setMessage("Content is required.");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await createBlock(postId, {
        type: "text",
        content,
        position: 1,
      });

      if (!response.isOK) {
        setMessage(response.error.displayMessage);
        return;
      }

      router.push("/admin/posts");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#d7dae0]">
            Add Post Content
          </h1>
          <p className="mt-1 text-sm text-[#828997]">
            Create the content block for this post.
          </p>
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
            {isSubmitting ? "Saving..." : "Save Content"}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Provides the Suspense boundary for the post-ID query parameter.
 */
export default function NewPostTinyMCEPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-2xl border border-[#3e4451] bg-[#21252b] p-8 text-center text-sm text-[#828997]">
          Loading editor...
        </div>
      }
    >
      <TinyMCECreateContent />
    </Suspense>
  );
}
