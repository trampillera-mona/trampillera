import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Script } from "node:vm";
import path from "node:path";

const candidates = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["app/public/index.html", "app/public/defence-industry-live/index.html"];
let checkedFiles = 0;
let checkedScripts = 0;

for (const file of candidates) {
  if (!existsSync(file)) continue;
  const html = await readFile(file, "utf8");
  checkedFiles += 1;
  const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (let index = 0; index < blocks.length; index += 1) {
    const [, attributes, source] = blocks[index];
    if (/\bsrc\s*=/i.test(attributes)) continue;
    const type = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (type && !["text/javascript", "application/javascript", "module"].includes(type)) continue;
    try {
      new Script(source, { filename: path.resolve(file) + "#inline-" + (index + 1) });
    } catch (error) {
      throw new Error("Inline script syntax error in " + file + " (block " + (index + 1) + "): " + error.message);
    }
    checkedScripts += 1;
  }

  const externalAnchors = [...html.matchAll(/<a\b[^>]*\btarget\s*=\s*["']_blank["'][^>]*>/gi)];
  for (const [anchor] of externalAnchors) {
    const rel = anchor.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase().split(/\s+/) || [];
    if (!rel.includes("noopener")) {
      throw new Error("External target=_blank link is missing rel=noopener in " + file + ": " + anchor.slice(0, 180));
    }
  }

  if (file.endsWith(path.join("defence-industry-live", "index.html"))) {
    if (!/class=["'][^"']*dil-axis-rail[^"']*["']/.test(html)) throw new Error("DIL floating side navigation is missing.");
    if (!/id=["']dilRailToggle["']/.test(html) || !/aria-expanded=["']false["']/.test(html)) throw new Error("DIL navigation toggle accessibility state is missing.");
    if (!/\.dil-axis-rail\s*\{[^}]*position:\s*fixed/s.test(html) || !/\.dil-axis-rail\s*\{[^}]*left:\s*\d+px/s.test(html)) {
      throw new Error("DIL navigation must remain a fixed side panel.");
    }
  }
}

if (!checkedFiles) throw new Error("No application HTML files were found for inline-script checks.");
console.log("HTML audit passed: " + checkedFiles + " file(s), " + checkedScripts + " inline script block(s), external-link safety and DIL navigation checks.");
