import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function extractObject(name) {
  const marker = new RegExp('const\\s+' + name + '\\s*=\\s*\\{').exec(html);
  assert.ok(marker, 'Missing const ' + name);
  const start = marker.index + marker[0].lastIndexOf('{');
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) {
      return vm.runInNewContext('(' + html.slice(start, i + 1) + ')');
    }
  }
  throw new Error('Unclosed object literal: ' + name);
}

const ports = extractObject('portDefinitions');
const scenarios = extractObject('presetScenarios');
const expectedModules = ['energy','compute-1','compute-2','compute-3','compute-4','memory','quantum','jarviser'];

test('all eight registered modules have explicit port metadata', () => {
  assert.deepEqual(Object.keys(ports).sort(), [...expectedModules].sort());
});

test('all six reproducible scenarios are declared', () => {
  assert.deepEqual(Object.keys(scenarios).sort(), ['distributed','edge','hybrid','negative','quantum','security'].sort());
});

for (const [name, scenario] of Object.entries(scenarios)) {
  test(name + ' preset matches its declared compatibility expectation', () => {
    assert.ok(['HYBRID','EDGE','SECURITY','DISTRIBUTED','QUANTUM-RESEARCH'].includes(scenario.objective));
    const enabled = new Set(scenario.enabled);
    assert.ok(scenario.enabled.every(id => expectedModules.includes(id)), 'unknown enabled module');
    assert.equal(new Set(scenario.enabled).size, scenario.enabled.length, 'duplicate enabled module');
    const issues = [];
    for (const [index, [from, to, type]] of scenario.links.entries()) {
      assert.ok(ports[from], 'unknown source module: ' + from);
      assert.ok(ports[to], 'unknown target module: ' + to);
      if (!enabled.has(from) || !enabled.has(to)) issues.push('disabled module in link ' + (index + 1));
      if (!ports[from].output.includes(type) || !ports[to].input.includes(type)) issues.push('port mismatch in link ' + (index + 1));
    }
    const actual = issues.length ? 'FAILED' : 'DESIGNED';
    assert.equal(actual, scenario.expected, name + ' should be ' + scenario.expected + ' but was ' + actual + ': ' + issues.join('; '));
  });
}

test('negative fixture is deliberately incompatible and must never pass', () => {
  const scenario = scenarios.negative;
  assert.equal(scenario.expected, 'FAILED');
  assert.ok(scenario.links.some(([from,to,type]) => !ports[from].output.includes(type) || !ports[to].input.includes(type)));
});

test('all objective profiles are present in the analyzer', () => {
  for (const objective of ['HYBRID','EDGE','SPEED','SECURITY','AUTONOMOUS','DISTRIBUTED','QUANTUM-RESEARCH']) {
    assert.ok(html.includes(objective), 'missing objective ' + objective);
  }
});

test('baseline, compare and apply-suggestion controls are wired', () => {
  for (const id of ['set-baseline','compare-baseline','apply-top-suggestion','load-preset','run-preset-suite']) {
    assert.ok(html.includes("document.querySelector('#" + id + "')"), 'missing handler for ' + id);
  }
});
