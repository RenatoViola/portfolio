import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname, resolve, sep } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = process.env.PORT || 4182;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
};

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    const name = decodeURIComponent(url.pathname.slice(1)) || "index.html";
    const file = resolve(root, name);
    const type = types[extname(file)];
    if (!file.startsWith(resolve(root) + sep) || !type) throw new Error("Not found");
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": type,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}).listen(Number(port), "127.0.0.1", () => console.log(`Local: http://127.0.0.1:${port}/`));
