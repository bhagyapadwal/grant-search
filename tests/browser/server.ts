// Serve the static build with gzip so network throttling measures compressed transfers.
// Send the live site's security policy so the tests fail if it blocks something we need.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const types: Record<string, string> = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
};
const policy = /Content-Security-Policy: (.+)/.exec(await readFile("dist/_headers", "utf8"))![1];
createServer(async (request, response) => {
  const path = new URL(request.url!, "http://127.0.0.1").pathname;
  const file = resolve("dist", "." + path + (path.endsWith("/") ? "index.html" : ""));
  const type = types[extname(file)];
  const body = type && file.startsWith(resolve("dist") + sep) ? await readFile(file).catch(() => null) : null;
  const data = gzipSync(body ?? await readFile("dist/404.html"));
  response.writeHead(body ? 200 : 404, {
    "Content-Type": (body ? type : "text/html") + "; charset=utf-8",
    "Content-Security-Policy": policy,
    "Content-Encoding": "gzip", "Content-Length": data.length,
  });
  response.end(data);
}).listen(4391, "127.0.0.1");
