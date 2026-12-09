import { readFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "vite";

// Local dev only: serve the gitignored App Check debug token file.
// `appcheck-debug-token.local.js` is NEVER imported by the module graph
// and is NOT in public/, so it never lands in the production bundle
// (dist/). The dev server only serves it at this one URL; the file
// itself stays out of the repo (see .gitignore).
const TOKEN_FILE = "appcheck-debug-token.local.js";

function localDebugTokenPlugin() {
  return {
    name: "local-appcheck-debug-token",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url !== `/${TOKEN_FILE}`) return next();
        try {
          const contents = await readFile(
            path.join(server.config.root, TOKEN_FILE),
            "utf8"
          );
          res.setHeader("Content-Type", "text/javascript");
          res.end(contents);
        } catch {
          res.statusCode = 404;
          res.end("// no local App Check debug token configured");
        }
      });
    },
  };
}

export default defineConfig({
  // No special config needed. `npm run dev` serves on http://localhost:5173
  // (localhost is required for the Chrome Prompt API / on-device inference).
  plugins: [localDebugTokenPlugin()],
  server: {
    port: 5173,
  },
});
