// Packs what a release publishes: the single HTML file, the web app manifest and the icons for a deployment that
// serves a folder, the manual, the example REAPER project and the licence — as a folder and as a zip, with
// SHA256SUMS next to them.
//
//   npm run build && npm run release:pack
//
// Takes the version from package.json, or from the first argument (`npm run release:pack -- 3.1.0`).

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const brand = JSON.parse(readFileSync(new URL("brand.json", root), "utf8"));
const version = process.argv[2] ?? pkg.version;

const dist = fileURLToPath(new URL("dist/", root));
const target = fileURLToPath(new URL("dist/release/", root));
const html = brand.fileName ?? "playback-control.html";
const zip = fileURLToPath(
  new URL(`dist/playback-control-${version}.zip`, root),
);

const files = [
  [`dist/${html}`, html],
  ["dist/playback-control.webmanifest", "playback-control.webmanifest"],
  ["public/icons/icon-192.png", "icons/icon-192.png"],
  ["public/icons/icon-512.png", "icons/icon-512.png"],
  ["public/icons/icon-180.png", "icons/icon-180.png"],
  ["public/icons/icon-32.png", "icons/icon-32.png"],
  ["docs/MANUAL.ru.md", "MANUAL.ru.md"],
  ["docs/MANUAL.md", "MANUAL.md"],
  ["templates/Playback-Template.RPP", "Playback-Template.RPP"],
  ["README.md", "README.md"],
  ["README.ru.md", "README.ru.md"],
  ["LICENSE", "LICENSE"],
  ["licenses/PressStart2P-OFL.txt", "licenses/PressStart2P-OFL.txt"],
];

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

for (const [from, to] of files) {
  cpSync(fileURLToPath(new URL(from, root)), `${target}${to}`);
}

try {
  rmSync(zip, { force: true });
} catch {
  // Nothing to remove.
}

// `tar -a` picks the format from the extension: bsdtar on Windows and macOS, GNU tar on Linux both do this.
execFileSync("tar", ["-a", "-c", "-f", zip, "-C", target, "."], {
  stdio: "inherit",
});

const sha256 = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

const sums = [
  [html, `${target}${html}`],
  [`playback-control-${version}.zip`, zip],
]
  .map(([name, path]) => `${sha256(path)}  ${name}`)
  .join("\n");

writeFileSync(`${dist}SHA256SUMS`, `${sums}\n`, "utf8");

const list = execFileSync("tar", ["-t", "-f", zip], { encoding: "utf8" })
  .trim()
  .split("\n")
  .map((line) => line.replace(/^\.\//, ""))
  .filter((line) => line !== "")
  .sort();

console.log(
  `dist/playback-control-${version}.zip  ${(statSync(zip).size / 1024).toFixed(0)} KB`,
);
for (const name of list) {
  console.log(`  ${name}`);
}
console.log(`dist/SHA256SUMS\n${sums}`);
