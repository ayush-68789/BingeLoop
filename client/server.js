import http from "node:http";
import https from "node:https";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultRoot = fileURLToPath(new URL("./dist/", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

export function createFrontendServer({ backendUrl, root = defaultRoot }) {
  const backend = new URL(backendUrl);
  if (!["http:", "https:"].includes(backend.protocol)) throw new Error("BACKEND_URL must be an HTTP URL.");
  const base = path.resolve(root);
  return http.createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      const transport = backend.protocol === "https:" ? https : http;
      const upstream = transport.request({
        protocol: backend.protocol, hostname: backend.hostname, port: backend.port || undefined,
        method: req.method, path: req.url, headers: { ...req.headers, host: backend.host },
      }, (response) => {
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      });
      upstream.on("error", () => {
        if (!res.headersSent) res.writeHead(502, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, message: "Backend unavailable." }));
      });
      req.on("aborted", () => upstream.destroy());
      req.pipe(upstream);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405).end();
      return;
    }
    try {
      const decoded = decodeURIComponent(pathname);
      let file = path.resolve(base, "." + decoded);
      if (file !== base && !file.startsWith(base + path.sep)) {
        res.writeHead(404).end();
        return;
      }
      let info = await stat(file).catch(() => null);
      if (!info?.isFile()) {
        if (path.extname(decoded) && decoded !== "/") { res.writeHead(404).end(); return; }
        file = path.join(base, "index.html");
        info = await stat(file);
      }
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Content-Length": info.size });
      if (req.method === "HEAD") res.end();
      else createReadStream(file).pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.BACKEND_URL) throw new Error("Set BACKEND_URL to the backend service URL.");
  createFrontendServer({ backendUrl: process.env.BACKEND_URL })
    .listen(process.env.PORT || 5173, "0.0.0.0", () => console.log("BingeLoop frontend is listening."));
}
