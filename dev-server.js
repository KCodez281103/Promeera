// Local preview: serves public/ and /api/deals. Set FIXTURE=1 to use test/fixture.xml instead of the live feed.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import handler from "./api/deals.js";
import { parseFeed } from "./lib/parse.js";

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const root = new URL("./public/", import.meta.url).pathname;

http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/api/deals") {
    if (process.env.FIXTURE) {
      const deals = parseFeed(await readFile(new URL("./test/fixture.xml", import.meta.url), "utf8"));
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ updatedAt: new Date().toISOString(), source: "HotUKDeals", deals }));
    }
    const shim = Object.assign(res, {
      status(c) { res.statusCode = c; return shim; },
      json(o) { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); },
    });
    return handler(req, shim);
  }
  let file = normalize(join(root, path === "/" ? "index.html" : path));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (!extname(file)) file += ".html";
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" });
    res.end(await readFile(join(root, "404.html")));
  }
}).listen(process.env.PORT || 3000, () => console.log("http://localhost:" + (process.env.PORT || 3000)));
