import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const port = Number(process.env.PORT || 10000);
const types = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml"};
http.createServer(async (req,res)=>{
  if(req.url==="/health"){res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});return res.end(JSON.stringify({status:"ok",module:"TRAMPILLERA WEB3 LAB",mode:"isolated-simulation"}));}
  let pathname;
  try { pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname); } catch { res.writeHead(400); return res.end("Bad request"); }
  if(pathname==="/") pathname="/index.html";
  const file=path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end("Forbidden");}
  try {const info=await stat(file);if(!info.isFile()) throw new Error("not file");const body=await readFile(file);res.writeHead(200,{"content-type":types[path.extname(file)]||"application/octet-stream","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(body);}
  catch {res.writeHead(404,{"content-type":"text/plain; charset=utf-8"});res.end("Not found");}
}).listen(port,"0.0.0.0",()=>console.log("WEB3 LAB isolated container listening on "+port));
