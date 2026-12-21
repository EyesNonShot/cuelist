// Builds the landing page from the template and the same brand.json the app uses, and puts the release files where
// the page links to them.
//
//   npm run build && npm run release:pack && npm run site
//
// Fill brand.json (name, links, author) and both the app and the site follow; nothing to keep in sync by hand.

import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const brand = JSON.parse(readFileSync(new URL("brand.json", root), "utf8"));

const site = fileURLToPath(new URL("site/", root));
const html = brand.fileName ?? "cuelist.html";
const zip = `cuelist-${pkg.version}.zip`;
const checksums = "SHA256SUMS";

/**
 * The build date as a Russian page writes it: "10 декабря 2026". The ISO form is unambiguous but reads as code on a
 * landing page, and a spelled-out month is what a reader takes in at a glance. UTC, to match the ISO date beside it.
 */
const MONTHS_RU = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

function readableDate(date) {
  return `${date.getUTCDate()} ${MONTHS_RU[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const values = {
  NAME: brand.name,
  AUTHOR: brand.author.name,
  VERSION: pkg.version,
  BUILD: new Date().toISOString().slice(0, 10),
  BUILD_RU: readableDate(new Date()),
  HTML_FILE: html,
  ZIP_FILE: zip,
  CHECKSUMS: checksums,
  SITE: brand.links.site ?? "",
  TELEGRAM: brand.links.telegram ?? "",
  // The bot's address as Telegram itself understands it, for the link that should open the app rather than a browser
  // tab on the t.me page. The app has done this since 3.2.0; the landing page did not, and ALEX noticed.
  TELEGRAM_DEEP: telegramDeepLink(brand.links.telegram ?? ""),
  EMAIL: brand.links?.email ?? "",
  GITHUB: brand.links.github ?? "",
  DONATE: brand.links.donate ?? "",
};

/** "https://t.me/CueListBot" becomes "tg://resolve?domain=CueListBot"; anything else is left alone. */
function telegramDeepLink(url) {
  const name = /t\.me\/([^/?#]+)/.exec(url)?.[1];
  return name === undefined ? url : `tg://resolve?domain=${name}`;
}

values.CONTACTS = [
  values.TELEGRAM,
  values.EMAIL,
  values.GITHUB,
  values.SITE,
].some((value) => value !== "")
  ? "yes"
  : "";

// Crawlers want an absolute picture address; without a domain the relative one still works in most of them.
values.OG_IMAGE =
  values.SITE === "" ? "og.png" : `${values.SITE.replace(/\/+$/, "")}/og.png`;

/** Fills `{{PLACEHOLDER}}` and keeps or drops `<!--if:KEY-->…<!--/if-->` blocks, innermost first. */
function render(template, values) {
  let out = template;

  // The closing tag may repeat the key or not; both are accepted so the template stays easy to read.
  const block = /<!--if:(\w+)-->((?:(?!<!--if:)[\s\S])*?)<!--\/if(?::\w+)?-->/;
  const blockNot =
    /<!--ifnot:(\w+)-->((?:(?!<!--if:)[\s\S])*?)<!--\/ifnot(?::\w+)?-->/;

  for (let i = 0; i < 50; i++) {
    let changed = false;
    out = out.replace(block, (_match, key, body) => {
      changed = true;
      return values[key] ? body : "";
    });
    out = out.replace(blockNot, (_match, key, body) => {
      changed = true;
      return values[key] ? "" : body;
    });
    if (!changed) break;
  }

  return out.replace(/\{\{(\w+)\}\}/g, (_match, key) => values[key] ?? "");
}

const template = readFileSync(`${site}index.template.html`, "utf8");
const page = render(template, values);

const leftovers = page.match(/\{\{\w+\}\}|<!--\/?if/);
if (leftovers != null) {
  throw new Error(
    `the template still has ${leftovers[0]} in it: check the placeholder and block names`,
  );
}

writeFileSync(`${site}index.html`, page, "utf8");

mkdirSync(`${site}img`, { recursive: true });
mkdirSync(`${site}download`, { recursive: true });

const images = ["setlist", "playing", "editor", "about"];
for (const name of images) {
  copyFileSync(`docs/screenshots/${name}.png`, `${site}img/${name}.png`);
}

copyFileSync("public/og.png", `${site}og.png`);

// The landing page wears the app's own icons: one for the browser tab and one for a phone that saves the page to its
// home screen. They are taken from the same files the app itself is built with, so there is nothing to draw twice.
mkdirSync(`${site}icons`, { recursive: true });
const icons = ["icon-32.png", "icon-180.png"];
for (const name of icons) {
  copyFileSync(`public/icons/${name}`, `${site}icons/${name}`);
}

// Archives of earlier versions are cleared out first. They are written here and nowhere else, and one left behind is one
// more file sitting on the site that nothing links to: 3.0.0 and 3.1.0 were still downloadable next to 3.1.1.
for (const name of readdirSync(`${site}download`)) {
  if (/^cuelist-.*\.zip$/.test(name) && name !== zip) {
    rmSync(`${site}download/${name}`);
  }
}

const downloads = [
  [`dist/${html}`, `${site}download/${html}`],
  [`dist/${zip}`, `${site}download/${zip}`],
  [`dist/${checksums}`, `${site}download/${checksums}`],
];
for (const [from, to] of downloads) {
  copyFileSync(fileURLToPath(new URL(from, root)), to);
}

const missing = ["SITE", "TELEGRAM", "EMAIL", "GITHUB", "DONATE"].filter(
  (key) => values[key] === "",
);

console.log(
  `site/index.html  ${(statSync(`${site}index.html`).size / 1024).toFixed(0)} KB`,
);
for (const name of images) {
  console.log(`site/img/${name}.png`);
}
for (const [from, to] of downloads) {
  console.log(
    `${to.replace(site, "site/").replace(/\\/g, "/")}  (from ${from})`,
  );
}
if (missing.length > 0) {
  console.log(
    `\nstill empty in brand.json: ${missing.join(", ")} — those blocks are left out of the page`,
  );
}
