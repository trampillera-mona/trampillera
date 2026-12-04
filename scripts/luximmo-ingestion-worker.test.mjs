import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createLuximmoIngestionService } from "../app/luximmo-ingestion-service.js";

const workerPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../app/luximmo-ingestion-worker.js");

test("isolated worker parses authorised JSON input and preserves unverified state", () => {
  const payload = {
    "@graph": [{
      "@type": "Apartment", "@id": "https://agency.example/listings/100",
      name: "Source-provided apartment",
      offers: { price: "210000", priceCurrency: "EUR" },
      floorSize: { value: "70", unitCode: "MTK" },
      address: { streetAddress: "1 Example Street", addressLocality: "Vranje", addressCountry: "RS" },
      image: Array.from({ length: 6 }, (_, i) => "https://cdn.example/" + i + ".jpg")
    }]
  };
  const run = spawnSync(process.execPath, [workerPath], {
    input: JSON.stringify({ payload, context: { sourceName: "Test Agency", sourceUrl: "https://agency.example/feed" } }),
    encoding: "utf8", timeout: 5000, maxBuffer: 1024 * 1024
  });
  assert.equal(run.status, 0, run.stderr);
  const output = JSON.parse(run.stdout);
  assert.equal(output.ok, true);
  assert.equal(output.result.count, 1);
  assert.equal(output.result.listings[0].provenance.status, "UNVERIFIED");
  assert.equal(output.result.listings[0].media.images[0].rightsStatus, "UNCONFIRMED");
  assert.equal(output.result.listings[0].gallery.galleryReady, false);
});

test("worker rejects malformed input without emitting a success envelope", () => {
  const run = spawnSync(process.execPath, [workerPath], { input: "{", encoding: "utf8", timeout: 5000 });
  assert.notEqual(run.status, 0);
  assert.equal(run.stdout, "");
});

test("service supervises a real child process and exposes the parsed result", async () => {
  const service = createLuximmoIngestionService({ workerPath });
  const job = service.enqueue({ "@type":"House", name:"Queue test", image:["https://cdn.example/one.jpg"] }, { sourceName:"Queue Test" });
  assert.ok(["RUNNING","QUEUED"].includes(job.status));
  let current;
  for (let attempt = 0; attempt < 60; attempt++) {
    current = service.get(job.id);
    if (current.status === "COMPLETED" || current.status === "FAILED") break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(current.status, "COMPLETED", current.error || "Worker did not finish");
  assert.equal(current.result.count, 1);
  assert.equal(current.result.listings[0].provenance.status, "UNVERIFIED");
  assert.equal(service.status().worker.containerIsolation, false);
  service.stop();
});
