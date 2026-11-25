// Checks the repository itself, the way a visitor and GitHub see it:
//   - every relative link in the documentation points at a file that exists;
//   - the workflows parse, and every action is pinned to a commit;
//   - the issue forms parse and have the fields GitHub requires;
//   - the changelog's newest version is the version in package.json.
//
//   npm run check:repo

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = fileURLToPath(new URL("../", import.meta.url));
const problems = [];
const skipped = new Set([
  ".git",
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  "site/download",
  "site/img",
  "templates/Backups",
]);

function walk(directory, predicate, found = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    const relativePath = relative(root, full).replace(/\\/g, "/");

    if (
      [...skipped].some(
        (skip) => relativePath === skip || relativePath.startsWith(`${skip}/`),
      )
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      walk(full, predicate, found);
    } else if (predicate(relativePath)) {
      found.push(relativePath);
    }
  }

  return found;
}

/** Links inside code fences and inline code are examples, not links. */
function markdownLinks(text) {
  const withoutFences = text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]*`/g, "");
  const links = [];
  const pattern = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

  for (const match of withoutFences.matchAll(pattern)) {
    links.push(match[1]);
  }

  return links;
}

// 1. Documentation links
const documents = walk(root, (path) => path.endsWith(".md"));
let linkCount = 0;

for (const document of documents) {
  const text = readFileSync(join(root, document), "utf8");

  for (const link of markdownLinks(text)) {
    if (
      /^(https?:|mailto:|#)/.test(link) ||
      link.includes("<") ||
      link.includes("{{")
    ) {
      continue;
    }

    linkCount += 1;
    const target = resolve(
      dirname(join(root, document)),
      link.split("#")[0].split("?")[0],
    );

    // A link that climbs out of the repository is not a path but a GitHub-relative address,
    // such as `../../releases/latest` from the README: GitHub resolves it, the file system cannot.
    if (relative(root, target).startsWith("..")) {
      continue;
    }

    if (!existsSync(target)) {
      problems.push(`${document}: the link "${link}" points at nothing`);
    }
  }
}

console.log(
  `${documents.length} markdown files, ${linkCount} relative links checked`,
);

// 2. Workflows
const workflows = walk(join(root, ".github/workflows"), (path) =>
  path.endsWith(".yml"),
);
for (const workflow of workflows) {
  const text = readFileSync(join(root, workflow), "utf8");
  let parsed;
  try {
    parsed = parse(text);
  } catch (error) {
    problems.push(`${workflow}: does not parse — ${error.message}`);
    continue;
  }

  if (parsed?.on == null) problems.push(`${workflow}: no "on" trigger`);
  const jobs = Object.entries(parsed?.jobs ?? {});
  if (jobs.length === 0) problems.push(`${workflow}: no jobs`);

  for (const [name, job] of jobs) {
    if (job["runs-on"] == null)
      problems.push(`${workflow}: job "${name}" has no runs-on`);
    for (const step of job.steps ?? []) {
      const uses = step.uses;
      if (uses == null || uses.startsWith("./")) continue;
      if (!/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/.test(uses)) {
        problems.push(`${workflow}: "${uses}" is not pinned to a commit`);
      }
    }
  }
}

console.log(`${workflows.length} workflows parsed`);

// 3. Issue forms
const forms = walk(join(root, ".github/ISSUE_TEMPLATE"), (path) =>
  path.endsWith(".yml"),
);
const TYPES = new Set([
  "markdown",
  "input",
  "textarea",
  "dropdown",
  "checkboxes",
]);

for (const form of forms) {
  let parsed;
  try {
    parsed = parse(readFileSync(join(root, form), "utf8"));
  } catch (error) {
    problems.push(`${form}: does not parse — ${error.message}`);
    continue;
  }

  if (typeof parsed?.name !== "string" || parsed.name === "") {
    problems.push(`${form}: no name`);
  }
  if (typeof parsed?.description !== "string" || parsed.description === "") {
    problems.push(`${form}: no description`);
  }
  if (!Array.isArray(parsed?.body) || parsed.body.length === 0) {
    problems.push(`${form}: no body`);
    continue;
  }

  for (const item of parsed.body) {
    if (!TYPES.has(item.type)) {
      problems.push(`${form}: unknown field type "${item.type}"`);
      continue;
    }
    if (item.type === "markdown") continue;
    if (typeof item.id !== "string" || item.id === "") {
      problems.push(`${form}: a field of type "${item.type}" has no id`);
    }
    if (
      typeof item.attributes?.label !== "string" ||
      item.attributes.label === ""
    ) {
      problems.push(`${form}: field "${item.id}" has no label`);
    }
    if (item.type === "dropdown" && !Array.isArray(item.attributes?.options)) {
      problems.push(`${form}: dropdown "${item.id}" has no options`);
    }
  }
}

console.log(`${forms.length} issue forms parsed`);

// 4. The changelog and the package say the same version
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
const released = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)].map(
  (match) => match[1],
);

if (released.length === 0) {
  problems.push("CHANGELOG.md: no released version in it");
} else if (!released.includes(pkg.version)) {
  problems.push(
    `CHANGELOG.md: version ${pkg.version} from package.json is not in the changelog (has ${released.join(", ")})`,
  );
} else {
  console.log(`changelog and package.json agree on ${pkg.version}`);
}

for (const link of ["../../releases/tag/v", "../../compare/v"]) {
  if (!changelog.includes(link)) {
    problems.push(`CHANGELOG.md: no link definitions for releases (${link}…)`);
    break;
  }
}

// 5. Files a public repository is expected to have
for (const expected of [
  "README.md",
  "LICENSE",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
]) {
  if (!existsSync(join(root, expected))) {
    problems.push(`${expected} is missing`);
  }
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  "\nthe repository is consistent: links, workflows, issue forms, versions",
);
