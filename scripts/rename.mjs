// Renames the product everywhere at once: the app, the built file, the landing page, the documentation and the
// package. The name lives in brand.json, and the generated things (the built HTML, the manifest, the landing page,
// the release archive) follow on their own — this script only touches the files that mention the name by hand.
//
//   npm run rename -- --name "CueDeck"
//   npm run rename -- --name "Новое Имя" --slug new-name
//   npm run rename -- --name "CueDeck" --dry-run
//
// Afterwards: npm run build && npm run release:pack && npm run site

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const path = (relative) => fileURLToPath(new URL(relative, root));
const read = (relative) => readFileSync(path(relative), "utf8");
const readJson = (relative) => JSON.parse(read(relative));

const TRANSLITERATION = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/** A file-system and package friendly form of the name: a Cyrillic name becomes a Latin one, `Новое Имя` → `novoe-imya`. */
function slugify(name) {
  return name
    .toLowerCase()
    .split("")
    .map((character) => TRANSLITERATION[character] ?? character)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseArgs(argv) {
  const options = { dryRun: false };

  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (argument === "--dry-run") options.dryRun = true;
    else if (argument === "--name") options.name = argv[++i];
    else if (argument === "--slug") options.slug = argv[++i];
    else if (argument === "--description") options.description = argv[++i];
    else if (argument === "--help" || argument === "-h") options.help = true;
    else throw new Error(`unknown argument: ${argument}`);
  }

  return options;
}

const options = parseArgs(process.argv.slice(2));
const brand = readJson("brand.json");
const pkg = readJson("package.json");

if (options.help || options.name == null) {
  console.log(`Current name: ${brand.name}
File:         ${brand.fileName}
Package:      ${pkg.name}

Usage: npm run rename -- --name "<new name>" [--slug <file-and-package-name>] [--description "<text>"] [--dry-run]

The slug defaults to a transliterated, lower-case form of the name.`);
  process.exit(options.name == null && !options.help ? 1 : 0);
}

const oldName = brand.name;
const oldFile = brand.fileName;
const oldSlug = oldFile.replace(/\.html$/, "");
const newName = options.name;
const newSlug = options.slug ?? slugify(newName);
const newFile = `${newSlug}.html`;

if (newName === oldName && newFile === oldFile) {
  console.log(`Nothing to do: the product is already called ${newName}.`);
  process.exit(0);
}

/** Files that mention the name or the file name by hand, with how they are rewritten. */
const edits = [
  {
    file: "brand.json",
    transform: (text) => {
      const data = JSON.parse(text);
      data.name = newName;
      data.fileName = newFile;
      if (options.description != null) data.description = options.description;
      return `${JSON.stringify(data, null, 2)}\n`;
    },
  },
  {
    file: "package.json",
    transform: (text) => {
      const data = JSON.parse(text);
      data.name = newSlug;
      if (options.description != null) data.description = options.description;
      return `${JSON.stringify(data, null, 2)}\n`;
    },
  },
  {
    file: "package-lock.json",
    transform: (text) =>
      text.replaceAll(`"name": "${oldSlug}"`, `"name": "${newSlug}"`),
  },
  {
    file: "index.html",
    // The name appears in the title, in the note for the home screen and in the licence comment at the top.
    transform: (text) =>
      replaceWords(text).replace(
        /(<meta\s+name="description"\s+content=")[^"]*(")/,
        `$1${options.description ?? brand.description}$2`,
      ),
  },
  { file: "README.md", transform: replaceWords },
  { file: "README.ru.md", transform: replaceWords },
  { file: "docs/MANUAL.md", transform: replaceWords },
  { file: "docs/MANUAL.ru.md", transform: replaceWords },
  { file: "docs/LAUNCH.ru.md", transform: replaceWords },
  // These name the built files, so they follow the file name as well.
  { file: "scripts/stamp-build.mjs", transform: replaceWords },
  { file: "scripts/pack-release.mjs", transform: replaceWords },
  { file: "scripts/build-site.mjs", transform: replaceWords },
  { file: "scripts/check-pwa.mjs", transform: replaceWords },
  { file: ".github/workflows/ci.yml", transform: replaceWords },
  { file: ".github/workflows/release.yml", transform: replaceWords },
];

/** The display name, and every form of the file name that carries the slug (`<slug>.html`, `<slug>.webmanifest`). */
function replaceWords(text) {
  return text
    .replaceAll(oldName, newName)
    .replaceAll(oldFile, newFile)
    .replaceAll(oldSlug, newSlug);
}

console.log(
  `${oldName} (${oldFile}) → ${newName} (${newFile}), package name ${newSlug}\n`,
);

let changed = 0;
for (const { file, transform } of edits) {
  let before;
  try {
    before = read(file);
  } catch {
    console.log(`  ${file}: not in the repository, skipped`);
    continue;
  }

  const after = transform(before);
  if (after === before) {
    console.log(`  ${file}: already up to date`);
    continue;
  }

  changed += 1;
  const count = countDifferences(before, after);
  console.log(`  ${file}: ${count} line(s) updated`);
  if (!options.dryRun) {
    writeFileSync(path(file), after, "utf8");
  }
}

/** How many lines differ, which is what a person wants to see rather than a byte count. */
function countDifferences(before, after) {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  const length = Math.max(beforeLines.length, afterLines.length);
  let count = 0;
  for (let i = 0; i < length; i++) {
    if (beforeLines[i] !== afterLines[i]) count += 1;
  }
  return count;
}

// Nothing may keep the old name: a stale mention is exactly what makes a rename look unfinished. The scripts and
// workflows are scanned as well, because they name the built files.
if (options.dryRun) {
  console.log(
    `\n${changed} file(s) would change. Run again without --dry-run to do it.`,
  );
} else {
  const candidates = new Set(edits.map((edit) => edit.file));
  for (const directory of ["scripts", ".github/workflows"]) {
    for (const entry of readdirSync(path(directory))) {
      if (entry.endsWith(".mjs") || entry.endsWith(".yml")) {
        candidates.add(`${directory}/${entry}`);
      }
    }
  }

  const leftovers = [];
  for (const file of candidates) {
    let text;
    try {
      text = read(file);
    } catch {
      continue;
    }
    if (text.includes(oldName) || text.includes(oldSlug)) {
      leftovers.push(file);
    }
  }

  console.log(`\n${changed} file(s) changed.`);
  if (leftovers.length > 0) {
    console.log("These still mention the old name — check them by hand:");
    for (const file of leftovers) console.log(`  ${file}`);
  } else {
    console.log("No file mentions the old name any more.");
  }
  console.log("Now run: npm run build && npm run release:pack && npm run site");
  console.log(
    "And redraw the preview card, which has the name drawn into it: npm run og",
  );
}
