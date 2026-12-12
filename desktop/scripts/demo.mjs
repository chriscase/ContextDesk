// Build only the offline reader, then serve its in-memory assets on loopback.
// No dev server, filesystem routes, webview bridge or desktop boot script.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const branding = await readFile(new URL("../../branding.toml", import.meta.url), "utf8");
const product = branding
  .split("[product]")[1]
  ?.split(/^\[/m)[0]
  ?.match(/^name\s*=\s*"([^"]+)"/m)?.[1];
if (!product) throw new Error("Expected product.name in branding.toml");
const bundle = await build({
  configFile: false,
  envFile: false,
  publicDir: false,
  root: fileURLToPath(new URL("../src/demo", import.meta.url)),
  logLevel: "warn",
  esbuild: { jsx: "automatic" },
  define: { __SAMPLE_PRODUCT__: JSON.stringify(product) },
  build: { write: false, assetsInlineLimit: 0 },
});
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  webp: "image/webp",
  svg: "image/svg+xml",
};
const assets = new Map(bundle.output.map((entry) => ["/" + entry.fileName, entry]));
const server = createServer((req, res) => {
  const entry = assets.get(req.url === "/" ? "/index.html" : req.url);
  if (!entry || (req.method !== "GET" && req.method !== "HEAD")) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": types[entry.fileName.split(".").pop()],
    "Content-Security-Policy":
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(entry.type === "chunk" ? entry.code : entry.source);
});
const listen = (port) => server.listen(port, "127.0.0.1");
server.once("error", (error) => {
  if (error.code === "EADDRINUSE") listen(0);
  else throw error;
});
server.once("listening", () => {
  console.log(
    `\n  ${product} · Offline sample\n  http://127.0.0.1:${server.address().port}/\n\n  Ctrl+C to stop.\n`,
  );
});
listen(1451);
