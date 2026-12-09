// Product identity, contacts and attribution, in one place.
//
// The values live in `brand.json` at the project root, because the release script (`scripts/stamp-build.mjs`) writes
// the same facts into the built file: fill it in once and everything — the About dialog, the console banner, the
// comment inside the delivered HTML — follows.

import raw from "../brand.json";

export interface Brand {
  /** Product name, shown in the header, the browser tab and the About dialog. */
  name: string;
  /** Short description, shown in the About dialog and in the HTML meta description. */
  description: string;
  /** Version of the built bundle, injected from package.json at build time. */
  version: string;
  /** Build date, injected at build time. */
  build: string;
  author: {
    name: string;
    role: string;
    /** Where reports and letters are sent. */
    email: string;
    /** Where the author's name leads when it is tapped: the profile they publish under. */
    url: string;
  };
  links: {
    /** Landing page or documentation. */
    site: string;
    /** Support chat or channel. */
    telegram: string;
    /** Source code, issues and feature requests. */
    github: string;
    /** Public contact address, shown in the About screen. Letters go to the author's own address instead. */
    email: string;
    /** Where users can thank the author. */
    donate: string;
  };
  /** The project this app is a fork of. Its MIT licence requires this notice to stay in the code and the builds. */
  upstream: {
    name: string;
    url: string;
    copyright: string;
    licence: string;
  };
}

export const BRAND: Brand = {
  ...(raw as Omit<Brand, "version" | "build">),
  version: __APP_VERSION__,
  build: __BUILD_DATE__,
};

/** The notice that must appear in every copy of the code and in every build. */
export function licenceNotice(): string {
  const author =
    BRAND.author.url === ""
      ? BRAND.author.name
      : `${BRAND.author.name} (${BRAND.author.url})`;
  return `${BRAND.name} ${BRAND.version} — ${BRAND.description}
© ${BRAND.build.slice(0, 4)} ${author}
Based on ${BRAND.upstream.name} (${BRAND.upstream.url}), ${BRAND.upstream.copyright}, ${BRAND.upstream.licence} licence.`;
}
