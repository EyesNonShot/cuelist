// Checks that nothing private would be published: credentials, keys, personal machine paths and files that should
// never be in a repository. It also checks that the generated folders are ignored.
//
//   npm run check:secrets
//
// Runs in CI on every push, so a key pasted by accident is caught by the next commit rather than by a stranger.

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const SKIP_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  "site/download",
  "site/img",
  "templates/Backups",
]);

const SKIP_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".ico",
  ".woff",
  ".woff2",
  ".zip",
]);

/** Things that must never be in the repository, whatever the file is. */
const FORBIDDEN_FILES = [
  /^\.env/,
  /\.pem$/,
  /\.key$/,
  /^id_(rsa|ed25519|ecdsa)/,
  /^\.credentials/,
  /\.p12$/,
];

/** Patterns that mean a credential leaked. High confidence on purpose: a checker people learn to ignore is useless. */
const CREDENTIALS = [
  [
    "a private key",
    /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
  ],
  ["an AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["a Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["a GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["a Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["a Telegram bot token", /\b\d{8,12}:[A-Za-z0-9_-]{35}\b/],
  ["a Stripe secret", /\bsk_(?:live|test)_[A-Za-z0-9]{20,}\b/],
  [
    "an assigned secret",
    /(?<![\w-])(?:token|secret|password|passwd|api[_-]?key|private[_-]?key)\s*[:=]\s*["'`][^"'`\s]{12,}["'`]/i,
  ],
];

/** Somebody's own machine: paths like these make a project unusable for anyone else. */
const MACHINE_PATHS = [
  ["a Windows user folder", /[A-Z]:\\Users\\[A-Za-z0-9._-]+\\/],
  ["a home folder", /\/(?:home|Users)\/[a-z0-9._-]+\//],
];

const problems = [];
const notes = [];
const files = [];

function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    const path = relative(root, full).replace(/\\/g, "/");

    if (
      [...SKIP_DIRECTORIES].some(
        (skip) => path === skip || path.startsWith(`${skip}/`),
      )
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      walk(full);
      continue;
    }

    files.push(path);
  }
}

walk(root);

for (const path of files) {
  if (
    FORBIDDEN_FILES.some((pattern) => pattern.test(path.split("/").pop() ?? ""))
  ) {
    problems.push(
      `${path}: this kind of file does not belong in a repository at all`,
    );
    continue;
  }

  if (SKIP_EXTENSIONS.has(path.slice(path.lastIndexOf(".")))) {
    continue;
  }

  let text;
  try {
    text = readFileSync(join(root, path), "utf8");
  } catch {
    continue;
  }

  for (const [what, pattern] of CREDENTIALS) {
    if (pattern.test(text)) {
      problems.push(`${path}: looks like ${what}`);
    }
  }

  for (const [what, pattern] of MACHINE_PATHS) {
    if (pattern.test(text)) {
      problems.push(
        `${path}: mentions ${what}, which only exists on one machine`,
      );
    }
  }

  // Addresses are reported but do not fail the check: the author's own address is a contact on purpose.
  for (const match of text.matchAll(
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  )) {
    const address = match[0];
    if (
      /@(example\.(com|org)|contributor-covenant\.org|users\.noreply\.github\.com)$/.test(
        address,
      )
    ) {
      continue;
    }
    notes.push(`${path}: ${address}`);
  }
}

// The generated and machine-local folders must stay out of the repository.
const ignore = readFileSync(join(root, ".gitignore"), "utf8");
for (const path of [
  "node_modules",
  "dist",
  "site/download",
  "site/img",
  "templates/Backups",
]) {
  if (!ignore.includes(path)) {
    problems.push(`.gitignore does not ignore ${path}`);
  }
}

console.log(`${files.length} files checked for credentials and machine paths`);

if (notes.length > 0) {
  console.log(
    "\nAddresses in the repository (fine if you meant to publish them):",
  );
  for (const note of [...new Set(notes)]) console.log(`  ${note}`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  "\nnothing private found: no credentials, no personal paths, generated folders ignored",
);
