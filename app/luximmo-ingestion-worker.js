import { parsePropertyFeed, buildGalleryManifest } from "./luximmo-ingestion.js";

let input = "";
for await (const chunk of process.stdin) {
  input += chunk;
  if (Buffer.byteLength(input, "utf8") > 220 * 1024) {
    process.stderr.write("Input limit exceeded");
    process.exit(2);
  }
}
try {
  const request = JSON.parse(input);
  const result = parsePropertyFeed(request.payload, request.context || {});
  result.listings = result.listings.map(listing => ({ ...listing, gallery: buildGalleryManifest(listing) }));
  process.stdout.write(JSON.stringify({ ok:true, result }));
} catch (error) {
  process.stderr.write(String(error?.message || error).slice(0,1000));
  process.exitCode = 1;
}
