// What the browser checks share: the built book on a local server, and Playwright's Chromium.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, sep } from "node:path";

// Pages are extensionless (conf.py: html_file_suffix = ""), so they go out as HTML.
const TYPES = {
  "": "text/html", ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml",
  ".csv": "text/csv", ".txt": "text/plain", ".woff2": "font/woff2", ".wasm": "application/wasm",
};

/** Serve the folder `site`; returns the server and its address. */
export async function serve(site) {
  const server = createServer((req, res) => {
    const path = join(site, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!(path + sep).startsWith(site + sep) || !existsSync(path) || statSync(path).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" });
    res.end(readFileSync(path));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

function playwright() {
  // A local install, else a global one (npm install -g playwright).
  for (const from of [import.meta.url, `${execSync("npm root -g").toString().trim()}/`]) {
    try {
      return createRequire(from)("playwright");
    } catch {}
  }
  throw new Error("Playwright is not installed: npm install -g playwright && npx playwright install chromium");
}

/** Chromium. CHROMIUM_PATH names another one; HTTPS_PROXY is used for all but the local server. */
export const launch = () => playwright().chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  // Chromium sends even 127.0.0.1 to a proxy unless the bypass names it.
  proxy: process.env.HTTPS_PROXY
    ? { server: process.env.HTTPS_PROXY, bypass: "<-loopback>,localhost,127.0.0.1" }
    : undefined,
});
