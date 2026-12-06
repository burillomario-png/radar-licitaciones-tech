import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const origin = new URL(process.env.RADAR_TEST_ORIGIN);
const dist = new URL("../dist/", import.meta.url);
const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".svg", "image/svg+xml"]
]);
const assets = new Map();

for (const entry of await readdir(dist, { withFileTypes: true })) {
  const contentType = contentTypes.get(extname(entry.name));
  if (entry.isFile() && contentType) {
    assets.set("/" + entry.name, {
      body: await readFile(new URL(entry.name, dist)),
      contentType
    });
  }
}

const index = assets.get("/index.html");
if (!index) throw new Error("Falta dist/index.html.");
assets.set("/", index);

createServer((request, response) => {
  const asset = assets.get(request.url.split("?")[0]);

  if (!asset) {
    response.writeHead(404);
    response.end();
    return;
  }

  response.writeHead(200, { "Content-Type": asset.contentType });
  response.end(request.method === "HEAD" ? undefined : asset.body);
}).listen(Number(origin.port), origin.hostname);
