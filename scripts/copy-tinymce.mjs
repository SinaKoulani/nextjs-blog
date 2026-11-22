/**
 * Copies the installed TinyMCE package into public/tinymce for self-hosting
 * the editor static files without loading them from Tiny Cloud.
 */

import { existsSync } from "node:fs";
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirectory = resolve(projectRoot, "node_modules/tinymce");
const destinationDirectory = resolve(projectRoot, "public/tinymce");

if (!existsSync(sourceDirectory)) {
  const message =
    "TinyMCE is missing from node_modules/tinymce. Run npm install first.";

  if (process.env.npm_lifecycle_event === "postinstall") {
    console.warn(`Warning: ${message}`);
    process.exit(0);
  }

  console.error(`Error: ${message}`);
  process.exit(1);
}

await rm(destinationDirectory, { recursive: true, force: true });
await mkdir(destinationDirectory, { recursive: true });
await cp(sourceDirectory, destinationDirectory, { recursive: true });

console.log("Copied TinyMCE static files to public/tinymce.");
