import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const root = process.cwd();
const mime = { ".html":"text/html; charset=utf-8", ".mjs":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".css":"text/css; charset=utf-8" };
const server = http.createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = pathname === "/" ? "index.html" : normalize(pathname).replace(/^[/\\]+/, "");
    if (file.includes("..")) throw new Error("Invalid path");
    const body = await readFile(join(root, file));
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream", "cache-control":"no-store" });
    res.end(body);
  } catch { res.writeHead(404); res.end("Not Found"); }
});
server.listen(process.env.PORT || 8080, "0.0.0.0");
