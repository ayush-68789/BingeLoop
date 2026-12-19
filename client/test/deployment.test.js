import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createFrontendServer } from "../server.js";

const listen = (server) => new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const close = (server) => new Promise((resolve) => server.close(resolve));

test("production frontend serves nested pages and forwards API requests", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "bingeloop-frontend-"));
  await writeFile(path.join(root, "index.html"), "<h1>BingeLoop</h1>");
  const backend = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    res.writeHead(200, { "Content-Type": "application/json", "Set-Cookie": "session=example; Path=/" });
    res.end(JSON.stringify({ path: req.url, body }));
  });
  const backendPort = await listen(backend);
  const frontend = createFrontendServer({ backendUrl: `http://127.0.0.1:${backendPort}`, root });
  const frontendPort = await listen(frontend);
  try {
    const page = await fetch(`http://127.0.0.1:${frontendPort}/browse`);
    assert.equal(await page.text(), "<h1>BingeLoop</h1>");
    const api = await fetch(`http://127.0.0.1:${frontendPort}/api/example?value=1`, { method: "POST", body: "hello" });
    assert.deepEqual(await api.json(), { path: "/api/example?value=1", body: "hello" });
    assert.ok(api.headers.get("set-cookie"));
  } finally {
    await Promise.all([close(frontend), close(backend)]);
    await unlink(path.join(root, "index.html"));
    await rmdir(root);
  }
});
