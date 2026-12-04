import http from "node:http";
import {readFile} from "node:fs/promises";
import {extname,resolve,sep,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=dirname(fileURLToPath(import.meta.url));
const mime={
  ".html":"text/html; charset=utf-8",
  ".mjs":"text/javascript; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".json":"application/json; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".svg":"image/svg+xml",
  ".png":"image/png"
};

const server=http.createServer(async(req,res)=>{
  if(req.method!=="GET" && req.method!=="HEAD"){
    res.writeHead(405,{"content-type":"text/plain; charset=utf-8","allow":"GET, HEAD"});
    res.end("Method Not Allowed");
    return;
  }
  try{
    const pathname=decodeURIComponent(new URL(req.url||"/","http://localhost").pathname);
    const relative=pathname==="/"?"index.html":pathname.replace(/^\/+/, "");
    const file=resolve(root,relative);
    if(file!==root && !file.startsWith(root+sep)){
      res.writeHead(403,{"content-type":"text/plain; charset=utf-8"});
      res.end("Forbidden");
      return;
    }
    const body=await readFile(file);
    res.writeHead(200,{
      "content-type":mime[extname(file).toLowerCase()]||"application/octet-stream",
      "content-length":body.length,
      "cache-control":"no-store",
      "x-content-type-options":"nosniff"
    });
    res.end(req.method==="HEAD"?undefined:body);
  }catch(error){
    const missing=error?.code==="ENOENT";
    res.writeHead(missing?404:500,{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"});
    res.end(missing?"Not Found":"Internal Server Error");
  }
});

const port=Number(process.env.PORT)||8080;
server.listen(port,"0.0.0.0",()=>console.log("OLAMAQ v0.6 listening on "+port));
