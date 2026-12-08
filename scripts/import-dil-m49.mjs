import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const M49_SOURCE_URL = "https://unstats.un.org/unsd/methodology/m49/overview/";

function cleanCell(value) {
  return value
    .replace(/<br\\s*\\/?\\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\\s+/g, " ")
    .trim();
}

/**
 * Parse the official UNSD M49 HTML table into neutral country-or-area records.
 * M49 is a statistical geography reference; it does not establish sovereignty.
 */
export function parseM49Html(html, { snapshotDate = null } = {}) {
  if (typeof html !== "string" || !html.trim()) throw new TypeError("M49 HTML input is required");
  const rows = [...html.matchAll(/<tr\\b[^>]*>([\\s\\S]*?)<\\/tr>/gi)];
  const records = [];
  const seen = new Set();

  for (const [, row] of rows) {
    const cells = [...row.matchAll(/<t[dh]\\b[^>]*>([\\s\\S]*?)<\\/t[dh]>/gi)].map((m) => cleanCell(m[1]));
    if (cells.length < 12) continue;
    const [globalCode, globalName, regionCode, regionName, subRegionCode, subRegionName,
      intermediateRegionCode, intermediateRegionName, countryOrArea, m49Code,
      isoAlpha2, isoAlpha3, ldc = "", lldc = "", sids = ""] = cells;
    if (!/^\\d{3}$/.test(m49Code) || !countryOrArea) continue;
    if (seen.has(m49Code)) throw new Error(`Duplicate M49 code in source table: ${m49Code}`);
    seen.add(m49Code);

    records.push({
      stableId: `UN-M49-${m49Code}`,
      preferredName: countryOrArea,
      aliases: [],
      sourceAuthority: "UNSD_M49",
      m49: {
        code: m49Code,
        globalCode: globalCode || null,
        globalName: globalName || null,
        regionCode: regionCode || null,
        regionName: regionName || null,
        subRegionCode: subRegionCode || null,
        subRegionName: subRegionName || null,
        intermediateRegionCode: intermediateRegionCode || null,
        intermediateRegionName: intermediateRegionName || null
      },
      iso3166: {
        alpha2: /^[A-Z]{2}$/.test(isoAlpha2) ? isoAlpha2 : null,
        alpha3: /^[A-Z]{3}$/.test(isoAlpha3) ? isoAlpha3 : null,
        mappingSource: "UNSD_M49_TABLE",
        mappingStatus: isoAlpha2 && isoAlpha3 ? "PRESENT_IN_M49_CROSSWALK" : "NO_M49_CROSSWALK_VALUE"
      },
      entityType: "UN_M49_COUNTRY_OR_AREA",
      recognitionStatus: "NOT_ASSESSED",
      controlStatus: "NOT_ASSESSED",
      statisticalIndicators: {
        leastDevelopedCountry: ldc.toLowerCase() === "x",
        landLockedDevelopingCountry: lldc.toLowerCase() === "x",
        smallIslandDevelopingState: sids.toLowerCase() === "x"
      },
      source: {
        url: M49_SOURCE_URL,
        title: "United Nations Statistics Division — Standard country or area codes for statistical use (M49)",
        retrievedAt: snapshotDate
      },
      confidence: "SOURCE_TABLE_PARSED_NOT_LEGALLY_ASSESSED",
      reviewState: "PENDING_EDITORIAL_REVIEW",
      notes: [
        "M49 is a statistical country-or-area classification and does not imply political or other affiliation.",
        "Recognition, sovereignty and effective control are not inferred from this record."
      ],
      changeHistory: [{
        action: "IMPORTED_FROM_OFFICIAL_M49_TABLE",
        date: snapshotDate,
        source: M49_SOURCE_URL
      }]
    });
  }

  if (!records.length) throw new Error("No M49 country-or-area rows were parsed; source format may have changed");
  return {
    schemaVersion: "1.0.0",
    datasetId: "DIL-GEOGRAPHIC-REGISTER-UN-M49",
    datasetStatus: "IMPORTED_SOURCE_SNAPSHOT_PENDING_REVIEW",
    sourceAuthority: "United Nations Statistics Division",
    sourceUrl: M49_SOURCE_URL,
    snapshotDate,
    recordCount: records.length,
    classificationDisclaimer: "UN M49 geographic groupings are for statistical use and do not imply political or other affiliation.",
    isoDisclaimer: "ISO alpha codes shown here are the crosswalk values published in the M49 table; this is not an independently licensed or complete ISO 3166-1 distribution.",
    records
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const inputPath = process.argv[2];
  const outputPath = process.argv[3] || "app/public/defence-industry-live/regions/m49-country-area-register.json";
  if (!inputPath) {
    process.stderr.write("Usage: node scripts/import-dil-m49.mjs <downloaded-m49-html> [output-json]\\n");
    process.exitCode = 2;
  } else {
    const snapshotDate = new Date().toISOString().slice(0, 10);
    const parsed = parseM49Html(readFileSync(inputPath, "utf8"), { snapshotDate });
    writeFileSync(outputPath, `${JSON.stringify(parsed, null, 2)}\\n`);
    process.stdout.write(`Wrote ${parsed.recordCount} M49 country-or-area records to ${outputPath}\\n`);
    process.stdout.write("All records remain pending editorial review; recognition and control are not inferred.\\n");
  }
}
