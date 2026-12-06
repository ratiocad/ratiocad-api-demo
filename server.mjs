/**
 * RatioCAD API integration demo server (Node >= 20, zero dependencies)
 *
 * Responsibilities:
 *  1. Serve ./public statically (the demo pages, http://localhost:8123 in the browser)
 *  2. Reverse-proxy /api/* → the RatioCAD API (default https://ratiocad.com) and
 *     inject X-API-Key — structurally identical to a real integration where the
 *     partner's backend holds the key, and it also sidesteps browser CORS entirely.
 *
 * Setup: copy .env.example to .env and fill in your API_KEY, then `node server.mjs`.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---- Read .env (simple parser, no third-party dependencies) ----
let env = {};
try {
  env = Object.fromEntries(
    fs
      .readFileSync(path.join(__dirname, ".env"), "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.startsWith("#") && l.includes("="))
      .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
  );
} catch {
  console.error("[demo] No .env found — copy .env.example to .env and set API_KEY first.");
  process.exit(1);
}

const PORT = Number(env.PORT || 8123);
// Where the API lives. Point UPSTREAM at your own deployment or a local dev stack.
const UPSTREAM = (env.UPSTREAM || "https://ratiocad.com").replace(/\/$/, "");
const API_KEY = env.API_KEY || "";
// Viewer iframe host: https://ratiocad.com in production (the embed GLB is CDN
// edge-cached, so repeat previews of the same token open instantly);
// set it to a local frontend dev server when developing against a local stack.
const VIEWER_ORIGIN = (env.VIEWER_ORIGIN || "https://ratiocad.com").replace(/\/$/, "");
if (!API_KEY) {
  console.error("[demo] API_KEY missing in .env — create one in the RatioCAD dashboard and paste it in.");
  process.exit(1);
}

const PUBLIC_DIR = path.join(__dirname, "public");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".stl": "model/stl",
};

async function proxyApi(req, res) {
  // 1. Buffer the request body (demo files are a few dozen MB at most; a real
  //    integration should stream instead)
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);

  // 2. Forward only the necessary headers + inject X-API-Key
  const headers = {};
  const ct = req.headers["content-type"];
  if (ct) headers["content-type"] = ct;
  if (body.length) headers["content-length"] = String(body.length);
  headers["x-api-key"] = API_KEY;

  let upstream;
  try {
    upstream = await fetch(UPSTREAM + req.url, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
    });
  } catch (e) {
    res.writeHead(502, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: `Cannot reach the upstream API (${UPSTREAM}): ${e.message}` }));
    return;
  }

  // 3. Relay the response: fetch already decompressed the body, so only pass
  //    through content-type / disposition to keep headers consistent with the entity
  const outHeaders = {};
  for (const h of ["content-type", "content-disposition", "x-quota-remaining"]) {
    const v = upstream.headers.get(h);
    if (v) outHeaders[h] = v;
  }
  const buf = Buffer.from(await upstream.arrayBuffer());
  outHeaders["content-length"] = String(buf.length);
  res.writeHead(upstream.status, outHeaders);
  res.end(buf);
}

function serveStatic(req, res) {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.normalize(path.join(PUBLIC_DIR, urlPath));
  // path.relative stays inside PUBLIC_DIR only for legitimate subpaths — also blocks
  // the sibling-directory trick (`…/public-evil` startsWith `…/public` would pass)
  if (path.relative(PUBLIC_DIR, filePath).startsWith("..")) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  // Page config endpoint: the viewer iframe origin is injected from .env and read
  // by all demo pages from here
  if (req.url === "/config.json") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ viewerOrigin: VIEWER_ORIGIN }));
    return;
  }
  if (req.url.startsWith("/api/")) proxyApi(req, res);
  else serveStatic(req, res);
});

// Bind to loopback only — this demo is meant to run on a developer machine,
// and the API key never leaves the local process anyway
server.listen(PORT, "127.0.0.1", () => {
  console.log(`[demo] Running:    http://localhost:${PORT}`);
  console.log(`[demo] Upstream:   ${UPSTREAM} (key: ${API_KEY.slice(0, 14)}...)`);
  console.log(`[demo] Viewer host: ${VIEWER_ORIGIN}`);
});
