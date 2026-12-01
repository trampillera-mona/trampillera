import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../app/public/shared/trampillera-analytics.js", import.meta.url), "utf8");

function harness(initialConsent = null) {
  const values = new Map();
  if (initialConsent !== null) values.set("trampillera.analytics.consent.v1", initialConsent);
  const handlers = {};
  const intervals = new Map();
  const calls = [];
  let nextTimer = 1;
  const elements = {
    "visitor-consent": { hidden: true },
    "visitor-counter-value": { textContent: "—", title: "initial", removeAttribute(name) { if (name === "title") delete this.title; } },
    "visitor-consent-accept": { addEventListener(type, fn) { handlers.accept = fn; } },
    "visitor-consent-decline": { addEventListener(type, fn) { handlers.decline = fn; } },
    "visitor-privacy-settings": { addEventListener(type, fn) { handlers.settings = fn; } }
  };
  const document = { readyState: "complete", getElementById(id) { return elements[id] || null; }, addEventListener() {} };
  const window = {
    crypto: { randomUUID: () => "11111111-1111-4111-8111-111111111111" },
    setInterval(fn, ms) { const id = nextTimer++; intervals.set(id, { fn, ms }); return id; },
    clearInterval(id) { intervals.delete(id); }
  };
  const fetch = (url, options = {}) => {
    calls.push({ url, options });
    return Promise.resolve({ ok: true, json: async () => ({ visitors: 12, today: 3, pageviews: 21 }) });
  };
  vm.runInNewContext(source, {
    window, document, fetch, URLSearchParams,
    localStorage: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); },
      removeItem(key) { values.delete(key); }
    },
    sessionStorage: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); }
    },
    location: { search: "", pathname: "/" },
    Date, Math, Number, JSON, Promise, String, console
  });
  return { calls, intervals, handlers, elements, values };
}

test("no analytics requests or polling occur before consent", () => {
  const app = harness();
  assert.equal(app.calls.length, 0);
  assert.equal(app.intervals.size, 0);
  assert.equal(app.elements["visitor-consent"].hidden, false);
});

test("declining analytics prevents requests and clears the visible counter", () => {
  const app = harness("no");
  assert.equal(app.calls.length, 0);
  assert.equal(app.intervals.size, 0);
  assert.equal(app.elements["visitor-counter-value"].textContent, "—");
});

test("accepting analytics starts visit measurement and one counter refresh timer", async () => {
  const app = harness();
  app.handlers.accept();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.calls.some(call => call.url === "/api/analytics/visit"), true);
  assert.equal(app.intervals.size, 1);
});

test("declining after acceptance stops polling and prevents later counter requests", async () => {
  const app = harness();
  app.handlers.accept();
  await new Promise(resolve => setImmediate(resolve));
  const callsBeforeDecline = app.calls.length;
  const timer = [...app.intervals.values()][0];
  app.handlers.decline();
  assert.equal(app.intervals.size, 0);
  assert.equal(app.elements["visitor-counter-value"].textContent, "—");
  timer.fn();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.calls.length, callsBeforeDecline);
});
