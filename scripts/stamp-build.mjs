// Stamps the built single file with the identity of the release, so that a file found on somebody's web root says
// who wrote it, which version it is and where to ask for a change.
//
// It also makes the single file installable on a phone home screen: the icons and the web app manifest are inlined
// as data: URLs, so copying one file to REAPER's web root is enough. The same manifest and icons are also written
// next to the build as separate files (`dist/cuelist.webmanifest`, `dist/icons/*.png`) for a deployment
// that can serve them, which is what Chrome prefers for a full install. Run by `npm run build`.

import { readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const brand = JSON.parse(readFileSync(new URL("brand.json", root), "utf8"));

const file = brand.fileName ?? "cuelist.html";
const dist = fileURLToPath(new URL("dist/index.html", root));
const target = fileURLToPath(new URL(`dist/${file}`, root));

const build = new Date().toISOString().slice(0, 10);
const version = process.argv[2] ?? pkg.version;

const icon = (size) =>
  readFileSync(new URL(`public/icons/icon-${size}.png`, root)).toString(
    "base64",
  );

const COMMON = {
  name: brand.name,
  short_name: brand.name,
  description: brand.description,
  display: "standalone",
  orientation: "portrait",
  background_color: "#111827",
  theme_color: "#111827",
};

const banner = [
  `  ${brand.name} ${version} (${build})`,
  `  ${brand.description}`,
  "",
  `  Автор / author: ${brand.author.name}${brand.author.email === "" ? "" : ` <${brand.author.email}>`}`,
  ...Object.entries(brand.links)
    .filter(([, url]) => url !== "")
    .map(([name, url]) => `  ${name}: ${url}`),
  "",
  `  Copyright (c) 2026 ${brand.author.name} — приложение CueList: интерфейс, документация`,
  "  и изменения в том, от чего оно произошло.",
  `  Основано на ${brand.upstream.name} — ${brand.upstream.url}`,
  `  ${brand.upstream.copyright}, ${brand.upstream.licence} licence.`,
  "  Экран набран шрифтом Roboto Mono, (c) 2015 The Roboto Mono Project Authors,",
  "  SIL Open Font License 1.1 — текст лицензии: licenses/RobotoMono-OFL.txt в архиве релиза.",
  "  Этот файл можно свободно копировать и передавать вместе с уведомлением выше.",
].join("\n");

let html = readFileSync(dist, "utf8");

html = html.replace(/<!--[\s\S]*?-->/, () => `<!--\n${banner}\n-->`);
html = html.replace(/<title>.*?<\/title>/, `<title>${brand.name}</title>`);

// The icons go into the file itself, so that a single copied file still gets a proper home screen icon. Vite
// rewrites the paths to `./icons/...`, hence the optional leading dot.
for (const size of [32, 180]) {
  html = html.replaceAll(
    new RegExp(String.raw`\.?/icons/icon-${size}\.png`, "g"),
    `data:image/png;base64,${icon(size)}`,
  );
}

const inlineManifest = JSON.stringify({
  ...COMMON,
  // A data: manifest has no usable base URL, so the start URL has to be absolute: the document itself.
  start_url: "./",
  scope: "./",
  icons: [
    {
      src: `data:image/png;base64,${icon(192)}`,
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: `data:image/png;base64,${icon(512)}`,
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
  ],
});

html = html.replace(
  /<link rel="apple-touch-icon"[^>]*>/,
  (match) =>
    `${match}\n    <link rel="manifest" href="data:application/manifest+json;base64,${Buffer.from(
      inlineManifest,
    ).toString("base64")}" />`,
);

writeFileSync(target, html, "utf8");

// The same manifest as a real file, for a deployment that serves the whole build folder: Chrome then knows the
// exact page to open, which the inline manifest can only guess at.
writeFileSync(
  fileURLToPath(new URL("dist/cuelist.webmanifest", root)),
  `${JSON.stringify(
    {
      ...COMMON,
      start_url: `./${file}`,
      scope: "./",
      icons: [
        {
          src: "icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2,
  )}\n`,
);

console.log(
  `${target}  ${(statSync(target).size / 1024).toFixed(0)} KB  v${version} ${build}`,
);
