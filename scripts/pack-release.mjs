// Packs what a release publishes: the single HTML file, the web app manifest and the icons for a deployment that
// serves a folder, the manual, the example REAPER project and the licence — as a folder and as a zip, with
// SHA256SUMS next to them.
//
//   npm run build && npm run release:pack
//
// Takes the version from package.json, or from the first argument (`npm run release:pack -- 3.1.0`).

import { createHash } from "node:crypto";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { writeZip } from "./zip.mjs";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const brand = JSON.parse(readFileSync(new URL("brand.json", root), "utf8"));
const version = process.argv[2] ?? pkg.version;

const dist = fileURLToPath(new URL("dist/", root));
const target = fileURLToPath(new URL("dist/release/", root));
const html = brand.fileName ?? "cuelist.html";
const zip = fileURLToPath(new URL(`dist/cuelist-${version}.zip`, root));

const files = [
  [`dist/${html}`, html],
  ["dist/cuelist.webmanifest", "cuelist.webmanifest"],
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
  ["licenses/RobotoMono-OFL.txt", "licenses/RobotoMono-OFL.txt"],
];

// The example project ships read-only: opening it and pressing save in REAPER must not overwrite the example, it must
// ask for a name of your own. Two notes about that.
//
// The flag has to be cleared before this script can pack again, otherwise the copy over the old file fails, and it has
// to be set on the packed copy rather than on the repository file, because the template generator rewrites that one.
//
// It does not survive the zip: neither bsdtar nor Windows' own extractor restores the attribute, which was measured
// rather than assumed. The folder build keeps it, and the zip is why the manual tells people to save the project under
// their own name before they start.
const example = "Playback-Template.RPP";
const exampleTarget = `${target}${example}`;
if (existsSync(exampleTarget)) {
  chmodSync(exampleTarget, 0o666);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

for (const [from, to] of files) {
  cpSync(fileURLToPath(new URL(from, root)), `${target}${to}`);
}

chmodSync(exampleTarget, 0o444);

try {
  rmSync(zip, { force: true });
} catch {
  // Nothing to remove.
}

// `tar -a` used to build this, and it wrote whatever the machine thought: owner, permission bits, the moment each file
// was copied and the order the directory listing came back in. The archive on the site and the archive in the GitHub
// release were therefore different files. ALEX asked for them to match to the byte, so the zip is written by
// `scripts/zip.mjs` instead, and everything that goes into it is decided here.
const entries = [];
const walk = (dir, prefix) => {
  const names = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : 1,
  );
  for (const item of names) {
    const path = `${dir}${item.name}`;
    const name = `${prefix}${item.name}`;
    if (item.isDirectory()) {
      entries.push({ name: `${name}/`, data: Buffer.alloc(0), mode: 0o755 });
      walk(`${path}/`, `${name}/`);
    } else {
      // The permission bits are set from a rule rather than copied: git carries only the executable bit, so a Windows
      // checkout and a Linux one hand out different modes for the same file. The example project is the one exception,
      // and it is the reason the rule exists at all — it ships read-only so that saving it asks for a name.
      const mode = name === example ? 0o444 : 0o644;
      entries.push({ name, data: readFileSync(path), mode });
    }
  }
};
walk(target, "");

writeZip(zip, entries, releaseStamp(version));

/**
 * The moment written into every entry of the archive: the date this version was released, taken from CHANGELOG.md.
 *
 * It has to be something both machines agree on without being told, and the changelog is the one thing they share
 * that also does not move. The date of the commit was tried first and is the wrong thing: it makes the archive depend
 * on whether the packing happened before or after the release commit, and a build made a moment too early is stamped
 * with the previous commit's date. That is exactly how the release and the site came out different again — same files,
 * same bytes, a timestamp twenty minutes apart.
 */
function releaseStamp(version) {
  const changelog = readFileSync(new URL("CHANGELOG.md", root), "utf8");
  const released = new RegExp(
    `^## \\[${version.replace(/\./g, "\\.")}\\] — (\\d{4}-\\d{2}-\\d{2})`,
    "m",
  ).exec(changelog);
  // Noon rather than midnight: a zip entry dated the start of the day reads as a mistake.
  return released ? new Date(`${released[1]}T12:00:00Z`) : new Date(0);
}

const sha256 = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

const sums = [
  [html, `${target}${html}`],
  [`cuelist-${version}.zip`, zip],
]
  .map(([name, path]) => `${sha256(path)}  ${name}`)
  .join("\n");

writeFileSync(`${dist}SHA256SUMS`, `${sums}\n`, "utf8");

const list = entries.map((entry) => entry.name).sort();

console.log(
  `dist/cuelist-${version}.zip  ${(statSync(zip).size / 1024).toFixed(0)} KB`,
);
console.log(
  `  ${example}: только для чтения в папке — ${(statSync(exampleTarget).mode & 0o200) === 0 ? "да" : "НЕТ"}`,
);
for (const name of list) {
  console.log(`  ${name}`);
}
console.log(`dist/SHA256SUMS\n${sums}`);
