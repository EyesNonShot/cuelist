// Checks the built landing page the way a visitor and a search engine see it: every request answers, every image
// loads, the download links point at files that exist, and the licence notice is there.
//
//   npm run site && npm run check:site

import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { executablePath } from "./chromium.mjs";

const site = fileURLToPath(new URL("../site/", import.meta.url));
const brand = JSON.parse(
  readFileSync(new URL("../brand.json", import.meta.url), "utf8"),
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".zip": "application/zip",
  ".txt": "text/plain; charset=utf-8",
  "": "application/octet-stream",
};

/** Width and height out of a PNG header, to prove a picture is the size the page claims. */
function pngSize(buffer) {
  if (buffer.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
    return undefined;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
    const name =
      path === "/" ? "index.html" : normalize(path).replace(/^[\\/]+/, "");
    try {
      const body = readFileSync(join(site, name));
      res.writeHead(200, {
        "Content-Type": TYPES[extname(name)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () =>
      resolve({ server, port: server.address().port }),
    );
  });
}

const problems = [];
const { server, port } = await serve();
const browser = await chromium.launch({ executablePath });

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  const failed = [];
  const errors = [];
  page.on("requestfailed", (request) => failed.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400)
      failed.push(`${response.status()} ${response.url()}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });

  if (failed.length > 0) {
    for (const url of failed)
      problems.push(`the page asked for something missing: ${url}`);
  }
  for (const text of errors) {
    problems.push(`console error: ${text}`);
  }

  const images = await page.evaluate(() =>
    Array.from(document.images).map((image) => ({
      src: image.getAttribute("src") ?? "",
      loaded: image.naturalWidth > 0,
    })),
  );
  for (const image of images) {
    if (!image.loaded) problems.push(`image did not load: ${image.src}`);
  }
  console.log(`${images.length} images loaded`);

  const title = await page.title();
  if (title.trim() === "" || title.includes("{{"))
    problems.push(`title looks wrong: ${title}`);
  console.log(`title: ${title}`);
  if (!title.includes(brand.name)) {
    problems.push(`title does not name the product: ${title}`);
  }

  const downloads = await page.evaluate(() =>
    Array.from(document.querySelectorAll("a[download]")).map((link) => ({
      href: link.getAttribute("href") ?? "",
      label: (link.textContent ?? "").trim(),
    })),
  );
  if (downloads.length < 2)
    problems.push("fewer than two download links on the page");
  for (const link of downloads) {
    const response = await page.request.get(
      new URL(link.href, page.url()).toString(),
    );
    if (!response.ok()) {
      problems.push(
        `download link "${link.label}" does not resolve: ${link.href} (${response.status()})`,
      );
    } else {
      console.log(
        `download ok: ${link.href} (${response.headers()["content-type"]}, ${(await response.body()).length} bytes)`,
      );
    }
  }

  const text = await page.evaluate(() => document.body.textContent ?? "");
  for (const expected of ["EyesNonShot", "Nikolay Arhipov", "MIT", "REAPER"]) {
    if (!text.includes(expected))
      problems.push(`the page never mentions ${expected}`);
  }
  if (text.includes("{{"))
    problems.push("an unfilled placeholder is visible on the page");

  // The picture messengers show when the link is shared: it has to exist and be the size they ask for.
  const ogImage = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  if (ogImage == null || ogImage === "") {
    problems.push("no og:image, so a shared link has no preview picture");
  } else if (/^https?:\/\//i.test(ogImage)) {
    // With a domain filled in, the page points at it, and that host is not this machine: check the file that gets
    // deployed there instead of going out to the network.
    const local = join(site, "og.png");
    if (!existsSync(local)) {
      problems.push(
        `og:image is ${ogImage}, but there is no site/og.png to deploy`,
      );
    } else {
      const size = pngSize(readFileSync(local));
      if (size?.width !== 1200 || size?.height !== 630) {
        problems.push(
          `site/og.png is ${size?.width ?? "?"}x${size?.height ?? "?"}, expected 1200x630`,
        );
      } else {
        console.log(
          `og:image points at ${ogImage}; site/og.png is ${size.width}x${size.height}`,
        );
      }
    }
  } else {
    const response = await page.request.get(
      new URL(ogImage, page.url()).toString(),
    );
    if (!response.ok()) {
      problems.push(
        `og:image does not resolve: ${ogImage} (${response.status()})`,
      );
    } else {
      const body = await response.body();
      const size = pngSize(body);
      if (size?.width !== 1200 || size?.height !== 630) {
        problems.push(
          `og:image is ${size?.width ?? "?"}x${size?.height ?? "?"}, expected 1200x630`,
        );
      } else {
        console.log(
          `og:image ok (${size.width}x${size.height}, ${(body.length / 1024).toFixed(0)} KB)`,
        );
      }
    }
  }

  const sections = await page.evaluate(
    () => Array.from(document.querySelectorAll("section")).length,
  );
  console.log(`${sections} sections, ${text.length} characters of text`);

  // Whatever brand.json declares has to be on the page: filling it in must be enough, with no template to edit.
  const declared = [
    ["website", brand.links?.site],
    ["Telegram", brand.links?.telegram],
    ["email", brand.links?.email],
    ["source code", brand.links?.github],
    ["donations", brand.links?.donate],
  ].filter(([, value]) => typeof value === "string" && value !== "");

  if (declared.length === 0) {
    console.log(
      "brand.json has no links yet: the contacts blocks are left out, as expected",
    );
  }

  // A link is not the only way for a value to be on the page. The site's own address belongs in the canonical link in
  // the head rather than in something to click: a page that offers itself to a visitor who is already reading it is a
  // dead end. Telegram is the other way round: its href carries the tg:// scheme so the app opens, and the ordinary
  // address lives beside it in data-telegram, which is what this looks at.
  const hrefs = await page.evaluate(() => [
    ...Array.from(document.querySelectorAll("a")).map(
      (a) => a.getAttribute("href") ?? "",
    ),
    ...Array.from(document.querySelectorAll('link[rel="canonical"]')).map(
      (link) => link.getAttribute("href") ?? "",
    ),
    ...Array.from(document.querySelectorAll("[data-telegram]")).map(
      (link) => link.getAttribute("data-telegram") ?? "",
    ),
  ]);
  for (const [what, value] of declared) {
    const found = hrefs.some((href) => href.includes(value));
    if (!found)
      problems.push(`${what} (${value}) is in brand.json but not on the page`);
    else console.log(`${what} link is on the page: ${value}`);
  }

  if (declared.length > 0 && !text.includes("под ключ")) {
    problems.push(
      "brand.json has contacts, but the page does not offer the build-it-for-you work",
    );
  }

  // A landing page that scrolls sideways on a phone is the classic give-away that nobody looked at it.
  for (const viewport of [
    { width: 1280, height: 900, name: "desktop" },
    { width: 390, height: 844, name: "phone" },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(150);

    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hero: document.querySelector("h1")?.getBoundingClientRect().height ?? 0,
      button:
        document.querySelector(".btn")?.getBoundingClientRect().width ?? 0,
      phoneImage:
        document.querySelector(".phone img")?.getBoundingClientRect().width ??
        0,
    }));

    if (layout.scrollWidth > layout.innerWidth + 1) {
      problems.push(
        `${viewport.name}: the page scrolls sideways (${layout.scrollWidth} > ${layout.innerWidth})`,
      );
    }
    if (layout.hero < 20 || layout.button < 40 || layout.phoneImage < 100) {
      problems.push(
        `${viewport.name}: the heading, the button or the phone picture is missing`,
      );
    }
    console.log(
      `${viewport.name}: no sideways scroll, heading ${Math.round(layout.hero)} px, button ${Math.round(layout.button)} px`,
    );
  }
} finally {
  await browser.close();
  server.close();
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log("\nthe landing page loads clean and every link works");
