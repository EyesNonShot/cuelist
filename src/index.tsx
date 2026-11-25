/// <reference types="vite/client" />

/* @refresh reload */
import { render } from "solid-js/web";

import App from "./App";
import { BRAND, licenceNotice } from "./brand";
import { lang } from "./i18n";
import "./index.css";

document.documentElement.lang = lang;
document.title = BRAND.name;

// So that anybody who opens the developer console sees who wrote this and under which licence.
console.info(licenceNotice());

const root = document.getElementById("root");

if (root == null) {
  throw new Error("Root element not found");
}

render(() => <App />, root);
