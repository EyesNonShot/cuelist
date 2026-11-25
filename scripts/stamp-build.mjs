// Stamps the built single file with the identity of the release, so that a file found on somebody's web root says
// who wrote it, which version it is and where to ask for a change. Run by `npm run build`.

import { readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const brand = JSON.parse(readFileSync(new URL("brand.json", root), "utf8"));

const dist = fileURLToPath(new URL("dist/index.html", root));
const target = fileURLToPath(
  new URL(`dist/${brand.fileName ?? "playback-control.html"}`, root),
);

const build = new Date().toISOString().slice(0, 10);
const version = process.argv[2] ?? pkg.version;

let html = readFileSync(dist, "utf8");

const banner = [
  `  ${brand.name} ${version} (${build})`,
  `  ${brand.description}`,
  "",
  `  Автор / author: ${brand.author.name}${brand.author.email === "" ? "" : ` <${brand.author.email}>`}`,
  ...Object.entries(brand.links)
    .filter(([, url]) => url !== "")
    .map(([name, url]) => `  ${name}: ${url}`),
  "",
  `  Основано на ${brand.upstream.name} — ${brand.upstream.url}`,
  `  ${brand.upstream.copyright}, ${brand.upstream.licence} licence.`,
  "  Этот файл можно свободно копировать и передавать вместе с уведомлением выше.",
].join("\n");

// Replace the placeholder comment written in index.html with the stamped one.
html = html.replace(/<!--[\s\S]*?-->/, () => `<!--\n${banner}\n-->`);
html = html.replace(/<title>.*?<\/title>/, `<title>${brand.name}</title>`);

writeFileSync(target, html, "utf8");
console.log(
  `${target}  ${(statSync(target).size / 1024).toFixed(0)} KB  v${version} ${build}`,
);
