// Copies content/resume.pdf to public/resume.pdf so it is served by the frontend.
// Removes a stale copy when the source does not exist. Honors CONTENT_DIR.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = process.env.CONTENT_DIR || path.resolve(root, "..", "content");
const src = path.join(contentDir, "resume.pdf");
const dest = path.join(root, "public", "resume.pdf");

if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  console.log("copy-resume: copied resume.pdf to public/");
} else {
  fs.rmSync(dest, { force: true });
  console.log("copy-resume: no content/resume.pdf, skipping");
}
