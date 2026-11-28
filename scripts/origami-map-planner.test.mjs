import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync(new URL('../app/public/worlds-play/index.html', import.meta.url), 'utf8');

test('Origami Pulse Gate is present on the planner splash and targets the map workspace', () => {
  assert.equal((html.match(/class="origami-pulse-gate"/g) || []).length, 1);
  assert.match(html, /<a class="origami-pulse-gate" href="#mars-map-workspace"/);
  assert.match(html, /id="mars-map-workspace"/);
  assert.match(html, /aria-label="Enter the Mars map workspace"/);
});

test('Origami Pulse Gate has accessible focus and reduced-motion behavior', () => {
  assert.match(html, /\.origami-pulse-gate:focus-visible/);
  assert.match(html, /@media\(prefers-reduced-motion:reduce\)[\s\S]*?\.origami-pulse-gate\{animation:none;transition:none\}/);
  assert.match(html, /@keyframes origamiGatePulse/);
});

test('Origami Pulse Gate label is localized in authored English and Russian dictionaries', () => {
  assert.match(html, /EN:\{[^}]*enterPlanner:'ENTER MAP PLANNER'/);
  assert.match(html, /RU:\{[^}]*enterPlanner:'ОТКРЫТЬ ПЛАНИРОВЩИК КАРТ'/);
});

const worldRoot = '../app/public/worlds-play/';
const readWorld = (file) => readFileSync(new URL(worldRoot + file, import.meta.url), 'utf8');
const baseMap = readWorld('packs/mars/mars-base-map.svg');
const layerFiles = [
  'terrain',
  'infrastructure',
  'resources',
  'operations',
  'environment',
  'scenario',
].map((name) => [name, readWorld(`packs/mars/layer-${name}.svg`)]);

test('Mars print masters share the same A4 landscape canvas and complete 9×7 grid', () => {
  for (const [name, source] of [['base-map', baseMap], ...layerFiles]) {
    assert.match(source, /width="259mm" height="200mm"/, `${name}: physical print area`);
    assert.match(source, /viewBox="0 0 1100 850"/, `${name}: shared SVG canvas`);
    assert.match(source, /width="900" height="700"/, `${name}: shared map frame`);
    assert.match(source, /x="62" y="760">G/, `${name}: seventh row label`);
  }
  for (const [name, source] of layerFiles) {
    assert.match(source, /M100 810H1000/, `${name}: bottom grid boundary`);
    assert.match(source, /M200 110V810/, `${name}: vertical grid lines reach row G`);
    assert.match(source, /M100 210H1000/, `${name}: top row boundary`);
  }
  assert.match(baseMap, /<pattern id="grid" width="100" height="100"/);
  assert.doesNotMatch(baseMap, /<text x="7" y="18"[^>]*>A<\/text>/);
});

test('Mars points of interest and rover start match the dossier coordinates', () => {
  const resources = layerFiles.find(([name]) => name === 'resources')[1];
  const operations = layerFiles.find(([name]) => name === 'operations')[1];
  const dossier = readWorld('packs/mars/mars-world-dossier-v0.2.md');
  for (const coordinate of ['C03', 'B07', 'F08']) assert.match(dossier, new RegExp(coordinate));
  assert.match(resources, /POI-01 · C03/);
  assert.match(resources, /POI-02 · B07/);
  assert.match(resources, /POI-03 · F08/);
  assert.match(resources, /M332 360l18-30/);
  assert.match(resources, /M732 260l18-30/);
  assert.match(resources, /M832 660l18-30/);
  assert.match(operations, /cx='550' cy='460'/);
  assert.match(operations, /ROVER-01/);
  assert.match(dossier, /900 × 700 units/);
});

test('Interactive preview is not misrepresented as the print-ready aligned map', () => {
  assert.match(html, /ILLUSTRATIVE PREVIEW · NOT TO SCALE/);
  assert.match(html, /PRINT MAP PREVIEW/);
  assert.match(html, /six aligned 9×7 overlays in the Mars World Pack/);
  assert.match(html, /@page\{size:A4 landscape;margin:8mm\}/);
});

