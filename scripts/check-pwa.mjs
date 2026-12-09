// Checks what the built single file promises a phone: that the manifest is there and readable, that the icons are
// real PNGs of the sizes they claim, that the page says it can run standalone, and what Chrome itself thinks about
// installing it (its own installability checks, over the DevTools protocol).
//
//   npm run build && npm run check:pwa

import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const entry = "cuelist.html";

// The first candidate that is really there. The paths differ between a Windows machine and a Linux runner, so each one
// is checked rather than trusted. Taking the first non-empty string instead meant that on GitHub a Windows path was
// handed to Playwright, and the whole check failed with "executable doesn't exist" while passing at home.
const candidates = [
  process.env.PLAYWRIGHT_CHROMIUM,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];
const executablePath = candidates.find(
  (path) => path != null && path !== "" && existsSync(path),
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
    const name = path === "/" ? entry : normalize(path).replace(/^[\\/]+/, "");
    try {
      const body = readFileSync(join(dist, name));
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

/** Width and height out of a PNG header, to prove the icons are the size the manifest claims. */
function pngSize(buffer) {
  const signature = buffer.subarray(0, 8).toString("hex");
  if (signature !== "89504e470d0a1a0a") return undefined;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const problems = [];
const { server, port } = await serve();
const browser = await chromium.launch({ executablePath });

try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`http://127.0.0.1:${port}/${entry}`);
  await page.waitForSelector("[data-status]");

  const link = await page.locator('link[rel="manifest"]').getAttribute("href");
  if (link == null) {
    problems.push("no manifest link in the page");
  } else {
    const manifest = JSON.parse(
      await page.evaluate(async (href) => {
        const response = await fetch(href);
        if (!response.ok) throw new Error(`manifest: HTTP ${response.status}`);
        return response.text();
      }, link),
    );

    console.log(
      `manifest: ${manifest.name} · ${manifest.display} · ${manifest.icons.length} icons`,
    );
    if (manifest.display !== "standalone")
      problems.push(`display is ${manifest.display}`);
    if (manifest.start_url == null) problems.push("no start_url");

    for (const icon of manifest.icons) {
      if (!icon.src.startsWith("data:image/png;base64,")) {
        problems.push(`${icon.sizes}: icon is not an inline PNG`);
        continue;
      }
      const size = pngSize(Buffer.from(icon.src.split(",")[1], "base64"));
      const expected = Number(icon.sizes.split("x")[0]);
      if (size == null || size.width !== expected || size.height !== expected) {
        problems.push(
          `${icon.sizes}: the PNG is ${size?.width ?? "?"}x${size?.height ?? "?"}`,
        );
      } else {
        console.log(
          `icon ${icon.sizes} ok (${size.width}x${size.height}, ${icon.purpose})`,
        );
      }
    }
  }

  const standalone = await page
    .locator('meta[name="apple-mobile-web-app-capable"]')
    .getAttribute("content");
  const touchIcon = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute("href");
  if (standalone !== "yes")
    problems.push("iOS: no apple-mobile-web-app-capable");
  if (touchIcon == null || !touchIcon.startsWith("data:image/png")) {
    problems.push("iOS: no inline apple-touch-icon");
  } else {
    const size = pngSize(Buffer.from(touchIcon.split(",")[1], "base64"));
    console.log(`apple-touch-icon ok (${size?.width}x${size?.height})`);
  }

  // Chrome's own verdict on installing this page. The shape of the answer differs between versions.
  const verdict = await cdp.send("Page.getInstallabilityErrors");
  const errors = verdict.errors ?? verdict.installabilityErrors ?? [];
  if (errors.length === 0) {
    console.log("Chrome: installable");
  } else {
    for (const error of errors) {
      console.log(
        `Chrome: ${error.errorId}${error.errorArguments?.length ? ` (${error.errorArguments.join(", ")})` : ""}`,
      );
    }
    // Two reasons are expected and harmless here:
    //  - in-incognito: Playwright always runs an incognito-like context, where Chrome never offers an install;
    //  - no-service-worker: the app is useless without REAPER on the same network anyway, and caching a page that
    //    cannot control anything would only show a frozen screen after a reload.
    const expected = new Set(["in-incognito", "no-service-worker"]);
    const unexpected = errors.filter((error) => !expected.has(error.errorId));
    if (unexpected.length > 0) {
      problems.push(
        `Chrome refuses the install: ${unexpected.map((e) => e.errorId).join(", ")}`,
      );
    }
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

console.log("\nthe built file carries everything a phone needs to install it");
