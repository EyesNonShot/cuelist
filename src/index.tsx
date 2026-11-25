/// <reference types="vite/client" />

/* @refresh reload */
import { render } from "solid-js/web";

import App from "./App";
import { BRAND, licenceNotice } from "./brand";
import { lang } from "./i18n";
import "./index.css";

import favicon from "./favicon-32x32.png";

document.documentElement.lang = lang;
document.title = BRAND.name;

for (const [rel, href] of [
  ["icon", favicon],
  ["apple-touch-icon", favicon],
] as const) {
  const link = document.createElement("link");
  link.rel = rel;
  link.href = href;
  document.head.appendChild(link);
}

// So that anybody who opens the developer console sees who wrote this and under which licence.
console.info(licenceNotice());

const root = document.getElementById("root");

if (root == null) {
  throw new Error("Root element not found");
}

render(() => <App />, root);
