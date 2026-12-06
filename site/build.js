// Wraps every page in src/pages/ in src/layout.html and writes the result to dist/.
// A page file holds only what goes inside <main>, plus an optional header comment:
//   <!--
//   title: Über uns
//   description: Wer hinter Sieva steht.
//   -->
// Run: node build.js            (once)
//      node build.js --watch    (rebuild on every change in src/)

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from "node:fs";

const SITE = "Sieva";
const COMPANY = "Sieva Software FlexCo";
const DEFAULT_DESCRIPTION = "Software für Fotografen, die schlechte Bilder aussortiert und die besten in einer Galerie zeigt.";

function parsePage(source) {
  const header = source.match(/^\s*<!--([\s\S]*?)-->/);
  const meta = {};
  if (header) {
    for (const [, key, value] of header[1].matchAll(/^\s*(\w+):\s*(.+?)\s*$/gm)) meta[key] = value;
  }
  return { meta, content: header ? source.slice(header[0].length).trim() : source.trim() };
}

function build() {
  const layout = readFileSync("src/layout.html", "utf8");
  mkdirSync("dist", { recursive: true });

  for (const file of readdirSync("src/pages").filter((f) => f.endsWith(".html"))) {
    const { meta, content } = parsePage(readFileSync(`src/pages/${file}`, "utf8"));
    const title = file === "index.html" ? `${SITE} – ${meta.title ?? "Startseite"}` : `${meta.title ?? file} – ${SITE}`;

    const html = layout
      // Mark this page's own links in header and footer (before content goes in, so only layout links match).
      .replaceAll(`href="${file}"`, `href="${file}" aria-current="page"`)
      .replaceAll("{{title}}", title)
      .replaceAll("{{description}}", meta.description ?? DEFAULT_DESCRIPTION)
      .replaceAll("{{site}}", SITE)
      .replaceAll("{{company}}", COMPANY)
      .replaceAll("{{year}}", String(new Date().getFullYear()))
      .replace("{{content}}", () => content.replace(/^/gm, "    "));

    const leftover = html.match(/\{\{\w+\}\}/);
    if (leftover) console.warn(`${file}: unknown placeholder ${leftover[0]}`);
    writeFileSync(`dist/${file}`, html);
  }

  if (existsSync("src/assets")) cpSync("src/assets", "dist/assets", { recursive: true });
  console.log(`built ${new Date().toLocaleTimeString()}`);
}

build();

if (process.argv.includes("--watch")) {
  let timer;
  watch("src", { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { build(); } catch (err) { console.error(err.message); }
    }, 50);
  });
}
