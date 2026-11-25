// Serves the built landing page for a look in a browser: `npm run site:serve` then open the printed address.

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../site/", import.meta.url));
const port = Number(process.argv[2] ?? process.env.PORT ?? 4300);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".zip": "application/zip",
};

createServer((req, res) => {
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
    res.writeHead(404).end("not found: run `npm run site` first");
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`site: http://localhost:${port}/`);
});
