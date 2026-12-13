(() => {
  "use strict";

  const STORAGE_KEY = "luximmo.platform.workspace.v1";
  const EVENT_TYPES = new Set([
    "search:changed", "listing:created", "listing:selected",
    "listing:status-changed", "listing:deleted", "location:selected",
    "workspace:changed", "theme:changed", "records:exported"
  ]);
  const TRANSITIONS = {
    DRAFT: ["READY_FOR_REVIEW"],
    READY_FOR_REVIEW: ["DRAFT"]
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = (value) => String(value ?? "");
  const money = (value, currency = "EUR") => new Intl.NumberFormat(undefined, {
    style: "currency", currency, maximumFractionDigits: 0
  }).format(Number(value) || 0);
  const dateLabel = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date not supplied" : date.toLocaleString();
  };

  class ReactiveEventBus {
    constructor() { this.listeners = new Map(); }
    on(type, listener) {
      if (!EVENT_TYPES.has(type) || typeof listener !== "function") return () => {};
      const group = this.listeners.get(type) || new Set();
      group.add(listener);
      this.listeners.set(type, group);
      return () => group.delete(listener);
    }
    emit(type, detail = {}) {
      if (!EVENT_TYPES.has(type)) return;
      const event = Object.freeze({ type, detail, at: new Date().toISOString() });
      (this.listeners.get(type) || []).forEach(listener => {
        try { listener(event); } catch (error) { console.error("LUXIMMO event listener failed", error); }
      });
    }
  }

  const bus = new ReactiveEventBus();
  const emptyFilters = () => ({ q: "", purpose: "ALL", type: "ALL", minPrice: "", maxPrice: "", minArea: "", location: "" });
  const validRecord = (record) => record && typeof record === "object" &&
    typeof record.id === "string" && typeof record.title === "string" &&
    typeof record.country === "string" && typeof record.city === "string" &&
    Number.isFinite(Number(record.price)) && Number(record.price) > 0 &&
    Number.isFinite(Number(record.area)) && Number(record.area) > 0 &&
    ["DRAFT", "READY_FOR_REVIEW"].includes(record.status);

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        records: Array.isArray(raw.records) ? raw.records.filter(validRecord).slice(0, 500) : [],
        theme: raw.theme === "night" ? "night" : "day"
      };
    } catch {
      return { records: [], theme: "day" };
    }
  }

  const stored = readStore();
  const state = {
    records: stored.records,
    filters: emptyFilters(),
    selectedId: null,
    theme: stored.theme,
    events: [],
    persistence: true
  };

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        records: state.records,
        theme: state.theme,
        updatedAt: new Date().toISOString()
      }));
      state.persistence = true;
    } catch {
      state.persistence = false;
      showNotice("Browser storage is unavailable. Changes remain only until this page is closed.", "warning");
    }
  }

  function recordEvent(event) {
    state.events.unshift({ type: event.type, at: event.at });
    state.events = state.events.slice(0, 12);
    renderEventLog();
  }

  [
    "search:changed", "listing:created", "listing:selected",
    "listing:status-changed", "listing:deleted", "location:selected",
    "workspace:changed", "theme:changed", "records:exported"
  ].forEach(type => bus.on(type, recordEvent));

  function showNotice(message, kind = "info") {
    const node = $("#lux-platform-notice");
    if (!node) return;
    node.textContent = message;
    node.dataset.kind = kind;
    node.hidden = false;
  }

  function hideNotice() {
    const node = $("#lux-platform-notice");
    if (node) node.hidden = true;
  }

  function escapeCsv(value) {
    const input = text(value);
    return '"' + input.replace(/"/g, '""') + '"';
  }

  function updateUrl() {
    const url = new URL(window.location.href);
    const mapping = { q: "q", purpose: "intent", type: "type", minPrice: "min", maxPrice: "max", minArea: "area", location: "location" };
    Object.entries(mapping).forEach(([key, param]) => {
      const value = text(state.filters[key]).trim();
      if (value && value !== "ALL") url.searchParams.set(param, value);
      else url.searchParams.delete(param);
    });
    if (state.selectedId) url.searchParams.set("property", state.selectedId);
    else url.searchParams.delete("property");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }

  function restoreUrl() {
    const params = new URLSearchParams(window.location.search);
    state.filters = {
      q: params.get("q") || "",
      purpose: params.get("intent") || "ALL",
      type: params.get("type") || "ALL",
      minPrice: params.get("min") || "",
      maxPrice: params.get("max") || "",
      minArea: params.get("area") || "",
      location: params.get("location") || ""
    };
    state.selectedId = params.get("property") || null;
  }

  const style = document.createElement("style");
  style.textContent = `
    :root{--lux-ops-bg:#f1f4f1;--lux-ops-card:#fff;--lux-ops-ink:#17343b;--lux-ops-muted:#62777a;--lux-ops-line:#d8e1dc;--lux-ops-accent:#176d6a;--lux-ops-soft:#e4efea}
    html[data-lux-theme="night"]{--lux-ops-bg:#0b1720;--lux-ops-card:#13232d;--lux-ops-ink:#edf4f3;--lux-ops-muted:#a8b9bb;--lux-ops-line:#30434b;--lux-ops-accent:#75d2cc;--lux-ops-soft:#1b343b}
    #lux-platform{background:var(--lux-ops-bg);color:var(--lux-ops-ink);padding:72px 0;font-family:"DM Sans",sans-serif}
    #lux-platform *{box-sizing:border-box}
    #lux-platform .lux-op-shell{width:min(1240px,calc(100% - 40px));margin:auto}
    #lux-platform .lux-op-kicker{font:700 9px "JetBrains Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--lux-ops-accent)}
    #lux-platform h2{font:700 clamp(27px,4vw,42px) Manrope,sans-serif;letter-spacing:-.04em;margin:10px 0}
    #lux-platform .lux-op-lead{color:var(--lux-ops-muted);font-size:13px;line-height:1.7;max-width:760px}
    #lux-platform .lux-op-top{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:22px}
    #lux-platform .lux-op-actions{display:flex;flex-wrap:wrap;gap:8px}
    #lux-platform button,#lux-platform input,#lux-platform select{font:inherit}
    #lux-platform button{cursor:pointer}
    #lux-platform .lux-op-btn{border:1px solid var(--lux-ops-line);background:var(--lux-ops-card);color:var(--lux-ops-ink);border-radius:8px;padding:10px 13px;font-size:11px;font-weight:700}
    #lux-platform .lux-op-btn.primary{background:#102b35;color:#fff;border-color:#102b35}
    #lux-platform .lux-op-btn:focus-visible,#lux-platform input:focus-visible,#lux-platform select:focus-visible{outline:3px solid #c5a46a;outline-offset:2px}
    #lux-platform .lux-op-status{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--lux-ops-line);background:var(--lux-ops-card);border-radius:99px;padding:7px 10px;color:var(--lux-ops-muted);font:9px "JetBrains Mono",monospace}
    #lux-platform .lux-op-status:before{content:"";width:6px;height:6px;border-radius:50%;background:#c69d56}
    #lux-platform .lux-op-banner{padding:12px 14px;border:1px solid #d9c99e;background:#fbf6e9;color:#665735;border-radius:9px;font-size:11px;line-height:1.6;margin:16px 0}
    #lux-platform .lux-op-banner[data-kind="warning"]{border-color:#d9a78b;background:#fff2e9;color:#75472e}
    #lux-platform .lux-op-banner[hidden]{display:none}
    #lux-platform .lux-op-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0}
    #lux-platform .lux-op-stat{background:var(--lux-ops-card);border:1px solid var(--lux-ops-line);border-radius:11px;padding:15px;min-width:0}
    #lux-platform .lux-op-stat small{display:block;color:var(--lux-ops-muted);font-size:9px;letter-spacing:.1em;text-transform:uppercase}
    #lux-platform .lux-op-stat strong{display:block;font:700 24px Manrope,sans-serif;margin-top:8px;overflow-wrap:anywhere}
    #lux-platform .lux-op-layout{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(280px,.75fr);gap:14px;align-items:start}
    #lux-platform .lux-op-card{background:var(--lux-ops-card);border:1px solid var(--lux-ops-line);border-radius:12px;padding:17px;min-width:0}
    #lux-platform .lux-op-card h3{font:700 15px Manrope,sans-serif;margin:0 0 12px}
    #lux-platform .lux-op-filter{display:grid;grid-template-columns:2fr repeat(3,minmax(110px,1fr));gap:8px;margin-bottom:12px}
    #lux-platform .lux-op-filter label,#lux-platform .lux-op-form label{display:block;color:var(--lux-ops-muted);font-size:9px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:5px}
    #lux-platform .lux-op-filter input,#lux-platform .lux-op-filter select,#lux-platform .lux-op-form input,#lux-platform .lux-op-form select{width:100%;min-width:0;height:39px;border:1px solid var(--lux-ops-line);border-radius:7px;padding:0 9px;background:var(--lux-ops-card);color:var(--lux-ops-ink);font-size:11px}
    #lux-platform .lux-op-filter-extra{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
    #lux-platform .lux-op-results-head{display:flex;justify-content:space-between;gap:12px;align-items:center;color:var(--lux-ops-muted);font-size:10px;margin:10px 0}
    #lux-platform .lux-op-results{display:grid;gap:8px}
    #lux-platform .lux-op-listing{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;border:1px solid var(--lux-ops-line);border-radius:9px;padding:13px}
    #lux-platform .lux-op-listing h4{font:700 13px Manrope,sans-serif;margin:0 0 5px;overflow-wrap:anywhere}
    #lux-platform .lux-op-listing p{font-size:10px;color:var(--lux-ops-muted);margin:4px 0;line-height:1.5}
    #lux-platform .lux-op-listing small{font:9px "JetBrains Mono",monospace;color:var(--lux-ops-muted)}
    #lux-platform .lux-op-listing-actions{display:flex;flex-direction:column;gap:6px;justify-content:center}
    #lux-platform .lux-op-empty{border:1px dashed var(--lux-ops-line);border-radius:9px;padding:25px;text-align:center;color:var(--lux-ops-muted);font-size:11px;line-height:1.7}
    #lux-platform .lux-op-side{display:grid;gap:12px}
    #lux-platform .lux-op-form{display:grid;grid-template-columns:1fr 1fr;gap:9px}
    #lux-platform .lux-op-form .wide{grid-column:1/-1}
    #lux-platform .lux-op-form button{grid-column:1/-1}
    #lux-platform .lux-op-locations{display:flex;gap:6px;flex-wrap:wrap}
    #lux-platform .lux-op-chip{border:1px solid var(--lux-ops-line);background:var(--lux-ops-card);color:var(--lux-ops-ink);border-radius:30px;padding:7px 10px;font-size:9px}
    #lux-platform .lux-op-chip[aria-pressed="true"]{background:var(--lux-ops-soft);border-color:var(--lux-ops-accent)}
    #lux-platform .lux-op-chart{display:grid;gap:8px}
    #lux-platform .lux-op-bar{display:grid;grid-template-columns:85px 1fr 24px;gap:8px;align-items:center;font-size:9px;color:var(--lux-ops-muted)}
    #lux-platform .lux-op-track{height:8px;background:var(--lux-ops-soft);border-radius:99px;overflow:hidden}
    #lux-platform .lux-op-fill{height:100%;background:var(--lux-ops-accent);border-radius:99px}
    #lux-platform .lux-op-detail{font-size:10px;color:var(--lux-ops-muted);line-height:1.7}
    #lux-platform .lux-op-detail strong{color:var(--lux-ops-ink)}
    #lux-platform .lux-op-log{display:grid;gap:6px;max-height:150px;overflow:auto}
    #lux-platform .lux-op-log-item{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--lux-ops-line);padding:6px 0;font:9px "JetBrains Mono",monospace;color:var(--lux-ops-muted)}
    #lux-platform details{border:1px solid var(--lux-ops-line);border-radius:10px;background:var(--lux-ops-card);padding:13px}
    #lux-platform summary{cursor:pointer;font:700 11px Manrope,sans-serif}
    #lux-platform .lux-op-small{font-size:9px;color:var(--lux-ops-muted);line-height:1.6}
    #lux-command-palette{position:fixed;inset:0;z-index:120;display:none;place-items:start center;padding:14vh 16px 20px;background:rgba(5,20,27,.68)}
    #lux-command-palette.open{display:grid}
    #lux-command-palette .lux-cmd-box{width:min(560px,100%);background:var(--lux-ops-card);color:var(--lux-ops-ink);border:1px solid var(--lux-ops-line);border-radius:13px;padding:15px;box-shadow:0 24px 80px rgba(0,0,0,.3)}
    #lux-command-palette input{width:100%;height:44px;border:1px solid var(--lux-ops-line);border-radius:8px;padding:0 12px;background:var(--lux-ops-card);color:var(--lux-ops-ink)}
    #lux-command-palette .lux-cmd-items{display:grid;gap:5px;margin-top:10px}
    #lux-command-palette button{padding:11px;text-align:left;border:0;border-radius:7px;background:transparent;color:var(--lux-ops-ink);font-size:11px}
    #lux-command-palette button:hover,#lux-command-palette button:focus-visible{background:var(--lux-ops-soft)}
    @media(max-width:900px){#lux-platform .lux-op-layout{grid-template-columns:1fr}#lux-platform .lux-op-stats{grid-template-columns:repeat(2,1fr)}}
    @media(max-width:650px){#lux-platform{padding:55px 0}#lux-platform .lux-op-shell{width:calc(100% - 28px)}#lux-platform .lux-op-top{display:block}#lux-platform .lux-op-actions{margin-top:14px}#lux-platform .lux-op-filter{grid-template-columns:1fr 1fr}#lux-platform .lux-op-filter-extra{grid-template-columns:1fr 1fr}#lux-platform .lux-op-listing{grid-template-columns:1fr}#lux-platform .lux-op-listing-actions{flex-direction:row;flex-wrap:wrap}#lux-platform .lux-op-form{grid-template-columns:1fr}#lux-platform .lux-op-form .wide{grid-column:auto}}
    @media(prefers-reduced-motion:reduce){#lux-platform *{scroll-behavior:auto!important;transition:none!important}}
  `;
  document.head.appendChild(style);

  const section = document.createElement("section");
  section.id = "lux-platform";
  section.setAttribute("aria-labelledby", "lux-platform-title");
  section.innerHTML = `
    <div class="lux-op-shell">
      <div class="lux-op-top">
        <div><div class="lux-op-kicker">CINDERELLA APPLICATION SHELL · LUXIMMO PROPERTY DESK</div><h2 id="lux-platform-title">A working property workspace.</h2><p class="lux-op-lead">A reactive, local-first operations layer: create property records, filter your own inventory, review evidence, compare market context and share the current workspace state. This browser workspace is not a shared marketplace database.</p></div>
        <div class="lux-op-actions"><span class="lux-op-status" id="lux-op-mode">DEVICE-LOCAL WORKSPACE</span><button class="lux-op-btn" type="button" id="lux-op-theme">Day / night</button><button class="lux-op-btn" type="button" id="lux-op-command">Command ⌘K</button></div>
      </div>
      <div class="lux-op-banner" id="lux-platform-notice" role="status" aria-live="polite">No live property feed is connected. Only records you create in this browser appear below; nothing is represented as a verified public listing.</div>
      <div class="lux-op-stats" aria-live="polite">
        <article class="lux-op-stat" data-lux-block="inventory-summary"><small>Local property records</small><strong id="lux-op-count">0</strong></article>
        <article class="lux-op-stat" data-lux-block="draft-summary"><small>Draft records</small><strong id="lux-op-drafts">0</strong></article>
        <article class="lux-op-stat" data-lux-block="review-summary"><small>Ready for human review</small><strong id="lux-op-review">0</strong></article>
        <article class="lux-op-stat" data-lux-block="price-summary"><small>Average asking €/m²</small><strong id="lux-op-average">—</strong></article>
      </div>
      <div class="lux-op-layout">
        <section class="lux-op-card" data-lux-block="property-search-results" aria-labelledby="lux-op-search-title">
          <h3 id="lux-op-search-title">Property inventory · your local records</h3>
          <div class="lux-op-filter">
            <div><label for="lux-op-q">Search title or location</label><input id="lux-op-q" type="search" placeholder="City, district, property name"></div>
            <div><label for="lux-op-purpose">Intent</label><select id="lux-op-purpose"><option value="ALL">Any intent</option><option value="BUY">Buy</option><option value="RENT">Rent</option><option value="INVEST">Invest</option><option value="SELL">Sell</option></select></div>
            <div><label for="lux-op-type">Property type</label><select id="lux-op-type"><option value="ALL">Any type</option><option>Residential</option><option>Commercial</option><option>Land</option><option>New development</option></select></div>
            <div><label for="lux-op-location">Country / city</label><input id="lux-op-location" type="search" placeholder="Any location"></div>
          </div>
          <div class="lux-op-filter-extra">
            <div><label for="lux-op-min">Minimum price (€)</label><input id="lux-op-min" type="number" min="0" step="1000"></div>
            <div><label for="lux-op-max">Maximum price (€)</label><input id="lux-op-max" type="number" min="0" step="1000"></div>
            <div><label for="lux-op-area">Minimum area (m²)</label><input id="lux-op-area" type="number" min="0" step="1"></div>
            <div><label for="lux-op-sort">Sort results</label><select id="lux-op-sort"><option value="newest">Newest first</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="area-desc">Largest area</option></select></div>
          </div>
          <div class="lux-op-results-head"><span id="lux-op-result-count">0 records</span><button class="lux-op-btn" type="button" id="lux-op-share">Copy shareable search URL</button></div>
          <div class="lux-op-results" id="lux-op-results" aria-live="polite"><div class="lux-op-empty">No local property records yet. Create a draft in the panel to the right.</div></div>
        </section>
        <aside class="lux-op-side">
          <section class="lux-op-card" data-lux-block="listing-intake" aria-labelledby="lux-op-create-title">
            <h3 id="lux-op-create-title">Create a property record</h3>
            <p class="lux-op-small">Enter supplied information only. New records begin as DRAFT and stay in this browser until a shared backend is implemented.</p>
            <form class="lux-op-form" id="lux-op-form">
              <div class="wide"><label for="lux-op-title">Property title *</label><input id="lux-op-title" name="title" maxlength="120" required placeholder="e.g. Two-bedroom apartment"></div>
              <div><label for="lux-op-country">Country *</label><input id="lux-op-country" name="country" maxlength="80" required placeholder="Country"></div>
              <div><label for="lux-op-city">City / region *</label><input id="lux-op-city" name="city" maxlength="100" required placeholder="City"></div>
              <div><label for="lux-op-intent">Transaction *</label><select id="lux-op-intent" name="purpose"><option value="BUY">Buy</option><option value="RENT">Rent</option><option value="INVEST">Invest</option><option value="SELL">Sell</option></select></div>
              <div><label for="lux-op-property-type">Property type *</label><select id="lux-op-property-type" name="type"><option>Residential</option><option>Commercial</option><option>Land</option><option>New development</option></select></div>
              <div><label for="lux-op-price">Asking price (€) *</label><input id="lux-op-price" name="price" type="number" min="1" step="1" required></div>
              <div><label for="lux-op-area-input">Area (m²) *</label><input id="lux-op-area-input" name="area" type="number" min="1" step="0.1" required></div>
              <div><label for="lux-op-rooms">Rooms</label><input id="lux-op-rooms" name="rooms" type="number" min="0" max="100" step="1"></div>
              <div><label for="lux-op-source">Information source *</label><select id="lux-op-source" name="source"><option value="USER_SUPPLIED">User supplied</option><option value="AGENT_SUPPLIED">Agent supplied</option><option value="PUBLIC_SOURCE">Public source (review required)</option></select></div>
              <div class="wide"><label for="lux-op-source-url">Source URL (optional)</label><input id="lux-op-source-url" name="sourceUrl" type="url" maxlength="500" placeholder="https://…"></div>
              <button class="lux-op-btn primary" type="submit">Save draft record</button>
            </form>
          </section>
          <section class="lux-op-card" data-lux-block="spatial-context" aria-labelledby="lux-op-locations-title">
            <h3 id="lux-op-locations-title">Spatial context</h3>
            <p class="lux-op-small">Select a location to filter your records. No map provider, geocoding or external geo-data is connected.</p>
            <div class="lux-op-locations" id="lux-op-locations"><span class="lux-op-small">Locations appear after records are added.</span></div>
          </section>
          <section class="lux-op-card" data-lux-block="market-graph" aria-labelledby="lux-op-chart-title">
            <h3 id="lux-op-chart-title">Local asking-price distribution</h3>
            <p class="lux-op-small">Calculated only from records stored in this browser; not a market index or valuation.</p>
            <div class="lux-op-chart" id="lux-op-chart"><div class="lux-op-empty">No records to analyse.</div></div>
          </section>
          <section class="lux-op-card" data-lux-block="record-details" aria-labelledby="lux-op-detail-title">
            <h3 id="lux-op-detail-title">Selected property dossier</h3>
            <div class="lux-op-detail" id="lux-op-detail">Select a record to inspect its supplied facts, source and workflow status.</div>
          </section>
          <section class="lux-op-card" data-lux-block="event-log" aria-labelledby="lux-op-log-title">
            <h3 id="lux-op-log-title">Reactive event log</h3>
            <div class="lux-op-log" id="lux-op-log"><span class="lux-op-small">Actions in this page are recorded for this browser session.</span></div>
          </section>
        </aside>
      </div>
      <div class="lux-op-actions" style="margin-top:14px"><button class="lux-op-btn" type="button" id="lux-op-export">Export local records (CSV)</button><button class="lux-op-btn" type="button" id="lux-op-clear-filters">Clear filters</button><span class="lux-op-small">No records are uploaded. Exported files remain under your control.</span></div>
    </div>
  `;

  const workspace = $("#workspace");
  if (workspace?.parentNode) workspace.parentNode.insertBefore(section, workspace);
  else $("main")?.append(section);

  const command = document.createElement("div");
  command.id = "lux-command-palette";
  command.setAttribute("role", "dialog");
  command.setAttribute("aria-modal", "true");
  command.setAttribute("aria-label", "LUXIMMO command palette");
  command.innerHTML = `<div class="lux-cmd-box"><label for="lux-cmd-query" class="lux-op-small">COMMAND PALETTE · SEARCH WORKSPACE ACTIONS</label><input id="lux-cmd-query" type="search" placeholder="Type a command…"><div class="lux-cmd-items" id="lux-cmd-items"><button type="button" data-command="create">Create property record</button><button type="button" data-command="focus-search">Focus property search</button><button type="button" data-command="export">Export local records</button><button type="button" data-command="theme">Toggle day / night mode</button><button type="button" data-command="top">Back to page top</button></div></div>`;
  document.body.append(command);

  function currentFiltersFromControls() {
    state.filters = {
      q: $("#lux-op-q").value.trim(),
      purpose: $("#lux-op-purpose").value,
      type: $("#lux-op-type").value,
      minPrice: $("#lux-op-min").value,
      maxPrice: $("#lux-op-max").value,
      minArea: $("#lux-op-area").value,
      location: $("#lux-op-location").value.trim()
    };
    updateUrl();
    bus.emit("search:changed", { ...state.filters });
  }

  function filteredRecords() {
    const f = state.filters;
    let rows = state.records.filter(record => {
      const q = f.q.toLowerCase();
      const location = f.location.toLowerCase();
      const textMatch = !q || [record.title, record.city, record.country].some(value => text(value).toLowerCase().includes(q));
      const locationMatch = !location || [record.city, record.country].some(value => text(value).toLowerCase().includes(location));
      return textMatch && locationMatch &&
        (f.purpose === "ALL" || record.purpose === f.purpose) &&
        (f.type === "ALL" || record.type === f.type) &&
        (!f.minPrice || Number(record.price) >= Number(f.minPrice)) &&
        (!f.maxPrice || Number(record.price) <= Number(f.maxPrice)) &&
        (!f.minArea || Number(record.area) >= Number(f.minArea));
    });
    const sort = $("#lux-op-sort")?.value || "newest";
    rows = rows.slice().sort((a,b) => {
      if (sort === "price-asc") return Number(a.price) - Number(b.price);
      if (sort === "price-desc") return Number(b.price) - Number(a.price);
      if (sort === "area-desc") return Number(b.area) - Number(a.area);
      return text(b.createdAt).localeCompare(text(a.createdAt));
    });
    return rows;
  }

  function makeButton(label, action, id, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lux-op-btn" + (extraClass ? " " + extraClass : "");
    button.textContent = label;
    button.dataset.action = action;
    if (id) button.dataset.id = id;
    return button;
  }

  function renderStats() {
    const rows = state.records;
    const ready = rows.filter(item => item.status === "READY_FOR_REVIEW").length;
    const avg = rows.length ? rows.reduce((sum,item) => sum + Number(item.price) / Number(item.area),0) / rows.length : 0;
    $("#lux-op-count").textContent = String(rows.length);
    $("#lux-op-drafts").textContent = String(rows.length - ready);
    $("#lux-op-review").textContent = String(ready);
    $("#lux-op-average").textContent = rows.length ? money(avg).replace(/\.00$/, "") : "—";
  }

  function renderResults() {
    const rows = filteredRecords();
    const root = $("#lux-op-results");
    root.replaceChildren();
    $("#lux-op-result-count").textContent = rows.length + (rows.length === 1 ? " record" : " records");
    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "lux-op-empty";
      empty.textContent = state.records.length ? "No local records match these filters. Adjust the criteria or clear filters." : "No local property records yet. Add a draft to begin. No external listings are being simulated.";
      root.append(empty);
      return;
    }
    rows.forEach(record => {
      const card = document.createElement("article");
      card.className = "lux-op-listing";
      card.dataset.id = record.id;
      const body = document.createElement("div");
      const heading = document.createElement("h4");
      heading.textContent = record.title;
      const place = document.createElement("p");
      place.textContent = record.city + ", " + record.country + " · " + record.type + " · " + record.purpose;
      const facts = document.createElement("p");
      facts.textContent = money(Number(record.price)) + " · " + record.area + " m² · " + (record.rooms ? record.rooms + " rooms · " : "") + Math.round(Number(record.price) / Number(record.area)).toLocaleString() + " €/m²";
      const meta = document.createElement("small");
      meta.textContent = record.status + " · " + record.source + " · " + dateLabel(record.createdAt);
      body.append(heading, place, facts, meta);
      const actions = document.createElement("div");
      actions.className = "lux-op-listing-actions";
      actions.append(makeButton("Inspect", "select", record.id));
      if (record.status === "DRAFT") actions.append(makeButton("Review-ready", "review", record.id));
      card.append(body, actions);
      root.append(card);
    });
  }

  function renderLocations() {
    const root = $("#lux-op-locations");
    root.replaceChildren();
    const locations = [...new Set(state.records.map(record => record.country + " · " + record.city))].sort();
    if (!locations.length) {
      const note = document.createElement("span");
      note.className = "lux-op-small";
      note.textContent = "Locations appear after records are added.";
      root.append(note);
      return;
    }
    locations.slice(0, 16).forEach(location => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lux-op-chip";
      button.textContent = location;
      button.setAttribute("aria-pressed", String(state.filters.location === location.split(" · ")[1]));
      button.addEventListener("click", () => {
        $("#lux-op-location").value = location.split(" · ")[1];
        currentFiltersFromControls();
        bus.emit("location:selected", { location });
      });
      root.append(button);
    });
  }

  function renderChart() {
    const root = $("#lux-op-chart");
    root.replaceChildren();
    if (!state.records.length) {
      const note = document.createElement("div");
      note.className = "lux-op-empty";
      note.textContent = "No records to analyse.";
      root.append(note);
      return;
    }
    const bands = [
      { label: "Under €100k", max: 100000 },
      { label: "€100k–250k", max: 250000, min: 100000 },
      { label: "€250k–500k", max: 500000, min: 250000 },
      { label: "€500k–1m", max: 1000000, min: 500000 },
      { label: "Over €1m", min: 1000000 }
    ];
    const counts = bands.map(band => state.records.filter(record =>
      (band.min === undefined || Number(record.price) >= band.min) &&
      (band.max === undefined ? true : Number(record.price) < band.max)
    ).length);
    const peak = Math.max(1, ...counts);
    bands.forEach((band,index) => {
      const row = document.createElement("div");
      row.className = "lux-op-bar";
      const label = document.createElement("span");
      label.textContent = band.label;
      const track = document.createElement("div");
      track.className = "lux-op-track";
      const fill = document.createElement("div");
      fill.className = "lux-op-fill";
      fill.style.width = (counts[index] / peak * 100) + "%";
      track.append(fill);
      const count = document.createElement("b");
      count.textContent = String(counts[index]);
      row.append(label, track, count);
      root.append(row);
    });
  }

  function renderDetail() {
    const root = $("#lux-op-detail");
    root.replaceChildren();
    const record = state.records.find(item => item.id === state.selectedId);
    if (!record) {
      root.textContent = "Select a record to inspect its supplied facts, source and workflow status.";
      return;
    }
    const lines = [
      ["Property", record.title],
      ["Location", record.city + ", " + record.country],
      ["Transaction", record.purpose],
      ["Type", record.type],
      ["Asking price", money(Number(record.price))],
      ["Area", record.area + " m²"],
      ["Price per m²", Math.round(Number(record.price) / Number(record.area)).toLocaleString() + " €/m²"],
      ["Rooms", record.rooms || "Not supplied"],
      ["Source", record.source],
      ["Source URL", record.sourceUrl || "Not supplied"],
      ["Created", dateLabel(record.createdAt)],
      ["Status", record.status]
    ];
    lines.forEach(([label,value]) => {
      const line = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = label + ": ";
      line.append(strong, document.createTextNode(text(value)));
      root.append(line);
    });
    const actions = document.createElement("div");
    actions.className = "lux-op-actions";
    if (record.status === "DRAFT") actions.append(makeButton("Mark ready for human review", "review", record.id));
    else actions.append(makeButton("Return to draft", "draft", record.id));
    actions.append(makeButton("Delete local record", "delete", record.id));
    root.append(actions);
  }

  function renderEventLog() {
    const root = $("#lux-op-log");
    if (!root) return;
    root.replaceChildren();
    if (!state.events.length) {
      const empty = document.createElement("span");
      empty.className = "lux-op-small";
      empty.textContent = "No actions recorded in this session yet.";
      root.append(empty);
      return;
    }
    state.events.slice(0, 8).forEach(event => {
      const row = document.createElement("div");
      row.className = "lux-op-log-item";
      const name = document.createElement("span");
      name.textContent = event.type;
      const at = document.createElement("time");
      at.dateTime = event.at;
      at.textContent = new Date(event.at).toLocaleTimeString();
      row.append(name, at);
      root.append(row);
    });
  }

  function renderAll() {
    renderStats();
    renderResults();
    renderLocations();
    renderChart();
    renderDetail();
    renderEventLog();
  }

  function createRecord(form) {
    const data = new FormData(form);
    const record = {
      id: (globalThis.crypto?.randomUUID ? crypto.randomUUID() : "lux-" + Date.now() + "-" + Math.random().toString(36).slice(2,8)),
      title: text(data.get("title")).trim(),
      country: text(data.get("country")).trim(),
      city: text(data.get("city")).trim(),
      purpose: text(data.get("purpose")),
      type: text(data.get("type")),
      price: Number(data.get("price")),
      area: Number(data.get("area")),
      rooms: Number(data.get("rooms")) || 0,
      source: text(data.get("source")),
      sourceUrl: text(data.get("sourceUrl")).trim(),
      status: "DRAFT",
      createdAt: new Date().toISOString()
    };
    if (!record.title || !record.country || !record.city || !Number.isFinite(record.price) || record.price <= 0 || !Number.isFinite(record.area) || record.area <= 0) {
      showNotice("Complete the required fields with a valid positive price and area.", "warning");
      return;
    }
    if (record.sourceUrl) {
      try {
        const url = new URL(record.sourceUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported protocol");
      } catch {
        showNotice("Source URL must be a valid HTTP or HTTPS address.", "warning");
        return;
      }
    }
    state.records.unshift(record);
    state.selectedId = record.id;
    persist();
    bus.emit("listing:created", { id: record.id, status: record.status });
    bus.emit("listing:selected", { id: record.id });
    renderAll();
    form.reset();
    showNotice("Draft saved in this browser only. It is not published and has not been verified.", "info");
  }

  function transitionRecord(id, nextStatus) {
    const record = state.records.find(item => item.id === id);
    if (!record || !TRANSITIONS[record.status]?.includes(nextStatus)) return;
    const previous = record.status;
    record.status = nextStatus;
    record.updatedAt = new Date().toISOString();
    persist();
    bus.emit("listing:status-changed", { id, previous, status: nextStatus });
    renderAll();
    showNotice("Workflow status updated locally. Human review and publication are separate steps.", "info");
  }

  function deleteRecord(id) {
    const record = state.records.find(item => item.id === id);
    if (!record || !window.confirm("Delete this local property record from this browser?")) return;
    state.records = state.records.filter(item => item.id !== id);
    if (state.selectedId === id) state.selectedId = null;
    persist();
    bus.emit("listing:deleted", { id });
    renderAll();
    updateUrl();
    showNotice("Local record deleted from this browser.", "info");
  }

  function selectRecord(id) {
    if (!state.records.some(item => item.id === id)) return;
    state.selectedId = id;
    updateUrl();
    bus.emit("listing:selected", { id });
    renderDetail();
  }

  function exportRecords() {
    const columns = ["title","country","city","purpose","type","price","area","rooms","source","sourceUrl","status","createdAt"];
    const csv = [columns.join(","), ...state.records.map(record => columns.map(key => escapeCsv(record[key])).join(","))].join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "luximmo-local-property-records.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    bus.emit("records:exported", { count: state.records.length });
    showNotice("CSV export prepared from " + state.records.length + " local records.", "info");
  }

  function applyTheme() {
    document.documentElement.dataset.luxTheme = state.theme;
    $("#lux-op-theme").textContent = state.theme === "night" ? "Switch to day" : "Switch to night";
    persist();
    bus.emit("theme:changed", { theme: state.theme });
  }

  function syncControls() {
    const map = {
      "lux-op-q": "q", "lux-op-purpose": "purpose", "lux-op-type": "type",
      "lux-op-min": "minPrice", "lux-op-max": "maxPrice", "lux-op-area": "minArea",
      "lux-op-location": "location"
    };
    Object.entries(map).forEach(([id,key]) => { if ($( "#" + id )) $("#" + id).value = state.filters[key]; });
  }

  function openCommandPalette() {
    command.classList.add("open");
    $("#lux-cmd-query").value = "";
    filterCommands("");
    $("#lux-cmd-query").focus();
  }

  function closeCommandPalette() {
    command.classList.remove("open");
    $("#lux-op-command").focus();
  }

  function filterCommands(query) {
    const value = query.toLowerCase();
    $$("#lux-cmd-items button", command).forEach(button => {
      button.hidden = !button.textContent.toLowerCase().includes(value);
    });
  }

  function runCommand(action) {
    closeCommandPalette();
    if (action === "create") {
      const details = $("#lux-op-form").closest("section");
      details.scrollIntoView({ behavior: "smooth", block: "center" });
      $("#lux-op-title").focus();
    } else if (action === "focus-search") {
      $("#lux-op-q").focus();
    } else if (action === "export") {
      exportRecords();
    } else if (action === "theme") {
      state.theme = state.theme === "night" ? "day" : "night";
      applyTheme();
    } else if (action === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  restoreUrl();
  syncControls();
  $("#lux-op-form").addEventListener("submit", event => {
    event.preventDefault();
    createRecord(event.currentTarget);
  });
  section.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "select") selectRecord(id);
    if (action === "review") transitionRecord(id, "READY_FOR_REVIEW");
    if (action === "draft") transitionRecord(id, "DRAFT");
    if (action === "delete") deleteRecord(id);
  });

  ["lux-op-q","lux-op-purpose","lux-op-type","lux-op-min","lux-op-max","lux-op-area","lux-op-location"].forEach(id => {
    $("#" + id).addEventListener("input", currentFiltersFromControls);
    $("#" + id).addEventListener("change", currentFiltersFromControls);
  });
  $("#lux-op-sort").addEventListener("change", renderResults);
  $("#lux-op-clear-filters").addEventListener("click", () => {
    state.filters = emptyFilters();
    syncControls();
    currentFiltersFromControls();
    $("#lux-op-sort").value = "newest";
  });
  $("#lux-op-export").addEventListener("click", exportRecords);
  $("#lux-op-theme").addEventListener("click", () => {
    state.theme = state.theme === "night" ? "day" : "night";
    applyTheme();
  });
  $("#lux-op-command").addEventListener("click", openCommandPalette);
  $("#lux-op-share").addEventListener("click", async () => {
    updateUrl();
    try {
      await navigator.clipboard.writeText(window.location.href);
      showNotice("Shareable search URL copied. It restores filters, not private local property records.", "info");
    } catch {
      showNotice("The URL is ready in the address bar. Copy it manually; local records are not included.", "info");
    }
  });
  $("#lux-cmd-query").addEventListener("input", event => filterCommands(event.target.value));
  $("#lux-cmd-items").addEventListener("click", event => {
    const button = event.target.closest("[data-command]");
    if (button) runCommand(button.dataset.command);
  });
  command.addEventListener("click", event => {
    if (event.target === command) closeCommandPalette();
  });
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openCommandPalette();
    }
    if (event.key === "Escape" && command.classList.contains("open")) closeCommandPalette();
  });

  const oldSearchForm = $("#searchForm");
  if (oldSearchForm) {
    document.addEventListener("submit", event => {
      if (event.target !== oldSearchForm) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const params = new URLSearchParams({
        view: "search",
        location: $("#destination").value.trim(),
        intent: $("#purpose").value.toUpperCase(),
        type: $("#type").value,
        budget: $("#budget").value
      });
      window.open("/luximmo-legacy/workspace.html?" + params.toString(), "_blank", "noopener");
    }, true);
  }
  window.addEventListener("luximmo:theme-change", event => {
    if (!event.detail || !["day", "night"].includes(event.detail.theme)) return;
    state.theme = event.detail.theme;
    applyTheme();
  });

  bus.on("search:changed", renderResults);
  bus.on("listing:created", renderStats);
  bus.on("listing:created", renderChart);
  bus.on("listing:created", renderLocations);
  bus.on("listing:deleted", renderStats);
  bus.on("listing:deleted", renderChart);
  bus.on("listing:deleted", renderLocations);
  bus.on("listing:status-changed", renderStats);
  bus.on("location:selected", renderResults);
  bus.on("listing:selected", renderDetail);
  bus.on("workspace:changed", renderAll);

  const navTools = $(".navtools");
  if (navTools) {
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.className = "lang";
    shortcut.textContent = "Property Desk";
    shortcut.addEventListener("click", () => window.open("/luximmo-legacy/workspace.html?view=portfolio", "_blank", "noopener"));
    navTools.append(shortcut);
  }

  if (state.selectedId && !state.records.some(item => item.id === state.selectedId)) state.selectedId = null;
  applyTheme();
  renderAll();
  bus.emit("workspace:changed", { records: state.records.length });
  if (!state.persistence) showNotice("Browser storage is unavailable. This workspace may not persist after closing the page.", "warning");
  window.LUXIMMOPlatform = Object.freeze({
    version: "0.2.0",
    capabilities: ["reactive-event-bus","local-state-machine","device-local-property-records","search-filters","shareable-filter-url","local-analytics","csv-export","command-palette","day-night-theme"],
    getStatus: () => ({ storage: state.persistence ? "DEVICE_LOCAL" : "SESSION_ONLY", records: state.records.length, liveInventory: false, mapProvider: false, sharedCRM: false })
  });
})();