import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import solidPlugin from "vite-plugin-solid";
import { mockReaper } from "./mock/reaper.ts";

const pkg = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { version: string };

// `vite --mode mock` answers REAPER's requests itself (see mock/reaper.ts) instead of proxying them to a running REAPER.
export default defineConfig(({ mode }) => ({
  plugins: [
    solidPlugin(),
    tailwindcss(),
    viteSingleFile(),
    mode === "mock" && mockReaper(),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    proxy:
      mode === "mock"
        ? undefined
        : {
            "/_/": "http://127.0.0.1:8080",
          },
    open: "index.html",
  },
  build: {
    target: "esnext",
    // The display font has to be carried inside the built file: it is inlined as a data URI, so copying one HTML file
    // to REAPER's web root is still enough and the app asks nobody but REAPER for anything.
    assetsInlineLimit: 102_400,
  },
}));