test('Unfinished locales are disabled and unsupported saved locales fall back to English', () => {
  assert.match(html, /<option value="SR" disabled>/);
  assert.match(html, /<option value="DE" disabled>/);
  assert.match(html, /if\(!translations\[code\]\)code='EN'/);
  assert.match(html, /\.sr-only\{/);
  assert.match(html, /class="skip-link" href="#mars-map-workspace"/);
});


const settlementRoot = '../app/public/worlds-play/settlements/mars-hc-04/';
const settlementPage = readFileSync(new URL(settlementRoot + 'index.html', import.meta.url), 'utf8');
const settlementLore = readWorld('packs/mars/mars-hc-04-lore.md');
const settlementSpec = JSON.parse(readWorld('packs/mars/mars-hc-04-specification.json'));

test('MARS-HC-04 settlement page, lore and structured specification are connected', () => {
  assert.match(html, /MARS-HC-04 · THE BELL JAR/);
  assert.match(html, /href="\/worlds-play\/settlements\/mars-hc-04\//);
  assert.match(settlementPage, /MARS-HC-04/);
  assert.match(settlementPage, /THE BELL JAR/);
  assert.match(settlementPage, /PRINT \/ SAVE REFERENCE CARD/);
  assert.match(settlementPage, /ILLUSTRATIVE SCHEMATIC · NOT AN ENGINEERING DRAWING/);
  assert.match(settlementLore, /OMP-MARS-HC04-LOR-001/);
  assert.match(settlementLore, /UNVERIFIED ≠ FALSE/);
  assert.equal(settlementSpec.asset_id, 'OMP-MARS-HC04-SPEC-001');
  assert.equal(settlementSpec.habitat.nickname, 'The Bell Jar');
  assert.equal(settlementSpec.habitat.class, 'HC-04');
  assert.equal(settlementSpec.scenarios.length, 4);
});

test('MARS-HC-04 assets are registered with unique provenance IDs and canonical paths', () => {
  const registry = JSON.parse(readWorld('provenance/registry.json'));
  for (const id of ['OMP-MARS-HC04-HTML-001','OMP-MARS-HC04-LOR-001','OMP-MARS-HC04-SPEC-001']) {
    assert.ok(registry.assets.some(asset => asset.id === id), id + ' must be registered');
  }
});

const settlementBuilder = readFileSync(new URL(settlementRoot + 'settlement-builder.html', import.meta.url), 'utf8');

test('MARS-HC-04 printable settlement builder contains a playable board, tokens, scenarios and log', () => {
  assert.match(settlementPage, /settlement-builder\.html/);
  assert.match(settlementBuilder, /ASSEMBLY BOARD/);
  assert.match(settlementBuilder, /CUT-OUT TOKENS/);
  for (const scenario of ['DUST SEASON','THE SEAL INSPECTION','THE FIRST SAPLING','THE WATER RESERVE']) {
    assert.match(settlementBuilder, new RegExp(scenario));
  }
  assert.match(settlementBuilder, /OPERATIONS LOG/);
  assert.match(settlementBuilder, /window\.print\(\)/);
  assert.match(settlementBuilder, /UNVERIFIED ≠ FALSE/);
  assert.match(settlementBuilder, /OMP-MARS-HC04-KIT-001/);
});

test('MARS-HC-04 settlement builder is listed in the provenance registry', () => {
  const registry = JSON.parse(readWorld('provenance/registry.json'));
  assert.ok(registry.assets.some(asset =>
    asset.id === 'OMP-MARS-HC04-KIT-001' &&
    asset.path === '/worlds-play/settlements/mars-hc-04/settlement-builder.html'
  ));
});

const settlementVisualFiles = [
  ['OMP-MARS-HC04-VIS-004', 'residential-interior.svg'],
  ['OMP-MARS-HC04-VIS-005', 'research-greenhouse.svg'],
  ['OMP-MARS-HC04-VIS-006', 'medical-technical.svg'],
  ['OMP-MARS-HC04-VIS-007', 'paper-model.svg'],
];

test('MARS-HC-04 visual library includes four additional source SVGs with unique asset IDs', () => {
  const registry = JSON.parse(readWorld('provenance/registry.json'));
  for (const [id, filename] of settlementVisualFiles) {
    const asset = registry.assets.find(entry => entry.id === id);
    assert.ok(asset, id + ' must be registered');
    assert.equal(asset.path, '/worlds-play/assets/mars-hc-04/' + filename);
    const svg = readWorld('assets/mars-hc-04/' + filename);
    assert.match(svg, /<svg[^>]+viewBox=/);
    assert.match(svg, new RegExp(id));
    assert.match(svg, /FICTIONAL|CONCEPT|PAPER MODEL/);
    assert.match(settlementPage, new RegExp(filename));
  }
});

const mediaChannel = readWorld('media-channel.html');
test('MARS-HC-04 Visual Explorer opens all seven registered SVGs with navigation and original download', () => {
 assert.match(settlementPage,/id="visual-explorer"/);assert.match(settlementPage,/viewer-thumbs/);assert.match(settlementPage,/requestFullscreen/);assert.match(settlementPage,/viewer-download/);
 for(const filename of ['dome-exterior.svg','cutaway.svg','red-airlock.svg','residential-interior.svg','research-greenhouse.svg','medical-technical.svg','paper-model.svg'])assert.match(settlementPage,new RegExp(filename));
 assert.match(settlementPage,/ArrowLeft/);assert.match(settlementPage,/ArrowRight/);assert.match(settlementPage,/Escape/);
});
test('Worlds & Play Media Channel is an honest video-ready learning scaffold', () => {
 assert.match(mediaChannel,/MEDIA CHANNEL/);assert.match(mediaChannel,/VIDEO SOURCE NOT CONNECTED/);assert.match(mediaChannel,/ONBOARDING/);assert.match(mediaChannel,/EXPLORATION &amp; INSPECTION/);assert.match(mediaChannel,/ASSEMBLY/);assert.match(mediaChannel,/PLAY &amp; CREATE/);
 assert.match(mediaChannel,/No video is hosted, streamed, licensed or embedded yet/);
 const registry=JSON.parse(readWorld('provenance/registry.json'));assert.ok(registry.assets.some(asset=>asset.id==='OMP-MEDIA-CHANNEL-001'&&asset.path==='/worlds-play/media-channel.html'));
});

test('Bell Jar panel and Media Channel have direct launch actions from the Worlds & Play landing page', () => {
  const landing = readWorld('index.html');
  assert.ok(landing.includes('OPEN THE BELL JAR PANEL'));
  assert.ok(landing.includes('href="/worlds-play/settlements/mars-hc-04/"'));
  assert.ok(landing.includes('href="/worlds-play/media-channel.html"'));
  const settlement = readWorld('settlements/mars-hc-04/index.html');
  assert.ok(settlement.includes('href="/worlds-play/media-channel.html">MEDIA CHANNEL'));
  const media = readWorld('media-channel.html');
  assert.ok(media.includes('href="/worlds-play/settlements/mars-hc-04/">MARS-HC-04'));
});


const hc04MediaManifest = JSON.parse(readWorld('media/mars-hc-04-media-layers.json'));
test('Each MARS-HC-04 drawing has a typed media layer and a reserved, disconnected video connector', () => {
  assert.equal(hc04MediaManifest.media_layers.length, 7);
  const registry = JSON.parse(readWorld('provenance/registry.json'));
  assert.ok(registry.assets.some(asset => asset.id === 'OMP-MARS-HC04-MEDIA-MANIFEST-001' && asset.path === '/worlds-play/media/mars-hc-04-media-layers.json'));
  for (const layer of hc04MediaManifest.media_layers) {
    assert.ok(registry.assets.some(asset => asset.id === layer.asset_id), layer.asset_id);
    assert.ok(layer.media_id && layer.connector_id && layer.video.playlist);
    assert.equal(layer.video.status, 'planned');
    assert.equal(layer.video.source, null);
    assert.ok(layer.scene.length > 40);
  }
});
test('MARS-HC-04 Visual Explorer displays per-drawing media briefs without simulating video playback', () => {
  assert.match(settlementPage, /id="viewer-media"/);
  assert.match(settlementPage, /id="media-brief"/);
  assert.match(settlementPage, /function renderMedia/);
  assert.match(settlementPage, /VIDEO: NOT CONNECTED/);
  assert.match(settlementPage, /VIDEO CONNECTOR RESERVED/);
});


test('MARS-HC-04 Visual Explorer uses premium cinematic framing and responsive asset metadata', () => {
  assert.match(settlementPage, /PREMIUM PRESENTATION PASS/);
  assert.match(settlementPage, /viewer-stage:before/);
  assert.match(settlementPage, /radial-gradient\(ellipse at 50% 42%/);
  assert.match(settlementPage, /id="viewer-metadata"/);
  assert.match(settlementPage, /id="meta-asset-id"/);
  assert.match(settlementPage, /id="meta-connector-id"/);
  assert.match(settlementPage, /@media\(max-width:1100px\)/);
  assert.match(settlementPage, /prefers-reduced-motion:reduce/);
});


test('MARS-HC-04 Visual Explorer uses the registered JSON manifest as its single source of truth', () => {
  assert.match(settlementPage, /mars-hc-04-media-layers\\.json/);
  assert.match(settlementPage, /credentials: 'same-origin'/);
  assert.match(settlementPage, /response\\.ok/);
  assert.match(settlementPage, /manifest\\.media_layers/);
  assert.doesNotMatch(settlementPage, /const mediaLayers\\s*=\\s*\\[/);
  assert.match(settlementPage, /layer\\.video\\.status === 'connected'/);
});

test('MARS-HC-04 Visual Explorer validates manifest identifiers and safe SVG filenames', () => {
  assert.match(settlementPage, /function isValidLayer/);
  assert.match(settlementPage, /\\^\\[a-z0-9\\]\\[a-z0-9-\\]\\*\\\\\\.svg\\$/i);
  assert.match(settlementPage, /duplicate .* identifiers/i);
  assert.match(settlementPage, /textContent = layer\\.scene/);
  assert.match(settlementPage, /item\\.textContent = String\\(point\\)/);
  assert.match(settlementPage, /replaceChildren\\(\\)/);
});

test('MARS-HC-04 Visual Explorer exposes modal state and traps keyboard focus', () => {
  assert.match(settlementPage, /setAttribute\\('aria-hidden', 'true'\\)/);
  assert.match(settlementPage, /setAttribute\\('aria-hidden', 'false'\\)/);
  assert.match(settlementPage, /dialog\\.inert = true/);
  assert.match(settlementPage, /dialog\\.inert = false/);
  assert.match(settlementPage, /function handleDialogKeydown/);
  assert.match(settlementPage, /event\\.key !== 'Tab'/);
  assert.match(settlementPage, /event\\.key === 'Escape'/);
  assert.match(settlementPage, /lastFocusedElement\\.focus\\(\\)/);
});

test('MARS-HC-04 media manifest keeps drawing, media and connector identities unique', () => {
  const manifest = hc04MediaManifest;
  assert.equal(manifest.schema, 'trampillera.media-layer-manifest');
  assert.equal(new Set(manifest.media_layers.map(layer => layer.asset_id)).size, manifest.media_layers.length);
  assert.equal(new Set(manifest.media_layers.map(layer => layer.media_id)).size, manifest.media_layers.length);
  assert.equal(new Set(manifest.media_layers.map(layer => layer.connector_id)).size, manifest.media_layers.length);
  for (const layer of manifest.media_layers) {
    assert.match(layer.file, /^[a-z0-9][a-z0-9-]*\\.svg$/i);
    assert.equal(layer.video.status, 'planned');
    assert.equal(layer.video.source, null);
  }
});


test('All seven MARS-HC-04 source SVGs embed their registered asset identity', () => {
  const registry = JSON.parse(readWorld('provenance/registry.json'));
  const ids = [
    'OMP-MARS-HC04-VIS-001',
    'OMP-MARS-HC04-VIS-002',
    'OMP-MARS-HC04-VIS-003',
    'OMP-MARS-HC04-VIS-004',
    'OMP-MARS-HC04-VIS-005',
    'OMP-MARS-HC04-VIS-006',
    'OMP-MARS-HC04-VIS-007',
  ];
  for (const id of ids) {
    const asset = registry.assets.find(entry => entry.id === id);
    assert.ok(asset, id + ' must be registered');
    const filename = asset.path.split('/').pop();
    const svg = readWorld('assets/mars-hc-04/' + filename);
    assert.match(svg, new RegExp('<metadata>' + id + '</metadata>'));
  }
});


test('MARS-HC-04 inline JavaScript parses without syntax errors', () => {
  const scripts = [...settlementPage.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)]
    .map(match => match[1].trim())
    .filter(Boolean);
  assert.ok(scripts.length > 0, 'settlement page should contain its Visual Explorer module');
  for (const source of scripts) assert.doesNotThrow(() => new Script(source));
});

test('MARS-HC-04 media manifest conforms to the published JSON Schema contract', () => {
  const schema = JSON.parse(readWorld('../../../schemas/media-layer-manifest-v1.0.schema.json'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.properties.schema.const, hc04MediaManifest.schema);
  assert.equal(schema.properties.schema_version.const, hc04MediaManifest.schema_version);
  assert.deepEqual(schema.required, ['schema', 'schema_version', 'product', 'settlement', 'status', 'policy', 'media_layers']);
  const layerSchema = schema.properties.media_layers.items.properties;
  for (const layer of hc04MediaManifest.media_layers) {
    assert.match(layer.asset_id, new RegExp(layerSchema.asset_id.pattern));
    assert.match(layer.media_id, new RegExp(layerSchema.media_id.pattern));
    assert.match(layer.connector_id, new RegExp(layerSchema.connector_id.pattern));
    assert.match(layer.file, new RegExp(layerSchema.file.pattern));
    assert.ok(layer.scene.length >= layerSchema.scene.minLength);
  }
});
